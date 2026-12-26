import { getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { locales, dir } from "@/i18n/routing";
import type { RouteParams as PageProps } from "@/lib/site";
export async function GET(_request: Request, { params }: PageProps) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) return new Response(null, { status: 404 });
  const t = await getTranslations({ locale });
  return Response.json(
    {
      id: "/",
      lang: locale,
      dir: dir(locale),
      name: t("brand.name") + " · " + t("brand.app"),
      short_name: t("brand.app"),
      description: t("brand.description"),
      start_url: "/" + locale + "/quick",
      scope: "/",
      display: "standalone",
      background_color: "#faf9f4",
      theme_color: "#0d212b",
      icons: [192, 512].map((size) => ({
        src: `/brand/icon-${size}.png`,
        type: "image/png",
        sizes: `${size}x${size}`,
        purpose: "any maskable",
      })),
    },
    { headers: { "Content-Type": "application/manifest+json" } },
  );
}
