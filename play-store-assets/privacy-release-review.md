# Privacy and store review — 17 November 2026

Draft review, not a submitted declaration or legal certification.

## Changes completed

- Photo pages request one-hour signed storage links for paths belonging to the signed-in user. Uploads store relative paths, validate angle/type/size, and clean up a newly uploaded file if the database insert fails.
- Privacy copy explains that anyone possessing a valid signed link can open it, and describes AI provider sharing. Removed unsupported automatic Clinic sharing and hosting-region assertions.
- Removed an unimplemented Pro export promise and unverified trial promise. AI analysis copy now matches the 30-day API limit.
- Account deletion origin/authentication/confirmation, recursive photo removal, pagination, failure ordering and cookie cleanup pass isolated tests. A live disposable-account deletion has not been performed.

## Source-based declaration worksheet

| Data or purpose | Evidence to consider before final submission |
| --- | --- |
| Account email/name and identifiers | Supabase authentication and profiles; used for account access and personalization. |
| Progress photos and treatment/log history | Storage and database; health-related information. Verify bucket privacy and row-level policies in production. |
| AI prompts, messages and selected images | OpenRouter and upstream model provider handling must be disclosed accurately; verify retention and provider settings. |
| Purchases and entitlement identifiers | Google Play/Paddle subscription verification and webhook records. Do not describe card data as stored by HairMap without evidence. |
| Email reminders and push subscriptions | Resend, Upstash scheduling and web-push delivery. Verify production sender and actual schedule. |
| Hosting/operational logs | Vercel and Supabase; verify actual logging, retention and regional settings. |
| Analytics | Environment variables alone do not establish collection. No initialized PostHog client was confirmed in this review. |

## Required before public release

1. Verify backup retention and deletion behavior against actual provider configuration; unsupported fixed deletion deadlines were removed from the policy.
2. Test a disposable account end to end: upload, request deletion, confirm storage and associated database removal, and explain separate subscription cancellation.
3. Confirm all production storage/RLS policies and provider retention settings.
4. Clinic sales, fabricated testimonials and HIPAA/BAA marketing promises were removed. The Clinic page now says these features are in development. Re-review any future service and agreements before marketing clinical compliance.
5. Complete Data safety, health-app, audience, ads, content rating and app-access forms against the final build and actual processing. No forms were submitted in this pass.
6. Capture genuine Play-installed device screenshots: dashboard, treatment log, photo history/comparison, account/theme selection and upgrade terms. Avoid personal data, fabricated charts and unsupported outcomes.

## Primary references

- [Google Data safety](https://support.google.com/googleplay/android-developer/answer/10787469)
- [Google account deletion](https://support.google.com/googleplay/android-developer/answer/13327111)
- [Google listing assets](https://support.google.com/googleplay/android-developer/answer/9866151)
- [Supabase signed URLs](https://supabase.com/docs/reference/javascript/storage-from-createsignedurls)

The regenerated 1024×500 feature graphic is a marketing graphic, not an app screenshot. The approved 512px icon is preserved.
