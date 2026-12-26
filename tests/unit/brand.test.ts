import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { designs, signature } from "@/lib/brand";

function luminance(hex: string) {
  const components = hex.match(/[a-f0-9]{2}/gi);
  if (components?.length !== 3) throw new Error("Invalid color");
  const [r, g, b] = components
    .map((pair) => parseInt(pair, 16) / 255)
    .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(first: string, second: string) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

describe.each(designs)("approved tower %s", (name) => {
  it.each(["en", "ar"] as const)(
    "has transparent, aligned %s artwork in both themes",
    async (locale) => {
      const css = await readFile("styles/base.css", "utf8");
      const paper = Array.from(css.matchAll(/--paper:\s*(#[0-9a-f]{6})/gi), (match) => match[1]);
      expect(paper.length).toBeGreaterThanOrEqual(2);
      const frames = await Promise.all(
        (["light", "dark"] as const).map(async (theme, i) => {
          const { src, width, height } = signature(name, locale, theme);
          const svg = await readFile("public" + src, "utf8");
          expect(svg).not.toMatch(
            /<(text|image|script|foreignObject|style)\b|href=|url\(|NaN|Infinity/i,
          );
          expect(svg).toContain('viewBox="0 0 ' + width + " " + height + '"');
          const colors = new Set(svg.match(/#[a-f\d]{6}/gi));
          expect(colors.size).toBeGreaterThanOrEqual(2);
          for (const ink of colors) expect(contrast(ink, paper[i])).toBeGreaterThanOrEqual(7);
          const pixels = sharp(Buffer.from(svg));
          const alpha = await pixels.clone().extractChannel("alpha").raw().toBuffer();
          expect(alpha.length).toBe(width * height);
          expect(alpha.filter((v) => v > 225).length).toBeGreaterThan(width * height * 0.06);
          expect(alpha.filter((v) => v === 0).length).toBeGreaterThan(width * height * 0.4);
          return { svg, alpha };
        }),
      );
      expect(frames[0].svg).not.toEqual(frames[1].svg);
      const outline = (svg: string) => svg.replace(/#[a-f\d]{6}/gi, "#000");
      expect(outline(frames[0].svg)).toEqual(outline(frames[1].svg));
      expect(frames[0].alpha.equals(frames[1].alpha)).toBe(true);
    },
  );
});

it.each([192, 512])(
  "keeps the %ipx launcher artwork inside the maskable safe zone",
  async (size) => {
    const { data, info } = await sharp("public/brand/icon-" + size + ".png")
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    expect([info.width, info.height]).toEqual([size, size]);
    const midpoint = (size - 1) / 2;
    let area = 0;
    let extent = 0;
    for (let index = 0; index < data.length; index += info.channels) {
      if (data[index] < 80) continue;
      const n = index / info.channels;
      const distance = Math.hypot((n % size) - midpoint, Math.floor(n / size) - midpoint);
      extent = Math.max(extent, distance);
      area++;
    }
    expect(area).toBeGreaterThan(size * size * 0.05);
    expect(extent).toBeLessThanOrEqual(size * 0.4);
  },
);

it("embeds a transparent tower for Excel", async () => {
  const image = sharp("public/brand/tower-print.png");
  expect((await image.metadata()).hasAlpha).toBe(true);
  expect((await image.stats()).channels.at(-1)).toMatchObject({ min: 0, max: 255 });
});
