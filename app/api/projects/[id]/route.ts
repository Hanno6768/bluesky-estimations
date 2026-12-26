import { apiHandler, ApiError, assertOrigin, rateLimit, readJson } from "@/lib/server/http";
import { deleteProject, getProject, replaceProject, updateSchema } from "@/lib/server/projects";
import { requireSession } from "@/lib/server/session";

type Context = { params: Promise<{ id: string }> };

export const GET = apiHandler(async (request: Request, context: Context) => {
  const { user } = await requireSession(request.headers);
  const { id } = await context.params;
  return Response.json({ project: await getProject(user.id, id) });
});

export const PUT = apiHandler(async (request: Request, context: Context) => {
  assertOrigin(request);
  const { user } = await requireSession(request.headers);
  await rateLimit("projects:save", user.id, 150, 60);
  const { id } = await context.params;
  const draft = await readJson(request, updateSchema);
  return Response.json({ project: await replaceProject(user.id, id, draft) });
});

export const DELETE = apiHandler(async (request: Request, context: Context) => {
  assertOrigin(request);
  const { user } = await requireSession(request.headers);
  await rateLimit("projects:delete", user.id, 30, 60);
  const { id } = await context.params;
  const versions = new URL(request.url).searchParams.getAll("version");
  if (
    versions.length !== 1 ||
    !/^[1-9]\d{0,9}$/.test(versions[0]) ||
    Number(versions[0]) > 2_147_483_647
  ) {
    throw new ApiError(400, "INVALID_VERSION");
  }
  await deleteProject(user.id, id, Number(versions[0]));
  return Response.json({ ok: true });
});
