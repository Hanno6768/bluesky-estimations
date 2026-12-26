import { describe, expect, it } from "vitest";
import { calculateWithWorking, type CalcInput, type CalcWorking } from "../../lib/calc";

const cases = [
  {
    input: {
      module: "concrete",
      method: "dimensions",
      gradeMpa: 25,
      length: 4,
      width: 2,
      height: 0.25,
    },
    working: {
      module: "concrete",
      volumeM3: 2,
      bandMinMpa: 25,
      bandMaxMpa: 35,
      cementKgPerM3: 350,
      sandM3PerM3: 0.45,
      gravelM3PerM3: 0.8,
    },
  },
  {
    input: {
      module: "building",
      brickType: "red",
      height: 0.8,
      width: 1.05,
      thickness: 1,
      mortar: "1:6",
    },
    working: {
      module: "building",
      areaM2: 0.84,
      layers: 2,
      unitFaceCm2: 168,
      installedUnits: 100,
      jointVolumeM3: 0.0364,
      mortarM3: 0.04186,
      cementKgPerM3: 250,
      sandM3PerM3: 1.07,
    },
  },
  {
    input: { module: "plastering", method: "area", area: 10, thickness: 1.5 },
    working: {
      module: "plastering",
      areaM2: 10,
      thicknessM: 0.015,
      mortarM3: 0.15,
      cementKgPerM3: 380,
      sandM3PerM3: 1.07,
    },
  },
  {
    input: { module: "painting", method: "dimensions", height: 7, width: 15, coats: 2 },
    working: {
      module: "painting",
      areaM2: 105,
      primerAreaM2: 105,
      paintAreaM2: 210,
      primerM2PerGallon: 30,
      paintM2PerGallon: 35,
    },
  },
  {
    input: {
      module: "tiling",
      method: "dimensions",
      width: 2,
      height: 3,
      thickness: 2,
      tileWidth: 30,
      tileHeight: 30,
    },
    working: {
      module: "tiling",
      areaM2: 6,
      tileAreaCm2: 900,
      installedUnits: 200 / 3,
      thicknessM: 0.02,
      mortarM3: 0.12,
      cementKgPerM3: 380,
      sandM3PerM3: 1.07,
    },
  },
] satisfies { input: CalcInput; working: CalcWorking }[];

describe("live quantities used by each formula", () => {
  it.each(cases)("shows the intermediate values for $input.module", ({ input, working }) => {
    const estimate = calculateWithWorking(input);
    expect(estimate.working).toEqual(working);
    expect(JSON.parse(JSON.stringify(estimate.working))).toEqual(working);
    expect(estimate.result.isPlaceholder).toBe(true);
  });

  it("shows fractional coverage while keeping whole piece counts exact", () => {
    const { result, working } = calculateWithWorking({
      module: "tiling",
      method: "area",
      width: 0.3,
      height: 0.1,
      tileArea: 110,
      thickness: 2,
    });
    expect(working).toMatchObject({ areaM2: 0.03, installedUnits: 30 / 11 });
    expect(result.materials[0]?.quantity).toBe(3);
  });
});
