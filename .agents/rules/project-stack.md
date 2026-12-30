---
description: Ezhumin Technologies Web architecture (Node.js + Express + MongoDB) and security rules.
---

# Ezhumin Technologies Web — Stack & Security Guidelines

- **Backend & Database:** This project uses **Node.js + Express + MongoDB** (`mongodb://localhost:27017/ezhumin_tech_db`) served from `server/index.js` on port `5000` (API under `/api/*`, static files from repo root, uploaded media under `/uploads/*`).
- **No Firebase:** Do **not** re-introduce Firebase SDKs, Firestore, Firebase Storage, or Firebase Hosting configs.
- **Admin Authentication:** Super Admin (`admin.html`, accessed directly by URL — no public navbar link) uses JWT + `bcryptjs` backed by MongoDB `User` collection, seeded from `.env` (`ADMIN_EMAIL`, `ADMIN_PASSWORD`).
- **Secrets & Privacy:**
  - Never hardcode admin passwords or `JWT_SECRET` in frontend JS or commit `.env`.
  - Keep `career_applications` private: public `POST` allowed with validation, while `GET`/`PATCH`/`DELETE` require admin JWT auth.
  - Keep `uploads/*` (except `.gitkeep`) gitignored.
