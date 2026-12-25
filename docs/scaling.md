# QRslice — Scaling Architecture & Free-Tier Limits

Cost impact: **₹0/month** (uses existing Vercel + Supabase managed infrastructure; no paid Redis/queue added without owner approval).

## 20. Horizontal Scaling
- All server functions (`src/lib/*.functions.ts`) are stateless serverless handlers deployed on Vercel.
- Database scaling is managed by Supabase Postgres (`ecbfazjufxsjibmgbdhw`).
- **Upgrade triggers:** Move off free/hobby tiers only when hitting Supabase DB storage/connection limits or Vercel function execution/bandwidth quotas.

## 21. Job Queue (Design — Free-Tier Safe)
- Heavy future workloads: bulk QR generation (>500 rows), large CSV exports, email bursts (Resend).
- Current state: Small batches run synchronously with explicit row limits (`maxRows = 500` in `parseBulkQrCsv`).
- When volume grows: add a DB-backed `jobs` table (`id`, `kind`, `payload`, `status`, `attempts`, `max_attempts`, `last_error`, `run_after`) polled by a scheduled Vercel Cron worker with dead-letter status visible in `/admin`.

## 22. Stateless Servers
- **Sessions:** Managed by Supabase Auth JWT/cookies (never stored in server memory or local disk).
- **Files:** Stored in private Supabase Storage buckets with long-lived signed URLs.
- **Caching:** HTTP `Cache-Control` headers + Vercel Edge CDN (`Content-Encoding: br` live verified).

## 23. Load Balancing
- Managed automatically by Vercel Edge Network.
- No sticky sessions required; every request carries its own Supabase Auth token and hits Postgres via Supavisor pooling.

## 24. Circuit Breakers
- Lightweight helper available at `src/lib/circuit-breaker.ts` (`closed` → `open` → `half-open` recovery).
- Complements `src/lib/safe-fetch.ts` (`fetchWithTimeout` with `AbortController` timeout + transient 5xx retry).

## 25. Idempotency Keys
- Razorpay webhook/checkout handlers and conditional QR claim `UPDATE` (`0021_qr_claim_pin_hardening.sql`) already prevent duplicate replay effects.
