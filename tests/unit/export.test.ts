import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";
import {
  MODULES,
  calculate,
  numberFormat,
  scaleMaterial,
  summarize,
  type CalcInput,
  type MaterialLine,
} from "@/lib/calc";
import type { Project } from "@/lib/contracts/projects";
import { attachmentHeader, exportFilename } from "@/lib/export/filename";
import { buildExport } from "@/lib/export/workbook";
import { setPrintArea } from "@/lib/export/layout";
import { materialName, recap, materialUnit } from "@/lib/presentation";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

const now = new Date("2026-10-15T20:03:00Z");
const inputs = [
  { module: "concrete", method: "volume", gradeMpa: 20, volume: 20.25 },
  { module: "concrete", method: "volume", gradeMpa: 20, volume: 21 },
  { module: "building", brickType: "block20", height: 3, width: 5, thickness: 1, mortar: "1:6" },
  { module: "plastering", method: "area", area: 0.01, thickness: 1 },
  { module: "painting", method: "dimensions", width: 4.1, height: 2.7, coats: 2 },
  {
    module: "tiling",
    method: "dimensions",
    height: 2,
    width: 4,
    thickness: 2,
    tileHeight: 30,
    tileWidth: 60,
  },
  { module: "tiling", method: "area", height: 2, width: 4, thickness: 2, tileArea: 1800 },
] satisfies CalcInput[];

function projectFixture(): Project {
  const dates = { createdAt: "2026-07-12T15:08:00Z", updatedAt: "2026-09-19T17:24:00Z" };
  return {
    id: "3b7a8f2a-79ba-4680-9e03-be8be5b22e90",
    name: "منزل النيل",
    client: "Nile Works",
    location: "الخرطوم",
    date: "2026-04-06",
    notes: "Ground floor",
    version: 4,
    ...dates,
    items: inputs.map((input, i) => ({
      id: String(i),
      input,
      label: `Section ${i + 1}`,
      result: calculate(input),
      ...dates,
    })),
  };
}

async function reopen(source: Parameters<typeof buildExport>[0]) {
  const { filename, bytes } = await buildExport(source, now);
  const book = new ExcelJS.Workbook();
  await book.xlsx.load(bytes.buffer);
  return { book, filename };
}

function cells(sheet: ExcelJS.Worksheet) {
  const list: ExcelJS.Cell[] = [];
  sheet.eachRow((row) =>
    row.eachCell((cell) => {
      if (cell.master === cell) list.push(cell);
    }),
  );
  return list;
}

function checkLine(sheet: ExcelJS.Worksheet, row: number, raw: MaterialLine, locale: "ar" | "en") {
  const line = scaleMaterial(raw);
  expect(sheet.getCell(row, 2).value).toBe(
    materialName(line, { locale, copy: locale === "ar" ? ar : en }),
  );
  expect(sheet.getCell(row, 3).value).toBe(line.quantity);
  expect(sheet.getCell(row, 3).numFmt).toBe(numberFormat(line.quantity));
  expect(sheet.getCell(row, 4).value).toBe(
    materialUnit(line, { locale, copy: locale === "ar" ? ar : en }),
  );
  const price = sheet.getCell(row, 5);
  expect(price.dataValidation).toMatchObject({ type: "decimal", allowBlank: true });
  expect(price.fill).toMatchObject({ pattern: "solid" });
  expect(sheet.getCell(row, 6).formula).toBe(`IF(ISNUMBER(E${row}),C${row}*E${row},"")`);
}

