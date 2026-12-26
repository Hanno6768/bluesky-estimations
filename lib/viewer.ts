import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { getSession } from "@/lib/server/session";
import type { Locale } from "@/i18n/routing";

export type Viewer = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "user";
  locale: Locale;
};
export const viewer = cache(async (): Promise<Viewer | null> => {
  const session = await getSession(new Headers(await headers()));
  if (!session) return null;
  const { id, name, email, role, locale } = session.user;
  return {
    id,
    name,
    email,
    role: role === "admin" ? "admin" : "user",
    locale: locale === "ar" ? "ar" : "en",
  };
});
