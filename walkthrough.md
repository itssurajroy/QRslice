# QRslice — Master Platform Overhaul: Complete Walkthrough & Production Architecture

This document provides complete documentation of the 7-phase overhaul of **QRslice**, covering architectural decisions, security invariants, external integrations (Supabase, Razorpay, Cloudflare Workers/Nitro), and production deployment verification.

---

## 1. Executive Summary & Architecture Overview

QRslice is an enterprise-grade creator bio-link and dynamic QR code platform built on:

- **TanStack Start & TanStack Router**: Full-stack React SSR/SSG with type-safe routing and server functions (`createServerFn`).
- **Supabase**: PostgreSQL database with Row Level Security (RLS), cryptographic functions, PostgreSQL triggers (`profiles_guard`), and private Storage buckets (`avatars`, `products`, `product-files`).
- **Nitro & Cloudflare Workers**: Edge server runtime for global sub-millisecond dynamic QR redirects and SSR.
- **Tailwind CSS & Radix UI**: High-converting, responsive design supporting dark/light themes and 360px mobile viewports.

---

## 2. All 7 Overhaul Phases

### Phase 1: Core Foundation, Access Control & Database Hardening

- **Authentication & Roles**: Roles (`admin`, `creator`) and suspension flags are stored in `public.user_roles`, separated from `public.profiles`. Authenticated admin functions verify caller privileges via `context.supabase.rpc("has_role", ...)`.
- **Database Trigger Guard**: Implemented `profiles_guard` trigger in PostgreSQL to enforce reserved usernames, plan protection (clients cannot mutate their own `plan` field), and custom domain entitlement locks.
- **Loading Skeleton & Routing**: Router-level pending skeletons prevent blank screens during asynchronous authentication and nested dashboard route transitions.

### Phase 2: Dynamic QR Studio & Vector Composite Rendering Engine

- **Custom QR Generator**: Supports frame presets (`none`, `banner-top`, `banner-bottom`), custom dark/light colors, marker shapes, and center logos.
- **Vector & Composite Raster Output**: Client-side SVG preview and server/canvas composite PNG generation rendering high-resolution downloadable assets.
- **Slug Validation**: Cryptographically secure short slugs with reserved route conflict protection (blocking routes such as `/admin`, `/pricing`, `/tools`, `/r`).

### Phase 3: Analytics, Telemetry & Multi-Device Tracking

- **Decoupled Telemetry**: High-throughput logging to `dynamic_qr_scans` and `block_events` decoupled from HTTP redirect latency.
- **Granular Reporting**: Aggregated metrics by day/hour, device categorization (`desktop`, `mobile`, `tablet`, `bot`), referrer tracking, and unique daily visitor estimates.
- **Privacy-First IP Hashing**: Salted daily SHA-256 IP hashing (`ipKey`) prevents persistent cross-site tracking while providing accurate daily unique scan counts.

### Phase 4: Enriched Blocks, Media Kits & Multi-Page Business Profiles

- **Enriched Block Types**: Media Kit previews, countdown timers, price lists, social link rows, YouTube/Vimeo/TikTok video embeds, Spotify/SoundCloud/Apple Music audio players, and custom HTML cards.
- **Multi-Page Business Tabs**: Business tier profiles unlock multi-tab navigation (`Links`, `Shop`, `About`, `Contact`), preserving tab states and responsive previews.
- **Verified Creator Media Kit**: Public `/username/media-kit` route presenting real-time 30-day verified view/click metrics, click-through rates (CTR), and creator collaboration contact CTAs.

### Phase 5: Monetization, INR Subscriptions & Cryptographic File Downloads

- **Domestic INR Pricing**: Fixed tier amounts for Pro (₹140/mo, ₹1,680/yr) and Business (₹280/mo, ₹3,360/yr) with annual billing savings.
- **HMAC-SHA256 Webhook Verification**: `verifyWebhookSignature` validates Razorpay webhook payloads with constant-time buffer comparisons (`crypto.timingSafeEqual`) to prevent forgery and timing attacks.
- **Digital Product Delivery**: Time-limited cryptographic download tokens (15-minute expiration) signed with HMAC-SHA256, generating signed URLs from the private `product-files` storage bucket.
- **Multi-Profile Quotas**: Strict quota enforcement allowing 1 profile for Free/Pro tiers and up to 3 profiles for Business tier accounts.

