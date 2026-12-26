# Excel export

`POST /api/export` returns a private, uncached Excel workbook. The browser calls `downloadExport` from `@/lib/export/download`. Each request uses JSON, a same-origin session where available, a required `locale` of `en` or `ar`, and an optional `digits` preference of `latn` or `arab`.

## Quick estimate

```json
{
  "locale": "ar",
  "input": { "module": "painting", "method": "area", "area": 45, "coats": 2 }
}
```

Guests and signed-in users can export one estimate. The server validates the input and calculates the result. The workbook contains one localized worksheet with the original inputs, units, intermediate working values, formula version, materials, export time and applicable preliminary notice. Input cells retain up to six decimal places. The intermediate rows can be collapsed in Excel.

## Saved project

```json
{
  "locale": "en",
  "projectId": "3b7a8f2a-79ba-4680-9e03-be8be5b22e90"
}
```

The route requires authentication and loads the project using the session owner's ID. Only saved data is included. A missing project and a project belonging to another owner both return `404`. The route rejects client-supplied results and unknown request fields. Origin validation, a 64 KiB request limit and a limit of 10 requests per minute apply to both exports.

The first sheet contains project details, revision and dates, and material totals grouped by product and compatible units. The next five sheets follow the same trade order in every project. A trade with no calculations shows an empty message and has no pricing formulas. Each item retains its saved result, original inputs, formula version and timestamps. Older records retain their saved quantities. Only items matching the current formula version and approval flag receive a regenerated calculation breakdown. A preliminary result places a warning on its module sheet and on the summary. Print titles repeat it on every page.

## Print layout

Each worksheet has an A4 print area. Short schedules fit on one page, including when the printer substitutes Letter. Longer trade sheets use a 75% scale and page breaks between complete items. The height budget includes the repeated header, the final total and the pricing note. Long summaries flow over as many pages as needed. Preview the workbook if you change column widths, row heights, print settings or paper size.

## Working with prices

- Enter a price per displayed unit in the highlighted cells. Use one currency per workbook. The app does not store prices.
- For projects, enter prices on the summary to populate the module sheets. The workbook converts the rate when an item uses kilograms and the project uses tonnes, or when a small volume uses cm³ and the project uses m³.
- Typing over an inherited price creates a local override. It changes the module sheet only. Use the summary for a project estimate with consistent rates. Avoid adding the summary to the module totals.
- Cost cells remain blank until there is a numeric price. Zero is a valid price. Totals include priced lines only. Quantities retain their underlying numeric precision. Totals use unrounded products.
- Arabic sheets use right-to-left layout. Labels and text follow the selected language and digit preference. Excel controls numeric separators and digit shapes on numeric cells. Timestamps use UTC. The file name includes the project or module name and the ISO export date.

## Verification

Run `pnpm exec vitest run tests/unit/export.test.ts tests/unit/export-route.test.ts`. The tests reopen generated workbooks in ExcelJS and inspect worksheet direction, print setup, prices, formulas, quantities, warnings, timestamps and localized text. They exercise the endpoint with mocked authentication, data access and rate limiting.

For a native Excel check, export a project with two concrete items whose combined cement quantity is at least 10 tonnes while each item remains below 10 tonnes. Enter 1,000 per tonne on the summary. Both item sheets or sections should show 1 per kilogram. Replace one inherited price and confirm that only its local cost and module total change. Check the print preview in both languages.
