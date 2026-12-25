# QRslice — Missing / Gap Audit (`main` @ `6b2080d`)

Date: 2026-12-25 · Scope: `src/` (excluding `src/test/`) · Mode: Honest static scan.

## Summary
- **Critical / High findings:** **0**
- **`TODO` / `FIXME` / `HACK` / `XXX`:** **0**
- **Lorem ipsum / fake placeholders:** **0**
- **Live HTTP checks:** `200` on `/`, `/tools`, `/pricing`, `/blog`, `/docs`, `/invite`, `/ads.txt`, `/api/v1/health`; `401` on unauthenticated `GET`/`POST`/`DELETE /api/v1/qrs`.

## Medium / Low Findings (Tracked Honestly)
| Severity | Location | Finding |
|---|---|---|
| **Low** | `src/lib/tools-catalog.ts` (`buildToolHead`) | Emits `https://qrslice.com/og-image.png` (non-`www`) and omits `og:image:width`/`height`. Core marketing/blog pages use `https://www.qrslice.com`. |
| **Low** | `src/lib/workspace.functions.ts`, `workspace-actions.functions.ts`, `qr-advanced.functions.ts`, `team-invites.functions.ts`, `admin-workspace.functions.ts` | Build emits TanStack Start deprecation notice: `createServerFn().inputValidator()` → `validator()`. Functional today. |
| **Low** | `src/lib/api-v1.server.ts` | `/api/v1/qrs` supports `GET`/`POST`/`PATCH`/`DELETE` + `Bearer qrs_...` auth, scopes, and revocation; per-key runtime rate-limit counter is not yet enforced inside the handler. |
| **Info** | `src/components/dashboard/DynamicQrCodes.tsx:55`, `src/components/profile/PublicPageView.tsx:1159`, `src/routes/q/$code.tsx:131` | Legitimate `"Coming soon"` / empty-state fallbacks when a table is missing, a profile has no links yet, or a printed standee is unclaimed. |
| **Info** | `docs/scaling.md` | Upstash Redis caching and DB-backed background job queue are intentionally skipped (no paid infra/credentials). |

## Verified Clean
- Zero hardcoded secrets in `src/`.
- `requireAal2` enforced on admin functions (`6` checks in `admin.functions.ts`) + inline TOTP card with `refreshSession()` (`d303530`).
- All migrations `0024`–`0030` applied live on Supabase `ecbfazjufxsjibmgbdhw` with RLS verified.
- All 30 framed QR presets and 90 tool routes present (`video`, `event-ticket`, `loyalty`, `file` in `sitemap.xml`, `llms.txt`, `tools-catalog.ts`, and `ToolGuide.tsx`).
