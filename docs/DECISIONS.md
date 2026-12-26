# Engineering and product decisions

## Deployment

- Pin Node.js 24.x and pnpm 11.25.0 so Vercel uses the same major runtime and package manager as the tested checkout.
- Keep the opt-in Wi-Fi preview on one private IPv4 address with separate data, so sharing a test link never publishes the developer's local accounts.

## Identity and language

- Use the client-confirmed “بلو سكاي الهندسية” in `messages/ar.json` under `brand.name` so the interface, correspondence, workbooks and vector signatures share one spelling.
- Use the selected tower with outlined lettering and separate screen and full sizes to keep the mark legible on both light and dark backgrounds.
- Place home-link progress inside the emblem because authentication screens have no navigation bar.
- Keep the tower above the name for stationery and beside the name on screens so small headers leave room for the controls.
- Preserve the supplied original alongside the production artwork so the source is available for future revisions.
- Use an architectural drawing for the first action and a separate Sudanese skyline at the close so trade selection remains the focus.
- Interpret the portfolio hover as a gently moving sun and individual birds that steer away from the pointer, with the same response on touch and a stationary scene for reduced motion.
- Keep the crane on the home page with a real alpha channel in each AVIF and WebP size so both themes share the same artwork.
- Recompose the courtyard for phone sign-in and draw a riverfront for phone registration so the illustrations remain visible without displacing the first field.
- Show the Google action only when the provider has credentials so an engineer can use every sign-in method on offer.
- Pass the current language dictionary from the page or worksheet to the quantity formatter so the browser requires one set of trade terms.
- Place repeated print headings in page margins because negative fixed offsets can obscure quantities on an adjacent page.
- Keep the theme switch beside the language control in the main header and below the account forms so device mode remains optional in Settings.
- On account screens, place the company identity above the fields and keep the form in the first logical column so Arabic puts it on the right and the artwork stands alone.
- Start the estimator and home page with the entire form or illustration in the first HTML response to avoid rendering a short-lived skeleton first. Use a progress strip for slow link transitions and full skeletons for database-backed destinations.
- Use Zod Mini for the shared calculation schemas to reduce the amount of code that must load on site devices. Keep classic Zod for account and project forms.
- Keep dimension strings in their specified left-to-right order with invisible direction marks in Arabic, including when copying or opening a workbook.
- Use native grouped radio inputs inside segmented controls for built-in bidi keyboard handling and a smaller calculator bundle.
- Use schematic drawings with labels that focus measurement fields. Schematic geometry never determines a quantity.
- Keep the bridge blue and off-white to follow the client's direction about using the steel photograph for geometry.
- Use English and Sudanese trade Arabic from [the glossary](GLOSSARY.md) because the same phrases need to survive a round trip through forms, printing and Excel.
- Store the chosen UI locale on the device and the preferred correspondence language in the account so a shared device can switch languages without changing email preferences.
- Use Western digits by default for both languages and offer Arabic-Indic display through the shared number formatter because the underlying engineering values must remain portable.
- Keep ratios, version strings and fixed identifiers in their canonical order to avoid confusing a 1:6 mix with its inverse.
- Use ISO date-only strings for site dates, UTC for workbook audit timestamps and local browser time for interactive history to preserve the intended calendar day.

## Calculations and projects

