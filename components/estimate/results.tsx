"use client";
import { useState, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { useApp } from "@/components/shell/provider";
import { usePresentation } from "./use-presentation";
import { PrintHeader } from "./print-header";
import { Button } from "@/components/ui/button";
import { Glyph } from "@/components/ui/glyph";
import type { RawFields } from "@/lib/form-input";
import { MeasurementGuide } from "./measurement-guide";
import { breakdown, materialName, recap, materialUnit } from "@/lib/presentation";
import { referencesFor } from "@/lib/references";
import { downloadExport, type ExportRequest } from "@/lib/export/download";
import {
  BED_MORTAR,
  JOINT_CM,
  MASONRY_WASTE_PERCENT,
  PAINT_COVERAGE,
  MORTAR_RATES,
  PLASTER_MORTAR,
  TILE_WASTE_PERCENT,
  formatNumber,
  scaleMaterial,
  materialKey,
  isCurrentResult,
  calculateWithWorking,
  FORMULA_PLACEHOLDERS,
  type CalcWorking,
  type MaterialLine,
  type CalcResult,
  type CalcInput,
  type ModuleId,
} from "@/lib/calc";

export function Preliminary({ show, detail = false }: { show: boolean; detail?: boolean }) {
  const t = useTranslations("common");
  if (!show) return null;
  return (
    <div className="preliminary" role="note">
      <Glyph name="alert" width={17} height={17} />
      <div>
        <strong>{t("preliminary")}</strong>
        {detail && <p>{t("guard")}</p>}
      </div>
    </div>
  );
}
function useMaterial() {
  const context = usePresentation();
  const { locale, digits } = context;
  return (raw: MaterialLine) => {
    const line = scaleMaterial(raw);
    return {
      label: materialName(line, context),
      value: formatNumber(line.quantity, locale, digits),
      unit: materialUnit(line, context),
    };
  };
}
export function Materials({
  lines,
  compact = false,
  pending = false,
}: {
  lines: MaterialLine[];
  compact?: boolean;
  pending?: boolean;
}) {
  const t = useTranslations(),
    display = useMaterial();
  return (
    <div className="material-schedule">
      <table
        aria-label={t("calc.results")}
        className={"material-table" + (compact ? " compact" : "")}
      >
        <thead>
          <tr>
            <th scope="col">{t("calc.material")}</th>
            <th scope="col">{t("calc.quantity")}</th>
            <th scope="col">{t("calc.unit")}</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((raw) => {
            const line = display(raw);
            return (
              <tr key={materialKey(raw)}>
                <th scope="row">
                  {pending ? <span className="pending-value" /> : <bdi>{line.label}</bdi>}
                </th>
                <td>
                  {pending ? (
                    <span className="pending-value" />
                  ) : (
                    <span key={line.value} className="material-value mono" dir="ltr">
                      {line.value}
                    </span>
                  )}
                </td>
                <td>{pending ? null : line.unit}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
export function Recap({ input }: { input: CalcInput }) {
  const t = useTranslations();
  const context = usePresentation();
  return (
    <div className="input-recap">
      <h3>{t("calc.recap")}</h3>
      <dl>
        {recap(input, context).map(({ label, value }) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              <bdi>{value}</bdi>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
export function Assumptions({
  input,
  working,
  pending = false,
}: {
  input: CalcInput;
  working?: CalcWorking;
  pending?: boolean;
}) {
  const [shown, setShown] = useState(false);
  const { module } = input;
  const t = useTranslations();
  const context = usePresentation();
  const { locale, digits } = context;
  const n = (value: number) => formatNumber(value, locale, digits);
  return (
    <details className="assumptions" onToggle={(e) => setShown(e.currentTarget.open)}>
      <summary>
        {t("calc.explain")}
        <Glyph name="chevron" width={17} height={17} />
      </summary>
      <div>
        <p>
          {t("calc.assumptions." + module, {
            joint: n(JOINT_CM),
            pieces: n(MASONRY_WASTE_PERCENT.pieces),
            mortar: n(MASONRY_WASTE_PERCENT.mortar),
            primer: n(PAINT_COVERAGE.primerM2PerGallon),
            paint: n(PAINT_COVERAGE.paintM2PerGallon),
            ratio: module === "plastering" ? PLASTER_MORTAR : BED_MORTAR,
            cement: n(MORTAR_RATES[PLASTER_MORTAR].cementKg),
            sand: n(MORTAR_RATES[PLASTER_MORTAR].sandM3),
            waste: n(TILE_WASTE_PERCENT),
          })}
        </p>
        {!pending && (shown || working) && (
          <div className="input-recap work">
            <h4>{t("working.title")}</h4>
            <dl>
              {breakdown(working ?? calculateWithWorking(input).working, context).map((row) => (
                <div key={row.label}>
                  <dt>{row.label}</dt>
                  <dd>
                    <bdi>{row.value}</bdi>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
        <p>{t("calc.rounding")}</p>
        {shown && FORMULA_PLACEHOLDERS[module] && (
          <div className="reference-links no-print">
            <h4>{t("references.title")}</h4>
            {referencesFor(input).map(({ key, href }) => (
              <a key={key} href={href} rel="noreferrer noopener" target="_blank">
                <span>
                  {t("references." + key)}
                  <span className="sr-only"> {t("references.newTab")}</span>
                </span>
                <Glyph name="open" width={14} height={14} />
              </a>
            ))}
          </div>
        )}
      </div>
    </details>
  );
}
export function ExportButton({
  source,
  disabled,
  primary = false,
}: {
  source: { input: CalcInput } | { projectId: string };
  disabled?: boolean;
  primary?: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const t = useTranslations(),
    locale = useLocale(),
    { digits, online } = useApp();
  async function start() {
    setBusy(true);
    try {
      const body: ExportRequest = { ...source, locale, digits };
      await downloadExport(body);
    } catch (error) {
      toast.error(
        t(
          error instanceof Error && error.message === "RATE_LIMITED"
            ? "common.rate"
            : "common.exportFailed",
        ),
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Button
      variant={primary ? "default" : "secondary"}
      onClick={start}
      disabled={disabled || busy || !online}
      aria-busy={busy}
      data-testid="export"
    >
      <Glyph name="download" width={18} height={18} />
      {t(busy ? "common.exporting" : "common.excel")}
    </Button>
  );
}
export function CopyButton({
  title,
  lines,
  result,
  input,
  preliminary,
}: {
  title: string;
  lines: MaterialLine[];
  result?: CalcResult;
  input?: CalcInput;
  preliminary: boolean;
}) {
  const t = useTranslations(),
    display = useMaterial(),
    context = usePresentation();
  const copy = async () => {
    const parts = [t("brand.name"), title];
    if (preliminary) parts.push(t("common.preliminary"), t("common.guard"));
    if (result) parts.push(t("common.version") + " " + result.formulaVersion);
    parts.push(
      "",
      t("calc.results"),
      ...lines.map((l) => {
        const m = display(l);
        return m.label + " — " + m.value + " " + m.unit;
      }),
    );
    if (input)
      parts.push(
        "",
        t("calc.recap"),
        ...recap(input, context).map((row) => row.label + " — " + row.value),
      );
    if (input && result && isCurrentResult(result))
      parts.push(
        "",
        t("working.title"),
        ...breakdown(calculateWithWorking(input).working, context).map(
          (row) => row.label + " — " + row.value,
        ),
      );
    parts.push("", t("calc.rounding"));
    try {
      await navigator.clipboard.writeText(parts.join("\n"));
      toast.success(t("common.copied"));
    } catch {
      toast.error(t("common.copyFailed"));
    }
  };
  return (
    <Button variant="ghost" size="small" onClick={copy}>
      <Glyph name="copy" width={16} height={16} />
      {t("common.copy")}
    </Button>
  );
}
export function PrintButton() {
  const t = useTranslations();
  return (
    <Button variant="ghost" size="small" onClick={() => window.print()}>
      <Glyph name="print" width={16} height={16} />
      {t("common.print")}
    </Button>
  );
}

export function ResultPanel({
  module,
  fields,
  estimate,
  invalid,
  pending,
  children,
  embedded = false,
}: {
  module: ModuleId;
  fields: RawFields;
  estimate: { input: CalcInput; result: CalcResult; working: CalcWorking } | null;
  invalid: boolean;
  pending: boolean;
  children?: ReactNode;
  embedded?: boolean;
}) {
  const t = useTranslations();
  return (
    <section
      className="panel results"
      aria-busy={pending}
      inert={pending}
      aria-labelledby="result-title"
      data-testid="results"
    >
      <div className="panel-head">
        <h2 id="result-title">{t("calc.results")}</h2>
        {estimate && (
          <span className="live-indicator no-print">
            {t(pending ? "calc.pending" : "calc.preview")}
          </span>
        )}
      </div>
      {!estimate ? (
        <div className="no-result">
          <MeasurementGuide module={module} fields={fields} />
          <h3>{t(pending ? "calc.pending" : invalid ? "calc.invalid" : "calc.empty")}</h3>
          {!invalid && <p>{t("calc.emptyBody")}</p>}
        </div>
      ) : (
        <>
          {!embedded && !pending && <PrintHeader preliminary={estimate.result.isPlaceholder} />}
          <Preliminary show={estimate.result.isPlaceholder} detail />
          <Materials lines={estimate.result.materials} pending={pending} />
          <Recap input={estimate.input} />
          <div className="version">
            {t("common.version")} <bdi>{estimate.result.formulaVersion}</bdi>
          </div>
          {isCurrentResult(estimate.result) && (
            <Assumptions input={estimate.input} working={estimate.working} pending={pending} />
          )}
          <div className="result-actions no-print">
            {children}
            {!embedded && (
              <>
                <ExportButton source={{ input: estimate.input }} />
                <div className="other-actions">
                  <CopyButton
                    title={t("modules." + module)}
                    lines={estimate.result.materials}
                    result={estimate.result}
                    input={estimate.input}
                    preliminary={estimate.result.isPlaceholder}
                  />
                  <PrintButton />
                </div>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
