"use client";
import { useTranslations, useLocale } from "next-intl";
import { localizedNumber } from "@/lib/calc/numerals";
import { Link, usePathname } from "@/i18n/navigation";
import { useApp } from "./provider";
import { Glyph } from "../ui/glyph";
export function Footer() {
  const path = usePathname(),
    t = useTranslations();
  const { show, digits } = useApp();
  const locale = useLocale();
  if (path.startsWith("/auth/")) return null;
  return (
    <footer className={`site-footer no-print ${path === "/" ? "night" : ""}`}>
      <div className="shell footer-row">
        <span>
          © {localizedNumber(new Date().getUTCFullYear(), locale, digits, { useGrouping: false })}{" "}
          {t("brand.name")}
        </span>
        <nav>
          <Link prefetch={false} href="/settings">
            {t("nav.settings")}
          </Link>
          <button onClick={() => show("shortcuts")}>{t("nav.shortcuts")}</button>
          <button onClick={() => show("feedback")}>{t("nav.feedback")}</button>
        </nav>
        <a href="#top">
          {t("nav.backTop")} <Glyph name="up" width={16} height={16} />
        </a>
      </div>
    </footer>
  );
}
