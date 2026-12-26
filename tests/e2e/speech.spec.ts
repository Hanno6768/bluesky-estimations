import { createRequire } from "node:module";
import { join } from "node:path";
import { test, expect } from "@playwright/test";
import { settings, fill, getButton } from "./tools";

const modulePath = "/__qa__/screen-reader.mjs";
const reader = createRequire(join(process.cwd(), "package.json")).resolve(
  "@guidepup/virtual-screen-reader/browser.js",
);

test("virtual screen reader follows labels, errors, preliminary notice and material schedule", async ({
  page,
}, info) => {
  const { m, lang } = settings(info);
  // The local browser bundle is a Playwright fixture. No reader code or
  // test endpoint is shipped to visitors or loaded from an external CDN.
  await page.route("**" + modulePath, (route) =>
    route.fulfill({ path: reader, contentType: "text/javascript" }),
  );
  await page.goto("/" + lang + "/quick");
  await getButton(page, m.calc.calculate).click();
  await expect(page.locator("#estimate-length")).toBeFocused();

  async function read(selector: string) {
    return page.evaluate(
      async ({ modulePath, selector }) => {
        const { virtual }: typeof import("@guidepup/virtual-screen-reader") = await import(
          modulePath
        );
        const container = document.querySelector<HTMLElement>(selector);
        if (!container) throw new Error("Missing reading area");
        await virtual.start({ container });
        try {
          for (let i = 0; i < 220 && (await virtual.lastSpokenPhrase()) !== "end of document"; i++)
            await virtual.next();
          return (await virtual.spokenPhraseLog()).join(" ").replace(/\s+/gu, " ");
        } finally {
          await virtual.stop();
        }
      },
      { modulePath, selector },
    );
  }
  const errors = await read("form.inputs");
  expect(errors).toContain(m.fields.length);
  expect(errors).toContain(m.validation.required);

  await fill(page, { length: "4", width: "3", height: "0.2" });
  await page.locator("#estimate-height").press("Enter");
  await expect(page.locator(".result-holder [role=status]")).toContainText(m.common.preliminary);
  const results = await read("section.results");
  expect(results).toContain(m.calc.results);
  expect(results).toContain(m.common.preliminary);
  expect(results).toContain(m.materials.cement);
  expect(results).toContain("840");
  expect(results).toContain(m.units.kg);
  expect(results).toContain(m.materials.gravel);
  expect(results).toContain(m.units.m3);
  expect(results).toContain(m.fields.depth);
  expect(results.indexOf(m.common.preliminary)).toBeLessThan(results.indexOf(m.materials.cement));
});
