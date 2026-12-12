# B-Power Quick-Commerce Intelligence & Multi-Vendor Platform

Full-stack Quick-Commerce Price Comparison Engine and Multi-Vendor E-Commerce Marketplace built with **Next.js 16**, **Python FastAPI**, **Playwright + BeautifulSoup + RapidFuzz**, and **Supabase (PostgreSQL)**.

---

## Key Features Implemented

### 1. Quick-Commerce Price Comparison Engine (Task 1)
- **Multi-Platform Comparison:** Real-time SKU comparison across **Blinkit**, **Zepto**, and **Instamart** with delivery ETAs, discount badges, stock status, and last-updated timestamps.
- **Lowest-Price & Savings Detection:** Automatically highlights the cheapest in-stock platform per SKU and calculates instant savings (`max_price - min_price`).
- **Search, Filter & Sort:** Instant SKU search, `In Stock Only` filter, and ascending/descending price sorting.
- **Resilient Scraping Pipeline (`backend/scraper.py`):**
  - Uses **Playwright** headless Chromium with stealth headers and randomized human-like delays to handle dynamic JavaScript rendering and rate limits.
  - Parses product cards with **BeautifulSoup** / JSON interceptors and normalizes cross-platform SKUs using **RapidFuzz** token-sort fuzzy matching (`threshold >= 85%`).
  - Supports scheduled background refreshes (cron/APScheduler) with graceful fallback caching.

### 2. Multi-Vendor Marketplace & Order Splitting (Task 2)
- **Customer Portal:** Browse catalog, category & keyword filters, product quick-view modal, multi-vendor cart with quantity controls, automated checkout, and order history.
- **Vendor Portal:** Self-service vendor store registration, add/edit/delete products (price & inventory), and order fulfillment status updates (`confirmed` → `packed` → `shipped` → `delivered`).
- **Admin & Financial Ledger:** Approve/reject vendor registrations and inspect automated vendor-wise order splits with a **10% platform commission fee** and net vendor payout calculation.

### 3. Relational Database & RBAC Backend (Task 3)
- **11-Table PostgreSQL Schema (Supabase):** `users`, `vendors`, `products`, `categories`, `inventory`, `orders`, `order_items`, `payments`, `commissions`, `product_prices`, `platforms`.
- **Role-Based Access Control (RBAC):** Enforced via `X-User-Role` header (`customer`, `vendor`, `admin`) with HTTP `403 Forbidden` protection on privileged endpoints.

---

## Local Setup & Run Instructions

### 1. Backend (`D:\bpower-app\backend`)
```bash
pip install fastapi uvicorn supabase python-dotenv pydantic playwright beautifulsoup4 rapidfuzz
uvicorn main:app --reload --port 8000