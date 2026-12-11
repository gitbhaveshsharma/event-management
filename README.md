# Event Platform

An event management and registration platform split into two independent packages:

- `server/` contains the Express and MongoDB API, seed script, and API reference.
- `client/` contains the React, TypeScript, and Vite application.

Each package has its own `package.json`, lockfile, environment example, and deployable root.

## Requirements

- Node.js 20.19 or later
- MongoDB or a MongoDB Atlas cluster

## Run locally

Open two terminals from the repository root.

### API

```powershell
cd server
Copy-Item .env.example .env
npm install
npm run seed
npm run dev
```

Set `MONGODB_URI` and a long random `JWT_SECRET` in `server/.env`. Configure Cloudinary and Resend as described in [Email and image uploads](#email-and-image-uploads). The API listens at `http://localhost:3000`; `GET /health` is the health check.

The server logs each incoming request and its response status and duration. Development output is human-readable; production output is structured JSON. Set `LOG_LEVEL` in `server/.env` to adjust detail (`debug`, `info`, `warn`, or `error`). Request bodies, passwords, cookies, and authorization headers are not logged.

Admin credentials in `server/.env` do not create a database account by themselves. After configuring them, run `npm run seed:admin` from `server/` to create or update the admin account without changing event or registration data. Then sign in at `/admin/login`. Do not use the full demo `npm run seed` on a database containing data you need; that script resets demo registration and ticket data.

### Web client

```powershell
cd client
Copy-Item .env.example .env
npm install
npm run dev
```

Vite runs at `http://localhost:5173` and proxies `/api` to the local API. Keep `VITE_API_URL=/api` for local development so browser requests use same-origin cookies.

From `client/`, run `npm run typecheck`, `npm run lint`, `npm run format:check`, or `npm run build` as needed. From `server/`, run `npm test` with `MONGODB_URI_TEST` pointed at a disposable MongoDB database. The tests create and remove their own `Platform Test` records.

## Email and image uploads

The API uses **Resend** to send the HTML registration confirmation email after a successful event registration. The email includes the event link, date and location, ticket, registration ID, and the organizer's contact details when provided. Delivery status is recorded on the registration and organizers can resend the message from the participant list.

Configure these variables in `server/.env` for local development and in the Railway service for production:

| Variable | Purpose |
| --- | --- |
| `RESEND_API_KEY` | Resend API key used by the server to send confirmation messages. |
| `EMAIL_FROM` | Sender name and address, for example `Gather Events <tickets@your-domain.example>`. Configure this sender with Resend before using it for production mail. |
| `PUBLIC_APP_URL` | Public client origin used to build the event link in the confirmation email. |

The API uses **Cloudinary** for uploaded organization logos, event logos and banners, and page-builder images. Multer accepts JPEG, PNG, WebP, and GIF files up to 5 MB; the server sends them to Cloudinary and saves the resulting secure image URL with the relevant record.

Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` from your Cloudinary account in `server/.env` and Railway. Keep the API key and secret private. If Resend is not configured or delivery fails, the registration email status is marked failed. If `CLOUDINARY_CLOUD_NAME` is missing, image uploads return an upload-unavailable error; invalid Cloudinary credentials also cause uploads to fail. The rest of the application can still run.

## Seed data

The seed script creates a demo organization (`demo@example.com` / `DemoPass123!`), a published `addon-demo-day` event, three ticket categories, 15 attendee records, and an admin when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are configured.

## Deployment

### Backend on Railway

Set the Railway service root directory to `server`. Add the variables from `server/.env.example`, plus `CLIENT_URL=https://theeventbee.netlify.app` and `PUBLIC_APP_URL=https://theeventbee.netlify.app`, and deploy with `npm start`. Attach MongoDB Atlas. The process binds `0.0.0.0`, trusts one proxy, exposes `/health`, and closes the HTTP server on `SIGTERM`.

### Frontend on Netlify or Vercel

For Netlify, keep the repository root as the site root. The root `netlify.toml` sets `client/` as the build base, runs `npm run build`, and publishes `dist/`, so Netlify serves the compiled assets instead of the TypeScript source. `client/public/_redirects` proxies `/api/*` to the Railway API and sends other routes to the SPA entry point. The client uses `/api`, keeping browser requests on the Netlify origin.

For Vercel, set the project root directory to `client`, build command to `npm run build`, and output directory to `dist`; `client/vercel.json` contains the API rewrite and SPA fallback. Set `CLIENT_URL` and `PUBLIC_APP_URL` on Railway to the deployed frontend origin.

Never commit production credentials. Each package can be installed and deployed independently from its own folder.

## Submission guide

Include these links when submitting the project:

- **Source repository:** https://github.com/gitbhaveshsharma/event-management
- **Live client:** https://theeventbee.netlify.app/
- **Backend health check:** https://event-management-production-812cfb67.up.railway.app/health
- **API reference:** https://github.com/gitbhaveshsharma/event-management/blob/main/server/API.md

The demo organization credentials in the seed-data section work only when the
demo seed has been loaded into the database connected to Railway. Admin
credentials come from Railway environment variables; share them privately only
if the reviewer requests them. Do not include production secrets in the public
repository or submission message.

## Technology stack and database choice

The assignment specifies MongoDB with Mongoose for the backend. MongoDB is a
NoSQL document database, which fits this platform's event data: each event can
have its own landing-page sections, registration fields, ticket setup, and
answer snapshots. Those nested structures map naturally to documents, while
organizations, events, tickets, and registrations remain separate collections
where they have their own lifecycle. Mongoose adds explicit schemas,
validation, defaults, and indexes, so the flexible document model still has
clear application rules. The registration flow also uses MongoDB's atomic
updates to reserve event and ticket capacity safely.

The application stack is:

- **Backend:** Node.js 20, Express, JavaScript ES modules, MongoDB Atlas, and
  Mongoose.
- **Validation and security:** Zod, bcryptjs, JWT in httpOnly cookies, Helmet,
  CORS, express-rate-limit, and request sanitization.
- **Integrations:** Multer and Cloudinary for image uploads, Resend for email,
  and Pino for server logs.
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, React Router, TanStack
  Query, Axios, Zod, Headless UI, Lucide, Recharts, and React Hot Toast.
- **Deployment:** Railway for the API, with Vercel or Netlify for the client.

## API and implementation

See [server/API.md](server/API.md) for endpoints and the frontend integration flow. Client code is organized under `client/src` into API modules, application routes, shared components, feature screens, and utilities. The backend is organized under `server/src` into configuration, controllers, middleware, models, routes, services, utilities, and validators.

Authentication stays in an httpOnly cookie; the client does not store tokens in localStorage.
