# Release checks

## Local results

Checked on 26 December 2026 on Windows using the pinned toolchain and Chrome against a production build. The development preview uses a separate database. Tests generate their own accounts and verification messages.

| Check                                  | Result                                                                |
| -------------------------------------- | --------------------------------------------------------------------- |
| Strict TypeScript, ESLint and Prettier | Passed                                                                |
| Production build                       | Passed                                                                |
| Vitest                                 | 170 tests passed in 10 files                                          |
| Playwright                             | 60 tests passed across four Chrome configurations                     |
| Registry audit                         | No advisories reported by `pnpm audit` for the pinned dependency tree |

The browser suite exercises the navbar on both themes, phone-specific authentication scenes, placement of the company logo above the fields, desktop form position after direction changes, each calculator drawing and its field targets, the interactive skyline, its pause control and the reduced-motion alternative. Image tests check transparency and an opaque foreground for all five responsive AVIF and WebP sizes. Separate tests compare the approved logo outlines and alpha channels across themes for the horizontal and stacked artwork, small logo and tower, check every ink against the surface color and verify both maskable icons. A throttled navigation test confirms that the wait indicator stays inside the emblem and that the old full-width strip never appears over the form. The suite covers all five calculators, rejected inputs, mobile and desktop layouts in both languages, language changes with work in progress, quick and project workbooks, copy and print, and offline calculation. It checks the sign-up and password flows using private local mail. A rate-limit response is exercised in all four browser projects, including the device-local retry time, retention of the email address and absence of an automatic resubmission. Project tests cover guest handoff, item grouping and ordering, undo, summaries, competing writes and isolation from a second account. The workbook tests reopen the generated OOXML files with ExcelJS and inspect cells, formulas, direction, warnings and freeze panes. Empty and partly filled projects retain the same six sheets as a full project.

Chrome produced tagged A4 printouts from sample inputs. Each single calculation occupied one page. A seven-item, five-trade example occupied four pages in English and five in Arabic. A visual review of all eleven pages checked the company name, formula status, units, input and material order, margins and page breaks. The unequal dimensions were checked in both directions. Page headers in other browsers depend on support for CSS page margin boxes.

### Native Excel

The production API generated disposable files in both languages for one quick estimate and projects with zero, three, seven and nine items. A separate desktop Excel 16 instance opened the files read-only. Tests checked the company symbol, sheet directions, frozen panes, blank prices, a zero price, clearing a price, several fractional prices, item overrides and roll-up across trades. A mixed-unit example verified tonne-to-kilogram and m³-to-cm³ unit prices. The workbook files retained their original hashes after closing.

The printer substituted Letter for A4 on this machine. A single estimate printed on one page in each language. The seven-item example printed on six pages including all five trades. In the nine-item example, seven separate walls filled four pages with repeated warnings. The whole workbook printed on nine pages in each language. A print preview on the target printer is still advisable, particularly after changing column widths or adding rows.

## Accessibility

Width checks use 320, 360, 390, 430, 576, 720, 768, 816, 864, 900, 1024, 1200, 1366, 1920 and 2560 CSS pixels. Checks include keyboard navigation, accessible field descriptions, invalid-field focus, the result announcement and the browser accessibility tree. The test runner also scans rendered documents with axe. Guidepup runs a virtual reader against the result and input regions. It checks the order of the preliminary notice relative to the quantities, plus validation, materials and units in English and Arabic. Separate browser checks exercised keyboard shortcuts, mixed-direction fields and touch targets on mobile. All five account screens were also checked across 80 combinations of language, screen and viewport, from 320 × 600 to 1440 × 920. The checks verify a standalone brand link, no navigation bar, no overlap and no horizontal overflow. Header testing also covered 140 combinations of viewport width, locale and theme, including both sides of the navigation and tool breakpoints.

These checks cover specific flows. Before release, test for native speech and pronunciation in both languages with an engineer using a screen reader, at increased zoom and with reduced motion. Focus on the spoken order of mixed-direction quantities and units, live validation, command palette focus return, project changes and a lost connection.

## Mobile Lighthouse

Mobile audits used the production build on loopback with a fresh page load per test. Lighthouse used its standard mobile simulation. Scores are local lab results and can vary with the machine, network and server load.

| Path        | Performance | Accessibility | Best practices | SEO |
| ----------- | ----------: | ------------: | -------------: | --: |
| `/en`       |          97 |           100 |            100 | 100 |
| `/ar`       |          96 |           100 |            100 | 100 |
| `/en/quick` |        97.5 |           100 |            100 | 100 |
| `/ar/quick` |        95.5 |           100 |            100 | 100 |

The tables show medians of 8 runs per route with Lighthouse 13.9.1 and Playwright’s Chrome Headless Shell 161, using the default mobile settings. The order of the four routes rotated to balance first loads and immediate predecessors. The last column lists each performance score in measurement order.

| Path        | First contentful paint | Largest contentful paint | Total blocking time | Layout shift | Performance runs               |
| ----------- | ---------------------: | -----------------------: | ------------------: | -----------: | ------------------------------ |
| `/en`       |                 1.09 s |                   2.14 s |               94 ms |         0.00 | 76, 98, 98, 93, 96, 98, 96, 99 |
| `/ar`       |                 1.08 s |                   2.13 s |              182 ms |         0.01 | 91, 96, 96, 98, 79, 94, 97, 97 |
| `/en/quick` |                 1.09 s |                   1.09 s |              178 ms |         0.00 | 98, 97, 90, 99, 90, 97, 98, 98 |
| `/ar/quick` |                 1.09 s |                   1.16 s |              237 ms |         0.00 | 47, 91, 97, 96, 82, 95, 97, 96 |

All four median performance scores reached the 95 target on this run. Individual results varied. In an earlier three-run check with fixed page order, the performance medians were `/en` 98, `/ar` 97, `/en/quick` 83, `/ar/quick` 97. The Windows host ran the development preview concurrently and had limited free memory. Recheck the hosted site on a dedicated test machine and the intended devices. The lowest score came from the first Arabic calculator run. It recorded 12.58 seconds of total blocking time. The host reported between 159 and 400 MB free at the audit checkpoints. This association alone cannot establish a cause. No scored runs were removed.

## Reproducing the checks

From the root of a clean checkout, install with `pnpm install --frozen-lockfile` and run the commands under [quality checks](../README.md#quality-checks). Use one Playwright worker on a laptop so that the applications and browsers fit in memory. Never point the browser tests at production. The production preview for the mobile audit must use a different loopback origin from the live development server so its worker cannot intercept development requests.

## Before real use

- Have the responsible engineer review [the numerical assumptions](FORMULAS.md) and sign off independent reference cases for each module. Keep the preliminary flag on every unapproved method.
- Review [trade vocabulary](GLOSSARY.md) with the Sudanese team. The client has confirmed the Arabic name.
- Verify the target environment's hosted PostgreSQL branch, email sender, OAuth callback, origin, rate limits and administrator role with the intended owner.
- Recheck the hardened hosted preview on a real site connection, including installation, offline restart, safe reconnection, email delivery and printing from the target site.
- Test a database restore separately from production and document the recovery owner before accepting live project data.
