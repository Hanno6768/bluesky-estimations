import { describe, expect, it } from "vitest";
import {
  BASE_UNITS,
  FORMULA_VERSIONS,
  LIMITS,
  MODULES,
  calculate,
  calculateWithWorking,
  inputSchema,
  isCurrentResult,
  resultSchema,
  snapshotSchema,
  type CalcInput,
  type ModuleId,
} from "../../lib/calc";
import { building } from "../../lib/calc/building";
import { concrete } from "../../lib/calc/concrete";
import { painting } from "../../lib/calc/painting";
import { plastering } from "../../lib/calc/plastering";
import { tiling } from "../../lib/calc/tiling";

const sample = {
  concrete: { module: "concrete", method: "volume", gradeMpa: 20, volume: 2 },
  building: {
    module: "building",
    brickType: "red",
    width: 5,
    height: 3,
    thickness: 0.5,
    mortar: "1:8",
  },
  plastering: { module: "plastering", method: "area", area: 100, thickness: 2 },
  painting: { module: "painting", method: "dimensions", height: 3, width: 6, coats: 2 },
  tiling: {
    module: "tiling",
    method: "dimensions",
    height: 3,
    width: 4,
    thickness: 1.5,
    tileHeight: 12.3,
    tileWidth: 45.6,
  },
} as const satisfies Record<ModuleId, CalcInput>;

