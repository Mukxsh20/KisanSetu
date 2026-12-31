# KisanSetu release and operations

## Verify a checkout

Use Node 24, Google Chrome, and a local MongoDB server binary (`mongod`) on PATH.
From the repository root run

```sh
npm ci
npm ci --prefix server
npm ci --prefix client
npm run verify
```

The runner starts its own single-node replica set on an ephemeral loopback port, seeds only that database, tests the API, exercises the production serverless handler with local fixtures, builds a temporary client and drives Chrome. The test browser blocks remote requests. It checks registration, shopping, cancellation, role dashboards, layout width, keyboard dialog interactions and automated accessibility rules. The run fails on serious or critical axe findings and an initial gzip JavaScript payload of 150,000 bytes or more. The printed local API median uses 12 sequential requests against seeded data. It does not predict production capacity.

GitHub Actions runs these checks on pushes and pull requests. Enable required checks in the repository before relying on them as a merge gate. Dependabot checks all three npm manifests and workflow actions weekly. The workflows have no deployment credentials or production access.

## Environments and release

1. Keep development, staging and production in separate databases with distinct credentials. Use a replica set or Atlas, back up existing data and test restoration before an upgrade. Check duplicate usernames and phone numbers across the three account collections. New accounts and username changes reserve identifiers transactionally. Existing profiles are still queried in place. Resolve existing duplicate identities before deployment.
2. Use a separate staging hostname with `NODE_ENV=production`, `APP_ENV=staging`, `CLIENT_URL` containing the exact HTTPS origin, `MONGO_URI` pointing at staging, and an explicitly reviewed `ADMIN_IDS` allowlist. For production set `APP_ENV=production` and change every provider credential and database. Keep `ALLOW_DEMO_RESET` unset. Never set secrets in a Vite variable. Use a same-origin API by leaving `VITE_API_URL` unset.
3. Run `npm run preflight` with the target server environment. This checks configuration without connecting to external services. Check that the database role can create indexes. Connection startup creates the required account, session, inventory, order, market history and geospatial indexes. A failed unique index needs review before startup can succeed.
4. Use the repository root with the included Vercel settings or host the built `client/dist` and run `npm start --prefix server` behind HTTPS. Route both `/api/*` and `/uploads/*` to the server before applying the SPA fallback. Preserve the original request bytes for the Razorpay webhook. Vercel's function request size may further restrict image uploads. Use a managed Node service if your upload sizes exceed the hosting limit. Images are re-encoded as WebP and stored in the database. Include the image collection in backups.
5. Verify `GET /api/ready`, `GET /api/health`, `GET /api/openapi.json`, sign-in, location search, upload, order cancellation and authorization with staging accounts. Confirm the worker schedules below. Deploy production only after checking staging. No production publication or credential setup is performed by the test runner.

## Market reports