### Phase 6: Free Creator Tools Suite (14 Tools), SEO & Growth Engine

- **Complete Creator Tool Catalog**: 14 standalone free utilities across 4 categories:
  - _QR Code Suite_: Custom QR Generator, WiFi QR Generator, vCard QR Generator, WhatsApp QR Generator, UPI QR Generator.
  - _Social & Media Kit_: Link in Bio Bio-Generator, Creator Rate Calculator, Media Kit Generator, Social Link Hub Generator.
  - _Marketing & Campaigns_: UTM Campaign URL Builder & Shortener, Link Click Simulator.
  - _Monetization & Business_: Creator Sponsorship Income Calculator, Digital Product Pricing Calculator, PayPal/UPI Pay Link Generator.
- **SEO & Structured Data**: Rich JSON-LD `ProfilePage` and `Person` schema markup, canonical links, OpenGraph metadata, and crawler directives.
- **Viral Growth Engine**: Footer attribution badges on Free and unbranded Pro profiles driving organic registration conversions (`/sign-up?ref=creator_footer`).

### Phase 7: Security Audit, Testing, Performance & Production Deployment

- **Timing-Attack Resilience**: Double-hashed constant-time comparisons in `monetization.functions.ts` and `billing.functions.ts` preventing byte-length timing leakage. Webhook signature verification handles case-folding and whitespace trimming without false rejections.
- **Comprehensive Input Sanitization**:
  - `isSafeUrl` strictly blocks `javascript:`, `data:`, `vbscript:`, `file:`, and `blob:` schemes even when obfuscated with control characters or whitespace.
  - `sanitizeHtml` eliminates XSS vectors, nested script tags (`<scr<script>ipt>`), style hijacking, inline event handlers (`on*`), and dangerous attributes (`href`, `src`, `srcset`, etc.). Includes entity-aware decoding for `&colon;`, hex `&#x...;`, decimal `&#...;`, and control-character splitting to neutralize obfuscated `javascript:` payloads without attribute fragment corruption.
  - Profile editor validates avatar URLs and social links with `isSafeUrl`. Dynamic QR input validation rejects unauthorized protocols at creation and mutation boundaries.
- **Server-Side Access Control Audit**:
  - Verified authenticated server functions enforce profile ownership (`owns_profile` / `profile.user_id === context.userId`) across QR, campaign, and billing provisioning functions (`confirmSubscriptionMock`, `createCheckoutSession`).
  - Direct anonymous writes to `block_events`, `leads`, and `orders` are blocked at the database RLS level; public interactions must flow through rate-limited server functions (`hit_rate`).
  - Cleaned up deprecated `createServerFn().inputValidator()` calls to modern `.validator()` across all server function modules.
- **Dynamic Redirect Optimization (`/r/$code`)**:
  - Directives: `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` and `Pragma: no-cache`.
  - Non-blocking asynchronous telemetry recording ensures redirect execution never waits on database writes.
  - Clean route component export preventing bundle bloat.
- **Asset Delivery & Fallbacks**:
  - `loading="lazy"` and `decoding="async"` across avatars, block media, product cards, dashboard sidebar avatars, and QR composite previews.
  - Fast responsive fallbacks (initials fallback badge on avatar error, pulse skeletons on QR generation).
- **Master Security & Performance Test Suite (`src/test/security-performance.test.ts`)**: 30 exhaustive tests covering cryptographic validation, timing attack resilience, XSS neutralization with entity decoding, protocol injection rejection, RLS invariants, rate limiting, and token tampering.

---

## 3. Key Architectural Decisions & Database Policies

### Supabase Row Level Security (RLS) Summary

