"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { toast } from "sonner";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Glyph } from "@/components/ui/glyph";
import { useApp } from "@/components/shell/provider";
import {
  CopyButton,
  ExportButton,
  Materials,
  Preliminary,
  PrintButton,
} from "@/components/estimate/results";
import { TradeArt } from "@/components/illustrations/site";
import { PrintHeader } from "@/components/estimate/print-header";
import { MODULES, calculate, summarize, formatNumber, type CalcInput } from "@/lib/calc";
import { PROJECT_LIMITS, type Project, type ProjectItem } from "@/lib/contracts/projects";
import { newItemId, swapWithinGroup } from "@/lib/project-client";
import { dateLabel } from "@/lib/presentation";
import { DetailsDialog } from "./details-dialog";
import { ItemDialog, RenameDialog } from "./item-dialog";
import { ItemRow, type ItemAction } from "./item-row";
import { useAutosave } from "./use-autosave";

type Tool = { action: "new" | "details" } | { action: "edit" | "rename"; item: ProjectItem };

export default function Workspace({ original }: { original: Project }) {
  const { change, project, state, failure, flush, saveCopy, reload } = useAutosave(original);
  const [tool, setTool] = useState<Tool | null>(null);
  const { digits, online } = useApp(),
    locale = useLocale(),
    t = useTranslations();
  const items = project.items;
  const lines = summarize(items.map((i) => i.result));
  const preliminary = items.some((i) => i.result.isPlaceholder);
  const atLimit = items.length >= PROJECT_LIMITS.items;
  function close() {
    setTool(null);
  }
  function mutate(updater: (list: ProjectItem[]) => ProjectItem[], recalculate?: string) {
    change((p) => ({ ...p, items: updater(p.items) }), recalculate);
    close();
  }
  function undo(message: string, restore: () => void) {
    toast(message, {
      id: "undo",
      duration: 8000,
      action: { label: t("common.undo"), onClick: restore },
    });
  }
  function action(item: ProjectItem, key: ItemAction) {
    const label = t("projects.copyLabel", { name: item.label })
      .slice(0, PROJECT_LIMITS.label)
      .toWellFormed();
    const index = items.indexOf(item);
    switch (key) {
      case "rename":
        setTool({ action: "rename", item });
        break;
      case "editItem":
      case "recalculate":
        setTool({ action: "edit", item });
        break;
      case "deleteItem":
        mutate((list) => list.filter((it) => it.id !== item.id));
        undo(t("projects.deleted"), () =>
          mutate((list) => {
            const restored = [...list];
            restored.splice(index, 0, item);
            return restored;
          }),
        );
        break;
      case "moveDown":
      case "moveUp":
        mutate((list) => swapWithinGroup(list, item.id, key === "moveDown" ? 1 : -1));
        break;
      case "duplicate": {
        if (atLimit) {
          toast.error(t("projects.limit"));
          return;
        }
        const time = new Date().toISOString();
        const copy = {
          ...item,
          label,
          id: newItemId(),
          result: calculate(item.input),
          createdAt: time,
          updatedAt: time,
        };
        mutate((list) => {
          const next = [...list];
          next.splice(index + 1, 0, copy);
          return next;
        });
        undo(t("projects.added"), () => mutate((list) => list.filter((i) => i.id !== copy.id)));
      }
    }
  }
  function saveItem(label: string, input: CalcInput) {
    const time = new Date().toISOString();
    const target = tool?.action === "edit" ? tool.item : undefined;
    const next = {
      id: target?.id ?? newItemId(),
      label,
      input,
      result: calculate(input),
      createdAt: target?.createdAt ?? time,
      updatedAt: time,
    };
    if (target) {
      mutate((list) => list.map((i) => (i.id === target.id ? next : i)), target.id);
    } else {
      mutate((list) => [...list, next]);
    }
  }
  const add = (
    <Button
      onClick={() => setTool({ action: "new" })}
      disabled={atLimit || !online}
      className="no-print"
    >
      <Glyph name="plus" width={18} />
      {t("projects.add")}
    </Button>
  );
  return (
    <article className="shell page workspace">
      <PrintHeader preliminary={preliminary} />
      <div className="spread project-trail no-print">
        <Link className="page-link no-print" href="/projects" prefetch={false}>
          <Glyph name="back" width={16} />
          {t("projects.back")}
        </Link>
        <div className="save-status no-print" data-state={state} role="status">
          {state === "saved" && <Glyph name="check" width={16} height={16} />}
          {t("projects." + (state === "conflict" ? "failed" : state))}
        </div>
      </div>
      {failure && (
        <div className="save-issue no-print" role="alert">
          <p>{t(failure)}</p>
          {state === "conflict" ? (
            <div className="h-group">
              <Button size="small" variant="secondary" disabled={!online} onClick={reload}>
                {t("projects.reload")}
              </Button>
              <Button size="small" disabled={!online} onClick={saveCopy}>
                {t("projects.copy")}
              </Button>
            </div>
          ) : (
            <Button size="small" disabled={!online} onClick={flush}>
              {t("common.retry")}
            </Button>
          )}
        </div>
      )}
      <div className="project-overview">
        <div>
          <h1 dir="auto">{project.name}</h1>
          <div className="project-byline">
            {project.client && <bdi>{project.client}</bdi>}
            {project.location && <bdi>{project.location}</bdi>}
            {project.date && (
              <time dateTime={project.date}>{dateLabel(project.date, locale, digits)}</time>
            )}
          </div>
          {project.notes && (
            <p className="project-notes" dir="auto">
              {project.notes}
            </p>
          )}
          <div className="item-audit">
            <span>
              {t("projects.created")} {dateLabel(project.createdAt, locale, digits)}
            </span>
            <span suppressHydrationWarning>
              {t("projects.updated")} {dateLabel(project.updatedAt, locale, digits, true)}
            </span>
            <span>
              {t("projects.revision")} {formatNumber(project.version, locale, digits)}
            </span>
          </div>
        </div>
        <div className="h-group no-print">
          <Button
            variant="secondary"
            onClick={() => setTool({ action: "details" })}
            disabled={!online}
          >
            {t("projects.edit")}
          </Button>
          <ExportButton
            primary
            source={{ projectId: project.id }}
            disabled={!items.length || state !== "saved"}
          />
        </div>
      </div>
      <div className="project-grid">
        <section className="project-items">
          <div className="spread">
            <h2>{t("projects.items")}</h2>
            {items.length > 0 && add}
          </div>
          {atLimit && <p className="caption">{t("projects.limit")}</p>}
          {!items.length && (
            <div className="panel empty project-empty">
              <TradeArt module="concrete" />
              <h3>{t("projects.emptyItems")}</h3>
              <p>{t("projects.hintItems")}</p>
              {add}
            </div>
          )}
          {MODULES.map((module) => {
            const group = items.filter((item) => item.input.module === module);
            if (!group.length) return null;
            return (
              <section className="project-group" key={module}>
                <h3>
                  <TradeArt module={module} />
                  {t("modules." + module)}
                  <span className="count mono">{formatNumber(group.length, locale, digits)}</span>
                </h3>
                <ul>
                  {group.map((item, i) => (
                    <ItemRow
                      key={item.id}
                      item={item}
                      first={i === 0}
                      last={i === group.length - 1}
                      onAction={(key) => action(item, key)}
                    />
                  ))}
                </ul>
              </section>
            );
          })}
        </section>
        <aside className="panel project-summary" data-testid="summary">
          <h2>{t("projects.summary")}</h2>
          <p className="caption">
            {t("projects.count", {
              count: items.length,
              number: formatNumber(items.length, locale, digits),
            })}
          </p>
          {lines.length ? (
            <>
              <Preliminary show={preliminary} detail />
              <Materials lines={lines} />
              <p className="caption">{t("calc.rounding")}</p>
              <div className="summary-actions no-print">
                <CopyButton title={project.name} lines={lines} preliminary={preliminary} />
                <PrintButton />
              </div>
            </>
          ) : (
            <p className="caption summary-empty">{t("projects.emptySummary")}</p>
          )}
        </aside>
      </div>
      {tool?.action === "details" && (
        <DetailsDialog
          current={project}
          close={close}
          save={(details) => {
            change((p) => ({ ...p, ...details }));
            close();
          }}
        />
      )}
      {tool?.action === "rename" && (
        <RenameDialog
          current={tool.item}
          close={close}
          save={(label) =>
            mutate((list) => list.map((i) => (i.id === tool.item.id ? { ...i, label } : i)))
          }
        />
      )}
      {(tool?.action === "new" || tool?.action === "edit") && (
        <ItemDialog
          current={tool.action === "edit" ? tool.item : undefined}
          close={close}
          save={saveItem}
        />
      )}
    </article>
  );
}
