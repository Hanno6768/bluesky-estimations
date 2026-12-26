"use client";
import { useSyncExternalStore } from "react";
import type en from "@/messages/en.json";
type ErrorCopy = Pick<typeof en.common, "error" | "network" | "retry">;
const copy = JSON.parse(process.env.NEXT_PUBLIC_ERROR_COPY!) as Record<"ar" | "en", ErrorCopy>;
const subscribe = () => () => {};
export default function GlobalError({ reset }: { reset: () => void }) {
  const arabic = useSyncExternalStore(
    subscribe,
    () => location.pathname.startsWith("/ar"),
    () => false,
  );
  const m = arabic ? copy.ar : copy.en;
  return (
    <html lang={arabic ? "ar" : "en"} dir={arabic ? "rtl" : "ltr"}>
      <body
        style={{
          fontFamily: "system-ui",
          maxWidth: "36rem",
          margin: "12vh auto",
          padding: "1.5rem",
        }}
      >
        <h1>{m.error}</h1>
        <p>{m.network}</p>
        <button onClick={reset}>{m.retry}</button>
      </body>
    </html>
  );
}
