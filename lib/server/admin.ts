import { and, count, desc, eq, gt, ilike, ne, notExists, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { z } from "zod";
import { ADMIN_ACTIONS, type AdminAction, type AdminDashboard } from "@/lib/contracts/admin";
import { plainText } from "@/lib/contracts/text";
import { getDatabase, type Database } from "./db";
import { ApiError } from "./http";
import { adminEvents, feedback, projects, session, user } from "./schema";
import { clearAccountChallenges } from "./verification";

export const actionSchema = z.strictObject({
  userId: z
    .string()
    .min(1)
    .max(128)
    .regex(/^[a-zA-Z0-9_-]+$/),
  action: z.enum(ADMIN_ACTIONS),
});

export const searchSchema = z.strictObject({
  query: plainText(128).default(""),
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
});

const pageSize = 20;
const activeAdmin = and(
  eq(user.role, "admin"),
  eq(user.suspended, false),
  eq(user.emailVerified, true),
);

type AdminActor = { userId: string; sessionId: string };

async function checkAdmin(db: Database, actor: AdminActor) {
  // A request may have been queued behind a session revocation or a role
  // change. Recheck the specific database session after acquiring the lock.
  const [current] = await db
    .select({ id: user.id })
    .from(user)
    .innerJoin(session, eq(session.userId, user.id))
    .where(
      and(
        eq(user.id, actor.userId),
        eq(session.id, actor.sessionId),
        gt(session.expiresAt, sql`clock_timestamp()`),
        activeAdmin,
      ),
    );
  if (!current) throw new ApiError(403, "FORBIDDEN");
}

export async function isLastAdmin(db: Database, userId: string) {
  // One snapshot for both checks. The database trigger makes the final
  // decision if another administrator changes state before deletion.
  const other = db
    .select({ id: user.id })
    .from(user)
    .where(and(ne(user.id, userId), activeAdmin));
  const [last] = await db
    .select({ id: user.id })
    .from(user)
    .where(and(eq(user.id, userId), activeAdmin, notExists(other)));
  return Boolean(last);
}

export async function adminDashboard(
  requester: AdminActor,
  search: z.output<typeof searchSchema>,
): Promise<AdminDashboard> {
  const db = await getDatabase();
  await checkAdmin(db, requester);
  const term = `%${search.query.replace(/[\\%_]/g, "\\$&")}%`;
  const filter = search.query ? or(ilike(user.name, term), ilike(user.email, term)) : undefined;
  const actor = alias(user, "actor");
  const target = alias(user, "target");
  const [accounts, totals, matches, events, notes] = await Promise.all([
    db
      .select({
        users: count(),
        admins: sql<number>`count(*) filter (where ${activeAdmin})`.mapWith(Number),
        suspended: sql<number>`count(*) filter (where ${user.suspended})`.mapWith(Number),
        verified: sql<number>`count(*) filter (where ${user.emailVerified})`.mapWith(Number),
      })
      .from(user),
    db
      .select({
        projects: count(),
        items: sql<number>`coalesce(sum(jsonb_array_length(${projects.items})), 0)`.mapWith(Number),
      })
      .from(projects),
    db.select({ total: count() }).from(user).where(filter),
    db
      .select({
        id: adminEvents.id,
        action: adminEvents.action,
        createdAt: adminEvents.createdAt,
        actorEmail: actor.email,
        targetEmail: target.email,
      })
      .from(adminEvents)
      .leftJoin(actor, eq(adminEvents.actorId, actor.id))
      .leftJoin(target, eq(adminEvents.targetId, target.id))
      .orderBy(desc(adminEvents.createdAt), desc(adminEvents.id))
      .limit(25),
    db.select().from(feedback).orderBy(desc(feedback.createdAt), desc(feedback.id)).limit(25),
  ]);
  const userStats = accounts[0];
  const projectStats = totals[0];
  if (!userStats || !projectStats) throw new ApiError(500, "INTERNAL_ERROR");
  const total = matches[0]?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(search.page, pages);
  // Fetch counts only. No project names, inputs or estimates are accessible here.
  // The outer SELECT has one table, so Drizzle drops table names from plain
  // columns. Qualify this reference so it can't bind to the inner row's ID.
  const accountId = sql`${user}.${sql.identifier(user.id.name)}`;
  const users = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      emailVerified: user.emailVerified,
      role: user.role,
      locale: user.locale,
      suspended: user.suspended,
      createdAt: user.createdAt,
      lastActiveAt:
        sql`(select max(${session.updatedAt}) from ${session} where ${session.userId} = ${accountId})`.mapWith(
          session.updatedAt,
        ),
      sessionCount:
        sql<number>`(select count(*) from ${session} where ${session.userId} = ${accountId} and ${session.expiresAt} > now())`.mapWith(
          Number,
        ),
      projectCount:
        sql<number>`(select count(*) from ${projects} where ${projects.userId} = ${accountId})`.mapWith(
          Number,
        ),
    })
    .from(user)
    .where(filter)
    .orderBy(desc(user.createdAt), desc(user.id))
    .offset((page - 1) * pageSize)
    .limit(pageSize);
  return {
    stats: { ...userStats, ...projectStats },
    page,
    pages,
    total,
    users: users.map((row) => ({
      ...row,
      createdAt: row.createdAt.toISOString(),
      lastActiveAt: row.lastActiveAt?.toISOString() ?? null,
    })),
    events: events.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
    feedback: notes.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })),
  };
}

