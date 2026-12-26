import { z } from "zod";
import { requiredText } from "@/lib/contracts/text";
import { getDatabase } from "@/lib/server/db";
import { apiHandler, assertOrigin, guestRateKey, rateLimit, readJson } from "@/lib/server/http";
import { feedback } from "@/lib/server/schema";

const note = z.strictObject({
  locale: z.enum(["en", "ar"]),
  message: requiredText(1500, true),
});

export const POST = apiHandler(async (request: Request) => {
  assertOrigin(request);
  await rateLimit("feedback", guestRateKey(request), 4, 600);
  const data = await readJson(request, note, 16 * 1024);
  const db = await getDatabase();
  // Intentionally omit sessions, IP addresses, account identifiers and user agents.
  await db.insert(feedback).values(data);
  return Response.json({ ok: true });
});
