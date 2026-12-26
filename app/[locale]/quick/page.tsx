import "@/styles/estimate.css";
import "@/styles/print.css";
import { setRequestLocale } from "next-intl/server";
import Quick from "@/components/estimate/quick";
import { pageMeta, type PageProps } from "@/lib/site";
export async function generateMetadata({ params }: PageProps) {
  return pageMeta((await params).locale, "nav.quick", "/quick");
}
export default async function QuickPage({ params }: PageProps) {
  setRequestLocale((await params).locale);
  return <Quick />;
}
