import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware, getSessionFromCtx } from "better-auth/api";
import { z } from "zod";
import { requiredText } from "@/lib/contracts/text";
import { isLastAdmin } from "./admin";
import { appOrigin, authSecret, googleEnabled } from "./config";
import { getDatabase } from "./db";
import { sendMail } from "./mail";
import * as schema from "./schema";
import { clearAccountChallenges } from "./verification";

const profile = z.strictObject({
  name: requiredText(80),
  locale: z.enum(["en", "ar"]).optional(),
});
const signup = profile.extend({
  email: z.email().max(254),
  // Better Auth applies the password length policy before hashing.
  password: z.string(),
  callbackURL: z.string().optional(),
  rememberMe: z.boolean().optional(),
});
const update = profile
  .partial()
  .refine((data) => data.name !== undefined || data.locale !== undefined);

async function createAuth() {
  const origin = appOrigin();
  const db = await getDatabase();
  async function checkDeletion(user: { id: string }) {
    if (await isLastAdmin(db, user.id)) {
      throw new APIError("FORBIDDEN", {
        code: "LAST_ADMIN",
        message: "An active administrator is required.",
      });
    }
  }
  return betterAuth({
    appName: "Blue Sky Engineering Inc.",
    logger: { level: "error", disabled: process.env.NODE_ENV === "test" },
    baseURL: origin,
    secret: authSecret(),
    trustedOrigins: [origin],
    database: drizzleAdapter(db, { provider: "pg", schema, transaction: true }),
    advanced: {
      useSecureCookies: origin.startsWith("https:"),
      // Better Auth normally skips the origin check in its test environment.
      // Keep the same callback checks in all environments.
      disableOriginCheck: false,
      disableCSRFCheck: false,
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax" },
      ipAddress: { ipAddressHeaders: process.env.VERCEL ? ["x-vercel-forwarded-for"] : [] },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      freshAge: 60 * 15,
      cookieCache: { enabled: false },
    },
    account: {
      encryptOAuthTokens: true,
      accountLinking: { enabled: false },
    },
    verification: { storeIdentifier: "hashed" },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
      requireEmailVerification: true,
      resetPasswordTokenExpiresIn: 30 * 60,
      revokeSessionsOnPasswordReset: true,
      onPasswordReset: ({ user }) => clearAccountChallenges(db, user.id),
      sendResetPassword: ({ user, url }) => sendMail("reset", user, url),
    },
    emailVerification: {
      expiresIn: 60 * 60,
      sendOnSignUp: true,
      sendOnSignIn: false,
      autoSignInAfterVerification: true,
      sendVerificationEmail: ({ user, url }) => sendMail("verify", user, url),
    },
    socialProviders: googleEnabled()
      ? {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID!,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            prompt: "select_account",
          },
        }
      : {},
    user: {
      additionalFields: {
        locale: { type: ["en", "ar"], defaultValue: "en", required: false },
        role: { type: ["user", "admin"], defaultValue: "user", input: false },
        suspended: { type: "boolean", defaultValue: false, input: false },
      },
      deleteUser: {
        enabled: true,
        deleteTokenExpiresIn: 15 * 60,
        sendDeleteAccountVerification: ({ user, url }) => sendMail("delete", user, url),
        beforeDelete: checkDeletion,
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session, context) => {
            const person = await context?.context.internalAdapter.findUserById(session.userId);
            if (!person?.emailVerified || ("suspended" in person && person.suspended)) {
              throw new APIError("FORBIDDEN", {
                code: person?.emailVerified ? "ACCOUNT_SUSPENDED" : "EMAIL_NOT_VERIFIED",
                message: "This account cannot sign in.",
              });
            }
          },
        },
      },
    },
    hooks: {
      before: createAuthMiddleware(async (context) => {
        // Check before the email task is queued, then again on confirmation.
        if (context.path === "/delete-user") {
          const active = await getSessionFromCtx(context, { disableCookieCache: true });
          if (active) await checkDeletion(active.user);
        }
        if (context.path === "/sign-up/email" || context.path === "/update-user") {
          const schema = context.path === "/sign-up/email" ? signup : update;
          const parsed = schema.safeParse(context.body);
          if (!parsed.success) {
            const field = parsed.error.issues[0]?.path[0];
            throw new APIError("BAD_REQUEST", {
              code:
                field === "name"
                  ? "INVALID_NAME"
                  : field === "locale"
                    ? "INVALID_LOCALE"
                    : "INVALID_INPUT",
              message: "Invalid account fields.",
            });
          }
          if (parsed.data.name !== undefined) context.body.name = parsed.data.name;
        }
        if (context.path === "/change-password") context.body.revokeOtherSessions = true;
      }),
      after: createAuthMiddleware(async (context) => {
        // A successful password change rotates the current session. A failed
        // attempt must leave the legitimate owner's recovery links intact.
        const rotated = context.context.newSession;
        if (context.path === "/change-password" && rotated) {
          await clearAccountChallenges(db, rotated.user.id);
        }
      }),
    },
    // The route also uses shared, atomic PostgreSQL counters across instances.
    rateLimit: {
      enabled: true,
      window: 60,
      max: 180,
      customRules: {
        "/sign-in/email": { max: 20, window: 60 },
        "/sign-up/email": { max: 10, window: 60 },
        "/request-password-reset": { max: 6, window: 60 },
        "/send-verification-email": { max: 6, window: 60 },
      },
    },
    telemetry: { enabled: false },
  });
}

export type Auth = Awaited<ReturnType<typeof createAuth>>;

let current: Promise<Auth> | undefined;
export function getAuth() {
  current ??= createAuth().catch((error: unknown) => {
    current = undefined;
    throw error;
  });
  return current;
}
