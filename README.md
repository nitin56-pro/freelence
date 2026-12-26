# FreelanceHub

**A security-hardened full-stack MERN marketplace connecting clients and freelancers.**

Live Demo: [freelence-ivory.vercel.app](https://freelence-ivory.vercel.app) · Security Notes: [SECURITY.md](./SECURITY.md)

---

## Features

- **Marketplace workflows:** Post jobs, browse and publish services, submit proposals, manage contracts, leave reviews, and browse freelancer profiles
- **Real-time collaboration:** Authenticated Socket.IO messaging with room-membership enforcement and live notifications
- **Payments & media:** Razorpay checkout, order/signature and webhook verification, and Cloudinary signed uploads with MIME/size controls
- **Account security:** TOTP-based MFA (`otplib`) with encrypted secret storage, revocable database-backed sessions, HTTP-only cookies, CSRF protection, account lockout, email verification, and password reset flows
- **Trust & safety:** Role-based admin panel, dispute/report moderation workflows, and audit logging for sensitive actions

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, Tailwind CSS v4, React Router 7, Axios, Socket.IO Client, `react-hot-toast`, `oxlint` |
| **Backend** | Node.js (>= 22), Express 4, MongoDB / Mongoose 9, Socket.IO, Zod |
| **Security** | Helmet, CSP & HSTS headers, `express-rate-limit`, `express-mongo-sanitize`, bcryptjs, JWT, HTTP-only cookies, `otplib` (TOTP MFA) |
| **Integrations** | Razorpay, Cloudinary, Nodemailer (SMTP) |
| **Deployment** | Vercel (frontend) · Render (API via `render.yaml`) |

## Project Structure

```text
freelence/
├── client/          # React + Vite frontend
├── server/          # Express + MongoDB + Socket.IO API
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/      # User, AuthSession, Job, Service, Proposal, Contract, Payment, Message, AuditLog, Dispute, etc.
│   ├── routes/      # auth, mfa, users, jobs, services, proposals, contracts, payments, messages, uploads, moderation, admin
│   ├── validation/
│   └── test/
├── scripts/         # Utility scripts (e.g., MongoDB backup helper)
├── render.yaml      # Render backend deployment config
├── vercel.json      # Vercel frontend build, API proxy & security headers
└── SECURITY.md      # Security safeguards & deployment checklist
```

## Local Setup

### Prerequisites
- Node.js `>= 22.0.0`
- MongoDB Atlas or local MongoDB instance

### 1. Clone and install dependencies

```bash
git clone https://github.com/nitin56-pro/freelence.git
cd freelence

npm --prefix server install
npm --prefix client install
```

### 2. Configure environment variables

Copy the example files and fill in your own local values (never commit `.env`):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Core required variables in `server/.env`:
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — random secret (`>= 32` characters)
- `CLIENT_ORIGIN` — frontend origin (e.g. `http://localhost:5173`)
- Optional integrations: `RAZORPAY_*`, `SMTP_*` / `EMAIL_FROM`, `CLOUDINARY_*`, `MFA_ENCRYPTION_KEY`, `MALWARE_SCAN_URL`

See [SECURITY.md](./SECURITY.md) for the full deployment checklist and integration notes.

### 3. Run the app

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — API server (http://localhost:5000)
npm run server

# Terminal 2 — Vite client (http://localhost:5173)
npm run client
```

*(On Windows, you can also use `run-project.bat`.)*

### 4. Seed sample data (optional, local only)

```bash
# Requires ALLOW_DESTRUCTIVE_SEED=true in a non-production environment
# and unique SEED_ADMIN_PASSWORD / SEED_DEMO_PASSWORD values in server/.env
npm run seed
```

## Scripts

Run from the repository root:

| Command | Description |
|---|---|
| `npm run server` | Start the backend server |
| `npm run client` | Start the frontend Vite dev server |
| `npm run build` | Build the frontend for production |
| `npm run lint` | Run `oxlint` on the frontend |
| `npm test` | Run backend tests (`node --test`) |
| `npm run validate` | Run lint, build, and tests together |

## Deployment

- **Frontend (Vercel):** Configured via `vercel.json` (builds `client/dist`, proxies `/api/*` to the API host, and sets CSP/HSTS/security response headers).
- **Backend (Render):** Configured via `render.yaml`. Set all `sync: false` environment variables (including `MONGO_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN`) in the Render dashboard.

## Security Notes

Read [SECURITY.md](./SECURITY.md) for implemented safeguards, TOTP MFA details, upload/payment verification status, and required production configuration.

---

*Built by [Nitin Singh](https://github.com/nitin56-pro).*
