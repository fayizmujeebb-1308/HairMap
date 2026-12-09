# Point 3 — billing setup

## Current update — 17 November 2026

Both Google base plans are ACTIVE: monthly-auto and yearly-auto, each in 175 countries/regions. Approved US and India prices are preserved. Today's yearly save succeeded after native field entry and blur cleared a stale invalid state; this does not prove the cause of all prior failures. Evidence: billing-verification/monthly-active-175-regions.jpg and yearly-active-175-regions.jpg.

Final price audit corrected monthly India from the default ₹1,100 to approved ₹1,150 with native field entry and blur, saved and reloaded. Saved US monthly $11.99, US yearly $99.99 and India yearly ₹9,300 were also checked directly. Evidence: billing-verification/monthly-india-1150-saved.jpg. Authenticated Play cron Run returned HTTP 200; purchase-token/API exchange still needs a real test purchase.

QStash scheduling is verified: one active POST schedule every 15 minutes after pausing an identical duplicate; an inspected request returned 200. Resend has no verified domain and no production REMINDER_FROM_EMAIL. Paddle live checkout returns transaction_checkout_not_enabled; account login/onboarding is required. Production is now dpl_34c8MZVZPnh4PWcnUqikdWUqCX2S, READY. See PENDING.md for the canonical remaining list. Entries below are historical and describe the state when written.

Checked 14 November 2026. Version 3 is released to internal testers. Production deployment (point 4), billing activation, and end-to-end testing remain pending.

## Confirmed from the earlier conversation

- Signing certificate was checked and the project version was raised to code 3 / version 1.0.1.
- The Supabase billing migration succeeded. Do not repeat it merely because credentials are unavailable locally.
- Google Play API/service account setup, Vercel identity pool/provider and service-account access rule, and IAM Credentials API enablement were recorded as completed.
- Production environment-variable values still require a current Vercel check.

## Checked directly in this session

- Google Play account and HairMap package `com.hairmap.app2` are accessible.
- Uploaded and published signed version 3 (1.0.1) to the existing internal-test track after the user approved the specific rollout. Google confirms the track is Active and the release is Available to internal testers (14 November, 3:30 PM). No public release occurred.
- The upload unlocked **Create subscription**. Created `hairmap_pro_monthly` (HairMap Pro Monthly) and `hairmap_pro_yearly` (HairMap Pro Yearly). Neither product has an active base plan yet.
- Prepared unsaved auto-renewing base plans `monthly-auto` (monthly) and `yearly-auto` (yearly), with Google's default grace periods (7 days monthly, 14 days yearly) and Google-calculated account hold. Prices were calculated from USD 12/month and USD 99/year across the currently selected regions. Google rounded the US prices to USD 11.99/month and USD 99.99/year; India prices are INR 1,150/month and INR 9,300/year. The full proposal is in `billing-verification/proposed-regional-prices.md`.
- The user explicitly approved the proposed prices and all 175 regions on 14 November. Approval is complete and must not be requested again.
- Attempted to save both approved plans. Google Play returned **Your changes couldn't be saved** for both. Applying the monthly region selection and excluding automatic future-country enrollment did not resolve it. No specific field error or diagnostic detail was exposed by the page. Google's support assistant suggested the draft-only Billing build was the blocker; official Google documentation confirms that publishing a Billing-enabled build is a prerequisite. Publishing version 3 did not resolve the error, so the exact cause remains unknown. Merchant verification must not be presented as the proven cause of this save error.
- A separate subscriptions-list read confirms **0 active base plans** for both products. The monthly form remains unsaved; the yearly pricing proposal is preserved locally. Error evidence is saved under `billing-verification/monthly-save-error.png` and `yearly-save-error.png`.
- Merchant PA-CB verification is **In progress**. Google explicitly blocks cross-border sales until verification completes. Both the cross-border and India-only payment-account rows show an account issue; the cross-border details direct the owner to BillDesk verification.
- The user had advanced BillDesk to a bank-details page, but its session was expired when inspected on 14 November. The page returned to a request to use the emailed invitation link. No OTP, bank details, or identity documents were submitted by the agent.
- Vercel integration is available, but a project read returned 403 for team `fayiz-s-projects`. A short-lived team-access approval link was requested. The owner must approve it before project configuration can be inspected; no deployment was attempted.
- The signed release AAB was rebuilt successfully with the existing local signing configuration. `jarsigner -verify` reports **jar verified** (normal self-signed certificate/trust-chain and no-timestamp warnings remain).
- Merged manifest confirms package `com.hairmap.app2`, code 3, version 1.0.1, and `com.android.vending.BILLING` permission.
- AAB: `android/app/build/outputs/bundle/release/app-release.aab`.
- AAB SHA-256: `5F61D4508C518C098BA2E3C0F99C36530E20D90231E1F48E280C014EA289302E`.

