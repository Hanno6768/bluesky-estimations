import { PLASTER_MORTAR } from "./constants";
import { plasteringSchema, type PlasteringInput } from "./input";
import { mortar, surfaceArea, thicknessMetres } from "./materials";
import type { CalcResult } from "./result";
import { complete } from "./working";

export function plastering(input: PlasteringInput): CalcResult {
  return plasteringWithWorking(input).result;
}

/**
 * TODO(FORMULA): PLACEHOLDER. Replace with the approved engineering formula.
 * Input is area in m² or dimensions in metres, plus thickness in cm.
 * Output is cement in kg and sand in m³ for a uniform, fixed-ratio layer.
 */
export function plasteringWithWorking(value: PlasteringInput) {
  const input = plasteringSchema.parse(value);
  const area = surfaceArea(input);
  const thickness = thicknessMetres(input.thickness);
  const { cement, sand, working } = mortar(area.times(thickness), PLASTER_MORTAR);
  return complete(input.module, [cement, sand], {
    areaM2: area.toNumber(),
    thicknessM: thickness.toNumber(),
    ...working,
  });
}
