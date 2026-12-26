import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { newItemId } from "@/lib/project-client";
import { appOrigin } from "@/lib/server/config";
import { assertOrigin } from "@/lib/server/http";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("private Wi-Fi preview", () => {
  const origin = "http://192.168.1.20:3000";
  beforeEach(() => {
    vi.stubEnv("VERCEL", undefined);
    vi.stubEnv("DATABASE_URL", undefined);
    vi.stubEnv("DATABASE_URL_UNPOOLED", undefined);
    vi.stubEnv("LOCAL_DEVELOPMENT", "1");
    vi.stubEnv("LOCAL_DATA_DIR", ".local/lan-preview");
    vi.stubEnv("LOCAL_LAN_PREVIEW", "192.168.1.20");
    vi.stubEnv("BETTER_AUTH_URL", origin);
  });

  it("trusts only the exact configured Wi-Fi origin, including its port", () => {
    expect(appOrigin()).toBe(origin);
    const check = (value: string) =>
      assertOrigin(new Request(origin + "/api/export", { headers: { origin: value } }));
    expect(() => check(origin)).not.toThrow();
    expect(() => check("http://192.168.1.20:3100")).toThrow();
    expect(() => check("http://192.168.1.21:3000")).toThrow();
  });

  it.each([
    ["LOCAL_LAN_PREVIEW", undefined],
    ["LOCAL_LAN_PREVIEW", "192.168.1.21"],
    ["LOCAL_DATA_DIR", ".local"],
    ["LOCAL_DEVELOPMENT", undefined],
    ["VERCEL", "1"],
    ["DATABASE_URL", "postgresql://example.invalid/test"],
    ["DATABASE_URL_UNPOOLED", "postgresql://example.invalid/test"],
  ])("rejects unsafe configuration %s=%s", (key, value) => {
    vi.stubEnv(key, value);
    expect(() => appOrigin()).toThrow();
  });

  it.each(["0.0.0.0", "example.org", "192.168.1.20.example.org", "172.32.0.1", "203.0.113.4"])(
    "rejects a non-LAN host even with both settings matching %s",
    (host) => {
      vi.stubEnv("LOCAL_LAN_PREVIEW", host);
      vi.stubEnv("BETTER_AUTH_URL", "http://" + host + ":3000");
      expect(() => appOrigin()).toThrow();
    },
  );

  it("creates distinct UUID v4 item IDs in browsers without randomUUID", () => {
    vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) });
    const ids = new Set(Array.from({ length: 12 }, () => newItemId()));
    expect(ids.size).toBe(12);
    for (const id of ids) {
      expect(id).toMatch(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/);
    }
  });
});
