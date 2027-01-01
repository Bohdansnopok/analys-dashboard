# MetricFlow Analytics

MetricFlow is a Next.js dashboard for account-based business analytics. Account registration, authentication, dashboard records, and workspace settings use the local SQLite database configured by `ADMIN_DATABASE_PATH` (defaults to `.data/admin.sqlite`). Dashboard records are isolated by account and survive browser and server restarts.

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Set `ADMIN_SESSION_SECRET` to a unique random secret of at least 32 characters. Generate one with `openssl rand -base64 32`.
3. Use Node.js 22.11 or newer and install dependencies with `npm ci`.
4. Start the app with `npm run dev` and open `http://localhost:3000`.

Create an account at `/register`, then sign in at `/login`. New accounts require passwords of at least 8 characters; existing accounts can still sign in and then choose a longer password. Passwords are stored as scrypt hashes. Login and signup attempts are rate limited. The analytics workspace and `/admin` require a signed-in account.

## Storage and deployment

SQLite is the current persistence layer until an external database is configured. The deployment must provide persistent writable storage for the database file and its SQLite WAL files. Set `ADMIN_DATABASE_PATH` to that location when the app runs from an ephemeral filesystem. Do not deploy this SQLite configuration on a serverless platform without a persistent filesystem. Keep the database and `.env.local` private and include them in backups.

Workspace data is stored as account-scoped JSON documents in SQLite. CSV export downloads order, income, and expense records. PDF export opens the browser print dialog; choose “Save as PDF”.

The dashboard includes persisted in-app notifications for order updates, low stock, and a rolling 7-day summary. Each account can choose its alert types and low-stock threshold in Settings. Catalog items in orders update stock and product sales totals. Completed orders create a linked income record; deleting or reopening the order removes that linked income record.

## Production container

The repository includes a standalone Docker image and Compose file. Start one server instance with a persistent named volume for SQLite:

```bash
export ADMIN_SESSION_SECRET="$(openssl rand -base64 32)"
docker compose up --build -d
```

Check readiness at `http://localhost:3000/api/health`. The health check verifies that the session secret is configured and SQLite can be opened. Keep the `metricflow-data` volume when replacing the container, and back it up before upgrades. Run one app instance while using SQLite; use a shared database service before scaling to multiple instances.

## Commands

- `npm run dev` — start the development server
- `npm run lint` — run ESLint
- `npm run typecheck` — run the TypeScript compiler
- `npm run check` — run lint and type checks
- `npm run build` — create a production build
- `npm run start` — serve the production build
