# HairMap release history

Historical observations, preserved on 13 December 2026. Later entries in PENDING.md and the current RELEASE-CHECKLIST.md supersede older blockers and version claims.

Latest native artifact: signed/validated version 7 / 1.0.5, installed on the connected phone. Adds native collage saving for Android 10+. Welcome intro → actual on-device collage/date calculations → saved partial preview → verified purchase → exact result reveal is implemented; monthly/annual lead, weekly remains under More plans. The 28 regression scripts, TypeScript, lint, web/native builds pass. No Play version 7 upload or real purchase/restore/native-save acceptance taps have been completed. Paddle web weekly/portal setup remains blocked on sign-in/API configuration. See PENDING.md for current details; this supersedes version 6 artifact notes below.

10 December update: latest native artifact is signed/validated version 6 / 1.0.4, installed on the connected phone preserving data. Weekly Google Play product/base plan is active (US $4.99/week, India ₹399/week). Subscription-only routes/write guards and seven-question intro are prepared/applied as documented in PENDING.md. You → My Plan is available to every account. Web weekly price and authenticated Paddle portal require Paddle sign-in/API configuration. Version 6 has not yet been uploaded to Play, and real Play purchase/restore testing remains pending. This supersedes the version 5 artifact notes below.

Latest native artifact: version 5 / 1.0.3, signed and bundletool-validated on 10 December 2026, installed on the connected phone preserving app data. Includes Google OAuth app callback and adaptive H icon repair. Exact callback is allowlisted in Supabase; Android resolver check passes. Real Google sign-in return, visual icon check and perceived responsiveness still need phone verification. Google consent branding remains blocked on the correct OAuth-owner Google Cloud account. This is not a Play upload or approval.

## Step 1 — complete, 9 December 2026

Signed Android AAB and release APK built successfully for com.hairmap.app2 / version 4 / 1.0.2 using existing global Gradle signing settings. Bundletool validates the actual AAB and confirms its manifest identity. Jarsigner verifies its signature; certificate matches the previous release record. Existing saved signing properties were found, superseding earlier environment-only claims that signing inputs were unavailable.

AAB: android/app/build/outputs/bundle/release/app-release.aab (3,556,573 bytes), SHA256 E55BE7EFABF772F90BFF691065B907DB9DF190FF56DD47AF8AD56D9D5F1FBA7E. Full evidence: audit-verification/signed-release-v4-2026-12-09.json. Not uploaded to Play; no phone test. Next: device testing and Play-installed billing checks. Check current Play upload-certificate acceptance before release; do not install over an existing differently signed app by deleting its data.

## Additional acceptance evidence — 9 December 2026

Live rollback-only synthetic transaction passed signup profile creation, authenticated profile update, onboarding/logging retry idempotency, administrator guard and service-only reminder RPC denial. No synthetic user or records persisted. Real phone/Storage/account deletion/purchase tests remain open.

Supabase UI confirms Free plan: no scheduled project backups and no leaked-password protection without Pro. Email confirmation is disabled; verify sender/delivery and signup-confirmation behavior before enabling it. No paid upgrade or auth configuration change made.

Android source now 4 / 1.0.2 after Console confirmed 3 is the latest uploaded version. assembleDebug passed; output metadata confirms com.hairmap.app2 / code 4. Release signing inputs are unavailable and no new signed AAB was built/uploaded. Existing release AAB is not evidence of version 4. ADB lists zero devices. APK evidence is in audit-verification/android-v4-debug-2026-12-09.txt and native-v4-2026-12-09.json.

Play support email is updated/published as hairmap.support@gmail.com. Setup remains 6/12, testers 0. Finish terms/owner declarations, reviewer account and genuine screenshots before closed-test submission. The delivery ledger still has no real dispatch entries at the latest check.

## Production reminder cutover — 9 December 2026

Database migration 20261209114735 applied and verified on the matched HairMap project. Production deployment dpl_FVhpHAgwuaycv9N1CNHzJzwT2et5 / application commit 6d7171b is READY and serves hair-map.vercel.app. New reminder worker accepts a signed QStash POST (HTTP 200, 17:22:48 IST); no reminders were due and no email was sent in the check. One 15-minute active schedule remains, with the duplicate paused. Preserve these settings; do not create another sender schedule.

