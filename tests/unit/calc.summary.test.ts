import { describe, expect, it } from "vitest";
import {
  BRICK_TYPES,
  calculate,
  formatNumber,
  localizedNumber,
  materialKey,
  numberFormat,
  scaleMaterial,
  summarize,
  type MaterialLine,
} from "../../lib/calc";

describe("project totals", () => {
  it("returns no rows for an empty project", () => {
    expect(summarize([])).toEqual([]);
  });

  it("adds decimal quantities before display and leaves the originals unchanged", () => {
    const mix = (volume: number) =>
      calculate({
        module: "concrete",
        method: "volume",
        volume,
        gradeMpa: 20,
      });
    const a = mix(0.1);
    const b = mix(0.2);
    const before = JSON.stringify([a, b]);
    expect(summarize([a, b])).toEqual([
      { material: "cement", unit: "kg", quantity: 75 },
      { material: "sand", unit: "m3", quantity: 0.09 },
      { material: "gravel", unit: "m3", quantity: 0.3 },
    ]);
    expect(JSON.stringify([a, b])).toBe(before);
  });

  it("sums repeated small values before switching display units", () => {
    const batch = calculate({ module: "concrete", method: "volume", volume: 0.04, gradeMpa: 20 });
    const [cement] = summarize(Array.from({ length: 1_000 }, () => batch));
    expect(cement).toEqual({ material: "cement", unit: "kg", quantity: 10_000 });
    expect(scaleMaterial(cement!)).toEqual({ material: "cement", unit: "t", quantity: 10 });
    const scaled = { ...batch, materials: [scaleMaterial(cement!)] };
    expect(() => summarize([scaled])).toThrow();
  });

  it("keeps brick products distinct while adding shared materials across modules", () => {
    const walls = BRICK_TYPES.map((brickType) =>
      calculate({
        module: "building",
        brickType,
        width: 5,
        height: 3,
        thickness: 1,
        mortar: "1:6",
      }),
    );
    const paint = calculate({ module: "painting", method: "area", area: 30, coats: 2 });
    const plaster = calculate({ module: "plastering", method: "area", area: 10, thickness: 1.5 });
    const combined = summarize([...walls, paint, plaster]);
    expect(combined.map((m) => m.material)).toEqual([
      "cement",
      "sand",
      "red",
      "block20",
      "block15",
      "primer",
      "paint",
    ]);
    expect(combined[0]?.quantity).toBeCloseTo(summarize(walls)[0]!.quantity + 57);
  });

  it("combines rotated tiles and keeps unknown shapes and other sizes separate", () => {
    const floor = { module: "tiling", width: 2, height: 3, thickness: 2 } as const;
    const bySize = (tileWidth: number, tileHeight: number) =>
      calculate({ ...floor, method: "dimensions", tileWidth, tileHeight });
    const byArea = (tileArea: number) => calculate({ ...floor, method: "area", tileArea });
    const tiles = summarize([
      bySize(20, 30),
      bySize(30, 20),
      bySize(10, 60),
      byArea(600),
      byArea(600),
      byArea(900),
    ]).filter((line) => line.material === "tiles");
    expect(tiles.map((line) => line.quantity)).toEqual([220, 110, 220, 74]);
    expect(new Set(tiles.map(materialKey)).size).toBe(4);
  });
});

describe("shared web and spreadsheet presentation", () => {
  it.each(["en", "ar"] as const)(
    "agrees with native %s integer rendering for both digit systems",
    (locale) => {
      for (const digits of ["latn", "arab"] as const) {
        for (const options of [
          { minimumIntegerDigits: 2 },
          { useGrouping: false },
          { maximumFractionDigits: 0 },
        ]) {
          const intl = new Intl.NumberFormat(locale === "ar" ? "ar-EG" : "en-US", {
            ...options,
            numberingSystem: digits,
          });
          for (const value of [-3, -0, 1, 25, 999, 1000, 2026, 12345678]) {
            expect(localizedNumber(value, locale, digits, options)).toBe(
              intl.format(value === 0 ? 0 : value),
            );
          }
        }
      }
    },
  );

  it.each([
    ["cement", 9999.99, "kg", 9999.99],
    ["cement", 10_000, "t", 10],
    ["sand", 0.01, "m3", 0.01],
    ["sand", 0.0099999, "cm3", 9999.9],
    ["gravel", 0.000001, "cm3", 1],
  ] as const)("scales %s at %s and preserves identity", (material, quantity, unit, expected) => {
    const original: MaterialLine = Object.freeze({
      material,
      unit: material === "cement" ? "kg" : "m3",
      quantity,
    });
    const scaled = scaleMaterial(original);
    expect(scaled).toEqual({ material, unit, quantity: expected });
    expect(materialKey(scaled)).toBe(materialKey(original));
    expect(scaleMaterial(scaled)).toEqual(scaled);
  });

  it.each([
    [0, "0", "#,##0"],
    [1.2, "1.2", "#,##0.0"],
    [1.2345, "1.235", "#,##0.000"],
    [999.9999, "1,000", "#,##0"],
    [1234.56789, "1,234.568", "#,##0.000"],
    [0.000002857, "0.00000286", "#,##0.00000000"],
  ] as const)("displays %s consistently with Western digits", (value, label, excel) => {
    expect(formatNumber(value, "en")).toBe(label);
    expect(formatNumber(value, "ar")).toBe(label);
    expect(numberFormat(value)).toBe(excel);
  });

  it("uses Arabic-Indic digits and separators on request", () => {
    expect(formatNumber(1234.56789, "ar", "arab")).toBe("١٬٢٣٤٫٥٦٨");
    expect(formatNumber(1234.56789, "ar", "latn")).toBe("1,234.568");
  });

  it("preserves six input decimals separately from result formatting in both languages and Excel", () => {
    const value = 1234.567891;
    expect(formatNumber(value, "en", "latn", "input")).toBe("1,234.567891");
    expect(formatNumber(value, "ar", "latn", "input")).toBe("1,234.567891");
    expect(formatNumber(value, "ar", "arab", "input")).toBe("١٬٢٣٤٫٥٦٧٨٩١");
    expect(numberFormat(value, "input")).toBe("#,##0.000000");
    expect(formatNumber(value, "en")).toBe("1,234.568");
    expect(numberFormat(value)).toBe("#,##0.000");
    expect(numberFormat(1.2, "input")).toBe("#,##0.0");
    expect(formatNumber(0.000001, "en", "latn", "input")).toBe("0.000001");
  });

  it("refuses non-finite values at the display boundary", () => {
    expect(() => formatNumber(NaN, "en")).toThrow(RangeError);
    expect(() => numberFormat(Infinity)).toThrow(RangeError);
  });
});
