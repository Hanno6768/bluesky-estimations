"use client";
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Glyph } from "./glyph";

export function Field({
  label,
  hint,
  error,
  unit,
  children,
  className,
  id,
}: {
  label: string;
  error?: string;
  hint?: ReactNode;
  unit?: ReactNode;
  className?: string;
  id: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("field", className)} data-invalid={Boolean(error)}>
      <label htmlFor={id}>{label}</label>
      <div className={cn("field-control", unit && "has-unit")}>
        {children}
        {unit && (
          <span className="unit" id={id + "-unit"}>
            {unit}
          </span>
        )}
      </div>
      {error ? (
        <p className="field-error" id={id + "-help"} role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="field-hint" id={id + "-help"}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}
export function Segments<T extends string>({
  options,
  value,
  onChange,
  label,
  className,
  hideLabel = false,
  disabled = false,
}: {
  options: readonly { label: ReactNode; value: T }[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  className?: string;
  hideLabel?: boolean;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className={cn("field", className)}>
      <span id={id} className={hideLabel ? "sr-only" : "field-label"}>
        {label}
      </span>
      <div role="radiogroup" aria-labelledby={id} className="segments">
        {options.map((o) => (
          <label key={o.value} className="segment">
            <input
              type="radio"
              name={id}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              disabled={disabled}
            />
            {o.label}
          </label>
        ))}
      </div>
    </div>
  );
}
export function SelectField<T extends string>({
  id,
  label,
  options,
  value,
  onChange,
  hint,
}: {
  id: string;
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  hint?: ReactNode;
}) {
  return (
    <Field label={label} id={id} hint={hint}>
      <select
        className="control"
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <Glyph name="chevron" className="select-arrow" />
    </Field>
  );
}
