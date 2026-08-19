# NexaCommerce — E-Commerce Business Analytics & Sales Intelligence System

An MCA-project-ready full-stack analytics dashboard for e-commerce businesses: JWT-secured
Node/Express + MySQL backend, and a React + Vite + Tailwind (glassmorphism) frontend with
Recharts-powered dashboards.

## ⚠️ Scope note (read first)

The original brief asked for **30 modules**, **20+ chart types**, a full **Python ML suite**
(forecasting, churn, segmentation, recommendations, market basket analysis, sentiment, fraud
detection...), Cloudinary uploads, PDF/Excel report generation for ten different domains, and
complete enterprise documentation — genuinely a multi-month, multi-person build.

What's delivered here is a **real, working core system** you can run today and extend:

**Fully implemented & working:**
- JWT auth (login, register, forgot/reset password, role-based access: admin/manager/analyst)
- MySQL schema covering 20 tables across catalog, customers, orders, payments, shipping,
  returns, marketing, notifications, settings, activity logs
- Realistic seed data (products, customers, orders, payments, campaigns, reviews)
- REST API with full CRUD for customers, products, orders (transactional, stock-aware),
  suppliers, categories, brands, warehouses, coupons, campaigns, reviews, returns,
  notifications, payments, users, settings, activity logs
- Analytics dashboard with 8 live KPI cards and 7 interactive charts (revenue trend, category
  split, top products, order status, geography, customer segments) backed by real SQL
  aggregation queries
- Glassmorphism admin UI: sidebar navigation, dark/light mode, searchable & paginated data
  tables, modals with validation, toast notifications, loading states
- **Returns & Refunds, Coupons, and Notification Center pages**, fully wired to the API
  (approve/reject returns, coupon usage tracking, mark-as-read notifications, live unread badge)
- **Reports page**: one-click PDF, Excel, and CSV export for sales, customers, products,
  inventory, suppliers, and marketing — generated client-side with jsPDF and ExcelJS
- **Python ML microservice** (FastAPI) for sales forecasting (linear trend regression) and
  customer segmentation (K-Means on recency/frequency/monetary value), surfaced in a new
  "AI Insights" page with forecast and segment charts
- **Product image uploads** via Cloudinary (backend streams uploads, no temp files), wired
  into the product create/edit form with a live thumbnail preview

**Scaffolded in the schema but not yet wired to UI/API**: warehouse-level allocation views,
wishlist, cart, shipping tracking UI, activity log viewer.

**Not included** (would need a dedicated follow-up build): demand forecasting, churn
prediction, product recommendations, market basket analysis (Apriori), review sentiment
analysis, fraud detection — these are the remaining items from the original ML wishlist beyond
forecasting/segmentation; geographic map visualizations; the full written documentation set
(architecture doc, ER diagram image, test plan, deployment guide, user manual).

If you want, ask for any of the above as a follow-up — each is buildable on top of this
foundation without restructuring what's here.

## Tech stack

- **Frontend:** React 18 + Vite, Tailwind CSS, Recharts, React Router, Axios, react-hot-toast
- **Backend:** Node.js, Express.js, MySQL (mysql2), JWT, bcryptjs
- **Database:** MySQL 8 (schema + seed data included)

## Project structure

```
ecommerce-analytics/
├── database/
│   ├── schema.sql       # full table definitions, FKs, indexes
│   └── seed.sql         # sample data for realistic dashboards
├── backend/
│   ├── config/db.js, cloudinary.js
│   ├── controllers/      # auth, dashboard, customers, products, orders, ml, uploads
│   ├── middleware/       # JWT auth + role guard, error handler
│   ├── routes/           # one file per module + generic CRUD factory
│   ├── utils/            # crudFactory, admin seeder
│   └── server.js
├── ml-service/            # Python FastAPI microservice
│   ├── main.py            # forecast + segmentation endpoints
│   ├── forecasting.py      # linear-trend sales forecast
│   ├── segmentation.py     # K-Means customer segmentation
│   └── requirements.txt
└── frontend/
    └── src/
        ├── pages/         # Dashboard, Customers, Products, Orders, Returns, Coupons,
        │                  # Notifications, Reports, Insights (AI)...
        ├── components/    # DataTable, Modal, KpiCard, ProtectedRoute
        ├── layouts/        # DashboardLayout (sidebar + topbar)
        ├── context/        # AuthContext
        └── services/, utils/reportExport.js
```

## Getting started

### 1. Database

```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 2. Backend

```bash
cd backend
cp .env.example .env    # edit DB credentials + JWT secrets
npm install
npm run seed:admin      # creates admin@nexacommerce.com / Admin@123
npm run dev             # http://localhost:5000
```

Product image uploads need a free Cloudinary account (cloudinary.com) — add your
`CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` to `.env`.
Without these, everything else works fine — only image upload will show a friendly error.

### 3. Python ML service (optional, powers the "AI Insights" page)

```bash
cd ml-service
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # Mac/Linux
pip install -r requirements.txt
cp .env.example .env         # same DB credentials as backend
uvicorn main:app --reload --port 8000
```

The backend proxies `/api/ml/*` to this service, so the frontend never talks to it directly.
If it's not running, the Insights page shows a clear "service not reachable" message instead
of breaking.

### 4. Frontend

```bash
cd frontend
npm install
npm run dev              # http://localhost:5173
```

Vite is pre-configured to proxy `/api` to `http://localhost:5000`, so no extra config is
needed in development. Log in with the seeded admin credentials.

## API overview

All endpoints are prefixed with `/api` and (except `/auth/*`) require
`Authorization: Bearer <token>`.

| Module | Endpoint | Notes |
|---|---|---|
| Auth | `/auth/register`, `/auth/login`, `/auth/me`, `/auth/forgot-password`, `/auth/reset-password` | |
| Dashboard | `/dashboard/kpis`, `/dashboard/revenue-trend`, `/dashboard/sales-by-category`, `/dashboard/top-products`, `/dashboard/order-status-breakdown`, `/dashboard/sales-by-geography`, `/dashboard/payment-methods`, `/dashboard/customer-segments` | read-only aggregation |
| Customers | `GET/POST /customers`, `GET/PUT/DELETE /customers/:id` | `:id` includes order history + CLV |
| Products | `GET/POST /products`, `GET/PUT/DELETE /products/:id`, `PATCH /products/:id/stock` | filters: category_id, brand_id, status, minPrice, maxPrice, lowStock |
| Orders | `GET/POST /orders`, `GET /orders/:id`, `PATCH /orders/:id/status`, `DELETE /orders/:id` | order creation is transactional and stock-aware |
| Reference data | `/categories`, `/brands`, `/suppliers`, `/warehouses`, `/coupons`, `/campaigns`, `/reviews`, `/returns`, `/notifications`, `/payments` | standard CRUD via generic factory |
| Admin | `/users`, `/activity-logs`, `/settings` | admin role required |

Roles: `admin` (full access), `manager` (create/update most modules), `analyst` (read-only +
reviews/notifications).

## Extending this project

Good next steps, roughly in order of effort:
1. Wire up the remaining pages already backed by the schema/API (returns, payments, coupons,
   notifications center, activity log viewer).
2. Add a Python microservice (FastAPI/Flask) for sales forecasting and customer segmentation,
   called from a new `/analytics/ml/*` set of backend routes.
3. Add PDF/Excel export using `jsPDF`/`ExcelJS` on the frontend or `pdfkit`/`exceljs` on the
   backend for the reports module.
4. Add Cloudinary upload for product images (`multer` + `cloudinary` SDK on the backend).
