import "@/styles/accounts.css";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { authSteps, type AuthStep } from "@/lib/accounts";
import { googleEnabled, localMode } from "@/lib/server/config";
import { pageMeta } from "@/lib/site";
import Image from "next/image";
import { Brand } from "@/components/shell/brand";
import { LanguageSwitch } from "@/components/shell/header";
import { ThemeToggle } from "@/components/shell/theme-toggle";
import AuthForm from "@/components/accounts/auth-form";
import type { Locale } from "@/i18n/routing";
type Props = { params: Promise<{ locale: Locale; step: string }> };
function isStep(value: string): value is AuthStep {
  return Object.hasOwn(authSteps, value);
}
export async function generateMetadata({ params }: Props) {
  const { locale, step } = await params;
  if (!isStep(step)) return {};
  return pageMeta(locale, "auth." + authSteps[step], "/auth/" + step, false);
}
export default async function AuthPage({ params }: Props) {
  const { step, locale } = await params;
  if (!isStep(step)) notFound();
  setRequestLocale(locale);
  return (
    <div className="auth-page">
      <div className="auth-content">
        <div className="auth-entry">
          <Brand />
          <AuthForm
            step={step}
            key={step}
            google={googleEnabled()}
            localMail={localMode() && !process.env.LOCAL_DATA_DIR}
          />
          <div className="auth-preferences preferences">
            <LanguageSwitch />
            <ThemeToggle />
          </div>
        </div>
      </div>
      <div className="auth-art" aria-hidden="true">
        <picture className="auth-picture">
          <source
            media="(max-width: 51rem)"
            srcSet={step === "sign-up" ? "/art/riverfront.svg" : "/art/entrance.svg"}
            width={1000}
            height={430}
          />
          <Image
            src="/art/courtyard.svg"
            loading="eager"
            width={800}
            height={515}
            className="courtyard"
            alt=""
            unoptimized
          />
        </picture>
      </div>
    </div>
  );
}
