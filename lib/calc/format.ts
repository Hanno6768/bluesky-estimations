import { CM3_PER_M3, DEFAULT_DIGITS, DISPLAY, KG_PER_TONNE } from "./constants";
import { Amount } from "./precision";
import type { MaterialLine } from "./result";

import { localizedNumber, type DigitSystem } from "./numerals";
export { localizedNumber, type DigitSystem } from "./numerals";

/** Convert only at the presentation boundary, after summing in base units. */
export function scaleMaterial(line: MaterialLine): MaterialLine {
  if (line.unit === "kg" && line.quantity >= DISPLAY.tonnesFromKg) {
    return { ...line, unit: "t", quantity: new Amount(line.quantity).div(KG_PER_TONNE).toNumber() };
  }
  if (line.unit === "m3" && line.quantity < DISPLAY.cm3BelowM3) {
    return {
      ...line,
      unit: "cm3",
      quantity: new Amount(line.quantity).times(CM3_PER_M3).toNumber(),
    };
  }
  return { ...line };
}

// The same decimal places drive the web display and Excel's numeric cells.
// Preserve small non-zero measurements and suppress trailing zeroes.
type DisplayPurpose = "input" | "result";
function decimalPlaces(value: number, purpose: DisplayPurpose): number {
  if (!Number.isFinite(value)) throw new RangeError("A finite value is required");
  if (Number.isInteger(value)) return 0;
  const amount = new Amount(value);
  if (purpose === "input") return Math.min(amount.decimalPlaces(), DISPLAY.inputDecimals);
  const places = Math.max(DISPLAY.decimals, DISPLAY.minSignificantDigits - 1 - amount.e);
  return amount.toDecimalPlaces(Math.min(places, DISPLAY.maxDecimals)).decimalPlaces();
}

export function formatNumber(
  value: number,
  locale: "en" | "ar",
  digits: DigitSystem = DEFAULT_DIGITS,
  purpose: DisplayPurpose = "result",
): string {
  return localizedNumber(value, locale, digits, {
    maximumFractionDigits: decimalPlaces(value, purpose),
    useGrouping: true,
  });
}

/** Excel applies this format to the original numeric value, never a string. */
export function numberFormat(value: number, purpose: DisplayPurpose = "result"): string {
  const places = decimalPlaces(value, purpose);
  return places ? "#,##0." + "0".repeat(places) : "#,##0";
}
