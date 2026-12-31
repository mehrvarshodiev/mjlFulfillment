# MJL Fulfillment — Next.js platform

The Next.js App Router implementation lives in this directory so the existing Vite CRM application at the repository root remains intact.

## Stack
- Next.js 16.5.3 / React 19 / TypeScript
- Tailwind CSS 4 and custom responsive logistics-tech design system
- Framer Motion and Lucide React
- Vercel Route Handler: `app/api/telegram/route.ts`

## Local development
From this directory:
```bash
npm install
npm run dev
npm run typecheck
npm run build
```

## Telegram notifications
Copy `.env.example` to `.env.local` and set server-only `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`. Without both values the route returns `{ "ok": true }` in mock mode and sets `x-telegram-mode: mock`. No secrets are exposed to browser code.

## Vercel
Configure the Vercel project with:
- Framework preset: Next.js
- Root Directory: `apps/next`
- Install Command: `npm install`
- Build Command: `npm run build`
- Node.js: 22.x

Image remote patterns include `verstka-sites.s3.cloud.ru` as requested, plus the image host used for illustrative warehouse photography. Photos in case cards are explicitly marked as illustrations. Review cards are unpublished placeholders pending original customer consent and approved review text.

## Demo cabinet
The seller modal demonstrates the proposed stock and shipment views only. It does not claim to authenticate a real phone number or Telegram identity. A production login flow should be connected to the existing verified Telegram OIDC / Better Auth implementation before replacing demo mode.