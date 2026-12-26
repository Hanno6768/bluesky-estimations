"use client";
import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useRouter } from "@/i18n/navigation";
import { calculate, type CalcInput } from "@/lib/calc";
import { Recap, Preliminary, Materials } from "@/components/estimate/results";
import {
  PROJECT_LIMITS,
  projectLabelSchema,
  projectNameSchema,
  type ProjectSummary,
} from "@/lib/contracts/projects";
import {
  loadProjects,
  loadProject,
  newItemId,
  createProject,
  updateProject,
  draft,
} from "@/lib/project-client";
import { errorKey } from "@/lib/client";
import { offerCalculation } from "@/lib/guest";
import { Dialog } from "@/components/ui/dialog";
import { Field, SelectField } from "@/components/ui/forms";
import { Button } from "@/components/ui/button";
import { useApp } from "@/components/shell/provider";
const schema = z
  .object({ id: z.string(), name: projectNameSchema.or(z.literal("")), label: projectLabelSchema })
  .refine((data) => data.id !== "" || !!data.name, { path: ["name"], message: "requiredText" });
export default function SaveDialog({ input, close }: { input: CalcInput; close: () => void }) {
  const t = useTranslations(),
    router = useRouter(),
    { online } = useApp();
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { id: "", name: "", label: t("modules." + input.module) },
  });
  const id = useWatch({ name: "id", control });
  const result = calculate(input);
  useEffect(() => {
    const controller = new AbortController();
    loadProjects(controller.signal)
      .then((data) => {
        setProjects(data);
        if (data.length) setValue("id", data[0].id);
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setProjects([]);
          setError("root", { message: t(errorKey(e)) });
        }
      });
    return () => controller.abort();
  }, [setValue, setError, t]);
  const submit = handleSubmit(async (values) => {
    const item = { id: newItemId(), label: values.label, input };
    try {
      const current = values.id ? await loadProject(values.id) : null;
      if (current && current.items.length >= PROJECT_LIMITS.items) {
        setError("root", { message: t("projects.limit") });
        return;
      }
      const body = current ? draft(current) : { name: values.name, items: [] };
      const payload = { ...body, items: [...body.items, item] };
      const project = current
        ? await updateProject(current.id, current.version, payload)
        : await createProject(payload);
      offerCalculation(null);
      toast.success(t("projects.added"));
      close();
      router.push("/projects/" + project.id);
      router.refresh();
    } catch (e) {
      setError("root", { message: t(errorKey(e)) });
    }
  });
  return (
    <Dialog
      open
      title={t("calc.save")}
      onOpenChange={() => {
        if (!isSubmitting) close();
      }}
    >
      <form onSubmit={submit} noValidate>
        <div className="stack">
          <details className="check-save">
            <summary>
              {t("modules." + input.module)} · {t("calc.recap")}
            </summary>
            <Preliminary show={result.isPlaceholder} />
            <Materials lines={result.materials} compact />
            <Recap input={input} />
          </details>
          {projects === null ? (
            <div className="skeleton h-20" aria-label={t("common.loading")} />
          ) : (
            <>
              <SelectField
                id="save-project"
                label={t("projects.select")}
                value={id}
                onChange={(v) => setValue("id", v)}
                options={[
                  { label: t("projects.new"), value: "" },
                  ...projects.map((p) => ({ label: p.name, value: p.id })),
                ]}
              />
              {!id && (
                <Field
                  label={t("projects.name")}
                  id="save-name"
                  error={
                    errors.name
                      ? t(
                          errors.name.message === "invalidText"
                            ? "validation.invalidText"
                            : "validation.requiredText",
                        )
                      : undefined
                  }
                >
                  <input
                    id="save-name"
                    aria-describedby={errors.name ? "save-name-help" : undefined}
                    {...register("name")}
                    dir="auto"
                    maxLength={PROJECT_LIMITS.name}
                    className="control"
                    required
                    aria-invalid={!!errors.name}
                  />
                </Field>
              )}
              <Field
                label={t("projects.itemName")}
                id="save-label"
                error={
                  errors.label
                    ? t(
                        errors.label.message === "invalidText"
                          ? "validation.invalidText"
                          : "validation.requiredText",
                      )
                    : undefined
                }
              >
                <input
                  className="control"
                  id="save-label"
                  aria-describedby={errors.label ? "save-label-help" : undefined}
                  dir="auto"
                  {...register("label")}
                  required
                  maxLength={PROJECT_LIMITS.label}
                  aria-invalid={!!errors.label}
                />
              </Field>
            </>
          )}
          {errors.root && (
            <p role="alert" className="error-text">
              {errors.root.message}
            </p>
          )}
        </div>
        <div className="dialog-actions">
          <Button variant="secondary" disabled={isSubmitting} onClick={close}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={!online || isSubmitting || !projects}>
            {t(isSubmitting ? "projects.saving" : "common.save")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
