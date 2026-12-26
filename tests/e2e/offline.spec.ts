import { test, expect } from "@playwright/test";
import { fill, radio, settings, messages } from "./tools";

test("fresh offline navigation retains a calculator, never personal routes, writes or exports", async ({
  page,
  context,
}, info) => {
  const { lang, m, other } = settings(info);
  await page.goto("/" + lang + "/settings");
  await radio(page, "dark");
  await radio(page, "arab");
  const sw = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    const keys = await caches.keys();
    const requests = await Promise.all(
      keys.map(async (key) =>
        (await (await caches.open(key)).keys()).map((r) => new URL(r.url).pathname),
      ),
    );
    return { ready: registration.active?.state, paths: requests.flat() };
  });
  expect(sw.ready).toBe("activated");
  expect(sw.paths).toEqual(
    expect.arrayContaining([
      "/en/quick",
      "/ar/quick",
      "/brand/compact-en-dark.svg",
      "/brand/compact-en-light.svg",
      "/brand/compact-ar-dark.svg",
      "/brand/compact-ar-light.svg",
    ]),
  );
  expect(
    sw.paths.every((path) => /^\/(?:_next\/static\/|art\/|brand\/|(?:en|ar)\/quick$)/.test(path)),
  ).toBeTruthy();
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.method() !== "GET") writes.push(r.method());
  });
  await context.setOffline(true);
  try {
    await page.goto("/" + lang + "/quick?module=painting");
    await expect(page.locator(".offline-banner")).toHaveText(m.common.offline);
    await expect(page.locator("form h2")).toHaveText(m.modules.painting);
    await radio(page, "area");
    await fill(page, { area: "35" });
    await expect(page.locator(".material-value").last()).toHaveText("١");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.getByTestId("export")).toBeDisabled();
    await page.locator("header .language").click();
    await expect(page.locator("html")).toHaveAttribute("lang", other);
    await expect(page.locator(".offline-banner")).toHaveText(messages[other].common.offline);
    await expect(page.locator("#estimate-area")).toHaveValue("35");
    await page.locator(".brand img:visible").evaluate((img: HTMLImageElement) => img.decode());
    await radio(page, "concrete");
    await fill(page, { length: "2", width: "2", height: "1" });
    await expect(page.locator(".preliminary")).toContainText(messages[other].common.preliminary);
    expect(writes).toEqual([]);
  } finally {
    await context.setOffline(false);
  }
  await expect(page.locator(".offline-banner")).toHaveCount(0);
  await expect(page.getByTestId("export")).toBeEnabled();
});
