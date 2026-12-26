import { useLocale, useTranslations } from "next-intl";

/** Margin boxes reserve sheet space. Negative fixed offsets can overlap another page. */
export function PrintHeader({ preliminary }: { preliminary: boolean }) {
  const t = useTranslations();
  const rtl = useLocale() === "ar";
  // Only trusted translation entries go into print styles. Project text lives in HTML.
  const brand = JSON.stringify(t("brand.name"));
  const status = JSON.stringify(preliminary ? t("common.preliminary") : "");
  const start = rtl ? "right" : "left";
  const end = rtl ? "left" : "right";
  return (
    <style media="print">{`
      @page {
        @top-${start} {
          content: ${brand};
          font: 760 10pt var(--body);
          color: #122f3d;
          background: url("/brand/mark.svg") ${start} center / 11mm auto no-repeat;
          padding-${start}: 13.5mm;
        }
        @top-${end} {
          content: ${status};
          font: 750 8.5pt var(--body);
          color: #644012;
        }
      }
    `}</style>
  );
}
