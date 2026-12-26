import { ARABIC_INDIC_DIGITS, DEFAULT_DIGITS } from "./constants";

export type DigitSystem = "latn" | "arab";

type NumberOptions = Pick<
  Intl.NumberFormatOptions,
  "minimumIntegerDigits" | "maximumFractionDigits" | "useGrouping"
>;

/** A small shared path for engineering quantities, counts and ungrouped identifiers. */
export function localizedNumber(
  value: number,
  locale: "en" | "ar",
  digits: DigitSystem = DEFAULT_DIGITS,
  options: NumberOptions = {},
) {
  if (!Number.isFinite(value)) throw new RangeError("A finite value is required");
  // Grades, list numbers and years need no separators. Avoid loading the browser's
  // locale data during hydration just to display these integers.
  const width = options.minimumIntegerDigits ?? 1;
  if (
    Number.isSafeInteger(value) &&
    value >= 0 &&
    width >= 1 &&
    width <= 3 &&
    (value < 1_000 || options.useGrouping === false)
  ) {
    const plain = String(value).padStart(width, "0");
    return digits === "latn"
      ? plain
      : plain.replace(/[0-9]/g, (digit) => ARABIC_INDIC_DIGITS.charAt(Number(digit)));
  }
  return new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
    ...options,
    numberingSystem: digits,
  }).format(value === 0 ? 0 : value);
}
