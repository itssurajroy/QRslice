# QRslice Architecture Guidelines

## Architecture Overview

- Public profile data loads via unauthenticated server fns in `src/lib/public.functions.ts` using a publishable-key client; event/lead writes go through server fns with the admin client plus `hit_rate` (hashed IP) so anon cannot write events directly.
- Storage buckets are private (workspace blocks public buckets); images are stored as long-lived signed URLs at upload time.
- `profiles_guard` trigger owns plan/custom_domain protection, reserved usernames and the per-plan profile limit; clients must never set `plan`.
- Shared renderer `PublicPageView` is used for the live page, dashboard preview and landing mockups — change it once.
- tsconfig relaxes `exactOptionalPropertyTypes` and `noPropertyAccessFromIndexSignature` to keep component code readable.
- Store account roles and suspension in protected user_roles, never profiles; authenticated admin functions verify roles before privileged mutations.
- Enforce paid writes with RLS and profile settings with profiles_guard; UI locks supplement rather than replace database enforcement.
- Admin aggregate RPCs authorize the caller and return exact counts without paginated event scans; public fetchers exclude inactive profiles.
- Keep a router-level pending skeleton so authentication and nested panel checks never leave a blank screen; test static panel paths against the username route.
