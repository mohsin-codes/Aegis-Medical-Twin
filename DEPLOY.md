# Aegis Medical Digital Twin — Deployment Guide

This guide explains how to deploy the entire stack for free using cloud platforms.

---

## Architecture Overview

```
[ Host Browser (Vercel) ]
         │
         ▼ (API requests)
[ FastAPI Backend (Render) ]
         │
         ▼ (Local Fallback)
[ SQLite Database (Persistent) ]
```

- **Frontend:** React + Vite deployed to **Vercel** (Free).
- **Backend:** FastAPI deployed to **Render** or **Koyeb** (Free tier Web Service).
- **Database:** Uses the automatic SQLite database fallback inside the backend service (no separate PostgreSQL required for the demo deployment).

---

## STEP 1: Push Project to GitHub

1. Create a new empty repository at **[github.com/new](https://github.com/new)**. Do not check any initialization options.
2. Copy the Git URL (e.g., `https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git`).
3. Run the following commands in your terminal to push the committed code:
   ```bash
   git remote add origin <YOUR_GITHUB_REPO_URL>
   git branch -M main
   git push -u origin main
   ```

---

## STEP 2: Deploy the Backend (Render.com)

**Render** offers a free tier for web services running Docker containers.

1. Sign up for a free account at **[Render.com](https://render.com/)** and connect your GitHub account.
2. Click **New** → **Web Service**.
3. Select your repository from the list.
4. Configure the service settings:
   - **Name:** `aegis-medical-twin-backend`
   - **Language:** `Docker` (Render will automatically detect the Dockerfile)
   - **Branch:** `main`
   - **Root Directory:** `backend` (Important: must point to the backend folder)
   - **Instance Type:** `Free`
5. Click **Advanced** and add these Environment Variables:
   - `DATABASE_URL` = `sqlite:///medical_digital_twin.db`
   - `JWT_SECRET` = `choose-any-random-long-string`
   - `CACHE_TTL_SECONDS` = `300`
   - `RECENT_EVENTS_LIMIT` = `10`
6. Click **Deploy Web Service**.
7. Once deployed, copy the **Render URL** (e.g., `https://aegis-medical-twin-backend.onrender.com`).

---

## STEP 3: Deploy the Frontend (Vercel)

**Vercel** is the easiest way to deploy React apps directly from GitHub.

1. Sign up for a free account at **[Vercel.com](https://vercel.com/)** and connect your GitHub account.
2. Click **Add New** → **Project**.
3. Click **Import** next to your repository.
4. Configure the project settings:
   - **Framework Preset:** `Vite` (automatically detected)
   - **Root Directory:** `frontend` (Important: click Edit and select the `frontend` folder)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
5. Under **Environment Variables**, add:
   - Key: `VITE_API_BASE_URL`
   - Value: `<YOUR_RENDER_BACKEND_URL>` (paste the URL you copied from Step 2)
6. Click **Deploy**.
7. Once built, Vercel will give you a live production URL!

---

## Verification

1. Open your Vercel frontend URL in the browser.
2. The UI should show "Backend Status: Online".
3. Use the one-click **Demo Login** buttons to sign in, insert a physiological event, and verify the multi-agent system runs correctly in production.
