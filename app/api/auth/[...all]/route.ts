import { z } from "zod";
import { getAuth } from "@/lib/server/auth";
import { localMode } from "@/lib/server/config";
import {
  ApiError,
  apiHandler,
  assertOrigin,
  guestRateKey,
  rateLimit,
  readJson,
} from "@/lib/server/http";

export const runtime = "nodejs";
const address = z.email().max(254);

export const GET = apiHandler(async (request: Request) => {
  await rateLimit("auth:read", guestRateKey(request), 180, 60);
  return (await getAuth()).handler(request);
});

export const POST = apiHandler(async (request: Request) => {
  assertOrigin(request);
  const identity = guestRateKey(request);
  await rateLimit("auth:write", identity, 60, 60);
  const path = new URL(request.url).pathname.replace(/\/$/, "");
  const body =
    path === "/api/auth/sign-out" && !request.body
      ? {}
      : await readJson(request, z.record(z.string(), z.unknown()), 16 * 1024);
  if ("email" in body && !address.safeParse(body.email).success) {
    throw new ApiError(400, "INVALID_EMAIL");
  }
  if (path === "/api/auth/sign-in/email") {
    await rateLimit("auth:sign-in", identity, 20, 60);
  }
  if (
    [
      "/api/auth/sign-up/email",
      "/api/auth/request-password-reset",
      "/api/auth/send-verification-email",
      "/api/auth/delete-user",
    ].includes(path)
  ) {
    // Better Auth intentionally suppresses errors raised in mail callbacks.
    // Reject incomplete host configuration before queuing any email.
    if (!localMode() && (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM)) {
      throw new ApiError(503, "MAIL_UNAVAILABLE");
    }
    await rateLimit("auth:mail", identity, 12, 60);
    if (path !== "/api/auth/delete-user" && typeof body.email === "string") {
      await rateLimit("auth:recipient", body.email.toLowerCase(), 4, 60);
    }
  }
  const headers = new Headers(request.headers);
  headers.delete("content-length");
  headers.set("content-type", "application/json");
  return (await getAuth()).handler(
    new Request(request.url, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
});
