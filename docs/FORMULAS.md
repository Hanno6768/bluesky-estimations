# Preliminary material estimates

**For testing only.** All five modules return `isPlaceholder: true` and a `formulaVersion`. Concrete is on `1.1.0` and the other four modules are on `1.0.0`. The estimates do not establish structural capacity, material suitability, code compliance or purchase quantities. Verify designs and quantities with the responsible engineer and supplier before use.

## How to read an estimate

[The calculation engine](../lib/calc/index.ts) accepts finite JSON numbers. Measurements and grades can have up to six decimal places. Extra decimal places trigger a field error. Calculated quantities retain their own precision. [Input limits](../lib/calc/constants.ts) catch entry mistakes. They do not define safe construction limits. Use net areas after deducting openings, or enter separate rectangles. The engine has no allowance for openings, labour, packaging or waste unless listed below.

### Concrete

Use the entered volume in m³ or multiply length, width and height in metres. Each material equals volume times its rate. The table adapts four example quantities from [FAO, Basic materials for construction, table 9](https://www.fao.org/fi/static-media/FI/CDrom/FAO_Training/FAO_Training/General/x6708e/x6708e03.htm). Each row uses the example without broken stone. The table gives approximate bands, with litres converted to cubic metres. The form accepts 10 through 50 MPa.

| Reference grade (MPa) | Cement (kg/m³) | Sand (m³/m³) | Gravel (m³/m³) |
| --------------------: | -------------: | -----------: | -------------: |
|                  7–10 |            175 |        0.375 |              1 |
|                 15–20 |            250 |        0.300 |              1 |
|                 25–35 |            350 |        0.450 |          0.800 |
|                 40–60 |            400 |        0.500 |          0.750 |

Within a band all grades use the same reference quantities. For example, 2 m³ at 25 MPa gives 700 kg of cement, 0.9 m³ of sand and 1.6 m³ of gravel. Only a custom value in a gap uses linear interpolation between the closest band boundaries. For example, 22.5 MPa falls midway between 20 and 25. The corresponding rates for 1 m³ are 300 kg, 0.375 m³ and 0.9 m³. This interpolation is a test assumption. The worksheet and on-screen breakdown identify the band or interpolation endpoints.

The earlier concrete preview (`1.0.0`) interpolated between the four single points 10, 20, 30 and 50 MPa. Existing snapshots retain those original numerical results. Updating one requires reviewing and saving the recalculation.

**Never use these figures as a mix design.** Strength also depends on water, aggregates, compaction and curing. The estimate omits these factors and any admixtures. [FAO, concrete properties and batching](https://www.fao.org/4/s1250e/S1250E08.htm)

### Mortar rates

Multiply the placed volume in m³ by both quantities in the selected row. The rates already account for the yield of the loose materials.

| Cement to sand | Cement (kg/m³) | Sand (m³/m³) | Basis                                                                                                                                      |
| -------------- | -------------: | -----------: | ------------------------------------------------------------------------------------------------------------------------------------------ |
| 1:4            |            380 |         1.07 | [CPWD 2023 rate analysis, items 3.4 and 3.9](https://cpwd.gov.in/Publication/CPWD_DAR_Vol_I_14092023-Civil.pdf#page=153)                   |
| 1:6            |            250 |         1.07 | [CPWD 2023 rate analysis, item 3.6](https://cpwd.gov.in/Publication/CPWD_DAR_Vol_I_14092023-Civil.pdf#page=153)                            |
| 1:8            |            185 |         1.10 | [FAO, table 3.16](https://www.fao.org/4/s1250e/S1250E09.htm), assuming [3.7 bags at 50 kg each](https://www.fao.org/4/s1250e/S1250E08.htm) |

### Building

Treat each half brick of thickness as one layer. The red brick exposes a 20 × 7 cm face with 10 cm depth. Both blocks expose a 40 × 20 cm face with 20 or 15 cm depth. These are assumed actual sizes. Entered wall dimensions are in metres.

1. Add 1 cm to both face dimensions for joints. Divide wall area in cm² by this enlarged face area and multiply by layers to get equivalent installed units.
2. Add 5% for breakage and round up once to whole pieces.
3. Wall depth equals the sum of the layer depths plus 1 cm between adjacent layers. From the wall volume, subtract the volume of the **unrounded installed units**. Add 15% to the remaining mortar volume and apply the selected 1:6 or 1:8 rates.

This assumes full joints. Hollow units, bond patterns and corners may require different quantities. We extend brick allowances to blocks for testing. [Brick Industry Association, Technical Note 10, pages 9–11](https://www.gobrick.com/media/file/10-dimensioning-and-estimating-brick-masonry.pdf#page=9)

### Plastering

Multiply area in m² by thickness in cm divided by 100. Apply the 1:4 rates to this uniform layer. The ratio is fixed by the product brief. Uneven surfaces and site losses are excluded.

### Painting

One primer coat uses `area / 30` US gallons. Finish paint uses `area × coats / 35` US gallons. The selected one to three coats apply only to finish paint. The two coverage assumptions in m² per US gallon fall within published ranges for [Coronado PVA primer](https://www.benjaminmoore.com/en-us/product/pva-primer/100-11) and [BEHR interior eggshell](https://www.behr.com/products/interior-paint/premium-plus-interior/premium-plus-interior-eggshell-enamel/). Actual coverage depends on surface and product. Gallons remain fractional.

### Tiling

Compute tile area in cm² directly or by multiplying its sides in cm. Pieces equal `ceil(surface m² × 10,000 × 1.10 / tile cm²)`. The 10% covers cutting and loss on simple layouts. [MSI, tile allowances](https://www.msisurfaces.com/marble-tile-installation/)

Only the original surface area receives a bed. Multiply that area by bed thickness in metres and apply the 1:4 rates. The bed ratio follows the example in [CPWD item 11.38](https://cpwd.gov.in/Publication/CPWD_DAR_Vol_I_14092023-Civil.pdf#page=818). Grout, slurry, adhesive and layout-specific cuts are excluded.

## Reviewing a calculation

`calculate(input)` and the five module functions return the same validated, versioned result. For a live preview, `calculateWithWorking(input)` returns `{ result, working }` from a single calculation. Read `working.module` to select the matching fields of `CalcWorking`. `WorkingKey` lists the numeric fields.

- Concrete shows the volume, reference range or interpolation endpoints, and rates per m³.
- Masonry shows layers, unit face area including joints, and joint volume before loss. Both masonry and tiling show fractional installed units before allowances and rounding.
- Mortar volume includes applicable losses. Rates apply to that volume. For plaster and tile beds the thickness is in metres.
- Paint and primer areas include their respective coat counts.

Save only `result` with the input. The breakdown uses the current formula. Check `isCurrentResult` before presenting a fresh breakdown beside a saved estimate.

## Totals and display

- Add base quantities with decimal arithmetic before converting units. Snapshots store JSON numbers. Only piece counts round up per entry.
- Each masonry product is distinct. A tile and its rotation share a total. Different shapes stay separate. Area-only entries group by area and stay separate from entries with known dimensions. Verify product specifications before ordering, especially sand grade, tile finish and paint colour.
- Show tonnes from 10,000 kg and cm³ below 0.01 m³. For entered values, `formatNumber(value, locale, digits, "input")` and `numberFormat(value, "input")` preserve up to six decimal places. Results normally show up to three decimal places. Small results retain up to three significant digits, capped at twelve decimal places.
- Both languages default to Western digits. The web formatter supports Arabic-Indic digits. Excel preserves numeric cells and applies the viewer's regional settings.

## Replacing a formula

1. Find `TODO(FORMULA)` in the relevant [module](../lib/calc/). Update its method and the affected constants. Review all consumers of shared rates.
2. Put independently checked examples in [calc.golden.test.ts](../tests/unit/calc.golden.test.ts). The current examples verify provisional arithmetic only. Run `pnpm exec vitest run tests/unit/calc`.
3. Bump each affected version. Change its placeholder flag only after approval and update the contract tests and assumptions. Keep previous snapshots intact until explicitly recalculated. A schema change also needs backward-compatible reading or a migration.
