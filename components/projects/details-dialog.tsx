"use client";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/forms";
import { PROJECT_LIMITS } from "@/lib/contracts/projects";
import { blankDetails, detailsSchema, detailsOf, type Details } from "@/lib/project-client";
import { errorKey } from "@/lib/client";
import { useApp } from "@/components/shell/provider";

export function DetailsDialog({
  current,
  save,
  close,
}: {
  current?: Details;
  save: (data: Details) => Promise<void> | void;
  close: () => void;
}) {
  const t = useTranslations();
  const { online } = useApp();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<Details>({
    resolver: zodResolver(detailsSchema),
    defaultValues: current ? detailsOf(current) : blankDetails,
    mode: "onBlur",
  });
  const submit = handleSubmit(async (data) => {
    if (!online) return;
    try {
      await save(data);
    } catch (error) {
      setError("root", { message: t(errorKey(error)) });
    }
  });
  const field = (name: keyof Details) => {
    const id = "project-" + name;
    const max = name === "date" ? undefined : PROJECT_LIMITS[name];
    const error = errors[name]
      ? t(name === "date" ? "validation.date" : "validation." + errors[name]?.message, {
          max: max ?? 0,
        })
      : undefined;
    const props = {
      className: "control",
      id,
      ...register(name),
      maxLength: max,
      "aria-invalid": Boolean(error),
      "aria-describedby": error ? id + "-help" : undefined,
    };
    return (
      <Field
        label={t("projects." + name) + (name === "name" ? "" : " · " + t("common.optional"))}
        id={id}
        error={error}
      >
        {name === "notes" ? (
          <textarea rows={3} {...props} dir="auto" />
        ) : (
          <input
            type={name === "date" ? "date" : "text"}
            dir="auto"
            required={name === "name"}
            {...props}
          />
        )}
      </Field>
    );
  };
  return (
    <Dialog
      open
      onOpenChange={() => {
        if (!isSubmitting) close();
      }}
      title={t(current ? "projects.edit" : "projects.newTitle")}
      className="details-dialog"
    >
      <form noValidate onSubmit={submit}>
        <div className="stack">
          {field("name")}
          <div className="two-fields">
            {field("client")}
            {field("location")}
          </div>
          {field("date")}
          {field("notes")}
          {errors.root && (
            <p className="error-text" role="alert">
              {errors.root.message}
            </p>
          )}
        </div>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={close} disabled={isSubmitting}>
            {t("common.cancel")}
          </Button>
          <Button type="submit" disabled={isSubmitting || !online}>
            {t(isSubmitting ? "projects.saving" : current ? "common.save" : "projects.create")}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
