import { BED_MORTAR, CM2_PER_M2, TILE_WASTE_PERCENT } from "./constants";
import { tilingSchema, type TilingInput } from "./input";
import { line, mortar, pieceCounts, thicknessMetres } from "./materials";
import { Amount } from "./precision";
import type { CalcResult, MaterialLine } from "./result";
import { complete } from "./working";

export function tiling(input: TilingInput): CalcResult {
  return tilingWithWorking(input).result;
}

/**
 * TODO(FORMULA): PLACEHOLDER. Replace with the approved engineering formula.
 * Input is surface dimensions in metres, bed thickness in cm and a tile
 * area in cm² or tile sides in cm. Output is whole tiles, sand in m³ and
 * cement in kg. The tile cutting allowance does not enlarge the bed.
 */
export function tilingWithWorking(value: TilingInput) {
  const input = tilingSchema.parse(value);
  const surface = new Amount(input.height).times(input.width);
  const tileArea =
    input.method === "area"
      ? new Amount(input.tileArea)
      : new Amount(input.tileHeight).times(input.tileWidth);
  const { pieces, installedUnits } = pieceCounts(
    surface.times(CM2_PER_M2),
    tileArea,
    TILE_WASTE_PERCENT,
  );
  const tileAreaCm2 = tileArea.toNumber();
  const tiles: MaterialLine = {
    ...line("tiles", pieces),
    tileAreaCm2,
    ...(input.method === "dimensions" && {
      tileHeightCm: input.tileHeight,
      tileWidthCm: input.tileWidth,
    }),
  };
  const thickness = thicknessMetres(input.thickness);
  const { sand, cement, working } = mortar(surface.times(thickness), BED_MORTAR);
  return complete(input.module, [tiles, sand, cement], {
    areaM2: surface.toNumber(),
    tileAreaCm2,
    installedUnits,
    thicknessM: thickness.toNumber(),
    ...working,
  });
}
