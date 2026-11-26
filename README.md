# KisanSetu — Farmer-to-Consumer Marketplace (SIH26033)

> **Smart India Hackathon Problem Statement SIH26033:**  
> *"Multiple intermediaries reduce farmers' earnings and increase consumer prices."*

KisanSetu is a full-stack web application that eliminates predatory intermediaries and commission agents from the agricultural supply chain by enabling Indian farmers to list produce directly for sale, with transparent location-aware pricing, automated distress-sale anomaly detection, verified farmer KYC accreditation, and real-time order tracking.

---

## 🌾 Key Highlights & Innovations

1. **Direct Farm-to-Consumer Trade**:
   - Farmers list produce directly with custom pricing, photo uploads, stock quantities, and harvest freshness dates.
   - Consumers, retailers, and FPOs purchase directly, saving 20–25% while farmers earn 30–40% more.

2. **Geospatial Proximity Search (`$geoNear` / 2dsphere)**:
   - Location-aware search allows buyers to find fresh produce within 10km, 25km, 50km, or 100km radius.
   - Interactive Leaflet map visualization with live radius circles and farmer pinpoint markers.

3. **Smart Fair-Price & Distress-Sale Anomaly Protection**:
   - Benchmarks every produce listing against historical 180-day APMC district mandi prices.
   - Automatically flags listings priced >30% below the district moving average as potential distress sales, surfacing alerts on the Admin Command Center to protect farmers from exploitation.

4. **Transparent Historical Price Trends (Recharts)**:
   - Interactive 6-month historical time-series charts on produce detail pages showing district averages and fair-price floors.

5. **KYC Verification & Trust Badges**:
   - Administrative review of land registry notes and FPO credentials with one-click verification that attaches the "Verified Farmer" badge across marketplace listings.

6. **Real-time Order Lifecycle Stepper**:
   - Visual 4-stage tracking timeline (`Order Placed` → `Confirmed` → `In Transit` → `Delivered`) with direct logistics timestamps and notes.

7. **1-Click Demo Accounts**:
   - Instant 1-click demo switcher in the navigation bar for effortless hackathon evaluation across Farmer, Buyer, and Admin roles.

---

## 🏗️ System Architecture

```
                                +-----------------------------------+
                                |     KisanSetu React Client        |
                                | (Vite, Tailwind, Recharts, Maps)  |
                                +-----------------+-----------------+
                                                  |  (REST API / JWT)
                                                  v
                                +-----------------+-----------------+
                                |      Express.js Backend API       |
                                |  (Auth, Upload, Zod, Rate Limit)  |
                                +--------+--------+--------+--------+
                                         |        |        |
                   +---------------------+        |        +---------------------+
                   v                              v                              v
        +--------------------+          +--------------------+          +--------------------+
        |  Fair-Price Engine |          |   Multer Storage   |          |  MongoDB Database  |
        |  (Distress Alerts) |          | (/uploads folder)  |          | (2dsphere GeoNear) |
        +--------------------+          +--------------------+          +--------------------+
```

---

## 🛠️ Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Frontend** | React 18, Vite | High performance single-page application |
| **Styling** | Tailwind CSS, Lucide Icons | Responsive modern dark/light AgriTech UI |
| **Visuals & Charts** | Recharts | Mandi historical price trend area charts |
| **Geospatial Maps** | Leaflet, React-Leaflet | Visual radius filter & farmer map markers |
| **Backend** | Node.js, Express.js | Scalable RESTful API service |
| **Database** | MongoDB, Mongoose | Geospatial `2dsphere` indexed document store |
| **Validation** | Zod | Request body, query, and param validation |
| **File Storage** | Multer | Produce photo upload with 5MB cap & MIME filter |
| **Security** | JWT, Bcryptjs, Rate Limit | RBAC auth, hashed passwords, brute-force limits |

---

## ⚡ Quick Start & Setup

### Prerequisites
- Node.js (v18+)
- MongoDB running locally on port 27017 or a MongoDB Atlas URI

### 1. Installation
Install all dependencies for root, server, and client with one command:
```bash
npm run install:all
```
*(Or run `npm install` in root, `/server`, and `/client` respectively)*

