import { test, expect, type Page } from "@playwright/test";
import { AxeBuilder } from "@axe-core/playwright";
import { settings, fill, fits, radio, getButton } from "./tools";

async function scan(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const failures = results.violations.map((issue) => ({
    id: issue.id,
    description: issue.help,
    selectors: issue.nodes.map((n) => [n.target.join(" "), n.failureSummary]).slice(0, 4),
  }));
  expect.soft(failures, page.url()).toEqual([]);
}

test("public surfaces, keyboard focus, names and announcements", async ({ page }, info) => {
  const { lang, rtl, m } = settings(info);
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      document.documentElement.setAttribute("data-csp-violation", event.violatedDirective);
    });
  });
  for (const path of ["", "/quick", "/auth/sign-in", "/settings", "/projects"]) {
    const response = await page.goto("/" + lang + path);
    expect(response?.status()).toBe(200);
    expect(response?.headers()["content-security-policy"]).toMatch(
      /script-src 'self' 'nonce-[\w+=/]+?' 'strict-dynamic'/,
    );
    expect(response?.headers()["content-security-policy"]).not.toContain("unsafe-eval");
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response?.headers()["strict-transport-security"]).toContain("max-age=");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("html")).toHaveAttribute("dir", rtl ? "rtl" : "ltr");
    await expect(page.locator('link[hreflang="ar"]')).toHaveCount(1);
    await expect(page.locator('link[hreflang="en"]')).toHaveCount(1);
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveCount(1);
    await fits(page);
    if (!path) {
      await page.keyboard.press("Tab");
      await expect(page.locator(".skip")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(page.locator("#main")).toBeFocused();
    }
    if (path === "/quick") {
      const grades = page.locator(".strength");
      const current = grades.locator('input[value="25"]');
      await current.focus();
      await page.keyboard.press(rtl ? "ArrowLeft" : "ArrowRight");
      await expect(grades.locator('input[value="30"]')).toBeChecked();
      await page.keyboard.press(rtl ? "ArrowRight" : "ArrowLeft");
      await expect(current).toBeChecked();
      await getButton(page, m.calc.calculate).click();
      await expect(page.locator("#estimate-length")).toBeFocused();
      await expect(page.locator("#estimate-length")).toHaveAccessibleDescription(
        new RegExp(m.units.m + ".+" + m.validation.required),
      );
      await fill(page, { length: 2, width: 2, height: 1 });
      await expect(page.locator(".result-holder [role=status]")).toContainText(
        m.common.preliminary,
      );
      const tree = await page.getByTestId("results").ariaSnapshot();
      expect(tree).toContain(m.materials.cement);
      expect(tree).toContain(m.fields.depth);
      expect(tree).toContain(m.common.preliminary);
    }
    await scan(page);
    await expect(page.locator("html")).not.toHaveAttribute("data-csp-violation", /.+/);
  }
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/" + lang + "/quick");
  await radio(page, "building");
  await fill(page, { height: 3, width: 2 });
  await expect(page.getByTestId("results").locator("table")).toBeVisible();
  await scan(page);
});

test("the full layout fits small phones, tablets and wide screens", async ({ page }, info) => {
  const { phone, lang } = settings(info);
  const sizes = phone
    ? [320, 360, 390, 430, 576, 720, 768]
    : [816, 864, 900, 1024, 1200, 1366, 1920, 2560];
  for (const path of ["", "/quick", "/projects", "/auth/sign-up", "/settings"]) {
    await page.goto("/" + lang + path);
    await page.evaluate(() => document.fonts.ready);
    if (path === "/quick") {
      await radio(page, "tiling");
      await fill(page, {
        tileWidth: 1.123456,
        tileHeight: 1.234567,
        thickness: 20,
        width: 1000,
        height: 1000,
      });
      await expect(page.getByTestId("results").locator("table")).toBeVisible();
    }
    for (const width of sizes) {
      await page.setViewportSize({ width, height: 800 });
      const bad = await page.evaluate(async () => {
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const vw = document.documentElement.clientWidth;
        const worst = Array.from(
          document.querySelectorAll(
            "button,a,h1,h2,h3,.control,.material-value,.material-table,.panel,.site-footer",
          ),
        ).flatMap((element) => {
          const rect = element.getBoundingClientRect();
          if (!rect.width || element.classList.contains("skip")) return [];
          if (element.classList.contains("material-value")) {
            const value = document.createRange();
            value.selectNodeContents(element);
            if (value.getClientRects().length > 1 || element.scrollWidth > element.clientWidth + 1)
              return ["split quantity"];
          }
          return rect.x < -1 || rect.right > vw + 1
            ? [element.tagName + "." + element.className]
            : [];
        });
        if (document.documentElement.scrollWidth > vw + 1) worst.push("document");
        return worst;
      });
      expect.soft(bad, path + " at " + width + "px").toEqual([]);
    }
  }
});
