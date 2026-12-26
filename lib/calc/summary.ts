import type Decimal from "decimal.js";
import { MATERIALS } from "./constants";
import { Amount } from "./precision";
import { materialLineSchema, type CalcResult, type MaterialLine } from "./result";

/** Product identity survives display scaling. Rotation preserves tile size. */
export function materialKey(line: MaterialLine): string {
  if (line.material !== "tiles") return line.material;
  const { tileHeightCm: height, tileWidthCm: width } = line;
  if (height !== undefined && width !== undefined) {
    return "tiles:dimensions:" + Math.min(height, width) + "x" + Math.max(height, width);
  }
  return "tiles:area:" + line.tileAreaCm2;
}

/** Add base quantities before rounding or scaling. No result is mutated. */
export function summarize(results: readonly CalcResult[]): MaterialLine[] {
  const groups = new Map<string, { line: MaterialLine; total: Decimal }>();
  for (const result of results) {
    for (const material of result.materials) {
      const line = materialLineSchema.parse(material);
      const key = materialKey(line);
      const group = groups.get(key);
      if (group) group.total = group.total.plus(line.quantity);
      else groups.set(key, { line, total: new Amount(line.quantity) });
    }
  }
  return Array.from(groups.values(), ({ line, total }) => {
    if (total.gt(Number.MAX_SAFE_INTEGER)) throw new RangeError("Material total is too large");
    return { ...line, quantity: total.toNumber() };
  }).sort((a, b) => MATERIALS.indexOf(a.material) - MATERIALS.indexOf(b.material));
}
