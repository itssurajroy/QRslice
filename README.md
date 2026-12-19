# QRslice

Link-in-bio, digital store, UPI support, media kit, and QR code tools for Indian creators.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, Plus Jakarta Sans
- **Routing & Server Functions:** TanStack Start, TanStack Router, TanStack Query
- **Backend & Database:** Supabase (PostgreSQL + Auth + Private Storage), Drizzle migrations
- **Payments:** Razorpay Standard Checkout + server-side HMAC-SHA256 verification & webhooks
- **Deployment Target:** Nitro / Cloudflare Workers

## Local Development

Requirements: Node.js >= 18 and npm.

```sh
npm install
npm run dev
```

The app runs locally at `http://localhost:5173`.

## Environment Variables

Create a local `.env` file (never commit `.env` or secret values). Only the variable names are listed below:

### Client (safe to expose)
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_RAZORPAY_KEY_ID` (test or live key ID only — never the secret)

### Server only (never expose to client)
- `SUPABASE_SERVICE_ROLE_KEY`
- `RAZORPAY_KEY_ID`
- `RAZORPAY_KEY_SECRET`
- `RAZORPAY_WEBHOOK_SECRET`

## Database Migrations

Canonical SQL migrations live in `drizzle/migrations/`. Run them in your Supabase SQL Editor when initializing a fresh project (`0000`–`0010`, running `0009_security_and_schema_parity.sql` before `0008_backend_hardening_and_indexes.sql` if `dynamic_qr_scans` does not exist yet).

## Scripts

- `npm run dev` — Start local dev server
- `npm run typecheck` — TypeScript check (`tsc --noEmit`)
- `npm run lint` — ESLint check
- `npm test` — Run Vitest test suite
- `npm run build` — Build client + server production bundle
- `npm run preview` — Preview production build locally
- `npm run format` — Format code with Prettier