Existing Resend test sender is configured explicitly, preserving owner delivery; new messages use hairmap.support@gmail.com as Reply-To. General-user email delivery needs a verified domain. The next real reminder receipt remains to be checked. Public production pages and security headers pass. Migration/access/deployment blockers in older sections are superseded; physical-device, purchase lifecycle, reviewer access/declarations/screenshots, closed testing and production Play review remain open. Backups and leaked-password protection remain unverified/unfinished respectively.

## Preview and Console continuation — 9 December 2026

Preview commit c40d23a is READY after correcting .vercelignore to retain lib/supabase and pinning Node 24. All nine unauthenticated page/endpoint checks behaved as expected, with security headers; empty login is blocked in the browser. This verifies only the public surface. Evidence: audit-verification/preview-http-2026-12-09.json and deployment-fix-2026-12-09.json.

Live Console now shows **6/12 complete** after saving the health classification (routine management and other personal hair-care tracking; no medical-device/clinical-support selection). Content rating is waiting for explicit IARC terms acceptance. No rating, target audience, data-safety certification, trader identity or reviewer credentials have been invented. No release submitted.

Current gates: missing authorized database metadata/migration/backup verification; no connected Android device; no genuine phone screenshots or purchase lifecycle tests; no closed testers. Environment-name-only inspection also finds no REMINDER_FROM_EMAIL; a verified sender is required for email reminders. Google workload-identity configuration is production-only, so preview billing must not be assumed configured. Do not promote the preview until the environment and private acceptance checks pass.

## Live Console preparation — 8 December 2026

Verified setup progress: **5 of 12 complete**, from 0 of 12. Saved privacy policy, ads, government-app and financial-feature answers; saved Health & Fitness category and published only the existing public support contact/HTTPS website. Saved reviewed English listing copy plus icon and feature graphic as a draft. Both graphics attached successfully; phone screenshots remain absent. No app release or review submission was made.

Still open in Console: app access, content rating, target audience, data safety, health, trader status, completed store listing. Current account has 0 closed testers; Console explicitly requires 12 opted-in testers continuously for 14 days before production application. Production access remains unavailable. This is not 42% overall release readiness.

Fresh Vercel metadata still identifies the November production deployment. The schema metadata check cannot run without configuration, and ADB lists zero devices. Local fixes must pass the database gate and be deployed before final app QA and screenshots. Do not reuse native version code 3.

## Scheduling and production-security gate — latest, 8 December

The local scheduling gap is closed: three daily slots, weekly weekday selection/filtering, future-start checks and separate optional as-needed entries are implemented consistently in UI/RPC/reminders. As-needed manual logging currently permits one entry per routine per day. Apply the reviewed latest release_safety.sql before deploying dependent code: it adds treatment_stack.weekly_day, updates record_routine_entry and sets the progress-photos bucket private while preserving other buckets. Back up and stage the matching schema first.

Run supabase/verify_release_security.sql with authorized database access to collect read-only metadata for RLS, policies, RPC permissions and bucket privacy. Review the returned evidence and provider backup settings; the script is not an automatic release certificate. Current schema-only readiness check cannot run because local configuration is missing. Supabase plugin connection remains unconfirmed and no physical phone is connected. The local build and all 20 regression suites pass; production and physical-device checks remain gated on those inputs.

## Reminder continuation — 8 December 2026

Local reminder controls, input validation and service-worker notification routing have been hardened. All 17 fixture regression suites pass. Production still needs the previously documented database/deployment gate and real reminder delivery verification; these local tests do not establish notification permissions or inbox/device delivery. Supabase connector installation/connection has been offered and is not yet confirmed. The 7 December production/device observations below have not been rechecked today.

## Latest release gate — 7 December 2026

