// All dimensions, rates and allowances are provisional. See docs/FORMULAS.md.
export const MODULES = ["concrete", "building", "plastering", "painting", "tiling"] as const;
export type ModuleId = (typeof MODULES)[number];

// Bump each affected module whenever its calculation or assumptions change.
export const FORMULA_VERSIONS = {
  concrete: "1.1.0",
  building: "1.0.0",
  plastering: "1.0.0",
  painting: "1.0.0",
  tiling: "1.0.0",
} as const satisfies Record<ModuleId, string>;

export const FORMULA_PLACEHOLDERS = {
  concrete: true,
  building: true,
  plastering: true,
  painting: true,
  tiling: true,
} as const satisfies Record<ModuleId, boolean>;

export const BRICK_TYPES = ["red", "block20", "block15"] as const;
export type BrickType = (typeof BRICK_TYPES)[number];
export const MATERIALS = [
  "cement",
  "sand",
  "gravel",
  ...BRICK_TYPES,
  "primer",
  "paint",
  "tiles",
] as const;
export type MaterialId = (typeof MATERIALS)[number];
export const UNITS = ["kg", "m3", "pcs", "gal", "t", "cm3"] as const;
export type Unit = (typeof UNITS)[number];
export const BASE_UNITS = {
  cement: "kg",
  sand: "m3",
  gravel: "m3",
  red: "pcs",
  block20: "pcs",
  block15: "pcs",
  primer: "gal",
  paint: "gal",
  tiles: "pcs",
} as const satisfies Record<MaterialId, Unit>;

export const MODULE_PRODUCTS = {
  concrete: ["cement", "sand", "gravel"],
  building: ["masonry", "cement", "sand"],
  plastering: ["cement", "sand"],
  painting: ["primer", "paint"],
  tiling: ["tiles", "sand", "cement"],
} as const satisfies Record<ModuleId, readonly (MaterialId | "masonry")[]>;
export const VERSION_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_.+-]{0,63}$/;

export const CM_PER_M = 100;
export const CM2_PER_M2 = CM_PER_M ** 2;
export const CM3_PER_M3 = CM_PER_M ** 3;
export const KG_PER_TONNE = 1_000;
export const PERCENT = 100;
export const DECIMAL_PRECISION = 50;
export const DEFAULT_DIGITS: "latn" | "arab" = "latn";
export const ARABIC_INDIC_DIGITS = "٠١٢٣٤٥٦٧٨٩";
export const DISPLAY = {
  tonnesFromKg: 10_000,
  cm3BelowM3: 0.01,
  inputDecimals: 6, // Decimal places accepted from both the form and the API.
  decimals: 3,
  maxDecimals: 12,
  minSignificantDigits: 3,
} as const;

// These bounds guard against typos and excessive values. They do not
// establish the suitability of a dimension for a construction project.
export const LIMITS = {
  gradeMpa: { min: 10, max: 50 },
  dimension: { min: 0.01, max: 1_000 }, // m
  volume: { min: 0.000001, max: 1_000_000 }, // m³
  area: { min: 0.0001, max: 1_000_000 }, // m²
  plasterThickness: { min: 0.1, max: 10 }, // cm
  bedThickness: { min: 0.1, max: 20 }, // cm
  tileDimension: { min: 1, max: 500 }, // cm
  tileArea: { min: 1, max: 250_000 }, // cm²
} as const;

export const COMMON_GRADES = [15, 20, 25, 30, 35, 40] as const;
// Example ranges and quantities per m³ from FAO table 9, gravel-only rows
// (b), (a), rich and very rich. These ranges do not certify a mix design.
export const CONCRETE_RATES = [
  { minMpa: 7, maxMpa: 10, cementKg: 175, sandM3: 0.375, gravelM3: 1 },
  { minMpa: 15, maxMpa: 20, cementKg: 250, sandM3: 0.3, gravelM3: 1 },
  { minMpa: 25, maxMpa: 35, cementKg: 350, sandM3: 0.45, gravelM3: 0.8 },
  { minMpa: 40, maxMpa: 60, cementKg: 400, sandM3: 0.5, gravelM3: 0.75 },
] as const;

// Width is depth through the wall. The exposed face is length × height.
export const BRICK_SIZES_CM = {
  red: { length: 20, width: 10, height: 7 },
  block20: { length: 40, width: 20, height: 20 },
  block15: { length: 40, width: 15, height: 20 },
} as const satisfies Record<BrickType, Record<"length" | "width" | "height", number>>;
export const WALL_THICKNESSES = [0.5, 1, 1.5, 2] as const;
export const BRICKS_PER_LAYER = 0.5;
export const JOINT_CM = 1;
export const MASONRY_WASTE_PERCENT = { pieces: 5, mortar: 15 } as const;

export const MORTARS = ["1:6", "1:8"] as const;
export const PLASTER_MORTAR = "1:4";
export const BED_MORTAR = "1:4";
// Loose material quantities per m³ of placed mortar.
export const MORTAR_RATES = {
  "1:4": { cementKg: 380, sandM3: 1.07 },
  "1:6": { cementKg: 250, sandM3: 1.07 },
  "1:8": { cementKg: 185, sandM3: 1.1 },
} as const;
export const TILE_WASTE_PERCENT = 10;
export const COATS = [1, 2, 3] as const;
export const PAINT_COVERAGE = {
  primerCoats: 1,
  primerM2PerGallon: 30,
  paintM2PerGallon: 35,
} as const;
