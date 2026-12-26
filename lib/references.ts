import { MORTARS, type CalcInput } from "./calc";

// These support the preliminary assumptions only. Approved versions should
// reference the corresponding reviewed study on the same audit trail.
const cpwd = "https://cpwd.gov.in/Publication/CPWD_DAR_Vol_I_14092023-Civil.pdf";
const references = {
  concrete:
    "https://www.fao.org/fi/static-media/FI/CDrom/FAO_Training/FAO_Training/General/x6708e/x6708e03.htm",
  masonry:
    "https://www.gobrick.com/media/file/10-dimensioning-and-estimating-brick-masonry.pdf#page=11",
  mortar: cpwd + "#page=153",
  leanMortar: "https://www.fao.org/4/s1250e/S1250E09.htm",
  tileBed: cpwd + "#page=818",
  tileLoss: "https://www.msisurfaces.com/marble-tile-installation/",
  primer: "https://www.benjaminmoore.com/en-us/product/pva-primer/100-11",
  paint:
    "https://www.behr.com/products/interior-paint/premium-plus-interior/premium-plus-interior-eggshell-enamel/",
} as const;

export function referencesFor(input: CalcInput) {
  const keys: (keyof typeof references)[] = [];
  switch (input.module) {
    case "concrete":
      keys.push("concrete");
      break;
    case "building":
      keys.push("masonry", input.mortar === MORTARS[1] ? "leanMortar" : "mortar");
      break;
    case "painting":
      keys.push("primer", "paint");
      break;
    case "plastering":
      keys.push("mortar");
      break;
    case "tiling":
      keys.push("tileLoss", "tileBed", "mortar");
      break;
  }
  return keys.map((key) => ({ key, href: references[key] }));
}
