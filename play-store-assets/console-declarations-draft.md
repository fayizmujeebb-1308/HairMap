# Play Console declarations — review before submission

## Health classification saved — 9 December 2026

Saved Medication and treatment management plus Other. Other description: "Personal hair-care progress photos, routine logs and reminders, and informational AI summaries of user-selected records. The app does not diagnose conditions, prescribe treatment or provide clinical decision support." No medical-device/clinical-support category selected. Console reports no additional regional requirements currently needed and Dashboard shows 6/12 setup tasks. Not sent for review; recheck final deployment against these statements before submission. Content rating requires explicit IARC agreement acceptance.

## Console saves — 8 December 2026

The live Console now has the privacy-policy URL and saved answers: no advertising, not a government app, and no financial features. Health & Fitness category and the existing public support email/HTTPS website are saved. Dashboard verified 5/12 setup tasks complete. Reviewed English listing copy, icon and feature graphic are saved as a draft; no screenshots or review submission. The remaining proposed mappings below remain unsubmitted and unverified against the final deployment.

This is a preparation note, not a submitted declaration. Confirm each item against the production build and current Play Console form.

## Source review — 7 December 2026

- **Health declaration:** Medication and Treatment Management is a likely applicable category because users save routine schedules and reminders. Other Health or Diseases and Conditions Management may apply to the hair/scalp record features; choose against the final Console wording and build. These are proposed mappings, not submitted answers or a medical-device classification.
- **AI disclosure:** the local app now has separate, unchecked sharing controls for summaries and messages. Summary sharing covers up to six saved photos, dates/angles and record counts; chat sharing covers messages/recent conversation. Both APIs reject requests without the matching confirmation header. No provider call is made by those routes before this check. This implementation has not been deployed; it does not establish provider retention settings or legal consent certification.
- **Ads:** no advertising SDK was found in package.json or the reviewed app integration. Recheck final dependencies and Console before answering; this does not determine age rating or audience.
- **App access:** login is required. Prepare a dedicated reviewer test account with access to the declared paid features and no owner/personal records. Keep credentials out of these files and provide them only in the Console's designated app-access form. No account was created in this pass.
- **Audience/content rating:** health-related features do not by themselves determine a target age or rating. Confirm the intended audience and answer the actual questionnaire; no rating or child-directed status has been invented.
- **Owner verification:** merchant identity/bank checks and provider retention/backups remain unverified. A draft worksheet cannot complete these requirements.

References checked 7 December: [health declaration](https://support.google.com/googleplay/android-developer/answer/14738291), [testing requirements for eligible personal accounts](https://support.google.com/googleplay/android-developer/answer/14151465). For applicable accounts, the latter specifies 12 opted-in testers continuously for at least 14 days before applying; this is not evidence that HairMap has completed that period.

## Health apps

HairMap stores hair/scalp progress photos, treatment routine logs, self-reported hair-loss information, and AI-generated informational insights. Declare the health features that accurately match these functions. The app does not claim to diagnose or treat a condition and is not presented as a medical device.

## Data safety facts to verify

- **Account information:** email and profile fields such as name, country, and self-reported hair-loss stage.
- **Health-related information:** treatment routines, adherence logs, side-effect notes, hair-progress photos, and analysis results.
- **User content sent to AI:** coach messages and recent conversation history; for requested progress summaries, up to six selected photos, their dates/angles, and photo/routine-log counts are sent to OpenRouter. The current summary route does not send profile classifications or treatment names. Verify that this reviewed implementation is deployed before submitting declarations.
- **Service providers:** Supabase stores account records and photos; Vercel hosts and processes the service; OpenRouter and upstream models process requested AI features; Resend and Upstash provide reminder infrastructure; Google Play and Paddle process Android and web subscriptions respectively.
- **Payments:** HairMap does not collect full card details in its own forms. Purchase identifiers and entitlements are processed by HairMap. Verify the Console’s exact questions against both provider integrations.
- **Security:** app traffic uses HTTPS. Confirm the production storage and backup settings before declaring encryption or retention details.
- **Deletion:** users can delete from Account settings or request help at `https://hair-map.vercel.app/delete-account`. Confirm the deployed page and service-role configuration work before submitting.

## Still needed

- Verify the production privacy policy accurately describes all providers and retention.
- Complete content rating, audience, ads, and app-access forms.
- Add at least two current phone screenshots captured from the real app after device testing.
- Confirm the final package name, version code, and signing certificate against the existing Play Console app.

17 November: package com.hairmap.app2, version 3 / 1.0.1 and Billing permission were verified on an installed debug build. Both Google subscription plans are active in 175 regions. This does not complete purchase lifecycle, privacy or final release declarations. See privacy-release-review.md and ../PENDING.md.
