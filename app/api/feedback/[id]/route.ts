import { resolveFeedback } from "@/lib/server/admin";
import { apiHandler, assertOrigin, rateLimit } from "@/lib/server/http";
import { requireAdmin } from "@/lib/server/session";

export const DELETE = apiHandler(
  async (request: Request, context: { params: Promise<{ id: string }> }) => {
    assertOrigin(request);
    const actor = await requireAdmin(request.headers);
    await rateLimit("admin:write", actor.userId, 30, 60);
    await resolveFeedback(actor, (await context.params).id);
    return Response.json({ ok: true });
  },
);
