"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Segments, SelectField } from "@/components/ui/forms";
import { Glyph } from "@/components/ui/glyph";
import { type Theme, useApp, preference } from "@/components/shell/provider";
import { Link, useRouter } from "@/i18n/navigation";
import { locales, type Locale } from "@/i18n/routing";
import { request } from "@/lib/client";
import { authError, profileSchema, changeSchema } from "@/lib/accounts";
import type { Viewer } from "@/lib/viewer";
import type { DigitSystem } from "@/lib/calc";
import { PasswordInput } from "./password";

const optionList = <T extends string>(list: readonly T[], label: (key: T) => string) =>
  list.map((value) => ({ value, label: label(value) }));
function Profile({ person }: { person: Viewer }) {
  const t = useTranslations(),
    router = useRouter(),
    { online } = useApp();
  const {
    register,
    control,
    setValue,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    defaultValues: { name: person.name, locale: person.locale },
    resolver: zodResolver(profileSchema),
  });
  const preferred = useWatch({ name: "locale", control });
  const submit = handleSubmit(async (data) => {
    try {
      await request("/api/auth/update-user", "POST", data);
      toast.success(t("settings.saved"));
      router.refresh();
    } catch (e) {
      setError("root", { message: t(authError(e)) });
    }
  });
  return (
    <form method="post" onSubmit={submit} noValidate className="panel settings-panel">
      <h2>{t("settings.profile")}</h2>
      <p className="caption">
        <bdi>{person.email}</bdi>
      </p>
      <Field
        id="profile-name"
        label={t("auth.name")}
        error={errors.name ? t("validation." + errors.name.message, { max: 80 }) : undefined}
      >
        <input
          defaultValue={person.name}
          id="profile-name"
          aria-describedby={errors.name ? "profile-name-help" : undefined}
          {...register("name")}
          dir="auto"
          className="control"
          autoComplete="name"
          maxLength={80}
          required
          aria-invalid={!!errors.name}
        />
      </Field>
      <SelectField
        label={t("settings.preferred")}
        value={preferred}
        options={optionList(locales, (k) => t("settings." + k))}
        onChange={(v) => setValue("locale", v, { shouldDirty: true })}
        id="profile-locale"
      />
      {errors.root && (
        <p role="alert" className="error-text">
          {errors.root.message}
        </p>
      )}
      <div>
        <Button type="submit" disabled={isSubmitting || !online || !isDirty}>
          {t("settings.saveProfile")}
        </Button>
      </div>
    </form>
  );
}
function Security() {
  const t = useTranslations(),
    locale = useLocale(),
    { online } = useApp();
  const [confirm, set] = useState(false),
    [deleting, busy] = useState(false),
    [sent, done] = useState(false);
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(changeSchema) });
  const submit = handleSubmit(async (data) => {
    try {
      await request("/api/auth/change-password", "POST", {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        revokeOtherSessions: true,
      });
      reset();
      toast.success(t("settings.passwordChanged"));
    } catch (error) {
      setError("root", { message: t(authError(error)) });
    }
  });
  async function remove() {
    busy(true);
    try {
      await request("/api/auth/delete-user", "POST", {
        callbackURL: location.origin + "/" + locale,
      });
      done(true);
      set(false);
    } catch (e) {
      toast.error(t(authError(e)));
    } finally {
      busy(false);
    }
  }
  return (
    <section className="panel settings-panel security">
      <h2>{t("settings.security")}</h2>
      <form method="post" noValidate onSubmit={submit} className="stack">
        <PasswordInput
          id="current-password"
          label={t("settings.current")}
          {...register("currentPassword")}
          autoComplete="current-password"
          error={errors.currentPassword ? t("validation.requiredText") : undefined}
        />
        <PasswordInput
          id="new-password"
          label={t("settings.newPassword")}
          {...register("newPassword")}
          autoComplete="new-password"
          maxLength={128}
          error={errors.newPassword ? t("validation.password") : undefined}
        />
        <PasswordInput
          id="confirm-password"
          label={t("auth.confirm")}
          {...register("confirm")}
          autoComplete="new-password"
          maxLength={128}
          error={errors.confirm ? t("validation.match") : undefined}
        />
        <p className="caption">
          {t("settings.passwordless")}{" "}
          <Link className="text-link" href="/auth/forgot-password">
            {t("auth.reset")}
          </Link>
        </p>
        {errors.root && (
          <p role="alert" className="error-text">
            {errors.root.message}
          </p>
        )}
        <div>
          <Button type="submit" variant="secondary" disabled={isSubmitting || !online}>
            {t("settings.change")}
          </Button>
        </div>
      </form>
      <hr />
      <div>
        {sent ? (
          <p role="status" className="note">
            {t("settings.deleteSent")}
          </p>
        ) : (
          <Button
            variant="link"
            className="destructive"
            disabled={!online}
            onClick={() => set(true)}
          >
            {t("settings.delete")}
          </Button>
        )}
      </div>
      {confirm && (
        <Dialog
          open
          title={t("settings.deleteTitle")}
          description={t("settings.deleteWarning")}
          onOpenChange={(v) => {
            if (!deleting) set(v);
          }}
        >
          <div className="dialog-actions">
            <Button variant="secondary" disabled={deleting} onClick={() => set(false)}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" disabled={deleting} onClick={remove}>
              {t("settings.deleteConfirm")}
            </Button>
          </div>
        </Dialog>
      )}
    </section>
  );
}
export default function Settings() {
  const t = useTranslations(),
    locale = useLocale(),
    router = useRouter();
  const { theme, setTheme, digits, setDigits, user } = useApp();
  function setLocale(value: Locale) {
    preference("LOCALE", value);
    router.replace("/settings", { locale: value });
  }
  return (
    <div className="shell page settings">
      <h1 className="page-head">{t("settings.title")}</h1>
      <div className="settings-grid">
        <div className="stack">
          <section className="panel settings-panel">
            <h2>{t("settings.preferences")}</h2>
            <Segments
              label={t("settings.language")}
              value={locale}
              options={optionList(locales, (key) => t("settings." + key))}
              onChange={setLocale}
            />
            <Segments<Theme>
              label={t("settings.theme")}
              value={theme}
              options={optionList(["light", "dark", "system"] as const, (k) => t("settings." + k))}
              onChange={setTheme}
            />
            <Segments<DigitSystem>
              label={t("settings.digits")}
              value={digits}
              options={optionList(["latn", "arab"] as const, (k) => t("settings." + k))}
              onChange={setDigits}
            />
            <p className="caption">{t("settings.device")}</p>
          </section>
          {user && <Profile key={user.name + user.locale} person={user} />}
        </div>
        {user ? (
          <Security />
        ) : (
          <section className="panel settings-panel">
            <h2>{t("nav.account")}</h2>
            <p className="caption">{t("settings.guest")}</p>
            <div className="h-group">
              <Button asChild>
                <Link href="/auth/sign-in">
                  {t("nav.signIn")}
                  <Glyph name="arrow" />
                </Link>
              </Button>
              <Button variant="secondary" asChild>
                <Link href="/auth/sign-up">{t("nav.signUp")}</Link>
              </Button>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
