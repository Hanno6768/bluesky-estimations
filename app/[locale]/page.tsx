import "@/styles/home.css";
import { Skyline } from "@/components/illustrations/skyline";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { Link } from "@/i18n/navigation";
import { LinkPending } from "@/components/shell/link-pending";
import { viewer } from "@/lib/viewer";
import { pageMeta, type PageProps } from "@/lib/site";
import { Rule, SiteIllustration, TradeArt } from "@/components/illustrations/site";
import { Glyph } from "@/components/ui/glyph";
import { Button } from "@/components/ui/button";
import { DEFAULT_DIGITS, MODULES } from "@/lib/calc/constants";
import { localizedNumber } from "@/lib/calc/numerals";

export async function generateMetadata({ params }: PageProps) {
  return pageMeta((await params).locale, "brand.app");
}
export default async function Home({ params }: PageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [t, user, jar] = await Promise.all([getTranslations(), viewer(), cookies()]);
  const choice = jar.get("SKY_DIGITS")?.value;
  const digits = choice === "arab" || choice === "latn" ? choice : DEFAULT_DIGITS;
  return (
    <>
      <div className="hero">
        <div className="shell hero-inner">
          <div className="hero-copy">
            <div className="eyebrow">
              <Rule />
              {t("home.eyebrow")}
            </div>
            <h1>
              {t("home.title")} <em>{t("home.accent")}</em>
            </h1>
            <p>{t("home.sub")}</p>
            <div className="hero-actions">
              <Button asChild size="large" variant="gold">
                <Link prefetch={false} href="/quick">
                  {t("home.start")}
                  <Glyph name="arrow" />
                  <LinkPending />
                </Link>
              </Button>
              <Button asChild size="large" variant="secondary">
                <Link prefetch={false} href="/projects?new=1">
                  <Glyph name="plus" width={18} />
                  {t("home.project")}
                </Link>
              </Button>
            </div>
          </div>
          <SiteIllustration />
        </div>
      </div>
      <section className="calculator-index shell" aria-labelledby="tools">
        <div className="spread tools-heading">
          <h2 id="tools">{t("home.tools")}</h2>
          <p>{t("home.hint")}</p>
        </div>
        <div className="trade-index">
          {MODULES.map((key, index) => (
            <Link prefetch={false} className="trade-link" key={key} href={`/quick?module=${key}`}>
              <span className="trade-no mono" aria-hidden>
                {localizedNumber(index + 1, locale, digits, { minimumIntegerDigits: 2 })}
              </span>
              <TradeArt module={key} />
              <div className="trade-label">
                <h3>{t("modules." + key)}</h3>
                <p>{t("home." + key)}</p>
              </div>
              <span className="trade-arrow">
                <Glyph name="open" width={18} height={18} />
              </span>
              <LinkPending />
            </Link>
          ))}
        </div>
      </section>
      <section className="skyline">
        <div className="shell closing">
          <h2>
            {t("home.closing")} <em>{t("home.closingAccent")}</em>
          </h2>
          <p>{t("home.closingCopy")}</p>
          <Button asChild variant="gold">
            <Link prefetch={false} href={user ? "/projects" : "/projects?new=1"}>
              {t(user ? "home.view" : "home.project")}
              <Glyph name="open" width={17} height={17} />
            </Link>
          </Button>
        </div>
        <Skyline />
      </section>
    </>
  );
}
