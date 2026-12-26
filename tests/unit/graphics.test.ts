import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

describe("transparent site illustration", () => {
  for (const format of ["avif", "webp"]) {
    it.each([480, 672, 720, 960, 1440])(
      "keeps the page visible around " + format + " at %ipx",
      async (width) => {
        const file = await readFile("public/art/site-" + width + "." + format);
        const asset = sharp(file);
        const meta = await asset.metadata();
        expect(meta.hasAlpha).toBe(true);
        expect(meta.width).toBe(width);
        expect(meta.height).toBe((width * 2) / 3);
        const { data, info } = await asset
          .extractChannel("alpha")
          .raw()
          .toBuffer({ resolveWithObject: true });
        // A transparent corner alone can hide a white rectangle just inside the frame.
        const patch = Math.floor(width * 0.06);
        const height = info.height;
        for (const x of [0, width - patch]) {
          for (const y of [0, height - patch]) {
            let coverage = 0;
            for (let j = y; j < y + patch; ++j)
              for (let i = x; i < x + patch; ++i) coverage += data[j * width + i];
            expect(coverage / (patch * patch * 255)).toBeLessThan(0.03);
          }
        }
        const opaque = data.reduce((total, pixel) => total + (pixel > 240 ? 1 : 0), 0);
        expect(opaque / data.length).toBeGreaterThan(0.18);
      },
    );
  }
});
