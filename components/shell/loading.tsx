import { useTranslations } from "next-intl";

export default function Loading() {
  const t = useTranslations();
  return (
    <div className="shell page loading" aria-live="polite" aria-busy="true">
      <span className="sr-only">{t("common.loading")}</span>
      <div className="skeleton w-1/3 h-9" />
      <div className="skeleton h-12" />
      <div className="grid sm:grid-cols-2 gap-6">
        <div className="skeleton h-80" />
        <div className="skeleton h-80" />
      </div>
    </div>
  );
}
