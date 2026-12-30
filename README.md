# KisanSetu — Farmer-to-Consumer Marketplace (SIH26033)

> **Smart India Hackathon Problem Statement SIH26033:**  
> *"Multiple intermediaries reduce farmers' earnings and increase consumer prices."*

KisanSetu lets farmers list produce, manage inventory and fulfill orders. Buyers compare prices, order from multiple farms and track deliveries. Administrators review accounts, prices, disputes and payment records.

See the [release and operations guide](docs/operations.md) for environment setup, scheduled market imports, Razorpay, testing and rollback. The running API exposes its OpenAPI overview at `/api/openapi.json`.

---

## 🌾 Key Highlights & Innovations

1. **Direct Farm-to-Consumer Trade**:
   - Farmers list produce directly with custom pricing, photo uploads, stock quantities, and harvest freshness dates.
   - Buyers can compare direct prices and quoted delivery costs before ordering.

2. **Geospatial Proximity Search (`$geoNear` / 2dsphere)**:
   - Location-aware search allows buyers to find fresh produce within 10km, 25km, 50km, or 100km radius.
   - Interactive Leaflet map visualization with live radius circles and farmer pinpoint markers.

3. **Smart Fair-Price & Distress-Sale Anomaly Protection**:
   - Uses recent AGMARKNET district rates when available and marks estimates separately.
   - Automatically flags listings priced at least 30% below the benchmark as potential distress sales, surfacing alerts on the Admin Command Center to protect farmers from exploitation.

4. **Mandi price history**:
   - Interactive 6-month historical time-series charts on produce detail pages showing district averages and fair-price floors.

5. **KYC Verification & Trust Badges**:
   - Administrative review of land registry notes and FPO credentials with one-click verification that attaches the "Verified Farmer" badge across marketplace listings.

6. **Order tracking**:
   - Visual 4-stage tracking timeline (`Order Placed` → `Confirmed` → `In Transit` → `Delivered`) with seller-updated timestamps and notes.

7. **Protected sessions and checkout**
   - Server-side sessions, separate payment confirmation and transaction-backed inventory updates.

---

## 🏗️ System Architecture

```
                                +-----------------------------------+
                                |     KisanSetu React Client        |
                                | (Vite, Tailwind, SVG, Maps     )  |
                                +-----------------+-----------------+
                                                  |  (REST API / Session)
                                                  v
                                +-----------------+-----------------+
                                |      Express.js Backend API       |
                                |  (Auth, Upload, Zod, Rate Limit)  |
                                +--------+--------+--------+--------+
                                         |        |        |
                   +---------------------+        |        +---------------------+
                   v                              v                              v
        +--------------------+          +--------------------+          +--------------------+
        |  Fair-Price Engine |          |   Image Processing   |          |  MongoDB Database  |
        |  (Distress Alerts) |          | (MongoDB WebP)  |          | (2dsphere GeoNear) |
        +--------------------+          +--------------------+          +--------------------+
```

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18, Vite | High performance single-page application |
| **Styling** | Tailwind CSS, Lucide Icons | Responsive marketplace interface |
| **Visuals & Charts** | SVG | Interactive mandi price history |
| **Geospatial Maps** | Leaflet, React-Leaflet | Visual radius filter & farmer map markers |
| **Backend** | Node.js, Express.js | Scalable RESTful API service |
| **Database** | MongoDB, Mongoose | Geospatial `2dsphere` indexed document store |
| **Validation** | Zod | Request body, query, and param validation |
| **File Storage** | Multer, Sharp | Decoded, resized WebP images in MongoDB |
| **Security** | HttpOnly sessions, Bcryptjs, Rate Limit | RBAC auth, hashed passwords, brute-force limits |

---

## ⚡ Quick Start & Setup

### Prerequisites
- Node.js (v22.12+)
- MongoDB replica set or Atlas. Copy `server/.env.example` to `server/.env` and set the URI for your deployment.

### 1. Installation
Install all dependencies for root, server, and client with one command:
```bash
npm run install:all
```
*(Or run `npm install` in root, `/server`, and `/client` respectively)*

### 2. Seed Database with Realistic Indian Agricultural Dataset
Populates 11 demo users across Indian agricultural hubs (Pune, Nashik, Karnal, Varanasi, Shimla, Wayanad), 425 historical price points, produce listings, and sample orders:
```bash
ALLOW_DEMO_RESET=yes npm run seed
```
This optional step erases the local `kisan_demo` demo collections. Skip it for existing data.

### 3. Start Full-Stack Application
Start both backend API (port 5001) and frontend client (port 5173) concurrently:
```bash
npm run dev
```

Visit **http://localhost:5173** in your browser.

---

## 🔑 Demo Credentials (Local fixtures only)

