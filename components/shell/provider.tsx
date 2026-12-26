"use client";
import { useLocale, useTranslations } from "next-intl";
import { Direction } from "radix-ui";
import { Toaster, toast } from "sonner";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { dir } from "@/i18n/routing";
import type { DigitSystem } from "@/lib/calc";
import type { Viewer } from "@/lib/viewer";
import dynamic from "next/dynamic";

const Command = dynamic(() => import("./command"));
const Support = dynamic(() => import("./support"));

export type Theme = "light" | "dark" | "system";
type Popup = "shortcuts" | "feedback" | "command" | null;
interface AppContext {
  user: Viewer | null;
  digits: DigitSystem;
  theme: Theme;
  online: boolean;
  setDigits: (digit: DigitSystem) => void;
  setTheme: (theme: Theme) => void;
  show: (popup: Popup) => void;
}
const UI = createContext<AppContext | null>(null);
export function useApp() {
  const ctx = useContext(UI);
  if (!ctx) throw new Error("Missing UI context");
  return ctx;
}
const subscribe = (notify: () => void) => {
  window.addEventListener("online", notify);
  window.addEventListener("offline", notify);
  return () => {
    window.removeEventListener("online", notify);
    window.removeEventListener("offline", notify);
  };
};
const getOnline = () => navigator.onLine;
const serverOnline = () => true;
export function preference(name: string, value: string) {
  document.cookie = `SKY_${name}=${value}; Path=/; SameSite=Lax; Max-Age=31536000${location.protocol === "https:" ? "; Secure" : ""}`;
}
export function Provider({
  initialTheme,
  initialDigits,
  user,
  children,
}: {
  initialTheme: Theme;
  initialDigits: DigitSystem;
  user: Viewer | null;
  children: ReactNode;
}) {
  const locale = useLocale(),
    t = useTranslations();
  const [theme, setThemeValue] = useState(initialTheme);
  const [digits, setDigitValue] = useState(initialDigits);
  const [popup, setPopup] = useState<Popup>(null);
  const online = useSyncExternalStore(subscribe, getOnline, serverOnline);
  const show = useCallback(
    (popup: Popup) => {
      if (popup && !online) {
        toast(t("common.offline"));
        return;
      }
      setPopup(popup);
    },
    [online, t],
  );
  const setTheme = useCallback((v: Theme) => {
    setThemeValue(v);
    document.documentElement.dataset.theme = v;
    preference("THEME", v);
  }, []);
  const setDigits = useCallback((v: DigitSystem) => {
    setDigitValue(v);
    preference("DIGITS", v);
  }, []);
  const context = useMemo(
    () => ({ user, digits, theme, online, setDigits, setTheme, show }),
    [user, digits, theme, online, setDigits, setTheme, show],
  );
  useEffect(() => {
    function keys(e: KeyboardEvent) {
      if (e.isComposing || e.defaultPrevented) return;
      if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") {
        e.preventDefault();
        show(popup === "command" ? null : "command");
        return;
      }
      if (
        e.key === "?" &&
        !(e.target as Element)?.closest("input,textarea,select,[contenteditable]")
      ) {
        e.preventDefault();
        show("shortcuts");
      }
    }
    document.addEventListener("keydown", keys);
    return () => document.removeEventListener("keydown", keys);
  }, [popup, show]);
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/", updateViaCache: "none" })
        .catch(() => {
          /* Browsers may disable storage independently of cookies. */
        });
    };
    let idle: number | undefined;
    function start() {
      if (typeof window.requestIdleCallback === "function") {
        idle = window.requestIdleCallback(register, { timeout: 2500 });
      } else register();
    }
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      if (idle !== undefined) window.cancelIdleCallback(idle);
    };
  }, []);
  useEffect(() => {
    if (online) return;
    // Cached guest documents contain no cookies. Reapply device preferences locally.
    const frame = window.requestAnimationFrame(() => {
      const cookies = document.cookie.split("; ").map((v) => v.split("="));
      const { SKY_DIGITS: d, SKY_THEME: h } = Object.fromEntries(cookies);
      if (d === "arab" || d === "latn") setDigitValue(d);
      if (h === "dark" || h === "light" || h === "system") {
        setThemeValue(h);
        document.documentElement.dataset.theme = h;
      }
    });
    function guard(e: MouseEvent) {
      const link = (e.target as Element)?.closest("a");
      if (
        !link ||
        !link.href ||
        link.getAttribute("href")?.startsWith("#") ||
        link.origin !== location.origin
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      if (/^\/(ar|en)\/quick\/?$/.test(link.pathname)) location.assign(link.href);
      else toast(t("common.offline"));
    }
    document.addEventListener("click", guard, true);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("click", guard, true);
    };
  }, [online, t]);
  return (
    <UI.Provider value={context}>
      <Direction.Provider dir={dir(locale)}>
        {!online && (
          <div className="offline-banner no-print" role="status">
            {t("common.offline")}
          </div>
        )}
        {children}
        {popup === "command" && <Command />}
        {(popup === "feedback" || popup === "shortcuts") && <Support mode={popup} />}
        <Toaster
          dir={dir(locale)}
          position="bottom-center"
          theme={theme}
          closeButton
          toastOptions={{ className: "sky-toast" }}
        />
      </Direction.Provider>
    </UI.Provider>
  );
}
