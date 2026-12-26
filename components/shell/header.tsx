"use client";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { toast } from "sonner";
import { Link, usePathname } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Glyph } from "@/components/ui/glyph";
import dynamic from "next/dynamic";
import { allowNavigation, clearDeviceDrafts, request } from "@/lib/client";
import { useApp, preference } from "./provider";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";
import { LinkPending } from "./link-pending";

const AccountMenu = dynamic(() => import("./account-menu"));
const Drawer = dynamic(() => import("@/components/ui/dialog").then((m) => m.Dialog));

export function LanguageSwitch() {
  const locale = useLocale(),
    t = useTranslations("nav");
  const next = locale === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      className="language"
      aria-label={t("switch")}
      onClick={() => {
        const url = new URL(location.href);
        url.pathname = url.pathname.replace(/^\/(ar|en)(?=\/|$)/, "/" + next);
        preference("LOCALE", next);
        location.assign(url);
      }}
    >
      <Glyph name="globe" width="17" height="17" />
      <span lang={next}>{t("language")}</span>
    </button>
  );
}
export function Header() {
  const path = usePathname(),
    t = useTranslations(),
    locale = useLocale();
  const { user, show, online } = useApp();
  const [open, setOpen] = useState(false);
  if (path.startsWith("/auth/")) return null;
  const links = [
    ["/", "home"],
    ["/quick", "quick"],
    ["/projects", "projects"],
  ] as const;
  async function signOut() {
    if (!allowNavigation()) return;
    try {
      await request("/api/auth/sign-out", "POST", {});
      clearDeviceDrafts();
      location.replace("/" + locale);
    } catch {
      toast.error(t("common.network"));
    }
  }
  const extra = [
    ...(user?.role === "admin" ? [["/admin", "admin"]] : []),
    ["/settings", "settings"],
  ];
  const navLinks = links.map(([href, key]) => (
    <Link
      prefetch={false}
      key={key}
      href={href}
      aria-current={
        path === href || (href !== "/" && path.startsWith(href + "/")) ? "page" : undefined
      }
      onClick={() => setOpen(false)}
    >
      {t("nav." + key)}
      <LinkPending />
    </Link>
  ));
  return (
    <header className="site-header no-print" id="top">
      <div className="shell top-bar">
        <Brand />
        <nav aria-label={t("nav.navigate")} className="top-links">
          {navLinks}
        </nav>
        <div className="tools">
          <button
            type="button"
            className="tool-command"
            aria-label={t("nav.search") + " · " + t("nav.commandKey")}
            aria-keyshortcuts="Control+k Meta+k"
            title={t("nav.search")}
            onClick={() => show("command")}
          >
            <Glyph name="search" width={18} height={18} />
            <kbd>{t("nav.commandKey")}</kbd>
          </button>
          <div className="preferences">
            <LanguageSwitch />
            <ThemeToggle />
          </div>
          {user ? (
            <AccountMenu user={user} links={extra} signOut={signOut} />
          ) : (
            <Button variant="ink" className="sign-link" asChild>
              <Link prefetch={false} href="/auth/sign-in">
                {t("nav.signIn")}
                <Glyph name="open" width={16} height={16} />
              </Link>
            </Button>
          )}
          <Button
            className="hamburger"
            disabled={!online}
            variant="ghost"
            size="icon"
            aria-label={t("nav.menu")}
            onClick={() => setOpen(true)}
          >
            <Glyph name="menu" />
          </Button>
        </div>
      </div>
      {open && (
        <Drawer drawer title={t("nav.menu")} open={open} onOpenChange={setOpen}>
          <nav className="drawer-links">
            {navLinks}
            {extra.map(([href, key]) => (
              <Link href={href} key={key} onClick={() => setOpen(false)}>
                {t("nav." + key)}
              </Link>
            ))}
          </nav>
          <div className="drawer-tools">
            {(["command", "shortcuts", "feedback"] as const).map((key) => (
              <button
                key={key}
                onClick={() => {
                  setOpen(false);
                  show(key);
                }}
              >
                {t(key === "command" ? "nav.search" : "nav." + key)}
              </button>
            ))}
          </div>
          {user ? (
            <Button disabled={!online} onClick={signOut}>
              {t("nav.signOut")}
            </Button>
          ) : (
            <Button asChild>
              <Link prefetch={false} href="/auth/sign-in" onClick={() => setOpen(false)}>
                {t("nav.signIn")}
                <Glyph name="arrow" />
              </Link>
            </Button>
          )}
        </Drawer>
      )}
    </header>
  );
}