## Code fixes completed locally

- Cancelling renewal preserves Pro until the verified paid expiry.
- Verified purchase ownership is retained when access is inactive, preventing token reassignment and allowing on-hold/paused purchases to recover.
- Recoverable states are stored separately from final expiry.
- Daily refresh checks non-expired purchases, including before their expected expiry, and uses keyset pagination so older rows do not starve later users.
- Refresh failures return a failure status and count instead of reporting a successful run.
- Thirteen isolated tests cover paid access, cancellation, expiry, hold/pause/pending, ownership, product mismatch, and acknowledgement failures.
- Production web build passed after these changes.

## Further diagnosis and safeguards

- Submitted the issue to Google Play's in-console support workflow. Its AI recommendation states that version 3 is only DRAFT, active version 2 lacks Billing permission, and an internal-track rollout is required to save base plans. It states the linked merchant profile is not blocking configuration. This was an AI recommendation, not a human diagnosis; the error persisted after following it.
- Official documentation confirms the publish-to-a-track prerequisite: https://developer.android.com/google/play/billing/getting-ready#enable .
- Advanced the version 3 draft to Preview and confirm. No blocking release errors; one deobfuscation-file warning, consistent with the project's minifyEnabled=false.
- The user subsequently authorized the specific internal rollout, and version 3 was published successfully. Evidence: `billing-verification/version-3-internal-active.png`.
- Fixed the local upgrade screen so missing real Google prices disable checkout, remove invented fallback prices, and provide Continue with free features. Restore remains available. Missing web price IDs also disable checkout instead of opening an email client. Purchase listeners are retained and cleaned up independently of product-query failure.
- Checkout availability/price-rendering tests and TypeScript validation passed; a production build also passed during this work. These latest local UI safeguards have not been deployed.
- Evidence: `billing-verification/internal-release-ready.png`.

## Latest account checks and support escalation

- Rebuilt the monthly form after the internal release became active. All 105 displayed pricing rows matched the approved proposal exactly. Saving still failed with the same generic message.
- Following the support assistant's next recommendation, saved US and India as country targets on the inactive Closed testing - Alpha track. Console shows Targeted (2); these changes are pending review. No closed-testing release or public release was made. Monthly plan saving still failed.
- Submitted a human Google Play support ticket under Managing monetization, including both failed recommendations and the exact generic error. Console confirms Pending, Case ID pending, and email response within 2 business days (some cases may take longer). No human response has been received. Evidence: `billing-verification/google-support-ticket-submitted.png`.
- No active subscription base plans have been verified. Do not claim billing is complete or assume merchant verification is the proven cause of the plan-save error.

## Next actions, in order

1. Follow Google's human support response to resolve the base-plan save error, then save and activate the already-approved plans. Do not duplicate products or re-request price/region approval.
2. Vercel team access is granted and project access verified on 16 November. All required billing variable names are present in production. Secret values and runtime OIDC behavior remain to be verified through live testing.
3. Owner completes BillDesk authentication and supplies any requested identity/bank details and financial confirmations. Merchant approval remains external.
4. Apply the theme database migration, verify real account preference persistence, and complete desktop/Android visual checks.
5. Deploy the verified web/backend changes in the coordinated rollout, then test Play purchases, restore, cancellation, expiry, cron refresh, and Paddle checkout end to end. Version 3 is already on internal testing; do not upload it again.

Point 3 is not complete until account prerequisites, active products, and live billing behavior are verified. Local fixes are not deployed to Vercel.

## 16 November — Vercel access restored

- Verified access to team fayiz-s-projects and project hair-map (prj_5Gj1SawGkFgw0RGeZ18sggdq6b1F).
- Production configuration includes all four GCP workload-identity variables, SUPABASE_SERVICE_ROLE_KEY, CRON_SECRET, PADDLE_WEBHOOK_SECRET, public Paddle token and both price IDs, public Supabase URL/anon key, app URL, reminder/email/push configuration. Secret values were not read or exposed. Presence is not a live integration test.
- Latest existing production deployment reports READY. No new deployment has been made.
- Supabase dashboard requires sign-in in the current browser session. The sign-in tab is left open. The theme migration must be applied before releasing the new theme IDs; account persistence cannot yet be verified.

## 16 November — checkout and webhook fixes

