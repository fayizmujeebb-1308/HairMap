# HairMap feature review — 15 December 2026

Scope: public Google Play/App Store listings and product websites, compared with HairMap source. Competitor descriptions are developer claims, not independently tested performance or medical validation. Listing availability varies by region. This is a focused sample, not proof of worldwide uniqueness.

## What we are building

A personal haircare record: consistent photos, routines chosen by the user, reminders, contextual notes, and useful comparisons. Monthly/yearly Pro lead, weekly under More plans. Android checkout stays with Google Play; web checkout uses Paddle. Seven onboarding questions guide tracking preferences. Actual local collages/calculations precede the paywall and the saved result opens after verified access. The product should reward useful tracking, not invent a growth score.

## Public competitors reviewed

- [Follicle on Google Play](https://play.google.com/store/apps/details?id=com.follicleapp.follicle), [App Store](https://apps.apple.com/ca/app/follicle-hair-growth-tracker/id6762529503), [website](https://follicle-app.com/): ghost camera overlay, photo consistency checks, comparison tools, journal/context and routines, reminders, progress cards and video exports.
- [ScalpShot on Google Play](https://play.google.com/store/apps/details?id=com.clearstackapps.scalpshot): reference outline, repeatable camera setup, comparisons, routine/photo reminders, local records and doctor PDF.
- [Folicle on Google Play](https://play.google.com/store/apps/details?id=com.folicle.app): guided scalp regions, treatment records, comparison maps, AI coach and appointment PDF. Its advertised coverage/score claims require validation; they are not a reason to add unvalidated measurements to HairMap.
- [Norwood website](https://getnorwood.com/): guided regions, comparisons, routine timeline, local storage and reminders; optional microscope workflow.
- [Hair Care Routine 360 on App Store](https://apps.apple.com/us/app/hair-care-routine-360/id6742663422): schedules, check-ins, before/after images and community sharing.
- [Hairly on App Store](https://apps.apple.com/us/app/hairly-hair-health-ai-scanner/id6754949306): scan/report and care-plan positioning. No inference that advertised analysis is clinically validated.

## HairMap implementation comparison

| Capability | HairMap source status | Decision |
|---|---|---|
| Seven welcome questions and saved preferences | Present in onboarding and account preferences | Keep, connect to useful check-in guidance |
| Routines, completion history, flexible schedules | Present | Keep; final real-device acceptance remains open |
| Routine reminders | Present; general-user sender verification remains open | Do not promise fully ready email delivery |
| Six-angle photos and signed private previews | Present | Keep |
| Before/after slider | Present | Improve: all eligible angles, require separate saved dates |
| Photo collage and actual timeline calculations | Present; local JPEG persists across checkout | Keep as a useful preview, not a unique-market claim |
| Personal notes and side-effect journal | Present | Keep user-reported, avoid inferred diagnosis |
| Coach / record summaries | Present, consent and Pro gated | Explain limitations; avoid fabricated answers/scores |
| My Plan / restore / subscription management | Present | Keep separate Play/web billing and verification |
| Capture ghost overlay / repeatable camera setup | Not present in the reviewed capture flow | High-priority next capability; needs permission/lifecycle/device work |
| Historical photo selection | Added: one angle at a time, 12-record batches, pair selection retained across older batches | Owned/Pro-gated; device acceptance remains open |
| Appointment-ready report with context | Not established as a complete export flow | High-value next phase; inspect export scope/consent before implementing |
| Community / social feed | Not present | Defer: moderation/privacy cost, weak launch value |
| Automatic density/growth or treatment-effect scores | Not a validated HairMap capability | Do not add or advertise |

## Implemented from this review

Photo check-in guide on Photos: missing baseline angles, due angles using the chosen weekly/fortnightly/calendar-month schedule, different-date record coverage, and a practical repeat-photo checklist. Uses existing owned summary data and tracking timezone; no new database query for photo history, AI request, image transmission, permission or notification. Schedule means in-app guidance, not a newly scheduled push/email.

Progress now shows every eligible standard angle rather than just the first three. Two photos saved the same day are no longer presented as a time comparison. Null, invalid, future or reversed endpoint dates do not qualify. Dates describe saved records, because the current upload action records upload time; we do not mislabel these as verified capture dates. The default Progress view uses first/latest endpoints. The new History & comparisons page lets users choose their own pair across bounded older batches; it does not automatically identify a visually matched pair.

## Distinctive direction: a useful journey record

Positioning to build toward: **Know what to record next. See what changed in your routine. Bring a clearer record to your next appointment.**

The differentiator should be the quality of this joined experience: a repeatable photo setup, dated routine changes/notes alongside comparisons, and an optional appointment pack that explicitly shows gaps and uncertainty. Individual pieces already exist in competitors. Do not claim “first,” “only,” clinical accuracy, guaranteed regrowth or proof a treatment works. The current release delivers next-photo guidance and user-selected historical comparisons; camera setup, joined context timeline and appointment export are future work, not shipped promises.

Priority order: (1) validate this guide and remaining launch gates; (2) camera alignment and capture-date/condition records; (3) bounded historical pair selection; (4) private appointment export containing selected photos, routine changes and user questions. Keep these additions within the existing Pro boundary while preserving account, privacy and plan controls for everyone.
