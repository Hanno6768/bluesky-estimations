"use client";
import { useLocale, useTranslations } from "next-intl";
import { useFormContext, useWatch } from "react-hook-form";
import { useApp } from "@/components/shell/provider";
import { Glyph } from "@/components/ui/glyph";
import { Field, Segments, SelectField } from "@/components/ui/forms";
import {
  BRICK_TYPES,
  CM2_PER_M2,
  CM_PER_M,
  COMMON_GRADES,
  COATS,
  formatNumber,
  LIMITS,
  MORTARS,
  PLASTER_MORTAR,
  WALL_THICKNESSES,
  type ModuleId,
} from "@/lib/calc";
import { parseDimension, type RawFields } from "@/lib/form-input";
import { usePresentation } from "./use-presentation";
import { masonrySize, thicknessKey } from "@/lib/presentation";

type NumberProps = {
  name: string;
  label?: string;
  unit?: "m" | "cm" | "m2" | "m3" | "cm2" | "mpa";
  limit?: keyof typeof LIMITS;
  volumeCheck?: boolean;
};
function NumberField({
  name,
  label = name,
  unit = "m",
  limit = "dimension",
  volumeCheck,
}: NumberProps) {
  const t = useTranslations(),
    locale = useLocale(),
    { digits } = useApp();
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<RawFields>();
  const id = "estimate-" + name;
  const value = parseDimension(useWatch({ name, control }));
  const inline = typeof errors[name]?.message === "string" ? errors[name].message : undefined;
  const fmt = (n: number) => formatNumber(n, locale, digits);
  const { min, max } = LIMITS[limit];
  const suffix = t("units." + unit);
  const oversized = inline === "max" && volumeCheck && value && value <= max;
  const error = inline
    ? t(oversized ? "validation.tooLarge" : "validation." + inline, {
        min: fmt(min),
        max: fmt(oversized ? LIMITS.volume.max : max),
        unit: suffix,
      })
    : undefined;
  const converted = unit === "cm" ? "m" : unit === "cm2" ? "m2" : null;
  const hint =
    converted && value && value >= min && value <= max ? (
      <bdi>
        ≈ {fmt(value / (converted === "m" ? CM_PER_M : CM2_PER_M2))} {t("units." + converted)}
      </bdi>
    ) : undefined;
  return (
    <Field id={id} label={t("fields." + label)} error={error} hint={hint} unit={suffix}>
      <input
        id={id}
        {...register(name)}
        className="control mono"
        type="text"
        required
        dir="ltr"
        inputMode="decimal"
        autoComplete="off"
        maxLength={24}
        spellCheck={false}
        placeholder="—"
        aria-invalid={Boolean(error)}
        aria-describedby={id + "-unit" + (error || hint ? " " + id + "-help" : "")}
      />
    </Field>
  );
}
function Method({
  module,
  method,
  set,
}: {
  module: ModuleId;
  method: string;
  set: (value: string) => void;
}) {
  const t = useTranslations("fields");
  const direct = module === "concrete" ? "volume" : "area";
  const label =
    module === "tiling" ? "tileSize" : module === "concrete" ? "method" : "surfaceMethod";
  return (
    <Segments
      value={method}
      label={t(label)}
      options={[
        { label: t("dimensions"), value: "dimensions" },
        { label: t(module === "tiling" ? "tileArea" : direct), value: direct },
      ]}
      onChange={set}
    />
  );
}
function Strength({
  values,
  set,
}: {
  values: RawFields;
  set: (field: string, value: string) => void;
}) {
  const t = useTranslations(),
    locale = useLocale(),
    { digits } = useApp();
  const custom = values.custom === "yes";
  const options = [
    ...COMMON_GRADES.map((n) => ({ value: String(n), label: formatNumber(n, locale, digits) })),
    { value: "custom", label: t("fields.custom") },
  ];
  return (
    <div className="stack">
      <Segments
        className="strength"
        label={t("fields.gradeMpa") + " · " + t("units.mpa")}
        value={custom ? "custom" : values.gradeMpa}
        onChange={(value) => {
          set("custom", value === "custom" ? "yes" : "no");
          set("gradeMpa", value === "custom" ? "" : value);
        }}
        options={options}
      />
      {custom && <NumberField name="gradeMpa" limit="gradeMpa" unit="mpa" label="customGrade" />}
    </div>
  );
}
function Building({
  values,
  set,
}: {
  values: RawFields;
  set: (field: string, value: string) => void;
}) {
  const t = useTranslations();
  const context = usePresentation();
  const isBrick = values.brickType === "red";
  return (
    <>
      <Segments
        label={t("fields.brickType")}
        value={isBrick ? "red" : "block"}
        onChange={(v) => set("brickType", v === "red" ? "red" : "block20")}
        options={[
          { label: t("materials.red"), value: "red" },
          { label: t("materials.block20"), value: "block" },
        ]}
      />
      {isBrick ? (
        <div className="fixed-field">
          <span>{t("fields.size")}</span>
          <bdi dir="ltr">{masonrySize("red", context)}</bdi>
        </div>
      ) : (
        <Segments
          label={t("fields.blockSize")}
          value={values.brickType}
          onChange={(v) => set("brickType", v)}
          options={BRICK_TYPES.filter((b) => b !== "red").map((b) => ({
            label: <bdi dir="ltr">{masonrySize(b, context)}</bdi>,
            value: b,
          }))}
        />
      )}
      <div className="field-pair">
        <NumberField name="height" label="wallHeight" />
        <NumberField name="width" label="wallWidth" />
      </div>
      <SelectField
        id="wall-thickness"
        label={t("fields.wallThickness")}
        options={WALL_THICKNESSES.map((n) => ({
          value: String(n),
          label: t("thickness." + thicknessKey(n)),
        }))}
        value={values.thickness}
        onChange={(v) => set("thickness", v)}
      />
      <Segments
        label={t("fields.mortar")}
        value={values.mortar}
        onChange={(v) => set("mortar", v)}
        options={MORTARS.map((value) => ({ value, label: <bdi dir="ltr">{value}</bdi> }))}
      />
    </>
  );
}
export function EstimateFields({ module, values }: { module: ModuleId; values: RawFields }) {
  const t = useTranslations();
  const { setValue, clearErrors } = useFormContext<RawFields>();
  const set = (field: string, value: string) => {
    setValue(field, value, { shouldValidate: true, shouldDirty: true });
    if (field === "method") clearErrors();
  };
  if (module === "building") return <Building values={values} set={set} />;
  const direct = values.method !== "dimensions";
  return (
    <>
      {module === "concrete" && <Strength values={values} set={set} />}
      <Method module={module} method={values.method} set={(v) => set("method", v)} />
      {module === "tiling" && (
        <>
          {direct ? (
            <NumberField name="tileArea" limit="tileArea" unit="cm2" />
          ) : (
            <div className="field-pair">
              <NumberField name="tileHeight" limit="tileDimension" unit="cm" />
              <NumberField name="tileWidth" limit="tileDimension" unit="cm" />
            </div>
          )}
          <h3 className="inner-heading">{t("fields.surface")}</h3>
        </>
      )}
      {!direct || module === "tiling" ? (
        <div className={module === "concrete" ? "field-trio" : "field-pair"}>
          {module === "concrete" ? (
            <>
              <NumberField name="length" />
              <NumberField name="width" />
              <NumberField name="height" label="depth" volumeCheck />
            </>
          ) : (
            <>
              <NumberField name="height" />
              <NumberField name="width" />
            </>
          )}
        </div>
      ) : module === "concrete" ? (
        <NumberField name="volume" unit="m3" limit="volume" />
      ) : (
        <NumberField name="area" unit="m2" limit="area" />
      )}
      {module === "plastering" && (
        <>
          <NumberField
            name="thickness"
            label="plasterThickness"
            unit="cm"
            limit="plasterThickness"
          />
          <div className="fixed-field">
            <span>{t("fields.mortar")}</span>
            <bdi dir="ltr">{PLASTER_MORTAR}</bdi>
            <span>
              <Glyph name="lock" width={14} height={14} />
              {t("fields.fixed")}
            </span>
          </div>
        </>
      )}
      {module === "painting" && (
        <Segments
          label={t("fields.coats")}
          value={values.coats}
          onChange={(v) => set("coats", v)}
          options={COATS.map((n) => ({ value: String(n), label: t("coats." + n) }))}
        />
      )}
      {module === "tiling" && (
        <NumberField name="thickness" label="bedThickness" unit="cm" limit="bedThickness" />
      )}
    </>
  );
}
