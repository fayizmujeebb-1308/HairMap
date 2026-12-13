# HairMap

Hair-care routine tracking and a private progress-photo record, with optional tracking summaries. HairMap does not diagnose hair loss, prescribe medication or predict hair growth.

Production web app: https://hair-map.vercel.app. Android package: com.hairmap.app2. Current native release: version 9 / 1.0.7 in Play internal testing. Public launch remains gated by provider verification, final device acceptance, store declarations/screenshots and closed testing. See [the current seven-step checklist](RELEASE-CHECKLIST.md) and [pending work/evidence](PENDING.md). Historical release notes are in RELEASE-HISTORY.md.

## Product behavior

Seven welcome questions establish useful tracking preferences. Unpaid users see a subscription offer, can prepare a real local photo collage/date summary and see a partial preview, then unlock the saved result after a verified purchase. You and My Plan remain available to every signed-in user. Returning users see a named welcome when a name is available. Themes use restrained green accents, a softly animated welcome and reduced-motion support.

Monthly and yearly plans lead; weekly is under More plans. Android checkout, restore and management use Google Play Billing. Web checkout/management use Paddle. Provider receipts are verified server-side before granting Pro. The web catalog exists, but Paddle business verification is still pending; do not assume live selling is approved.

## Local development

Use Node.js 24 and npm. Install the lockfile dependencies with npm ci, configure the matching authorized development environment, then run npm run dev. Production validation is npm run build; npm run lint checks source linting. Never commit environment secrets or use production private data in fixtures.

Tests live in scripts/. Important focused checks include test-startup-redirect.cjs (requires a current production build), test-paid-screens.cjs, test-photo-flows.cjs, test-ai-boundaries.cjs, test-session-scheduler-security.cjs and test-chat-recovery.cjs. The PostgreSQL fixture tests use the existing isolated PGlite installation in audit-verification/sql-runtime; they never stress production. scripts/theme-preview.cjs serves real screen markup/styles with explicitly fictional records and disabled cloud writes. It is design QA, not a substitute for phone testing or genuine Play Store screenshots.

## Database and authorization

Supabase provides Auth, Postgres and private photo storage. Protected pages/actions/APIs verify identity and plan status; database RLS enforces ownership. Public browser keys are not service credentials. Service-only billing/reminder functions must never be granted to ordinary clients.

SQL files in supabase/ are reviewed migrations and verification scripts, not a command to apply every file alphabetically. Check the target project's migration history and prerequisites. Production already includes release safety, billing protections and compact photo/activity overview functions. Activity summaries preserve all-time counts and streaks while returning at most 63 calendar dates. The owner_policy_performance.sql cleanup remains UNAPPLIED after provider confirmation expired on 13 December; isolated permissions tests pass, but it needs the normal reviewed migration flow.

Routine schedules support morning/midday/evening, weekdays and future starts. Optional as-needed entries are manual and have no scheduled reminders. Keep the progress-photo bucket private and owner-check paths before signing URLs.

## Providers and deployment

Production is on Vercel. Deploy only tested matching source with the production environment; do not promote a preview whose billing configuration differs. Google Play verification uses production Google workload identity; keep GCP and billing credentials server-side. Supported product IDs are hairmap_pro_monthly, hairmap_pro_yearly and hairmap_pro_weekly. Regional Android prices come from Play, never a client-side hardcoded entitlement.

Paddle price IDs/client tokens and server webhook/API settings must match the intended environment and reviewed catalog. Webhook signatures use exact bounded raw bytes; stale subscription events must not override newer state. Google subscriptions refresh through the protected daily cron endpoint. Keep its secret private.

Resend general-user delivery still requires a verified domain. Preserve the existing single active reminder schedule and owner/test-sender behavior; do not create a second scheduler. Supabase password minimum is 8, but email confirmation remains disabled pending reliable SMTP. Free-plan backup and leaked-password-screening limitations remain public-launch gates for an approved recovery/security plan.

## Android release signing

The release bundle is signed with the existing upload keystore at `android/hairmap.jks` by default. Before building a release, provide these values through your local Gradle user properties or environment; do not commit the passwords:

- `HAIRMAP_UPLOAD_STORE_PASSWORD`
- `HAIRMAP_UPLOAD_KEY_ALIAS`
- `HAIRMAP_UPLOAD_KEY_PASSWORD`
- Optional: `HAIRMAP_UPLOAD_KEYSTORE_PATH` to use a keystore at another path

Then run `android/gradlew.bat bundleRelease` from the `android` directory. Keep a secure backup of the keystore and use the upload certificate already registered in Play Console.

The Play listing draft and generated feature graphic are in `play-store-assets/`. Capture current in-app screenshots during device testing before completing the store listing.
