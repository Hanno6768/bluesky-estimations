import { z } from "zod/mini";
import {
  BRICK_TYPES,
  COATS,
  DISPLAY,
  LIMITS,
  MORTARS,
  WALL_THICKNESSES,
  type ModuleId,
} from "./constants";
import { Amount } from "./precision";

// API and UI consume these keys. Parse localized text before this boundary.
function missingOrInvalid({ input }: { input?: unknown }) {
  return input === undefined || input === null || input === "" ? "required" : "invalid";
}

function measurement({ min, max }: { min: number; max: number }) {
  return z.number({ error: missingOrInvalid }).check(
    z.positive({ error: "positive", abort: true }),
    z.gte(min, { error: "min", abort: true }),
    z.lte(max, { error: "max", abort: true }),
    z.refine((value) => new Amount(value).decimalPlaces() <= DISPLAY.inputDecimals, {
      error: "invalid",
    }),
  );
}

const dimensions = {
  height: measurement(LIMITS.dimension),
  width: measurement(LIMITS.dimension),
};
const concrete = {
  module: z.literal("concrete"),
  gradeMpa: measurement(LIMITS.gradeMpa),
};
const strict = { error: "invalid" };
export const concreteSchema = z.discriminatedUnion(
  "method",
  [
    z.strictObject(
      {
        ...concrete,
        method: z.literal("volume"),
        volume: measurement(LIMITS.volume),
      },
      strict,
    ),
    z
      .strictObject(
        {
          ...concrete,
          method: z.literal("dimensions"),
          ...dimensions,
          length: measurement(LIMITS.dimension),
        },
        strict,
      )
      .check(
        z.refine(
          (value) =>
            new Amount(value.length).times(value.width).times(value.height).lte(LIMITS.volume.max),
          { path: ["height"], error: "max" },
        ),
      ),
  ],
  strict,
);

export const buildingSchema = z.strictObject(
  {
    module: z.literal("building"),
    brickType: z.enum(BRICK_TYPES, { error: missingOrInvalid }),
    ...dimensions,
    thickness: z.literal(WALL_THICKNESSES, { error: missingOrInvalid }),
    mortar: z.enum(MORTARS, { error: missingOrInvalid }),
  },
  strict,
);

const byArea = { method: z.literal("area"), area: measurement(LIMITS.area) };
const byDimensions = { method: z.literal("dimensions"), ...dimensions };
const plastering = {
  module: z.literal("plastering"),
  thickness: measurement(LIMITS.plasterThickness),
};
export const plasteringSchema = z.discriminatedUnion(
  "method",
  [
    z.strictObject({ ...plastering, ...byArea }, strict),
    z.strictObject({ ...plastering, ...byDimensions }, strict),
  ],
  strict,
);
const painting = {
  module: z.literal("painting"),
  coats: z.literal(COATS, { error: missingOrInvalid }),
};
export const paintingSchema = z.discriminatedUnion(
  "method",
  [
    z.strictObject({ ...painting, ...byArea }, strict),
    z.strictObject({ ...painting, ...byDimensions }, strict),
  ],
  strict,
);
const tiling = {
  module: z.literal("tiling"),
  ...dimensions,
  thickness: measurement(LIMITS.bedThickness),
};
export const tilingSchema = z.discriminatedUnion(
  "method",
  [
    z.strictObject(
      {
        ...tiling,
        method: z.literal("area"),
        tileArea: measurement(LIMITS.tileArea),
      },
      strict,
    ),
    z.strictObject(
      {
        ...tiling,
        method: z.literal("dimensions"),
        tileHeight: measurement(LIMITS.tileDimension),
        tileWidth: measurement(LIMITS.tileDimension),
      },
      strict,
    ),
  ],
  strict,
);

export const inputSchema = z.discriminatedUnion(
  "module",
  [concreteSchema, buildingSchema, plasteringSchema, paintingSchema, tilingSchema],
  strict,
);

export type CalcInput = z.infer<typeof inputSchema>;
export type InputFor<M extends ModuleId> = Extract<CalcInput, { module: M }>;
export type ConcreteInput = InputFor<"concrete">;
export type BuildingInput = InputFor<"building">;
export type PlasteringInput = InputFor<"plastering">;
export type PaintingInput = InputFor<"painting">;
export type TilingInput = InputFor<"tiling">;
