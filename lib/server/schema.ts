import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import type { AdminEvent, UserRole } from "@/lib/contracts/admin";
import type { ProjectItem } from "@/lib/contracts/projects";

const created = () => timestamp("created_at", { withTimezone: true }).defaultNow().notNull();
const updated = () => timestamp("updated_at", { withTimezone: true }).defaultNow().notNull();
const expires = () => timestamp("expires_at", { withTimezone: true }).notNull();

export const user = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    emailVerified: boolean("email_verified").notNull().default(false),
    image: text("image"),
    locale: text("locale").$type<"en" | "ar">().default("en").notNull(),
    role: text("role").$type<UserRole>().default("user").notNull(),
    suspended: boolean("suspended").default(false).notNull(),
    createdAt: created(),
    updatedAt: updated(),
  },
  (table) => [
    check("valid_locale", sql`${table.locale} in ('en', 'ar')`),
    check("valid_role", sql`${table.role} in ('user', 'admin')`),
    check("verified_admin", sql`${table.role} <> 'admin' or ${table.emailVerified}`),
    index("users_created_idx").on(table.createdAt),
  ],
);

const owner = () =>
  text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" });

export const session = pgTable(
  "sessions",
  {
    id: text("id").primaryKey(),
    expiresAt: expires(),
    token: text("token").notNull().unique(),
    createdAt: created(),
    updatedAt: updated(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: owner(),
  },
  (table) => [index("sessions_user_expires_idx").on(table.userId, table.expiresAt)],
);

export const account = pgTable(
  "accounts",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: owner(),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    createdAt: created(),
    updatedAt: updated(),
  },
  (table) => [
    uniqueIndex("accounts_provider_account_idx").on(table.providerId, table.accountId),
    index("accounts_user_idx").on(table.userId),
  ],
);

export const verification = pgTable(
  "verifications",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: expires(),
    createdAt: created(),
    updatedAt: updated(),
  },
  (table) => [
    index("verifications_identifier_idx").on(table.identifier),
    index("verifications_expires_idx").on(table.expiresAt),
  ],
);

// One version covers metadata, item order and every result, so a stale autosave
// can never commit just part of an estimate. Item IDs are local to each project.
export const projects = pgTable(
  "projects",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: owner(),
    name: text("name").notNull(),
    client: text("client").notNull().default(""),
    location: text("location").notNull().default(""),
    date: date("project_date"),
    notes: text("notes").notNull().default(""),
    items: jsonb("items").$type<ProjectItem[]>().notNull().default([]),
    undoItems: jsonb("undo_items").$type<ProjectItem[]>().notNull().default([]),
    version: integer("version").notNull().default(1),
    createdAt: created(),
    updatedAt: updated(),
  },
  (table) => [
    check(
      "projects_items_array",
      sql`jsonb_typeof(${table.items}) = 'array' and jsonb_array_length(${table.items}) <= 250`,
    ),
    check("projects_positive_version", sql`${table.version} > 0`),
    index("projects_user_updated_idx").on(table.userId, table.updatedAt.desc()),
  ],
);

export const rateLimits = pgTable(
  "rate_limits",
  {
    key: text("key").primaryKey(),
    count: integer("count").notNull(),
    expiresAt: expires(),
  },
  (table) => [index("rate_limits_expiry_idx").on(table.expiresAt)],
);

export const feedback = pgTable(
  "feedback",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    message: text("message").notNull(),
    locale: text("locale").$type<"ar" | "en">().notNull(),
    createdAt: created(),
  },
  (table) => [
    check("feedback_length", sql`length(${table.message}) between 1 and 1500`),
    check("feedback_locale", sql`${table.locale} in ('en', 'ar')`),
    index("feedback_created_idx").on(table.createdAt.desc()),
  ],
);

// Retain action and timestamp after an account is erased. Names and addresses
// are never copied into the log and come from live user rows only.
export const adminEvents = pgTable(
  "admin_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: text("actor_id").references(() => user.id, { onDelete: "set null" }),
    targetId: text("target_id").references(() => user.id, { onDelete: "set null" }),
    action: text("action").$type<AdminEvent["action"]>().notNull(),
    createdAt: created(),
  },
  (table) => [
    index("admin_events_created_idx").on(table.createdAt.desc()),
    index("admin_events_actor_idx").on(table.actorId),
    index("admin_events_target_idx").on(table.targetId),
  ],
);
