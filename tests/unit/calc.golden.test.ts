import { describe, expect, it } from "vitest";
import { calculate, type BuildingInput, type TilingInput } from "../../lib/calc";

// Hand-worked cases for the provisional rates documented in docs/FORMULAS.md.
// Add independently approved examples here when each formula is supplied.
describe("concrete", () => {
  it("uses the same reference quantities for 2 m³ with either entry method", () => {
    const result = calculate({ module: "concrete", gradeMpa: 25, method: "volume", volume: 2 });
    expect(result.materials).toEqual([
      { material: "cement", unit: "kg", quantity: 700 },
      { material: "sand", unit: "m3", quantity: 0.9 },
      { material: "gravel", unit: "m3", quantity: 1.6 },
    ]);
    expect(
      calculate({
        module: "concrete",
        gradeMpa: 25,
        method: "dimensions",
        length: 4,
        width: 2,
        height: 0.25,
      }),
    ).toEqual(result);
  });

  it.each([
    [10, 175, 0.375, 1],
    [12.5, 212.5, 0.3375, 1],
    [15, 250, 0.3, 1],
    [20, 250, 0.3, 1],
    [22.5, 300, 0.375, 0.9],
    [25, 350, 0.45, 0.8],
    [30, 350, 0.45, 0.8],
    [32.5, 350, 0.45, 0.8],
    [35, 350, 0.45, 0.8],
    [37.5, 375, 0.475, 0.775],
    [40, 400, 0.5, 0.75],
    [50, 400, 0.5, 0.75],
  ])("uses the reference segment for %s MPa", (gradeMpa, cement, sand, gravel) => {
    const result = calculate({ module: "concrete", gradeMpa, method: "volume", volume: 1 });
    expect(result.materials.map((m) => m.quantity)).toEqual([cement, sand, gravel]);
  });
});

describe("masonry", () => {
  const wall = {
    module: "building",
    brickType: "red",
    height: 0.8,
    width: 1.05,
    thickness: 0.5,
    mortar: "1:6",
  } as const satisfies BuildingInput;

  it("uses 50 installed units and rounds only after adding spares", () => {
    // 0.084 m³ of wall less 0.070 m³ of brick yields 0.014 m³ of joints.
    expect(calculate(wall).materials).toEqual([
      { material: "red", unit: "pcs", quantity: 53 },
      { material: "cement", unit: "kg", quantity: 4.025 },
      { material: "sand", unit: "m3", quantity: 0.017227 },
    ]);
    const leaner = calculate({ ...wall, mortar: "1:8" });
    expect(leaner.materials.map((m) => m.quantity)).toEqual([53, 2.9785, 0.01771]);
  });

  it("adds a filled joint between layers without double rounding pieces", () => {
    const full = calculate({ ...wall, thickness: 1 });
    expect(full.materials.map((m) => m.quantity)).toEqual([105, 10.465, 0.0447902]);
    expect(calculate({ ...wall, thickness: 1.5 }).materials[0]?.quantity).toBe(158);
    expect(calculate({ ...wall, thickness: 2 }).materials[0]?.quantity).toBe(210);
  });

  it("keeps the same exposed face but changes mortar volume with block depth", () => {
    const blockWall = { ...wall, width: 4.1, height: 0.42 };
    const thick = calculate({ ...blockWall, brickType: "block20" });
    const thin = calculate({ ...blockWall, brickType: "block15" });
    expect(thick.materials.map((m) => m.quantity)).toEqual([21, 7.015, 0.0300242]);
    expect(thin.materials.map((m) => m.quantity)).toEqual([21, 5.26125, 0.02251815]);
  });
});

describe("surface finishes", () => {
  it("converts centimetres of plaster to metres for both methods", () => {
    const input = { module: "plastering", thickness: 1.5 } as const;
    const area = calculate({ ...input, method: "area", area: 10 });
    expect(area.materials).toEqual([
      { material: "cement", unit: "kg", quantity: 57 },
      { material: "sand", unit: "m3", quantity: 0.1605 },
    ]);
    expect(calculate({ ...input, method: "dimensions", width: 2, height: 5 })).toEqual(area);
  });

  it.each([1, 2, 3] as const)("includes one primer coat for %s finish coat(s)", (coats) => {
    const input = { module: "painting", coats } as const;
    const area = calculate({ ...input, method: "area", area: 105 });
    expect(area.materials).toEqual([
      { material: "primer", unit: "gal", quantity: 3.5 },
      { material: "paint", unit: "gal", quantity: 3 * coats },
    ]);
    expect(calculate({ ...input, method: "dimensions", width: 7, height: 15 })).toEqual(area);
  });
});

describe("tiling", () => {
  const floor = {
    module: "tiling",
    method: "dimensions",
    width: 2,
    height: 3,
    thickness: 2,
    tileWidth: 30,
    tileHeight: 20,
  } as const satisfies TilingInput;

  it("applies the cut allowance to tiles and retains the original 0.12 m³ bed", () => {
    const dimensions = calculate(floor);
    expect(dimensions.materials).toEqual([
      {
        material: "tiles",
        unit: "pcs",
        quantity: 110,
        tileAreaCm2: 600,
        tileHeightCm: 20,
        tileWidthCm: 30,
      },
      { material: "sand", unit: "m3", quantity: 0.1284 },
      { material: "cement", unit: "kg", quantity: 45.6 },
    ]);
    const area = calculate({
      module: "tiling",
      method: "area",
      width: 2,
      height: 3,
      thickness: 2,
      tileArea: 600,
    });
    expect(area.materials.map((m) => m.quantity)).toEqual([110, 0.1284, 45.6]);
    expect(area.materials[0]).toEqual({
      material: "tiles",
      unit: "pcs",
      quantity: 110,
      tileAreaCm2: 600,
    });
  });

  it("uses decimal geometry before rounding whole pieces up", () => {
    expect(calculate({ ...floor, tileHeight: 30 }).materials[0]?.quantity).toBe(74);
    const exact = calculate({ ...floor, width: 0.3, height: 0.1, tileHeight: 11, tileWidth: 10 });
    expect(exact.materials[0]?.quantity).toBe(3);
  });
});
