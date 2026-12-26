import { actionSchema, adminDashboard, administer, searchSchema } from "@/lib/server/admin";
import { apiHandler, ApiError, assertOrigin, rateLimit, readJson } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";

export const GET = apiHandler(async (request: Request) => {
  const actor = await requireAdmin(request.headers);
  await rateLimit("admin:read", actor.userId, 120, 60);
  const search = searchSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!search.success) throw new ApiError(400, "INVALID_INPUT");
  return Response.json(await adminDashboard(actor, search.data));
});

export const POST = apiHandler(async (request: Request) => {
  assertOrigin(request);
  const actor = await requireAdmin(request.headers);
  await rateLimit("admin:write", actor.userId, 30, 60);
  await administer(actor, await readJson(request, actionSchema, 4096));
  return Response.json({ ok: true });
});
