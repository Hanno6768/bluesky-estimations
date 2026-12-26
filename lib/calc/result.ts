import { z } from "zod/mini";
import {
  BASE_UNITS,
  BRICK_TYPES,
  FORMULA_PLACEHOLDERS,
  FORMULA_VERSIONS,
  MATERIALS,
  MODULE_PRODUCTS,
  MODULES,
  UNITS,
  VERSION_PATTERN,
  type MaterialId,
} from "./constants";
import { inputSchema } from "./input";
import { Amount } from "./precision";

const quantity = z.number().check(z.positive(), z.lte(Number.MAX_SAFE_INTEGER));
export const materialLineSchema = z
  .strictObject({
    material: z.enum(MATERIALS),
    quantity,
    unit: z.enum(UNITS),
    tileAreaCm2: z.optional(quantity),
    tileHeightCm: z.optional(quantity),
    tileWidthCm: z.optional(quantity),
  })
  .check(
    z.superRefine((line, ctx) => {
      const { material, unit, tileAreaCm2, tileHeightCm, tileWidthCm } = line;
      if (unit !== BASE_UNITS[material]) {
        ctx.addIssue({ code: "custom", path: ["unit"], message: "invalid" });
      }
      if (unit === "pcs" && !Number.isSafeInteger(line.quantity)) {
        ctx.addIssue({ code: "custom", path: ["quantity"], message: "invalid" });
      }
      const hasSides = tileHeightCm !== undefined || tileWidthCm !== undefined;
      if (material !== "tiles") {
        if (tileAreaCm2 !== undefined || hasSides) {
          ctx.addIssue({ code: "custom", path: ["material"], message: "invalid" });
        }
        return;
      }
      if (
        tileAreaCm2 === undefined ||
        (hasSides &&
          (tileHeightCm === undefined ||
            tileWidthCm === undefined ||
            new Amount(tileHeightCm).times(tileWidthCm).toNumber() !== tileAreaCm2))
      ) {
        ctx.addIssue({ code: "custom", path: ["tileAreaCm2"], message: "invalid" });
      }
    }),
  );
export type MaterialLine = z.infer<typeof materialLineSchema>;

// Historical snapshots keep their own version and flag. A current version
// cannot be relabelled as approved, even if a stored record was edited.
export const resultSchema = z
  .strictObject({
    module: z.enum(MODULES),
    formulaVersion: z.string().check(z.regex(VERSION_PATTERN)),
    isPlaceholder: z.boolean(),
    materials: z.array(materialLineSchema).check(z.maxLength(MATERIALS.length)),
  })
  .check(
    z.superRefine((result, ctx) => {
      const expected = MODULE_PRODUCTS[result.module];
      const actual = new Set<MaterialId | "masonry">(
        result.materials.map(({ material }) =>
          BRICK_TYPES.some((brick) => brick === material) ? "masonry" : material,
        ),
      );
      if (result.materials.length !== expected.length || expected.some((id) => !actual.has(id))) {
        ctx.addIssue({ code: "custom", path: ["materials"], message: "invalid" });
      }
      if (
        result.formulaVersion === FORMULA_VERSIONS[result.module] &&
        result.isPlaceholder !== FORMULA_PLACEHOLDERS[result.module]
      ) {
        ctx.addIssue({ code: "custom", path: ["isPlaceholder"], message: "invalid" });
      }
    }),
  );
export type CalcResult = z.infer<typeof resultSchema>;

export function isCurrentResult(result: CalcResult): boolean {
  return (
    result.formulaVersion === FORMULA_VERSIONS[result.module] &&
    result.isPlaceholder === FORMULA_PLACEHOLDERS[result.module]
  );
}

// Cross-check identity without recomputing old formulas or changing their values.
export const snapshotSchema = z
  .strictObject({
    input: inputSchema,
    result: resultSchema,
  })
  .check(
    z.superRefine(({ input, result }, ctx) => {
      if (input.module !== result.module) {
        ctx.addIssue({ code: "custom", path: ["result", "module"], message: "invalid" });
        return;
      }
      if (
        input.module === "building" &&
        !result.materials.some(({ material }) => material === input.brickType)
      ) {
        ctx.addIssue({ code: "custom", path: ["input", "brickType"], message: "invalid" });
      }
      if (input.module === "tiling") {
        const tile = result.materials.find(({ material }) => material === "tiles");
        const matches =
          input.method === "area"
            ? tile?.tileAreaCm2 === input.tileArea && tile.tileWidthCm === undefined
            : tile?.tileHeightCm === input.tileHeight && tile.tileWidthCm === input.tileWidth;
        if (!matches) {
          ctx.addIssue({ code: "custom", path: ["result", "materials"], message: "invalid" });
        }
      }
    }),
  );