export async function resolveFeedback(actor: AdminActor, id: string) {
  if (!z.uuid().safeParse(id).success) throw new ApiError(404, "FEEDBACK_NOT_FOUND");
  const db = await getDatabase();
  await db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(61374, 1)`);
    await checkAdmin(tx, actor);
    const [removed] = await tx
      .delete(feedback)
      .where(eq(feedback.id, id))
      .returning({ id: feedback.id });
    if (!removed) throw new ApiError(404, "FEEDBACK_NOT_FOUND");
    await tx.insert(adminEvents).values({ actorId: actor.userId, action: "resolve-feedback" });
  });
}

interface Change {
  actorId: string | null;
  target: typeof user.$inferSelect;
  action: AdminAction;
}

async function applyChange(db: Database, { actorId, target, action }: Change) {
  if (target.id === actorId) throw new ApiError(409, "SELF_ACTION");
  let patch: Partial<Pick<typeof user.$inferInsert, "role" | "suspended">> | undefined;
  switch (action) {
    case "grant-admin":
      if (!target.emailVerified || target.suspended)
        throw new ApiError(409, "ACTIVE_VERIFIED_USER_REQUIRED");
      if (target.role === "admin") throw new ApiError(409, "ALREADY_ADMIN");
      patch = { role: "admin" };
      break;
    case "revoke-admin":
      if (target.role !== "admin") throw new ApiError(409, "NOT_ADMIN");
      patch = { role: "user" };
      break;
    case "suspend":
      if (target.suspended) throw new ApiError(409, "ALREADY_SUSPENDED");
      patch = { suspended: true };
      break;
    case "restore":
      if (!target.suspended) throw new ApiError(409, "NOT_SUSPENDED");
      patch = { suspended: false };
      break;
    case "revoke-sessions":
      break;
  }
  if (patch) {
    await db
      .update(user)
      .set({ ...patch, updatedAt: new Date() })
      .where(eq(user.id, target.id));
  }
  // A reset or deletion link issued before a privilege change must not
  // confer access to the newly privileged account.
  await db.delete(session).where(eq(session.userId, target.id));
  await clearAccountChallenges(db, target.id);
  await db.insert(adminEvents).values({ actorId, targetId: target.id, action });
}

export async function administer(actor: AdminActor, command: z.output<typeof actionSchema>) {
  const db = await getDatabase();
  return db.transaction(async (tx) => {
    // Serialize role changes with the database's final-administrator constraint.
    await tx.execute(sql`select pg_advisory_xact_lock(61374, 1)`);
    await checkAdmin(tx, actor);
    const [target] = await tx.select().from(user).where(eq(user.id, command.userId)).for("update");
    if (!target) throw new ApiError(404, "USER_NOT_FOUND");
    await applyChange(tx, { actorId: actor.userId, target, action: command.action });
  });
}

/** Trusted CLI only. No route accepts an email or nullable actor as authorization. */
export async function grantAdminByEmail(email: string) {
  const db = await getDatabase();
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(61374, 1)`);
    const [target] = await tx
      .select()
      .from(user)
      .where(eq(user.email, email.trim().toLowerCase()))
      .for("update");
    if (!target) throw new ApiError(404, "USER_NOT_FOUND");
    await applyChange(tx, { actorId: null, target, action: "grant-admin" });
  });
}
