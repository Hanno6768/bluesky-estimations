import { z } from "zod/mini";
import {
  BRICK_TYPES,
  COMMON_GRADES,
  COATS,
  DISPLAY,
  MORTARS,
  WALL_THICKNESSES,
  type ModuleId,
  type CalcInput,
  inputSchema,
} from "@/lib/calc";

export type RawFields = Record<string, string>;
export function parseDimension(text?: string) {
  if (!text?.trim()) return undefined;
  const normalized = text
    .trim()
    .replace(/[٠-٩]/g, (n) => String(n.charCodeAt(0) - 1632))
    .replace(/[۰-۹]/g, (n) => String(n.charCodeAt(0) - 1776))
    .replace("٫", ".");
  if (
    !/^-?(?:\d+(?:\.\d+)?|\.\d+)$/.test(normalized) ||
    (normalized.split(".")[1]?.length ?? 0) > DISPLAY.inputDecimals
  )
    return Number.NaN;
  return Number(normalized);
}
export function defaults(module: ModuleId, input?: CalcInput): RawFields {
  const fields: RawFields = { method: "dimensions" };
  if (module === "concrete") fields.gradeMpa = String(COMMON_GRADES[2]);
  if (module === "building")
    Object.assign(fields, {
      brickType: BRICK_TYPES[0],
      thickness: String(WALL_THICKNESSES[0]),
      mortar: MORTARS[0],
    });
  if (module === "painting") fields.coats = String(COATS[0]);
  if (input) {
    for (const [key, value] of Object.entries(input))
      if (key !== "module") fields[key] = String(value);
    if (input.module === "concrete" && !COMMON_GRADES.some((n) => n === input.gradeMpa))
      fields.custom = "yes";
  }
  return fields;
}
/** Only submit fields from the active mode. Inactive values survive a round trip through the switch. */
export function formInput(module: ModuleId, values: RawFields) {
  const read = (key: string) => parseDimension(values[key]);
  const { method } = values;
  const dimensions = { width: read("width"), height: read("height") };
  const surface = method === "area" ? { area: read("area") } : dimensions;
  switch (module) {
    case "concrete":
      return {
        module,
        method,
        gradeMpa: read("gradeMpa"),
        ...(method === "volume"
          ? { volume: read("volume") }
          : { ...dimensions, length: read("length") }),
      };
    case "building":
      return {
        module,
        ...dimensions,
        thickness: read("thickness"),
        brickType: values.brickType,
        mortar: values.mortar,
      };
    case "painting":
      return { module, method, ...surface, coats: read("coats") };
    case "plastering":
      return { module, method, ...surface, thickness: read("thickness") };
    case "tiling":
      return {
        module,
        method,
        ...dimensions,
        thickness: read("thickness"),
        ...(method === "area"
          ? { tileArea: read("tileArea") }
          : { tileHeight: read("tileHeight"), tileWidth: read("tileWidth") }),
      };
  }
}
export function formSchema(module: ModuleId) {
  return z.pipe(
    z.record(z.string(), z.string()),
    z.transform((fields: RawFields, ctx) => {
      const parsed = inputSchema.safeParse(formInput(module, fields));
      if (!parsed.success) {
        for (const issue of parsed.error.issues)
          ctx.issues.push({
            code: "custom",
            input: fields,
            path: issue.path,
            message: issue.message,
          });
        return z.NEVER;
      }
      return parsed.data;
    }),
  );
}
