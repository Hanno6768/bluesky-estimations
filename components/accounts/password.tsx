"use client";
import { useState, type ComponentProps } from "react";
import { useTranslations } from "next-intl";
import { Field } from "../ui/forms";
import { Glyph } from "../ui/glyph";
export function PasswordInput({
  id,
  label,
  error,
  hint,
  ...props
}: ComponentProps<"input"> & { id: string; label: string; error?: string; hint?: string }) {
  const t = useTranslations("auth");
  const [visible, set] = useState(false);
  return (
    <Field label={label} id={id} error={error} hint={hint}>
      <input
        type={visible ? "text" : "password"}
        dir="ltr"
        className="control password"
        id={id}
        required
        aria-invalid={!!error}
        aria-describedby={error || hint ? id + "-help" : undefined}
        {...props}
      />
      <button
        className="password-toggle"
        type="button"
        onClick={() => set((v) => !v)}
        aria-label={t(visible ? "hide" : "show")}
        aria-pressed={visible}
      >
        <Glyph name={visible ? "hidden" : "eye"} width={19} height={19} />
      </button>
    </Field>
  );
}
