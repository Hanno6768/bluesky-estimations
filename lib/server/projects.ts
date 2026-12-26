import { isDeepStrictEqual } from "node:util";
import { and, desc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { calculate, inputSchema, snapshotSchema } from "@/lib/calc";
import {
  PROJECT_LIMITS as limits,
  detailsSchema,
  projectLabelSchema,
  type Project,
  type ProjectItem,
  type ProjectSummary,
} from "@/lib/contracts/projects";
import { getDatabase } from "./db";
import { ApiError } from "./http";
import { projects } from "./schema";

const itemSchema = z.strictObject({
  id: z.uuid().toLowerCase(),
  label: projectLabelSchema,
  input: inputSchema,
  recalculate: z.boolean().optional(),
});

export const projectSchema = detailsSchema.extend({
  client: detailsSchema.shape.client.default(""),
  location: detailsSchema.shape.location.default(""),
  date: detailsSchema.shape.date.default(""),
  notes: detailsSchema.shape.notes.default(""),
  items: z
    .array(z.unknown())
    .max(limits.items)
    .pipe(z.array(itemSchema))
    .refine((items) => new Set(items.map((item) => item.id)).size === items.length),
});

export const updateSchema = projectSchema.extend({
  version: z.int().positive().max(2_147_483_646),
});

type Draft = z.output<typeof projectSchema>;
type Row = typeof projects.$inferSelect;
type Header = Omit<Row, "items" | "userId" | "undoItems">;

function header(row: Header) {
  return {
    id: row.id,
    name: row.name,
    client: row.client,
    location: row.location,
    date: row.date ?? "",
    notes: row.notes,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function project(row: Row): Project {
  for (const { input, result } of row.items) snapshotSchema.parse({ input, result });
  return { ...header(row), items: row.items };
}

function values(draft: Draft, current?: Row) {
  const updatedAt = new Date();
  const timestamp = updatedAt.toISOString();
  const previous = new Map(current?.items.map((item) => [item.id, item]));
  const undo = new Map(current?.undoItems.map((item) => [item.id, item]));
  const items: ProjectItem[] = draft.items.map(({ id, label, input, recalculate }) => {
    const existing = previous.get(id);
    const prior = undo.get(id);
    const unchanged = existing && isDeepStrictEqual(existing.input, input);
    const restored = prior && isDeepStrictEqual(prior.input, input);
    const saved = unchanged ? existing : restored ? prior : undefined;
    if (saved && !recalculate) {
      if (saved.label === label) return saved;
      return { ...saved, label, updatedAt: timestamp };
    }
    return {
      id,
      label,
      input,
      result: calculate(input),
      createdAt: existing?.createdAt ?? saved?.createdAt ?? timestamp,
      updatedAt: timestamp,
    };
  });
  const next = new Map(items.map((item) => [item.id, item]));
  // Retain just one edit's changed/removed results. Undo can revive an older
  // formula without ever trusting a result or timestamp supplied by a client.
  const undoItems =
    current?.items.filter((item) => !isDeepStrictEqual(next.get(item.id)?.input, item.input)) ?? [];
  return {
    name: draft.name,
    client: draft.client,
    location: draft.location,
    date: draft.date || null,
    notes: draft.notes,
    updatedAt,
    items,
    undoItems,
  };
}

function owned(userId: string, id: string) {
  if (!z.uuid().safeParse(id).success) throw new ApiError(404, "PROJECT_NOT_FOUND");
  return and(eq(projects.userId, userId), eq(projects.id, id));
}

async function find(userId: string, id: string) {
  const db = await getDatabase();
  const [row] = await db.select().from(projects).where(owned(userId, id)).limit(1);
  if (!row) throw new ApiError(404, "PROJECT_NOT_FOUND");
  return row;
}

export async function listProjects(userId: string): Promise<ProjectSummary[]> {
  const db = await getDatabase();
  const rows = await db
    .select({
      id: projects.id,
      name: projects.name,
      client: projects.client,
      location: projects.location,
      date: projects.date,
      notes: projects.notes,
      version: projects.version,
      createdAt: projects.createdAt,
      updatedAt: projects.updatedAt,
      itemCount: sql<number>`jsonb_array_length(${projects.items})`.mapWith(Number),
    })
    .from(projects)
    .where(eq(projects.userId, userId))
    .orderBy(desc(projects.updatedAt), desc(projects.id));
  return rows.map((row) => ({ ...header(row), itemCount: row.itemCount }));
}

export async function getProject(userId: string, id: string): Promise<Project> {
  return project(await find(userId, id));
}

export async function createProject(userId: string, draft: Draft): Promise<Project> {
  const db = await getDatabase();
  const data = values(draft);
  const [row] = await db
    .insert(projects)
    .values({ ...data, userId, createdAt: data.updatedAt })
    .returning();
  if (!row) throw new ApiError(500, "INTERNAL_ERROR");
  return project(row);
}

export async function replaceProject(
  userId: string,
  id: string,
  draft: z.output<typeof updateSchema>,
) {
  const db = await getDatabase();
  const existing = await find(userId, id);
  if (existing.version !== draft.version) throw new ApiError(409, "VERSION_CONFLICT");
  const [row] = await db
    .update(projects)
    .set({ ...values(draft, existing), version: draft.version + 1 })
    .where(and(owned(userId, id), eq(projects.version, draft.version)))
    .returning();
  if (!row) throw new ApiError(409, "VERSION_CONFLICT");
  return project(row);
}

export async function deleteProject(userId: string, id: string, version: number) {
  const db = await getDatabase();
  const [deleted] = await db
    .delete(projects)
    .where(and(owned(userId, id), eq(projects.version, version)))
    .returning({ id: projects.id });
  if (!deleted) {
    await find(userId, id);
    throw new ApiError(409, "VERSION_CONFLICT");
  }
}
