import type { Metadata } from "next";
import type { Locale } from "@/i18n/routing";
import { getTranslations } from "next-intl/server";
export function baseUrl() {
  const target =
    process.env.BETTER_AUTH_URL ||
    (process.env.VERCEL_URL ? "https://" + process.env.VERCEL_URL : "http://localhost:3000");
  return new URL(target);
}
export async function pageMeta(
  locale: Locale,
  key: string,
  path = "",
  index = true,
): Promise<Metadata> {
  const t = await getTranslations({ locale });
  const name = t("brand.name"),
    page = t(key);
  const title = page + " · " + name;
  const description = t("brand.description");
  return {
    metadataBase: baseUrl(),
    title,
    description,
    applicationName: t("brand.app"),
    alternates: {
      canonical: `/${locale}${path}`,
      languages: { en: "/en" + path, ar: "/ar" + path, "x-default": "/en" + path },
    },
    robots: index ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      url: `/${locale}${path}`,
      type: "website",
      locale: locale === "en" ? "en_US" : "ar_SD",
      alternateLocale: locale === "ar" ? "en_US" : "ar_SD",
      siteName: name,
      title,
      description,
      images: [{ url: `/${locale}/social-image`, width: 1200, height: 630, alt: name }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`/${locale}/social-image`],
    },
  };
}
export type RouteParams = { params: Promise<{ locale: string }> };
export type PageProps = { params: Promise<{ locale: Locale }> };
