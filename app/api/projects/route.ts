import { apiHandler, assertOrigin, rateLimit, readJson } from "@/lib/server/http";
import { createProject, listProjects, projectSchema } from "@/lib/server/projects";
import { requireSession } from "@/lib/server/session";

export const GET = apiHandler(async (request: Request) => {
  const { user } = await requireSession(request.headers);
  return Response.json({ projects: await listProjects(user.id) });
});

export const POST = apiHandler(async (request: Request) => {
  assertOrigin(request);
  const { user } = await requireSession(request.headers);
  await rateLimit("projects:create", user.id, 30, 60);
  const draft = await readJson(request, projectSchema);
  return Response.json({ project: await createProject(user.id, draft) }, { status: 201 });
});
