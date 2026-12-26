import { getSessionCookie } from "better-auth/cookies";
import { getAuth } from "./auth";
import { ApiError } from "./http";

export async function getSession(headers: Headers) {
  if (!getSessionCookie(headers)) return null;
  const auth = await getAuth();
  const session = await auth.api.getSession({ headers, query: { disableCookieCache: true } });
  if (!session?.user.emailVerified || session.user.suspended) return null;
  return session;
}

export async function requireSession(headers: Headers) {
  const session = await getSession(headers);
  if (!session) throw new ApiError(401, "UNAUTHORIZED");
  return session;
}

export async function requireAdmin(headers: Headers) {
  const { user, session } = await requireSession(headers);
  if (user.role !== "admin") throw new ApiError(403, "FORBIDDEN");
  return { userId: user.id, sessionId: session.id };
}
