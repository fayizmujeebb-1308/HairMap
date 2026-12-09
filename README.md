This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Android release signing

The release bundle is signed with the existing upload keystore at `android/hairmap.jks` by default. Before building a release, provide these values through your local Gradle user properties or environment; do not commit the passwords:

- `HAIRMAP_UPLOAD_STORE_PASSWORD`
- `HAIRMAP_UPLOAD_KEY_ALIAS`
- `HAIRMAP_UPLOAD_KEY_PASSWORD`
- Optional: `HAIRMAP_UPLOAD_KEYSTORE_PATH` to use a keystore at another path

Then run `android/gradlew.bat bundleRelease` from the `android` directory. Keep a secure backup of the keystore and use the upload certificate already registered in Play Console.

The Play listing draft and generated feature graphic are in `play-store-assets/`. Capture current in-app screenshots during device testing before completing the store listing.

## Android subscription billing

Release safety: the current local code requires `supabase/release_safety.sql` after the base SQL migrations and before deployment. This includes `treatment_logs.entry_kind` and `record_routine_entry` for note separation and retry-safe routine logging. See REPAIRS-2026-12-06.md for the tested changes and remaining production gates. Use Node.js 22 or newer (production is configured for Node 24). The Capacitor archive dependency is pinned to patched tar 8.1.3; extraction of all five bundled templates is tested. ESLint 9 uses eslint.config.mjs. A future framework/toolchain upgrade remains separate from these security fixes.

The latest migration also adds `treatment_stack.weekly_day`, enables midday logging, enforces scheduled weekdays/start dates and keeps the progress-photo bucket private. Before deployment, use `supabase/verify_release_security.sql` for a read-only metadata audit and review its results. As-needed routines are optional manual entries, limited to one per routine/day; they do not have scheduled reminders.

The web app continues to use Paddle. The Android app uses Google Play Billing for the `hairmap_pro_monthly` and `hairmap_pro_yearly` subscription products. Create those two subscription products and active base plans in Play Console, with the exact product IDs, before making purchases available. Prices are loaded from Google Play so regional pricing is accurate.

Before deploying the web backend:

1. Run `supabase/google_play_billing.sql` in the Supabase SQL Editor.
2. Enable the Google Play Developer API and grant a service account access to this Play Console app with permissions to read and manage subscriptions.
3. Configure Vercel OIDC Workload Identity Federation in Google Cloud, and grant the Vercel production identity the `Workload Identity User` role on that service account. This avoids creating a long-lived service-account JSON key.
4. Add `GCP_PROJECT_NUMBER`, `GCP_WORKLOAD_IDENTITY_POOL_ID`, `GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID`, and `GCP_SERVICE_ACCOUNT_EMAIL` as Vercel server environment variables. Keep them server-side; never use `NEXT_PUBLIC_` variables.
5. Deploy the backend, then build and upload a new Android bundle. Google requires the app listing/product setup and a Play-distributed build before live billing products can be fully enabled.

The SQL migration also blocks users from changing subscription status or billing identifiers directly in their own profile. Run it before deployment. Configure `NEXT_PUBLIC_PADDLE_PRICE_ID_MONTHLY` and `NEXT_PUBLIC_PADDLE_PRICE_ID_YEARLY` in Vercel as well; the web Paddle webhook now grants Pro only for those configured prices and ignores old, out-of-order subscription events.

Purchases are verified server-side against the Google Play Developer API before Pro is granted. To test real purchase flows, the app must be installed from a Play test track and the tester must be configured in Play Console. Existing web subscriptions remain Paddle subscriptions; users manage and cancel Android subscriptions in Google Play.

Vercel runs a daily subscription refresh at `/api/cron/google-play` using `CRON_SECRET`; it checks subscriptions nearing expiry and removes Pro access after Google reports that they have expired. Keep Vercel Cron enabled for the project.

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
