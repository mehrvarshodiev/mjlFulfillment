# mjlFulfillment

Multilingual B2B fulfillment platform for Wildberries and Ozon sellers in Russia/CIS and China.

## Stack
React 19, strict TypeScript, Vite, Tailwind CSS v4, React Router, Lucide React, i18next, Neon PostgreSQL.

## Setup
```bash
npm install
npm run dev
```

## Checks
```bash
npm run typecheck
npm run build
npm run lint
```

## Installable mobile web app (PWA)

The website can be installed from the browser on Android and iPhone:
- Android: open the site in Chrome and choose **Install app** (or **Add to Home screen**).
- iPhone/iPad: open the site in Safari → Share → **Add to Home Screen**.
- The service worker caches the app shell and static assets for a better low-connectivity experience. Authentication, live profile data and lead submissions are never cached and still require an internet connection.
- PWA installation does not require Google Play or the Apple App Store. A separate Expo/React Native binary release is a later native-app phase and requires signing credentials and store accounts.

## Localization
Dictionaries: `src/i18n/locales`. Language preference persists as `mjl-language`; Russian is the fallback.

## Vercel
Build command: `npm run build`. Output directory: `dist`. Never expose server-side secrets in `VITE_*` variables.

## Lead CRM
Website requests are saved in Neon PostgreSQL before notification delivery. The private Telegram CRM bot supports new/all lead queues, lead details, status changes, internal notes, and lead statistics.

Required server-only variables:
- `DATABASE_URL` (provided by the Neon Vercel Marketplace integration)
- `TELEGRAM_BOT_TOKEN`
- `TELEGRAM_CHAT_ID`
- `TELEGRAM_WEBHOOK_SECRET`
- `TELEGRAM_SETUP_KEY` (temporary key used once to register the Telegram webhook)

The first production request to `/api/telegram-setup?key=...` creates the CRM tables and configures the Telegram webhook and command menu. Remove `TELEGRAM_SETUP_KEY` after setup. The webhook accepts updates only with Telegram's secret header and only from the configured private administrator chat.

Database tables are initialized idempotently by the server API: `mjl_leads`, `mjl_lead_events`, `mjl_bot_sessions`, and `mjl_telegram_updates`.

## Telegram username verification on the contact form

The Telegram field is optional. When provided, the visitor must verify that exact public username through Telegram Login (OpenID Connect) before the lead is accepted. The server validates Telegram's signed ID token and stores a short-lived verification ticket in an HttpOnly cookie; the ticket is never exposed to frontend JavaScript.

Configure the existing MJL CRM bot in `@BotFather` → select the bot → **Login Widget**:
- Allowed website origin: `https://mjlfulfillment.vercel.app`
- Allowed redirect URI: `https://mjlfulfillment.vercel.app/api/telegram-auth`
- Keep the default `RS256` signing algorithm.

Add these server-only Vercel Production environment variables:
- `TELEGRAM_LOGIN_CLIENT_ID`
- `TELEGRAM_LOGIN_CLIENT_SECRET` (Sensitive)
- `TELEGRAM_LOGIN_REDIRECT_URI=https://mjlfulfillment.vercel.app/api/telegram-auth`

Never expose the client secret in a `VITE_*` variable. Redeploy after adding the variables. Preview URLs require their own Allowed URL entries and matching environment configuration; the production redirect must not be reused with a different host.

## Client authentication and account portal

The website uses **Better Auth** with the existing Neon PostgreSQL database. The sign-in page is available at `/login`; the protected client portal is `/userprofile`. Authentication runs in Vercel serverless functions and uses HttpOnly session cookies. The customer profile API validates the session for every request and never trusts a user ID supplied by the browser.

### Configure environment variables

Copy `.env.example` to `.env.local` for local development. Use `BETTER_AUTH_URL=http://localhost:3000` when running the Vercel development server. Run `npx vercel dev` to serve the Vite frontend and `/api/*` functions together; plain `npm run dev` starts Vite only and does not execute Vercel serverless functions. Add the same variables to Vercel → Project → Settings → Environment Variables (Production and Preview as appropriate):