| Role | Name | Phone Number | Password | Region & Focus |
|---|---|---|---|---|
| **Farmer** | Ramesh Patel | `9876543210` | `password123` | Pune, MH (8.5 Acres, Organic Wheat & Tomatoes) |
| **Farmer** | Sunita Deshmukh | `9876543211` | `password123` | Nashik, MH (12 Acres, Onions & Grapes) |
| **Buyer** | Priya Sharma | `9123456780` | `password123` | Pune, MH (Direct Household Consumer) |
| **Buyer (FPO)** | Amit Verma | `9123456781` | `password123` | Mumbai, MH (APMC Wholesale Retailer) |
| **Admin** | KisanSetu Officer | `9999999999` | `admin123` | National Agri Directorate (KYC & ML) |

---

## 📡 API Endpoint Reference

### Marketplace interface

- The location picker stores a district on this device. GPS coordinates remain in memory for nearby searches. Search suggestions come from available listings. Harvest filters use the stored harvest month (`harvestMonth=YYYY-MM`). Use `farmer=<id>` for a grower storefront.
- Guests keep their basket and wishlist in this browser. Signing in with a buyer account imports missing items without replacing quantities already saved on the account. Each list holds up to 50 items. The address book holds up to 10 addresses, with the first used as the default. One-time addresses are kept on the order only.
- Wishlist price drops are checked while browsing, on focus and every two minutes. Marking a drop as seen updates the comparison price. There are no outgoing emails or push messages.
- Buyers can check out selected items across growers in one transaction. Each listing produces its own tracked order. Farmers can supply a flat `deliveryFee` in rupees and `deliveryDays`. Checkout must echo the displayed fee as `expectedDeliveryFee` (null for an unquoted fee). Unquoted delivery charges are excluded from the subtotal.
- Buyers can post one public review per delivered order using `POST /api/orders/:id/review` with an integer `rating` from 1 to 5 and a `comment` of up to 500 characters. The listing response includes up to 20 recent reviews and the grower's aggregate rating. Avoid adding personal information to public comments.
- A scheduled district import supplies dated AGMARKNET observations. Demo history is illustrative. Delivery updates come from growers.

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register new Farmer or Buyer with location & geo coordinates.
- `POST /api/auth/login` — Phone & password authentication (rate-limited, sets an HttpOnly session cookie).
- `POST /api/auth/logout` — Revoke the session.
- `GET  /api/auth/me` — Retrieve active session user profile.
- `PUT  /api/auth/profile` — Update location, name or farmer bio details.

### Produce Listings (`/api/listings`)
- `GET    /api/listings` — Search listings with pagination (`page`, `limit`), filters (`crop`, `district`, `farmingType`, `onlyVerified`), and geospatial proximity (`near=lng,lat`, `maxDistanceKm`).
- `GET    /api/listings/:id` — Get produce details + district historical benchmark.
- `GET    /api/listings/farmer/mine` — Farmer-specific produce list with order count stats.
- `POST   /api/listings` — Farmer creates listing with Multer image upload + automated fair-price evaluation.
- `PUT    /api/listings/:id` — Update listing price, quantity or details.
- `DELETE /api/listings/:id` — Archive listing and preserve order references.

### Orders Lifecycle (`/api/orders`)
- `GET /api/shopping` and `PUT /api/shopping` — Buyer-only cart, wishlist and addresses. Supply the current revision on writes. Refresh after a conflict.
- `POST /api/shopping/quote` — Check current price, stock and delivery for up to 50 listing IDs.
- `POST /api/orders/checkout` — Submit an array of unique listing items with quantities and expected prices, a shared delivery address and payment method, and the retry header described below. Include `cartRevision` for basket orders. Only purchased lines are removed. Any conflict rolls back all changes.
- `POST /api/orders` — Legacy single listing checkout.
- `POST /api/orders/:id/cancel` — Buyers can cancel their own unpaid pending or confirmed orders before dispatch. Stock is restored exactly once.
- `POST /api/orders/:id/refund` — For delivered, paid orders the seller may approve or decline a full refund request. Approved Razorpay refunds are submitted to the gateway. Buyers confirm receipt for offline refunds.
- The order dashboard refreshes every 30 seconds while visible. Downloadable HTML purchase records can be printed or saved as PDF by the browser. They are not tax invoices.
- `GET   /api/orders/mine` — Role-aware order list (Farmer views sales, Buyer views purchases).
- `GET   /api/orders/:id` — Detailed order view with status timeline.
- `PATCH /api/orders/:id/status` — Farmer/Admin updates status (`pending` → `confirmed` → `in_transit` → `delivered`). Cancellation is possible before dispatch.
- `GET   /api/orders/farmer/earnings` — Farmer GMV, completed orders, and crop revenue chart breakdown.

