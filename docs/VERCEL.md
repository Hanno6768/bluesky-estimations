# Deploy Blue Sky Estimator to Vercel

Use the `main` branch of [Hanno6768/bluesky-estimations](https://github.com/Hanno6768/bluesky-estimations). No application code changes are needed. The repository is public. Keep database URLs, passwords, keys and verification links out of Git, issues and screenshots.

The deployment runs the estimator. All five formulas still need engineering approval before use on a live job.

## 1. Prepare the database

1. Sign in at [Neon](https://console.neon.tech/) and create a Postgres project. Choose **AWS Europe (Frankfurt)** to match the Vercel functions in `fra1`. [Neon regions](https://neon.com/docs/introduction/regions) · [Vercel regions](https://vercel.com/docs/regions)
2. Click **Connect**. Select the production branch, database and owner role. With **Connection pooling** on, copy the full connection string for `DATABASE_URL`. Turn pooling off and copy the direct string for `DATABASE_URL_UNPOOLED`. Keep both in a password manager. Keep the query parameters intact. [Neon connection guide](https://neon.com/docs/connect/connect-from-any-app)
3. On your computer, open a fresh PowerShell terminal in the repository root. Check that `node -v` shows 24.x and `pnpm -v` shows 11.25.0. Run `pnpm install --frozen-lockfile` if this is a fresh checkout.
4. Paste this block. At the hidden prompt, paste the **direct** production URL without quotes. This only sets the database URL for the migration command in this terminal. No credentials are written to a file.

```powershell
$env:NODE_ENV = "production"
try {
    $direct = Read-Host "Direct Neon URL for migrations" -AsSecureString
    $env:DATABASE_URL_UNPOOLED = [System.Net.NetworkCredential]::new("", $direct).Password
    if ($env:DATABASE_URL_UNPOOLED -notmatch '^postgres(ql)?://') { throw "Missing database URL" }
    pnpm db:migrate
    if ($LASTEXITCODE -ne 0) { throw "Migration failed. Check the selected database." }
} finally {
    Remove-Item Env:DATABASE_URL_UNPOOLED, Env:NODE_ENV -ErrorAction SilentlyContinue
    Remove-Variable direct -ErrorAction SilentlyContinue
}
```

Continue after **Applied database migrations.** The command applies both committed migrations. Vercel builds and web requests never migrate a hosted database.

## 2. Set up account email

1. Open [Resend Domains](https://resend.com/domains), add a domain or subdomain you control and publish the DNS records shown there. Wait for **Verified**. Your app may use a Vercel URL while email uses a separate domain you own. [Domain verification](https://resend.com/docs/dashboard/domains/introduction)
2. Create a [Resend API key](https://resend.com/api-keys) with **Sending access** limited to that domain. Store it as `RESEND_API_KEY`. Set `EMAIL_FROM` to a sender on that domain, for example `Blue Sky Engineering Inc. <accounts@mail.example.com>` if you verified `mail.example.com`. [Resend permissions](https://resend.com/docs/dashboard/api-keys/permissions)
3. Generate an independent `BETTER_AUTH_SECRET` in PowerShell. Copy the output directly to a password manager and Vercel. Keep this value stable across deployments.

```powershell
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

## 3. Import and deploy

1. Go to [Vercel New Project](https://vercel.com/new), connect GitHub, grant access to **Hanno6768/bluesky-estimations** and click **Import**. Use **Next.js**, the repository root `./`, and branch `main`. Leave the install, build and output overrides disabled. The package manifest selects Node.js 24.x and the build script runs `next build`. [Git deployments](https://vercel.com/docs/git) · [Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
2. Expand **Environment Variables**. Set the following for **Production** only. Enter raw values without surrounding quotes. If the import form cannot scope credentials to Production, add only the Corepack setting there and enter the production values under **Project → Settings → Environment Variables** immediately after import.
3. Choose **Deploy**. Under **Project → Settings → Domains**, identify the stable production domain. If you did not know the domain at import, set `BETTER_AUTH_URL` now, before testing account actions or exports. Use the exact origin users open, including `https://`, with no trailing slash, language prefix, or path. Avoid per-commit URLs. Redirect secondary domains to that primary one.
4. After changing variables, open **Deployments**, select the latest production deployment, choose **… → Redeploy**, and wait for **Ready**. Existing deployments retain their previous values. [Managing environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)

| Variable                                      | Production value                                                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `ENABLE_EXPERIMENTAL_COREPACK`                | `1` to use the pinned pnpm version. [Vercel package managers](https://vercel.com/docs/package-managers)             |
| `DATABASE_URL`                                | The pooled Neon connection string                                                                                   |
| `BETTER_AUTH_URL`                             | Your exact primary origin, for example `https://bluesky-estimations.vercel.app` only if Vercel assigned that domain |
| `BETTER_AUTH_SECRET`                          | The random value generated in step 2                                                                                |
| `RESEND_API_KEY`                              | The restricted email key                                                                                            |
| `EMAIL_FROM`                                  | The sender on your verified domain                                                                                  |
| `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` | Both values from step 4 to enable Google sign-in                                                                    |

The direct URL is needed only by the migration command. Keep it out of the Vercel runtime when entering settings manually. Leave `LOCAL_DEVELOPMENT`, `LOCAL_DATA_DIR`, `LOCAL_LAN_PREVIEW`, `PORT`, and test settings unset on Vercel. Never prefix credentials with `NEXT_PUBLIC_`.

## 4. Enable Google sign-in

In the [Google Auth Platform](https://console.cloud.google.com/auth/clients), configure the consent screen and audience. Create an OAuth client of type **Web application**. Add the primary origin as an authorized JavaScript origin and the following exact authorized redirect URI, replacing the example host with your real host.

```text
https://bluesky-estimations.vercel.app/api/auth/callback/google
```

Use no locale prefix. Add the client ID and secret to the Vercel Production environment and redeploy if needed. For an external app in testing, add the intended test accounts. Before opening Google sign-in to the public, complete the consent and publishing requirements for your chosen audience. [Better Auth Google configuration](https://better-auth.com/docs/authentication/google)

## 5. Make your account the administrator

1. Visit `/en/auth/sign-up` or `/ar/auth/sign-up` on the primary domain. Create your account and click the verification link. The private local admin account does not transfer.
2. In a fresh PowerShell terminal at the repository root, paste the block below. Enter the **pooled** URL for the same production database and the exact verified email. Use only the verified owner address.

```powershell
$env:NODE_ENV = "production"
try {
    $pooled = Read-Host "Pooled Neon URL for your live site" -AsSecureString
    $env:DATABASE_URL = [System.Net.NetworkCredential]::new("", $pooled).Password
    if ($env:DATABASE_URL -notmatch '^postgres(ql)?://') { throw "Missing database URL" }
    $email = Read-Host "Verified owner email"
    pnpm admin:grant $email
    if ($LASTEXITCODE -ne 0) { throw "Check the database and verified email." }
} finally {
    Remove-Item Env:DATABASE_URL, Env:NODE_ENV -ErrorAction SilentlyContinue
    Remove-Variable pooled, email -ErrorAction SilentlyContinue
}
```

3. Sign back in and visit `/en/admin` or `/ar/admin`. The grant revokes the account's old sessions. Never run `auth:bootstrap` against a hosted database.

## 6. Verify and maintain the release

- Open `/en` and `/ar`. Try a Quick Calculation and download Excel in each language. Confirm the preliminary notice appears in both files.
- Test email verification, password reset and Google sign-in. Save a project, reopen it, and confirm a second user cannot access it.
- For a 403 on sign-in or Excel, compare the exact browser origin with `BETTER_AUTH_URL` and redeploy after correcting it. For a 503 on email sign-up, check the Resend variables and the exact verified sender. For missing-table errors, check that both Neon URLs refer to the same migrated database.
- Keep preview deployments isolated. Use a separate empty database or schema-only Neon branch, separate secrets and a stable preview origin with its own callback. Apply migrations before testing. Never expose production variables to pull requests.
- For future releases, review SQL and back up production before applying new migrations. Test them on preview first. Keep migrations compatible with the currently running version until rollback is no longer needed. A push to `main` triggers deployment when Vercel's Git integration is enabled.
