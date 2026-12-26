"use client";
import { DropdownMenu } from "radix-ui";
import type { ReactNode } from "react";
import { useLocale } from "next-intl";
export function Menu({ trigger, children }: { trigger: ReactNode; children: ReactNode }) {
  const locale = useLocale();
  return (
    <DropdownMenu.Root dir={locale === "ar" ? "rtl" : "ltr"}>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          sideOffset={8}
          align="end"
          className="menu-panel"
          collisionPadding={14}
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}
export const MenuItem = DropdownMenu.Item;
export const MenuRule = DropdownMenu.Separator;