- `DATABASE_URL` — the existing Neon PostgreSQL connection string.
- `BETTER_AUTH_SECRET` — a unique random secret of at least 32 characters. Generate one with `openssl rand -base64 32`.
- `BETTER_AUTH_URL` — `https://mjlfulfillment.vercel.app` in Production; use `http://localhost:3000` locally. For Preview, the auth server automatically prefers Vercel's unique deployment URL; do not set a Production-only `BETTER_AUTH_URL` override in Preview.
- `BETTER_AUTH_TRUSTED_ORIGINS` — optional comma-separated extra origins for trusted preview domains.
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` — Google OAuth credentials.
- `YANDEX_CLIENT_ID` and `YANDEX_CLIENT_SECRET` — Yandex ID OAuth credentials.
- `TELEGRAM_OIDC_CLIENT_ID` and `TELEGRAM_OIDC_CLIENT_SECRET` — optional separate Telegram Login OIDC credentials. If omitted, the account login reuses `TELEGRAM_LOGIN_CLIENT_ID` and `TELEGRAM_LOGIN_CLIENT_SECRET` already used by the contact-form Telegram verification.
- Email magic-link delivery is not implemented in the current login flow. `RESEND_API_KEY` and `AUTH_FROM_EMAIL` are not currently consumed by the application; do not configure them expecting email sign-in to become available.

**Never expose these values as `VITE_*` variables.** Keep OAuth secrets, database URLs, Resend keys and the Better Auth secret server-only.

### OAuth callback URLs

Register these exact callback URLs in the OAuth provider consoles (the Yandex URI uses Better Auth’s Generic OAuth callback route):

- Google: `https://mjlfulfillment.vercel.app/api/auth/callback/google`
- Yandex ID: `https://mjlfulfillment.vercel.app/api/auth/callback/yandex`
- Telegram Login (OIDC / Better Auth): `https://mjlfulfillment.vercel.app/api/auth/callback/telegram-oidc`
- Local development (optional): `http://localhost:3000/api/auth/callback/google` and `http://localhost:3000/api/auth/callback/yandex`

For Google, add `https://mjlfulfillment.vercel.app` as an authorized JavaScript origin. For Yandex ID, enable the `login:info` and `login:email` scopes. Add each Preview URL separately if OAuth is also required on Preview deployments.

### Initialize authentication tables

After installing dependencies and setting `DATABASE_URL` and `BETTER_AUTH_SECRET`, run the Better Auth migration from the repository root:

```bash
npm install
npx auth@latest migrate --yes --config ./src/server/auth.ts
```

This creates Better Auth's user, session, account and verification tables in Neon. The customer profile table (`mjl_customer_profiles`) is created idempotently by the authenticated profile API on first use. Do not remove or rename the existing CRM tables.

After adding or changing Vercel environment variables and completing the database migration, redeploy the application. Google sign-in requires its corresponding provider credentials. Telegram uses the official OIDC discovery document at `https://oauth.telegram.org/.well-known/openid-configuration`; register the exact Telegram callback URL above in @BotFather → Login Widget. The existing `TELEGRAM_LOGIN_CLIENT_ID` and `TELEGRAM_LOGIN_CLIENT_SECRET` are reused automatically; set the `TELEGRAM_OIDC_*` aliases only if you want separate credentials. Request the `openid` and `profile` scopes. Configured providers also require the Better Auth tables and a working production `DATABASE_URL`. Yandex and email Magic Link are not enabled in the current implementation.

### Authentication behavior

- Google OAuth is available only when valid Google credentials are configured. Telegram OIDC sign-in is available only when its BotFather credentials are configured.
- Yandex ID OAuth and email Magic Link sign-in are currently disabled and are not exposed as working login methods in the application.
- The frontend route guard redirects visitors without a valid session to `/login`; the profile API independently validates the session before reading or writing customer data.
- Profile fields include contact name, company, optional INN, phone, Telegram username, marketplaces and FBO/FBS model.
- The client portal reads the authenticated customer’s own shipment and invoice records from `/api/customer-portal`; it never accepts a customer ID from the browser.
- Account profile and sign-out controls appear in the desktop header and mobile navigation.
- Login and profile labels are localized in RU, EN, ZH, KY, KK, UZ and TG.


