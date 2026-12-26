import type en from "@/messages/en.json";
import type { Locale } from "@/i18n/routing";
import type { CalcWorking, WorkingKey } from "./calc";
import {
  DEFAULT_DIGITS,
  BED_MORTAR,
  BRICK_SIZES_CM,
  PLASTER_MORTAR,
  formatNumber,
  type MaterialLine,
  type CalcInput,
  type DigitSystem,
  type BrickType,
} from "./calc";

// A sheet and an on-screen schedule use the same vocabulary and number policy.
export type Presentation = {
  readonly locale: Locale;
  readonly digits?: DigitSystem;
  readonly copy: Pick<
    typeof en,
    "units" | "materials" | "fields" | "thickness" | "coats" | "working"
  >;
};
export function thicknessKey(value: 0.5 | 1 | 1.5 | 2) {
  return ({ 0.5: "half", 1: "one", 1.5: "oneHalf", 2: "two" } as const)[value];
}
export function materialUnit(line: MaterialLine, { copy }: Presentation) {
  const unit = copy.units;
  if (line.unit !== "pcs") return unit[line.unit];
  const one = line.quantity === 1;
  if (line.material === "tiles") return one ? unit.singleTile : unit.tiles;
  if (line.material === "red") return one ? unit.singleBrick : unit.bricks;
  return one ? unit.block : unit.blocks;
}
// Keep engineering dimensions in their specified order inside an RTL sentence,
// including when the string goes to plain text or a spreadsheet cell.
function dimensions(values: string[], locale: Locale) {
  const mark = locale === "ar" ? "\u200e" : "";
  return mark + values.join(` ${mark}×${mark} `) + mark;
}
export function masonrySize(
  brick: BrickType,
  { copy, locale, digits = DEFAULT_DIGITS }: Presentation,
) {
  const size = BRICK_SIZES_CM[brick];
  return (
    dimensions(
      [
        size.length,
        brick === "red" ? size.width : size.height,
        brick === "red" ? size.height : size.width,
      ].map((value) => formatNumber(value, locale, digits)),
      locale,
    ) +
    " " +
    copy.units.cm
  );
}
export function materialName(line: MaterialLine, context: Presentation) {
  const { material, tileWidthCm, tileHeightCm, tileAreaCm2 } = line;
  const { copy: message, locale, digits = DEFAULT_DIGITS } = context;
  const name = message.materials[material];
  const number = (value: number) => formatNumber(value, locale, digits, "input");
  let detail = "";
  if (material === "red" || material === "block20" || material === "block15")
    detail = masonrySize(material, context);
  if (material === "tiles") {
    if (tileHeightCm && tileWidthCm)
      detail =
        dimensions([number(tileHeightCm), number(tileWidthCm)], locale) + " " + message.units.cm;
    else if (tileAreaCm2) detail = `${number(tileAreaCm2)} ${message.units.cm2}`;
  }
  return detail ? `${name} (${detail})` : name;
}

export type InputRow = { label: string; value: string; numericValue?: number; unit?: string };
export function recap(input: CalcInput, context: Presentation): InputRow[] {
  const { copy: m, locale, digits = DEFAULT_DIGITS } = context;
  const f = m.fields;
  const rows: InputRow[] = [];
  function add(label: string, value: string) {
    rows.push({ label, value });
  }
  function measure(label: string, numericValue: number, unit: string) {
    rows.push({
      label,
      value: `${formatNumber(numericValue, locale, digits, "input")} ${unit}`,
      numericValue,
      unit,
    });
  }
  if (input.module === "concrete") measure(f.gradeMpa, input.gradeMpa, m.units.mpa);
  if (input.module === "building") {
    add(
      f.brickType,
      m.materials[input.brickType] + " (" + masonrySize(input.brickType, context) + ")",
    );
  } else {
    add(input.module === "tiling" ? f.tileSize : f.method, f[input.method]);
  }
  if (input.module === "tiling") {
    if (input.method === "dimensions") {
      measure(f.tileHeight, input.tileHeight, m.units.cm);
      measure(f.tileWidth, input.tileWidth, m.units.cm);
    } else measure(f.tileArea, input.tileArea, m.units.cm2);
  }
  if ("length" in input) measure(f.length, input.length, m.units.m);
  if ("height" in input && "width" in input) {
    measure(input.module === "building" ? f.wallWidth : f.width, input.width, m.units.m);
    measure(
      input.module === "building" ? f.wallHeight : input.module === "concrete" ? f.depth : f.height,
      input.height,
      m.units.m,
    );
  }
  if ("area" in input) measure(f.area, input.area, m.units.m2);
  if ("volume" in input) measure(f.volume, input.volume, m.units.m3);
  if (input.module === "building") {
    add(f.wallThickness, m.thickness[thicknessKey(input.thickness)]);
    add(f.mortar, input.mortar);
  } else if (input.module === "plastering" || input.module === "tiling") {
    measure(
      input.module === "plastering" ? f.plasterThickness : f.bedThickness,
      input.thickness,
      m.units.cm,
    );
    add(f.mortar, input.module === "plastering" ? PLASTER_MORTAR : BED_MORTAR);
  } else if (input.module === "painting") {
    add(f.coats, m.coats[input.coats]);
  }
  return rows;
}
export function breakdown(
  working: CalcWorking,
  { copy, locale, digits = DEFAULT_DIGITS }: Presentation,
): InputRow[] {
  const { units: u, working: w } = copy;
  const suffix = {
    volumeM3: u.m3,
    bandMinMpa: u.mpa,
    bandMaxMpa: u.mpa,
    gapMinMpa: u.mpa,
    gapMaxMpa: u.mpa,
    cementKgPerM3: w.kgPerM3,
    sandM3PerM3: w.volumeRate,
    gravelM3PerM3: w.volumeRate,
    areaM2: u.m2,
    layers: working.module === "building" && working.layers === 1 ? w.layer : w.layerCount,
    unitFaceCm2: u.cm2,
    installedUnits:
      working.module === "tiling"
        ? working.installedUnits === 1
          ? u.singleTile
          : u.tiles
        : working.module === "building" && working.installedUnits === 1
          ? u.singlePiece
          : u.pcs,
    jointVolumeM3: u.m3,
    mortarM3: u.m3,
    thicknessM: u.m,
    primerAreaM2: u.m2,
    paintAreaM2: u.m2,
    primerM2PerGallon: w.coverage,
    paintM2PerGallon: w.coverage,
    tileAreaCm2: u.cm2,
  } satisfies Record<WorkingKey, string>;
  return Object.entries(working).flatMap(([key, value]) => {
    if (typeof value !== "number") return [];
    const name = key as WorkingKey,
      unit = suffix[name];
    return [
      {
        label: w[name],
        value: formatNumber(value, locale, digits) + " " + unit,
        numericValue: value,
        unit,
      },
    ];
  });
}
export function dateLabel(
  value: string,
  locale: Locale,
  digits: DigitSystem = DEFAULT_DIGITS,
  time = false,
) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-SD" : "en-GB", {
    dateStyle: "medium",
    timeStyle: time ? "short" : undefined,
    timeZone: time ? undefined : "UTC",
    numberingSystem: digits,
  }).format(date);
}
