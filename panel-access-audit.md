# Access and plan sweep

Rule: only admins can enter admin pages; Free creators retain Free features and never unlock Pro features.

## Checked paths and results

- Admin Overview, Users, Profiles, Plans and Settings: static routes, shared signed-in gate, admin role guard, authenticated aggregate reads and role-checked mutations comply. Verified all five with the owner account.
- Dashboard desktop/mobile Admin navigation and sign-in destination: role-driven, comply. Logged-out admin redirects verified. Non-admin redirects are covered by route/access tests; no normal-user account was created or modified.
- Signup and username claim: default creator flow, protected role assignment and page-limit trigger comply.
- Store and media kit: tested entitlement locks, no paid editor mounted on Free; read/write policies require a paid plan. Verified locked pages and billing messages.
- Blocks: product/email creation, saving and activation are locked. Existing paid-block Edit action now also stops before opening its editor on Free. Link, header, image, video, social, UPI and QR remain available.
- Analytics: Free reads aggregate counts; paid event-detail policy protects chart/CSV data. Empty analytics now also shows a clickable Pro lock rather than hiding the locked feature.
- Profile themes/background: extra theme controls and background are locked. Previously saved paid themes now fall back to an eligible Free theme in the editor, live preview and public renderer, without rewriting existing records.
- Settings leads/export, branding and QR: paid controls locked; lead read policy requires paid plan. Verified exact billing messages, no Free branding-removal switch, and a downloaded Free 512px PNG.
- Public profile and embedded preview: paid product/email blocks hidden, custom background ignored on Free, branding required on Free, paid QR colour ignored and standard QR size enforced. Shared theme rendering now validates eligibility.
- Public media kit loader: rejects Free/inactive profiles; paid page read policy agrees.
- Public event/lead functions: visible profile required; lead submission additionally requires paid plan. Existing rate limiting remains unchanged.
- Image/file upload helpers: ordinary image blocks remain Free; product file controls are reached only through paid Store. Existing storage permissions unchanged.
- Account deletion and sign-out: do not grant admin or paid capabilities; unchanged.
- Database functions: inspected profiles_guard, has_role, account_active, owns_profile, profile_public, profile_paid, my_plan, assign_qrslice_role, all admin aggregate functions, creator_event_counts and username_available. Existing authorization and paid write guards comply; no schema/policy/settings changes made in this sweep.
- Background jobs: no billing or upgrade job exists; billing stays unavailable and upgrade actions show the honest message.

## Verification

Owner-account preview: paid themes/background, lead creation/export, analytics chart/CSV, QR colour/high-resolution and branding locks passed; standard QR download passed; all admin screens rendered without runtime errors. Entitlement and route tests passed.

Existing users, plans, examples, orders, payments and other settled records were not changed.
