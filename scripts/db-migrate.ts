import { loadEnvConfig } from "@next/env";
import { migrateDatabase } from "../lib/server/db";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
migrateDatabase()
  .then(() => console.info("Applied database migrations."))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : "Migration failed.");
    process.exitCode = 1;
  });
