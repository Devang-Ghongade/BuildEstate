# BuildEstate

BuildEstate is a responsive Indian property marketplace built with React, TypeScript, Vite, Tailwind CSS, Express, and MongoDB/Mongoose.

## Requirements

- Node.js 20 or newer
- npm
- MongoDB Atlas (persistent mode) or no database for local in-memory development

## Local development

Install dependencies and start both the frontend and API:

```bash
npm install
npm run dev
```

The client listens on `http://127.0.0.1:5173`; the API listens on `http://127.0.0.1:4000`. Development servers bind to loopback.

For in-memory demo mode, set `NODE_ENV=development`, leave `MONGODB_URI` blank, and use the local registration page to create an account. Demo listings are process-local and are reset when the server restarts. To enable the local admin dashboard, configure `DEMO_ADMIN_EMAIL` and a unique `DEMO_ADMIN_PASSWORD` (12–72 bytes) in your ignored `.env`; do not reuse an Atlas or production password.

If a `.env` file already exists, preserve it and do not replace it with `.env.example`.

## MongoDB Atlas

1. In Atlas, use the `test` database and configure a database user and network access for the server.
2. Copy `.env.example` only if you do not already have `.env`.
3. Set `NODE_ENV=development` for local work and `MONGODB_URI` to the Atlas connection string with `/test` as its database path.
4. Set `JWT_SECRET` to a cryptographically random value of at least 32 bytes. Keep all credentials in `.env`, never in source control.
5. Set `CLIENT_ORIGIN` to the exact origin you use for Vite (for example `http://127.0.0.1:5173`).
6. Run `npm run dev`.

When `MONGODB_URI` is configured, an unavailable database causes startup to fail; the application does not silently use demo data. Mongo mode does not insert or overwrite seed listings at startup. Existing MongoDB records are retained. The API creates schema indexes at startup; it does not drop collections or documents.

`npm run seed` is only for a fresh, empty development database. It refuses to modify a database that already contains properties. It was not run as part of this work.

## Administrator provisioning

For an Atlas-backed account, set `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `.env`, then run:

```bash
npm run admin:provision
```

The script hashes a newly supplied password with bcrypt. If the account already exists, it changes only its role to `admin`; it does not reset that account's password. Use a unique, strong secret and clear the provisioning variables after use. Administrator APIs also verify the account's current database role.

For local in-memory development, use separate `DEMO_ADMIN_EMAIL` and `DEMO_ADMIN_PASSWORD` values. Those accounts exist only in loopback-bound development mode and disappear on restart.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NODE_ENV` | `development` for local development; `production` for deployment. `npm start` defaults to production mode. |
| `PORT` | Express API port (default `4000`). |
| `MONGODB_URI` | MongoDB Atlas or local MongoDB connection string. Its URI database path selects the database. |
| `JWT_SECRET` | Random signing key, at least 32 bytes; required whenever MongoDB is enabled and in production. |
| `CLIENT_ORIGIN` | Comma-separated allowed browser origins; production origins must use HTTPS. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Explicit one-time administrator provisioning inputs. |
| `DEMO_ADMIN_NAME`, `DEMO_ADMIN_EMAIL`, `DEMO_ADMIN_PASSWORD` | Optional local-only in-memory administrator configuration. |
| `VITE_API_URL` | Optional public API base URL for a separately hosted client. |

`.env` and other environment files are ignored by Git; `.env.example` contains placeholders only.

## Features

- Homepage, Indian city discovery, paginated property listings, search, property-type/bedroom/budget filters, and price sorting.
- Property detail galleries, saved homes, and persisted contact/viewing inquiries.
- Registration/login, bcrypt password hashes, expiring JWTs, owner-scoped listing edits/deletes, and user dashboard.
- Admin property editing, approval/rejection, deletion, inquiry management, and marketplace metrics.
- Mongoose `User`, `Property`, and `Inquiry` models with email, location, owner, approval, search, and inquiry indexes.
- Public listing access preserves visibility of legacy records without an approval field; new and edited owner listings require admin approval.
- Loopback-only local demo mode, request rate limits, Helmet headers, strict CORS, validation, generic API errors, and no demo fallback for a configured database.

Listing photos use HTTPS Unsplash URLs and are subject to Unsplash's license and availability. Typography uses Google Fonts (DM Sans and Manrope). The application does not make claims that listings are legally certified or independently verified.

## Build, tests, and production

```bash
npm test
npm run build
npm audit
```

For deployment, configure `NODE_ENV=production`, an Atlas URI, a strong `JWT_SECRET`, and HTTPS `CLIENT_ORIGIN` values. Build the client with `npm run build`, run the API with `npm start`, and serve `dist` from a static host or reverse proxy that forwards `/api` to Express. Configure a real canonical domain before publishing a domain-specific sitemap; `robots.txt` is included and excludes private routes.

Viewing requests and questions are stored in the inquiry collection and available in the admin dashboard. Email/SMS notifications, payment flows, third-party listing verification, and production file uploads are not configured.