- Found that existing Vercel Paddle price variables use PRO_MONTHLY_PRICE_ID / PRO_ANNUAL_PRICE_ID while the code expected PRICE_ID_MONTHLY / PRICE_ID_YEARLY. Added a shared resolver supporting both names in checkout and webhook.
- Standard Paddle subscription events contain customer_id, not an expanded customer email. Added a server-signed account binding passed through checkout customData and verified on webhook receipt. Existing subscription/customer bindings remain supported. Forged account bindings are rejected.
- Web checkout is disabled when the signed account binding is unavailable. No secret is sent to the browser; only an account-specific HMAC is provided.
- Corrected the main annual price from $8.25/year to $99/year; the toggle still shows the monthly equivalent. Upgrade colors now use the selected theme's tokens.
- Targeted Paddle tests, checkout tests, all 13 Play billing tests, TypeScript, and local production build passed. The initial sandbox build hit a generated-output permission error; the authorized build completed successfully.
- Added .vercelignore to exclude Android output, diagnostics, local environment files, signing material, and verification artifacts from normal web source uploads.
- Google case is now Open, ID 6-1937000042824, updated 16 November. The console shows original submission only and says replies are sent by email. Evidence: billing-verification/google-support-case-open.png.
- Started preview deployment dpl_631oY6bg9fY2JK41EHTfE7Fh6bEv at https://hair-b0oxrnxeu-fayiz-s-projects.vercel.app. This is a preview, not a production promotion; final readiness and smoke results are recorded below.

### Preview result

- Deployment dpl_631oY6bg9fY2JK41EHTfE7Fh6bEv is READY; target is preview (null), no production aliases assigned. URL: https://hair-b0oxrnxeu-fayiz-s-projects.vercel.app . Source upload contained only 118 web files, excluding local credentials, diagnostics, native output, and verification artifacts.
- Hosted checks: /login 200; /privacy 200; /delete-account 200; /upgrade 307 for an unauthenticated visitor; /api/cron/google-play 401 without a cron secret; POST /api/paddle/webhook 401 without a valid signature; POST /api/billing/google-play and /api/account/delete 403 without an origin/authenticated session.
- The browser displayed the hosted login page successfully. Evidence: billing-verification/hosted-preview-login.png. These are public-page and rejection checks, not a successful purchase/account-migration test.
- Supabase sign-in remains unavailable. No theme migration or production promotion occurred. The local theme fixture could not be reached from the current browser network; no new visual/account theme test is claimed.
- No Android platform-tools were found at the standard local SDK path; no connected-device test was performed.
- Two rejected preview requests were corrected before creation: duplicate source entries from unsorted file enumeration, and an unsupported explicit preview target (Vercel requires omitting target for preview). No deployment resulted from those rejected requests.

## Latest outcome — production release on 16 November

This section supersedes earlier statements that deployment is blocked by the theme migration.

- Implemented lib/theme-preferences.ts: new theme IDs save normally on the new schema; only SQLSTATE 23514 naming profiles_theme_check retries clinical/blossom/dark on the old schema. Restoration already normalizes those aliases. ThemePicker serializes saves so a slow old request cannot overwrite the latest selection. Other errors are still reported.
- Tested old/current constraints, error propagation, offline failure, and rapid-choice save ordering. TypeScript and the production build pass, along with the Play/Paddle/checkout suites.
- Used existing PUBLIC production configuration to verify Supabase auth settings (HTTP 200). A zero-row profiles request verified theme and all required Paddle/Google billing columns exist (HTTP 200), without reading account rows. Schema introspection was unavailable to the public role; no privileged credentials were retrieved.
- Verified existing public Paddle configuration formats, distinct monthly/yearly IDs, and live client-token mode. No private secret values were retrieved or printed.
- Deployed 119 web source files to production: dpl_Dkcmps7cSHBHmJ83SRtY96EqwUcm, READY, https://hair-ezxvibyuq-fayiz-s-projects.vercel.app. Confirmed aliases hair-map.vercel.app and hair-map-fayiz-s-projects.vercel.app, aliasError null.
- Production public-page checks pass. Same-origin unsigned Paddle/unauthenticated Play purchase/deletion requests return 401; unauthenticated cron returns 401. Live CSS includes all three theme selectors. Evidence: billing-verification/production-smoke-2026-11-16.json.
- npm audit --omit=dev reports zero known vulnerabilities. SQL theme cleanup is optional now; no migration was applied.
- Focused Gmail lookup for Google case 6-1937000042824 found only the acknowledgment, not a human reply. The latest BillDesk reminder (16 November) confirms the merchant application has not been submitted. No bank data, identity documents, financial submission, or email reply was sent.
- Browser reached production login, but subsequent browser-control requests timed out twice and reset the session. Final signed-in account/theme tests could not be completed. HTTP release checks succeeded independently.
- The Android app loads hair-map.vercel.app, so the hosted changes are available without re-uploading version code 3. Native device and real purchase QA are still required.
- Original points 1, 2, and deployment point 4 are complete. Internal distribution portion of point 5 is complete. Billing account prerequisites (point 3), real purchase/device QA, and wider store release remain unfinished. No public Play release occurred.

