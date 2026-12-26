import "@/styles/estimate.css";
import "@/styles/projects.css";
import "@/styles/print.css";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { viewer } from "@/lib/viewer";
import { getProject } from "@/lib/server/projects";
import { ApiError } from "@/lib/server/http";
import { pageMeta, type PageProps } from "@/lib/site";
import { Link } from "@/i18n/navigation";
import { GuestProjects } from "@/components/projects/guest";
import { Button } from "@/components/ui/button";
import Workspace from "@/components/projects/workspace";

export async function generateMetadata({ params }: PageProps) {
  return pageMeta((await params).locale, "nav.projects", "/projects", false);
}
export default async function ProjectPage({
  params,
}: {
  params: Promise<{ locale: "ar" | "en"; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const user = await viewer();
  if (!user) return <GuestProjects />;
  const t = await getTranslations();
  const project = await getProject(user.id, id).catch((e) => {
    if (e instanceof ApiError && e.status === 404) return null;
    throw e;
  });
  if (!project)
    return (
      <div className="shell page empty">
        <h1>{t("projects.missing")}</h1>
        <p>{t("projects.missingHint")}</p>
        <Button asChild>
          <Link href="/projects">{t("projects.back")}</Link>
        </Button>
      </div>
    );
  return <Workspace key={project.id} original={project} />;
}
