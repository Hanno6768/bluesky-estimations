import { CONCRETE_RATES } from "./constants";
import { concreteSchema, type ConcreteInput } from "./input";
import { line } from "./materials";
import { Amount } from "./precision";
import type { CalcResult } from "./result";
import { complete } from "./working";

export function concrete(input: ConcreteInput): CalcResult {
  return concreteWithWorking(input).result;
}

type Reference =
  { bandMinMpa: number; bandMaxMpa: number } | { gapMinMpa: number; gapMaxMpa: number };

export function concreteWithWorking(value: ConcreteInput) {
  // =====================================================================
  // TODO(FORMULA): PLACEHOLDER. Replace with the approved engineering formula.
  // Module: Concrete. Strength requires a tested mix design.
  // Inputs: gradeMpa and either volume (m³) or length × width × height (m).
  // Outputs: cement (kg), sand and gravel (m³).
  // =====================================================================
  const input = concreteSchema.parse(value);
  const volume =
    input.method === "volume"
      ? new Amount(input.volume)
      : new Amount(input.length).times(input.width).times(input.height);
  const index = CONCRETE_RATES.findIndex((row) => input.gradeMpa <= row.maxMpa);
  const upper = CONCRETE_RATES[index];
  if (!upper) throw new RangeError("Missing concrete reference rate");
  const inRange = input.gradeMpa >= upper.minMpa;
  const lower = inRange ? upper : CONCRETE_RATES[index - 1];
  if (!lower) throw new RangeError("Missing concrete reference rate");
  // Preserve each published rate through the full band. Only custom grades
  // falling in an unlisted gap use our provisional linear interpolation.
  const reference: Reference = inRange
    ? { bandMinMpa: upper.minMpa, bandMaxMpa: upper.maxMpa }
    : { gapMinMpa: lower.maxMpa, gapMaxMpa: upper.minMpa };
  const rate = (key: "cementKg" | "sandM3" | "gravelM3") => {
    if (inRange) return new Amount(upper[key]);
    const fraction = new Amount(input.gradeMpa)
      .minus(lower.maxMpa)
      .div(upper.minMpa - lower.maxMpa);
    return new Amount(upper[key]).minus(lower[key]).times(fraction).plus(lower[key]);
  };
  const cement = rate("cementKg");
  const sand = rate("sandM3");
  const gravel = rate("gravelM3");
  return complete(
    input.module,
    [
      line("cement", cement.times(volume)),
      line("sand", sand.times(volume)),
      line("gravel", gravel.times(volume)),
    ],
    {
      volumeM3: volume.toNumber(),
      ...reference,
      cementKgPerM3: cement.toNumber(),
      sandM3PerM3: sand.toNumber(),
      gravelM3PerM3: gravel.toNumber(),
    },
  );
}
