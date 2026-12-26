import { test, expect } from "@playwright/test";
import { calculate, type CalcInput } from "../../lib/calc";
import { checkTable, fill, fits, getButton, messages, radio, settings, workbook } from "./tools";

test("all trades, invalidation, locale switch, Excel and printable guard", async ({
  page,
  context,
}, info) => {
  const { m, lang, other } = settings(info);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", lang);
  await page.getByRole("link", { name: m.home.start }).click();
  await expect(page.locator("h1")).toHaveText(m.calc.title);
  const result = page.getByTestId("results");
  const check = async (input: CalcInput) => {
    await checkTable(result, calculate(input).materials, lang);
    await expect(result.locator(".input-recap:not(.work)")).toBeVisible();
    await fits(page);
  };
  await fill(page, { length: "4", width: "3", height: "0.2" });
  await check({
    module: "concrete",
    method: "dimensions",
    length: 4,
    width: 3,
    height: 0.2,
    gradeMpa: 25,
  });
  await page.locator("#estimate-height").fill("-1");
  await page.locator("#estimate-height").press("Enter");
  await expect(result.locator("table")).toHaveCount(0);
  await expect(page.locator(".field-error")).toHaveText(m.validation.positive);
  await radio(page, "volume");
  await radio(page, "custom");
  await fill(page, { volume: "٢٫٥", gradeMpa: "28" });
  await page.locator("#estimate-gradeMpa").press("Enter");
  await check({ module: "concrete", method: "volume", volume: 2.5, gradeMpa: 28 });
  await expect(page.locator(".result-holder")).toBeFocused();
  await result.locator(".assumptions summary").click();
  await expect(result.locator(".work")).toContainText(m.working.cementKgPerM3);
  await expect(result.locator(".work")).toContainText(m.working.bandMinMpa);
  await expect(result.locator(".reference-links a")).toContainText(m.references.concrete);
  await expect(result.locator(".reference-links a")).toHaveAttribute(
    "href",
    /^https:\/\/www\.fao\.org\//,
  );
  await page.locator("#estimate-gradeMpa").fill("22.5");
  await expect(result.locator(".work")).toContainText(m.working.gapMaxMpa);
  await expect(result.locator(".work")).not.toContainText(m.working.bandMinMpa);
  await checkTable(
    result,
    calculate({ module: "concrete", gradeMpa: 22.5, method: "volume", volume: 2.5 }).materials,
    lang,
  );
  await workbook(page, lang, [m.modules.concrete]);
  await radio(page, "building");
  await fill(page, { width: 5, height: 3 });
  await check({
    module: "building",
    brickType: "red",
    width: 5,
    height: 3,
    thickness: 0.5,
    mortar: "1:6",
  });
  await radio(page, "block");
  await radio(page, "block15");
  await radio(page, "1:8");
  await page.locator("#wall-thickness").selectOption("1.5");
  await check({
    module: "building",
    brickType: "block15",
    width: 5,
    height: 3,
    thickness: 1.5,
    mortar: "1:8",
  });
  await radio(page, "plastering");
  await radio(page, "area");
  await fill(page, { area: 17, thickness: 1.5 });
  await check({ module: "plastering", method: "area", area: 17, thickness: 1.5 });
  await expect(page.locator(".fixed-field")).toContainText("1:4");
  await radio(page, "painting");
  await fill(page, { height: 2, width: 3 });
  await radio(page, "3");
  await check({ module: "painting", method: "dimensions", height: 2, width: 3, coats: 3 });
  await radio(page, "tiling");
  await fill(page, { tileHeight: 30, tileWidth: 30, width: 6, height: 5, thickness: 3 });
  await check({
    module: "tiling",
    method: "dimensions",
    width: 6,
    height: 5,
    tileHeight: 30,
    tileWidth: 30,
    thickness: 3,
  });
  await radio(page, "area");
  await fill(page, { tileArea: 1200 });
  const tile: CalcInput = {
    module: "tiling",
    method: "area",
    width: 6,
    height: 5,
    tileArea: 1200,
    thickness: 3,
  };
  await check(tile);
  await getButton(page, m.nav.switch).click();
  await expect(page.locator("html")).toHaveAttribute("lang", other);
  await expect(page.locator("html")).toHaveAttribute("dir", other === "ar" ? "rtl" : "ltr");
  await expect(page.locator("#estimate-tileArea")).toHaveValue("1200");
  await checkTable(result, calculate(tile).materials, other);
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await getButton(page, messages[other].common.copy).click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain(messages[other].common.preliminary);
  await page.emulateMedia({ media: "print" });
  await expect(result.locator(".preliminary")).toBeVisible();
  await expect(page.locator(".inputs")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await getButton(page, messages[other].calc.reset).click();
  await expect(result.locator("table")).toHaveCount(0);
  await getButton(page, messages[other].common.undo).click();
  await checkTable(result, calculate(tile).materials, other);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("lang", other);
  expect(errors).toEqual([]);
});

test("keyboard navigation, preferences, and short help", async ({ page }, info) => {
  const { lang, m } = settings(info);
  await page.goto("/" + lang);
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Control+k");
  const box = page.locator("[cmdk-input]");
  await box.fill(m.modules.painting);
  await box.press("Enter");
  await expect(page.locator("form h2")).toHaveText(m.modules.painting);
  await page.keyboard.press("?");
  await expect(page.getByRole("dialog")).toContainText(m.nav.help);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.goto("/" + lang + "/settings");
  await radio(page, "dark");
  await radio(page, "arab");
  await page.goto("/" + lang + "/quick");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await radio(page, "volume");
  await fill(page, { volume: "1" });
  await expect(page.locator(".material-value").first()).toHaveText("٣٥٠");
  await fits(page);
});
