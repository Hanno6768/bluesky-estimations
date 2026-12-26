import { loadEnvConfig } from "@next/env";
import { z } from "zod";
import { grantAdminByEmail } from "../lib/server/admin";
import { closeDatabase } from "../lib/server/db";
import { ApiError } from "../lib/server/http";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

async function main() {
  const email = z.email().safeParse(process.argv[2]);
  if (!email.success) throw new Error("Usage: pnpm admin:grant verified@example.com");
  await grantAdminByEmail(email.data);
  console.info("Granted administrator access. Sign in again to continue.");
}

main()
  .catch((error: unknown) => {
    const message =
      error instanceof ApiError || !process.argv[2]
        ? (error as Error).message
        : "Check the address and database configuration.";
    console.error("Administrator grant failed.", message);
    process.exitCode = 1;
  })
  .finally(closeDatabase);
