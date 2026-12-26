import { openSync } from "fontkit";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import art from "../lib/brand-sizes.json" with { type: "json" };

const output = new URL("../public/brand/", import.meta.url);
await mkdir(output, { recursive: true });
const names = {};
for (const lang of ["en", "ar"]) {
  const file = new URL("../messages/" + lang + ".json", import.meta.url);
  names[lang] = JSON.parse(await readFile(file, "utf8")).brand.name;
}
function font(family, script) {
  const file = family + "-" + script + "-wght-normal.woff2";
  return openSync(
    fileURLToPath(
      new URL("../node_modules/@fontsource-variable/" + family + "/files/" + file, import.meta.url),
    ),
  );
}

const sans = font("manrope", "latin");
const arabic = font("noto-sans-arabic", "arabic");

// Shape before outlining so connected letters, marks and kerning survive export.
// The outer group flips the font's upward Y axis. Text never depends on installed fonts.
function lettering(face, weight, copy, box, fill, tracking = 0) {
  const run = face.getVariation({ wght: weight }).layout(copy);
  if (run.glyphs.some((g) => !g.id)) throw new Error("Missing glyph in " + copy);
  const [x, y, width, height] = box;
  let pen = 0;
  const paths = run.glyphs.map((g, i) => {
    const pos = run.positions[i];
    const d = g.path.toSVG();
    const tx = +(pen + pos.xOffset).toFixed(2);
    const ty = +pos.yOffset.toFixed(2);
    pen += pos.xAdvance + tracking;
    return d ? '<path transform="translate(' + tx + " " + ty + ')" d="' + d + '"/>' : "";
  });
  const b = run.bbox;
  const sx = width / (b.maxX - b.minX + tracking * (run.glyphs.length - 1));
  const sy = height / (b.maxY - b.minY);
  const transform =
    "translate(" +
    x +
    " " +
    y +
    ") scale(" +
    sx.toFixed(7) +
    " -" +
    sy.toFixed(7) +
    ") translate(" +
    (-b.minX).toFixed(2) +
    " " +
    (-b.maxY).toFixed(2) +
    ")";
  return '<g fill="' + fill + '" transform="' + transform + '">' + paths.join("") + "</g>";
}

const inks = {
  light: { ink: "#06293f", tower: "#035272", water: "#055675" },
  dark: { ink: "#ffffff", tower: "#ffffff", water: "#a0e5ff" },
};
function tower({ tower, water }) {
  // Twelve storeys, with foreshortening towards the right of the façade.
  const windows = [];
  for (let r = 0; r < 12; r++) {
    const base = 33 + 8.6 * r;
    const slope = 0.68 - 0.047 * r;
    for (let c = 0; c < 4; c++) {
      const x = c * 6.45;
      const y = +(base + x * slope).toFixed(2);
      const h = +(6.05 - r * 0.12).toFixed(2);
      windows.push(
        "M" +
          (122 + x) +
          " " +
          y +
          "l5.17 " +
          (5.17 * slope).toFixed(2) +
          "v" +
          h +
          "l-5.17 -" +
          (5.17 * slope).toFixed(2) +
          "Z",
      );
    }
  }
  return `<g fill="${tower}">
    <path d="M95 23 106 0l48 38v8L108 10 96 28Z M98 28l11-15v139l-11 2Z"/>
    <path d="M58 83 82 60l13 7v86l-5 2V72l-2 1v80l-7 2V74L58 94Z M54 99l26-22v4L54 103Z"/>
    <path d="M55 105l3-3v61l-3 1Z M59.5 101l3.5-3v62l-3.5 1Z M64.5 97l4-3.5V159l-4 1Z M70 92l7.8-6.8V158l-7.8 1Z"/>
    <path d="${windows.join("")}"/>
    <path d="M122 134l5 1v17h-5Z M128.5 135.3l5 1V154h-5Z M135 136.5l5 1V154h-5Z M141.5 137.8l5 1V155h-5Z"/>
    <path d="M154 45l9-4 20 14v4l-19-13v3l19 13v99l-3-1V66l-16-10v3l4 3v96l-14-2Z M173 65l4 3v91l-4-1Z"/>
  </g>
  <path fill="${water}" d="M0 183Q61 156 120 149Q181 156 240 183Q120 151 0 183Z M16 184Q120 163 224 184Q120 174 16 184Z"/> `;
}

