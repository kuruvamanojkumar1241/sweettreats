# SweetTreats — Full-Stack Online Bakery

SweetTreats is a decoupled full-stack e-commerce application built with **Django REST Framework** (backend, port 8000) and **React + Vite** (frontend, port 3000), backed by SQLite 3 and JWT authentication.

## Key Features

- **Role-Based Access Control (Visitor, Customer, Seller)**:
  - **Visitors** can browse 48 public treats across categories, filter by brand and minimum rating, sort by price, and search by title/brand.
  - **Members (Customers)** unlock 6 exclusive small-batch **Premium Cakes**, a persistent server-backed shopping cart, occasion-based checkout (`NONE`, `BIRTHDAY`, `ANNIVERSARY`), order history, and order cancellation before shipping.
  - **Sellers** manage their own product catalog (create, edit, delete), fulfill customer order line items (`placed` → `shipped` → `delivered`), and track 7-day sales revenue on a dedicated Seller Dashboard.
- **21 REST API Endpoints** organized across 5 modular Django apps: `users`, `products`, `cart`, `orders`, and `seller`.
- **JWT Authentication & Token Blacklisting** using `djangorestframework-simplejwt` with cookie persistence (`js-cookie`) and centralized request handling in [src/api.js](frontend/src/api.js).
- **Order Snapshot Integrity**: Order items copy product title, brand, weight, image URL, and price at checkout so future price edits or product deletions never corrupt historical invoices.
- **Slowest-Item Order Progression**: Orders containing items advance from `placed` → `shipped` → `delivered` based on item states, automatically marking `COD` orders as `is_paid` once all active items are delivered.

## Running Locally

### Terminal 1 — Backend (Django)

```bash
cd backend
python -m venv env
env\Scripts\activate
pip install -r requirements.txt
python manage.py migrate
python manage.py seed_products --with-orders
python manage.py runserver 8000
```

### Terminal 2 — Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

Ensure `frontend/.env` sets `VITE_API_BASE_URL` to your backend origin.

## Demo Accounts

- **Seller**: `Priya` / `secret123` (owns all 54 seeded bakery items)
- **Customer**: `Arjun` / `secret123` (buyer account with 6 seeded orders across the last 7 days)

## Running Tests

```bash
cd backend
env\Scripts\python.exe manage.py test
```
