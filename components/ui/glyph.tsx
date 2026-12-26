import type { SVGProps } from "react";
import { cn } from "@/lib/utils";

const paths = {
  arrow: "M3.5 12h16m-6-6 6 6-6 6",
  back: "M21 12H4m6-6-6 6 6 6",
  up: "M12 20V4m-6 6 6-6 6 6",
  down: "M12 4v16m6-6-6 6-6-6",
  open: "M5 19 19 5M7 5h12v12",
  chevron: "m6 9 6 6 6-6",
  next: "m9 5 7 7-7 7",
  plus: "M5 12h14M12 5v14",
  close: "M5 5l14 14M19 5 5 19",
  menu: "M3 7h18M3 16h18",
  globe: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM3 12h18M12 3c5 5 5 13 0 18-5-5-5-13 0-18",
  search: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0Zm-1.8 4.8L21 21",
  check: "m4 12 5.5 5.5L20 6",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 10.4V16M12 7.5v.2",
  alert:
    "M10.2 4.3 2.6 18A1.7 1.7 0 0 0 4 20.5h16A1.7 1.7 0 0 0 21.4 18L13.8 4.3a2 2 0 0 0-3.6 0ZM12 9v5m0 3v.1",
  copy: "M8.5 8.5h12v12h-12zM5 16H3.5V3.5H16V5",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  print: "M6 9V3h12v6m-12 8H3V9h18v8h-3M6 14h12v7H6z",
  lock: "M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3",
  dots: "M5 11.9v.2m7-.2v.2m7-.2v.2",
  eye: "M2 12Q12 -3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  hidden: "M3 3l18 18M9 5.6c5-1.4 10 1.5 13 6.4l-3 3.6M6 7C4 8.2 3 10 2 12c3 5 9 8 15 5",
  reset: "M4 10a8.4 8.4 0 1 1 .8 6M4 4v6h6",
  folder: "M3 5h7l2.5 3H21v12H3zM3 10h18",
  keyboard:
    "M2 5h20v14H2zM5 9h.3m3 0h.3m3 0h.3m3 0h.3m3 0h.3M5 12h.3m3 0h.3m3 0h.3m3 0h.3m3 0h.3M8 15h8",
  settings: "M3 7h10m4 0h4M3 17h4m4 0h10M13 4h4v6h-4zM7 14h4v6H7z",
  person: "M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM3 21c0-8 18-8 18 0",
  spreadsheet: "M4 3h12l4 4v14H4zM4 10h16M4 15h16M12 10v11",
} as const;
export type GlyphName = keyof typeof paths;
export function Glyph({
  name,
  className,
  ...props
}: { name: GlyphName } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "dots" ? 3.3 : 1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn(
        "shrink-0",
        ["arrow", "back", "open", "next"].includes(name) && "rtl:-scale-x-100",
        className,
      )}
      {...props}
    >
      <path d={paths[name]} />
    </svg>
  );
}
