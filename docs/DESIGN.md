# Blue Sky design system

## Direction

A site engineer needs to see the measurements and the material schedule together. The working pages use a calm, high-contrast drafting palette, aligned values and persistent units. The entry page uses a detailed architectural illustration, a measured grid and five small trade drawings to make each starting point recognizable. The amount of illustration decreases as the density of numerical information increases.

The footer combines Meroë, a camel caravan, the Nile truss bridge, a ferry, the curved hotel and the open crown of the telecommunications tower. Its silhouettes follow the supplied views. The bridge uses off-white and blue linework. The gold sun sits behind the pyramids and the first bridge span. The arrangement is a montage, so no geographic scale or single viewpoint is implied.

The construction illustration belongs to the landing page. AVIF and WebP sources retain actual transparency at five widths, so the drawing grid continues through the sky even in dark mode. The [asset tests](../tests/unit/graphics.test.ts) sample each corner and check that the building still has solid detail.

On desktop, sign-in, registration, verification and recovery use the first grid column for the form and a text-free second column for the illustration. Document direction puts the form on the left in English and on the right in Arabic. The company mark and name sit above the form and link home. Keep language and appearance directly below the form, without a site navigation bar.

At 51 rem and below the authentication area uses an illustrated strip above the form. The returning visitor sees the arched courtyard entrance. The new account view looks over a sailboat, bridge and the Khartoum riverfront. Each composition uses its own 1000 by 430 drawing area. The scenes use a short entrance motion and settle without looping. Rebuild these views and the footer from the repository root with `node scripts/skyline.mjs`.

## Tower logo

The client selected the restored tower. Keep the [supplied source](../public/brand/logo.png) intact. The approved [artwork](../public/brand/) has two optical sizes. Full uses twelve rows of windows and hand-drawn, high-contrast Latin capitals. Compact uses seven rows with wider openings, thicker strokes and a larger second line. The stacked version preserves the proportions of the supplied tower above the two English lines. Its Arabic counterpart places the complete name on one line below the tower. Navigation and authentication use the compact horizontal drawing. A separate symbol pairs with editable, localized text in Excel and print. App icons sit on a dark square with a protected center for device masks. A simplified tower works at favicon scale.

| Surface | Name    | Tower   | Accent line | Lowest contrast |
| ------- | ------- | ------- | ----------- | --------------- |
| Paper   | #06293F | #035272 | #055675     | 7.68∶1          |
| Night   | #FFFFFF | #FFFFFF | #A0E5FF     | 11.93∶1         |

The Arabic wordmark uses the confirmed `brand.name` entry. In the horizontal layout, its symbol sits on the right, preserving the perspective. Both scripts use standalone transparent SVGs with outlined lettering. Fontkit shapes the Arabic names before outlining and runs only when regenerating the artwork. The light and dark pairs share identical paths and layout boxes. The root theme or system preference determines visibility. Keep one accessible name on the home link. On a slow navigation the indicator temporarily covers just the tower.

Run `pnpm brand:generate` after an approved change and review the results in `/en/brand-preview` and `/ar/brand-preview` locally. Selecting a logo downloads the SVG. The [drawing script](../scripts/brand-variants.mjs) and [dimensions](../lib/brand-sizes.json) also produce the Excel PNG and launcher icons. Use `pnpm brand:social` with Playwright Chromium installed to regenerate the social cards. Set `PLAYWRIGHT_CHANNEL=chrome` to use an existing Chrome installation. All output is committed so builds need no image generation. [Tests](../tests/unit/brand.test.ts) validate both colorways, transparency, icon boundaries and the contrast of every ink against the page colors.

## Tokens

Edit [base.css](../styles/base.css) for the theme and [globals.css](../app/globals.css) for the Tailwind mappings. Shared page and control rules live in the base sheet. Import the feature stylesheets at page level. Keep their selectors scoped because the App Router can retain styles after navigation. On the estimate routes, print styles load last so they can override the screen grid. The dark tokens apply to an explicit choice or a matching system preference. Print sets a light palette regardless of screen preference.

| CSS variable       | Light            | Dark    | Use                                 |
| ------------------ | ---------------- | ------- | ----------------------------------- |
| `--paper`          | #FAF9F4          | #0D212B | Page and header                     |
| `--card`           | #FFFFFF          | #142E3A | Inputs, panels and dropdowns        |
| `--ink`            | #102C3D          | #EDF7F8 | Headings, labels and entered values |
| `--soft`           | #344F5D          | #D0DFE5 | Readable supporting text            |
| `--muted`          | #546A75          | #AEC5CE | Units and timestamps                |
| `--line`           | #D3DEE0          | #35515E | Non-interactive dividers            |
| `--edge`           | #718A94          | #6C8B99 | Stronger edges                      |
| `--accent`         | #096889          | #83D6EF | Primary action, quantity and focus  |
| `--notice`         | #FFF5DB          | #3A3021 | Preliminary estimates               |
| `--notice-ink`     | #754908          | #FFDA85 | Text inside the notice              |
| `--danger`         | #AC2929          | #FF9E95 | Validation and deletion             |
| `--green`          | #196849          | #87DDAF | Calculation and save state          |
| `--night`, `--sun` | #102C3E, #FFC238 | Same    | Landing actions and skyline         |

The home page uses the crane's yellow for the primary entry point. The type, measurements and grid carry through to the calculators. Shadows stay modest on working surfaces. The primary button text uses `--on-accent`. Status always has a textual equivalent. The default radius is `0.65rem`. Input groups share an edge, panels use up to `0.95rem`, and menus and dialogs reserve a deeper `--popup` shadow. Flat surfaces and fine dividers keep the results easy to scan.

