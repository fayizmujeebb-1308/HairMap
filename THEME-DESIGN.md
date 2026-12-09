# HairMap visual direction

## Current user direction — green identity and selected-tab motion

This section supersedes the colourless flat pass below. The user requested more colour, a professional health-app feel and green animation on the selected bottom tab.

- Green is the shared action/selection colour in all appearances. Light uses fresh white cards on a soft green-grey page; Warm uses ivory with leafy green; Dark uses neutral charcoal, separated slate-charcoal cards and clear green accents. Learning and progress have restrained amber/blue category accents. No glossy gradients, blur or coloured glow were reintroduced.
- Card corners are consistently 12px. Dashboard record metrics are separate compact coloured surfaces rather than a bordered spreadsheet-like strip. Small headings use ordinary case instead of ubiquitous uppercase labels.
- Selected bottom-tab icon has a filled green capsule, white icon and 240ms short lift/scale/fade confirmation; its label is green. Inactive tabs remain quiet. Reduced-motion rules remove the animation. Each route exposes one aria-current=page item.
- Reference review: [Bearable Google Play](https://play.google.com/store/apps/details?id=com.bearable), [Bearable App Store](https://apps.apple.com/us/app/bearable-symptom-tracker/id1482581097), [Bearable official website/screens](https://bearable.app/). Grouped records, recognisable colour cues and selection feedback inform this interpretation; HairMap's green treatment is its own adaptation, not a claim that Bearable uses this exact palette/navigation.
- Fixed a preview-only route stub that always highlighted You. Actual application navigation already reads the current Next.js route. The sample preview now supports all five tabs and highlights the matching one. Photo actions, forms and real account access remain disabled in the sample preview.
- Browser-verified all five selected states and appearance switching; no horizontal overflow at the checked phone width. Selected animation reports tab-selected / 0.24s. All 12 sampled text/card pairs pass, minimum 4.90:1; white selected icons pass at 6.08:1 light and 6.07:1 dark. System reduced-motion emulation was not performed. Evidence: audit-verification/green-ui-2026-12-08.json.

## Flat screen implementation — latest, 8 December 2026

- Light uses white on white; Warm uses matching off-white page/card surfaces; Dark uses matching graphite page/card surfaces. Separators, spacing and typography establish hierarchy. Corners are 6px. Buttons may retain a solid action color; ordinary panels do not use decorative depth.
- Removed remaining inline shadows, blur filters and decorative gradients from tracker components, including article surfaces, comparison handle and date picker. The comparison handle is opaque, with a plain divider. Dark modal backdrops remain to separate a dialog from its content.
- The progress ring is replaced by a numeric summary; routine completion uses a simple text status. Assistant/paywall content uses native expandable topic rows instead of simulated chat, bouncing dots and large sales graphics. Live chat uses a textual waiting indicator. Category/learning icons use shared line artwork on neutral tiles.
- Reviewed [Medisafe on Google Play](https://play.google.com/store/apps/details?id=com.medisafe.android.client), [Medisafe on the App Store](https://apps.apple.com/us/app/medisafe-medication-management/id573916946), and [the official web presentation](https://medisafeapp.com/). The interpretation is conventional records, grouped lists and clear controls; no branded artwork or screenshots were copied.
- Reviewed actual Dashboard, Routine Log and Account page output plus assistant information at 390×844 with fictional data. Checked layouts have zero rendered shadows/backdrop filters and no horizontal overflow. Expandable help, preview screen navigation and appearance switching work. All 12 sampled normal-text contrast pairs pass, minimum 4.84:1. This is limited visual evidence, not a complete accessibility audit.
- A safe design preview is available while its local server runs: http://127.0.0.1:3101/?screen=dashboard&theme=botanical. It is labelled sample data, has disabled form submission and no cloud account access. It is not production or a working purchase/photo test environment. Evidence: audit-verification/flat-ui-2026-12-08.json.

Earlier values below are design history and are superseded by this section.

## Current direction — neutral tracker, 8 December 2026

This section supersedes the older palette descriptions below. Visible appearance names are **Light**, **Warm** and **Dark**. Internal IDs remain botanical/editorial/midnight to preserve existing account and device preferences.

- Light: white cards on #F5F6F7 with a muted slate accent #405568. Warm: off-white #F7F5F1 with stone surfaces and muted olive #565D50. Dark: graphite #17191C with grey surfaces and a restrained slate #B0BDC7. Rose, sage-tinted pages and mint actions are removed.
- Use plain 25px semibold headings, 10px corners, neutral dividers and no decorative shadows. Reserve accent colors for controls, selection and meaningful chart data. No page-entry motion, oversize icon badges or decorative scale effects.
- The dashboard uses a compact tracking record row rather than an adherence ring or a prominent self-reported clinical classification. The assistant and account upgrade are ordinary rows rather than large banners. Saved data is unchanged.
- Routine setup uses shared line icons and plain option labels. Navigation selection uses color and weight without the filled icon pill. Optional self-reported profile fields are not promoted as necessary for accurate tracking.
- Reference review: [Withings on Google Play](https://play.google.com/store/apps/details?id=com.withings.wiscale2), [Withings on the App Store](https://apps.apple.com/us/app/withings/id542701020), [Apple Health on the App Store](https://apps.apple.com/us/app/apple-health/id1242545199), and [MyTherapy on Google Play](https://play.google.com/store/apps/details?id=eu.smartpatient.mytherapy). The store presentation itself can be glossy; the adopted direction is neutral in-app surfaces, grouped records and clear hierarchy, not promotional graphics. No proprietary screenshots or icons are bundled in HairMap.
- Verified actual dashboard with fictional records at 390×844: all three appearances switch without horizontal overflow. All 12 sampled normal-text/card contrast pairs pass 4.5:1; minimum 5.06:1. This is not a whole-app accessibility certification. Evidence: audit-verification/neutral-dashboard-2026-12-08.json and subtle-theme-contrast-2026-12-08.json.

## Earlier design history

The three appearances share one deliberate interface. Their colors change; the hierarchy and interaction patterns stay consistent.

- Use DM Sans throughout the signed-in tracker, with semibold page titles and tabular metric numbers. DM Serif may remain on public editorial pages. Use type size and spacing to establish hierarchy before adding decoration.
- Botanical uses ivory and forest green. Editorial uses warm cream, rose, and espresso. Midnight uses charcoal and muted mint. Use accent color sparingly for selected controls, actions, and meaningful data.
- Use solid accent fills, opaque cards, neutral dividers, and minimal shadows. Avoid decorative blobs, colored glows, and glass effects on ordinary cards. Image overlays may use contrast treatments when the underlying content requires them.
- Appearance settings use compact rows with small palette samples and a radio indicator. Selection must not change border thickness or shift the layout.
- Keep navigation feedback and loading indicators. Content appears immediately without entrance fades, staggered cards or decorative bounce. Respect reduced-motion preferences.
- Maintain at least 4.5:1 for normal text tokens against page/card surfaces. Verified minima: Botanical 4.83:1; Editorial 4.59:1; Midnight 6.36:1. These token checks are not a complete accessibility audit of every component.
- Keep data, labels, and useful controls prominent. Do not add decorative illustrations, fake statistics, or extra promotional cards to make a screen look finished.

17 November refinement: shared tokens and animations, theme picker, bottom navigation, account, dashboard, photo screen, coach paywall, and upgrade screen. Functional theme IDs, preference migration, billing, and authentication are unchanged by this styling pass.

## Health and fitness refinement

- Daily tracking takes priority: treatment status first, readable metric labels, real photo history, and conventional navigation with all five labels visible. Removed drag navigation and the floating unlabeled log control.
- Shared line icons replace emoji on dashboard, account, treatment log and progress. No invented peer rankings or clinical outcome claims in coach previews.
- Account uses a compact identity section rather than a decorative profile banner. Normal cards use neutral borders and restrained 16px corners. Signed-in text maps to palette tokens in every appearance, with secondary labels at least 11px.
- Reference principles: [Oura's daily focus, metrics and long-term trends](https://ouraring.com/blog/new-oura-app-experience/) and [Apple Health's daily/over-time organization](https://www.apple.com/health/). These inform hierarchy and navigation; no logos, screenshots or proprietary UI assets were copied.

## 8 December cleanup

- Removed entrance-animation classes and duplicate delay/keyframe/skeleton CSS. Loading placeholders use a slow opacity change instead of a travelling shimmer; spinners remain for active requests.
- Normal application cards now use 12px corners, no glow/drop shadows and 140ms color/opacity feedback. Focus outlines and theme-aware form text/placeholders are explicit. Photo overlays keep their readability treatment.
- Auth pages use the shared page background and solid brand fill; decorative radial blobs and hard-coded green button gradients were removed.
- Browser fixture checked at 390×844: Editorial, Botanical and Midnight selections worked without horizontal overflow. Midnight inputs use the expected readable text/card tokens; actual onboarding reports no entrance animations. These checks use fake records and do not replace whole-app, screen-reader or real-device QA.
