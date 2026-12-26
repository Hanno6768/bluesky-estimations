"use client";
import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motion, useReducedMotion } from "motion/react";
import { useApp } from "@/components/shell/provider";
import { Menu, MenuItem, MenuRule } from "@/components/ui/menu";
import { Button } from "@/components/ui/button";
import { Glyph } from "@/components/ui/glyph";
import { Assumptions, Materials, Preliminary, Recap } from "@/components/estimate/results";
import { dateLabel } from "@/lib/presentation";
import { isCurrentResult } from "@/lib/calc";
import type { ProjectItem } from "@/lib/contracts/projects";

export type ItemAction =
  "editItem" | "rename" | "duplicate" | "moveUp" | "moveDown" | "deleteItem" | "recalculate";
export function ItemRow({
  item,
  first,
  last,
  onAction,
}: {
  item: ProjectItem;
  first: boolean;
  last: boolean;
  onAction: (action: ItemAction) => void;
}) {
  const [open, set] = useState(false);
  const id = useId(),
    reduced = useReducedMotion();
  const locale = useLocale(),
    t = useTranslations(),
    { digits, online } = useApp();
  const older = !isCurrentResult(item.result);
  return (
    <motion.li
      className="item-row"
      layout={reduced ? false : "position"}
      transition={{ duration: 0.2, ease: "easeOut" }}
    >
      <div className="item-summary">
        <button
          className="toggle-item"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => set(!open)}
        >
          <Glyph name="chevron" width={18} height={18} />
          <span className="item-name" dir="auto">
            {item.label}
          </span>
          <span className="item-time" suppressHydrationWarning>
            {dateLabel(item.updatedAt, locale, digits, true)}
          </span>
        </button>
        <span className="only-print print-item-name">
          <bdi>{item.label}</bdi>
          <span>{t("modules." + item.input.module)}</span>
        </span>
        <Menu
          trigger={
            <Button
              variant="ghost"
              size="icon"
              disabled={!online}
              aria-label={t("projects.more", { name: item.label })}
            >
              <Glyph name="dots" />
            </Button>
          }
        >
          <MenuItem onSelect={() => onAction("editItem")}>{t("projects.editItem")}</MenuItem>
          <MenuItem onSelect={() => onAction("rename")}>{t("projects.rename")}</MenuItem>
          <MenuItem onSelect={() => onAction("duplicate")}>{t("projects.duplicate")}</MenuItem>
          <MenuRule />
          <MenuItem disabled={first} onSelect={() => onAction("moveUp")}>
            {t("projects.moveUp")}
          </MenuItem>
          <MenuItem disabled={last} onSelect={() => onAction("moveDown")}>
            {t("projects.moveDown")}
          </MenuItem>
          <MenuRule />
          <MenuItem className="destructive" onSelect={() => onAction("deleteItem")}>
            {t("projects.deleteItem")}
          </MenuItem>
        </Menu>
      </div>
      {older && (
        <div className="stale">
          <span>{t("calc.older")}</span>
          <Button
            size="small"
            variant="secondary"
            disabled={!online}
            onClick={() => onAction("recalculate")}
          >
            {t("calc.recalculate")}
          </Button>
        </div>
      )}
      <div className="item-detail" data-open={open} inert={!open} id={id}>
        <div>
          <div className="item-content">
            <Preliminary show={item.result.isPlaceholder} />
            <Materials lines={item.result.materials} compact />
            <Recap input={item.input} />
            <div className="item-audit">
              <span>
                {t("common.version")} <bdi>{item.result.formulaVersion}</bdi>
              </span>
              <span suppressHydrationWarning>
                {t("projects.created")} {dateLabel(item.createdAt, locale, digits, true)}
              </span>
              <span suppressHydrationWarning>
                {t("projects.updated")} {dateLabel(item.updatedAt, locale, digits, true)}
              </span>
            </div>
            {!older && <Assumptions input={item.input} />}
            <Button
              variant="secondary"
              className="no-print"
              size="small"
              disabled={!online}
              onClick={() => onAction("editItem")}
            >
              {t("projects.editItem")}
            </Button>
          </div>
        </div>
      </div>
    </motion.li>
  );
}