describe("public calculation contract", () => {
  it.each(MODULES)("validates and versions %s estimates without mutating input", (id) => {
    const input = Object.freeze({ ...sample[id] });
    const result = calculate(input);
    expect(result).toMatchObject({
      module: id,
      formulaVersion: FORMULA_VERSIONS[id],
      isPlaceholder: true,
    });
    expect(result.formulaVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(isCurrentResult(result)).toBe(true);
    expect(calculate(input)).toEqual(result);
    const breakdown = calculateWithWorking(input);
    expect(breakdown.result).toEqual(result);
    expect(breakdown.working.module).toBe(id);
    expect(result).not.toHaveProperty("working");
    for (const line of result.materials) {
      expect(line.unit).toBe(BASE_UNITS[line.material]);
      expect(Number.isFinite(line.quantity)).toBe(true);
      expect(line.quantity).toBeGreaterThan(0);
    }
    const stored = JSON.parse(JSON.stringify({ input, result }));
    expect(snapshotSchema.parse(stored)).toEqual({ input, result });
  });

  it("returns the same validated, versioned result from every direct entry point", () => {
    const direct = {
      concrete: concrete(sample.concrete),
      building: building(sample.building),
      plastering: plastering(sample.plastering),
      painting: painting(sample.painting),
      tiling: tiling(sample.tiling),
    };
    for (const trade of MODULES) {
      expect(direct[trade]).toEqual(calculate(sample[trade]));
      expect(resultSchema.parse(direct[trade]).isPlaceholder).toBe(true);
    }
  });

  it("keeps six decimal places throughout input validation and calculation", () => {
    const input = { ...sample.concrete, gradeMpa: 22.123456, volume: 1.234567 };
    expect(inputSchema.parse(input)).toEqual(input);
    expect(calculateWithWorking(input).working).toMatchObject({
      volumeM3: 1.234567,
      gapMinMpa: 20,
      gapMaxMpa: 25,
      cementKgPerM3: 292.46912,
    });
    const floor = { ...sample.tiling, tileHeight: 10.000001, tileWidth: 20.000001 };
    const result = calculate(floor);
    // Derived areas can exceed six decimal places. Only inputs are restricted.
    expect(result.materials[0]?.tileAreaCm2).toBe(200.000030000001);
    expect(snapshotSchema.parse({ input: floor, result }).result).toEqual(result);
  });

  it("enforces the precision limit on direct module imports too", () => {
    const value = 1.2345678;
    expect(() => concrete({ ...sample.concrete, volume: value })).toThrow();
    expect(() => building({ ...sample.building, width: value })).toThrow();
    expect(() => plastering({ ...sample.plastering, thickness: value })).toThrow();
    expect(() => painting({ ...sample.painting, height: value })).toThrow();
    expect(() => tiling({ ...sample.tiling, tileWidth: value })).toThrow();
  });

  it("uses the same schema for invalid module identifiers", () => {
    const input = { ...sample.concrete, module: "unknown" } as unknown as CalcInput;
    expect(() => calculateWithWorking(input)).toThrow("invalid");
    expect(() => calculate(input)).toThrow("invalid");
  });

  it.each([
    [undefined, "required"],
    [null, "required"],
    ["", "required"],
    ["2", "invalid"],
    ["٢", "invalid"],
    [false, "invalid"],
    [NaN, "invalid"],
    [Infinity, "invalid"],
    [-Infinity, "invalid"],
    [0, "positive"],
    [-1, "positive"],
    [1e-9, "min"],
    [1.0000001, "invalid"],
    [LIMITS.volume.max + 1, "max"],
  ])("rejects volume %s on its field with error %s", (volume, code) => {
    const invalid = { ...sample.concrete, volume };
    const parsed = inputSchema.safeParse(invalid);
    expect(parsed.success).toBe(false);
    expect(parsed.error?.issues).toMatchObject([{ path: ["volume"], message: code }]);
    expect(() => calculate(invalid as CalcInput)).toThrow();
  });

  it.each([
    { ...sample.concrete, gradeMpa: 9.9 },
    { ...sample.concrete, gradeMpa: 50.1 },
    { ...sample.concrete, length: 2 },
    { ...sample.concrete, method: "area" },
    {
      module: "concrete",
      method: "dimensions",
      gradeMpa: 20,
      width: 1_000,
      height: 100,
      length: 11,
    },
    { ...sample.building, brickType: "brick" },
    { ...sample.building, thickness: 0.75 },
    { ...sample.building, mortar: "1:4" },
    { ...sample.plastering, mortar: "1:6" },
    { ...sample.plastering, thickness: 0 },
    { ...sample.plastering, area: LIMITS.area.max + 1 },
    { ...sample.painting, coats: 4 },
    { ...sample.painting, coats: 1.5 },
    { ...sample.painting, area: 20 },
    { ...sample.painting, height: LIMITS.dimension.max + 1 },
    { ...sample.tiling, tileArea: 20 },
    { ...sample.tiling, tileHeight: 0 },
    { ...sample.tiling, thickness: LIMITS.bedThickness.max + 1 },
    { ...sample.tiling, width: -1 },
    { ...sample.concrete, module: "unknown" },
    { ...sample.concrete, isPlaceholder: false },
    { ...sample.concrete, formulaVersion: "0.1.0" },
  ])("rejects unsupported fields and out-of-range choices %#", (input) => {
    const parsed = inputSchema.safeParse(input);
    expect(parsed.success).toBe(false);
    for (const issue of parsed.error?.issues ?? []) {
      expect(["required", "invalid", "positive", "min", "max"]).toContain(issue.message);
    }
  });

  it.each(["min", "max"] as const)("allows valid %s boundaries", (bound) => {
    expect(() =>
      calculate({
        ...sample.concrete,
        gradeMpa: LIMITS.gradeMpa[bound],
        volume: LIMITS.volume[bound],
      }),
    ).not.toThrow();
    expect(() =>
      calculate({
        ...sample.tiling,
        tileWidth: LIMITS.tileDimension[bound],
        tileHeight: LIMITS.tileDimension[bound],
        height: LIMITS.dimension[bound],
        width: LIMITS.dimension[bound],
        thickness: LIMITS.bedThickness[bound],
      }),
    ).not.toThrow();
    expect(() =>
      calculate({
        ...sample.plastering,
        area: LIMITS.area[bound],
        thickness: LIMITS.plasterThickness[bound],
      }),
    ).not.toThrow();
  });
});

describe("stored estimates", () => {
  const input = sample.concrete;
  const result = calculate(input);

  it("preserves the recorded quantities and marks a prior version as stale", () => {
    const previous = {
      ...result,
      formulaVersion: "0.9.0",
      materials: result.materials.map((line) => ({ ...line, quantity: 42 })),
    };
    const saved = snapshotSchema.parse({ input, result: previous });
    expect(saved.result).toEqual(previous);
    expect(isCurrentResult(saved.result)).toBe(false);
  });

  it.each([
    { ...result, formulaVersion: "" },
    { ...result, formulaVersion: " " },
    { ...result, formulaVersion: "a".repeat(65) },
    { ...result, isPlaceholder: false },
    { ...result, materials: [] },
    { ...result, materials: [result.materials[0], result.materials[1], result.materials[1]] },
    { ...result, materials: result.materials.map((line) => ({ ...line, quantity: -1 })) },
    { ...result, materials: result.materials.map((line) => ({ ...line, quantity: NaN })) },
    { ...result, materials: result.materials.map((line) => ({ ...line, unit: "t" })) },
    { ...result, materials: result.materials.map((line) => ({ ...line, tileAreaCm2: 30 })) },
    { ...result, module: "building" },
  ])("refuses a malformed result %#", (candidate) => {
    expect(resultSchema.safeParse(candidate).success).toBe(false);
  });

  it("refuses a partial tile size, inconsistent area and fractional pieces", () => {
    const tiled = calculate(sample.tiling);
    for (const patch of [{ tileWidthCm: undefined }, { tileAreaCm2: 5 }, { quantity: 0.7 }]) {
      const materials = tiled.materials.map((line) =>
        line.material === "tiles" ? { ...line, ...patch } : line,
      );
      expect(resultSchema.safeParse({ ...tiled, materials }).success).toBe(false);
    }
  });

  it("refuses a mismatch between the input and saved module, brick type or tile", () => {
    expect(snapshotSchema.safeParse({ input: sample.painting, result }).success).toBe(false);
    expect(
      snapshotSchema.safeParse({
        input: { ...sample.building, brickType: "block15" },
        result: calculate(sample.building),
      }).success,
    ).toBe(false);
    expect(
      snapshotSchema.safeParse({
        input: { ...sample.tiling, tileHeight: 20 },
        result: calculate(sample.tiling),
      }).success,
    ).toBe(false);
  });
});
