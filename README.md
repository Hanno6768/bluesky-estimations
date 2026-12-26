# Blue Sky Engineering Inc. · Material Estimator

A bilingual construction takeoff app for concrete, masonry, plastering, painting and tiling. Use a calculator without an account or combine multiple labelled estimates in an owner-only project. The Arabic interface uses Sudanese site terminology throughout.

**All five formulas are preliminary.** The included references are test assumptions. A qualified engineer must approve the quantities and mix designs before procurement or construction. See [formula bases, limits and worked examples](docs/FORMULAS.md).

## Start locally

Use Node.js 24 LTS and pnpm 11. The lockfile and `packageManager` field pin the tested package set.

```sh
pnpm install && pnpm dev
```

Open [English](http://localhost:3000/en), [العربية](http://localhost:3000/ar) or [Quick Calculation](http://localhost:3000/en/quick). Use the exact origin `http://localhost:3000` for sign-in, project writes and export. If you use a different loopback name or port, set `BETTER_AUTH_URL` to match.

A clean development checkout needs no external credentials. On the first database operation, Drizzle applies the committed migrations to PGlite in `.local/postgres`. Initialization can take a moment. Local email messages appear as JSON in `.local/mail/`. Open the newest matching message's `url` in the same browser to verify, reset a password or confirm account deletion. Keep these files private. Local credentials, sessions and workbooks must stay out of source control.

### Preview on phones over private Wi-Fi

On the host, run `pnpm build` once after source changes. In a new PowerShell window, replace the example IP below with the PC's current Wi-Fi IPv4 address from `ipconfig`. Use a trusted private network.

```powershell
$env:LOCAL_DEVELOPMENT = "1"
$env:LOCAL_DATA_DIR = ".local/lan-preview"
$env:LOCAL_LAN_PREVIEW = "192.168.1.20"
$env:BETTER_AUTH_URL = "http://${env:LOCAL_LAN_PREVIEW}:3000"
pnpm start --hostname $env:LOCAL_LAN_PREVIEW --port 3000
```

Open the exact URL in `BETTER_AUTH_URL` on devices using the same Wi-Fi. Add `/en` or `/ar` to choose a language. Leave the host awake and stop the preview with Ctrl+C. If the IP changes, restart with the new address. There is no need for router port forwarding.

This HTTP preview uses a separate test database. Verification links go to `.local/lan-preview/mail/` on the PC. Use test data and disposable passwords only. Offline installation and some clipboard features need HTTPS. The preview requires a matching private IPv4 address, the dedicated data directory and local mode. Hosted databases and Vercel cannot use this opt-in.

### Tower logo

Download the approved tower SVGs from the local [English](http://localhost:3000/en/brand-preview) or [Arabic](http://localhost:3000/ar/brand-preview) gallery. The original stacked logo, horizontal logo, screen logo and tower each have versions for light and dark surfaces. The app switches automatically with the theme. Run `pnpm brand:generate` for the icons, logos and Excel mark, and `pnpm brand:social` for the localized link previews. See [design notes](docs/DESIGN.md#tower-logo).

### Administrator access

With the local server stopped, run `pnpm auth:bootstrap` once per new development database. It generates a verified administrator with a random address and password in `.local/admin.json`. Existing credentials are preserved. Sign in and open [Administration](http://localhost:3000/en/admin) from the account menu. Change the password in Settings, store it securely and remove the credentials file when no longer needed.

Administrators can search accounts, grant or revoke roles, suspend or restore users, end sessions, review platform counts and recent administrative activity, and resolve anonymous feedback. Private estimates remain restricted to their owners. The last active administrator is protected.

For a hosted instance, create and verify your account through the app, then run `pnpm admin:grant owner@example.com` using the intended database environment and your actual verified address. Sign in again. The local bootstrap utility is unavailable for hosted databases.

## Using the estimator

1. Select a trade on the home page. Enter plain numbers in the displayed units, using a dot or Arabic decimal separator and up to six fractional places.
2. Select a label in the measurement drawing to focus its field. Review the input recap and expand the assumptions to see rates, intermediate quantities and source links. Changing to an invalid measurement immediately removes the result.
3. Use **Save to project**, **Copy results**, **Print** or **Export Excel**. A recent valid guest calculation is offered on the same device after verification. Confirm its details before saving.
4. In Projects, add, rename, duplicate and reorder items within a trade. Watch for the saved indicator. A competing edit offers reload or save as a copy. Only saved revisions can be exported.
5. Enter prices in highlighted cells on the Excel summary. Item sheets inherit them, including unit conversions. Totals include priced lines only. See [Excel behaviour](docs/EXPORT.md).
6. Press Ctrl+K or ⌘K to search. Use Enter to calculate, Escape to close dialogs and ? for shortcut help. Switch language and appearance from the header or the controls below the sign-in and registration forms. Settings also offers the system theme, numeral style and account options.

Production builds register an installable service worker. After a completed online installation, either locale's Quick Calculation works offline. The worker caches guest documents, local fonts, scripts and artwork. It never queues writes or caches private HTML, API responses or project data. Reconnect to sign in, save or export. The development server leaves the worker disabled to avoid stale hot reloads.

## Project map

| Path                                                | Responsibility                                                       |
| --------------------------------------------------- | -------------------------------------------------------------------- |
| `app/[locale]/`                                     | Localized routes, metadata, route skeletons and errors               |
| `app/api/`                                          | Auth, projects, workbook, feedback and admin boundaries              |
| `components/{accounts,estimate,projects,shell,ui}/` | Feature UI, navigation and accessible shared controls                |
| `lib/calc/`                                         | Pure, versioned, unit-aware calculation contracts and working values |
| `lib/contracts/`, `lib/server/`                     | Validation, ownership, persistence, mail and rate limiting           |
| `lib/export/`                                       | Excel layout, pricing formulas, filename safety and download         |
| `i18n/`, `messages/`, `lib/presentation.ts`         | Routes, English and Arabic terms, units and recaps                   |
| `migrations/`                                       | Reviewed Drizzle migrations and snapshots                            |
| `styles/`, `public/`, `scripts/`                    | Design tokens, artwork, worker source and maintenance commands       |
| `tests/unit/`, `tests/e2e/`                         | Vitest and Playwright coverage                                       |

## Quality checks

| Command                                | Purpose                                                              |
| -------------------------------------- | -------------------------------------------------------------------- |
| `pnpm typecheck`                       | Generate Next route types and run strict TypeScript                  |
| `pnpm lint`                            | Next and TypeScript ESLint with zero allowed warnings                |
| `pnpm format` / `pnpm format:check`    | Write or verify Prettier formatting                                  |
| `pnpm test` / `pnpm test:watch`        | Unit, workbook and isolated database tests                           |
| `pnpm build` / `pnpm start`            | Production build and production server                               |
| `pnpm test:e2e`                        | Production browser tests in English and Arabic on desktop and mobile |
| `pnpm db:generate` / `pnpm db:migrate` | Generate or apply database migrations                                |
| `pnpm auth:bootstrap`                  | Local-only administrator creation                                    |
| `pnpm admin:grant <verified-email>`    | Grant access to an existing verified account                         |

Run `pnpm exec playwright install chromium` if no compatible browser is installed, then `pnpm build` and `pnpm test:e2e`. The suite starts a separate loopback server on port 3155 and isolates its database and mail under `.local/e2e-*`. Installed Chrome is detected on Windows. Override the channel with `PLAYWRIGHT_CHANNEL` or the port with `PLAYWRIGHT_PORT`. Treat failed test screenshots and local test mail as private. CI is intentionally deferred.

To try the production PWA locally, build first. In a separate terminal set `LOCAL_DEVELOPMENT=1`, `LOCAL_DATA_DIR=.local/production-check` and `BETTER_AUTH_URL=http://127.0.0.1:3100` in that process environment, then run `pnpm start --hostname 127.0.0.1 --port 3100`. A separate origin keeps service worker scope away from the development server.

## Hosted configuration

Follow the [step-by-step Vercel guide](docs/VERCEL.md) for the first deployment, including migration and administrator commands for PowerShell.

[.env.example](.env.example) documents the variables. The root [.vercelignore](.vercelignore) excludes the development database, administrator file, test email and browser reports from [Vercel CLI uploads](https://vercel.com/docs/deployments/vercel-ignore). If you move local data, use a folder outside the checkout or exclude it from both Git and Vercel. Keep credentials in Vercel's server-side environment settings. Use independent values for Preview and Production.

| Variable                                                   | Configuration                                                         |
| ---------------------------------------------------------- | --------------------------------------------------------------------- |
| `DATABASE_URL`                                             | Pooled Neon Postgres connection for requests                          |
| `DATABASE_URL_UNPOOLED`                                    | Direct connection to the same branch for migration jobs               |
| `BETTER_AUTH_URL`                                          | Exact public HTTPS origin with no path                                |
| `BETTER_AUTH_SECRET`                                       | A separate random secret for each environment, at least 32 characters |
| `RESEND_API_KEY`, `EMAIL_FROM`                             | Transactional delivery credentials and a sender on a verified domain  |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`                 | Web OAuth client for the environment, required to enable Google login |
| `ENABLE_EXPERIMENTAL_COREPACK`                             | Set to `1` on Vercel to use the pinned pnpm version                   |
| `LOCAL_DEVELOPMENT`, `LOCAL_DATA_DIR`, `LOCAL_LAN_PREVIEW` | Local testing only. Leave unset on Vercel.                            |

### Deploy to Vercel

1. Create the [Neon database](https://neon.com/docs/introduction/regions) in Frankfurt and a separate preview branch. [vercel.json](vercel.json) puts functions in [Frankfurt](https://vercel.com/docs/regions) to keep database round trips local. Measure latency from actual African and Middle Eastern site networks before changing regions.
2. Import the repository as a Next.js project using Node.js 24 and the pinned pnpm version. Set the variables above. Use a stable HTTPS preview domain for auth testing. Register the exact callback `https://your-domain.example/api/auth/callback/google` on the corresponding Google OAuth web client. See [Better Auth Google setup](https://better-auth.com/docs/authentication/google).
3. Use a trusted terminal with only the intended environment's database variables. Run `pnpm db:migrate` once against the preview branch and verify the app, including email delivery and Google login. Never run preview writes against the production branch.
4. Review SQL and back up production before running the same committed migrations against the production database. Prefer additive changes that still work with the previous release. Perform destructive cleanup in a later release after the rollback window. Builds and request handlers do not run hosted migrations.
5. Deploy the tested revision, then grant the verified owner administrator access. Enable Vercel Web Analytics and Speed Insights if desired. Only public landing and calculator paths are eligible and query strings are stripped.
6. Verify both language routes, cookie security, real email links, OAuth, workbook downloads and offline startup in the target environment. The [backend guide](docs/BACKEND.md) covers storage, limits, access control and account recovery.

## Replacing a preliminary formula

Find `TODO(FORMULA)` in the target [trade module](lib/calc/). Add checked examples to [the golden case file](tests/unit/calc.golden.test.ts). Replace the arithmetic in its single working function. Keep units, validation and material identifiers consistent. Change any rates in [constants.ts](lib/calc/constants.ts), update both languages' explanation, bump the affected formula versions and run the checks above. Set that module's `FORMULA_PLACEHOLDERS` entry to `false` only after documented engineering approval. Older snapshots keep their own values until the owner deliberately recalculates.

See [design](docs/DESIGN.md), [decisions](docs/DECISIONS.md), [glossary](docs/GLOSSARY.md), [formulas](docs/FORMULAS.md) and [release checks](docs/QA.md).