- Treat all five [research-based examples](FORMULAS.md) as preliminary pending independent company approval because the site specifications and studies are still outstanding.
- Use the approximate FAO grade ranges for concrete version 1.1.0 and interpolate only for custom grades in gaps to retain the published example quantities across each range.
- Use explicit centimetres squared for direct tile input and metres squared for the surface so dimensions and areas are distinguishable.
- Use the field limits and unit thresholds in [constants.ts](../lib/calc/constants.ts) to catch implausible entries and keep display changes predictable.
- Accept up to six decimal places in typed measurements and preserve them in input recaps so engineers can detect transcription mistakes.
- Calculate using decimal arithmetic, store validated JSON numbers and apply display rounding at the edge so combined quantities never sum rounded values.
- Round pieces upward per item after allowances because a procurement count represents whole units.
- Aggregate base materials only where their identity and size agree so different blocks and different tile shapes keep independent prices.
- Display a live estimate after a short debounce and also provide an explicit submit action so keyboard users can focus and review the result.
- Hold the current tab's unfinished forms in session storage and the last valid guest offer for two hours on the same browser so an email link can open another tab without uploading a draft.
- Store project metadata, revision and up to 250 ordered calculation snapshots together in PostgreSQL JSONB so a single conditional write covers edits and ordering.
- Recompute incoming changes on the server and retain validated prior results for unchanged inputs to preserve historical formula versions.
- Show working values only when the formula version and approval flag still match to avoid attributing a new method to an older result.
- Serialize autosaves and allow a copy on a revision conflict so two editors cannot silently overwrite each other.
- Reorder within trade groups because the project and workbook present a fixed trade sequence.
- Delay project removal for an eight-second undo window and keep the last removed item snapshot for undo so accidental removals are recoverable.
- Generate Excel files on the Node server from validated inputs or owner-scoped records to keep ExcelJS out of the browser and prevent forged schedules.
- Keep the same six tabs in every project export and mark unused trades as empty so engineers can compare the same worksheet across revisions.
- Fit short worksheets to one page and insert breaks between items in long schedules because printer substitution can separate quantities from their headings.
- Keep prices in workbooks with summary-level defaults, unit conversion and explicit local overrides because the web app has no pricing database.

## Platform

- Use Next.js App Router with TypeScript, React Hook Form, Zod and next-intl to share input contracts while limiting interactive code to client components.
- Use locally maintained shadcn-style Radix primitives, Tailwind tokens, CSS transitions and Motion for row reordering to support keyboard access and both text directions.
- Import specialized styles from their routes and keep shared panels in the base sheet so the landing page can render without processing forms or project tables.
- Pin stable TypeScript 6 and ESLint 9 releases compatible with the selected Next lint plugins to avoid unsupported major combinations.
- Choose Better Auth with its Drizzle adapter because verified email, resets, Google OAuth and revocable database sessions work with the same Postgres deployment. [Better Auth options](https://www.better-auth.com/docs/reference/options)
- Disable automatic provider linking to keep control of an existing account independent of another provider using the same address.
- Use Drizzle migrations with Neon in hosted environments and local PGlite in development so a clean checkout starts without hosted credentials.
- Restrict the generated administrator to local development and grant hosted access only to a verified account because a reusable privileged password must never ship.
- Give administrators role, suspension, session, feedback and audit controls while retaining owner-only access to project contents as required.
- Use a per-response nonce for dynamic HTML, disable the Zod code-generation probe in the browser and restrict scripts by origin and nonce for production. [Next.js CSP guide](https://nextjs.org/docs/app/guides/content-security-policy)
- Cache only guest versions of both Quick Calculation pages and static assets in a release-specific service worker so no private data or queued server operation enters offline storage.
- Keep Vercel analytics and Speed Insights confined to production public pages with query strings removed to avoid recording calculations, auth links or project identifiers.
- Use the Frankfurt region for functions and hosted Postgres as an initial shared location for Sudan and Middle East traffic, then validate latency from field networks. [Vercel regions](https://vercel.com/docs/regions) [Neon regions](https://neon.com/docs/introduction/regions)
- Run quality checks using local package scripts because the client explicitly deferred CI.
- Pin patched transitive packages under ExcelJS and the migration tooling after the dependency audit identified advisories for [unzipper](https://github.com/advisories/GHSA-2756-j7rr-9464), [uuid](https://github.com/advisories/GHSA-w5hq-g745-h8pq) and [esbuild](https://github.com/advisories/GHSA-67mh-4wv8-2f99).
- Use a local [virtual screen reader](https://www.guidepup.dev/docs/virtual-screen-reader/testing-navigation) with Playwright for repeatable speech-order checks and retain native screen-reader review as a separate field check.
