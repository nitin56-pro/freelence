# FreelanceHub security and deployment notes

## Current safeguards

- Passwords are hashed with bcrypt; public registration can only create client or freelancer accounts.
- Authentication uses short-lived HTTP-only cookies, CSRF token validation, account lockout, and authentication/API rate limits.
- Role checks run on the API for admin resources. Profile and project updates accept only validated fields.
- Helmet and the Vercel response headers set security policies. MongoDB query sanitization, bounded request sizes, and escaped search terms reduce injection risk.
- Public profile endpoints omit private account fields. Administrator deletion actions are written to the audit log.
- Seed data deletion is disabled unless explicitly enabled in a non-production environment.

These controls reduce risk; they do not guarantee that the application is secure.

## Required deployment configuration

1. Copy `server/.env.example` to `server/.env` for local work. Use unique random values for `JWT_SECRET`, `SEED_ADMIN_PASSWORD`, and `SEED_DEMO_PASSWORD`; never commit `.env`.
2. Set `CLIENT_ORIGIN` to the exact deployed frontend origin in the API host settings. `render.yaml` deliberately leaves this value to be configured per deployment.
3. The Vercel API rewrite currently targets `freelence-2.onrender.com`. If the API is deployed under another hostname, update that rewrite before release.
4. For local seed data only, set `ALLOW_DESTRUCTIVE_SEED=true`, then run `npm run seed` from `server`. The command deletes existing marketplace collections and must never be enabled in production.
5. Serve the frontend and API only over HTTPS in production.

## Integration status

- Authentication includes revocable database-backed sessions, account lockout, CSRF validation, password reset tokens and email verification tokens. SMTP delivery remains inactive until provider credentials are configured.
- Razorpay Checkout, order/signature verification and webhook verification are implemented. Route transfers require a verified linked account and captured payment. Live provider credentials and marketplace approval are still required.
- Cloudinary signed uploads include MIME and size controls. Live uploads require provider credentials. Upload records include a malware-scan status; an external scanner hook remains pending live endpoint configuration.
- Socket.IO messaging is authenticated and room membership is enforced.
- TOTP MFA setup, encrypted-secret storage, enrollment and login verification are implemented. Recovery codes and trusted-device enrollment are not implemented.
- Database backup/restore must be configured in MongoDB Atlas or the managed database provider; application code does not create production backups.