The Vercel connector can read production metadata, although local CLI credentials are unavailable. It still identifies `dpl_34c8MZVZPnh4PWcnUqikdWUqCX2S` as the latest production build. Public GET checks confirm home/privacy/deletion return 200 and both cron endpoints return 401 without credentials. Production still includes old forecast/restoration copy and lacks the new nosniff/frame-denial headers. Local repairs are not live.

No Android device appeared in `adb devices -l`. Do not treat automated fixtures as phone QA or use them for store screenshots. Do not upload version code 3 again.

### Local release preparation

- Copy-ready store fields: `play-store-assets/listing-en-US.json`; reviewed copy and declaration worksheet alongside it.
- `node scripts/check-store-package.cjs`: validates listing lengths, asset dimensions/format, phone screenshot files and records the existing bundle hash. Currently flags missing screenshots; never certifies public release readiness.
- `node scripts/check-public-release.cjs`: unauthenticated public GET checks only; records production copy drift and header state without accessing accounts or invoking reminder POSTs.
- `node scripts/check-release-readiness.cjs --remote-schema`: schema-only metadata check when configured; missing local configuration currently prevents this check.
- AI summary/chat now require separate explicit sharing choices before requests; verify the disclosure against the deployed build and final data-safety answers.

### Final acceptance sequence

Use a designated test account and synthetic/non-sensitive content. Record the exact deployment, native version, device/Android version, date, result and issue evidence for each row. Every row below is still pending live verification.

| Flow | Acceptance evidence |
| --- | --- |
| Account | Email/password and Google sign-in work from Play-installed app; sign-out/back does not expose a prior account. Check password reset and expired session handling. |
| Onboarding/profile | Retrying onboarding does not duplicate a routine. Failed saves retain entered values and show errors. Optional fields can stay blank. |
| Themes | Botanical, Editorial and Midnight persist after restart; readable text, controls, keyboard, large text and navigation on real phone. |
| Routine logs | Same-slot retry gives one completion; notes do not inflate totals; local midnight/streak and failed-network retry behave correctly. |
| Photos | Select/capture, compress, upload, compare and remove a designated test photo; verify only its owner can access it. Test denied permission and interrupted upload. |
| AI | Unchecked sharing sends nothing. Summary and chat choices are independent. Confirmed requests work; invalid/expired access and provider failure show errors. |
| Reminders | Verify sender, signed queue delivery, local-time schedule and actual inbox/device delivery. Retried dispatch does not produce duplicates. |
| Billing | Play-installed license tester can buy and restore each plan; entitlement follows provider state after cancellation, expiry, refund and account switch. Use Play's test payment flow. |
| Deletion | On a designated disposable account, explicitly authorize deletion, verify database/storage removal, and confirm subscription cancellation instructions. Do not delete an owner's real account. |
| Listing/review | Capture genuine final-app screenshots, verify public policy/deletion URLs, provide designated reviewer access, complete factual Console declarations. |
| Closed test | Check account eligibility and Console's required tester count/continuous period, collect real feedback, resolve issues, then apply for production access. |

Historical status entries follow; newer dated gates above take precedence.

17 November update: both Google base plans are ACTIVE in 175 regions. Production deployment dpl_34c8MZVZPnh4PWcnUqikdWUqCX2S is READY. QStash has one active 15-minute reminder schedule after duplicate removal. Remaining provider/device gates are maintained in PENDING.md; the setup steps below are reference instructions, not all outstanding tasks.

## Billing split

- Website subscriptions: Paddle.
- Android subscriptions: Google Play Billing (`hairmap_pro_monthly`, `hairmap_pro_yearly`).
- Clinic features are explicitly in development; no clinic subscription is offered. Android subscriptions present Play Console prices.

## Configure before the final deploy

**6 December repair gate:** first test and apply `supabase/release_safety.sql` after the existing base migrations. It supplies the onboarding RPC, push endpoint unique key, signup sequence, privilege/quota triggers and AI request reservations required by the repaired code. Deploying that code first will intentionally return unavailable errors for these features. Isolated PostgreSQL tests pass, including repeat application, but production policies/settings still require verification. See REPAIRS-2026-12-06.md.

