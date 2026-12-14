# SweetTreats — Full-Stack Online Bakery

SweetTreats is a decoupled full-stack e-commerce application built with **Django REST Framework** (backend, port `8000`) and **React + Vite** (frontend, port `3000`), backed by SQLite 3 and JWT authentication.

---

## 📦 Repository & Project Archive

- **GitHub Repository**: [https://github.com/kuruvamanojkumar1241/sweettreats](https://github.com/kuruvamanojkumar1241/sweettreats)
- **Project Archive**: [`sweettreats.zip`](https://github.com/kuruvamanojkumar1241/sweettreats/blob/main/sweettreats.zip) (located in the repository root — clean archive containing `backend/`, `frontend/`, `README.md`, and `.gitignore` without `node_modules`, virtual environments, or build artifacts)

---

## ✨ Key Features

- **Role-Based Access Control (Visitor, Customer, Seller)**:
  - **Visitors** can browse 48 public treats across categories, filter by brand and minimum rating, sort by price, and search by title/brand.
  - **Members (Customers)** unlock 6 exclusive small-batch **Premium Cakes**, a persistent server-backed shopping cart, occasion-based checkout (`NONE`, `BIRTHDAY`, `ANNIVERSARY`), order history, and order cancellation before shipping.
  - **Sellers** manage their own product catalog (create, edit, delete), fulfill customer order line items (`placed` → `shipped` → `delivered`), and track 7-day sales revenue on a dedicated Seller Dashboard.
- **Modular Django REST API** organized across 5 Django apps: `users`, `products`, `cart`, `orders`, and `seller`.
- **JWT Authentication & Token Blacklisting** using `djangorestframework-simplejwt` with cookie persistence (`js-cookie`) and centralized request handling in `frontend/src/api.js`.
- **Order Snapshot Integrity**: Order items copy product title, brand, weight, image URL, and price at checkout so future price edits or product deletions never corrupt historical invoices.
- **Slowest-Item Order Progression**: Orders advance from `placed` → `shipped` → `delivered` based on item states, automatically marking `COD` orders as `is_paid` once all active items are delivered.

---

## 🛠 Tech Stack

- **Backend**: Python, Django (`>=5.1,<6.1`), Django REST Framework (`>=3.15`), `django-filter`, `djangorestframework-simplejwt`, `django-cors-headers`, SQLite 3
- **Frontend**: React 19, Vite 6, React Router 7, `js-cookie`, `react-icons`, `react-spinners`

---

## 📁 Project Structure

Inside [`sweettreats.zip`](https://github.com/kuruvamanojkumar1241/sweettreats/blob/main/sweettreats.zip) (and in this repository under `OneDrive/Attachments/Desktop/sweettreats/`):

```text
sweettreats/
├── .gitignore
├── README.md
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── sweettreats/          # Django settings, root URLs, ASGI/WSGI
│   ├── users/                # Registration, JWT login/logout, profile
│   ├── products/             # Catalog, filters, pagination, seed_products, tests
│   ├── cart/                 # Persistent shopping cart & items
│   ├── orders/               # Checkout, order history, cancellation
│   └── seller/               # Seller catalog, order fulfillment, dashboard
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js
    ├── public/images/        # Product & hero images
    └── src/                  # React pages, components, API helper
```

---

## 🔌 API Endpoints

| App | Base Path | Endpoints |
|---|---|---|
| **Users** | `/api/users/` | `register/`, `login/`, `logout/`, `me/` |
| **Products** | `/api/products/` | `` (list/create), `<id>/` (detail) |
| **Cart** | `/api/cart/` | `` (cart detail), `add/`, `items/<id>/` |
| **Orders** | `/api/orders/` | `` (list), `checkout/`, `<id>/`, `<id>/cancel/` |
| **Seller** | `/api/seller/` | `products/`, `orders/`, `orders/<id>/`, `dashboard/` |

---

## 🚀 Running Locally

> **Note:** If you downloaded [`sweettreats.zip`](https://github.com/kuruvamanojkumar1241/sweettreats/blob/main/sweettreats.zip), extract it and run the commands below inside the extracted folder. If you cloned the repository directly, first navigate to `OneDrive/Attachments/Desktop/sweettreats/`.

### Prerequisites
- **Python** 3.11+
- **Node.js** 18+ & npm

### Terminal 1 — Backend (Django)

```bash
cd backend
python -m venv env

# Windows:
env\Scripts\activate
# macOS / Linux:
# source env/bin/activate

pip install -r requirements.txt
python manage.py migrate
python manage.py seed_products --with-orders
python manage.py runserver 8000
```

### Terminal 2 — Frontend (React + Vite)

```bash
cd frontend
npm install
```

Create a `frontend/.env` file setting `VITE_API_BASE_URL` to your backend origin:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start the frontend dev server:

```bash
npm run dev
```

Open your browser at: **`http://localhost:3000`**

---

## 👤 Demo Accounts

- **Seller**: `Priya` / `secret123` (owns all 54 seeded bakery items)
- **Customer**: `Arjun` / `secret123` (buyer account with 6 seeded orders across the last 7 days)

---

## 🧪 Running Tests

```bash
cd backend
python manage.py test
```

---

## 🌐 Deploying (Render + Vercel / Netlify)

### Backend on Render (Web Service)
- **Root Directory**: `OneDrive/Attachments/Desktop/sweettreats/backend` (or `backend` if deploying from the extracted `sweettreats.zip`)
- **Build Command**:
  ```bash
  pip install -r requirements.txt && python manage.py migrate && python manage.py seed_products --with-orders
  ```
- **Start Command**:
  ```bash
  python manage.py migrate && python manage.py seed_products --with-orders && gunicorn sweettreats.wsgi:application
  ```
- **Environment Variables** (optional — `.onrender.com`, `*.vercel.app`, and `*.netlify.app` are allowed by default):
  - `SECRET_KEY`: a strong random secret string
  - `DEBUG`: `False`
  - `ALLOWED_HOSTS`: comma-separated custom domains (if using a custom domain)
  - `CORS_ALLOWED_ORIGINS`: comma-separated custom frontend URLs (if using a custom domain, e.g. `https://sweettreats.example.com`)

### Frontend on Vercel / Netlify
- **Root Directory**: `OneDrive/Attachments/Desktop/sweettreats/frontend` (or `frontend` if deploying from the extracted `sweettreats.zip`)
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**:
  - `VITE_API_BASE_URL`: your Render backend URL without a trailing slash (e.g. `https://sweettreats-api.onrender.com`) — redeploy after setting or changing this variable so Vite bakes it into the build.
