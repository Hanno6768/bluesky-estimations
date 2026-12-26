import {
  BRICKS_PER_LAYER,
  BRICK_SIZES_CM,
  CM2_PER_M2,
  CM_PER_M,
  JOINT_CM,
  MASONRY_WASTE_PERCENT,
} from "./constants";
import { buildingSchema, type BuildingInput } from "./input";
import { line, mortar, pieceCounts, withWaste } from "./materials";
import { Amount } from "./precision";
import type { CalcResult } from "./result";
import { complete } from "./working";

export function building(input: BuildingInput): CalcResult {
  return buildingWithWorking(input).result;
}

/**
 * TODO(FORMULA): PLACEHOLDER. Replace with the approved engineering formula.
 * Input is a wall in metres, unit type, thickness in bricks and mortar ratio.
 * Output is whole bricks/blocks, cement in kg and sand in m³.
 * Model full joints around every face and between adjacent layers.
 */
export function buildingWithWorking(value: BuildingInput) {
  const input = buildingSchema.parse(value);
  const { length, width, height } = BRICK_SIZES_CM[input.brickType];
  const layers = input.thickness / BRICKS_PER_LAYER;
  const area = new Amount(input.height).times(input.width);
  const face = length * height;
  const moduleFace = (length + JOINT_CM) * (height + JOINT_CM);
  const coveredCm2 = area.times(CM2_PER_M2).times(layers);
  const { pieces, installedUnits } = pieceCounts(
    coveredCm2,
    moduleFace,
    MASONRY_WASTE_PERCENT.pieces,
  );

  // Find the volume of the joints using unrounded installed coverage.
  // Neither spare units nor partially used units displace any extra mortar.
  const faceJoints = area
    .times(layers)
    .times(width)
    .times(moduleFace - face)
    .div(moduleFace);
  const betweenLayers = area.times(layers - 1).times(JOINT_CM);
  const jointM3 = faceJoints.plus(betweenLayers).div(CM_PER_M);
  const { cement, sand, working } = mortar(
    withWaste(jointM3, MASONRY_WASTE_PERCENT.mortar),
    input.mortar,
  );
  return complete(input.module, [line(input.brickType, pieces), cement, sand], {
    areaM2: area.toNumber(),
    layers,
    unitFaceCm2: moduleFace,
    installedUnits,
    jointVolumeM3: jointM3.toNumber(),
    ...working,
  });
}
