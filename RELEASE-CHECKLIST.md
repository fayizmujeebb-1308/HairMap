# HairMap launch checklist

Updated 13 December 2026. This is the current seven-step reference. Older observations are preserved in RELEASE-HISTORY.md; detailed evidence and remaining technical work are in PENDING.md.

## 1. Reconcile code and releases — deployed, acceptance still open

- Web production: https://hair-map.vercel.app. Latest verified count/chart correction: application commit 1cbfa967789778d76505054f8261015a7529f071, deployment dpl_DiyUcfdXT5DsS4BZX86FfBqHpVB8, READY. A subsequent profile-load guard is being deployed; consult the latest PENDING.md entry.
- Android: com.hairmap.app2, version code 9 / 1.0.7, uploaded to internal testing. Any subsequent native upload must use an unused code above 9. Source version alone does not validate an existing bundle.
- Compact photo/activity summaries and the activity index are applied in production. Large routine histories are tested with isolated synthetic data, not private production records.
- Startup has improved in sampled phone checks, but these are not controlled speed benchmarks. The phone disconnected during the 13 December continuation; latest paid-feature/device acceptance is still open.

## 2. Finish provider and account setup — blocked on owner/provider actions

- Google Play products and regional prices are active; Android uses Google Play checkout and server verification.
- Paddle web catalog: monthly $12, yearly $99, weekly $4.99. Monthly/yearly lead; weekly is under More plans. Business verification is Not started. An active catalog does not establish approved live selling.
- Resend has no verified domain. Preserve the single active reminder schedule and owner/test delivery; do not promise general-user email delivery yet.
- Supabase minimum password length is now 8. Email confirmation remains disabled pending reliable general-user SMTP. Free plan has no scheduled backups or leaked-password screening. Establish an approved backup/recovery plan before public launch.
- Google OAuth display branding/custom authentication domain still needs the correct owner account and domain setup. Do not buy a domain or upgrade a plan without a concrete approved purchase.

## 3. Finalize and deploy website/API — code live, configuration gates remain

- Verified-user, onboarding and Pro checks run on protected pages/actions/APIs; database ownership policies remain authoritative.
- Photo storage is private, signed URLs are owner scoped, paid grants require provider verification, and complimentary access is managed separately.
- Full build, TypeScript/lint and targeted session, access, AI, billing, photo and scheduling regressions pass. Known dependency advisory scans were clear at the latest audit; this is not a guarantee against every vulnerability.
- Proposed duplicate ownership-policy cleanup: supabase/owner_policy_performance.sql. Isolated before/after permission tests pass, but provider confirmation expired and the cleanup is NOT applied. Review schema drift and apply through the normal migration confirmation flow later.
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
