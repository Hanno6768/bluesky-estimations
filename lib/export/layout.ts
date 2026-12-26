import type ExcelJS from "exceljs";
import type en from "@/messages/en.json";

export type Copy = typeof en;
export type Locale = "en" | "ar";
export type Digits = "latn" | "arab";

const ink = "FF102D38";
const teal = "FF126980";
const paper = "FFFFFFFF";
const rule = "FFDDE8E8";
// A Letter printer leaves about 727 points between these margins. One short
// schedule can fit down to 72% (roughly 8pt type). Keep long schedules paged.
const SHORT_SHEET_POINTS = 1000;
const SCHEDULE_SCALE = 75;
const PRINTABLE_POINTS = 705;
const LAST_EXCEL_COLUMN = 16_384;

// Excel can ignore manual breaks in fit-to-page mode. On a long trade sheet,
// pack complete items at a fixed readable scale. Count the repeated heading
// on every page and keep the grand total and pricing note with the last item.
export function setPrintArea(sheet: ExcelJS.Worksheet, itemStarts: readonly number[] = []) {
  const last = sheet.rowCount;
  sheet.pageSetup.printArea = `A1:F${last}`;
  const through = [0];
  for (let row = 1; row <= last; row++) {
    const points = sheet.getRow(row).height ?? sheet.properties.defaultRowHeight;
    through.push(through[row - 1] + points);
  }

  if (through[last] <= SHORT_SHEET_POINTS) {
    // Some printers scale A4 to Letter after Excel estimates the page count.
    sheet.pageSetup.fitToHeight = 1;
    return;
  }
  if (itemStarts.length < 2) return;

  sheet.pageSetup.fitToPage = false;
  sheet.pageSetup.scale = SCHEDULE_SCALE;
  const repeated = through[itemStarts[0] - 1];
  let first = itemStarts[0];
  itemStarts.forEach((start, index) => {
    const end = (itemStarts[index + 1] ?? last + 1) - 1;
    const height = repeated + through[end] - through[first - 1];
    if (start > first && (height * SCHEDULE_SCALE) / 100 > PRINTABLE_POINTS) {
      sheet.getRow(start - 1).addPageBreak(1, LAST_EXCEL_COLUMN);
      first = start;
    }
  });
}
const styles = {
  title: { color: ink, bold: true, size: 16 },
  brand: { color: teal, bold: true },
  text: { color: ink },
  muted: { color: "FF415E69" },
  warning: { color: "FF794500", background: "FFFFEAC4", bold: true },
  section: { color: paper, background: ink, bold: true },
  header: { color: paper, background: teal, bold: true },
  label: { color: "FF325561", background: "FFF4F7F6", bold: true },
  price: { color: "FF0B4787", background: "FFFFF4D7", bold: true },
  cost: { color: ink, background: "FFF3F8F9", bold: true },
  subtotal: { color: ink, background: "FFE2F0F1", bold: true },
  total: { color: paper, background: ink, bold: true },
} as const;

type Style = keyof typeof styles;
type Format = { color: string; background?: string; size?: number; bold?: boolean };

// ExcelJS serializes these as explicit text. Neutralize formula prefixes as well
// so a copied project name or note cannot become executable in another sheet.
export function safeText(value: string): string {
  const cleaned = value
    .replace(/\r\n?/g, "\n")
    .replace(/[\p{Cc}\p{Cs}\uFFFE\uFFFF\u202A-\u202E\u2066-\u2069]/gu, (c) =>
      c === "\n" ? "\n" : " ",
    );
  return /^[\s\p{Cf}]*[=+@-]/u.test(cleaned) ? "'" + cleaned : cleaned;
}

export class SheetLayout {
  readonly sheet: ExcelJS.Worksheet;
  readonly rtl: boolean;
  readonly dateFormat: string;
  readonly dateTimeFormat: string;
  readonly copy: Copy;
  readonly locale: Locale;
  readonly digits: Digits;

