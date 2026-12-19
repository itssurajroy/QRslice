# Deprecated Legacy Migrations Folder

**Canonical Migration Path:** `drizzle/migrations/`

All database schema changes, RLS policies, triggers, and security parity updates are maintained exclusively under `drizzle/migrations/` (currently `0000_migration.sql` through `0009_security_and_schema_parity.sql`).

The SQL files in this `migrations/` directory (`0001_dynamic_qrs.sql` through `0004_subscriptions.sql`) were historical standalone patches and have been consolidated into `drizzle/migrations/0009_security_and_schema_parity.sql`. Do not add new migrations here; apply `drizzle/migrations/` in order instead.
