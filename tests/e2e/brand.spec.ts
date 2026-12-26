import { expect, test } from "@playwright/test";
import { designs, signature } from "../../lib/brand";
import { fits, getButton, settings } from "./tools";

test("logo feedback stays inside the account form during slow navigation", async ({
  page,
}, info) => {
  const { lang, m, rtl } = settings(info);
  await page.goto("/" + lang + "/auth/sign-up");
  await page.waitForLoadState("networkidle");
  const brand = page.getByRole("link", { name: m.brand.name });
  const home = "/" + lang;
  const gate = Promise.withResolvers<void>();
  await page.route(
    (url) => url.pathname === home || url.pathname === home + "/",
    async (route) => {
      await gate.promise;
      await route.continue();
    },
  );
  const leaving = brand.click({ noWaitAfter: true });
  try {
    const logo = brand.locator(".brand-emblem");
    const indicator = logo.getByRole("status");
    await expect(indicator).toBeVisible();
    await expect(page.locator(".link-pending")).toHaveCount(0);
    const frame = await logo.boundingBox();
    const mark = await indicator.boundingBox();
    if (!frame || !mark) throw new Error("Missing graphic");
    const ratio = parseFloat(signature("compact", lang, "light").markWidth) / 100;
    expect(Math.abs(mark.width - frame.width * ratio)).toBeLessThan(1);
    expect(Math.abs(mark.height - frame.height)).toBeLessThan(1);
    expect(Math.abs(mark.x - frame.x - (rtl ? frame.width - mark.width : 0))).toBeLessThan(1);
  } finally {
    gate.resolve();
    await leaving;
  }
  await expect(page).toHaveURL(new RegExp("/" + lang + "$"));
  await expect(page.locator(".brand-wait")).toHaveCount(0);
});

test("the approved tower matches the language and theme without shifting the form", async ({
  page,
}, info) => {
  const { lang, m, other } = settings(info);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/" + lang + "/brand-preview");
  const header = page.locator(".brand");
  const logo = header.locator("img:visible");
  await expect(header).toHaveAccessibleName(m.brand.name);
  await expect(logo).toHaveAttribute("src", signature("compact", lang, "dark").src);
  await fits(page);
  for (const choice of designs) {
    for (const theme of ["light", "dark"] as const) {
      const asset = signature(choice, lang, theme);
      const link = page.locator('a[download][href="' + asset.src + '"]');
      await expect(link).toBeVisible();
      await link.locator("img").evaluate((element: HTMLImageElement) => element.decode());
    }
  }
  await page.goto("/" + lang + "/auth/sign-in");
  await page.evaluate(() => document.fonts.ready);
  await expect(logo).toHaveAttribute("src", signature("compact", lang, "dark").src);
  const frame = await header.boundingBox();
  const form = await page.locator(".auth-form").boundingBox();
  await getButton(page, m.nav.lightMode).click();
  await expect(logo).toHaveAttribute("src", signature("compact", lang, "light").src);
  expect(await header.boundingBox()).toEqual(frame);
  expect(await page.locator(".auth-form").boundingBox()).toEqual(form);
  await page.locator(".language").click();
  await expect(logo).toHaveAttribute("src", signature("compact", other, "light").src);
  await fits(page);
});
