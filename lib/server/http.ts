import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { lt, sql } from "drizzle-orm";
import type { z } from "zod";
import { appOrigin } from "./config";
import { getDatabase } from "./db";
import { rateLimits } from "./schema";

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly retryAfter?: number,
  ) {
    super(code);
  }
}

export function apiHandler<Args extends unknown[]>(handler: (...args: Args) => Promise<Response>) {
  return async (...args: Args) => {
    try {
      const result = await handler(...args);
      const response = new Response(result.body, result);
      response.headers.set("Cache-Control", "private, no-store");
      // Better Auth uses X-Retry-After. Expose the same retry contract as
      // our database-backed limiter without changing either limit.
      if (response.status === 429 && !response.headers.has("Retry-After")) {
        const wait = response.headers.get("X-Retry-After");
        if (wait !== null && /^\d{1,6}$/.test(wait)) {
          response.headers.set("Retry-After", String(Math.max(1, Number(wait))));
        }
      }
      return response;
    } catch (error) {
      // Driver errors can contain values, including private user data.
      if (!(error instanceof ApiError))
        console.error("Request failed", error instanceof Error ? error.name : "Unknown error");
      const failure = error instanceof ApiError ? error : new ApiError(500, "INTERNAL_ERROR");
      const headers = new Headers({ "Cache-Control": "private, no-store" });
      if (failure.retryAfter) headers.set("Retry-After", String(failure.retryAfter));
      return Response.json(
        { code: failure.code, message: failure.message },
        { status: failure.status, headers },
      );
    }
  };
}

export function assertOrigin(request: Request) {
  const origin = request.headers.get("origin");
  const site = request.headers.get("sec-fetch-site");
  if (!origin || origin !== appOrigin() || (site && site !== "same-origin")) {
    throw new ApiError(403, "INVALID_ORIGIN");
  }
}

/** Enforce the limit while streaming, even with a missing Content-Length. */
export async function readBody(request: Request, maxBytes: number) {
  if (Number(request.headers.get("content-length")) > maxBytes) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE");
  }
  const reader = request.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let text = "";
  let bytes = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > maxBytes) {
        await reader.cancel();
        throw new ApiError(413, "PAYLOAD_TOO_LARGE");
      }
      text += decoder.decode(chunk.value, { stream: true });
    }
    return text + decoder.decode();
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(400, "INVALID_BODY");
  } finally {
    reader.releaseLock();
  }
}

export async function readJson<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
  maxBytes = 256 * 1024,
): Promise<z.output<Schema>> {
  if (
    request.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() !== "application/json"
  ) {
    throw new ApiError(415, "JSON_REQUIRED");
  }
  const body = await readBody(request, maxBytes);
  let json: unknown;
  try {
    json = JSON.parse(body);
  } catch {
    throw new ApiError(400, "INVALID_JSON");
  }
  const result = schema.safeParse(json);
  if (!result.success) throw new ApiError(400, "INVALID_INPUT");
  return result.data;
}

export function guestRateKey(request: Request) {
  // Vercel overwrites this header. Without a known proxy do not trust request IP headers.
  const ip = process.env.VERCEL && request.headers.get("x-vercel-forwarded-for");
  return ip && isIP(ip) ? `guest:${ip}` : "guest:shared";
}

/** Atomic across concurrent serverless invocations. No raw IPs in the rate table. */
export async function rateLimit(scope: string, identity: string, max: number, seconds: number) {
  const db = await getDatabase();
  const key = createHash("sha256").update([scope, identity].join("\0")).digest("hex");
  const expiry = sql`now() + ${seconds}::integer * interval '1 second'`;
  const expired = sql`${rateLimits.expiresAt} <= now()`;
  const [bucket] = await db
    .insert(rateLimits)
    .values({ key, count: 1, expiresAt: expiry })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`case when ${expired} then 1 else ${rateLimits.count} + 1 end`,
        expiresAt: sql`case when ${expired} then ${expiry} else ${rateLimits.expiresAt} end`,
      },
    })
    .returning({ count: rateLimits.count, expiresAt: rateLimits.expiresAt });
  if (!bucket || bucket.count > max) {
    const remaining = bucket
      ? Math.ceil((bucket.expiresAt.getTime() - Date.now()) / 1000)
      : seconds;
    throw new ApiError(429, "RATE_LIMITED", Math.max(1, remaining));
  }
  if (Math.random() < 0.01) await db.delete(rateLimits).where(lt(rateLimits.expiresAt, sql`now()`));
}
