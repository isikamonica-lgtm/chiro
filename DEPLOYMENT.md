# Deploying Chiro

| Part | Folder | Host | Address |
|---|---|---|---|
| Web app | `web/` | Vercel | https://chiro-project.vercel.app |
| API | `api/` | Render | https://chiro-3btb.onrender.com |
| Database | `api/prisma/` | Neon (PostgreSQL) | Private |

Deploy in this order: database, API, web app. Then set `CORS_ORIGIN` on the API to the web app's address.

These settings match the live Render and Vercel projects, checked on 6 December 2026. A new database needs PostgreSQL 15 or newer.

## API (`api/`) on Render

Create a **Web Service** from the repository.

| Setting | Value |
|---|---|
| Branch | `main` |
| Root Directory | `api` |
| Build Command | `npm ci --include=dev && npx prisma generate && npm run build && npx prisma migrate deploy` |
| Start Command | `npm run start:prod` |
| Auto-Deploy | On commit |

Because the Root Directory is `api`, only changes under `api/` redeploy the API.

`--include=dev` is there because the Nest and Prisma command-line tools are development dependencies.

`npx prisma migrate deploy` changes the database in `DATABASE_URL`. Check which database that is before deploying.

### Environment variables

Set these in Render. Never commit real values.

| Name | Needed | What it is |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string. Keep `sslmode`. The live API uses Neon's pooled address (`-pooler`); if a migration hangs or fails, try the address without `-pooler`. |
| `JWT_SECRET` | Yes | A long random value that signs login tokens. Don't reuse your local one. |
| `CORS_ORIGIN` | Yes | The web app's address, with no trailing slash. Separate several addresses with commas. |
| `NODE_VERSION` | Yes | `24` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | For uploads | See the [media setup guide](api/docs/media.md). They aren't set on the live API. |
| `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` | New database only | The first admin account. |

Render sets `PORT` itself.

The live `DATABASE_URL` points at the Neon project's `development` branch. The `production` branch, which Neon marks as default, isn't used by the live API.

### First admin on a new database

Use a separate, empty production database. With `DATABASE_URL`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` set for that database, run from `api/` after applying migrations:

```bash
npx prisma migrate deploy
npm run bootstrap:admin
```

`bootstrap:admin` creates only the first admin and is safe to rerun: it leaves an existing admin unchanged. Sign in, open `/admin/locations`, and add the counties, towns and neighbourhoods where Chiro will operate. Neighbourhoods need map-centre coordinates for nearby discovery. New areas appear in location pickers immediately. Then use the Products and Services tabs at `/admin/categories` to enter the categories you intend to offer. The Services tab prepares the taxonomy; live service listings are not connected yet.

`npm run seed` adds starter locations and categories for development. `api/prisma/seed.ts` and `api/prisma/seed-demo.sh` add demo accounts or vendors. Do not run any of these against the production database. An existing development database is not made clean by running `bootstrap:admin`; use a separate empty database instead.

## Web app (`web/`) on Vercel

Import the repository. The live project uses the Vite preset with no command overrides.

| Setting | Value |
|---|---|
| Root Directory | `web` |
| Build Command | `npm run build` |
| Output Directory | `dist` |
| `VITE_API_BASE_URL` | `https://chiro-3btb.onrender.com` |

`VITE_API_BASE_URL` is written into the files at build time, so redeploy after changing it. It is set for Production only, so preview deployments can't reach the API.

[`web/vercel.json`](web/vercel.json) serves `index.html` for every path, so React Router can handle direct links.

## Check a deployment

The API answers with the category list:

```bash
curl https://chiro-3btb.onrender.com/categories
```

A direct link loads. This should print `200`:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://chiro-project.vercel.app/admin
```

The API allows the web app. This should print an `access-control-allow-origin` line:

```bash
curl -s -D - -o /dev/null -X OPTIONS https://chiro-3btb.onrender.com/auth/login -H 'Origin: https://chiro-project.vercel.app' -H 'Access-Control-Request-Method: POST' | grep -i access-control-allow-origin
```

Then sign in on the web app.

## Problems we solved

| Problem | Cause | Fix |
|---|---|---|
| Sign-in failed on the live app, although the API was running. | The API's CORS settings didn't allow the Vercel address, so the browser blocked the request. | Set `CORS_ORIGIN` on Render to the Vercel address. |
| Opening or refreshing `/admin`, `/vendor`, `/rider` or `/auth` gave a 404. | Vercel looked for a file at that path. The routes only exist inside the React app. | Added `web/vercel.json` ([#42](https://github.com/isikamonica-lgtm/chiro/pull/42)). |
| The allowed web address was fixed in the code, so a deployed web app couldn't be added without a code change. | CORS didn't read the environment. | The API now reads `CORS_ORIGIN` ([#39](https://github.com/isikamonica-lgtm/chiro/pull/39)). |
| After pulling new changes, the API failed to compile with `'unit' does not exist in type 'OrderItemSelect'`. | A new migration hadn't been applied and the Prisma client was out of date. | Run `npx prisma migrate deploy`, then `npx prisma generate`. |

## Limits

- The API runs on Render's free instance, which sleeps when idle and can take 50 seconds or more to wake. The web app stops waiting for most requests after 15 seconds, so the first one can fail. Open `/categories` to wake the API, then try again.
- Media uploads don't work on the live API, because the Cloudinary variables aren't set.
