import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, dirname, join, resolve } from "node:path";
import { and, eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as authGet, POST as authPost } from "@/app/api/auth/[...all]/route";
import { GET as dashboard, POST as moderate } from "@/app/api/admin/route";
import { POST as exportProject } from "@/app/api/export/route";
import { POST as submitFeedback } from "@/app/api/feedback/route";
import { DELETE as resolveFeedback } from "@/app/api/feedback/[id]/route";
import { GET as list, POST as create } from "@/app/api/projects/route";
import { GET as read, PUT as edit, DELETE as remove } from "@/app/api/projects/[id]/route";
import { calculate } from "@/lib/calc";
import type { AdminDashboard } from "@/lib/contracts/admin";
import {
  PROJECT_LIMITS,
  projectLabelSchema,
  type Project,
  type ProjectDraft,
} from "@/lib/contracts/projects";
import { blankDetails, detailsSchema } from "@/lib/project-client";
import { administer, grantAdminByEmail } from "@/lib/server/admin";
import { appOrigin, authSecret, localMode } from "@/lib/server/config";
import { closeDatabase, getDatabase } from "@/lib/server/db";
import { apiHandler, guestRateKey, rateLimit } from "@/lib/server/http";
import { projectSchema } from "@/lib/server/projects";
import { requireAdmin } from "@/lib/server/session";
import {
  account,
  adminEvents,
  projects,
  rateLimits,
  session,
  user,
  verification,
} from "@/lib/server/schema";

const origin = "http://localhost:31417";
const root = resolve(tmpdir());
let directory: string;

beforeAll(async () => {
  await mkdir(root, { recursive: true });
  directory = await mkdtemp(join(root, "blue-sky-server-test-"));
  for (const name of [
    "VERCEL",
    "DATABASE_URL",
    "DATABASE_URL_UNPOOLED",
    "BETTER_AUTH_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
  ]) {
    vi.stubEnv(name, undefined);
  }
  vi.stubEnv("BETTER_AUTH_URL", origin);
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("LOCAL_DATA_DIR", directory);
  vi.stubEnv("LOCAL_DEVELOPMENT", "1");
  if (!localMode()) throw new Error("Tests require an isolated local database");
  await getDatabase();
});

beforeEach(async () => {
  // Each scenario starts with an independent quota in this in-memory database.
  await (await getDatabase()).delete(rateLimits);
});

afterAll(async () => {
  await closeDatabase();
  vi.unstubAllEnvs();
  if (
    directory &&
    dirname(directory) === root &&
    /^blue-sky-server-test-[a-z0-9]+$/i.test(basename(directory))
  ) {
    await rm(directory, { recursive: true, force: true, maxRetries: 5 });
  }
});

