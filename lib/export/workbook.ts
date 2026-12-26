import { join } from "node:path";
import ExcelJS from "exceljs";
import {
  MODULES,
  DEFAULT_DIGITS,
  calculate,
  calculateWithWorking,
  isCurrentResult,
  numberFormat,
  summarize,
  type CalcInput,
} from "@/lib/calc";
import type { Project, ProjectItem } from "@/lib/contracts/projects";
import { recap, breakdown, type InputRow } from "@/lib/presentation";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import { exportFilename } from "./filename";
import { safeText, SheetLayout, type Digits, type Locale } from "./layout";
import { materials, total, type PriceLinks } from "./pricing";

type WorkbookRequest = {
  locale: Locale;
  digits?: Digits;
} & ({ input: CalcInput } | { project: Project });

type Item = Omit<ProjectItem, "id">;
type Field = { label: string; value: string | number | Date; format?: string };

function pair(page: SheetLayout, row: number, ...fields: Field[]) {
  fields.forEach(({ label, value, format }, i) => {
    const start = 1 + 3 * i;
    page.cell(row, start, label, "label", start + 1);
    const cell = page.cell(row, start + 2, value, "text");
    if (format) cell.numFmt = format;
  });
}

function timestamps(page: SheetLayout, row: number, source: Pick<Item, "createdAt" | "updatedAt">) {
  const { excel } = page.copy;
  pair(
    page,
    row,
    { label: excel.created, value: new Date(source.createdAt), format: page.dateTimeFormat },
    { label: excel.updated, value: new Date(source.updatedAt), format: page.dateTimeFormat },
  );
}

function metadata(page: SheetLayout, row: number, project: Project) {
  const { excel } = page.copy;
  page.cell(row, 1, excel.metadata, "section", 6);
  const full = (label: string, value: string) => {
    if (!value) return;
    page.cell(++row, 1, label, "label", 2);
    page.cell(row, 3, value, "text", 6);
  };
  full(excel.project, project.name);
  full(excel.client, project.client);
  full(excel.location, project.location);
  // Preserve dates before Excel's reliable date range as ISO text.
  const date =
    project.date < "1900-03-01"
      ? { label: excel.date, value: project.date }
      : { label: excel.date, value: new Date(project.date), format: page.dateFormat };
  pair(
    page,
    ++row,
    { label: excel.revision, value: project.version },
    ...(project.date ? [date] : []),
  );
  timestamps(page, ++row, project);

  // Excel caps row height. Split long notes into small readable groups without
  // cutting surrogate pairs or losing text on paper.
  let chunk = "";
  let lines = 0;
  for (const char of project.notes) {
    if (chunk.length >= 550 || lines >= 8) {
      full(excel.notes, chunk);
      chunk = "";
      lines = 0;
    }
    chunk += char;
    if (char === "\n") lines++;
  }
  full(excel.notes, chunk);
}

function measurementRows(
  page: SheetLayout,
  row: number,
  fields: InputRow[],
  purpose: "input" | "result",
) {
  const values = fields.map((field): Field => {
    if (field.numericValue === undefined) return field;
    const suffix = field.unit ? ` "${field.unit}"` : "";
    return {
      label: field.label,
      value: field.numericValue,
      format: numberFormat(field.numericValue, purpose) + suffix,
    };
  });
  for (let i = 0; i < values.length; i += 2) {
    pair(page, row++, ...values.slice(i, i + 2));
  }
  return row;
}

