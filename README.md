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

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Dashboard: scans from Veloce Desktop and the SDK

`POST /api/veloce/qsearch` stores a qSearch scan sent with a user's Light Rider
API key (`Authorization: Bearer lr_live_...`); the Dashboard (`/dashboard`)
lists them for the signed-in user and opens each one in the same results view
as the online qSearch. The body is JSON in the format
`lightrider-qsearch-upload/1` (see `src/lib/qsearch/uploadedScans.ts`),
optionally `Content-Encoding: gzip`. `?check=1` only checks the key.

Settings it needs:

| Variable | Value |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | The project holding `qsearch_scans` (run `supabase/qsearch_scans.sql` once) |
| `LR_CLOUD_URL` | Light Rider Cloud for this environment, such as `https://cloud.lightriderinc.com` |
| `PQC_SERVICE_SECRET` | The same random value as cloud's `PQC_SERVICE_SECRET`; cloud tells which user owns a key only to a caller that has it |
| `CLOUD_VERCEL_PROTECTION_BYPASS` | Optional, for cloud preview deployments |

To try the Dashboard with `npm run dev` without Light Rider Cloud or Supabase,
set `QSEARCH_LOCAL_UPLOADS=1` in `.env.local`: any well-formed key is accepted
and scans are kept in `.local-uploads.json` in the project folder. It is
ignored in production.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
