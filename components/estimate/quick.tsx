"use client";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { MODULES, type CalcInput } from "@/lib/calc";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Glyph } from "@/components/ui/glyph";
import { useApp } from "@/components/shell/provider";
import { offerCalculation } from "@/lib/guest";
import { Calculator } from "./calculator";
import { TradeSelector } from "./navigator";

const SaveDialog = dynamic(() => import("@/components/projects/save-dialog"));
export default function Quick() {
  const t = useTranslations(),
    search = useSearchParams(),
    { user, online } = useApp();
  const [saving, setSaving] = useState<CalcInput | null>(null);
  const trade = MODULES.find((key) => key === search.get("module")) ?? "concrete";
  return (
    <div className="shell page quick">
      <div className="spread page-head">
        <h1>{t("calc.title")}</h1>
        <span className="only-print">{t("modules." + trade)}</span>
        <Link className="page-link no-print" prefetch={false} href="/projects">
          {t("nav.projects")}
          <Glyph name="open" width={17} />
        </Link>
      </div>
      <TradeSelector
        value={trade}
        onChange={(next) => {
          const url = new URL(location.href);
          url.searchParams.set("module", next);
          window.history.pushState(null, "", url);
        }}
      />
      <Calculator module={trade} key={trade}>
        {(input) =>
          user ? (
            <Button disabled={!online} onClick={() => setSaving(input)}>
              <Glyph name="plus" width={18} />
              {t("calc.save")}
            </Button>
          ) : (
            <Button asChild={online} disabled={!online}>
              {online ? (
                <Link
                  prefetch={false}
                  href="/auth/sign-in?from=quick"
                  onClick={() => offerCalculation(input)}
                >
                  <Glyph name="plus" width={18} />
                  {t("calc.save")}
                </Link>
              ) : (
                t("calc.save")
              )}
            </Button>
          )
        }
      </Calculator>
      {saving && <SaveDialog input={saving} close={() => setSaving(null)} />}
    </div>
  );
}
