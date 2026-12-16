# HairMap launch checklist

Updated 16 December 2026. This is the current seven-step reference. Older observations are preserved in RELEASE-HISTORY.md; detailed evidence and remaining technical work are in PENDING.md.

## 1. Reconcile code and releases — deployed, acceptance still open

- Web production: https://hair-map.vercel.app. Latest verified application: commit ec1ade4906063612424c3cc656f7b26a5ff348ca, production deployment dpl_9Dsa7DvyAqiYFAgdfHu2bF5Yvk4i, READY. Documentation/test-only commits may follow without a production rebuild.
- Android: com.hairmap.app2, version code 11 / 1.0.9, active and available to existing internal testers on 16 December. Code 10 was a superseded draft, not rolled out. Future uploads need an unused code above 11. Source version alone does not validate an existing bundle.
- Compact photo/activity summaries and the activity index are applied in production. Large routine histories are tested with isolated synthetic data, not private production records.
- Startup has improved in sampled phone checks, but these are not controlled speed benchmarks. The OnePlus is connected and was confirmed unlocked, but Android Studio mirroring is blocked; final paid-feature/device acceptance is still open.

## 2. Finish provider and account setup — blocked on owner/provider actions

- Google Play products and regional prices are active; Android uses Google Play checkout and server verification.
- Paddle web catalog: monthly $12, yearly $99, weekly $4.99. Monthly/yearly lead; weekly is under More plans. Business verification is Not started. An active catalog does not establish approved live selling.
- Resend has no verified domain. Preserve the single active reminder schedule and owner/test delivery; do not promise general-user email delivery yet.
- Supabase minimum password length is now 8. Email confirmation remains disabled pending reliable general-user SMTP. Free plan has no scheduled backups or leaked-password screening. BACKUP-RECOVERY.md defines the remaining owner choices and isolated restore acceptance; backup/restore readiness is still open.
- Google OAuth display branding/custom authentication domain still needs the correct owner account and domain setup. Do not buy a domain or upgrade a plan without a concrete approved purchase.

## 3. Finalize and deploy website/API — code live, configuration gates remain

- Verified-user, onboarding and Pro checks run on protected pages/actions/APIs; database ownership policies remain authoritative.
- Photo storage is private, signed URLs are owner scoped, paid grants require provider verification, and complimentary access is managed separately.
- Full build, TypeScript/lint and targeted session, access, AI, billing, photo and scheduling regressions pass. Known dependency advisory scans were clear at the latest audit; this is not a guarantee against every vulnerability.
- Completed duplicate ownership-policy cleanup: supabase/owner_policy_performance.sql. Applied through the migration connector on 16 December after drift review and isolated access tests; production verifies zero duplicates, seven retained owner policies and both indexes. Supabase performance checks report no warnings.
- Keep production billing/environment configuration when deploying. Preview readiness alone is not production readiness.

## 4. Final phone acceptance — still required on the final deployed code

- Install from Play internal testing and verify Google sign-in returns to HairMap, cold/warm startup, all three themes, tab transitions and Android Back.
- Exercise free onboarding → questions → paywall → genuine local collage/calculations → partial preview → verified test purchase → exact saved reveal.
- Verify monthly/yearly/weekly no-charge license purchases, restore, cancellation/expiry/refund, My Plan, denied access after expiry, and native collage saving. Earlier successful tests are historical evidence, not fresh acceptance for every later code change.
- Test a realistically large photo history and interrupted/offline operations. Use synthetic photos and approved no-charge test methods; stop on any real payment method.

## 5. Finish store listing — draft prepared, genuine screenshots missing

- Reviewed copy and assets are in play-store-assets/. Public support: hairmap.support@gmail.com.
- Capture 2–8 genuine screenshots from the final app on a phone; review personal data. Local design fixtures are never store screenshots.
- Reconcile text with current tracking-only functionality. Do not claim diagnosis, treatment efficacy or hair-growth forecasting.

## 6. Complete Console declarations — owner facts/attestations remain

Last verified setup was 6/12. Finish app/reviewer access, content rating including IARC acceptance, target audience, data safety, trader status and listing completion using verified facts. Privacy, ads, government/financial answers and health classification have prior saved evidence. Do not invent legal identity, reviewer credentials or certify unverified data practices.

## 7. Closed testing and public release — not yet ready

The Console requires 12 real testers continuously opted in for 14 days before applying for production access. The last verified count was zero. Internal testing does not satisfy this requirement by itself. Complete the test, address feedback, apply for production access, then submit the approved final release. No public Play launch has been submitted in this continuation.
## Additional features — implemented, phone acceptance still open

- Guided camera/reference overlay: implemented; live hardware/permission/orientation checks pending on version 11. Camera features are explicitly optional; Play validation reports no supported-device loss.
- Editable date taken/conditions/photo notes: implemented with owned Pro-only actions and additive production schema. User-entered capture dates remain separate from upload timestamps.
- Comparison context: implemented for photo notes, up to 50 personal notes and up to 12 currently active routines. A complete historical routine-change audit is not reconstructed.
- Appointment PDF export: implemented; two selected photos and bounded context/excerpts, explicit omission labels. Valid PDF generation/rendering tested with synthetic data. Native save requires version 11; real phone PDF/Gallery/share acceptance is pending.

The connected phone was confirmed unlocked but still reports installed version 9 / 1.0.7. Android Studio is awaiting approval at its Confirm Exit prompt for a mirror-host restart. No new device UI, purchase or real screenshot acceptance has been claimed.
