# B-Power Quick-Commerce Intelligence & Multi-Vendor Platform

Full-stack AI-assisted Quick-Commerce price comparison engine and Multi-Vendor Marketplace with automated order splitting and RBAC.

## Tech Stack
- **Frontend:** Next.js 16 (App Router, TypeScript, Tailwind CSS)
- **Backend:** Python FastAPI, Playwright + BeautifulSoup + RapidFuzz SKU matcher
- **Database:** Supabase (PostgreSQL relational schema with RBAC & commission ledger)

## Local Setup
1. **Backend (`D:\bpower-app\backend`):**
   ```bash
   uvicorn main:app --reload --port 8000