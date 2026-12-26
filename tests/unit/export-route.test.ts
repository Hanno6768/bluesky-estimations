import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/api/export/route";
import { ApiError } from "@/lib/server/http";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  lookup: vi.fn(),
  rate: vi.fn(),
  build: vi.fn(),
}));

vi.mock("@/lib/server/config", () => ({ appOrigin: () => "https://estimator.test" }));
vi.mock("@/lib/server/session", () => ({ getSession: mocks.session }));
vi.mock("@/lib/server/projects", () => ({ getProject: mocks.lookup }));
vi.mock("@/lib/server/db", () => ({ getDatabase: vi.fn() }));
vi.mock("@/lib/server/http", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/server/http")>()),
  rateLimit: mocks.rate,
}));
vi.mock("@/lib/export/workbook", () => ({ buildExport: mocks.build }));

const projectId = "1b28c95d-2de0-4126-b77b-e60feb1b1461";
const input = { module: "painting", method: "area", area: 14, coats: 2 };
const request = (body: unknown, origin = "https://estimator.test") =>
  POST(
    new Request("https://estimator.test/api/export", {
      method: "POST",
      headers: { origin, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );

beforeEach(() => {
  vi.resetAllMocks();
  mocks.session.mockResolvedValue(null);
  mocks.build.mockResolvedValue({
    bytes: new Uint8Array([80, 75]),
    filename: "بناء_2026-08-01.xlsx",
  });
});

describe("POST /api/export", () => {
  it("accepts validated guest input and returns a private attachment", async () => {
    const response = await request({ locale: "ar", input, digits: "arab" });
    expect(response.status).toBe(200);
    expect(mocks.build).toHaveBeenCalledWith({ locale: "ar", input, digits: "arab" });
    expect(mocks.lookup).not.toHaveBeenCalled();
    expect(mocks.rate).toHaveBeenCalledWith("export", expect.stringMatching(/^guest:/), 10, 60);
    expect(response.headers.get("Content-Disposition")).toContain("attachment;");
    expect(response.headers.get("Content-Type")).toContain("spreadsheetml.sheet");
    expect(response.headers.get("Cache-Control")).toContain("no-store");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  it("checks origin before touching any private session or rate limit", async () => {
    expect((await request({ locale: "en", input }, "https://other.test")).status).toBe(403);
    expect(mocks.session).not.toHaveBeenCalled();
    expect(mocks.rate).not.toHaveBeenCalled();
    expect(mocks.build).not.toHaveBeenCalled();
  });

  it("rejects unknown fields, supplied calculations, oversized bodies and invalid inputs", async () => {
    for (const body of [
      { locale: "en", projectId, input },
      { locale: "en", input, result: { isPlaceholder: false } },
      { locale: "en", input: { ...input, area: -2 } },
      { locale: "en", input: { ...input, quantity: 1 } },
      { locale: "en", projectId, userId: "other" },
      { locale: "de", projectId },
    ]) {
      expect((await request(body)).status).toBe(400);
    }
    expect((await request({ locale: "en", input, notes: "A".repeat(70_000) })).status).toBe(413);
    expect(mocks.lookup).not.toHaveBeenCalled();
    expect(mocks.build).not.toHaveBeenCalled();
  });

  it("requires ownership and passes only a server snapshot to the workbook", async () => {
    const payload = { locale: "en", projectId };
    expect((await request(payload)).status).toBe(401);
    expect(mocks.lookup).not.toHaveBeenCalled();
    mocks.session.mockResolvedValue({ user: { id: "owner" } });
    mocks.lookup.mockRejectedValueOnce(new ApiError(404, "PROJECT_NOT_FOUND"));
    expect((await request(payload)).status).toBe(404);
    expect(mocks.lookup).toHaveBeenCalledWith("owner", projectId);
    expect(mocks.build).not.toHaveBeenCalled();
    const project = { id: projectId, name: "From the server" };
    mocks.lookup.mockResolvedValue(project);
    expect((await request(payload)).status).toBe(200);
    expect(mocks.build).toHaveBeenCalledWith({ project, locale: "en", digits: "latn" });
    expect(mocks.rate).toHaveBeenCalledWith("export", "owner", 10, 60);
  });

  it("does no workbook or project work once rate limited", async () => {
    mocks.rate.mockRejectedValue(new ApiError(429, "RATE_LIMITED", 42));
    const response = await request({ locale: "en", input });
    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("42");
    expect(mocks.lookup).not.toHaveBeenCalled();
    expect(mocks.build).not.toHaveBeenCalled();
  });
});
