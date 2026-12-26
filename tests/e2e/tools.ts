import { expect, type Locator, type Page, type TestInfo } from "@playwright/test";
import ExcelJS from "exceljs";
import { randomUUID } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import ar from "../../messages/ar.json";
import en from "../../messages/en.json";
import { formatNumber, scaleMaterial, type MaterialLine } from "../../lib/calc";
import { materialName } from "../../lib/presentation";
export type Language = "en" | "ar";
export const messages = { ar, en };
export function settings(test: TestInfo) {
  const lang: Language = test.project.name.startsWith("ar") ? "ar" : "en";
  return {
    lang,
    m: messages[lang],
    rtl: lang === "ar",
    phone: test.project.name.endsWith("phone"),
    other: lang === "ar" ? ("en" as const) : ("ar" as const),
  };
}
export function getButton(page: Page | Locator, name: string) {
  return page.getByRole("button", { name, exact: true });
}
export async function fits(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBeLessThanOrEqual(1);
}
export async function fill(page: Page, fields: Record<string, string | number>) {
  for (const [field, value] of Object.entries(fields)) {
    await page.locator("#estimate-" + field).fill(String(value));
  }
}
export async function radio(page: Page, value: string) {
  // A suspended route can retain an invisible previous form during a locale switch.
  const input = page.getByRole("radio").and(page.locator('input[value="' + value + '"]'));
  await input.click();
  await expect(input).toBeChecked();
}
export async function checkTable(scope: Locator, lines: MaterialLine[], lang: Language) {
  const rows = scope.locator(".material-table tbody tr");
  await expect(rows).toHaveCount(lines.length);
  for (const [i, raw] of lines.entries()) {
    const line = scaleMaterial(raw);
    await expect(rows.nth(i).locator("th")).toHaveText(
      materialName(line, { copy: messages[lang], locale: lang }),
    );
    await expect(rows.nth(i).locator(".material-value")).toHaveText(
      formatNumber(line.quantity, lang),
    );
  }
  await expect(scope.locator(".preliminary")).toContainText(messages[lang].common.preliminary);
}
export async function workbook(page: Page, lang: Language, titles: string[]) {
  const [download] = await Promise.all([
    page.waitForEvent("download", { timeout: 95000 }),
    page.getByTestId("export").click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/_\d{4}-\d{2}-\d{2}\.xlsx$/u);
  const book = new ExcelJS.Workbook();
  await book.xlsx.readFile(await download.path());
  expect(book.worksheets.map((sheet) => sheet.name)).toEqual(titles);
  const m = messages[lang];
  for (const sheet of book.worksheets) {
    const values: string[] = [];
    const formulas: string[] = [];
    sheet.eachRow((row) =>
      row.eachCell((cell) => {
        values.push(cell.text);
        if (cell.formula) formulas.push(cell.formula);
      }),
    );
    expect(sheet.views[0]?.state).toBe("frozen");
    expect(Boolean(sheet.views[0]?.rightToLeft)).toBe(lang === "ar");
    expect(values.join(" ")).toContain(m.common.preliminary);
    expect(values).toContain(m.excel.unitPrice);
    expect(values).toContain(m.excel.totalCost);
    if (sheet.name !== m.excel.summary) expect(values).toContain(m.working.title);
    expect(formulas.some((f) => f.includes("*"))).toBeTruthy();
    expect(formulas.some((f) => f.includes("SUM("))).toBeTruthy();
  }
  return book;
}
export const account = () => ({
  email: "e2e-" + randomUUID() + "@example.test",
  password: randomUUID() + "!",
});
type Mail = {
  to: string;
  type: "verify" | "delete" | "reset";
  url: string;
  locale: Language;
  html: string;
};
export async function openMail(page: Page, email: string, type: Mail["type"], lang: Language) {
  const dir = join(process.env.PLAYWRIGHT_DATA_DIR!, "mail");
  let found: Mail | undefined;
  await expect
    .poll(
      async () => {
        const files = await readdir(dir).catch(() => [] as string[]);
        for (const file of files.sort().reverse()) {
          if (!file.endsWith(".json")) continue;
          const mail: Mail = JSON.parse(await readFile(join(dir, file), "utf8"));
          if (mail.to === email && mail.type === type) {
            found = mail;
            return true;
          }
        }
        return false;
      },
      { message: "A local development email should arrive", timeout: 35000 },
    )
    .toBe(true);
  expect(found?.locale).toBe(lang);
  expect(found?.html).toContain('dir="' + (lang === "ar" ? "rtl" : "ltr") + '"');
  const target = new URL(found!.url);
  expect(target.origin).toBe(new URL(page.url()).origin);
  await page.goto(target.href);
}
// The four browser projects share a real, rate-limited loopback mail sender.
// Only re-submit a rejected request, once, after the server's stated window.
export async function sendAuthMail(page: Page, lang: Language, endpoint: string, submit: Locator) {
  async function send() {
    const [response] = await Promise.all([
      page.waitForResponse(
        (r) =>
          new URL(r.url()).pathname === "/api/auth/" + endpoint && r.request().method() === "POST",
        { timeout: 95000 },
      ),
      submit.click(),
    ]);
    return response;
  }
  let response = await send();
  if (response.status() === 429) {
    const seconds = Number(await response.headerValue("retry-after"));
    expect(seconds).toBeGreaterThan(0);
    expect(seconds).toBeLessThanOrEqual(60);
    await expect(
      page.getByRole("alert").filter({ hasText: messages[lang].common.rate }),
    ).toBeVisible();
    await delay(seconds * 1000);
    response = await send();
  }
  expect(response.ok(), endpoint + " returned HTTP " + response.status()).toBe(true);
}
export async function register(page: Page, lang: Language, user: ReturnType<typeof account>) {
  await page.locator("#auth-name").fill(lang === "ar" ? "مهندس اختبار" : "Test engineer");
  await page.locator("#auth-email").fill(user.email);
  await page.locator("#auth-password").fill(user.password);
  await page.locator("#auth-confirm").fill(user.password);
  await sendAuthMail(page, lang, "sign-up/email", page.locator("form button[type=submit]"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    messages[lang].auth.verifyEmail,
    { timeout: 95000 },
  );
  await openMail(page, user.email, "verify", lang);
  await expect(page.locator(".project-list")).toBeVisible({ timeout: 45000 });
}
export async function signOut(page: Page, lang: Language) {
  const m = messages[lang];
  const avatar = page.locator("header .avatar");
  if (await avatar.isVisible()) {
    await avatar.click();
    await page.getByRole("menuitem", { name: m.nav.signOut, exact: true }).click();
  } else {
    await getButton(page, m.nav.menu).click();
    await getButton(page, m.nav.signOut).click();
  }
  await expect(page).toHaveURL(new RegExp("/" + lang + "/?$"));
  await expect(page.locator("header .avatar")).toHaveCount(0);
}
export async function signIn(page: Page, lang: Language, user: ReturnType<typeof account>) {
  await page.goto("/" + lang + "/auth/sign-in");
  await page.locator("#auth-email").fill(user.email);
  await page.locator("#auth-password").fill(user.password);
  await page.locator("form button[type=submit]").click();
  await expect(page.locator(".project-list")).toBeVisible({ timeout: 45000 });
}
