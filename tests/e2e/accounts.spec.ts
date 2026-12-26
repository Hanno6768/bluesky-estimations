import { test, expect } from "@playwright/test";
import {
  account,
  fits,
  getButton,
  openMail,
  register,
  sendAuthMail,
  settings,
  signIn,
  signOut,
} from "./tools";

test("a throttled request shows its local retry time and retains the email", async ({
  page,
}, info) => {
  const { lang, m } = settings(info);
  const email = account().email;
  const now = await page.evaluate(() => new Date(2026, 0, 1, 9, 58, 55).getTime());
  await page.clock.setFixedTime(now);
  let submitted = 0;
  await page.route("**/api/auth/request-password-reset", async (route) => {
    submitted++;
    await route.fulfill({
      status: 429,
      headers: { "Retry-After": "35" },
      json: { code: "RATE_LIMITED" },
    });
  });
  await page.goto("/" + lang + "/auth/forgot-password");
  await page.locator("#auth-email").fill(email);
  await page.locator(".auth-form button[type=submit]").click();
  const notice = page.getByRole("alert").filter({ hasText: m.common.rate });
  await expect(notice).toContainText(m.common.retryAt.replace("{time}", "09:59:30"));
  await expect(page.locator("#auth-email")).toHaveValue(email);
  expect(submitted).toBe(1);
  await fits(page);
});

test("profile, password change and reset, project removal and verified account deletion", async ({
  page,
}, info) => {
  const { lang, m } = settings(info);
  const user = account();
  await page.goto("/" + lang + "/auth/sign-up");
  await register(page, lang, user);
  await getButton(page, m.projects.new).click();
  await page.locator("#project-name").fill("Building 4");
  await page.locator("#project-date").fill("2026-12-12");
  await getButton(page, m.projects.create).click();
  await expect(page.locator(".workspace h1")).toHaveText("Building 4");
  const projectId = new URL(page.url()).pathname.split("/").pop();
  await page.getByRole("link", { name: m.projects.back }).click();
  await page.locator(".project-rows button[aria-haspopup=menu]").click();
  await page.getByRole("menuitem", { name: m.projects.remove }).click();
  await getButton(page, m.projects.remove).click();
  await expect(page.locator(".project-row")).toHaveCount(0);
  await getButton(page, m.common.undo).click();
  await expect(page.locator(".project-row")).toHaveCount(1);
  await page.goto("/" + lang + "/settings");
  const name = lang === "ar" ? "مراجعة الحساب" : "Account check";
  await expect(page.locator("#profile-name")).toHaveValue(
    lang === "ar" ? "مهندس اختبار" : "Test engineer",
  );
  await page.locator("#profile-name").fill(name);
  await getButton(page, m.settings.saveProfile).click();
  await expect(page.getByText(m.settings.saved, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator("#profile-name")).toHaveValue(name);
  await fits(page);
  await page.locator("#current-password").fill(user.password);
  user.password = account().password;
  await page.locator("#new-password").fill(user.password);
  await page.locator("#confirm-password").fill(user.password);
  await getButton(page, m.settings.change).click();
  await expect(page.getByText(m.settings.passwordChanged, { exact: true })).toBeVisible();
  await signOut(page, lang);
  await signIn(page, lang, user);
  await signOut(page, lang);
  await page.goto("/" + lang + "/auth/forgot-password");
  await page.locator("#auth-email").fill(user.email);
  await sendAuthMail(page, lang, "request-password-reset", getButton(page, m.auth.sendReset));
  await expect(page.getByRole("status").filter({ hasText: m.auth.sent })).toBeVisible();
  await openMail(page, user.email, "reset", lang);
  user.password = account().password;
  await page.locator("#auth-password").fill(user.password);
  await page.locator("#auth-confirm").fill(user.password);
  await getButton(page, m.auth.reset).click();
  await expect(page.locator(".auth-form .note")).toHaveText(m.auth.changed);
  await signIn(page, lang, user);
  await page.goto("/" + lang + "/settings");
  await getButton(page, m.settings.delete).click();
  await sendAuthMail(page, lang, "delete-user", getButton(page, m.settings.deleteConfirm));
  await expect(page.locator(".security .note")).toContainText(m.settings.deleteSent);
  await openMail(page, user.email, "delete", lang);
  await expect(page).toHaveURL(new RegExp("/" + lang + "/?$"));
  expect((await page.request.get("/api/projects/" + projectId)).status()).toBe(401);
  await page.goto("/" + lang + "/auth/sign-in");
  await page.locator("#auth-email").fill(user.email);
  await page.locator("#auth-password").fill(user.password);
  await page.locator(".auth-form form button[type=submit]").click();
  await expect(page.locator(".auth-form").getByRole("alert")).toContainText(m.auth.invalid);
});
