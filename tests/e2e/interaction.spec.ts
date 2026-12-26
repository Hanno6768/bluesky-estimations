import { test, expect } from "@playwright/test";
import { fits, getButton, radio, settings } from "./tools";

test("account entry keeps a visible illustration and reachable fields", async ({ page }, info) => {
  const { lang, phone, m } = settings(info);
  for (const [step, drawing] of [
    ["sign-in", "entrance"],
    ["sign-up", "riverfront"],
  ]) {
    await page.goto("/" + lang + "/auth/" + step);
    const artwork = page.locator(".auth-picture img");
    await expect(artwork).toBeVisible();
    await expect(page.locator("header, nav, .site-footer")).toHaveCount(0);
    await expect(page.locator(".auth-art")).toHaveText("");
    const brand = page.getByRole("link", { name: m.brand.name });
    await expect(brand).toBeVisible();
    await expect(brand).toHaveAttribute("href", "/" + lang);
    await expect(page.locator(".auth-preferences .language")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const logoBox = await brand.boundingBox();
    const scene = await artwork.boundingBox();
    const form = await page.locator(".auth-form").boundingBox();
    if (!logoBox || !scene || !form) throw new Error("Account layout did not render");
    expect(logoBox.y + logoBox.height).toBeLessThan(form.y);
    if (phone) expect(scene.y + scene.height).toBeLessThan(logoBox.y);
    else if (lang === "en") expect(form.x + form.width).toBeLessThan(scene.x);
    else expect(scene.x + scene.width).toBeLessThan(form.x);
    await expect
      .poll(() =>
        artwork.evaluate((img: HTMLImageElement) =>
          img.naturalWidth > 0 ? new URL(img.currentSrc).pathname : "",
        ),
      )
      .toBe("/art/" + (phone ? drawing : "courtyard") + ".svg");
    await expect(page.locator("#auth-title")).toBeInViewport();
    await expect(page.locator("#auth-email")).toBeInViewport();
    // No inactive third-party option should crowd out local entry.
    await expect(getButton(page, m.auth.google)).toHaveCount(0);
    await page.locator("#auth-password").focus();
    await expect(page.locator("#auth-password")).toBeFocused();
    await fits(page);
  }
});

test("the theme follows the device until an explicit choice, including auth and small screens", async ({
  page,
}, info) => {
  const { lang, m } = settings(info);
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/" + lang);
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "system");
  await getButton(page, m.nav.lightMode).click();
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.goto("/" + lang + "/auth/sign-in");
  await expect(html).toHaveAttribute("data-theme", "light");
  await getButton(page, m.nav.darkMode).click();
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.goto("/" + lang + "/quick");
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.locator("#estimate-length").fill("4.2");
  await getButton(page, m.nav.lightMode).click();
  await expect(page.locator("#estimate-length")).toHaveValue("4.2");
  await fits(page);
});

test("the Nile scene responds to a pointer or touch and honors reduced motion", async ({
  page,
}, info) => {
  const { lang, phone, m } = settings(info);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/" + lang);
  await page.waitForLoadState("networkidle");
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  const sun = page.locator(".setting-sun");
  const bird = page.locator(".river-bird").nth(6);
  await expect(sun).toBeInViewport();
  const normal = await sun.boundingBox();
  if (!normal) throw Error("Missing sun");
  const x = normal.x + normal.width * 0.5;
  const y = normal.y + normal.height * 0.28;
  const motion = () =>
    sun.evaluate((el) => {
      const matrix = new DOMMatrix(getComputedStyle(el).transform);
      return Math.hypot(matrix.m41, matrix.m42);
    });
  if (phone) await page.touchscreen.tap(x, y);
  else await page.mouse.move(x, y);
  await expect.poll(motion).toBeGreaterThan(2);
  const initial = await bird.locator("path").getAttribute("d");
  await expect.poll(() => bird.locator("path").getAttribute("d")).not.toBe(initial);
  if (!phone) {
    const pos = await bird.boundingBox();
    if (!pos) throw Error("Missing bird");
    await page.mouse.move(pos.x + pos.width / 2, pos.y + pos.height / 2);
    await expect.poll(async () => pos.y - (await bird.boundingBox())!.y).toBeGreaterThan(10);
  }
  await getButton(page, m.home.pauseScene).click();
  const resume = getButton(page, m.home.resumeScene);
  await expect(resume).toBeVisible();
  const frozen = await bird.locator("path").getAttribute("d");
  await page.mouse.move(x, y, { steps: 5 });
  await expect(bird.locator("path")).toHaveAttribute("d", frozen!);
  await resume.press("Enter");
  await expect.poll(() => bird.locator("path").getAttribute("d")).not.toBe(frozen);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator(".scene-control")).toBeHidden();
  await expect.poll(() => sun.evaluate((el) => el.style.transform)).toBe("");
  await expect.poll(() => bird.evaluate((el) => el.style.transform)).toBe("");
  const stopped = await bird.locator("path").getAttribute("d");
  await page.mouse.move(x, y, { steps: 5 });
  await expect(bird.locator("path")).toHaveAttribute("d", stopped!);
});

test("diagram labels select active measurements for each method", async ({ page }, info) => {
  const { lang } = settings(info);
  await page.goto("/" + lang + "/quick");
  async function labels(names: string[]) {
    const guide = page.locator(".measure-guide");
    await expect(guide.getByRole("button")).toHaveCount(names.length);
    for (const name of names) {
      const target = guide.locator('button[data-for="' + name + '"]');
      await target.click();
      await expect(page.locator("#estimate-" + name)).toBeFocused();
    }
  }
  await labels(["length", "width", "height"]);
  await radio(page, "volume");
  await labels(["volume"]);
  await radio(page, "building");
  await labels(["height", "width"]);
  await radio(page, "plastering");
  await labels(["height", "width", "thickness"]);
  await radio(page, "area");
  await labels(["area", "thickness"]);
  await radio(page, "painting");
  await labels(["height", "width"]);
  await radio(page, "area");
  await labels(["area"]);
  await radio(page, "tiling");
  await labels(["tileHeight", "tileWidth", "height", "width", "thickness"]);
  await radio(page, "area");
  await labels(["tileArea", "height", "width", "thickness"]);
});