## Further live QA — authentication repair, 16 November

- Live Google sign-in returned to /auth/login?error=auth_error, which was a nonexistent route. Fixed failed callbacks to return to /login with a visible recovery message instead of a 404.
- Found the browser client used storageKey hairmap-session while server, middleware, and the session bridge used Supabase's default. Aligned all factories with lib/supabase/config.ts. PKCE verifier/session cookies now share a namespace.
- Session bridge retains cookies readable by the Supabase browser client (the SSR SDK requires this for session refresh); same-origin verification now blocks cross-site session-setting requests. Account deletion also clears the custom namespace and chunked cookies.
- Callback return paths are parsed and restricted to the app's origin, including tab/newline/backslash normalization cases.
- scripts/test-auth-session.cjs uses the actual installed Supabase SSR SDK with fake transport/cookies to verify browser PKCE generation, server exchange, and a fresh browser reading the server session. It also tests callback errors and external redirect rejection. All pass; TypeScript and local production build pass. Existing theme, Paddle, Play, and checkout suites still pass.
- Public auth settings confirm Google and email providers are enabled. This does not by itself prove Google's external credentials are valid.
- Started production deployment dpl_8ywWKXDgEzZ2k1zjzTSDERQEvqPr. Final readiness/live sign-in outcome follows below.
- Rechecked the exact Google support case in Gmail: only the 14 November acknowledgment is present; no human resolution is visible.

### Authentication and mobile QA results

- Authentication repair deployment dpl_8ywWKXDgEzZ2k1zjzTSDERQEvqPr reached READY and was aliased to hair-map.vercel.app. The live Continue with Google action then successfully reached the signed-in dashboard. This confirms the storage-key mismatch was the observed sign-in blocker.
- Live signed-in account controls exposed all three palettes. Botanical and Midnight were selected and remained selected after reload. Mobile viewport 390x844 was used to inspect account settings, dashboard, photo grid, coach paywall, and upgrade pricing. Annual selection showed $99/year and the $8.25/month equivalent separately.
- Original Editorial preference was selected again and shown as Selected. A subsequent reload check stalled; no fresh-device account-restoration test was completed. No sync-error notice was observed during the successful checks, but a direct remote-row verification was not performed.
- Fixed specific live visual findings: dashboard empty-photo background now uses the theme surface; empty photo slots are no longer dimmed to 50%; upload instructions/actions have readable theme colors; slot borders follow the theme. Coach preview text follows theme tokens. Removed an unrelated GBP teaser and an unverified account trial teaser; account upgrade now links directly to /upgrade.
- Final production deployment dpl_AJFFRtpMtfYkGgjjNd4uoWTYELRQ is READY, with hair-map.vercel.app and hair-map-fayiz-s-projects.vercel.app aliases and aliasError null. This supersedes previous production IDs.
- Final HTTP checks: /login 200; missing-code/provider-error callbacks 307 to the existing /login?error=auth_error route; session bridge rejects missing/foreign origins (403) and rejects a same-origin empty token body (400). Saved billing-verification/auth-production-smoke.json.
- An existing Pixel_8 virtual device was launched with no snapshot saving. ADB remained offline. Native window capture failed and native key input timed out. A graceful emulator-console shutdown hung, so that command was interrupted; the task-owned QEMU process was verified as the child of the launcher started in this session and stopped. No phone/emulator QA result is claimed.
- Browser control subsequently timed out and reset twice; the requested viewport reset could not execute. The temporary 390x844 override may remain until browser control recovers.
- Latest relevant email check still found only Google's acknowledgment. BillDesk final verification and actual transactions remain external prerequisites. No message was sent and no bank/identity data was submitted.

## 17 November — restrained theme refinement

- User requested that themes avoid an AI-generated appearance. Kept the existing three palettes and typography; changed the shared visual treatment and core screens to solid accent backgrounds, quieter dividers, opaque cards, minimal shadows, compact appearance rows, and brief non-staggered fades. Removed decorative profile/dashboard circles and glows. Added reduced-motion support.
- Theme save/restore logic, IDs, authentication, and billing behavior are unchanged by this styling pass.
- Targeted theme and checkout tests, TypeScript, and build pass. Token contrast minima on page/card backgrounds: Botanical 4.83:1, Editorial 4.59:1, Midnight 6.36:1. These checks do not constitute a complete accessibility audit.
- Production deployment dpl_2s6LcC3FwheiQn36gyDP6gxy7sUE is READY and assigned to hair-map.vercel.app. Live stylesheet checks confirm the final styling tokens. Saved theme-verification/restrained-production-check.json.
- Browser preview initialization failed, so no fresh rendered screenshot review is claimed. The temporary local fixture server was stopped. Design maintenance guidance is in THEME-DESIGN.md.
