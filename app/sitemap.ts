import type { MetadataRoute } from "next";
import { baseUrl } from "@/lib/site";
import { locales } from "@/i18n/routing";
export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/quick"].flatMap((path) =>
    locales.map((locale) => ({
      url: new URL("/" + locale + path, baseUrl()).href,
      alternates: {
        languages: Object.fromEntries(
          locales.map((l) => [l, new URL("/" + l + path, baseUrl()).href]),
        ),
      },
    })),
  );
}
