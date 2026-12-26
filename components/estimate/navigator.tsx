"use client";
import { useTranslations } from "next-intl";
import { MODULES, type ModuleId } from "@/lib/calc/constants";
import { Segments } from "../ui/forms";
import { TradeArt } from "../illustrations/site";

export function TradeSelector({
  value,
  onChange,
}: {
  value: ModuleId;
  onChange: (module: ModuleId) => void;
}) {
  const t = useTranslations();
  return (
    <Segments
      className="trade-selector no-print"
      label={t("calc.choose")}
      hideLabel
      value={value}
      onChange={onChange}
      options={MODULES.map((module) => ({
        value: module,
        label: (
          <>
            <TradeArt module={module} />
            <span>{t("short." + module)}</span>
          </>
        ),
      }))}
    />
  );
}
