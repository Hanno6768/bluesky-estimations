import "@/styles/estimate.css";
import "@/styles/projects.css";
import "@/styles/print.css";
import { setRequestLocale } from "next-intl/server";
import { viewer } from "@/lib/viewer";
import { pageMeta, type PageProps } from "@/lib/site";
import { listProjects } from "@/lib/server/projects";
import { GuestProjects } from "@/components/projects/guest";
import ProjectList from "@/components/projects/list";
export async function generateMetadata({ params }: PageProps) {
  return pageMeta((await params).locale, "nav.projects", "/projects", false);
}
export default async function Projects({
  params,
  searchParams,
}: PageProps & { searchParams: Promise<{ new?: string }> }) {
  setRequestLocale((await params).locale);
  const user = await viewer();
  const creating = (await searchParams).new === "1";
  if (!user) return <GuestProjects create={creating} />;
  const data = await listProjects(user.id);
  return <ProjectList projects={data} create={creating} />;
}
