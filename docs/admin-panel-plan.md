# QRslice Admin Panel — Detailed Roadmap

Goal: Run the entire business from `/admin` with AAL2 TOTP enforced, RBAC (`admin`/`moderator`), audit logs on privileged mutations, and zero secrets exposed.

## Current Baseline (Live at `https://www.qrslice.com/admin`)
- Routes live: `/admin` (Overview), `/admin/users`, `/admin/profiles`, `/admin/qr-inventory`, `/admin/moderation`, `/admin/support`, `/admin/plans`, `/admin/announcements`, `/admin/integrations`, `/admin/settings`.
- All 21/21 admin tables collapse to mobile stacked `qs-card` (`md:hidden`) with 44px tap targets.
- Inline AAL2 TOTP verification card with `supabase.auth.refreshSession()` (`d303530`).
- Resilient route loaders across all 8 admin routes (`fd1f449`) + `retry: 1` on `adminQuery` (`3c4403c`).
- Live Supabase tables: `user_roles`, `admin_audit_logs`, `orders`, `subscriptions`, `qr_assignments`, `profile_reports`, `support_messages`, `site_settings`, `api_keys`, `custom_domain_verifications`, `team_members`.

## Phase A — Money & Users Visibility
- **Overview KPIs:** total/paid users, MRR, revenue today/month, signups, active QRs, scans, open tickets, pending reports + 30d charts + alerts + quick actions.
- **Revenue / Billing:** payments table + CSV export, subscriptions status/renewal/refund (confirm + audit + reason), failed payments, coupons CRUD, GST invoice list.
- **Users:** search/filter/pagination/CSV export, user detail drawer (plan, QRs, hosted pages, payments, 2FA status), actions (change plan, ban/unban, force sign-out, delete with confirm + audit + reason), role assignment (AAL2).

## Phase B — Moderation, Support & Announcements
- **Moderation:** reported content queue, flagged handles, phishing QR destinations, approve/hide/ban/warn with audit log.
- **Support:** ticket inbox, priority, canned replies, internal notes, Resend template reply, FAQ manager.
- **Announcements:** banner/popup/email, plan-targeted audience, schedule, history.

## Phase C — Content CMS, Growth & Integrations
- **Blog CMS & Tools CMS:** create/edit/publish posts, hero image, SEO/OG fields, tool enable/disable toggles.
- **Growth:** UTM funnel, GA4 + AdSense status, sitemap/SEO page list.
- **Integrations & Site:** GA4, AdSense (`ca-pub-2551092406628412`, paid ad-free), Razorpay mode, Resend, Cloudflare status, feature flags, maintenance mode, email template preview.

## Phase D — System Health, Audit & Workspace Oversight
- **System:** DB/storage/webhook/cron health, backup status + restore runbook link, applied migrations list, audit log filter/export, security events (login/2FA failures), rate-limit/abuse view.
- **Workspace oversight:** per-user API key list/revoke, custom domain DNS verification status, team seats view.

## Rules
- Every destructive action requires a confirmation modal + reason field + audit log entry.
- No fake numbers — show `"No data yet"` until real data exists.
- Mobile stacked cards + 44px tap targets; dense desktop tables.
