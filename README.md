This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Accounts and access

Set `ADMIN_SESSION_SECRET` to a random secret of at least 32 characters. Generate one with:

```bash
openssl rand -base64 32
```

People can create an account at `/register` and sign in at `/login` with their username or email and password. Passwords are hashed before storage; new accounts require at least 4 characters. Existing username-only accounts remain valid and can still sign in by username. Account records live in the local SQLite file `.data/admin.sqlite` and remain there across app restarts. No external database service is needed for local use.

The dashboard pages require a signed-in account. The admin panel at `/admin` is open without signing in. Keep `.env.local` and `.data/admin.sqlite` private. The local SQLite file requires persistent writable storage when deploying the app.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
