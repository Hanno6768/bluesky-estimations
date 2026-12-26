"use client";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
export default function Boundary({ reset }: { reset: () => void }) {
  const t = useTranslations();
  return (
    <div className="shell page empty">
      <h1>{t("common.error")}</h1>
      <p>{t("common.network")}</p>
      <Button onClick={reset}>{t("common.retry")}</Button>
    </div>
  );
}