  constructor(
    workbook: ExcelJS.Workbook,
    opts: {
      locale: Locale;
      digits: Digits;
      copy: Copy;
      title: string;
      projectName: string;
      logo: number;
      now: Date;
      provisional: boolean;
      empty?: boolean;
      kind: "summary" | "quick" | "module";
    },
  ) {
    const { copy, locale, digits, title, projectName, logo, now, provisional, kind } = opts;
    this.copy = copy;
    this.locale = locale;
    this.digits = digits;
    this.rtl = locale === "ar";
    this.dateFormat = this.rtl ? "dd/mm/yyyy" : "yyyy-mm-dd";
    this.dateTimeFormat = this.dateFormat + " hh:mm";
    const { excel, brand, common } = copy;
    const frozen = kind === "summary" && !opts.empty ? 6 : 5;
    const page = excel.page;
    this.sheet = workbook.addWorksheet(title, {
      properties: { tabColor: { argb: kind === "summary" ? ink : teal } },
      views: [
        {
          state: "frozen",
          ySplit: frozen,
          topLeftCell: `A${frozen + 1}`,
          rightToLeft: this.rtl,
          showGridLines: false,
          zoomScale: 95,
        },
      ],
      pageSetup: {
        paperSize: 9,
        orientation: "portrait",
        horizontalDpi: 300,
        verticalDpi: 300,
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
        horizontalCentered: true,
        printTitlesRow: `1:${frozen}`,
        margins: { top: 0.35, bottom: 0.55, left: 0.3, right: 0.3, header: 0.15, footer: 0.2 },
      },
      headerFooter: {
        oddFooter: this.rtl ? `&L${page}&R${brand.name}` : `&L${brand.name}&R${page}`,
      },
    });
    this.sheet.columns = [11, 32, 23, 12, 22, 25].map((width) => ({ width }));
    this.sheet.getRow(1).height = 6;
    this.sheet.getRow(2).height = 24;
    this.sheet.getRow(3).height = 24;
    this.sheet.addImage(logo, { tl: { col: 0.08, row: 1.18 }, ext: { width: 68, height: 52 } });

    this.cell(2, 2, title, "title", 4);
    this.cell(2, 5, brand.name, "brand", 6, this.rtl ? "left" : "right");
    this.cell(3, 2, projectName, "text", 4);
    this.cell(3, 5, brand.app, "muted", 6, this.rtl ? "left" : "right");
    if (provisional) this.cell(4, 1, common.preliminary, "warning", 4);
    this.cell(4, 5, excel.exported, "label");
    this.cell(4, 6, now, "text", 6, "center").numFmt = this.dateTimeFormat;
    const instructions =
      kind === "summary"
        ? excel.summaryHint
        : kind === "module"
          ? excel.moduleHint
          : excel.priceHint;
    const noItems = kind === "module" ? excel.emptyTrade : excel.empty;
    this.cell(5, 1, opts.empty ? noItems : instructions, "muted", 6);
  }

  /** Coordinates are 1-based in both sheet directions. Only presentation cells span columns. */
  cell(
    row: number,
    column: number,
    value: ExcelJS.CellValue,
    style: Style,
    lastColumn = column,
    align?: "left" | "center" | "right",
  ): ExcelJS.Cell {
    if (lastColumn > column) this.sheet.mergeCells(row, column, row, lastColumn);
    const cell = this.sheet.getCell(row, column);
    const format: Format = styles[style];
    cell.value = typeof value === "string" ? safeText(value) : value;
    cell.font = {
      name: "Arial",
      size: format.size ?? 11,
      bold: format.bold,
      color: { argb: format.color },
    };
    const numeric =
      typeof value === "number" || value instanceof Date || style === "price" || style === "cost";
    const horizontal = align ?? (numeric || this.rtl ? "right" : "left");
    cell.alignment = {
      horizontal,
      vertical: "middle",
      wrapText: !numeric,
      readingOrder: numeric || !this.rtl ? "ltr" : "rtl",
      indent: horizontal === "center" ? 0 : 1,
    };
    if (format.background) {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: format.background } };
    }
    if (style === "header") {
      cell.border = { right: { style: "thin", color: { argb: paper } } };
    } else if (style === "price") {
      cell.border = { bottom: { style: "thin", color: { argb: "FFD4A64A" } } };
    } else if (style === "text" || style === "cost" || style === "label") {
      cell.border = { bottom: { style: "thin", color: { argb: rule } } };
    }

    // Excel does not auto-fit merged or multi-line rows. Reserve room for names and notes.
    let lines = 1;
    if (typeof value === "string") {
      let width = 0;
      for (let col = column; col <= lastColumn; col++)
        width += this.sheet.getColumn(col).width ?? 0;
      const chars = Math.max(1, Math.floor((width - 2) * 0.82));
      lines = value
        .split("\n")
        .reduce((n, line) => n + Math.max(1, Math.ceil(line.length / chars)), 0);
    }
    const current = this.sheet.getRow(row);
    const height = style === "section" || style === "total" || style === "header" ? 27 : 23;
    current.height = Math.max(current.height || 0, Math.min(405, height + 17 * (lines - 1)));
    return cell;
  }

  finish(itemStarts?: readonly number[]) {
    setPrintArea(this.sheet, itemStarts);
  }
}
