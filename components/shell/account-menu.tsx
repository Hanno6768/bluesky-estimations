"use client";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Menu, MenuItem, MenuRule } from "@/components/ui/menu";
import { Button } from "@/components/ui/button";
import type { Viewer } from "@/lib/viewer";
import { useApp } from "./provider";

type Props = {
  user: Viewer;
  links: string[][];
  signOut: () => Promise<void>;
};

export default function AccountMenu({ user, links, signOut }: Props) {
  const { show, online } = useApp();
  const t = useTranslations("nav");
  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => Array.from(s)[0])
    .join("")
    .toLocaleUpperCase();

  return (
    <Menu
      trigger={
        <Button
          className="avatar"
          size="icon"
          variant="ink"
          aria-label={t("account") + " · " + initials}
        >
          {initials}
        </Button>
      }
    >
      <div className="menu-user">
        <strong dir="auto">{user.name}</strong>
        <span dir="ltr">{user.email}</span>
      </div>
      <MenuRule />
      {links.map(([href, key]) => (
        <MenuItem key={key} asChild>
          <Link prefetch={false} href={href}>
            {t(key)}
          </Link>
        </MenuItem>
      ))}
      <MenuItem onSelect={() => show("shortcuts")}>{t("help")}</MenuItem>
      <MenuItem onSelect={() => show("feedback")}>{t("feedback")}</MenuItem>
      <MenuRule />
      <MenuItem disabled={!online} onSelect={signOut}>
        {t("signOut")}
      </MenuItem>
    </Menu>
  );
}
