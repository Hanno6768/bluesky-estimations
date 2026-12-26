import Image from "next/image";
import { notFound } from "next/navigation";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { localMode } from "@/lib/server/config";
import { designs, signature } from "@/lib/brand";
import { pageMeta, type PageProps } from "@/lib/site";
import "./review.css";

export async function generateMetadata({ params }: PageProps) {
  return pageMeta((await params).locale, "logoReview.title", "/brand-preview", false);
}

export default async function LogoReview({ params }: PageProps) {
  if (!localMode()) notFound();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations();
  return (
    <div className="shell page review">
      <div className="review-intro">
        <div>
          <h1>{t("logoReview.title")}</h1>
          <p>{t("logoReview.hint")}</p>
        </div>
      </div>
      <div className="review-art">
        {designs.map((choice) => (
          <section
            key={choice}
            aria-labelledby={"choice-" + choice}
            className={"review-option format-" + choice}
          >
            <div className="review-key">
              <h2 id={"choice-" + choice}>{t("logoReview." + choice)}</h2>
              <p>{t("logoReview." + choice + "Use")}</p>
            </div>
            {(["light", "dark"] as const).map((theme) => {
              const { src, width, height } = signature(choice, locale, theme);
              return (
                <a
                  key={theme}
                  className={"review-" + theme}
                  href={src}
                  download
                  aria-label={t("logoReview.download", {
                    style: t("logoReview." + choice),
                    theme: t("settings." + theme),
                  })}
                >
                  <span>{t("settings." + theme)}</span>
                  <Image
                    src={src}
                    alt={t("brand.name")}
                    width={width}
                    height={height}
                    loading="eager"
                    unoptimized
                  />
                </a>
              );
            })}
          </section>
        ))}
      </div>
    </div>
  );
}
