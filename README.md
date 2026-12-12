# LittleForever

Create an animated digital gift (birthday, anniversary, milestone) in six steps, then share a private link that unlocks with a PIN.

- **Frontend:** React 19 + Vite + Tailwind CSS + Framer Motion (`frontend/`)
- **Backend:** Node.js + Express 5 + MongoDB (Mongoose) (`backend/`)

## Project structure

```
.
├── frontend/            React app (Vite)
│   ├── src/
│   ├── public/
│   ├── vercel.json      SPA rewrite for Vercel
│   └── .env.example
├── backend/             Express API
│   ├── server.js
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   └── .env.example
├── render.yaml          Render blueprint for the API
└── package.json         Convenience scripts for both apps
```

## Local development

Prerequisites: Node.js 20+ and a MongoDB connection string (Atlas or local).

```bash
# 1. Install dependencies for both apps
npm run install:all

# 2. Configure the backend
cp backend/.env.example backend/.env   # then set MONGO_URL

# 3. Start the API (http://localhost:2000)
npm run dev:backend

# 4. In another terminal, start the frontend (http://localhost:5173)
npm run dev:frontend
```

The frontend uses `VITE_API_URL` (default `http://localhost:2000`). Copy
`frontend/.env.example` to `frontend/.env` if you need to point it elsewhere.

Useful commands:

| Command | Description |
| --- | --- |
| `npm run install:all` | Install frontend + backend dependencies |
| `npm run dev:frontend` | Vite dev server |
| `npm run dev:backend` | API with nodemon |
| `npm run build` | Production build of the frontend |
| `npm run lint` | Lint the frontend |
| `npm start` | Start the API in production mode |

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
| --- | --- | --- |
| `MONGO_URL` | yes | MongoDB connection string |
| `PORT` | no | API port (default `2000`) |
| `NODE_ENV` | no | `production` on Render |
| `CLIENT_ORIGIN` | no | Comma-separated allowed origins, e.g. `https://your-app.vercel.app`. Empty allows all (dev only). |
| `UPLOAD_DIR` | no | Where photos are stored. Defaults to `backend/uploads`. |
| `SERVE_CLIENT` | no | `true` to serve `frontend/dist` from the API (single-service deploy) |

### Frontend (`frontend/.env` / Vercel env)

| Variable | Required | Description |
| --- | --- | --- |
| `VITE_API_URL` | yes (prod) | Public URL of the backend, no trailing slash |

## Deployment — Option A (recommended): Render API + Vercel frontend

### 1. Deploy the API to Render

- Create a **Web Service** from this repo.
- **Root Directory:** `backend`
- **Build Command:** `npm ci`
- **Start Command:** `npm start`
- **Health Check Path:** `/api/health`
- Add environment variables:
  - `MONGO_URL` = your MongoDB URL
  - `NODE_ENV` = `production`
  - `CLIENT_ORIGIN` = `https://<your-vercel-app>.vercel.app` (add preview URLs if needed, comma-separated)
- Or use the included blueprint: Render Dashboard → **New** → **Blueprint** → select this repo. It reads `render.yaml`, then asks for the secret values.

> **Uploads are stored on disk.** Render's filesystem is ephemeral, so uploaded photos are lost on redeploy/restart. Attach a persistent disk (Dashboard → service → Disks), mount it at e.g. `/var/data`, and set `UPLOAD_DIR=/var/data/uploads`. For a fully stateless setup, switch uploads to S3/Cloudinary.

### 2. Deploy the frontend to Vercel

- Import this repo into Vercel.
- **Root Directory:** `frontend`
- **Framework Preset:** Vite (build `npm run build`, output `dist`)
- Add environment variable:
  - `VITE_API_URL` = your Render API URL, e.g. `https://littleforever-api.onrender.com`
- Deploy. `frontend/vercel.json` already adds the SPA rewrite so deep links work.
- After the first deploy, copy the Vercel URL back into the backend's `CLIENT_ORIGIN` on Render.

## Deployment — Option B: single Render service

Serve the built frontend from the API (no separate Vercel project):

- **Root Directory:** repo root (or keep `backend` and adjust paths below)
- **Build Command:** `npm --prefix frontend ci && npm --prefix frontend run build && npm --prefix backend ci`
- **Start Command:** `npm --prefix backend start`
- **Environment variables:**
  - `MONGO_URL`
  - `NODE_ENV=production`
  - `SERVE_CLIENT=true`
- The API serves `frontend/dist` and falls back to `index.html` for client routes.

## API overview

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check |
| `GET` | `/api/birthday` | List gifts |
| `POST` | `/api/birthday` | Create a gift |
| `POST` | `/api/birthday/upload` | Upload photos (multipart, max 5 × 5 MB) |
| `GET` | `/api/birthday/slug/:slug` | Public gift metadata |
| `POST` | `/api/birthday/slug/:slug/unlock` | Unlock with PIN (rate limited) |
| `GET/PATCH/DELETE` | `/api/birthday/:id` | Manage a gift |

## Notes

- PINs are hashed with `scrypt` and never returned by the API.
- Unlock attempts are rate limited **in memory** (10 per 10 minutes per IP/slug). With multiple API instances this limit is per instance.
- Never commit `backend/.env`. If a database credential has been shared, rotate it.
- `backend/uploads/` is git-ignored.
