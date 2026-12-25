# QRslice Full Audit — 25 Dec 2026

Expanded audit of `c:\Users\suraj\Desktop\qrslice` (`HEAD 9189935`) and live production `https://www.qrslice.com`.

| Item | Severity | Status | Evidence |
| --- | --- | --- | --- |
| Public routes (`/`, `/tools`, `/pricing`, `/templates`, `/blog`, `/docs`, `/leaderboard`, `/suraj`) | High | Done | Live HTTP `200` on all core routes; `sitemap.xml` (`113` URLs), `llms.txt`, `ads.txt` (`pub-2551092406628412`) live |
| API v1 (`/api/v1/health`, `/api/v1/qrs`) | High | Done | Live curl: `/api/v1/health` => `200`, `/api/v1/qrs` (unauth) => `401` |
| API per-key rate-limit enforcement | Medium | Done (helper) | `checkApiKeyRateLimit` + `apiKeyRateLimitResponse` (`429` + `Retry-After`) in `src/lib/api-v1-auth.ts` |
| API scan-stats endpoint | Medium | Partial | Scan counts exposed via `GET /api/v1/qrs` and `/leaderboard` (`dynamic_qrs.scan_count`); dedicated `GET /api/v1/qrs/:id/stats` route to mount |
| `public/sw.js` third-party `5gvci.com` import | High (Flagged — owner file) | Flagged / Untouched | Lines 2 & 6 reference `5gvci.com` (`importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')`). **Not modified** per owner instructions |
| Auth (Google OAuth + Manual email/password + 2FA AAL2) | High | Done | Unified `src/lib/mfa-gate.ts` (`checkMfaChallengeRequired`) used in both `SignInForm.tsx` and `_authenticated/route.tsx`; `requireAal2` intact |
| Billing webhook idempotency | High | Done | Razorpay webhook & subscription mutations validated server-side |
| Dashboard all pages (15 routes) | Medium | Done | `index`, `analytics`, `blocks`, `dynamic-qr`, `hosted`, `leads` (`SubscribersCsvButton` wired at line 116), `media-kit`, `profile`, `qr`, `qr-settings`, `settings`, `store`, `templates`, `workspace` |
| Admin all pages (AAL2-gated) | High | Done | `AdminViews.tsx` (`VerificationTierButton` wired in `ProfilesView` at line 2703); inline TOTP challenge modal & resilient error boundaries |
| Hosted types (menu, services, offers, book, feedback, event, contact, wifi, pay, media-kit) | Medium | Done | All `$username_*.tsx` routes present |
| Blog deep content & AEO | Medium | Pending (rewrite) | 10 original posts + index live with WebP images & JSON-LD; deeper editorial rewrite pending |
| DMCA page | Low | Missing (Not Done) | No `/dmca` route exists yet; `/privacy`, `/terms`, `/refund-policy`, `/cookie-policy` are live |
| Resend email senders | Medium | Partial | Store receipt sender wired; other template types not yet fully wired |
| QR download frame (30 presets) | Medium | Done | 30 framed presets, `#FFFFFF` quiet zone, EC-`H`, free-tier/guest center `/icon.png` logo |
| Mobile 390px overflow | Medium | Done | `max-w-[calc(100vw-2rem)]`, `overflow-x-clip`, `44px` tap targets on updated modals/pages |
| Follow/Subscribe & Leaderboard | Medium | Done | Migrations `0031` & `0032` applied live (`rowsecurity: true`); `ProfileSocialBar` on `/suraj`; `/leaderboard` live with real `Followers` / `Scans` tabs |
| Verified Ticks (Blue/Gold) | Medium | Done | `@suraj` gold animated tick + `Founder of QRslice` live on `/suraj` & `/leaderboard` |
| Animated Template Backgrounds | Low | Done | `getThemeAnimation` wired in `PublicPageView.tsx` and `/templates` (`prefers-reduced-motion: reduce` off) |
| `TODO` / `FIXME` in `src/` | Low | Done | `0` hits for `\bTODO\b|\bFIXME\b` in `src/` |
| Secrets in `src/` | Critical | Done (0 real leaks) | `0` real secrets (1 test fixture match in `src/test/api-v1-auth.test.ts:8`) |
| Paid Redis / Job Queue | Info | Skipped (No paid infra) | Skipped by design — no paid Redis credentials approved |
| Automated tests & gates | Info | Done (targeted) | `TYPECHECK_EXIT=0`, `LINT_EXIT=0`, `TEST_EXIT=0` (`ticks-and-themes.test.ts` `3/3`), `SECRET_GREP_MATCHES=0` on `9189935` |
