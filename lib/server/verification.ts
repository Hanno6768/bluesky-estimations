import { eq } from "drizzle-orm";
import type { Database } from "./db";
import { verification } from "./schema";

/** Better Auth stores the user ID as the value of reset and deletion tokens. */
export async function clearAccountChallenges(db: Database, userId: string) {
  await db.delete(verification).where(eq(verification.value, userId));
}
