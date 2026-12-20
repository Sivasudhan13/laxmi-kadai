# LAXMI Silks & Readymades — Production Deployment Guide

## Architecture
- `backend/` — Node.js + Express + MongoDB Atlas + Razorpay + S3/Cloudinary + WhatsApp
- `frontend/` — Customer Storefront (React + Vite + Tailwind + Framer Motion + GSAP)
- `admin/` — Store Admin Dashboard (React + Vite + Tailwind)

---

## 1. Backend Deployment (`backend/`)
Deploy to Render, Railway, Fly.io, or any Node.js 22+ host.

- **Build command:** `pnpm install` (or `npm install`)
- **Start command:** `npm start`
- **Required Environment Variables:**
  - `NODE_ENV=production`
  - `PORT=5000`
  - `MONGO_URI` — Your MongoDB Atlas connection string
  - `JWT_SECRET` — Strong random secret (32+ chars)
  - `FRONTEND_URL` — Deployed customer website URL (e.g. `https://laxmisilks.com`)
  - `ADMIN_URL` — Deployed admin dashboard URL (e.g. `https://admin.laxmisilks.com`)
  - `RAZORPAY_KEY_ID` & `RAZORPAY_KEY_SECRET` — Live Razorpay keys
  - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_S3_BUCKET` (or `CLOUDINARY_*`)
  - `WHATSAPP_CLOUD_TOKEN` & `WHATSAPP_PHONE_NUMBER_ID` *(optional — for automatic server-side WhatsApp Cloud API messages; `wa.me` links work without these)*
  - `AUTO_SEED=false` *(after initial seeding)*

---

## 2. Customer Frontend Deployment (`frontend/`)
Deploy to Vercel, Netlify, or Cloudflare Pages.

- **Root directory:** `frontend`
- **Build command:** `pnpm run build`
- **Output directory:** `dist`
- **Environment Variable:**
  - `VITE_API_URL=https://your-backend-domain.com`
- `frontend/vercel.json` is included for SPA route rewrites.

---

## 3. Admin Dashboard Deployment (`admin/`)
Deploy as a separate static site on Vercel, Netlify, or Cloudflare Pages.

- **Root directory:** `admin`
- **Build command:** `pnpm run build`
- **Output directory:** `dist`
- **Environment Variable:**
  - `VITE_API_URL=https://your-backend-domain.com`
- `admin/vercel.json` is included for SPA route rewrites.

---

## 4. Post-Deploy Security Checklist
1. Sign in to the Admin Dashboard and update `StoreSettings` (WhatsApp number, store address, COD toggle, shipping rates).
2. Rotate the seeded admin password and JWT secret before public launch.
3. Ensure `atlas-credentials*.env` and `.env` files are never committed (`.gitignore` excludes them).
