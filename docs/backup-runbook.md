# Supabase Backup & Restore Drill Runbook

Project: `ecbfazjufxsjibmgbdhw` (never store connection strings or passwords in this repo).

## Routine Backup
1. Platform backups are managed by Supabase (upgrade to Pro for PITR if business volume requires point-in-time recovery).
2. Manual logical dump (run locally with your `SUPABASE_DB_URL` env var, never commit `.sql` dumps containing user data):
   ```powershell
   supabase db dump --db-url "$env:SUPABASE_DB_URL" -f backup-schema.sql --schema public
   ```

## Restore Drill Checklist
1. Spin up a staging Supabase branch or local Postgres instance.
2. Restore the dump and verify row counts on `profiles`, `qr_assignments`, `orders`, `user_roles`, `api_keys`, `custom_domain_verifications`, and `team_members`.
3. Verify RLS policies are enabled on all public tables.
4. Record the drill date in `/admin/workspace` notes.