// At 50 CSS pixels, the fine mullions of the full-size drawing are subpixel.
// Fewer bays and a larger opening between the two arches preserve the silhouette.
function smallTower({ tower, water }) {
  const windows = [];
  for (let row = 0; row < 7; row++) {
    const slope = 0.66 - 0.087 * row;
    const rise = (slope * 7.1).toFixed(2);
    for (let col = 0; col < 3; col++) {
      const x = col * 10.55;
      const y = (37 + 13.55 * row + x * slope).toFixed(2);
      windows.push(`M${121 + x} ${y}l7.1 ${rise}v9l-7.1 -${rise}Z`);
    }
  }
  return `<g fill="${tower}">
    <path d="M91 23 105 0l51 37v11L108 13l-14 20Z M98 34l13-17v138l-13 2Z"/>
    <path d="M54 84 81 60l11 6v89l-12 3V76L54 98Z M54 105l6-5v63l-6 2Z M64 96l6-5v70l-6 1Z M74 88l8-7v78l-8 1Z"/>
    <path d="${windows.join("")}M121 131l7 1v21h-7Z M131.5 133l7 1v20h-7Z M142 135l7 1v20h-7Z"/>
    <path d="M156 46l10-4 22 16v8l-21-14v6l21 14v92l-6-2V77l-5-3v87l-6-2V70l-5-3v91l-10-2Z"/>
  </g>
  <path fill="${water}" d="M0 183Q61 155 120 147Q179 155 240 183Q120 154 0 183Z M19 184Q120 157 221 184Q120 176 19 184Z"/>`;
}

// High-contrast capitals drawn for the restored tower. The title and
// descriptor share their two outer alignments at the size of the full signature.
function towerTitle(x, y, fill) {
  return `<g fill="${fill}" transform="translate(${x} ${y}) scale(.961 1)">
    <path fill-rule="evenodd" d="M0 1H24.5C37.5 1 44 5.8 44 13.2 44 20.1 38.9 24.7 31 25.9 41.9 26.8 48 32 48 39.9 48 49.5 39.1 55 26.7 55H0v-1.3q6.5-.3 6.5-5.4V7.7Q6.5 2.5 0 2.3ZM15.4 25.3H23C31.6 25.3 35 21.2 35 14.2 35 7.1 30.3 2.9 22.9 2.9H15.4ZM15.4 27.2v20.4q0 5.5 6.3 5.5H25C34.7 53.1 38.6 47.7 38.6 40.5 38.6 31.2 32.1 27.2 23.3 27.2Z"/>
    <path d="M51 1h22v1.3q-6.5.3-6.5 5.4v40.4q0 5 5.7 5h5C86.6 53.1 91 48.2 95.5 39h1.3L93 55H51v-1.3q6.5-.3 6.5-5.4V7.7Q57.5 2.5 51 2.3Z"/>
    <path d="M97 1h22v1.3q-6.5.3-6.5 5.4v25C112.5 46 119.8 52 129 52c10.4 0 16.5-6.3 16.5-20V11q0-8-8-8.7V1h18v1.3q-7.5.7-7.5 8.7v21c0 15.4-7 24-21 24-14.4 0-23.5-7.2-23.5-22V7.7Q103.5 2.5 97 2.3Z"/>
    <path d="M157 1h42l2.6 13.6h-1.2C196.5 7.2 193.3 3 184.6 3h-12.1v23.2h10.6c7.7 0 9.2-3.9 10.1-8.4h1.2v19.4h-1.2c-.9-5.5-2.9-9-10.1-9h-10.6v19.9q0 4.9 5.1 4.9h7.4c9.7 0 14-5 18.2-13.3h1.3L201 55h-44v-1.3q6.5-.3 6.5-5.4V7.7Q163.5 2.5 157 2.3Z"/>
    <g transform="translate(15 0)"><path d="M253 5l-4.8 11h-1C245.2 7.7 239 2 232.6 2c-6.1 0-10.2 3.3-10.2 8.7 0 5.7 4.3 8.9 14.9 13C248.7 28.1 255 32.4 255 41c0 9-8.7 15-20.3 15-7.1 0-14.2-2.7-19.7-7l5.2-11.4h1c1.8 9 7.8 16.4 16.5 16.4 6.2 0 10.5-3.7 10.5-9.4 0-6.2-4.5-8.9-15.3-13.3C222.8 27.2 216 23 216 14.7 216 5.6 223.4 0 234 0c7.1 0 13.4 1.9 19 5Z"/>
    <path d="M258 1h22v1.3q-6.5.3-6.5 5.4v21.6L295 8.6q5.3-5.6-3.8-6.3V1h18.9v1.3q-6 .3-12 6L282 23.7l22.4 25.5q3.9 4.2 7.8 4.5V55h-15.4l-21-25-2.3 2.2v16.1q0 5.1 6.5 5.4V55h-22v-1.3q6.5-.3 6.5-5.4V7.7Q264.5 2.5 258 2.3Z"/>
    <path d="M312.5 1h21.1v1.3q-6.6.6-3.3 6L343 28.7 355.4 9q3.8-6.1-5.3-6.7V1H365v1.3q-3.6.6-7.6 6.8l-13.3 21.4v17.6q0 5.3 7.8 5.6V55h-24.6v-1.3q7.8-.3 7.8-5.6V31.7L320.2 8.3q-3.3-5.1-7.7-6Z"/></g>
  </g>`;
}

