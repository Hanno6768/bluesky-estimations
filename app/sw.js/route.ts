import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";

// A new script per build installs a complete, matched pair of documents and chunks.
// Activation can then retire the old release without caching a logged-in page.
export const dynamic = "force-static";

export async function GET() {
  const source = await readFile(join(process.cwd(), "scripts/offline-worker.js"), "utf8");
  return new Response(source.replace("__RELEASE__", randomUUID()), {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
