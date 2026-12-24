# FreelanceHub

FreelanceHub is a React, Express, and MongoDB marketplace for clients and independent freelancers.

## Local development

Requirements: Node.js 22 or newer and a reachable MongoDB instance.

1. Configure the API:

   ```powershell
   cd server
   Copy-Item .env.example .env
   npm install
   ```

   Set `MONGO_URI`, a random `JWT_SECRET` of at least 32 characters, and unique seed passwords in `server/.env`.
2. Start the API in that terminal:

   ```powershell
   npm run dev
   ```

3. In a second terminal, start the frontend:

   ```powershell
   cd client
   npm install
   npm run dev
   ```

The Vite development server proxies `/api` to `http://localhost:5000`. The app uses database-backed accounts; demo credentials and browser-only authentication are intentionally not provided.

## Seed data

Seeding deletes existing users, projects, proposals, and reviews. Only use it with a development database:

```powershell
$env:ALLOW_DESTRUCTIVE_SEED = "true"
npm run seed
```

Set `SEED_ADMIN_PASSWORD` and `SEED_DEMO_PASSWORD` in `server/.env` before running it. Never set `ALLOW_DESTRUCTIVE_SEED` in production.

## Deployment

- Deploy the API from `server/` and set `MONGO_URI`, `JWT_SECRET`, and `CLIENT_ORIGIN` in the hosting dashboard.
- Deploy the client to Vercel. Its API rewrite currently targets `freelence-2.onrender.com`; update `vercel.json` if the deployed API hostname differs.
- Use HTTPS for both services and ensure `CLIENT_ORIGIN` exactly matches the deployed frontend origin.

See [SECURITY.md](../SECURITY.md) for security controls, deployment configuration, and integrations that still need provider setup.

## Production validation

From the repository root:

```powershell
npm run validate
```

This runs the client lint, client production build and backend test suite.

Provider credentials must be configured in `server/.env` or the hosting dashboard; never place secrets in `client/.env`, source files or Vercel rewrites.

## Database backup

Install MongoDB Database Tools, configure `MONGO_URI` in `server/.env`, and run:

```powershell
npm run backup
```

Backups are written to `backups/<timestamp>/`. Production deployments should also use the managed database provider's point-in-time recovery and cross-region snapshot settings.
