"use client";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Link, useRouter } from "@/i18n/navigation";
import { remember, recall, request, RequestError } from "@/lib/client";
import { localizedNumber } from "@/lib/calc/numerals";
import { authError, authSteps, credentialsSchema, type AuthStep } from "@/lib/accounts";
import { Button } from "../ui/button";
import { Field } from "../ui/forms";
import { Glyph } from "../ui/glyph";
import { PasswordInput } from "./password";
import { useApp } from "../shell/provider";

const actions = {
  "sign-in": "nav.signIn",
  "sign-up": "nav.signUp",
  "forgot-password": "auth.sendReset",
  "reset-password": "auth.reset",
  "verify-email": "auth.resend",
};
function GoogleMark() {
  return (
    <svg aria-hidden width="19" height="19" viewBox="0 0 24 24">
      <path
        fill="#4285f4"
        d="M22.6 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.95a5.12 5.12 0 0 1-2.21 3.36v2.77h3.58c2.1-1.93 3.28-4.8 3.28-8.14"
      />
      <path
        fill="#34a853"
        d="M12 23c2.97 0 5.46-.98 7.32-2.61l-3.58-2.77c-.99.66-2.23 1.05-3.74 1.05-2.87 0-5.3-1.93-6.17-4.54H2.14v2.84A11 11 0 0 0 12 23"
      />
      <path fill="#fbbc05" d="M5.83 14.13a6.63 6.63 0 0 1 0-4.26V7.03H2.14a11 11 0 0 0 0 9.94z" />
      <path
        fill="#ea4335"
        d="M12 5.33c1.62 0 3.07.55 4.21 1.64l3.16-3.16A10.58 10.58 0 0 0 12 1a11 11 0 0 0-9.86 6.03l3.69 2.84C6.7 7.26 9.13 5.33 12 5.33"
      />
    </svg>
  );
}
type Props = { step: AuthStep; google: boolean; localMail: boolean };
export default function AuthForm({ step, google, localMail }: Props) {
  const t = useTranslations(),
    locale = useLocale(),
    search = useSearchParams(),
    router = useRouter(),
    { online, digits } = useApp();
  const [retryAt, setRetryAt] = useState<Date>();
  const [sent, setSent] = useState(false),
    [working, setWorking] = useState(false);
  const from = search.get("from");
  const suffix = from === "quick" || from === "new" || from === "projects" ? "?from=" + from : "";
  const target = "/" + locale + "/projects" + (from === "new" ? "?new=1" : "");
  const isVerify = step === "verify-email",
    isSignUp = step === "sign-up",
    isLogin = step === "sign-in",
    isReset = step === "reset-password";
  const entry = isLogin || isSignUp;
  const {
    register,
    handleSubmit,
    setValue,
    resetField,
    setError,
    formState: { errors, isSubmitting, isReady },
  } = useForm({
    resolver: zodResolver(credentialsSchema(step)),
    defaultValues: { name: "", email: "", password: "", confirm: "" },
    mode: "onTouched",
  });
  useEffect(() => {
    const saved = recall("email");
    if (isVerify && saved) setValue("email", saved);
  }, [setValue, isVerify]);
  const err = (name: "name" | "email" | "password" | "confirm") =>
    errors[name]?.message ? t("validation." + errors[name].message, { max: 80 }) : undefined;
  const problem = errors.root?.message;
  const token = search.get("token");
  const busy = isSubmitting || working;
  function failure(e: unknown) {
    setRetryAt(e instanceof RequestError ? e.retryAt : undefined);
    setError("root", { message: authError(e) });
  }
  async function social() {
    setWorking(true);
    try {
      const result = await request<{ url: string }>("/api/auth/sign-in/social", "POST", {
        provider: "google",
        callbackURL: location.origin + target,
        errorCallbackURL: location.origin + "/" + locale + "/auth/sign-in?error=oauth",
        disableRedirect: true,
      });
      const url = new URL(result.url);
      if (url.origin !== "https://accounts.google.com") throw new Error("Invalid provider");
      location.assign(url.href);
    } catch (e) {
      failure(e);
      setWorking(false);
    }
  }
  const submit = handleSubmit(async ({ name, email, password }) => {
    const callbackURL = location.origin + target;
    if (!isReset) remember("email", email);
    try {
      if (isLogin) {
        await request("/api/auth/sign-in/email", "POST", { email, password, callbackURL });
        remember("email", null);
        location.assign(new URL(target, location.origin));
        return;
      }
      if (isSignUp) {
        await request("/api/auth/sign-up/email", "POST", {
          name,
          email,
          password,
          locale,
          callbackURL,
        });
        resetField("password");
        resetField("confirm");
        router.push("/auth/verify-email" + suffix);
        return;
      }
      if (isReset) {
        await request("/api/auth/reset-password", "POST", { token, newPassword: password });
        resetField("password");
        resetField("confirm");
        remember("email", null);
        router.replace("/auth/sign-in?changed=1");
        return;
      }
      if (isVerify)
        await request("/api/auth/send-verification-email", "POST", { email, callbackURL });
      else
        await request("/api/auth/request-password-reset", "POST", {
          email,
          redirectTo: location.origin + "/" + locale + "/auth/reset-password",
        });
      setSent(true);
    } catch (e) {
      failure(e);
    }
  });
  const badToken = isReset && (!token || search.has("error"));
  return (
    <section className="auth-form" aria-labelledby="auth-title">
      <h1 id="auth-title" className="auth-title">
        {t("auth." + authSteps[step])}
      </h1>
      <p className="lead">{t("auth." + authSteps[step] + "Hint")}</p>
      {localMail && (isVerify || step === "forgot-password") && (
        <p className="note">
          {t.rich("auth.developmentMail", { folder: (path) => <bdi dir="ltr">{path}</bdi> })}
        </p>
      )}
      {from === "quick" && entry && <p className="note">{t("auth.unsaved")}</p>}
      {isLogin && search.get("changed") === "1" && (
        <p role="status" className="note">
          {t("auth.changed")}
        </p>
      )}
      {isLogin && search.has("error") && (
        <p role="alert" className="error-text">
          {t("auth.error")}
        </p>
      )}
      {badToken ? (
        <div className="stack">
          <p role="alert" className="error-text">
            {t("auth.invalidLink")}
          </p>
          <Button asChild>
            <Link href="/auth/forgot-password">{t("auth.sendReset")}</Link>
          </Button>
        </div>
      ) : (
        <>
          {entry && google && (
            <>
              <Button
                variant="secondary"
                className="google"
                disabled={busy || !online}
                onClick={social}
              >
                <GoogleMark />
                {t("auth.google")}
              </Button>
              <div className="divider">{t("auth.or")}</div>
            </>
          )}
          <form method="post" className="stack" aria-busy={!isReady} onSubmit={submit} noValidate>
            {isSignUp && (
              <Field label={t("auth.name")} id="auth-name" error={err("name")}>
                <input
                  id="auth-name"
                  className="control"
                  {...register("name")}
                  autoComplete="name"
                  maxLength={80}
                  required
                  dir="auto"
                  aria-invalid={!!errors.name}
                  aria-describedby={errors.name ? "auth-name-help" : undefined}
                />
              </Field>
            )}
            {!isReset && (
              <Field label={t("auth.email")} id="auth-email" error={err("email")}>
                <input
                  type="email"
                  disabled={isVerify && !isReady}
                  id="auth-email"
                  dir="ltr"
                  className="control"
                  {...register("email")}
                  autoComplete="email"
                  maxLength={254}
                  required
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "auth-email-help" : undefined}
                />
              </Field>
            )}
            {(isLogin || isSignUp || isReset) && (
              <PasswordInput
                id="auth-password"
                label={t("auth.password")}
                {...register("password")}
                autoComplete={isLogin ? "current-password" : "new-password"}
                maxLength={128}
                error={err("password")}
                hint={isSignUp ? t("validation.password") : undefined}
              />
            )}
            {(isSignUp || isReset) && (
              <PasswordInput
                id="auth-confirm"
                label={t("auth.confirm")}
                {...register("confirm")}
                autoComplete="new-password"
                maxLength={128}
                error={err("confirm")}
              />
            )}
            {isLogin && (
              <Link className="auth-forgot" href="/auth/forgot-password">
                {t("auth.forgot")}
              </Link>
            )}
            {problem && (
              <div role="alert" className="error-text">
                {t(problem)}{" "}
                {problem === "common.rate" &&
                  retryAt &&
                  t("common.retryAt", {
                    time: [retryAt.getHours(), retryAt.getMinutes(), retryAt.getSeconds()]
                      .map((part) =>
                        localizedNumber(part, locale, digits, { minimumIntegerDigits: 2 }),
                      )
                      .join(":"),
                  })}
                {problem === "auth.unverified" && (
                  <Link className="text-link" href={"/auth/verify-email" + suffix}>
                    {t("auth.resend")}
                  </Link>
                )}
              </div>
            )}
            {sent && (
              <p role="status" className="note">
                {t("auth.sent")}
              </p>
            )}
            <Button type="submit" size="large" disabled={busy || !online}>
              {t(busy ? "auth.signing" : actions[step])}
              <Glyph name="arrow" width={18} />
            </Button>
          </form>
        </>
      )}
      <div className="auth-more">
        {entry ? (
          <>
            {t(isLogin ? "auth.noAccount" : "auth.haveAccount")}{" "}
            <Link
              className="text-link"
              href={"/auth/" + (isLogin ? "sign-up" : "sign-in") + suffix}
            >
              {t(isLogin ? "nav.signUp" : "nav.signIn")}
            </Link>
          </>
        ) : (
          <Link className="text-link" href={"/auth/sign-in" + suffix}>
            {t("auth.back")}
          </Link>
        )}
      </div>
    </section>
  );
}
