import { z } from "zod";
import { requiredText } from "./contracts/text";
import { RequestError } from "./client";
export const authSteps = {
  "sign-in": "signIn",
  "sign-up": "signUp",
  "forgot-password": "forgotPassword",
  "reset-password": "resetPassword",
  "verify-email": "verifyEmail",
} as const;
export type AuthStep = keyof typeof authSteps;
export const password = z.string().min(12, "password").max(128, "password");
export const email = z.string().trim().pipe(z.email("email").max(254, "email"));
export const profileName = requiredText(80);
export const profileSchema = z.object({ name: profileName, locale: z.enum(["en", "ar"]) });
export const changeSchema = z
  .object({
    currentPassword: z.string().min(1, "requiredText"),
    newPassword: password,
    confirm: z.string(),
  })
  .refine((d) => d.newPassword === d.confirm, { message: "match", path: ["confirm"] });
export function credentialsSchema(step: AuthStep) {
  return z
    .object({
      name: step === "sign-up" ? profileName : z.string(),
      email: step === "reset-password" ? z.string() : email,
      password:
        step === "sign-up" || step === "reset-password"
          ? password
          : step === "sign-in"
            ? z.string().min(1, "requiredText")
            : z.string(),
      confirm: z.string(),
    })
    .refine(
      (values) =>
        (step !== "reset-password" && step !== "sign-up") || values.password === values.confirm,
      { message: "match", path: ["confirm"] },
    );
}
export function authError(error: unknown) {
  if (!(error instanceof RequestError)) return "common.network";
  if (error.status === 429) return "common.rate";
  switch (error.code) {
    case "INVALID_EMAIL_OR_PASSWORD":
    case "INVALID_CREDENTIALS":
      return "auth.invalid";
    case "INVALID_PASSWORD":
      return "settings.wrongPassword";
    case "EMAIL_NOT_VERIFIED":
      return "auth.unverified";
    case "INVALID_TOKEN":
    case "TOKEN_EXPIRED":
      return "auth.invalidLink";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "auth.taken";
    case "LAST_ADMIN":
      return "settings.lastAdmin";
    case "ACCOUNT_SUSPENDED":
      return "auth.suspended";
    case "PASSWORD_TOO_SHORT":
    case "PASSWORD_TOO_LONG":
      return "validation.password";
    default:
      return error.status === 401 ? "common.session" : "auth.error";
  }
}
