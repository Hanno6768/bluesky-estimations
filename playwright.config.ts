import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

const port = Number(process.env.PLAYWRIGHT_PORT || 3155);
const baseURL = "http://127.0.0.1:" + port;
const hasChrome =
  process.platform === "win32" &&
  existsSync("C:/Program Files/Google/Chrome/Application/chrome.exe");
const channel = process.env.PLAYWRIGHT_CHANNEL || (hasChrome ? "chrome" : undefined);
const data = process.env.PLAYWRIGHT_DATA_DIR || ".local/e2e-" + Date.now();
process.env.PLAYWRIGHT_DATA_DIR = data;
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: true,
  timeout: 210000,
  expect: { timeout: 20000 },
  use: {
    baseURL,
    channel,
    headless: true,
    acceptDownloads: true,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    reducedMotion: "reduce",
  },
  projects: (["en", "ar"] as const).flatMap((language) =>
    [false, true].map((mobile) => ({
      name: language + "-" + (mobile ? "phone" : "desktop"),
      use: {
        locale: language === "ar" ? "ar-SD" : "en-GB",
        viewport: mobile ? { width: 375, height: 812 } : { width: 1440, height: 940 },
        isMobile: mobile,
        hasTouch: mobile,
        deviceScaleFactor: 1,
      },
    })),
  ),
  webServer: {
    command: `pnpm start --hostname 127.0.0.1 --port ${port}`,
    url: baseURL + "/en",
    reuseExistingServer: false,
    timeout: 180000,
    env: {
      LOCAL_DEVELOPMENT: "1",
      LOCAL_DATA_DIR: data,
      DATABASE_URL: "",
      DATABASE_URL_UNPOOLED: "",
      BETTER_AUTH_SECRET: "",
      BETTER_AUTH_URL: baseURL,
      RESEND_API_KEY: "",
      GOOGLE_CLIENT_ID: "",
      GOOGLE_CLIENT_SECRET: "",
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
