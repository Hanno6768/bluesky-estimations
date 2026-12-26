"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Dialog } from "@/components/ui/dialog";
import { Field } from "@/components/ui/forms";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/shell/provider";
import { Calculator } from "@/components/estimate/calculator";
import { TradeSelector } from "@/components/estimate/navigator";
import type { ProjectItem } from "@/lib/contracts/projects";
import { PROJECT_LIMITS, projectLabelSchema } from "@/lib/contracts/projects";
import { type CalcInput, type ModuleId } from "@/lib/calc";

type Props = {
  current?: ProjectItem;
  close: () => void;
  save: (label: string, input: CalcInput) => void;
};

export function ItemDialog({ current, close, save }: Props) {
  const t = useTranslations();
  const { online } = useApp();
  const [module, select] = useState<ModuleId>(current?.input.module ?? "concrete");
  const [label, setLabel] = useState(current?.label ?? "");
  const [error, setError] = useState("");
  function submit(input: CalcInput) {
    const parsed = projectLabelSchema.safeParse(label);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      document.getElementById("item-name")?.focus();
      return;
    }
    save(label.trim(), input);
  }
  return (
    <Dialog
      open
      title={t(current ? "projects.editItem" : "projects.add")}
      onOpenChange={close}
      className="item-dialog"
    >
      <Field
        id="item-name"
        label={t("projects.itemName")}
        error={error ? t("validation." + error, { max: PROJECT_LIMITS.label }) : undefined}
      >
        <input
          id="item-name"
          dir="auto"
          className="control"
          maxLength={PROJECT_LIMITS.label}
          value={label}
          onChange={(e) => {
            setLabel(e.target.value);
            setError("");
          }}
          required
          aria-invalid={!!error}
          aria-describedby={error ? "item-name-help" : undefined}
        />
      </Field>
      {!current && <TradeSelector value={module} onChange={select} />}
      <Calculator key={module} module={module} initial={current?.input} embedded>
        {(input) => (
          <Button disabled={!online} onClick={() => submit(input)}>
            {t("projects.saveItem")}
          </Button>
        )}
      </Calculator>
    </Dialog>
  );
}
export function RenameDialog({
  current,
  save,
  close,
}: {
  current: ProjectItem;
  save: (label: string) => void;
  close: () => void;
}) {
  const t = useTranslations();
  const { online } = useApp();
  const [label, set] = useState(current.label),
    [error, setError] = useState("");
  return (
    <Dialog open title={t("projects.rename")} onOpenChange={close}>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (!online) return;
          const parsed = projectLabelSchema.safeParse(label);
          if (!parsed.success) {
            setError(parsed.error.issues[0].message);
            return;
          }
          save(label.trim());
        }}
      >
        <Field
          id="rename"
          label={t("projects.itemName")}
          error={error ? t("validation." + error, { max: PROJECT_LIMITS.label }) : undefined}
        >
          <input
            id="rename"
            aria-describedby={error ? "rename-help" : undefined}
            maxLength={PROJECT_LIMITS.label}
            dir="auto"
            required
            className="control"
            value={label}
            onChange={(e) => {
              set(e.target.value);
              setError("");
            }}
            aria-invalid={!!error}
          />
        </Field>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button disabled={!online} type="submit">
            {t("common.save")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
