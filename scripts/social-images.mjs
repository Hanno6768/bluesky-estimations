import { chromium } from "@playwright/test";
import { readFile } from "node:fs/promises";

const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
async function source(file, mime) {
  return "data:" + mime + ";base64," + (await readFile(file)).toString("base64");
}
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

  const drawing = await source("public/art/site-1440.webp", "image/webp");
  const latin = await source(
    "node_modules/@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2",
    "font/woff2",
  );
  const arabic = await source(
    "node_modules/@fontsource-variable/noto-sans-arabic/files/noto-sans-arabic-arabic-wght-normal.woff2",
    "font/woff2",
  );
  for (const locale of ["en", "ar"]) {
    const messages = JSON.parse(await readFile("messages/" + locale + ".json", "utf8"));
    const rtl = locale === "ar";
    const logo = await source("public/brand/full-" + locale + "-light.svg", "image/svg+xml");
    await page.setContent(`<!doctype html><html dir="${rtl ? "rtl" : "ltr"}" lang="${locale}"><style>
  @font-face{font-family:Manrope;src:url(${latin})} @font-face{font-family:Arabic;src:url(${arabic})}
  body{display:flex;margin:0;height:630px;color:#102c3d;background:#faf9f4;align-items:center;justify-content:space-between;padding-inline:70px 48px;box-sizing:border-box;border-top:8px solid #096889}
  div img{display:block;max-height:84px;width:auto}div{max-width:445px}h1{font:800 ${rtl ? "73px/1.55 Arabic" : "78px/1.09 Manrope"};letter-spacing:${rtl ? "normal" : "-.065em"};margin:34px 0 0}
  strong{color:#096889;display:block}section img{width:628px;transform:scaleX(${rtl ? -1 : 1})}
  </style><div><img height="84" src="${logo}"/><h1>${messages.home.title}<strong>${messages.home.accent}</strong></h1></div><section><img src="${drawing}"/></section></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "public/brand/social-" + locale + ".png" });
  }
} finally {
  await browser.close();
}
