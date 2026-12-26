import { describe, it, expect } from "vitest";
import { parseDimension, formSchema, formInput, defaults } from "@/lib/form-input";
import { calculate, calculateWithWorking, MODULES, type CalcInput } from "@/lib/calc";
import { recap, breakdown, materialName, materialUnit } from "@/lib/presentation";
import { swapWithinGroup } from "@/lib/project-client";
import { referencesFor } from "@/lib/references";
import en from "@/messages/en.json";
import ar from "@/messages/ar.json";

const languages = { en: { locale: "en", copy: en }, ar: { locale: "ar", copy: ar } } as const;
const examples: CalcInput[] = [
  { module: "concrete", method: "dimensions", gradeMpa: 27.5, height: 2, width: 5, length: 3 },
  { module: "building", brickType: "block15", width: 6, height: 3, thickness: 0.5, mortar: "1:8" },
  { module: "plastering", method: "area", area: 2, thickness: 2 },
  { module: "painting", method: "dimensions", coats: 2, height: 3, width: 4 },
  { module: "tiling", method: "area", height: 2, width: 4, tileArea: 1600, thickness: 1 },
];
function keys(value: unknown, path = ""): string[] {
  if (typeof value === "string") {
    expect(value.trim()).not.toBe("");
    return [path];
  }
  if (!value || typeof value !== "object") throw new Error("Invalid message");
  return Object.entries(value)
    .flatMap(([k, v]) => {
      expect(k).not.toContain(".");
      return keys(v, path + "." + k);
    })
    .sort();
}
describe("estimator presentation", () => {
  it("has complete message parity and no forbidden terminology", () => {
    expect(keys(en)).toEqual(keys(ar));
    expect(JSON.stringify(ar)).not.toContain("الملاط");
    for (const term of [
      "رملة",
      "زلط",
      "أسمنت",
      "نص طوبة",
      "طوبة ونص",
      "طوبتين",
      "بلوك اسمنتي",
      "طوب أحمر",
      "وجهين",
      "ثلاثة أوجه",
      "أعمال البياض",
      "أعمال البلاط",
      "أعمال الطلاء",
      "العيار",
      "المونة",
      "الخرسانة",
      "البلاطة",
      "الطوبة",
    ])
      expect(JSON.stringify(ar)).toContain(term);
  });
  it.each(examples)("round trips $module drafts without adding hidden fields", (input) => {
    const citations = referencesFor(input);
    expect(citations.length).toBeGreaterThan(0);
    for (const { key, href } of citations) {
      expect(en.references[key]).toBeTruthy();
      expect(ar.references[key]).toBeTruthy();
      expect(new URL(href).protocol).toBe("https:");
    }
    const raw = defaults(input.module, input);
    expect(formSchema(input.module).parse(raw)).toEqual(input);
    for (const locale of ["ar", "en"] as const) {
      const values = [
        ...recap(input, languages[locale]),
        ...breakdown(calculateWithWorking(input).working, languages[locale]),
      ];
      expect(values.length).toBeGreaterThan(2);
      expect(
        values.every((row) => row.label && row.value && !row.value.includes("undefined")),
      ).toBe(true);
      for (const line of calculate(input).materials)
        expect(materialName(line, languages[locale])).toBeTruthy();
    }
  });
  it("preserves exact inputs and trade-specific piece names", () => {
    const input: CalcInput = {
      module: "tiling",
      method: "area",
      width: 4.567891,
      height: 2,
      tileArea: 2400,
      thickness: 1,
    };
    expect(recap(input, languages.en).find((row) => row.numericValue === 4.567891)?.value).toBe(
      "4.567891 m",
    );
    expect(materialUnit(calculate(input).materials[0], languages.ar)).toBe("بلاطة");
    expect(
      materialUnit(
        calculate({
          module: "building",
          brickType: "red",
          height: 2,
          width: 3,
          thickness: 1,
          mortar: "1:8",
        }).materials[0],
        languages.ar,
      ),
    ).toBe("طوبة");
  });
  it("uses the correct trading unit for a single piece or layer", () => {
    for (const [material, single, many, arabic] of [
      ["red", "brick", "bricks", "طوبة"],
      ["block15", "block", "blocks", "بلوكة"],
      ["block20", "block", "blocks", "بلوكة"],
      ["tiles", "tile", "tiles", "بلاطة"],
    ] as const) {
      const line = { material, unit: "pcs", quantity: 1 } as const;
      expect(materialUnit(line, languages.en)).toBe(single);
      expect(materialUnit({ ...line, quantity: 2 }, languages.en)).toBe(many);
      expect(materialUnit(line, languages.ar)).toBe(arabic);
      expect(materialUnit({ ...line, quantity: 2 }, languages.ar)).toBe(arabic);
    }
    const wall = examples[1];
    if (wall.module !== "building") throw new Error("Missing wall input");
    for (const [thickness, expected] of [
      [0.5, "1 layer"],
      [1, "2 layers"],
    ] as const) {
      const { working } = calculateWithWorking({ ...wall, thickness });
      expect(
        breakdown(working, languages.en).find(({ label }) => label === en.working.layers)?.value,
      ).toBe(expected);
    }
  });
  it("recaps the locked mix and distinguishes brick sizes", () => {
    expect(recap(examples[2], languages.ar).some((row) => row.value === "1:4")).toBe(true);
    expect(recap(examples[1], languages.en)[0].value).toContain("40 × 20 × 15 cm");
  });
  it("keeps unequal dimensions in left-to-right order inside Arabic descriptions", () => {
    const arContext = { ...languages.ar, digits: "arab" } as const;
    const block = recap(examples[1], languages.ar)[0].value;
    const tile = calculate({
      module: "tiling",
      method: "dimensions",
      width: 2,
      height: 3,
      thickness: 2,
      tileHeight: 60,
      tileWidth: 30,
    }).materials[0];
    expect(block).toContain("\u200e40 \u200e×\u200e 20 \u200e×\u200e 15\u200e");
    expect(materialName(tile, arContext)).toContain("\u200e٦٠ \u200e×\u200e ٣٠\u200e");
    expect(materialName(tile, languages.en)).toContain("60 × 30 cm");
  });
  it("ignores inactive inputs and rejects ambiguous entries", () => {
    expect(
      formInput("painting", { area: "2", method: "area", coats: "1", width: "invalid" }),
    ).toEqual({ module: "painting", method: "area", area: 2, coats: 1 });
    expect(parseDimension("٣٢٫٧٥")).toBe(32.75);
    expect(parseDimension("")).toBeUndefined();
    for (const invalid of [
      "1,000",
      "3.2.3",
      "5e-3",
      "1.",
      ".",
      "٣٫١.٨",
      "１",
      "0x15",
      "NaN",
      "1.5555555",
      "1 m",
    ])
      expect(Number.isNaN(parseDimension(invalid))).toBe(true);
    for (const trade of MODULES)
      expect(formSchema(trade).safeParse(defaults(trade)).success).toBe(false);
  });
  it("moves items within the same trade without displacing the others", () => {
    const items = [examples[0], examples[1], examples[0]].map((input, i) => ({
      id: "" + i,
      input,
      label: "L" + i,
      result: calculate(input),
      updatedAt: "",
      createdAt: "",
    }));
    expect(swapWithinGroup(items, "2", -1).map((i) => i.id)).toEqual(["2", "1", "0"]);
    expect(swapWithinGroup(items, "1", -1)).toBe(items);
  });
});
