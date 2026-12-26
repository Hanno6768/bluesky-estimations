import { PAINT_COVERAGE } from "./constants";
import { paintingSchema, type PaintingInput } from "./input";
import { line, surfaceArea } from "./materials";
import type { CalcResult } from "./result";
import { complete } from "./working";

export function painting(input: PaintingInput): CalcResult {
  return paintingWithWorking(input).result;
}

/**
 * TODO(FORMULA): PLACEHOLDER. Replace with the approved engineering formula.
 * Input is area in m² or dimensions in metres and the finish coat count.
 * Output is fractional US gallons of primer and finish paint.
 */
export function paintingWithWorking(value: PaintingInput) {
  const input = paintingSchema.parse(value);
  const area = surfaceArea(input);
  const { primerCoats, primerM2PerGallon, paintM2PerGallon } = PAINT_COVERAGE;
  const primerArea = area.times(primerCoats);
  const paintArea = area.times(input.coats);
  return complete(
    input.module,
    [
      line("primer", primerArea.div(primerM2PerGallon)),
      line("paint", paintArea.div(paintM2PerGallon)),
    ],
    {
      areaM2: area.toNumber(),
      primerAreaM2: primerArea.toNumber(),
      paintAreaM2: paintArea.toNumber(),
      primerM2PerGallon,
      paintM2PerGallon,
    },
  );
}
