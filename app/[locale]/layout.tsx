import "../globals.css";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import localFont from "next/font/local";
import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import Metrics from "@/components/shell/metrics";
import { locales, dir } from "@/i18n/routing";
import { DEFAULT_DIGITS } from "@/lib/calc/constants";
import { viewer } from "@/lib/viewer";
import { baseUrl, type RouteParams as PageProps } from "@/lib/site";
import { Header } from "@/components/shell/header";
import { Footer } from "@/components/shell/footer";
import { Provider } from "@/components/shell/provider";

const manrope = localFont({
  src: "../../node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
  weight: "200 800",
  variable: "--font-latin",
  display: "swap",
});
const arabic = localFont({
  src: "../fonts/arabic.woff2",
  weight: "400 800",
  variable: "--font-arabic",
  display: "swap",
  preload: false,
});
const language = localFont({
  src: "../fonts/language.woff2",
  weight: "700",
  variable: "--font-language",
  display: "swap",
  preload: false,
});
const mono = localFont({
  src: "../../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2",
  weight: "500",
  variable: "--font-mono",
  display: "swap",
  preload: false,
});
const serif = localFont({
  src: "../fonts/display.woff2",
  weight: "530",
  style: "italic",
  variable: "--font-serif",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#faf9f4" },
    { media: "(prefers-color-scheme: dark)", color: "#0d212b" },
  ],
};
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) return {};
  const t = await getTranslations({ locale });
  return {
    metadataBase: baseUrl(),
    title: t("brand.name"),
    description: t("brand.description"),
    manifest: `/${locale}/manifest.webmanifest`,
    icons: {
      icon: { url: "/brand/favicon.svg", type: "image/svg+xml" },
      apple: "/brand/icon-192.png",
    },
    appleWebApp: { capable: true, title: t("brand.app") },
  };
}
export default async function Layout({
  params,
  children,
}: PageProps & { children: React.ReactNode }) {
  const { locale } = await params;
  if (!hasLocale(locales, locale)) notFound();
  setRequestLocale(locale);
  const [jar, user, t, messages] = await Promise.all([
    cookies(),
    viewer(),
    getTranslations(),
    getMessages(),
  ]);
  const setting = jar.get("SKY_THEME")?.value;
  const theme = setting === "dark" || setting === "light" ? setting : "system";
  const choice = jar.get("SKY_DIGITS")?.value;
  const digits = choice === "arab" || choice === "latn" ? choice : DEFAULT_DIGITS;
  const clientMessages = Object.fromEntries(
    Object.entries(messages).filter(
      ([key]) => key !== "mail" && key !== "excel" && key !== "logoReview",
    ),
  );
  return (
    <html
      lang={locale}
      dir={dir(locale)}
      data-scroll-behavior="smooth"
      data-theme={theme}
      className={`${manrope.variable} ${arabic.variable} ${language.variable} ${mono.variable} ${serif.variable}`}
    >
      <body data-offline={user ? undefined : "guest"}>
        <NextIntlClientProvider locale={locale} messages={clientMessages}>
          <Provider initialTheme={theme} initialDigits={digits} user={user}>
            <a className="skip" href="#main">
              {t("nav.skip")}
            </a>
            <Header />
            <main id="main" tabIndex={-1}>
              {children}
            </main>
            <Footer />
          </Provider>
        </NextIntlClientProvider>
        {process.env.VERCEL_ENV === "production" && <Metrics />}
      </body>
    </html>
  );
}
