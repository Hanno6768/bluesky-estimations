import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { hasLocale } from "next-intl";
import { locales } from "@/i18n/routing";
import type { RouteParams as PageProps } from "@/lib/site";
export async function GET(_request: Request, { params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) return new Response(null, { status: 404 });
  const buffer = await readFile(
    join(process.cwd(), "public", "brand", "social-" + locale + ".png"),
  );
  return new Response(new Uint8Array(buffer), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" },
  });
}