## Typography

All font files are served locally with Next Font. Latin uses Manrope. Noto Sans Arabic supplies the Arabic script, with greater line height and room for diacritics. Source Serif 4 italic is reserved for Latin emphasis on the landing page. IBM Plex Mono, tabular figures and isolated digit runs make engineering data easy to compare.

The Arabic interface uses a local 400–800 variable subset. It keeps the standard Arabic block, extended characters, joining controls, diacritics and shaping features. The English header uses a smaller subset for the language name. The [compiled fonts and license](../app/fonts/) are included. To regenerate after changing the language name, install FontTools 4.69.1 and Brotli 1.2.1 in a Python environment and run `python scripts/subset-fonts.py` after `pnpm install`.

| Level             | Typical size | Rule                                         |
| ----------------- | ------------ | -------------------------------------------- |
| Landing title     | 32–82 px     | Fluid scaling, second line in accent         |
| Work page title   | 32–52 px     | Short and task-specific                      |
| Section title     | 22–29 px     | Start aligned and balanced                   |
| Body and controls | 16–17 px     | Comfortable input size on phones             |
| Labels and units  | 13–15 px     | Keep symbol attached to the field            |
| Material values   | 16–24 px     | End aligned with a separate unit column      |
| Provenance        | 12–14 px     | Version and timestamp, kept legible in print |

Typography scales in rem. English and Arabic use independent line heights. Directional arrows and navigation follow the writing direction. Numbers, mix ratios and dimensions are isolated so the first component of a ratio remains cement. Compound measurements use the multiplication sign.

## Spacing and responsive rules

- Use a 4 px rhythm. Tight groups use 8 or 12 px, form rows use approximately 20–24 px, and major sections use 36–80 px.
- The main shell caps at 81 rem. The paired calculator caps at 76 rem. Side gutters grow with the viewport.
- The home page has a single divided trade index that turns into full-width rows below 51 rem. The action and the material list share one link.
- A shared five-way selector keeps all trades reachable on a phone. The form and results stack at 54 rem and below. At 36 rem, the third concrete dimension gets a full row.
- Project items group by trade. Expand one to compare inputs, working, version and times. The project summary stays beside the items where space permits. Administrative tables use labelled stacked rows on smaller displays and retain an internal scroll region at larger sizes.
- Each material schedule measures its own available width. At 21.5 rem or less the unit moves beneath the quantity. Decimal values stay on a single line while product names can wrap.
- At 60 rem and below the navigation moves into a keyboard-accessible drawer. On working pages, language and the day or night toggle remain in the sticky header. Device mode is in Settings. The skyline has a recomposed mobile version instead of cutting landmarks off at the edges.

## Components and states

[Shared UI](../components/ui/) follows the shadcn source-component pattern with Radix primitives. Use a button for a state change, a link for navigation, radio groups for mutually exclusive choices and native selects or dates for compact lists. Each field retains its label, unit and inline error. Keyboard focus uses an offset ring. Dialogs and menus support Escape. Meaningful actions have localized names.

The empty results area shows a [measurement drawing](../components/estimate/measurement-guide.tsx). Its labels move focus to the corresponding inputs, and focusing a field highlights the matching dimension. The diagram is schematic. It cannot supply missing dimensions or generate a result.

A result belongs to the exact set of active, validated inputs. Discard it when those inputs become invalid. Show the preliminary notice before the quantities and keep it attached to copied, printed and exported output. Distinguish fractional working values from whole-unit purchase counts. The calculation breakdown is available on demand. Save state and errors stay visible during project edits.

The first render is readable without waiting for motion. A short logical-direction transition marks route changes. Quantities move a few pixels into place, with no intermediate invented numbers. Motion animates project reordering. CSS handles expandable rows, focus, loading and button feedback. Respect reduced motion in both paths.

The skyline has three layers. A simple disk behind the buildings follows the pointer and rises when approached. The foreground SVG keeps its geometry. Each bird in the sky has an independent wing beat and a flight path that bends away from a pointer or touch. The [motion controller](../components/illustrations/river-motion.ts) pauses when offscreen, when the tab is hidden, or when reduced motion is enabled. The geography stays fixed in Arabic and the direction of flight reverses.

The skyline pause control stops the flock and the sun in place. With reduced motion enabled, the scene starts still and needs no pause control.

The print layout places the combined schedule before the item sheets. Browsers with page margin box support repeat a localized company name and preliminary status above the printable area. The company mark is a print background. Body notices remain beside each provisional calculation independently of background printing and page header support.

## Updating artwork

- Edit [skyline.mjs](../scripts/skyline.mjs) and run `node scripts/skyline.mjs` to regenerate both skyline sizes and the mobile account illustrations. Inspect at 320 px and at desktop width.
- Keep the crane exclusive to the home page. Every WebP size has real alpha transparency, including the gaps in the trusses. The [courtyard](../public/art/courtyard.svg) and [desk drawing](../public/art/plans.svg) distinguish the sign-in and Projects introductions. The site drawing has multiple WebP sizes. Its responsive source is in [site.tsx](../components/illustrations/site.tsx).
- To rebuild localized Open Graph images, install Chromium for Playwright and run `node scripts/social-images.mjs`. Set `PLAYWRIGHT_CHANNEL=chrome` for an installed Chrome browser.
- Review any change with keyboard, light and dark modes, both locales and print preview. Keep the [Sudanese vocabulary](GLOSSARY.md) synchronized.