## Web administration

The protected web CRM workspace is available at `/admin` after signing in with the Telegram OIDC account used by the private CRM administrator. The server verifies the Better Auth session and grants administrator access only to the verified Google account `mehrvarshodiev2406@gmail.com`, the Telegram OIDC username `@mehrvar_01`, or numeric Telegram account IDs explicitly listed in `MJL_ADMIN_TELEGRAM_IDS`; hiding the route in the browser is not the security boundary. `TELEGRAM_CHAT_ID` is only the CRM notification destination and is never used as an administrator identity.

The admin API (`/api/admin`) provides:
- Lead overview and status statistics.
- Paginated lead list and status filtering.
- Lead details, status updates and internal notes.
- Same-origin checks for write operations and no-store responses.

The web workspace shares the existing `mjl_leads` and `mjl_lead_events` tables with the Telegram CRM bot. Changes made in the website and Telegram are therefore reflected in the same lead records. No separate database or parallel CRM is created.

For admin access, sign in with the verified Google account `mehrvarshodiev2406@gmail.com` or Telegram OIDC account `@mehrvar_01`. Additional Telegram administrators can be added by numeric account ID through `MJL_ADMIN_TELEGRAM_IDS`. The notification destination `TELEGRAM_CHAT_ID` is not an administrator allowlist.


## Commercial workspace and operations

The protected admin area is available at `/admin` and the operations workspace at `/admin/operations`. Administrator access is granted to the verified Google email `mehrvarshodiev2406@gmail.com`, Telegram OIDC username `@mehrvar_01`, or additional numeric Telegram user IDs explicitly configured in `MJL_ADMIN_TELEGRAM_IDS`. The API verifies the Better Auth session and the Telegram-derived account identity on every request; client-side route guards are not the security boundary.

Admin capabilities:
- Lead CRM: view and filter leads, update status, inspect details and add internal notes; shared with the existing Telegram CRM.
- Customers: view registered customer profiles, companies, phone numbers, INN, marketplaces and FBO/FBS preferences.
- Shipments: create shipment records, assign them to a customer, track references, item counts and tracking codes, and update operational statuses.
- Invoices: create customer invoices with amount, currency and due date, then track draft/sent/paid/overdue/cancelled states.
- CMS: create and edit text pages, SEO title/description and publication state. Published pages are available at `/page/:slug`.
- Business overview: lead, customer, shipment and invoice summary metrics.

The website text editor is available at `/admin/site-content` for authorized administrators. It manages the existing `home`, `services`, `china`, `about`, `contacts` and `appInstall` translation groups in all seven supported locales (RU, EN, ZH, KY, KK, UZ, TG). The editor starts from the bundled translation dictionary, stores working drafts in `mjl_site_content`, and publishes a separate snapshot so saving a draft never replaces the live version. Published text is loaded by the public content endpoint and applied to the active locale without changing the page layout or styles. The editor currently exposes the translation object as JSON; media uploads, drag-and-drop section ordering, separate tariff entities, navigation/contact settings and user-role management are not part of this phase.

The customer portal displays only the signed-in customer’s shipment and invoice records. Workspace data is stored in Neon tables `mjl_shipments`, `mjl_shipment_events`, `mjl_invoices`, `mjl_content_pages` and `mjl_workspace_events`; schema creation is idempotent. Admin writes are same-origin protected and logged in the workspace audit table.

Telegram OIDC must be configured for administrator sign-in. If the Telegram Login/OIDC client credentials are not present in Vercel, the admin sign-in method remains unavailable until those server-only credentials and the exact callback URI are configured. Do not expose credentials through `VITE_*` variables.
