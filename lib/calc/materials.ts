import type Decimal from "decimal.js";
import { BASE_UNITS, CM_PER_M, MORTAR_RATES, PERCENT, type MaterialId } from "./constants";
import type { PaintingInput, PlasteringInput } from "./input";
import { Amount } from "./precision";
import type { MaterialLine } from "./result";

export function line(material: MaterialId, amount: Decimal): MaterialLine {
  return { material, unit: BASE_UNITS[material], quantity: amount.toNumber() };
}

export function surfaceArea(input: PlasteringInput | PaintingInput): Decimal {
  return input.method === "area"
    ? new Amount(input.area)
    : new Amount(input.height).times(input.width);
}

export function thicknessMetres(cm: number): Decimal {
  return new Amount(cm).div(CM_PER_M);
}

export function withWaste(value: Decimal, percent: number): Decimal {
  return value.times(PERCENT + percent).div(PERCENT);
}

export function pieceCounts(coveredCm2: Decimal, faceCm2: Decimal | number, wastePercent: number) {
  return {
    installedUnits: coveredCm2.div(faceCm2).toNumber(),
    // Apply the allowance before division. A recurring fraction rounded
    // first can push an exact integer just over the next whole piece.
    pieces: withWaste(coveredCm2, wastePercent).div(faceCm2).ceil(),
  };
}

export function mortar(volumeM3: Decimal, ratio: keyof typeof MORTAR_RATES) {
  const rates = MORTAR_RATES[ratio];
  return {
    cement: line("cement", volumeM3.times(rates.cementKg)),
    sand: line("sand", volumeM3.times(rates.sandM3)),
    working: {
      mortarM3: volumeM3.toNumber(),
      cementKgPerM3: rates.cementKg,
      sandM3PerM3: rates.sandM3,
    },
  };
}