| Table                  | Select                                       | Insert                                     | Update                         | Delete                         |
| ---------------------- | -------------------------------------------- | ------------------------------------------ | ------------------------------ | ------------------------------ |
| `public.profiles`      | Public (`true`)                              | Owner (`auth.uid() = user_id`)             | Owner (`auth.uid() = user_id`) | Owner (`auth.uid() = user_id`) |
| `public.blocks`        | Public active or Owner                       | Owner (`owns_profile`)                     | Owner (`owns_profile`)         | Owner (`owns_profile`)         |
| `public.products`      | Public (`true`)                              | Owner (`owns_profile`)                     | Owner (`owns_profile`)         | Owner (`owns_profile`)         |
| `public.dynamic_qrs`   | Public active or Owner                       | Owner (`owns_profile`)                     | Owner (`owns_profile`)         | Owner (`owns_profile`)         |
| `public.campaigns`     | Owner (`owns_profile`)                       | Owner (`owns_profile`)                     | Owner (`owns_profile`)         | Owner (`owns_profile`)         |
| `public.block_events`  | Owner (`owns_profile` & `paid`)              | Service Role Only (Server Fn + `hit_rate`) | None                           | None                           |
| `public.leads`         | Owner (`owns_profile` & `paid`)              | Service Role Only (Server Fn + `hit_rate`) | None                           | Owner (`owns_profile`)         |
| `public.orders`        | Owner (`owns_profile`)                       | Service Role Only (Verified Order)         | Service Role Only              | None                           |
| `public.subscriptions` | Authenticated Owner (`user_id = auth.uid()`) | Service Role Only (Webhook)                | Service Role Only (Webhook)    | None                           |

---

## 4. External Integrations & Configuration

### 1. Supabase Environment Setup

```env
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_PUBLISHABLE_KEY=<your-anon-publishable-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
DOWNLOAD_TOKEN_SECRET=<random-32-char-crypto-secret>
```

**Storage Buckets Setup (Private)**:

1. `avatars`: Allowed MIME types `image/jpeg,image/png,image/webp`. File size limit: 5MB.
2. `products`: Allowed MIME types `image/jpeg,image/png,image/webp`. File size limit: 5MB.
3. `product-files`: Private bucket for downloadable digital assets. Signed URL download only (15-minute expiration).

### 2. Razorpay / Billing Webhook Setup

```env
RAZORPAY_KEY_ID=rzp_live_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=<your-webhook-secret>
```

**Webhook Endpoint**: `POST https://yourdomain.com/api/billing/webhook`  
**Subscribed Events**:

- `payment.captured`
- `subscription.activated`
- `subscription.charged`
- `subscription.cancelled`
- `subscription.halted`

### 3. Cloudflare Workers / Nitro Deployment

- **Nitro Preset**: `cloudflare-module` (configured in `vite.config.ts`).
- **Compatibility Date**: `2026-11-17`.
- **Static Assets**: Automatically output to `.output/public` with preconfigured cache headers in `.output/public/_headers`.
- **Worker Script**: Compiled to `.output/server/index.mjs` with generated `wrangler.json`.

---

## 5. Production Deployment Checklist & Quality Verification

- [x] **Full Vitest Test Suite**: 13 test files, 293 passed tests (100% green).
- [x] **TypeScript Strict Check**: `npx tsc --noEmit` exits with 0 errors.
- [x] **Production Bundle Build**: `npm run build` succeeds cleanly for client and nitro worker environments.
- [x] **Cryptographic Hardening**: Constant-time HMAC comparison prevents timing attacks on signatures and tokens.
- [x] **XSS & Protocol Neutralization**: Strict rejection of `javascript:`, `data:`, `vbscript:`, and event listeners.
- [x] **Performance DIRECTIVES**: `Cache-Control: private, no-cache, no-store` on redirects; asynchronous telemetry logging.
- [x] **Asset Optimization**: `loading="lazy"` and `decoding="async"` across media with responsive avatar fallbacks.
- [x] **Access Control**: Server functions enforce verified session and profile ownership (`owns_profile`).
