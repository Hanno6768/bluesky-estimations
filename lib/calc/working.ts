import { FORMULA_PLACEHOLDERS, FORMULA_VERSIONS, type ModuleId } from "./constants";
import { resultSchema, type MaterialLine } from "./result";

/** Only the versioned result is persisted. Working values are for the live estimate. */
export function complete<M extends ModuleId, W extends Record<string, number>>(
  module: M,
  materials: MaterialLine[],
  values: W,
) {
  const result = resultSchema.parse({
    module,
    formulaVersion: FORMULA_VERSIONS[module],
    isPlaceholder: FORMULA_PLACEHOLDERS[module],
    materials,
  });
  return { result, working: { module, ...values } };
}