function signature(kind, lang, palette) {
  const small = kind === "compact";
  const size = art[kind];
  const words = names[lang].split(" ");
  const main = words.slice(0, 2).join(" ");
  const secondary = words.slice(2).join(" ");
  if (!secondary) throw new Error("Review the company name and line breaks");
  const x = size.mark + size.gap;
  const { ink, water } = palette;
  const dx = lang === "ar" ? size.ar + size.gap : 0;
  const symbol =
    '<g transform="translate(' +
    dx +
    " 0) scale(" +
    (size.height / 184).toFixed(7) +
    ')">' +
    (small ? smallTower(palette) : tower(palette)) +
    "</g>";
  if (lang === "ar") {
    const topH = Math.round(size.ar * 0.29);
    const bottomH = Math.round(size.ar * (small ? 0.205 : 0.19));
    const gap = small ? 9 : 12;
    const y = Math.round((size.height - topH - bottomH - gap) / 2);
    const bottomW = Math.round(size.ar * (small ? 0.855 : 0.8));
    return (
      symbol +
      lettering(arabic, small ? 800 : 740, main, [0, y, size.ar, topH], ink) +
      lettering(
        arabic,
        small ? 680 : 590,
        secondary,
        [(size.ar - bottomW) / 2, y + topH + gap, bottomW, bottomH],
        water,
      )
    );
  }
  if (main.toUpperCase() !== "BLUE SKY")
    throw new Error("Review the drawn English capitals for this company name.");
  const title = small
    ? `<g transform="translate(${x} 31) scale(1 1.1)" stroke="${ink}" stroke-width="1.55" stroke-linejoin="round">${towerTitle(0, 0, ink)}</g>`
    : towerTitle(x, 52, ink);
  const subtitle = lettering(
    sans,
    small ? 730 : 640,
    secondary.toUpperCase(),
    [x, small ? 106 : 126, size.en, small ? 29 : 23],
    water,
    small ? 140 : 435,
  );
  return symbol + title + subtitle;
}

// Keep the relative heights and line breaks from the supplied square artwork.
// The English descriptor spans the full width. Arabic reads as a single line.
function stacked(lang, palette) {
  const isArabic = lang === "ar";
  const scale = isArabic ? 1.12 : 0.97;
  const x = (art.stacked.width - art.full.mark * scale) / 2;
  const mark = `<g transform="translate(${x} 3) scale(${scale})">${tower(palette)}</g>`;
  const words = names[lang].split(" ");
  const text = isArabic
    ? lettering(arabic, 710, names[lang], [4, 237, 440, 69], palette.ink)
    : towerTitle(41, 203, palette.ink) +
      lettering(
        sans,
        620,
        words.slice(2).join(" ").toUpperCase(),
        [4, 287, 440, 26],
        palette.water,
        500,
      );
  return mark + text;
}

function svg(width, height, body) {
  const file = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${body.trim().replace(/>\s+</g, "><")}</svg>\n`;
  if (/NaN|Infinity/.test(file)) throw new Error("Invalid outline");
  return file;
}
async function save(file, body) {
  await writeFile(new URL(file, output), body);
}
async function render(file, vector, width) {
  const png = await sharp(Buffer.from(vector), { density: 288 })
    .resize({ width })
    .png({ compressionLevel: 9 })
    .toBuffer();
  await save(file, png);
}

for (const [theme, palette] of Object.entries(inks)) {
  await save("tower-" + theme + ".svg", svg(240, 184, tower(palette)));
  const mark = svg(240, 184, smallTower(palette));
  await save("mark" + (theme === "dark" ? "-dark" : "") + ".svg", mark);
  if (theme === "light") await render("tower-print.png", mark, 420);
  for (const lang of Object.keys(names)) {
    const { width, height } = art.stacked;
    await save(
      ["stacked", lang, theme].join("-") + ".svg",
      svg(width, height, stacked(lang, palette)),
    );
  }
  for (const kind of ["full", "compact"]) {
    const size = art[kind];
    for (const lang of Object.keys(names)) {
      const file = [kind, lang, theme].join("-");
      const width = size.mark + size.gap + size[lang];
      await save(file + ".svg", svg(width, size.height, signature(kind, lang, palette)));
    }
  }
}

// The icon's background is intentional. Its drawing fits the central safe circle.
const icon = svg(
  320,
  320,
  '<path fill="#0d212b" d="M0 0h320v320H0Z"/><g transform="translate(52 60) scale(.9)">' +
    smallTower(inks.dark) +
    "</g>",
);
for (const size of [192, 512]) await render("icon-" + size + ".png", icon, size);
const favicon = svg(
  64,
  64,
  '<rect width="64" height="64" rx="13" fill="#0d212b"/><g fill="#fff"><path d="M15 44V29l10-8v21h-4V29l-2 2v12ZM27 42V15l4-7 12 9v25h-4V19l-7-5v28ZM45 20l5 4v20l-5-1Z"/><path d="M34 22l3 2v4l-3-2Zm0 7 3 2v4l-3-1Zm0 7 3 1v5h-3Z"/></g><path fill="#a0e5ff" d="M3 53Q32 34 61 53Q32 46 3 53Z"/>',
);
await save("favicon.svg", favicon);