describe.each(["en", "ar"] as const)("Excel export in %s", (locale) => {
  const copy = locale === "ar" ? ar : en;
  const { excel, modules, common } = copy;

  it("opens a quick result with editable prices, live cost formulas and numeric inputs", async () => {
    const input = inputs[4];
    const { book, filename } = await reopen({ locale, input });
    expect(filename).toBe(exportFilename(modules[input.module], now));
    expect(book.worksheets).toHaveLength(1);
    const sheet = book.worksheets[0];
    expect(sheet.name).toBe(modules[input.module]);
    const all = cells(sheet);
    const header = all.find((cell) => cell.value === excel.unitPrice)!;
    expect(header.note).toBeDefined();
    const first = Number(header.row) + 1;
    calculate(input).materials.forEach((line, index) => {
      checkLine(sheet, first + index, line, locale);
      expect(sheet.getCell(first + index, 5).value).toBeNull();
    });
    const grand = all.find((cell) => cell.value === excel.grandTotal)!;
    expect(sheet.getCell(Number(grand.row), 6).formula).toContain(
      `SUM(F${first}:F${Number(grand.row) - 1})`,
    );
    expect(all.some((cell) => cell.value === excel.pricingComment)).toBe(true);
    for (const field of recap(input, { locale, copy })) {
      expect(all.some((cell) => cell.value === field.label)).toBe(true);
      expect(all.some((cell) => cell.value === (field.numericValue ?? field.value))).toBe(true);
    }
  });

  it("keeps all modules, snapshots, per-item metadata, direction and print warnings", async () => {
    const project = projectFixture();
    const { book, filename } = await reopen({ locale, project });
    expect(filename).toBe("منزل النيل_2026-10-15.xlsx");
    expect(book.worksheets.map(({ name }) => name)).toEqual([
      excel.summary,
      ...MODULES.map((module) => modules[module]),
    ]);
    for (const sheet of book.worksheets) {
      expect(sheet.views[0]).toMatchObject({
        state: "frozen",
        showGridLines: false,
        rightToLeft: locale === "ar",
      });
      expect(sheet.pageSetup.printArea).toMatch(/^A1:F\d+$/);
      expect(sheet.pageSetup.printTitlesRow).toMatch(/^1:[56]$/);
      expect(sheet.pageSetup.fitToWidth).toBe(1);
      expect(sheet.pageSetup.fitToHeight).toBe(1);
      expect(sheet.pageSetup.horizontalDpi).toBe(300);
      expect(sheet.pageSetup.verticalDpi).toBe(300);
      expect(sheet.getImages()).toHaveLength(1);
      expect(sheet.getCell("A4").value).toBe(common.preliminary);
      expect(sheet.getCell("F4").value).toEqual(now);
      expect(sheet.getCell("E2").value).toBe(copy.brand.name);
      expect(sheet.getCell("E3").value).toBe(copy.brand.app);
      expect(sheet.getCell("B3").value).toBe(project.name);
    }

    const [summary, concrete, , plaster] = book.worksheets;
    const summaryValues = cells(summary).map((cell) => cell.value);
    expect(summaryValues).toEqual(
      expect.arrayContaining([
        project.client,
        project.location,
        project.notes,
        new Date(project.date),
      ]),
    );
    const lines = summarize(project.items.map(({ result }) => result));
    expect(lines.filter((line) => line.material === "tiles")).toHaveLength(2);
    lines.forEach((line, i) => {
      checkLine(summary, 7 + i, line, locale);
      expect(summary.getCell(7 + i, 5).value).toBeNull();
    });
    for (const item of project.items) {
      const sheet = book.getWorksheet(modules[item.input.module])!;
      expect(cells(sheet).map((cell) => cell.value)).toEqual(
        expect.arrayContaining([
          item.label,
          item.result.formulaVersion,
          new Date(item.createdAt),
          new Date(item.updatedAt),
          ...recap(item.input, { locale, copy }).map(({ label }) => label),
        ]),
      );
    }
    const priceFormulas = (sheet: ExcelJS.Worksheet) =>
      cells(sheet)
        .filter((cell) => cell.address.startsWith("E"))
        .map((cell) => cell.formula)
        .filter(Boolean);
    expect(priceFormulas(concrete).some((formula) => formula.includes("/1000"))).toBe(true);
    expect(priceFormulas(plaster).some((formula) => formula.includes("/1000000"))).toBe(true);
    const subtotals = cells(concrete).filter((cell) => cell.value === excel.itemTotal);
    const grand = cells(concrete).find((cell) => cell.value === excel.grandTotal)!;
    const references = subtotals.map(({ row }) => `F${row}`).join(",");
    expect(concrete.getCell(Number(grand.row), 6).formula).toContain(`SUM(${references})`);
  });

  it("keeps multi-page schedules readable when the item list grows", async () => {
    const project = projectFixture();
    const wall = project.items[2];
    project.items = Array.from({ length: 8 }, (_, index) => ({
      ...wall,
      id: String(index),
      label: String(index + 1),
    }));
    const { book } = await reopen({ project, locale });
    const trade = book.getWorksheet(modules.building)!;
    expect(trade.pageSetup).toMatchObject({
      fitToPage: false,
      scale: 75,
      fitToHeight: 0,
      printTitlesRow: "1:5",
      printArea: "A1:F" + trade.rowCount,
    });
    expect(trade.getCell("A4").value).toBe(common.preliminary);
    expect(book.worksheets[0].pageSetup.fitToHeight).toBe(1);
    expect(book.worksheets.at(-1)?.name).toBe(modules.tiling);
  });

  it("preserves past quantities and only flags sheets containing unapproved formulas", async () => {
    const project = projectFixture();
    project.items = project.items.slice(0, 1);
    const { result } = project.items[0];
    result.isPlaceholder = false;
    result.formulaVersion = "historical-0.6";
    result.materials[0].quantity = 52.678901234;
    const { book } = await reopen({ locale, project });
    expect(book.worksheets.map((sheet) => sheet.name)).toEqual([
      excel.summary,
      ...MODULES.map((key) => modules[key]),
    ]);
    for (const [index, sheet] of book.worksheets.entries()) {
      expect(cells(sheet).some((cell) => cell.value === common.preliminary)).toBe(false);
      expect(cells(sheet).some((cell) => cell.value === 52.678901234)).toBe(index < 2);
      if (index >= 2) {
        expect(sheet.getCell("A5").value).toBe(excel.emptyTrade);
        expect(sheet.getCell("E2").value).toBe(copy.brand.name);
        expect(cells(sheet).some((cell) => cell.formula)).toBe(false);
        expect(sheet.views[0].rightToLeft).toBe(locale === "ar");
      }
    }
    expect(cells(book.worksheets[1]).some((cell) => cell.value === "historical-0.6")).toBe(true);
  });
});

