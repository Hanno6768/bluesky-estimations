"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useApp } from "./provider";

const preference = "(prefers-color-scheme: dark)";
const systemDark = () => window.matchMedia(preference).matches;
function listen(update: () => void) {
  const media = window.matchMedia(preference);
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

export function ThemeToggle() {
  const { theme, setTheme } = useApp();
  const t = useTranslations("nav");
  const system = useSyncExternalStore(listen, systemDark, () => false);
  const dark = theme === "dark" || (theme === "system" && system);
  const label = t(dark ? "lightMode" : "darkMode");
  return (
    <button
      type="button"
      className="theme-toggle"
      aria-label={label}
      title={label}
      onClick={() => setTheme(dark ? "light" : "dark")}
    >
      <svg
        viewBox="0 0 24 24"
        width="21"
        height="21"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <g className="day-symbol">
          <circle cx="12" cy="12" r="4.1" />
          <path d="M12 1.5v2.6m0 15.8v2.6M1.5 12h2.6m15.8 0h2.6M4.6 4.6l1.8 1.8m11.2 11.2 1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" />
        </g>
        <path
          className="night-symbol"
          d="M20.8 14.6a9.1 9.1 0 0 1-11.4-11.4A9.1 9.1 0 1 0 20.8 14.6Z"
        />
      </svg>
    </button>
  );
}
