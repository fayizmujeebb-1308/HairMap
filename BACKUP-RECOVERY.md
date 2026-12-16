# Backup and recovery readiness — 16 December 2026

Status: **not yet accepted for public launch**. A production restore test and a separately recoverable photo-object copy have not been verified. No paid upgrade, new backup credential, third-party destination or bulk private-data download was created in this continuation.

Supabase documents daily managed backups for paid plans and recommends regular off-site exports for Free projects. Its database backups include storage metadata, not the image objects themselves. Source: [Supabase database backups](https://supabase.com/docs/guides/platform/backups).

## Owner choices needed

- Choose managed backup coverage or an explicitly approved logical-export process.
- Choose the encrypted destination, authorized operators, retention/deletion period, acceptable data-loss window and recovery-time target.
- Choose separate protection for private progress-photo objects; a SQL backup alone cannot restore deleted photos.

## Acceptance procedure after those choices

1. Inventory schema/migrations, owner policies, storage bucket settings and required provider configuration without copying secrets into Git.
2. Produce a versioned database backup and separate photo-object inventory/copy through approved access. Keep credentials in the existing secret manager, outside backup manifests and repository files.
3. Restore into an isolated project/environment, never over the live database for a test. Disable real billing webhooks, reminder sends and push jobs in that environment.
4. Verify row counts, selected photo hashes and links, owner/cross-user/anonymous access, paid-write protection, capture metadata, routines and notes. Confirm that a restored billing snapshot cannot grant access without current provider verification.
5. Verify account deletion handling and retention for backups, then record restore date, operator, backup identifiers, measured time and limitations.
6. Document the live recovery decision, downtime communication and rollback. Mark readiness only after a successful restore, not merely after obtaining a dump.