it("inserts manual breaks only between complete item schedules, including the last total", () => {
  const sheet = new ExcelJS.Workbook().addWorksheet("Example", {
    pageSetup: { fitToPage: true, fitToWidth: 1, fitToHeight: 0 },
  });
  // Five repeated header rows, four items and a final note longer than one line.
  for (let row = 1; row <= 86; row++) sheet.getRow(row).height = row === 86 ? 62 : 20;
  setPrintArea(sheet, [6, 26, 46, 66]);
  expect(sheet.model.rowBreaks.map(({ id }) => id)).toEqual([45, 65]);
  expect(sheet.pageSetup.printArea).toBe("A1:F86");
  expect(sheet.pageSetup.fitToPage).toBe(false);
});

it("shows project metadata without prices or warnings on an empty project", async () => {
  const project = projectFixture();
  project.items = [];
  const { book } = await reopen({ project, locale: "en" });
  expect(book.worksheets).toHaveLength(1 + MODULES.length);
  for (const page of book.worksheets.slice(1)) {
    expect(page.getCell("A5").value).toBe(en.excel.emptyTrade);
    expect(cells(page).some((c) => c.value === en.common.preliminary || c.formula)).toBe(false);
  }
  const values = cells(book.worksheets[0]).map((cell) => cell.value);
  expect(values).toContain(en.excel.empty);
  expect(values).toContain(project.name);
  expect(values).not.toContain(en.excel.summaryHint);
  expect(values).not.toContain(en.common.preliminary);
});

it("keeps project text inert and sends a safe UTF-8 download name", async () => {
  const project = projectFixture();
  project.items = project.items.slice(0, 1);
  project.name = '=HYPERLINK("link")';
  project.location = " \n@SUM(1,2)";
  project.notes = "+SUM(10,20)" + "أ".repeat(3000);
  project.client = "-SUM(A1:A2)";
  project.items[0].label = "\t=1+2";
  const { book } = await reopen({ locale: "en", project });
  const all = book.worksheets.flatMap(cells);
  expect(all.some((cell) => String(cell.value).startsWith("'=HYPERLINK"))).toBe(true);
  expect(all.filter((cell) => cell.formula).every((cell) => cell.formula.startsWith("IF("))).toBe(
    true,
  );
  expect(all.some((cell) => cell.hyperlink)).toBe(false);
  const name = exportFilename("../../الخرطوم\r\nx:bad\u202e" + "أ".repeat(200), now);
  expect(Buffer.byteLength(name)).toBeLessThan(255);
  expect(name).not.toMatch(/[\\/:\r\n\u202e]/);
  const header = attachmentHeader(name);
  expect(header).toContain(`filename*=UTF-8''${encodeURIComponent(name)}`);
  expect(header).toContain('filename="BlueSky_2026-10-15.xlsx"');
});
