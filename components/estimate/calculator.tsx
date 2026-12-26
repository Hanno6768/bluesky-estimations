"use client";
import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/mini";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Glyph } from "@/components/ui/glyph";
import { useApp } from "@/components/shell/provider";
import { EstimateFields } from "./fields";
import { ResultPanel } from "./results";
import {
  calculateWithWorking,
  scaleMaterial,
  formatNumber,
  type ModuleId,
  type CalcInput,
} from "@/lib/calc";
import { defaults, formSchema, type RawFields } from "@/lib/form-input";
import { recall, remember } from "@/lib/client";
import { offerCalculation, offeredCalculation } from "@/lib/guest";
import { usePresentation } from "./use-presentation";
import { materialUnit, materialName } from "@/lib/presentation";

type Props = {
  module: ModuleId;
  initial?: CalcInput;
  embedded?: boolean;
  children?: (input: CalcInput) => ReactNode;
};

export function Calculator({ module, initial, embedded = false, children }: Props) {
  const t = useTranslations(),
    locale = useLocale(),
    { user, digits } = useApp();
  const context = usePresentation();
  const cacheKey = "quick-" + module;
  const schema = useMemo(() => formSchema(module), [module]);
  const form = useForm<RawFields, unknown, CalcInput>({
    defaultValues: defaults(module, initial),
    resolver: zodResolver(schema, undefined, { mode: "sync" }),
    mode: "onChange",
    reValidateMode: "onChange",
    shouldFocusError: true,
  });
  const {
    control,
    reset,
    handleSubmit,
    getValues,
    formState: { errors, isDirty },
  } = form;
  const fields = useWatch({ control }) as RawFields;
  // An untouched form cannot have a result. Run the resolver on explicit submit even when empty.
  const parsed = useMemo(
    () => (fields.height || fields.area || fields.volume ? schema.safeParse(fields) : null),
    [schema, fields],
  );
  const identity = parsed?.success ? JSON.stringify(parsed.data) : "";
  const [ready, setReady] = useState(initial ? JSON.stringify(initial) : "");
  const [announcement, setAnnouncement] = useState<{ key: string; message: string } | null>(null);
  const [submission, setSubmission] = useState(0);
  const mounted = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const calculated = useMemo(() => {
    if (!ready) return null;
    const input: CalcInput = JSON.parse(ready);
    return { input, ...calculateWithWorking(input) };
  }, [ready]);
  const pending = !!identity && ready !== identity;
  const result = identity && !pending ? calculated : null;
  useEffect(() => {
    if (embedded || initial) return;
    const value = recall(cacheKey);
    if (value)
      try {
        const draft = z.record(z.string(), z.string()).safeParse(JSON.parse(value));
        if (draft.success) reset({ ...defaults(module), ...draft.data });
      } catch {
        remember(cacheKey, null);
      }
    mounted.current = true;
  }, [cacheKey, embedded, initial, module, reset]);
  useEffect(() => {
    if (!embedded && mounted.current) remember(cacheKey, JSON.stringify(getValues()));
    if (!identity) {
      if (!user && !embedded && isDirty && offeredCalculation()?.module === module)
        offerCalculation(null);
      return;
    }
    const timer = window.setTimeout(() => setReady(identity), 180);
    return () => clearTimeout(timer);
  }, [identity, cacheKey, embedded, getValues, fields, user, isDirty, module]);
  useEffect(() => {
    if (!result) return;
    if (!user && !embedded) offerCalculation(result.input);
    const values = result.result.materials
      .map((raw) => {
        const line = scaleMaterial(raw);
        return (
          materialName(line, context) +
          " " +
          formatNumber(line.quantity, locale, digits) +
          " " +
          materialUnit(line, context)
        );
      })
      .join(" · ");
    const timer = window.setTimeout(
      () =>
        setAnnouncement({
          key: identity,
          message: [
            t("calc.valid"),
            result.result.isPlaceholder ? t("common.preliminary") : "",
            values,
          ]
            .filter(Boolean)
            .join(". "),
        }),
      240,
    );
    return () => clearTimeout(timer);
  }, [result, identity, submission, embedded, user, t, locale, digits, context]);
  function clear() {
    const previous = getValues();
    const cleared = Object.fromEntries(Object.keys(previous).map((key) => [key, ""]));
    reset({ ...cleared, ...defaults(module) });
    if (!embedded && !user) offerCalculation(null);
    setReady("");
    setAnnouncement(null);
    toast(t("calc.clear"), { action: { label: t("common.undo"), onClick: () => reset(previous) } });
  }
  const submit = (event: FormEvent<HTMLFormElement>) =>
    handleSubmit((input) => {
      setReady(JSON.stringify(input));
      setAnnouncement(null);
      setSubmission((n) => n + 1);
      window.requestAnimationFrame(() => {
        const region = panel.current;
        if (!region) return;
        region.focus({ preventScroll: true });
        const { top } = region.getBoundingClientRect();
        const formBottom = region.previousElementSibling?.getBoundingClientRect().bottom;
        // A phone puts the results below a tall form. Reveal the warning and
        // quantities together even if part of the panel is already visible.
        const stacked = formBottom !== undefined && formBottom <= top + 1;
        if (stacked || top < 0 || top > innerHeight * 0.5)
          region.scrollIntoView({ block: "start" });
      });
    })(event);
  return (
    <div className={"calculator" + (embedded ? " embedded" : "")}>
      <FormProvider {...form}>
        <form
          className="panel inputs no-print"
          noValidate
          onSubmit={submit}
          aria-label={t("calc.inputs")}
          autoComplete="off"
        >
          <div className="panel-head">
            <h2>{t("modules." + module)}</h2>
            <Button variant="ghost" size="small" onClick={clear}>
              <Glyph name="reset" width={15} height={15} />
              {t("calc.reset")}
            </Button>
          </div>
          <div className="estimate-fields">
            <EstimateFields module={module} values={fields} />
          </div>
          <div className="calculate-footer">
            <Button type="submit" size="large">
              {t("calc.calculate")}
              <Glyph name="arrow" width={18} />
            </Button>
            <span className="caption">{t("calc.live")}</span>
          </div>
        </form>
      </FormProvider>
      <div
        ref={panel}
        tabIndex={-1}
        className="result-holder"
        aria-label={t("calc.results")}
        role="region"
      >
        <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
          {result && announcement?.key === identity ? announcement.message : ""}
        </span>
        <ResultPanel
          fields={fields}
          module={module}
          estimate={
            pending && calculated && parsed?.success
              ? { ...calculated, input: parsed.data }
              : result
          }
          pending={pending}
          invalid={!identity && Object.keys(errors).length > 0}
          embedded={embedded}
        >
          {parsed?.success && children?.(parsed.data)}
        </ResultPanel>
      </div>
    </div>
  );
}
