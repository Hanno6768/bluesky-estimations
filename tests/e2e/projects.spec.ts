import { test, expect, type Page } from "@playwright/test";
import { calculate, summarize, type CalcInput } from "../../lib/calc";
import {
  account,
  checkTable,
  fill,
  fits,
  getButton,
  messages,
  radio,
  register,
  signIn,
  signOut,
  settings,
  workbook,
  type Language,
} from "./tools";
import type { Project } from "../../lib/contracts/projects";

async function saved(page: Page) {
  await expect(page.locator(".save-status")).toHaveAttribute("data-state", "saved");
}
async function itemMenu(page: Page, index: number, action: string) {
  await page.locator(".item-summary").nth(index).locator("button[aria-haspopup=menu]").click();
  await page.getByRole("menuitem", { name: action, exact: true }).click();
}
async function add(
  page: Page,
  lang: Language,
  label: string,
  trade: CalcInput["module"],
  fields: Record<string, number>,
) {
  const m = messages[lang];
  await getButton(page, m.projects.add).click();
  await page.locator("#item-name").fill(label);
  if (trade !== "concrete") await radio(page, trade);
  await fill(page, fields);
  await fits(page);
  await getButton(page, m.projects.saveItem).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await saved(page);
}

test("verified guest handoff, project editing, totals, ownership, sign out and sign in", async ({
  page,
  browser,
  baseURL,
}, info) => {
  const { lang, m } = settings(info);
  const owner = account();
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const title = lang === "ar" ? "طابق الاختبار" : "Test floor";
  const blockLabel = lang === "ar" ? "الحائط الغربي" : "West wall";
  const slab: CalcInput = { module: "concrete", method: "volume", volume: 2.2, gradeMpa: 25 };
  const wall: CalcInput = {
    module: "building",
    width: 3,
    height: 2.8,
    thickness: 0.5,
    mortar: "1:6",
    brickType: "red",
  };
  const finish: CalcInput = {
    module: "plastering",
    method: "dimensions",
    width: 3,
    height: 2.8,
    thickness: 1.5,
  };
  const paint: CalcInput = {
    module: "painting",
    method: "dimensions",
    height: 2.8,
    width: 3,
    coats: 1,
  };
  const floor: CalcInput = {
    module: "tiling",
    method: "dimensions",
    tileWidth: 30,
    tileHeight: 30,
    width: 3,
    height: 4,
    thickness: 2,
  };
  await page.goto("/" + lang + "/quick");
  await radio(page, "volume");
  await fill(page, { volume: slab.volume });
  await page.getByRole("link", { name: m.calc.save }).click();
  await page.getByRole("link", { name: m.nav.signUp }).click();
  await register(page, lang, owner);
  await expect(page.locator(".offer")).toContainText(m.modules.concrete);
  await getButton(page, m.calc.save).click();
  await page.locator("#save-name").fill(title);
  await page.locator("#save-label").fill("A-01");
  await page.getByRole("dialog").locator("button[type=submit]").click();
  await expect(page.locator(".workspace h1")).toHaveText(title);
  await checkTable(page.getByTestId("summary"), calculate(slab).materials, lang);
  await getButton(page, m.projects.edit).click();
  await page.locator("#project-client").fill("A");
  await page.locator("#project-location").fill("Khartoum");
  await page.locator("#project-date").fill("2026-05-08");
  await page.locator("#project-notes").fill("QA");
  await page.getByRole("dialog").locator("button[type=submit]").click();
  await saved(page);
  await add(page, lang, blockLabel, "building", { width: 3, height: 2.8 });
  await add(page, lang, "P-01", "plastering", { height: 2.8, width: 3, thickness: 1.5 });
  await itemMenu(page, 1, m.projects.duplicate);
  await expect(page.locator(".item-row")).toHaveCount(4);
  await saved(page);
  await itemMenu(page, 2, m.projects.rename);
  await page.locator("#rename").fill("W-02");
  await page.locator("#rename").press("Enter");
  await saved(page);
  await itemMenu(page, 2, m.projects.moveUp);
  await saved(page);
  await expect(page.locator(".item-name").nth(1)).toHaveText("W-02");
  await itemMenu(page, 1, m.projects.deleteItem);
  await expect(page.locator(".item-row")).toHaveCount(3);
  await getButton(page, m.common.undo).last().click();
  await expect(page.locator(".item-row")).toHaveCount(4);
  await saved(page);
  await page.reload();
  await expect(page.locator(".item-name")).toHaveText(["A-01", "W-02", blockLabel, "P-01"]);
  await page.locator(".toggle-item").first().click();
  await expect(page.locator(".item-row").first().locator(".input-recap")).toContainText(
    m.fields.volume,
  );
  await expect(page.locator(".item-row").first().locator(".item-audit")).toContainText(
    calculate(slab).formulaVersion,
  );
  await add(page, lang, "D-01", "painting", { height: 2.8, width: 3 });
  await add(page, lang, "T-01", "tiling", {
    tileWidth: 30,
    tileHeight: 30,
    width: 3,
    height: 4,
    thickness: 2,
  });
  const totals = summarize([slab, wall, wall, finish, paint, floor].map(calculate));
  await checkTable(page.getByTestId("summary"), totals, lang);
  await fits(page);
  const book = await workbook(page, lang, [
    m.excel.summary,
    m.modules.concrete,
    m.modules.building,
    m.modules.plastering,
    m.modules.painting,
    m.modules.tiling,
  ]);
  expect(book.title).toBe(title);
  const projectUrl = new URL(page.url());
  const id = projectUrl.pathname.split("/").pop()!;
  const path = "/api/projects/" + id;
  const read = await page.request.get(path);
  expect(read.status()).toBe(200);
  const { project }: { project: Project } = await read.json();
  expect(project.items.map((i) => i.label)).toEqual([
    "A-01",
    "W-02",
    blockLabel,
    "P-01",
    "D-01",
    "T-01",
  ]);
  expect(
    project.items.every((i) => i.result.isPlaceholder && i.createdAt && i.updatedAt),
  ).toBeTruthy();
  expect(project.date).toBe("2026-05-08");
  const headers = { Origin: baseURL! };
  const data = { version: project.version, name: "B", items: [] };
  expect(
    (
      await page.request.put(path, { headers: { Origin: "https://example.invalid" }, data })
    ).status(),
  ).toBe(403);
  expect(
    (
      await page.request.put(path, { headers, data: { ...data, version: project.version - 1 } })
    ).status(),
  ).toBe(409);
  const stranger = await browser.newContext({
    baseURL,
    viewport: page.viewportSize(),
    locale: lang,
  });
  try {
    const second = await stranger.newPage();
    await second.goto("/" + lang + "/auth/sign-up");
    await register(second, lang, account());
    await second.goto(projectUrl.href);
    await expect(second.locator("h1")).toHaveText(m.projects.missing);
    const requests = second.request;
    expect((await requests.get(path)).status()).toBe(404);
    expect((await requests.put(path, { headers, data })).status()).toBe(404);
    expect(
      (await requests.delete(path + "?version=" + project.version, { headers })).status(),
    ).toBe(404);
    expect(
      (
        await requests.post("/api/export", { headers, data: { projectId: id, locale: lang } })
      ).status(),
    ).toBe(404);
    expect((await requests.get("/api/admin")).status()).toBe(403);
    expect((await requests.get("/api/projects")).ok()).toBe(true);
  } finally {
    await stranger.close();
  }
  await signOut(page, lang);
  expect((await page.request.get(path)).status()).toBe(401);
  await signIn(page, lang, owner);
  await page.locator(".list-toolbar input").fill("zzzzzzz");
  await expect(page.locator(".project-row")).toHaveCount(0);
  await page.locator(".list-toolbar input").fill("Khar");
  await page.locator("#list-sort").selectOption("alphabetical");
  await expect(page.locator(".project-row")).toHaveCount(1);
  await page.locator(".project-row").click();
  await checkTable(page.getByTestId("summary"), totals, lang);
  await page.context().setOffline(true);
  try {
    await expect(page.locator(".offline-banner")).toContainText(m.common.offline);
    await expect(page.getByTestId("export")).toBeDisabled();
    await expect(getButton(page, m.projects.edit)).toBeDisabled();
    await expect(page.locator(".item-summary button[aria-haspopup=menu]").first()).toBeDisabled();
  } finally {
    await page.context().setOffline(false);
  }

  // Another session changes the same project while this page is open.
  const concurrent = await page.request.put(path, {
    headers,
    data: {
      name: title,
      client: "Other session",
      location: project.location,
      date: project.date,
      notes: project.notes,
      version: project.version,
      items: project.items.map(({ id, label, input }) => ({ id, label, input })),
    },
  });
  expect(concurrent.status()).toBe(200);
  await getButton(page, m.projects.edit).click();
  await page.locator("#project-client").fill("Current session");
  await page.getByRole("dialog").locator("button[type=submit]").click();
  await expect(page.locator(".save-status")).toHaveAttribute("data-state", "conflict");
  await expect(page.getByTestId("export")).toBeDisabled();
  await getButton(page, m.projects.reload).click();
  await expect(page.locator(".project-byline")).toContainText("Other session");
  await saved(page);
  await checkTable(page.getByTestId("summary"), totals, lang);
  await page.locator(".project-trail a").click();
  await page.locator(".project-rows button[aria-haspopup=menu]").first().click();
  await page.getByRole("menuitem", { name: m.projects.remove, exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: m.projects.remove, exact: true })
    .click();
  await expect(page.locator(".project-row")).toHaveCount(0);
  await getButton(page, m.common.undo).click();
  await expect(page.locator(".project-row")).toHaveCount(1);
  expect((await page.request.get(path)).status()).toBe(200);
  expect(errors).toEqual([]);
});