function request(path: string, method = "GET", cookie = "", body?: unknown) {
  return new Request(new URL(path, origin), {
    method,
    headers: { origin, cookie, "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function auth(path: string, body: unknown, cookie = "") {
  return authPost(request("/api/auth/" + path, "POST", cookie, body));
}

interface Mail {
  type: string;
  to: string;
  locale: string;
  url: string;
  html: string;
}
async function mail(to: string, type: string) {
  const directoryPath = join(directory, "mail");
  const files = (await readdir(directoryPath))
    .filter((name) => name.endsWith(".json"))
    .sort()
    .reverse();
  for (const file of files) {
    const record: Mail = JSON.parse(await readFile(join(directoryPath, file), "utf8"));
    if (record.type === type && record.to === to) return record;
  }
  throw new Error("Expected a local " + type + " email");
}

function sessionCookie(response: Response) {
  const token = response.headers
    .getSetCookie()
    .find((value) => value.startsWith("better-auth.session_token="));
  if (!token || !token.includes("HttpOnly")) throw new Error("Missing HTTP-only session cookie");
  return token.split(";")[0];
}

const password = () => randomBytes(24).toString("base64url");
async function register(locale = "en") {
  const credentials = { email: randomUUID() + "@example.test", password: password() };
  const result = await auth("sign-up/email", {
    ...credentials,
    name: "Sample",
    locale,
    callbackURL: origin + "/" + locale,
  });
  expect(result.status).toBe(200);
  const { user: created } = await result.json();
  expect(created.emailVerified).toBe(false);
  expect(
    result.headers.getSetCookie().some((entry) => entry.startsWith("better-auth.session_token=")),
  ).toBe(false);
  const link = await mail(credentials.email, "verify");
  expect(link.locale).toBe(locale);
  const verify = await authGet(request(link.url));
  expect(verify.status).toBe(302);
  return { ...credentials, id: created.id as string, cookie: sessionCookie(verify) };
}

type Person = Awaited<ReturnType<typeof register>>;
function login(person: Pick<Person, "email" | "password">) {
  return auth("sign-in/email", { email: person.email, password: person.password });
}

function draft(): ProjectDraft {
  return {
    name: "Foundation",
    date: "2026-10-04",
    client: "Private client",
    notes: "Do not disclose",
    location: "Site one",
    items: [
      {
        id: randomUUID(),
        label: "Slab",
        input: { module: "concrete", gradeMpa: 25, method: "volume", volume: 3 },
      },
      {
        id: randomUUID(),
        label: "جدار",
        input: { module: "painting", method: "area", area: 4, coats: 2 },
      },
    ],
  };
}
const path = "/api/projects";
const context = (id: string) => ({ params: Promise.resolve({ id }) });
const get = (cookie: string, id: string) =>
  read(request(path + "/" + id, "GET", cookie), context(id));
const put = (cookie: string, id: string, body: unknown) =>
  edit(request(path + "/" + id, "PUT", cookie, body), context(id));
const del = (cookie: string, id: string, version: number) =>
  remove(request(path + "/" + id + "?version=" + version, "DELETE", cookie), context(id));
async function createProject(person: Person, body = draft()): Promise<Project> {
  const response = await create(request(path, "POST", person.cookie, body));
  expect(response.status).toBe(201);
  expect(response.headers.get("cache-control")).toContain("no-store");
  return (await response.json()).project;
}

describe("PostgreSQL projects through the real session API", () => {
  it("applies the editor's date and text rules to server writes", () => {
    const details = {
      ...blankDetails,
      name: "  المشروع الأول  ",
      notes: "Line one\nالسطر الثاني\t🧱",
      date: "2024-02-29",
    };
    expect(projectSchema.parse({ ...details, items: [] })).toEqual({
      ...detailsSchema.parse(details),
      name: "المشروع الأول",
      items: [],
    });
    expect(projectSchema.parse({ name: "Job", items: [] })).toEqual({
      ...blankDetails,
      name: "Job",
      items: [],
    });
    for (const invalid of [
      { date: "2025-02-29" },
      { date: "2100-02-29" },
      { date: "0000-01-01" },
      { date: "2024-01-32" },
      { date: "2024-1-1" },
      { date: "2024-01-01T00:00:00Z" },
      { name: "\u200B" },
      { name: "Unit\n2" },
      { client: "abc\u0001" },
      { location: "abc\uD800" },
      { notes: "abc\uFFFF" },
      { notes: "a".repeat(PROJECT_LIMITS.notes + 1) },
    ]) {
      expect(detailsSchema.safeParse({ ...details, ...invalid }).success).toBe(false);
      expect(projectSchema.safeParse({ ...details, ...invalid, items: [] }).success).toBe(false);
    }
    const entry = draft().items[0];
    for (const label of [
      "",
      " ",
      "\u200D",
      "Tile\n2",
      "x\0",
      "x\uD800",
      "x".repeat(PROJECT_LIMITS.label + 1),
    ]) {
      expect(projectLabelSchema.safeParse(label).success).toBe(false);
      expect(projectSchema.safeParse({ ...details, items: [{ ...entry, label }] }).success).toBe(
        false,
      );
    }
    const items = Array.from({ length: PROJECT_LIMITS.items }, () => ({
      ...entry,
      id: randomUUID(),
    }));
    expect(projectSchema.safeParse({ ...details, items }).success).toBe(true);
    expect(projectSchema.safeParse({ ...details, items: [...items, entry] }).success).toBe(false);
    expect(
      projectSchema.safeParse({
        ...details,
        items: [entry, { ...entry, id: entry.id.toUpperCase() }],
      }).success,
    ).toBe(false);
  });

  it("never lists, reads, overwrites or deletes another owner's projects", async () => {
    const a = await register();
    const b = await register("ar");
    const project = await createProject(b);
    expect((await get("", project.id)).status).toBe(401);
    expect(await (await list(request(path, "GET", a.cookie))).json()).toEqual({ projects: [] });
    for (const response of [
      await get(a.cookie, project.id),
      await put(a.cookie, project.id, { ...draft(), version: project.version }),
      await del(a.cookie, project.id, project.version),
      await exportProject(
        request("/api/export", "POST", a.cookie, { projectId: project.id, locale: "en" }),
      ),
    ]) {
      expect(response.status).toBe(404);
      expect((await response.json()).code).toBe("PROJECT_NOT_FOUND");
    }
    expect(await (await get(b.cookie, project.id)).json()).toEqual({ project });
    const summary = (await (await list(request(path, "GET", b.cookie))).json()).projects[0];
    expect(summary.itemCount).toBe(2);
    expect(summary).not.toHaveProperty("items");
    expect(project).not.toHaveProperty("userId");
    expect(project).not.toHaveProperty("undoItems");
  });

  it("commits just one competing save, rejects stale deletes and validates all writes", async () => {
    const person = await register();
    const body = draft();
    const project = await createProject(person, body);
    const { id, version } = project;
    const responses = await Promise.all(
      ["First", "Second"].map((name) => put(person.cookie, id, { ...body, version, name })),
    );
    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect((await del(person.cookie, id, version)).status).toBe(409);
    for (const query of [
      "",
      "?version=2&version=1",
      "?version=2.0",
      "?version=2e0",
      "?version=0x2",
    ]) {
      const result = await remove(
        request(path + "/" + id + query, "DELETE", person.cookie),
        context(id),
      );
      expect(result.status).toBe(400);
    }
    const oversized = request(path + "/" + id, "PUT", person.cookie, {
      notes: "م".repeat(140_000),
    });
    oversized.headers.set("content-length", "10");
    expect((await edit(oversized, context(id))).status).toBe(413);
    for (const invalid of [
      { name: " " },
      { date: "2026-02-30" },
      { notes: "x\0" },
      { userId: person.id },
      { items: [body.items[0], body.items[0]] },
      { items: [{ ...body.items[0], result: project.items[0].result }] },
      { items: [{ ...body.items[0], input: { ...body.items[0].input, volume: -1 } }] },
    ]) {
      expect((await put(person.cookie, id, { ...body, version: 2, ...invalid })).status).toBe(400);
    }
    expect((await del(person.cookie, id, 2)).status).toBe(200);
    expect((await get(person.cookie, id)).status).toBe(404);
  });

  it("preserves the order, old snapshots and creation time through edits and undo", async () => {
    const person = await register();
    const body = draft();
    const initial = await createProject(person, body);
    const first = initial.items[0];
    expect(first.result).toEqual(calculate(first.input));
    const historic = structuredClone(first);
    historic.result.formulaVersion = "0.9.1";
    historic.result.materials[0].quantity = 7;
    const db = await getDatabase();
    await db
      .update(projects)
      .set({ items: [historic, initial.items[1]] })
      .where(and(eq(projects.userId, person.id), eq(projects.id, initial.id)));
    const save = async (version: number, items: ProjectDraft["items"]): Promise<Project> => {
      const result = await put(person.cookie, initial.id, { ...body, version, items });
      expect(result.status).toBe(200);
      return (await result.json()).project;
    };
    const renamed = { ...body.items[0], label: "New slab" };
    const reordered = await save(1, [body.items[1], renamed]);
    expect(reordered.items[1].result).toEqual(historic.result);
    expect(reordered.items[1].createdAt).toBe(first.createdAt);
    expect(reordered.items[0]).toEqual(initial.items[1]);
    await save(2, [body.items[1]]);
    const restored = await save(3, [renamed, body.items[1]]);
    expect(restored.items[0]).toEqual(reordered.items[1]);
    const refreshed = await save(4, [{ ...renamed, recalculate: true }]);
    expect(refreshed.items[0].result).toEqual(first.result);
    const changed = await save(5, [{ ...renamed, input: body.items[1].input }]);
    expect(changed.items[0].result).toEqual(calculate(body.items[1].input));
  });
});

describe("Authentication, account lifecycle and administrative boundaries", () => {
  it("blocks unverified logins and promotions, and revokes sessions on sign-out", async () => {
    const credentials = { email: randomUUID() + "@example.test", password: password() };
    expect(
      (await auth("sign-up/email", { ...credentials, name: "Test", role: "admin" })).status,
    ).toBe(400);
    expect(
      (
        await auth("sign-up/email", {
          ...credentials,
          name: "Test",
          email: "a".repeat(249) + "@example.test",
        })
      ).status,
    ).toBe(400);
    expect(
      (await auth("sign-in/email", { ...credentials, callbackURL: "https://unrelated.example" }))
        .status,
    ).toBe(403);
    const result = await auth("sign-up/email", {
      ...credentials,
      name: "New member",
      callbackURL: origin + "/en",
    });
    expect(result.status).toBe(200);
    const denied = await login(credentials);
    expect(denied.status).toBe(403);
    expect((await denied.json()).code).toBe("EMAIL_NOT_VERIFIED");
    await expect(grantAdminByEmail(credentials.email)).rejects.toMatchObject({
      code: "ACTIVE_VERIFIED_USER_REQUIRED",
    });
    const link = await mail(credentials.email, "verify");
    const signed = sessionCookie(await authGet(request(link.url)));
    expect((await list(request(path, "GET", signed))).status).toBe(200);
    const signedOut = await authPost(
      new Request(origin + "/api/auth/sign-out", {
        method: "POST",
        headers: { origin, cookie: signed },
      }),
    );
    expect(signedOut.status).toBe(200);
    expect((await list(request(path, "GET", signed))).status).toBe(401);
    const replay = await authGet(request(link.url));
    expect(
      replay.headers.getSetCookie().some((c) => c.startsWith("better-auth.session_token=")),
    ).toBe(false);
  });

  it("localizes user mail, requires verification and revokes existing sessions on password reset", async () => {
    const person = await register("ar");
    expect((await mail(person.email, "verify")).html).toContain('dir="rtl"');
    expect(
      (await auth("update-user", { name: "Updated", locale: "en" }, person.cookie)).status,
    ).toBe(200);
    for (const invalid of [
      { role: "admin" },
      { locale: "xx" },
      { suspended: false },
      { emailVerified: true },
      { image: { url: "https://unrelated.example" } },
      { name: "A\nB" },
      { name: "a".repeat(81) },
      {},
    ]) {
      expect((await auth("update-user", invalid, person.cookie)).status).toBe(400);
    }
    expect((await dashboard(request("/api/admin", "GET", person.cookie))).status).toBe(403);
    const requestReset = () =>
      auth("request-password-reset", { email: person.email, redirectTo: origin + "/en/reset" });
    const db = await getDatabase();
    const pending = () =>
      db
        .select({ id: verification.id })
        .from(verification)
        .where(eq(verification.value, person.id));
    expect((await requestReset()).status).toBe(200);
    expect((await requestReset()).status).toBe(200);
    expect(await pending()).toHaveLength(2);
    const message = await mail(person.email, "reset");
    expect(message.locale).toBe("en");
    const link = await authGet(request(message.url));
    const token = new URL(link.headers.get("location")!, origin).searchParams.get("token");
    expect(token).toBeTruthy();
    const newPassword = password();
    expect((await auth("reset-password", { token, newPassword })).status).toBe(200);
    expect(await pending()).toEqual([]);
    expect((await auth("reset-password", { token, newPassword })).ok).toBe(false);
    expect((await list(request(path, "GET", person.cookie))).status).toBe(401);
    expect((await login(person)).ok).toBe(false);
    const signed = await login({ ...person, password: newPassword });
    expect(signed.status).toBe(200);
    const other = sessionCookie(await login({ ...person, password: newPassword }));
    expect((await requestReset()).status).toBe(200);
    const failed = await auth(
      "change-password",
      {
        currentPassword: password(),
        newPassword: password(),
      },
      sessionCookie(signed),
    );
    expect(failed.ok).toBe(false);
    expect(await pending()).toHaveLength(1);
    const change = await auth(
      "change-password",
      {
        currentPassword: newPassword,
        newPassword: password(),
        revokeOtherSessions: false,
      },
      sessionCookie(signed),
    );
    expect(change.status).toBe(200);
    expect(await pending()).toEqual([]);
    expect((await list(request(path, "GET", other))).status).toBe(401);
  });

  it("audits privilege changes, restricts aggregate access and prevents administrator lockout", async () => {
    const db = await getDatabase();
    const admin = await register();
    const ordinary = await register();
    const project = await createProject(ordinary);
    await grantAdminByEmail(admin.email);
    expect((await dashboard(request("/api/admin", "GET", admin.cookie))).status).toBe(401);
    admin.cookie = sessionCookie(await login(admin));
    const change = (action: string, target = ordinary, actor = admin) =>
      moderate(request("/api/admin", "POST", actor.cookie, { userId: target.id, action }));
    expect((await change("suspend", admin, ordinary)).status).toBe(403);
    expect((await change("suspend", admin)).status).toBe(409);
    expect((await get(admin.cookie, project.id)).status).toBe(404);
    expect((await change("suspend")).status).toBe(200);
    expect((await get(ordinary.cookie, project.id)).status).toBe(401);
    expect((await login(ordinary)).ok).toBe(false);
    expect((await change("restore")).status).toBe(200);
    ordinary.cookie = sessionCookie(await login(ordinary));
    expect((await change("revoke-sessions")).status).toBe(200);
    expect((await get(ordinary.cookie, project.id)).status).toBe(401);

    // A password reset issued before promotion cannot be used afterward.
    const reset = await auth("request-password-reset", {
      email: ordinary.email,
      redirectTo: origin + "/en/reset",
    });
    expect(reset.status).toBe(200);
    const challenge = await mail(ordinary.email, "reset");
    const redirect = await authGet(request(challenge.url));
    const oldToken = new URL(redirect.headers.get("location")!, origin).searchParams.get("token");
    expect(oldToken).toBeTruthy();
    expect((await change("grant-admin")).status).toBe(200);
    expect((await auth("reset-password", { token: oldToken, newPassword: password() })).ok).toBe(
      false,
    );
    await expect(
      db.update(user).set({ emailVerified: false }).where(eq(user.id, admin.id)),
    ).rejects.toThrow();

    // Revoking a session between initial authentication and a queued admin
    // mutation must cancel the mutation even though the user is still an admin.
    ordinary.cookie = sessionCookie(await login(ordinary));
    const queued = await requireAdmin(request("/api/admin", "GET", ordinary.cookie).headers);
    expect((await change("revoke-sessions")).status).toBe(200);
    await expect(administer(queued, { userId: admin.id, action: "suspend" })).rejects.toMatchObject(
      { status: 403, code: "FORBIDDEN" },
    );
    ordinary.cookie = sessionCookie(await login(ordinary));

    // Competing demotions must leave exactly one active administrator.
    const outcomes = await Promise.all([
      change("revoke-admin", ordinary, admin),
      change("revoke-admin", admin, ordinary),
    ]);
    expect(outcomes.filter((response) => response.ok)).toHaveLength(1);
    expect([401, 403]).toContain(outcomes.find((response) => !response.ok)?.status);
    const remaining = await db
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.role, "admin"), eq(user.suspended, false), eq(user.emailVerified, true)));
    expect(remaining).toHaveLength(1);
    if (remaining[0].id === ordinary.id) {
      expect((await change("grant-admin", admin, ordinary)).status).toBe(200);
      admin.cookie = sessionCookie(await login(admin));
    } else {
      expect((await change("grant-admin")).status).toBe(200);
    }

    // A deletion request that was valid while another administrator was active
    // must be rejected if that administrator is demoted before confirmation.
    expect((await auth("delete-user", { callbackURL: origin + "/en" }, admin.cookie)).status).toBe(
      200,
    );
    const oldDeletion = await mail(admin.email, "delete");
    expect((await change("revoke-admin")).status).toBe(200);
    const blocked = await authGet(request(oldDeletion.url, "GET", admin.cookie));
    expect(blocked.status).toBe(403);
    expect((await blocked.json()).code).toBe("LAST_ADMIN");
    ordinary.cookie = sessionCookie(await login(ordinary));
    const messagePath = "/api/feedback";
    const note = { message: "تجربة ممتازة", locale: "ar" };
    const submit = (body: unknown, cookie = "") =>
      submitFeedback(request(messagePath, "POST", cookie, body));
    expect((await submit({ ...note, userId: ordinary.id })).status).toBe(400);
    expect((await submit({ ...note, message: " " })).status).toBe(400);
    expect((await submit({ ...note, message: "x".repeat(1501) })).status).toBe(400);
    expect((await submit(note, ordinary.cookie)).status).toBe(200);
    expect((await submit(note)).status).toBe(429);
    const listing = await dashboard(
      request("/api/admin?query=" + ordinary.email, "GET", admin.cookie),
    );
    expect(listing.status).toBe(200);
    const info: AdminDashboard = await listing.json();
    expect(info.stats.admins).toBe(1);
    expect(info.total).toBe(1);
    expect(info.users[0]).toMatchObject({
      email: ordinary.email,
      projectCount: 1,
      sessionCount: 1,
      role: "user",
    });
    expect(JSON.stringify(info)).not.toContain(project.client);
    expect(info.feedback).toEqual([
      { ...note, id: expect.any(String), createdAt: expect.any(String) },
    ]);
    const noteId = info.feedback[0].id;
    const resolveNote = (cookie: string) =>
      resolveFeedback(request(messagePath + "/" + noteId, "DELETE", cookie), context(noteId));
    expect((await resolveNote("")).status).toBe(401);
    expect((await resolveNote(ordinary.cookie)).status).toBe(403);
    expect((await resolveNote(admin.cookie)).status).toBe(200);
    expect((await resolveNote(admin.cookie)).status).toBe(404);
    const updatedInfo: AdminDashboard = await (
      await dashboard(request("/api/admin", "GET", admin.cookie))
    ).json();
    expect(updatedInfo.feedback).toEqual([]);
    expect(updatedInfo.events.some((event) => event.action === "resolve-feedback")).toBe(true);
    expect(info.events.map(({ action }) => action)).toEqual(
      expect.arrayContaining([
        "suspend",
        "restore",
        "revoke-sessions",
        "grant-admin",
        "revoke-admin",
      ]),
    );
    const refusal = await auth("delete-user", { callbackURL: origin + "/en" }, admin.cookie);
    expect(refusal.status).toBe(403);
    expect((await refusal.json()).code).toBe("LAST_ADMIN");
    await expect(db.delete(user).where(eq(user.id, admin.id))).rejects.toThrow();
    await expect(
      db.update(user).set({ role: "user" }).where(eq(user.id, admin.id)),
    ).rejects.toThrow();
    await expect(
      db.update(user).set({ suspended: true }).where(eq(user.id, admin.id)),
    ).rejects.toThrow();
    expect((await get(ordinary.cookie, project.id)).status).toBe(200);

    await auth("request-password-reset", {
      email: ordinary.email,
      redirectTo: origin + "/en/reset",
    });
    const deletion = await auth("delete-user", { callbackURL: origin + "/en" }, ordinary.cookie);
    expect(deletion.status).toBe(200);
    const message = await mail(ordinary.email, "delete");
    expect((await authGet(request(message.url, "GET", ordinary.cookie))).status).toBe(302);
    expect((await get(ordinary.cookie, project.id)).status).toBe(401);
    expect(await db.select().from(user).where(eq(user.id, ordinary.id))).toEqual([]);
    for (const table of [session, projects, account]) {
      expect(await db.select().from(table).where(eq(table.userId, ordinary.id))).toEqual([]);
    }
    expect(await db.select().from(verification).where(eq(verification.value, ordinary.id))).toEqual(
      [],
    );
    expect(
      await db.select().from(adminEvents).where(eq(adminEvents.targetId, ordinary.id)),
    ).toEqual([]);
    expect(await db.select().from(adminEvents).where(eq(adminEvents.actorId, ordinary.id))).toEqual(
      [],
    );
  });

  it("rejects cross-site requests, oversized bodies and concurrent excess requests", async () => {
    const forged = request(path, "POST", "", draft());
    forged.headers.set("origin", "https://unrelated.example");
    expect((await create(forged)).status).toBe(403);
    const missing = request("/api/auth/sign-in/email", "POST", "", {});
    missing.headers.delete("origin");
    expect((await authPost(missing)).status).toBe(403);
    const large = request("/api/auth/sign-up/email", "POST", "", { name: "a".repeat(17000) });
    expect((await authPost(large)).status).toBe(413);
    const local = request(path);
    local.headers.set("x-vercel-forwarded-for", "192.0.2.20");
    expect(guestRateKey(local)).toBe("guest:shared");
    const attempts = await Promise.allSettled(
      Array.from({ length: 12 }, () => rateLimit("test", "one", 4, 30)),
    );
    expect(attempts.filter((item) => item.status === "fulfilled")).toHaveLength(4);
    for (const item of attempts)
      if (item.status === "rejected") {
        expect(item.reason).toMatchObject({ code: "RATE_LIMITED", status: 429 });
      }
  });

  it("normalizes auth retry seconds without overriding the standard header", async () => {
    const limited = (headers: HeadersInit) =>
      apiHandler(async () => new Response(null, { status: 429, headers }))();
    const denied = await limited({ "X-Retry-After": "39" });
    expect(denied.status).toBe(429);
    expect(denied.headers.get("Retry-After")).toBe("39");
    expect(denied.headers.get("Cache-Control")).toContain("no-store");
    expect((await limited({ "X-Retry-After": "0" })).headers.get("Retry-After")).toBe("1");
    expect((await limited({ "X-Retry-After": "-2" })).headers.has("Retry-After")).toBe(false);
    const standard = await limited({ "Retry-After": "33", "X-Retry-After": "2" });
    expect(standard.headers.get("Retry-After")).toBe("33");
  });

  it("never enables local credentials or an untrusted origin on Vercel", () => {
    vi.stubEnv("VERCEL", "1");
    try {
      expect(localMode()).toBe(false);
      expect(() => authSecret()).toThrow();
      expect(() => appOrigin()).toThrow();
    } finally {
      vi.stubEnv("VERCEL", undefined);
    }
  });

  it("does not silently fall back to PGlite when only a migration URL is configured", () => {
    vi.stubEnv("DATABASE_URL_UNPOOLED", "postgresql://example.invalid/test");
    try {
      expect(localMode()).toBe(false);
      expect(() => authSecret()).toThrow();
    } finally {
      vi.stubEnv("DATABASE_URL_UNPOOLED", undefined);
    }
  });
});
