# QRslice — 32-Point Production Readiness Audit

Date: 2026-12-25 · Live URL: https://www.qrslice.com · Baseline Commit: `d303530`

## Batch 1 — SECURE + RELIABLE Basics
| # | Control | Status | Evidence / Notes |
|---|---|---|---|
| 1 | Hash passwords with Argon2id | **done (delegated)** | Supabase Auth manages password hashing; zero custom password storage in `src/`. |
| 2 | Keep API keys on the server | **done** | Only public `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_RAZORPAY_KEY_ID`, `VITE_PUBLIC_ORIGIN` exist in client code; `SUPABASE_SECRET_KEY` / `SERVICE_ROLE_KEY` restricted to `client.server.ts`. Secret grep = 0. |
| 3 | Implement RBAC | **done** | Protected `public.user_roles` table + RLS + `requireSupabaseAuth` + `requireAal2` (6 checks in `admin.functions.ts`). Admin inline 2FA card (`d303530`) refreshes session to AAL2. |
| 4 | Prevent SQL injection | **done** | All queries use Supabase PostgREST parameterized builders; zero string-concatenated SQL. |
| 5 | Add rate limiting | **done** | `rate_hits` / `hit_rate` (hashed IP) on public event/lead writes and claim PIN hardening (`0021`). API key rate limit column (`rate_limit_per_min`, default 60) live in `0028`. |
| 6 | Configure secure cookies | **done** | Supabase Auth session cookies + HTTPS-only HSTS (`max-age=31536000; includeSubDomains`). |
| 7 | Automated backups & restore drill | **partial** | Managed by Supabase platform backups (PITR depends on Supabase plan tier); manual export script/drill not yet automated in repo. |
| 8 | Structured logging | **partial** | Server functions log structured messages without printing secrets; full JSON log sink not yet wired. |
| 9 | API timeouts | **partial** | Client/server fetch defaults used; explicit per-provider `AbortSignal.timeout()` wrappers for Razorpay/Resend not yet centralized. |
| 10 | Integration tests | **done** | 31 Vitest test files (500+ tests) covering auth, access, admin resilience (`admin-loader-resilience.test.ts`, `admin-2fa-prompt.test.ts`), QR engine, billing, and tools. |

## Batch 2 — FAST
| # | Control | Status | Evidence / Notes |
|---|---|---|---|
| 11 | Redis caching | **skipped-not-applicable** | No paid Redis infra added; Vercel Edge/CDN caching + HTTP headers used instead. |
| 12 | Debounce search box | **partial** | Client-side filtering runs smoothly on small datasets (`/tools`, `/dashboard/dynamic-qr`). Explicit debounce helper not yet extracted. |
| 13 | Lazy-load images | **done** | Blog index thumbnails and in-article visuals use `loading="lazy"`; hero images use `loading="eager"` with explicit `width`/`height`. |
| 14 | Convert photos to WebP | **done** | All 4 blog hero images converted to WebP in `public/blog/`; `logo.png` / `icon.png` kept PNG for email/OG compatibility. |
| 15 | Paginate API results | **partial** | Admin/audit queries use `.limit()`; cursor pagination for large future tables pending scale. |
| 16 | Fix N+1 queries | **done** | Admin aggregate counts use RPCs without per-row event scans (`AGENTS.md`). |
| 17 | Enable Brotli compression | **done** | Live verified: `Content-Encoding: br` on `https://www.qrslice.com/`. |

## Batch 3 — LOOKS GOOD
| # | Control | Status | Evidence / Notes |
|---|---|---|---|
| 18 | Skeleton loaders | **done** | Router-level pending skeletons across dashboard, admin (`AdminPending`), and dynamic QR routes. |
| 19 | Optimistic UI | **partial** | React Query invalidation on mutations; optimistic rollback reserved for select toggles. |
| 20 | Prevent layout shifts (CLS) | **done** | Explicit `width`/`height` + `aspect-[16/9]` / `aspect-video` on blog images and reserved `AdSlot` heights (`min-h-[250px]`/`90px`). |
| 21 | Responsive layouts | **done** | All 21/21 admin tables collapse to mobile stacked `qs-card` (`md:hidden`); 44px minimum tap targets across interactive controls. |
| 22 | Proper empty states | **done** | Empty states with clear next actions on dashboard, dynamic QR, blog filters, and admin views. |
| 23 | Smooth page transitions | **done** | Subtle hover/active transitions with reduced-motion respect. |

## Batch 4 — RELIABLE Advanced
| # | Control | Status | Evidence / Notes |
|---|---|---|---|
| 24 | OpenTelemetry tracing | **skipped-not-applicable** | Deferred until traffic justifies tracing collector overhead (no fake telemetry). |
| 25 | Automated rollbacks | **partial** | Vercel instant rollback supported via dashboard/CLI (`vercel rollback`). |
| 26 | Monitor p95 API latency | **partial** | Vercel Web Analytics / runtime logs available; no synthetic/fake latency dashboard numbers added. |

## Batch 5 — SCALABLE (Documented, Zero Fake Infra)
| # | Control | Status | Evidence / Notes |
|---|---|---|---|
| 27 | Horizontal scaling | **done** | Stateless serverless functions deployed via Vercel; Postgres scales via Supabase. |
| 28 | Job queue for heavy work | **skipped-not-applicable** | No heavy background workers needed yet; future bulk imports/email bursts can adopt a free-tier queue. |
| 29 | Stateless servers | **done** | No local session/file persistence on server instances. |
| 30 | Load balancing | **done** | Managed automatically by Vercel Edge Network. |
| 31 | Circuit breakers | **partial** | `retry: 1` on `adminQuery` (`3c4403c`) + graceful error cards with Retry; dedicated external-API circuit breaker pending. |
| 32 | Idempotency keys | **done** | Razorpay checkout/webhook handlers and conditional QR claim `UPDATE` (`0021`) enforce replay safety. |
