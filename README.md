# MetricFlow Analytics

MetricFlow is a Next.js dashboard for account-based business analytics. Account registration, authentication, dashboard records, and workspace settings use the local SQLite database configured by `ADMIN_DATABASE_PATH` (defaults to `.data/admin.sqlite`). Dashboard records are isolated by account and survive browser and server restarts.

## Run locally

1. Copy `.env.example` to `.env.local`.
2. Set `ADMIN_SESSION_SECRET` to a unique random secret of at least 32 characters. Generate one with `openssl rand -base64 32`.
3. Install dependencies with `npm install`.
4. Start the app with `npm run dev` and open `http://localhost:3000`.

Create an account at `/register`, then sign in at `/login`. New accounts require passwords of at least 8 characters; existing accounts can still sign in and then choose a longer password. Passwords are stored as scrypt hashes. Login and signup attempts are rate limited. The analytics workspace and `/admin` require a signed-in account.

## Storage and deployment

SQLite is the current persistence layer until an external database is configured. The deployment must provide persistent writable storage for the database file and its SQLite WAL files. Set `ADMIN_DATABASE_PATH` to that location when the app runs from an ephemeral filesystem. Do not deploy this SQLite configuration on a serverless platform without a persistent filesystem. Keep the database and `.env.local` private and include them in backups.

Workspace data is stored as account-scoped JSON documents in SQLite. CSV export downloads order, income, and expense records. PDF export opens the browser print dialog; choose “Save as PDF”.

The dashboard includes persisted in-app notifications for order updates, low stock, and a rolling 7-day summary. Each account can choose its alert types and low-stock threshold in Settings.

## Commands

- `npm run dev` — start the development server
- `npm run lint` — run ESLint
- `npm run build` — create a production build
- `npm run start` — serve the production build