function itemSchedule(page: SheetLayout, items: Item[], prices: PriceLinks, quick: boolean) {
  const { excel, common } = page.copy;
  const totals: string[] = [];
  const itemStarts: number[] = [];
  const multiple = items.length > 1;
  const hasApproved = items.some((item) => !item.result.isPlaceholder);
  let row = 6;
  items.forEach((item, index) => {
    const { input, result } = item;
    const label = item.label || excel.inputs;
    if (index) {
      page.sheet.getRow(row++).height = 10;
    }
    itemStarts.push(row);
    page.cell(row, 1, index + 1, "section", 1, "center");
    page.cell(row, 2, label, "section", 4);
    page.cell(row, 5, excel.formula, "section");
    page.cell(row++, 6, result.formulaVersion, "section", 6, "center");
    if (result.isPlaceholder && hasApproved) page.cell(row++, 1, common.preliminary, "warning", 6);
    if (!quick) timestamps(page, row++, item);
    row = measurementRows(page, row, recap(input, page), "input");
    // Historical results remain intact. Never apply today's rates to a previous version.
    if (isCurrentResult(result)) {
      const rows = breakdown(calculateWithWorking(input).working, page);
      page.cell(row++, 1, page.copy.working.title, "label", 6);
      const first = row;
      row = measurementRows(page, row, rows, "result");
      for (let n = first; n < row; n++) page.sheet.getRow(n).outlineLevel = 1;
    }
    const end = materials(
      page,
      row,
      result.materials,
      prices,
      quick ? "quick" : "module",
      multiple,
    );
    totals.push(`F${end}`);
    row = end + 1;
  });
  // At most 250 project items. Sum subtotals only, never the numeric input fields.
  if (multiple) total(page, row++, totals.join(","));
  page.cell(row, 1, excel.pricingComment, "muted", 6);
  page.finish(itemStarts);
}

/** Project results are immutable server snapshots. Only a quick estimate is recalculated here. */
export async function buildExport(source: WorkbookRequest, now = new Date()) {
  const { locale, digits = DEFAULT_DIGITS } = source;
  const copy = locale === "ar" ? ar : en;
  const { brand, excel, modules } = copy;
  const projectName = "project" in source ? source.project.name : excel.quick;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = brand.name;
  workbook.company = brand.name;
  workbook.title = safeText(projectName);
  workbook.lastModifiedBy = brand.name;
  workbook.subject = brand.app;
  workbook.created = workbook.modified = now;
  workbook.calcProperties.fullCalcOnLoad = true;
  const logo = workbook.addImage({
    filename: join(process.cwd(), "public/brand/tower-print.png"),
    extension: "png",
  });
  const options = { copy, locale, digits, now, projectName, logo };
  const prices: PriceLinks = new Map();
  if ("project" in source) {
    const { project } = source;
    const results = project.items.map(({ result }) => result);
    const summary = new SheetLayout(workbook, {
      ...options,
      kind: "summary",
      title: excel.summary,
      empty: !results.length,
      provisional: results.some((result) => result.isPlaceholder),
    });
    const lines = summarize(results);
    let end = 5;
    if (lines.length) {
      end = materials(summary, 6, lines, prices, "summary");
      summary.cell(++end, 1, excel.pricingComment, "muted", 6);
    }
    metadata(summary, end + 2, project);
    summary.finish();

    for (const moduleId of MODULES) {
      const items = project.items.filter((item) => item.input.module === moduleId);
      const page = new SheetLayout(workbook, {
        ...options,
        kind: "module",
        title: modules[moduleId],
        empty: !items.length,
        provisional: items.some((item) => item.result.isPlaceholder),
      });
      if (items.length) itemSchedule(page, items, prices, false);
      else page.finish();
    }
  } else {
    const { input } = source;
    const result = calculate(input);
    const page = new SheetLayout(workbook, {
      ...options,
      kind: "quick",
      title: modules[input.module],
      provisional: result.isPlaceholder,
    });
    const stamp = now.toISOString();
    itemSchedule(
      page,
      [{ label: "", input, result, createdAt: stamp, updatedAt: stamp }],
      prices,
      true,
    );
  }

  return {
    bytes: new Uint8Array(await workbook.xlsx.writeBuffer()),
    filename: exportFilename("project" in source ? projectName : modules[source.input.module], now),
  };
}
