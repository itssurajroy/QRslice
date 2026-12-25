# QRslice REST API Endpoints Spec (Bearer `qrs_...`)

Authentication: `Authorization: Bearer qrs_...` (SHA-256 verified against `public.api_keys.key_hash`, checking `revoked_at IS NULL`, `scopes`, and `rate_limit_per_min`).

## Planned Endpoints
- `GET /api/v1/qrs` — Requires scope `qr:read`. Lists caller's dynamic QR codes (paginated via `normalizePageParams`).
- `POST /api/v1/qrs` — Requires scope `qr:write`. Validates destination URL via `isSafeHttpUrl`.
- `PATCH /api/v1/qrs/:code` — Requires scope `qr:write`. Updates destination, folder, tags, or access rules.
- `GET /api/v1/leads` — Requires scope `leads:read`. Returns paginated leads or CSV export (`escapeCsvCell`).

## Security Requirements
- Never log raw `Authorization` headers or plaintext API keys (`redactFields` in `src/lib/structured-log.ts`).
- Return `429 Too Many Requests` with `Retry-After` when exceeding `rate_limit_per_min`.
