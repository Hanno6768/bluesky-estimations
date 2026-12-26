import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import en from "./messages/en.json";
import ar from "./messages/ar.json";

function fallback({ error, network, retry }: typeof en.common) {
  return { error, network, retry };
}

const isProduction = process.env.NODE_ENV === "production";
const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  ...(isProduction
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]
    : []),
];
const config: NextConfig = {
  // Keep the global error screen usable without fetching a translation chunk.
  // Only these six public messages need to ship in both languages on every page.
  env: {
    NEXT_PUBLIC_ERROR_COPY: JSON.stringify({ en: fallback(en.common), ar: fallback(ar.common) }),
  },
  poweredByHeader: false,
  experimental: { cpus: 2 },
  outputFileTracingExcludes: { "/*": [".local/**/*", ".qa/**/*", "test-results/**/*"] },
  devIndicators: false,
  serverExternalPackages: ["@electric-sql/pglite", "postgres", "exceljs"],
  outputFileTracingIncludes: {
    "/api/export": ["./public/brand/tower-print.png"],
    "/*/social-image": ["./public/brand/social-*.png"],
  },
  async headers() {
    return [
      { source: "/:path*", headers },
      { source: "/api/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'; connect-src 'self'",
          },
        ],
      },
    ];
  },
};
export default createNextIntlPlugin()(config);