The continuation also requires the migration's service-only reminder dispatch ledger/functions. Verify QStash signed POST and the actual email/push provider delivery after migration; a successful claim or HTTP response is not proof of inbox/device delivery. The obsolete reminder GET cron entry is removed from local vercel.json.

The 7 December continuation additionally requires `treatment_logs.entry_kind`, routine ownership triggers and `record_routine_entry`. Check routine logging and personal notes after migration, before promoting the web build. `node scripts/check-release-readiness.cjs --remote-schema` performs a schema-only check when local configuration is available; it does not apply SQL or certify release readiness. The current attempt was blocked by missing local configuration.

1. The earlier chat records `supabase/google_play_billing.sql` as successfully applied; the required billing columns were also verified through a zero-row production request on 16 November. `supabase/add_theme_column.sql` is optional cleanup: the app now supports both legacy and new theme constraints.
2. In Play Console, confirm the existing app package is `com.hairmap.app2`. Create active auto-renewing subscription base plans under the exact product IDs above.
3. Enable the Google Play Developer API and grant a service account access to the app for subscription verification.
4. Configure Vercel OIDC Workload Identity Federation in Google Cloud and grant the Vercel production identity the `Workload Identity User` role on that service account. Do not create a long-lived JSON key.
5. Set these Vercel server variables without committing them:
   - `GCP_PROJECT_NUMBER`
   - `GCP_WORKLOAD_IDENTITY_POOL_ID`
   - `GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID`
   - `GCP_SERVICE_ACCOUNT_EMAIL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CRON_SECRET`
   - `PADDLE_WEBHOOK_SECRET`
6. Set the web Paddle variables in Vercel:
   - `NEXT_PUBLIC_PADDLE_CLIENT_TOKEN`
   - `NEXT_PUBLIC_PADDLE_PRO_MONTHLY_PRICE_ID` (existing Vercel name; alias `NEXT_PUBLIC_PADDLE_PRICE_ID_MONTHLY` also supported)
   - `NEXT_PUBLIC_PADDLE_PRO_ANNUAL_PRICE_ID` (existing Vercel name; alias `NEXT_PUBLIC_PADDLE_PRICE_ID_YEARLY` also supported)
7. Keep the upload keystore outside Git and set its passwords and alias in the local Gradle user properties or process environment. Confirm its upload certificate matches Play Console.
8. Version code 3 / 1.0.1 is already released to internal testers. Any future native upload must use a new unused version code.

## Build and release

1. Run `npm run build`.
2. From the project root, run `android/gradlew.bat -p android bundleRelease` after signing is configured.
3. Verify the resulting AAB is signed with the registered upload certificate.
4. Deploy the web app and API routes to Vercel after the production variables and SQL migration are ready. The Android app loads the hosted web app, so this deploy is needed for the new Android billing screen and verification endpoint.
5. Upload the AAB to an internal Play test track, check sign-in, subscribe, restore, expiry, and cancellation behavior, then promote after review.
6. Finish the store listing with genuine app screenshots from the tested build. The icon, feature graphic, and listing copy are in `play-store-assets/`.

## Current workspace status

- Web production build succeeds.
- Android debug APK builds with Google Play Billing Library 9.1.0.
- `android/app/release/app-release.aab` is a previous signed bundle and is not the current release build.
- Release signing was verified and `android/app/build/outputs/bundle/release/app-release.aab` was built, signed, and released as version 3 to internal testers.
- Vercel team access works as of 16 November; the required production environment-variable names are present. This does not yet verify their values or live API behavior.
- Both Google subscription base plans were verified ACTIVE in 175 regions on 17 November. The earlier base-plan save issue is resolved; real purchase lifecycle testing remains pending.
- Production deployment is complete: dpl_Dkcmps7cSHBHmJ83SRtY96EqwUcm is READY and serves hair-map.vercel.app as of 16 November. Public-page and unauthenticated endpoint rejection checks pass; the production dependency audit reports zero known vulnerabilities.
- Real account/device checks, merchant verification, and real purchase tests remain pending. Optional theme SQL cleanup requires Supabase access but no longer blocks the deployed themes. See PENDING.md and POINT-3-STATUS.md.
