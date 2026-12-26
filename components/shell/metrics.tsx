"use client";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
function publicEvent<T extends { url: string }>(event: T): T | null {
  const url = new URL(event.url, location.origin);
  if (!/^\/(ar|en)(\/quick)?\/?$/.test(url.pathname)) return null;
  url.hash = "";
  url.search = "";
  return { ...event, url: url.href };
}
export default function Metrics() {
  return (
    <>
      <Analytics beforeSend={publicEvent} />
      <SpeedInsights beforeSend={publicEvent} />
    </>
  );
}