### 2. Seed Database with Realistic Indian Agricultural Dataset
Populates 11 demo users across Indian agricultural hubs (Pune, Nashik, Karnal, Varanasi, Shimla, Wayanad), 425 historical price points, produce listings, and sample orders:
```bash
npm run seed
```

### 3. Start Full-Stack Application
Start both backend API (port 5001) and frontend client (port 5173) concurrently:
```bash
npm run dev
```

Visit **http://localhost:5173** in your browser.

---

## 🔑 Demo Credentials (1-Click Switcher Available in UI)

| Role | Name | Phone Number | Password | Region & Focus |
|---|---|---|---|---|
| **Farmer** | Ramesh Patel | `9876543210` | `password123` | Pune, MH (8.5 Acres, Organic Wheat & Tomatoes) |
| **Farmer** | Sunita Deshmukh | `9876543211` | `password123` | Nashik, MH (12 Acres, Onions & Grapes) |
| **Buyer** | Priya Sharma | `9123456780` | `password123` | Pune, MH (Direct Household Consumer) |
| **Buyer (FPO)** | Amit Verma | `9123456781` | `password123` | Mumbai, MH (APMC Wholesale Retailer) |
| **Admin** | KisanSetu Officer | `9999999999` | `admin123` | National Agri Directorate (KYC & ML) |

---

## 📡 API Endpoint Reference

### Authentication (`/api/auth`)
- `POST /api/auth/register` — Register new Farmer or Buyer with location & geo coordinates.
- `POST /api/auth/login` — Phone & password authentication (rate-limited, returns JWT).
- `GET  /api/auth/me` — Retrieve active session user profile.
- `PUT  /api/auth/profile` — Update location, phone, or farmer bio details.

### Produce Listings (`/api/listings`)
- `GET    /api/listings` — Search listings with pagination (`page`, `limit`), filters (`crop`, `district`, `farmingType`, `onlyVerified`), and geospatial proximity (`near=lng,lat`, `maxDistanceKm`).
- `GET    /api/listings/:id` — Get produce details + district historical benchmark.
- `GET    /api/listings/farmer/mine` — Farmer-specific produce list with order count stats.
- `POST   /api/listings` — Farmer creates listing with Multer image upload + automated fair-price evaluation.
- `PUT    /api/listings/:id` — Update listing price, quantity, or status.
- `DELETE /api/listings/:id` — Delete listing.

### Orders Lifecycle (`/api/orders`)
- `POST  /api/orders` — Buyer places order with quantity check and auto inventory decrement.
- `GET   /api/orders/mine` — Role-aware order list (Farmer views sales, Buyer views purchases).
- `GET   /api/orders/:id` — Detailed order view with status timeline.
- `PATCH /api/orders/:id/status` — Farmer/Admin updates status (`pending` → `confirmed` → `in_transit` → `delivered` → `cancelled`).
- `GET   /api/orders/farmer/earnings` — Farmer GMV, completed orders, and crop revenue chart breakdown.

### Price Trends & Anomaly Intelligence (`/api/price-trends`)
- `GET /api/price-trends?crop=&district=` — 6-month historical time series, district benchmark price, and fair-price floor.
- `GET /api/crops-districts/meta` — Dropdown filters for crops and agricultural districts.

### Admin Command (`/api/admin`)
- `GET   /api/admin/farmers/pending` — List pending farmer KYC applications.
- `PATCH /api/admin/farmers/:id/verify` — Approve / verify farmer account.
- `GET   /api/admin/flagged-listings` — List statistical price distress outliers.
- `PATCH /api/admin/listings/:id/unflag` — Dismiss price anomaly flag.
- `GET   /api/admin/stats` — Platform GMV, total volume, verified farmer ratio, top crops.

---

## 🧪 Running Automated Tests

Run backend automated integration test suite:
```bash
npm test
```
All 8 integration tests verify authentication, geospatial radius queries, pagination, order transitions, KYC approval, and price trends.

---

## 📜 License
MIT License. Built with passion for Smart India Hackathon (SIH26033).
