"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link, useRouter } from "@/i18n/navigation";
import { useApp } from "@/components/shell/provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Glyph } from "@/components/ui/glyph";
import { Menu, MenuItem } from "@/components/ui/menu";
import { SelectField } from "@/components/ui/forms";
import { type ProjectSummary } from "@/lib/contracts/projects";
import { dateLabel } from "@/lib/presentation";
import { createProject } from "@/lib/project-client";
import { errorKey, request } from "@/lib/client";
import { offerCalculation, offeredCalculation } from "@/lib/guest";
import type { CalcInput } from "@/lib/calc";
import { localizedNumber } from "@/lib/calc/numerals";
import { DetailsDialog } from "./details-dialog";
import SaveDialog from "./save-dialog";
import { TradeArt } from "../illustrations/site";

export default function ProjectList({
  projects,
  create,
}: {
  projects: ProjectSummary[];
  create: boolean;
}) {
  const locale = useLocale(),
    t = useTranslations(),
    router = useRouter(),
    { digits, online } = useApp();
  const [query, setQuery] = useState(""),
    [sort, setSort] = useState("recent");
  const [newProject, setNew] = useState(create),
    [removing, setRemoving] = useState<ProjectSummary | null>(null);
  const [pending, setPending] = useState<string[]>([]);
  const [offer, setOffer] = useState<CalcInput | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setOffer(offeredCalculation()), 0);
    return () => window.clearTimeout(timer);
  }, []);
  const visible = projects.filter((p) => !pending.includes(p.id));
  const filtered = visible.filter((p) =>
    [p.name, p.client, p.location].some((value) =>
      value.toLocaleLowerCase(locale).includes(query.toLocaleLowerCase(locale).trim()),
    ),
  );
  switch (sort) {
    case "alphabetical":
      filtered.sort((a, b) => a.name.localeCompare(b.name, locale, { numeric: true }));
      break;
    case "oldest":
      filtered.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
      break;
    case "dateSort":
      filtered.sort((a, b) => b.date.localeCompare(a.date));
      break;
  }
  function closeNew() {
    setNew(false);
    if (create) window.history.replaceState(null, "", location.pathname);
  }
  function remove(project: ProjectSummary) {
    setRemoving(null);
    setPending((ids) => [...ids, project.id]);
    const restore = () => setPending((ids) => ids.filter((id) => id !== project.id));
    // Sonner pauses its timer on hover and focus. Keep undo available for the
    // entire visible lifetime of the toast, including for keyboard users.
    let settled = false;
    const commit = async () => {
      if (settled) return;
      settled = true;
      if (!navigator.onLine) {
        restore();
        toast.error(t("common.offline"));
        return;
      }
      try {
        await request("/api/projects/" + project.id + "?version=" + project.version, "DELETE");
        router.refresh();
      } catch (error) {
        restore();
        toast.error(
          t(errorKey(error) === "projects.conflict" ? "projects.deleteFailed" : errorKey(error)),
        );
      }
    };
    toast(t("projects.removed"), {
      duration: 8000,
      onAutoClose: commit,
      onDismiss: commit,
      action: {
        label: t("common.undo"),
        onClick: () => {
          if (settled) return;
          settled = true;
          restore();
        },
      },
    });
  }
  const add = (
    <Button onClick={() => setNew(true)} disabled={!online}>
      <Glyph name="plus" width={18} height={18} />
      {t("projects.new")}
    </Button>
  );
  return (
    <div className="shell page project-list">
      <div className="spread page-head">
        <div>
          <h1>{t("projects.title")}</h1>
          <p className="lead">{t("projects.description")}</p>
        </div>
        {!!visible.length && add}
      </div>
      {offer && (
        <aside className="offer">
          <TradeArt module={offer.module} />
          <div>
            <strong>{t("projects.reviewDraft")}</strong>
            <p>{t("modules." + offer.module)}</p>
          </div>
          <div className="h-group">
            <Button
              size="small"
              variant="ghost"
              onClick={() => {
                setOffer(null);
                offerCalculation(null);
              }}
            >
              {t("projects.dismiss")}
            </Button>
            <Button size="small" disabled={!online} onClick={() => setSaving(true)}>
              {t("calc.save")}
            </Button>
          </div>
        </aside>
      )}
      {visible.length ? (
        <>
          <div className="list-toolbar">
            <div className="search">
              <Glyph name="search" width={19} height={19} />
              <input
                type="search"
                className="control"
                placeholder={t("projects.search")}
                aria-label={t("projects.search")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <SelectField
              label={t("projects.sort")}
              id="list-sort"
              options={["recent", "alphabetical", "oldest", "dateSort"].map((value) => ({
                value,
                label: t("projects." + value),
              }))}
              value={sort}
              onChange={setSort}
            />
          </div>
          {filtered.length ? (
            <ul className="project-rows">
              {filtered.map((p) => (
                <li key={p.id}>
                  <Link href={"/projects/" + p.id} prefetch={false} className="project-row">
                    <div className="project-mark">
                      <Glyph name="folder" width={24} height={24} />
                    </div>
                    <div className="project-text">
                      <h2 dir="auto">{p.name}</h2>
                      {(p.client || p.location) && (
                        <p dir="auto">{[p.client, p.location].filter(Boolean).join(" · ")}</p>
                      )}
                    </div>
                    <span>
                      {t("projects.count", {
                        count: p.itemCount,
                        number: localizedNumber(p.itemCount, locale, digits),
                      })}
                    </span>
                    <div className="row-time">
                      <span>{t("projects.updated")}</span>
                      <time dateTime={p.updatedAt}>{dateLabel(p.updatedAt, locale, digits)}</time>
                    </div>
                    <Glyph name="next" width={17} height={17} />
                  </Link>
                  <Menu
                    trigger={
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label={t("projects.more", { name: p.name })}
                      >
                        <Glyph name="dots" />
                      </Button>
                    }
                  >
                    <MenuItem asChild>
                      <Link prefetch={false} href={"/projects/" + p.id}>
                        {t("projects.view")}
                      </Link>
                    </MenuItem>
                    <MenuItem
                      className="destructive"
                      disabled={!online}
                      onSelect={() => setRemoving(p)}
                    >
                      {t("projects.remove")}
                    </MenuItem>
                  </Menu>
                </li>
              ))}
            </ul>
          ) : (
            <section className="empty">
              <h2>{t("projects.noMatches")}</h2>
              <Button variant="link" onClick={() => setQuery("")}>
                {t("projects.clear")}
              </Button>
            </section>
          )}
        </>
      ) : (
        <div className="empty panel project-empty">
          <TradeArt module="building" />
          <h2>{t("projects.empty")}</h2>
          <p>{t("projects.emptyHint")}</p>
          {add}
        </div>
      )}
      {newProject && (
        <DetailsDialog
          save={async (data) => {
            const project = await createProject({ ...data, items: [] });
            closeNew();
            router.push("/projects/" + project.id);
          }}
          close={closeNew}
        />
      )}
      {saving && offer && <SaveDialog input={offer} close={() => setSaving(false)} />}
      {removing && (
        <Dialog
          open
          onOpenChange={() => setRemoving(null)}
          title={t("projects.confirm", { name: removing.name })}
          description={t("projects.confirmBody")}
        >
          <div className="dialog-actions">
            <Button variant="secondary" onClick={() => setRemoving(null)}>
              {t("common.cancel")}
            </Button>
            <Button variant="danger" disabled={!online} onClick={() => remove(removing)}>
              {t("projects.remove")}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
