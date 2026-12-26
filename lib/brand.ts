import sizes from "./brand-sizes.json";
import type { Locale } from "@/i18n/routing";

export const designs = ["full", "stacked", "compact", "symbol"] as const;
export type LogoChoice = (typeof designs)[number];

export function signature(choice: LogoChoice, locale: Locale, theme: "light" | "dark") {
  if (choice === "symbol") {
    return {
      width: sizes.full.mark,
      height: sizes.full.height,
      src: "/brand/tower-" + theme + ".svg",
      markWidth: "100%",
    };
  }
  if (choice === "stacked") {
    return {
      ...sizes.stacked,
      src: "/brand/" + [choice, locale, theme].join("-") + ".svg",
      markWidth: "100%",
    };
  }
  const size = sizes[choice];
  const width = size.mark + size.gap + size[locale];
  return {
    width,
    height: size.height,
    src: "/brand/" + [choice, locale, theme].join("-") + ".svg",
    markWidth: (size.mark / width) * 100 + "%",
  };
}
