# MetricFlow Analytics

MetricFlow is a Next.js dashboard for account-based business analytics. Production account registration, authentication, dashboard records, and workspace settings use Supabase. Local development uses SQLite configured by `ADMIN_DATABASE_PATH` (defaults to `.data/admin.sqlite`) when Supabase credentials are not set.

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Set `ADMIN_SESSION_SECRET` to a unique random secret of at least 32 characters. Generate one with `openssl rand -base64 32`. Never commit the generated secret.
3. Use Node.js 22.11 or newer and install dependencies with `npm ci`.
4. Start the app with `npm run dev` and open `http://localhost:3000`.

Create an account at `/register`, then sign in at `/login`. New accounts require passwords of at least 8 characters; existing accounts can still sign in and then choose a longer password. Passwords are stored as scrypt hashes. Login and signup attempts are rate limited. The analytics workspace and `/admin` require a signed-in account.

## Storage and deployment

### Supabase setup

1. Create a Supabase project and run [`supabase/schema.sql`](./supabase/schema.sql) in its SQL Editor.
2. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` for local Supabase use. The service-role key bypasses Row Level Security and must remain server-side.
3. Set `ADMIN_SESSION_SECRET`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` as Vercel environment variables for Production (and Preview if used), then redeploy. Use a distinct session secret per environment.
4. If migrating an existing local SQLite database, set the Supabase variables in `.env.local` and run `npm run migrate:supabase` once. The script copies account password hashes, rate limits, and workspace data without changing the source SQLite file.
5. For existing Supabase projects, run the updated `supabase/schema.sql` again to create the password-reset token table and its atomic one-time-use function.
6. To enable password recovery, create a Resend API key, verify the sender domain, and set `RESEND_API_KEY`, `PASSWORD_RESET_EMAIL_FROM`, and `APP_BASE_URL` in `.env.local` and Vercel. Use the deployed origin for `APP_BASE_URL`, for example `https://analys-dashboard.vercel.app`.

Vercel production requires both Supabase variables and never falls back to local SQLite. Local development without Supabase variables continues to use SQLite. Do not set `ADMIN_DATABASE_PATH` to `/tmp` on Vercel; that storage is temporary and can lose accounts and workspace records.

Workspace data is stored as account-scoped JSON documents in Supabase. CSV export downloads order, income, and expense records. PDF export opens the browser print dialog; choose “Save as PDF”.

The dashboard includes persisted in-app notifications for order updates, low stock, and a rolling 7-day summary. Each account can choose its alert types and low-stock threshold in Settings. Catalog items in orders update stock and product sales totals. Completed orders create a linked income record; deleting or reopening the order removes that linked income record.
Password reset links are delivered through Resend, expire after 30 minutes, and can only be used once. Requests return the same confirmation for unknown and registered email addresses.

## Local production container

The repository includes a standalone Docker image and Compose file. The container uses SQLite locally and should run as one server instance with a persistent named volume:

```bash
export ADMIN_SESSION_SECRET="$(openssl rand -base64 32)"
docker compose up --build -d
```

Check readiness at `http://localhost:3000/api/health`. In production, the health check verifies that the session secret and configured database are available. Keep the `metricflow-data` volume when replacing the container, and back it up before upgrades. Run one app instance while using SQLite; use Supabase before scaling to multiple instances.

## Commands

- `npm run dev` — start the development server
- `npm run lint` — run ESLint
- `npm run typecheck` — run the TypeScript compiler
- `npm run check` — run lint and type checks
- `npm test` — run focused business-logic tests
- `npm run build` — create a production build
- `npm run start` — serve the production build
