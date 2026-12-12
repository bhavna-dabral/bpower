# B-Power Commerce — Quick-Commerce Price Intelligence & Multi-Vendor Marketplace

Full-stack Quick-Commerce Price Comparison Engine and Multi-Vendor Marketplace featuring real-time SKU price tracking, automated multi-vendor order splitting with a 10% platform commission ledger, and Role-Based Access Control (RBAC).

## Live Deployment
- **Frontend (Render Static Site):** https://bpower-frontend.onrender.com/
- **Backend API (Render Web Service):** https://bpower.onrender.com
- **Interactive API Docs (Swagger):** https://bpower.onrender.com/docs

- ScreenShots
  
- <img width="1920" height="927" alt="Screenshot (1183)" src="https://github.com/user-attachments/assets/abc538c4-be09-4a63-8f17-879420f77a90" />

- <img width="1887" height="926" alt="Screenshot (1187)" src="https://github.com/user-attachments/assets/118b7095-57da-46ba-b5dd-4513ab97abae" />

- <img width="1892" height="941" alt="Screenshot (1185)" src="https://github.com/user-attachments/assets/5da9e7fc-0794-4697-bf61-0096c369d292" />

- <img width="1851" height="935" alt="Screenshot (1186)" src="https://github.com/user-attachments/assets/d8e85dac-f7ba-4820-8770-f5a0a60ab080" />





> **Cold-Start Note:** The FastAPI backend runs on Render's free tier and spins down after 15 minutes of inactivity. Please allow ~45 seconds on the first request for the backend container to wake up.

## Tech Stack
- **Frontend:** Next.js 16 (Static Export), React, Tailwind CSS v4, Lucide Icons
- **Backend:** Python FastAPI, Pydantic, Uvicorn
- **Database:** Supabase (PostgreSQL)

## Core Features
1. **Quick-Commerce Price Comparison Engine:** Compares live SKU pricing, delivery ETAs, stock availability, and maximum savings across Blinkit, Zepto, Instamart, and BigBasket with instant search, in-stock filtering, and price sorting.
2. **Multi-Vendor Marketplace:** Supports category filtering, live SKU search, product quick-view modals, a persistent multi-vendor shopping cart, and customer order history.
3. **Automated Order Splitting & Commission Ledger:** Automatically splits multi-vendor checkouts into per-vendor sub-orders and computes a 10% platform fee and 90% net vendor payout.
4. **Role-Based Access Control (RBAC):** Instant role switcher (`Customer`, `Vendor`, `Admin`) enforced both on the frontend UI and on FastAPI endpoints via the `X-User-Role` header.

## Project Structure
```text
bpower-app/
├── backend/
│   ├── main.py              # FastAPI endpoints, CORS, RBAC, and commission split logic
│   └── requirements.txt     # Python dependencies for Render deployment
├── frontend/
│   ├── app/
│   │   ├── globals.css      # Tailwind CSS v4 theme and global styles
│   │   ├── layout.tsx       # Root metadata and layout
│   │   └── page.tsx         # Price Compare, Marketplace, Vendor Portal & Admin Split UI
│   ├── public/images/       # Static product and brand assets
│   ├── next.config.ts       # Static export configuration (output: "export")
│   └── postcss.config.mjs   # @tailwindcss/postcss configuration
└── README.md
