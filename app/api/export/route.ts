import { z } from "zod";
import { DEFAULT_DIGITS, inputSchema } from "@/lib/calc";
import { attachmentHeader } from "@/lib/export/filename";
import { buildExport } from "@/lib/export/workbook";
import {
  apiHandler,
  ApiError,
  assertOrigin,
  guestRateKey,
  rateLimit,
  readJson,
} from "@/lib/server/http";
import { getProject } from "@/lib/server/projects";
import { getSession } from "@/lib/server/session";

export const runtime = "nodejs";

const preferences = {
  locale: z.enum(["en", "ar"]),
  digits: z.enum(["latn", "arab"]).default(DEFAULT_DIGITS),
};
const exportSchema = z.union([
  z.strictObject({ ...preferences, projectId: z.uuid() }),
  z.strictObject({ ...preferences, input: inputSchema }),
]);

export const POST = apiHandler(async (request: Request) => {
  assertOrigin(request);
  const user = (await getSession(request.headers))?.user;
  await rateLimit("export", user?.id ?? guestRateKey(request), 10, 60);
  const body = await readJson(request, exportSchema, 64 * 1024);

  let source: Parameters<typeof buildExport>[0];
  if ("projectId" in body) {
    if (!user) throw new ApiError(401, "UNAUTHORIZED");
    const project = await getProject(user.id, body.projectId);
    source = { locale: body.locale, digits: body.digits, project };
  } else {
    source = body;
  }
  const { bytes, filename } = await buildExport(source);

  return new Response(bytes, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": attachmentHeader(filename),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
});
