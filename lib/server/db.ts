import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { localDataDir, localMode } from "./config";
import * as schema from "./schema";

export type Database = PgDatabase<PgQueryResultHKT, typeof schema>;

interface Connection {
  db: Database;
  close: () => Promise<void>;
}

const shared = globalThis as typeof globalThis & {
  blueSkyDatabase?: Promise<Connection>;
};

const migrationsFolder = join(process.cwd(), "migrations");

/** PGlite owns the entire local database while open, including across CLI calls. */
function claimDirectory(directory: string) {
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const lock = join(directory, "database.pid");
  const claim = () => writeFileSync(lock, String(process.pid), { flag: "wx", mode: 0o600 });
  try {
    claim();
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
    const pid = Number(readFileSync(lock, "utf8"));
    try {
      process.kill(pid, 0);
      throw new Error(
        "Local database is in use. Stop the running server before using a database command.",
      );
    } catch (probeError) {
      if ((probeError as NodeJS.ErrnoException).code !== "ESRCH") throw probeError;
    }
    unlinkSync(lock);
    claim();
  }
  function release() {
    process.off("exit", release);
    unlinkSync(lock);
  }
  process.once("exit", release);
  return release;
}

async function connectLocal(): Promise<Connection> {
  const [{ PGlite }, { drizzle: localDrizzle }, { migrate: localMigrate }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("drizzle-orm/pglite"),
    import("drizzle-orm/pglite/migrator"),
  ]);
  const directory = localDataDir();
  const release = claimDirectory(directory);
  try {
    const client = new PGlite(
      process.env.NODE_ENV === "test" ? "memory://" : join(directory, "postgres"),
    );
    const db = localDrizzle(client, { schema });
    try {
      await localMigrate(db, { migrationsFolder });
    } catch (error) {
      await client.close();
      throw error;
    }
    return {
      db,
      close: async () => {
        await client.close();
        release();
      },
    };
  } catch (error) {
    release();
    throw error;
  }
}

function connectHosted(url: string) {
  const endpoint = new URL(url);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname);
  const client = postgres(url, {
    prepare: false,
    max: 4,
    idle_timeout: 20,
    connect_timeout: 10,
    ssl: loopback && !process.env.VERCEL ? undefined : { rejectUnauthorized: true },
  });
  return { db: drizzle(client, { schema }), close: () => client.end({ timeout: 5 }) };
}

async function connect(): Promise<Connection> {
  if (localMode()) return connectLocal();
  if (!process.env.DATABASE_URL)
    throw new Error("DATABASE_URL is required for hosted deployments.");
  return connectHosted(process.env.DATABASE_URL);
}

/** No database work happens at module evaluation, including during next build. */
export async function getDatabase() {
  shared.blueSkyDatabase ??= connect().catch((error: unknown) => {
    delete shared.blueSkyDatabase;
    throw error;
  });
  return (await shared.blueSkyDatabase).db;
}

export async function closeDatabase() {
  const pending = shared.blueSkyDatabase;
  if (pending) {
    delete shared.blueSkyDatabase;
    await (await pending).close();
  }
}

export async function migrateDatabase() {
  if (localMode()) {
    await getDatabase();
    await closeDatabase();
    return;
  }
  const url = process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL;
  if (!url) throw new Error("Set DATABASE_URL before running hosted migrations.");
  const connection = connectHosted(url);
  try {
    await migrate(connection.db, { migrationsFolder });
  } finally {
    await connection.close();
  }
}
