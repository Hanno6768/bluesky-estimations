# Accounts and project storage

## Local development

Install the dependencies with `pnpm install`, then run `pnpm dev` and open
`http://localhost:3000`. No database service or account provider is needed.
The first request that uses storage starts [PGlite](https://pglite.dev/docs/filesystems)
in `.local/postgres`, runs the checked-in Drizzle migrations and creates a private
signing secret. Give the first request time to initialize PostgreSQL.

Sign up in the app. Open the newest matching file in `.local/mail` and paste its
`url` into your browser. The local test inbox contains live verification,
password reset and deletion links. Keep it private. Deletion links need the
browser session that requested them. The server never exposes this directory
through an HTTP endpoint.

PGlite allows one process to own a directory at a time. Stop the development
server before running database or account commands against the same directory.
For an independent browser test, set `LOCAL_DATA_DIR=.local/e2e` and set
`BETTER_AUTH_URL` to the exact test origin, including the port. A locally served
production build needs `LOCAL_DEVELOPMENT=1` to use PGlite. This mode requires
a non-Vercel runtime and both database URL variables unset. The default origin
is loopback. The [Wi-Fi preview](../README.md#preview-on-phones-over-private-wi-fi)
requires an explicit private address and a separate data directory.
Providing only a direct migration URL disables local mode. Set the pooled
`DATABASE_URL` as well before starting a hosted app.

## Administrator access

For a local-only test administrator, run `pnpm auth:bootstrap` with the local
server stopped. It creates a verified account with random credentials in the
ignored file `.local/admin.json`. It refuses to overwrite existing credentials.
The database stores a Better Auth password hash. Change the password in the
app and delete your copy of the temporary credentials after use.

For a hosted deployment, have the future administrator sign up and verify their
email. In a trusted terminal configured for the intended database, run
`pnpm admin:grant verified@example.com` with their actual verified address.
The command checks verification and suspension, records the promotion and
revokes existing sessions. The new administrator must sign in again. Privilege
changes, suspensions and session revocations also invalidate pending reset and
deletion links for the target account.

Administrators can review aggregate counts, search accounts, change roles,
suspend or restore access, and revoke sessions. These actions are transactional
and audited. A user cannot moderate their own account. Promote another verified
user before deleting the last active administrator. Administration screens
display project and active session counts, with no access to project contents,
password hashes or session tokens. Last activity is the most recent session
creation or refresh still recorded for the account.

The server checks the administrator's role and current session again inside
each write transaction. Administrator changes use a PostgreSQL transaction
lock shared with the last-administrator trigger. If the set of active
administrators changes after a deletion email is sent, confirmation checks
the account again. Keep two verified administrators if the team needs a
second person to recover access.

## Hosting with Neon and Vercel

1. Create a PostgreSQL database and choose a separate database or Neon branch
   for preview and staging environments. Keep credentials in server environment
   variables. Use the [Neon pooler](https://neon.com/docs/connect/connection-pooling)
   for `DATABASE_URL`. Supply the direct `DATABASE_URL_UNPOOLED` only in the
   migration environment. Check that both target the intended branch and
   database before applying migrations with `pnpm db:migrate`. The application
   uses encrypted connections with certificate verification for remote hosts.
2. Set `BETTER_AUTH_URL` to the exact public HTTPS origin. Generate an independent
   `BETTER_AUTH_SECRET` per environment using the command in `.env.example`.
   Configure `RESEND_API_KEY` and `EMAIL_FROM` with a verified sending domain.
   Mail-dependent requests return HTTP 503 if these settings are absent.
   Delivery runs after the response. Check the provider dashboard for
   rejected or bounced mail even if the browser reports a successful request.
   Keep private keys and connection strings out of client code and source control.
3. For [Google sign-in](https://better-auth.com/docs/authentication/google),
   register a web client with the exact redirect URI
   `https://your-domain.example/api/auth/callback/google` using your domain.
   Configure both `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`. Automatic
   linking of accounts across providers is disabled. Use separate credentials
   for development with `http://localhost:3000/api/auth/callback/google`.
4. Check sign-up, verification, password reset, administrator access and account
   deletion using disposable data in staging. Monitor delivery failures in
   server logs and the Resend dashboard. The local inbox and bootstrap command
   are disabled for hosted storage.

The app deploys no schema changes during a build or web request against hosted
PostgreSQL. After editing `lib/server/schema.ts`, run `pnpm db:generate`, review
the generated SQL, test the upgrade and commit the migration with its metadata.
Keep the custom administrator, session and account deletion triggers in place.

## API behavior

All writes require the exact same origin. A verified, active session is required
except for public authentication, anonymous feedback and single-estimate exports. Send JSON for
request bodies. The server counts bytes as it reads them. Project writes
accept up to 256 KiB, individual exports up to 64 KiB, account requests and
feedback up to 16 KiB, and administrative commands up to 4 KiB.
Read and write responses have private, no-store caching.
Validation, authorization and rate errors use a `code` field. A rate-limited
request receives HTTP 429 and a `Retry-After` header. The common response
wrapper converts Better Auth's `X-Retry-After` delay to the same standard
seconds as the shared database limits. Account forms show the earliest
retry time on the device clock. They never retry a password or mail request
automatically.

| Request                               | Effect                                                                            |
| ------------------------------------- | --------------------------------------------------------------------------------- |
| `GET /api/projects`                   | List the caller's projects, newest changes first                                  |
| `POST /api/projects`                  | Create from a `ProjectDraft`                                                      |
| `GET /api/projects/{id}`              | Fetch a private project with saved results                                        |
| `PUT /api/projects/{id}`              | Replace metadata and ordered items using the last known `version`                 |
| `DELETE /api/projects/{id}?version=3` | Delete only the supplied version                                                  |
| `POST /api/export`                    | Export validated input or a project owned by the caller                           |
| `POST /api/feedback`                  | Submit a message and locale without linking an account                            |
| `DELETE /api/feedback/{id}`           | Resolve and erase a feedback note as an administrator                             |
| `GET /api/admin?query=term&page=1`    | Fetch account search results, aggregate metrics and recent administrative actions |
| `POST /api/admin`                     | Apply an authorized `action` to a `userId`                                        |

Use the types in `lib/contracts`. Create a UUID for each new item. Write only
its ID, label, inputs and optional `recalculate` flag. The server supplies
timestamps and calculated results. Project metadata, the ordered array of
up to 250 snapshots and the version are stored together. If another editor
saves first, HTTP 409 with `VERSION_CONFLICT` means the client should keep its
draft and ask the owner how to reconcile the changes. A missing project and
another user's project both return HTTP 404.

The editor and API share the schemas in `lib/contracts/projects.ts`. A project
date is an optional calendar date in `YYYY-MM-DD` format. Names and labels
must contain visible text. Notes can span lines. Delete requests require a
single decimal `version` parameter matching the stored version.

Unchanged inputs keep their saved formula version and quantities across label
edits and reordering. Set `recalculate` to true to apply the current version.
The latest edit's removed or changed inputs retain their previous snapshots
for one undo step. The next save replaces that history. Project deletion removes
it immediately. Account deletion removes projects, credentials, sessions and
pending verification records from the application database. Audit events
retain their time and action with references to deleted users cleared.
After a successful password reset or change, the app clears other pending
password reset and account deletion links for that user.
Separately delivered email, the local test inbox and database backups have
their own retention periods. Protect and clean up test inbox files after use.

Feedback accepts `message` with 1 to 1,500 characters and a `locale` of `ar`
or `en`. It stores only these fields, a random ID and the time. No sender
identity is attached, even for signed-in users. Avoid putting contact details
or sensitive project information in the message. The dashboard shows the
newest 25 open notes. Resolving a note erases its contents permanently and logs
the administrative action. The submission limit is four requests per guest
per ten minutes.

## Verification

Run `pnpm test tests/unit/server.test.ts` to exercise the HTTP handlers, cookies,
account lifecycle, authorization, concurrent updates, rate limits and database
guards against an isolated in-memory PGlite database. The test ignores hosted
connection settings and removes its own temporary mail directory on completion.
PGlite serializes database requests. Before a production release, also test
competing administrator changes from independent PostgreSQL connections in
staging, and confirm a second administrator cannot act on a revoked session.

The implementation follows the [Better Auth options](https://better-auth.com/docs/reference/options),
[Drizzle adapter](https://better-auth.com/docs/adapters/drizzle) and
[Resend email API](https://resend.com/docs/api-reference/emails/send-email).
Only [Vercel's forwarded client address](https://vercel.com/docs/headers/request-headers#x-vercel-forwarded-for)
is trusted for per-guest limits. Outside Vercel, guests share a conservative
limit until an equivalent trusted proxy is configured.
