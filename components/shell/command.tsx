"use client";
import { useState, useEffect } from "react";
import { Command as Cmd } from "cmdk";
import { useTranslations } from "next-intl";
import { Dialog } from "@/components/ui/dialog";
import { Glyph } from "@/components/ui/glyph";
import { useApp } from "./provider";
import { MODULES } from "@/lib/calc/constants";
import { allowNavigation, request } from "@/lib/client";
import type { ProjectSummary } from "@/lib/contracts/projects";
import { useRouter } from "@/i18n/navigation";
export default function Command() {
  const { show, user } = useApp(),
    t = useTranslations(),
    router = useRouter();
  const [projects, set] = useState<ProjectSummary[]>([]);
  useEffect(() => {
    if (!user) return;
    const ctrl = new AbortController();
    request<{ projects: ProjectSummary[] }>("/api/projects", "GET", undefined, ctrl.signal)
      .then(({ projects }) => set(projects))
      .catch(() => {});
    return () => ctrl.abort();
  }, [user]);
  function go(path: string) {
    if (!allowNavigation()) return;
    show(null);
    router.push(path);
  }
  const pages = [
    ["/", "home"],
    ["/projects", "projects"],
    ["/settings", "settings"],
    ...(user?.role === "admin" ? [["/admin", "admin"]] : []),
  ];
  return (
    <Dialog
      open
      title={t("nav.search")}
      onOpenChange={() => show(null)}
      className="command"
      hiddenTitle
      hideClose
    >
      <Cmd label={t("nav.search")} loop>
        <div className="command-search">
          <Glyph name="search" />
          <Cmd.Input autoFocus placeholder={t("nav.search")} />
          <button aria-label={t("common.close")} onClick={() => show(null)}>
            <Glyph name="close" />
          </button>
        </div>
        <Cmd.List>
          <Cmd.Empty>{t("nav.empty")}</Cmd.Empty>
          <Cmd.Group heading={t("nav.tools")}>
            {MODULES.map((k) => (
              <Cmd.Item
                key={k}
                value={"trade-" + k}
                keywords={[t("modules." + k)]}
                onSelect={() => go("/quick?module=" + k)}
              >
                {t("modules." + k)}
                <Glyph name="arrow" />
              </Cmd.Item>
            ))}
          </Cmd.Group>
          <Cmd.Group heading={t("nav.navigate")}>
            {pages.map(([href, k]) => (
              <Cmd.Item key={k} onSelect={() => go(href)}>
                {t("nav." + k)}
              </Cmd.Item>
            ))}
          </Cmd.Group>
          {projects.length > 0 && (
            <Cmd.Group heading={t("nav.projects")}>
              {projects.map((p) => (
                <Cmd.Item
                  key={p.id}
                  value={p.id}
                  keywords={[p.name, p.client, p.location]}
                  onSelect={() => go("/projects/" + p.id)}
                >
                  <bdi>{p.name}</bdi>
                </Cmd.Item>
              ))}
            </Cmd.Group>
          )}
        </Cmd.List>
      </Cmd>
    </Dialog>
  );
}
