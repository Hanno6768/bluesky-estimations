import "@/styles/accounts.css";
import { setRequestLocale } from "next-intl/server";
import { pageMeta, type PageProps } from "@/lib/site";
import Settings from "@/components/accounts/settings";
export async function generateMetadata({ params }: PageProps) {
  return pageMeta((await params).locale, "settings.title", "/settings", false);
}
export default async function SettingsPage({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <Settings />;
}
