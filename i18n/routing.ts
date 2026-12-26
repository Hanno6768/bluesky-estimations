import { defineRouting } from "next-intl/routing";
export const locales = ["en", "ar"] as const;
export type Locale = (typeof locales)[number];
export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "always",
  localeDetection: true,
  localeCookie: { name: "SKY_LOCALE", maxAge: 31536000, sameSite: "lax" },
});
export const dir = (locale: Locale) => (locale === "ar" ? ("rtl" as const) : ("ltr" as const));
