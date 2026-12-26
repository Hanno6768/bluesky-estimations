import {
  CM3_PER_M3,
  KG_PER_TONNE,
  materialKey,
  numberFormat,
  scaleMaterial,
  type MaterialLine,
  type Unit,
} from "@/lib/calc";
import { materialName, materialUnit } from "@/lib/presentation";
import type { SheetLayout } from "./layout";

const priceFormat = "#,##0.00########";
const costFormat = "#,##0.00";
type PriceLink = { reference: string; unit: Unit };
export type PriceLinks = Map<string, PriceLink>;

function defaultPrice({ reference, unit }: PriceLink, target: Unit) {
  // An item can be displayed in kg while its combined project total is in tonnes.
  // Likewise a cm³ item can contribute to an m³ total.
  let factor = "";
  if (unit === "t" && target === "kg") factor = `/${KG_PER_TONNE}`;
  else if (unit === "m3" && target === "cm3") factor = `/${CM3_PER_M3}`;
  else if (unit !== target) throw new Error("Incompatible price units");
  return { formula: `IF(ISNUMBER(${reference}),${reference}${factor},"")`, result: "" };
}

/** Return the subtotal row. A numeric zero price counts as a deliberate entry. */
export function materials(
  page: SheetLayout,
  row: number,
  lines: readonly MaterialLine[],
  prices: PriceLinks,
  kind: "summary" | "quick" | "module",
  subtotal = false,
) {
  const {
    copy: { excel },
    sheet,
  } = page;
  [
    excel.number,
    excel.material,
    excel.quantity,
    excel.unit,
    excel.unitPrice,
    excel.totalCost,
  ].forEach((label, i) => page.cell(row, i + 1, label, "header", i + 1, "center"));
  sheet.getCell(row, 5).note = excel.pricingComment;

  const start = row + 1;
  lines.forEach((raw, i) => {
    row++;
    const line = scaleMaterial(raw);
    const key = materialKey(raw);
    const link = prices.get(key);
    if (kind === "module" && !link) throw new Error("Missing summary material");
    if (kind === "summary") {
      const sheetName = sheet.name.replaceAll("'", "''");
      prices.set(key, { reference: `'${sheetName}'!$E$${row}`, unit: line.unit });
    }
    page.cell(row, 1, i + 1, "muted", 1, "center");
    page.cell(row, 2, materialName(line, page), "text");
    page.cell(row, 3, line.quantity, "text").numFmt = numberFormat(line.quantity);
    page.cell(row, 4, materialUnit(line, page), "text", 4, "center");
    const price = page.cell(row, 5, link ? defaultPrice(link, line.unit) : null, "price");
    price.numFmt = priceFormat;
    price.dataValidation = {
      type: "decimal",
      operator: "greaterThanOrEqual",
      formulae: [0],
      allowBlank: true,
      showErrorMessage: true,
      errorStyle: "stop",
      errorTitle: excel.unitPrice,
      error: excel.priceError,
    };
    const cost = { formula: `IF(ISNUMBER(E${row}),C${row}*E${row},"")`, result: "" };
    page.cell(row, 6, cost, "cost").numFmt = costFormat;
  });

  return total(page, row + 1, `F${start}:F${row}`, subtotal);
}

export function total(page: SheetLayout, row: number, cells: string, subtotal = false) {
  const { excel } = page.copy;
  const style = subtotal ? "subtotal" : "total";
  page.cell(row, 1, subtotal ? excel.itemTotal : excel.grandTotal, style, 5);
  const value = { formula: `IF(COUNT(${cells}),SUM(${cells}),"")`, result: "" };
  page.cell(row, 6, value, style, 6, "right").numFmt = costFormat;
  return row;
}
