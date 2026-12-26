"use client";
import { Dialog as Primitive } from "radix-ui";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Glyph } from "./glyph";
import { cn } from "@/lib/utils";
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  drawer = false,
  hiddenTitle = false,
  hideClose = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  drawer?: boolean;
  hiddenTitle?: boolean;
  hideClose?: boolean;
}) {
  const t = useTranslations();
  return (
    <Primitive.Root open={open} onOpenChange={onOpenChange}>
      <Primitive.Portal>
        <Primitive.Overlay className="dialog-scrim" />
        <Primitive.Content
          {...(!description ? { "aria-describedby": undefined } : {})}
          className={cn("dialog-panel", drawer && "drawer", className)}
        >
          <Primitive.Title className={hiddenTitle ? "sr-only" : "dialog-title"}>
            {title}
          </Primitive.Title>
          {description && (
            <Primitive.Description className="dialog-description">
              {description}
            </Primitive.Description>
          )}
          {children}
          {!hideClose && (
            <Primitive.Close className="dialog-close" aria-label={t("common.close")}>
              <Glyph name="close" />
            </Primitive.Close>
          )}
        </Primitive.Content>
      </Primitive.Portal>
    </Primitive.Root>
  );
}
