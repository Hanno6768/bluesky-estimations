import { randomBytes, randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadEnvConfig } from "@next/env";
import { hashPassword } from "better-auth/crypto";
import { localDataDir, localMode } from "../lib/server/config";
import { closeDatabase, getDatabase } from "../lib/server/db";
import { account, adminEvents, user } from "../lib/server/schema";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

async function main() {
  if (!localMode()) {
    throw new Error(
      "Bootstrap is restricted to local PGlite. Use admin:grant for a verified account.",
    );
  }
  const db = await getDatabase();
  const path = join(localDataDir(), "admin.json");
  const id = randomUUID();
  const email = `admin-${randomBytes(6).toString("hex")}@bluesky.test`;
  const password = randomBytes(32).toString("base64url");
  const hash = await hashPassword(password);
  await db.transaction(async (tx) => {
    await tx
      .insert(user)
      .values({ id, email, name: "Local Administrator", emailVerified: true, role: "admin" });
    await tx.insert(account).values({
      id: randomUUID(),
      userId: id,
      providerId: "credential",
      accountId: id,
      password: hash,
    });
    await tx.insert(adminEvents).values({ targetId: id, action: "grant-admin" });
    // Refuse to overwrite earlier credentials. A failed write rolls back the account.
    await writeFile(path, JSON.stringify({ email, password }, null, 2) + "\n", {
      flag: "wx",
      mode: 0o600,
    });
  });
  console.info("Created the local administrator. Credentials are in", path);
}

main()
  .catch((error: unknown) => {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") {
      console.error("The local admin credentials file already exists. No changes made.");
    } else {
      console.error(
        error instanceof Error ? error.message : "Could not provision the local administrator.",
      );
    }
    process.exitCode = 1;
  })
  .finally(closeDatabase);
