import "@/styles/accounts.css";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { viewer } from "@/lib/viewer";
import { pageMeta, type PageProps } from "@/lib/site";
import Admin from "@/components/accounts/admin";
export async function generateMetadata({ params }: PageProps) {
  return pageMeta((await params).locale, "admin.title", "/admin", false);
}
export default async function AdminPage({ params }: PageProps) {
  setRequestLocale((await params).locale);
  if ((await viewer())?.role !== "admin") notFound();
  return <Admin />;
}