Set `DATA_GOV_IN_API_KEY` on a trusted server job. The source is the [Government of India daily mandi feed](https://data.gov.in/apis/9ef84268-d588-465a-a308-a864a43d0070). Run one district or all currently visible selling districts plus all unique state and district pairs in `client/src/cities.json`. Points are approximate [longitude, latitude] city centres. District rates include named reporting markets, and several cities may share a district. No coverage or fulfilment is implied by a city entry.

```sh
npm run sync:mandi --prefix server -- Maharashtra Pune
npm run sync:mandi --prefix server -- --active
```

Schedule the second command daily. A nonzero exit means at least one district needs investigation. Each district import validates the complete page sequence, ignores invalid rows and atomically upserts observations by state, district, crop and trading date. Reimporting a day updates its figures. Historical charts accumulate over successive imports. Exact commodity and location names are matched case-insensitively. Different commodity spellings may need mapping.

The board shows the mean of valid modal prices across reported varieties and markets in that district, converted from rupees per quintal to rupees per kilogram. It is an unweighted comparison. The report date and import time are distinct. Observations over seven days old remain visible as stale history and are excluded from new benchmarks. Where the feed lacks coverage, stored illustrative history or default prices remain estimates. Sales comparisons use matching prices captured at order time, exclude delivery charges and do not estimate net profit.

## Online payments

Use a dedicated Razorpay merchant account for each environment. Collection goes to the configured merchant. This implementation does not onboard sellers for automatic split transfers, run payouts, or issue tax invoices. Confirm your merchant arrangement and farmer settlement process before enabling live collection.

- Set `RAZORPAY_MODE=test` with a test key in development or staging. Only an explicit production environment accepts `RAZORPAY_MODE=live` and a live key. Set `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, and a separate `RAZORPAY_WEBHOOK_SECRET` on the server and recovery worker. Leave mode blank to disable online checkout. Keep each database tied to one gateway environment.
- Enable automatic capture. Register `POST /api/payments/webhook` on the deployed HTTPS origin for captured payments, order payments and refund creation, processing and failure events. Use the same webhook secret on the server. Check a signed delivery and redelivery in staging. A signature failure should return HTTP 400.
- Each item in a basket is an independent order. The server quotes integer paise and assigns the gateway order. The buyer can reopen checkout from My orders. Available methods such as UPI depend on the merchant configuration and device. A signed browser result triggers provider verification. Fulfillment remains blocked until a matching capture is confirmed. Delivery charges agreed outside the listing are excluded.
- Schedule `npm run recover:payments --prefix server` every five minutes using a trusted job runner with the server environment. Avoid overlapping runs. This is a separate process from the web server. It rechecks pending payments, recently cancelled orders and approved or processing refunds. After 30 minutes, unpaid reservations are cancelled and stock restored once. If the gateway is unreachable, the job retains unverified reservations for a retry. Late captures on cancelled orders trigger full refunds.
- Check failed jobs and the administrator refund queue. A seller approval or cancellation of a paid online order can initiate a real full refund. Check the provider reference before intervening. Failed refunds and external partial refunds need operator review. Manual payment methods retain direct settlement and buyer acknowledgement. Never mark an online receipt manually.

Provider references include [checkout integration](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps), [payment lookup](https://razorpay.com/docs/api/orders/fetch-payments/), [webhooks](https://razorpay.com/docs/webhooks/orders) and [refunds](https://razorpay.com/docs/api/refunds/create-normal/).

## Monitoring and rollback

Production logs include request IDs for slow or failed API responses and MongoDB operations taking at least 250 ms. Set `MONITOR_DB=true` to enable the database timing logs locally. Track worker exit codes, webhook retries, refund failures, report freshness and database size. Keep logs free of payment secrets, session cookies and buyer addresses. Application login throttling is per process. Configure shared edge throttling for a multi-instance deployment.

During a rollback, pause new purchases, retain existing payment references, preserve webhook deliveries and continue reconciliation with a compatible worker. Revert the app to a tested deployment. Do not reset the database or replay charges. Reconcile outstanding payments, reservations and refunds before reopening checkout.

## Hosted KisanSetu project

The production URL is [kisan-setu-one-tawny.vercel.app](https://kisan-setu-one-tawny.vercel.app). The project runs from the repository root. The Vercel build forces a same-origin API. The production database is `kisan_setu_prod`, separate from the original demo database. Never seed this production database.

Vercel schedules `GET /api/jobs/mandi` daily at 13:30 UTC (19:00 IST, subject to scheduler precision). The handler verifies the Vercel cron bearer secret and skips imports while the data.gov.in key is missing. Once the key is configured and the app redeployed, the importer downloads the national feed in pages and groups quotes by city directory district and available listing district. Missing reports do not overwrite previous prices. Check job logs for failures. For larger imports, use the CLI on a worker outside the function time limit.

The payment recovery handler is available at `GET /api/jobs/payments`. It checks the same bearer secret. A five-minute payment recovery schedule is **not** active on Hobby. Before live commercial use, choose an eligible hosting plan, set up the recovery worker and merchant settlement process, and verify staging callbacks. Use the production webhook URL `https://kisan-setu-one-tawny.vercel.app/api/payments/webhook` only for the production merchant account.

The Vercel project tracks the `main` branch of `Mukxsh20/KisanSetu`. After pushing, confirm that the production deployment matches the Git commit and verify the public readiness endpoint. Keep `.vercel`, all credentials and local environment files out of version control.

### Road comparison

The public marketplace requests an OSRM driving table from the buyer's browser only on explicit comparison. Origins are public listing coordinates, public market references, or labelled city centre approximations. The destination is the selected city or the GPS location. Coordinates are rounded to three decimals before routing. Results are kept in memory. The radius is still straight-line discovery. Delivery sorting uses seller estimates, with missing estimates last, before pagination. Route durations break ties on the displayed page. Routing does not reserve delivery or modify order estimates.

The default public OSRM endpoint is best effort. For sustained traffic set VITE_OSRM_URL at build time to an HTTPS OSRM server with India coverage, CORS, and table distance and duration support. Keep attribution visible. See [OSRM table service](https://project-osrm.org/docs/v5.24.0/api/#table-service).

Approximate market reference points come from [Gultekdi Market Yard](https://sarhadcollege.education/uploads/3.4.1.pdf#page=42), [Azadpur Mandi](https://www.yellowpages.net/phone-91-1127691748-wholesale-market-New-Delhi-INEN244621.html) and [Vashi APMC](https://www.latlong.net/poi/apmc-fruit-vegetable-market-523052). These represent market areas, not confirmed loading gates.

### Isolated payment testing on Vercel

The optional `/payment-test/` area uses a separate Vercel function, database
(`kisan_setu_payment_test` on the configured cluster), session cookie and guest cart.
Only use synthetic data. Create test fixtures directly in that database. Registration
is disabled. Keep the test administrator ID on the existing administrator allowlist.
The switch `PAYMENT_SANDBOX=enabled` enables that function only. Remove the switch
and redeploy to disable it. Do not point the main application at the sandbox database.

Use `RAZORPAY_TEST_KEY_ID` (prefix `rzp_test_`), `RAZORPAY_TEST_KEY_SECRET` and
`RAZORPAY_TEST_WEBHOOK_SECRET` as server secrets for this function. Register
`/payment-test/api/payments/webhook` on the same HTTPS origin in Razorpay Test Mode.
The sandbox forces test mode. Do not change the main application's APP_ENV or
RAZORPAY_MODE. Verify both config endpoints before testing, and keep production
checkout disabled until explicitly approved. An in-app dispute does not create a
bank chargeback, and a manual settlement does not verify gateway capture or refund.