### Price Trends & Anomaly Intelligence (`/api/price-trends`)
- `GET /api/price-trends?crop=&district=` — 6-month historical time series, district benchmark price, and fair-price floor.
- `GET /api/crops-districts/meta` — Dropdown filters for crops and agricultural districts.

### Farmer and administrator dashboards

- Farmers can search and edit their inventory, pause listings, schedule publication in Indian Standard Time and set a low-stock threshold per listing (10 kg by default). Alerts appear in the dashboard. Stock edits from the dashboard send the listing revision and return HTTP 409 if a sale or edit has changed it. Refresh before retrying.
- Download the template from **My farm → Import CSV**. Use a CSV up to 60 KB with 1–50 new listings and YYYY-MM-DD dates. Scheduled CSV listings open at midnight IST. Preview the batch before importing. `POST /api/listings/bulk` validates and inserts all rows together. Repeating an import creates additional listings.
- `GET /api/desk/report` accepts inclusive IST order dates in `from` and `to`. Farmers see their own orders and administrators see the whole marketplace. District demand uses the delivery address. Order value includes quoted delivery and excludes cancellations and refunds confirmed received. Payment history reflects recorded receipts. Older records may have no confirmation date.
- CSV and Excel sales exports use the selected filters. The regional summary groups by delivery district and state. Audit exports include the current page. Reports load matching rows in the browser, so use narrower date ranges for large datasets.
- Administrators use `GET /api/desk/queue/:kind` to search farmers, buyers, listings, orders, disputes and audit records. `PATCH /api/desk/:kind/:id` records a decision with a reason. Verification and offline receipts use manual review. Razorpay transactions require a confirmed provider capture. Suspension ends sessions and blocks access. Suspended farms and hidden, paused or future listings are excluded from new purchases.
- Either order participant can submit one case via `POST /api/desk/orders/:id/dispute`. Both parties see the issue and the administrator's resolution. Resolution does not update fulfillment or transfer funds. Follow the refund process separately.

### Admin Command (`/api/admin`)
- `GET   /api/admin/farmers/pending` — List pending farmer KYC applications.
- `PATCH /api/admin/farmers/:id/verify` — Approve / verify farmer account.
- `GET   /api/admin/flagged-listings` — List statistical price distress outliers.
- `PATCH /api/admin/listings/:id/unflag` — Dismiss price anomaly flag.
- `GET   /api/admin/stats` — Platform GMV, total volume, verified farmer ratio, top crops.

---

## 🧪 Running Automated Tests

Run `npm run verify` from the root with dependencies installed, Chrome available and `mongod` on PATH. It starts an isolated database, runs the API and production configuration tests, builds the app and checks the main workflows in Chrome. All external payment and market data tests use fixtures.

For the API suite alone, use a disposable local replica set. The following commands reset the test database.

```bash
export NODE_ENV=test
export MONGO_URI='mongodb://127.0.0.1:27017/kisan_test?replicaSet=rs0'
ALLOW_DEMO_RESET=yes npm run seed
npm test
```

## Production rollout

- Use Node 22.12+ and a transaction-capable MongoDB deployment. Set `NODE_ENV=production`, `MONGO_URI` and `CLIENT_URL` (comma-separated exact HTTPS frontend origins). Serve the API under the same site, preferably at `/api`. Set `VITE_API_URL` only for a separate API origin. The database user needs permission to create the checkout uniqueness and session expiry indexes.
- Existing bearer tokens are retired. Sign in again. Cookies expire after 12 hours and logout revokes the session. Send credentials and `X-Kisan-Request: 1` with writes, including sign-in and uploads. The React client handles this automatically.
- Review existing accounts before rollout. Remove demo data from production after backup and review. Known demo passwords are blocked in production. Only reviewed MongoDB account IDs in `ADMIN_IDS` can act as production administrators. An empty list disables production admin access. For email sign-in, set ADMIN_EMAIL in the provisioning process only. The login form accepts the provisioned email address, username or phone. For a new administrator, pipe a secret from your password manager into `node server/src/provisionAdmin.js USERNAME PHONE "Full Name"` and add the returned ID to the allowlist. Restart after configuration changes.
- New images are re-encoded and stored separately in MongoDB. Back up and migrate any legacy files under `server/uploads` before switching hosts. The application accepts five files of up to 5 MB each, subject to hosting request limits.
- Send `expectedPrice` in rupees per kilogram and a unique `Idempotency-Key` header (16–100 letters, digits, underscores or hyphens) for each checkout. Reuse the key and unchanged payload on retries. A changed price or insufficient stock returns 409.
- Buyers, sellers or admins can cancel pending or confirmed orders. For offline payments, after delivery record actual receipt separately with `{"status":"delivered","paymentStatus":"paid"}`. This is manual reconciliation. Review historic paid flags since earlier versions marked delivery as payment.

---

## 📜 License
MIT License. Built with passion for Smart India Hackathon (SIH26033).
