# Chiro

Chiro is a local-first marketplace for Kenya. It helps buyers find products from nearby shops, check out with multiple vendors in one order and track delivery by local boda boda riders. Chiro is being built as a five-person PLP Full Stack Software Engineering capstone.

**Live app** · https://chiro-project.vercel.app  
**Live API** · https://chiro-3btb.onrender.com  
**Demo video or walkthrough** · The link will be added after the team records the capstone demo.

[Project concept](concept.md) · [Deployment guide](DEPLOYMENT.md) · [GitHub Priority board](https://github.com/users/StevetheRebel/projects/3/views/2)

## See it in action

Earlier screenshots from the app. The shop and cart show sample catalogue content; the admin screenshot shows the former sample overview. The current local admin overview and vendor review queue use the API.

![Step 1, browse the shop: category filters and sample products priced in shillings](docs/screenshots/shop.jpg)

![Step 2, check the cart: two sample items and an order summary](docs/screenshots/cart.jpg)

![Step 3, add delivery details: checkout preview with a form and order summary](docs/screenshots/checkout.jpg)

![Step 4, review the admin overview: sample totals and vendor applications](docs/screenshots/admin.jpg)

## Features

The capstone MVP covers these features. The API doesn't have the vendor report yet, and [Known limitations](#known-limitations) lists what the web app doesn't use yet.

- **Nearby discovery.** Show vendors within about 3 km of the buyer's selected browsing point first. Buyers can widen the search and choose their location manually.
- **Vendor approval and catalogue.** Admins review applications. Approved vendors publish products and manage prices and stock.
- **Multi-vendor checkout.** Buyers place one order across vendors and track the preparation and delivery progress for each vendor.
- **Rider delivery.** Admins manually assign riders. Riders record pickup and delivery for their assigned orders.
- **Vendor reporting.** Vendors see monthly completed orders and units sold by product.

## Who it's for / the goal it supports

Chiro serves buyers who want to shop closer to home, small vendors who want to reach local customers, and boda boda riders who can fulfil local deliveries. By improving market access and helping vendors understand local demand, Chiro supports SDGs 8, 11, 12 and 17. The [project concept](concept.md) describes the intended contribution to each goal.

## Tech stack

| Part | What we used |
| --- | --- |
| Frontend | React 19, TypeScript 7, Vite 8, React Router 7 and Tailwind CSS 4 in `web/`. |
| Backend | NestJS 12 with TypeScript 6 in `api/`. |
| Database | PostgreSQL with Prisma 7, hosted on Neon. |
| Auth | JWT authentication with Passport and bcrypt; shopper sign-in, registration and account screens are connected to the API contract. |
| Media | Cloudinary server-side image/video uploads. Credentials aren't set on the live API, so uploads don't work there. |
| Testing | Jest 30 and Supertest for the API, plus isolated Node media tests. Frontend build/lint and browser checks cover the shopper preview flows. |
| Hosting | Web app on Vercel, API on Render. See the [deployment guide](DEPLOYMENT.md). |

## Setup

Install dependencies separately in `api/` and `web/`.

### Backend

**The backend source directory is `/api` from the repository root.**

You need Node.js and PostgreSQL 15 or newer. From the repository root:

```bash
cd api
npm install
cp .env.example .env
```

In `.env`, set `DATABASE_URL`, `JWT_SECRET`, `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD`. Never commit `.env`. Then:

```bash
npx prisma migrate deploy
npx prisma generate
npm run seed
npm run start:dev
```

The API runs on `http://localhost:1510`. Optional demo data: set `DEMO_PASSWORD` in `.env`, then with the API running, run `bash prisma/seed-demo.sh` from `api/` (needs `psql`).

`npm run seed` adds development starter areas and categories. For an empty production database, apply migrations and run `npm run bootstrap:admin` instead. This creates only the initial admin; areas are then entered in `/admin/locations`.

For media uploads, follow the [Cloudinary setup guide](api/docs/media.md). Store Cloudinary credentials only in the API environment and apply the included migrations to the intended database. No real credentials are included in this repository.

### Frontend

The frontend was verified with Node.js 22.18 and npm. From the repository root, run:

```bash
cd web
npm ci
npm run dev
```

Open `http://localhost:5173/`, or use the URL printed by Vite. The browser loads `web/index.html`, which starts React from `web/src/main.tsx`. Routes are defined in `web/src/App.tsx`.

Use the [frontend build and styling guide](web/style.md) when building or reviewing frontend screens.

### Run the tests

- From `api/`, run `npm test` for unit tests and `npm run test:e2e` for API end-to-end tests.
- From `api/`, run `npm run test:media` for the Cloudinary service and authenticated multipart route tests using mocked provider and database responses.
- From `web/`, run `npm run lint` and `npm run build` to check the frontend.

## How it works

The [frontend build plan](web/docs/build-plan.md) records what is implemented and what still needs integration. The numbered steps below describe the full flow the API is built for. In the web app today, the shop shows live products once a browsing area is chosen, but the cart is kept in the browser and you can't place an order. Wishlist and saved addresses are also kept in the browser.

1. A vendor applies with their business details and location. An admin reviews the application, and the approved vendor publishes a stocked product.
2. A buyer selects a browsing location, sees nearby results first and can widen the search. The buyer checks out once with items from multiple vendors.
3. Each vendor prepares their own items. An admin manually assigns a rider to a delivery. The vendor marks items ready, and the rider records pickup and delivery.
4. The buyer tracks each vendor's progress under one order reference. Vendors can review completed orders and units sold by product.

## API overview

Runs on `http://localhost:1510` by default. Protected routes need the header `Authorization: Bearer <token>`, where the token comes from `POST /auth/login`.

| Method and path | Who can use it | What it does |
|---|---|---|
| `POST /auth/register`, `POST /auth/login` | Anyone | Create an account, get a token |
| `GET /auth/me`, `PATCH /auth/me` | Signed in | Read or update your own account |
| `GET /locations`, `GET /categories` | Anyone | Places and product categories |
| `GET /service-categories` | Anyone | Active service groups and subcategories; service listings still use preview data |
| `GET /products` | Anyone | Search, shops within about 3 km first; `scope=all` widens |
| `GET /products/:id` | Anyone | One public product |
| `POST /media/upload` | Signed in | Upload an image or video |
| `POST /vendors` | Shopper or vendor | Apply to sell |
| `GET /vendors/me` | Vendor | Your shop and its approval status |
| `GET`, `POST /vendor/products`; `PATCH`, `DELETE /vendor/products/:id` | Vendor (must be approved) | Manage your own listings; delete hides the product |
| `GET /vendor/orders`; `PATCH /vendor/orders/:id/ready` | Vendor | See your orders and mark them ready |
| `GET /cart`; `POST /cart/items`; `PATCH`, `DELETE /cart/items/:id` | Shopper | Cart |
| `POST /checkout`; `GET /checkout`; `GET /checkout/:id` | Shopper | Place and track orders |
| `GET /rider/deliveries`, `/available`, `/:id`; `POST /:id/accept`; `PATCH /:id/picked-up`, `/:id/delivered` | Rider | Deliveries |
| `GET`, `PATCH /admin/vendors` | Admin | Approve or reject vendors |
| `GET`, `POST`, `PATCH`, `DELETE /admin/locations` | Admin | List, add, edit and remove unused service areas |
| `GET`, `POST`, `PATCH`, `DELETE /admin/categories` | Admin | List categories with product counts, add, rename and remove unused categories |
| `GET`, `POST`, `PATCH`, `DELETE /admin/service-categories` | Admin | Manage service groups, subcategories and visibility |
| `GET`, `PATCH /admin/users` | Admin | List and suspend users |
| `GET /admin/orders`, `/admin/orders/:id`; `PATCH /admin/orders/:id/rider`; `GET /admin/riders` | Admin | Orders and rider assignment |

`PATCH` routes on `/admin/vendors` and `/admin/users` take an id: `/admin/vendors/:id`, `/admin/users/:id`.

Public search and product pages never show hidden products, vendors who aren't approved or suspended owners. Sold-out products stay visible.

## Project structure

```text
chiro/
├── api/                  NestJS backend
│   ├── .env.example      Backend environment settings
│   ├── prisma/           Database schema and migrations
│   ├── src/main.ts       API entry point
│   └── test/             API end-to-end tests
├── web/                  React frontend
│   ├── index.html        Browser entry point
│   ├── package.json      Frontend dependencies and scripts
│   ├── package-lock.json Locked npm dependencies
│   ├── public/           Static assets
│   ├── src/
│   │   ├── main.tsx      React entry point
│   │   ├── App.tsx       Routes and starter screens
│   │   └── index.css     Tailwind import and theme
│   ├── style.md          Frontend build and styling rules
│   ├── vercel.json       Serves the app for direct links
│   └── vite.config.ts    React and Tailwind plugins
├── docs/screenshots/     Screens from the live app
├── DEPLOYMENT.md         Deploy steps and problems solved
├── README.md             Project overview, local access and setup
└── concept.md            Product concept and MVP rules
```

## Team

Chiro is a five-person capstone team.

| Name | GitHub | Part |
| --- | --- | --- |
| Steve Okoth Odumbe | [StevetheRebel](https://github.com/StevetheRebel) | Team lead, buyer screens |
| Nyanchama Obara | [nyanchama](https://github.com/nyanchama) | Vendor, admin and rider screens |
| Vincent Odhiambo | [vinogola](https://github.com/vinogola) | Accounts, vendor approval, products and nearby search |
| Austine Brian Omondi | [Austine33](https://github.com/Austine33) | Cart, checkout, orders and delivery |
| Monica Isika | [isikamonica-lgtm](https://github.com/isikamonica-lgtm) | Setup, demo data and deployment |

Individual contributions and pull requests will be recorded in `CONTRIBUTIONS.md`.

## Known limitations

- The MVP uses manual rider assignment. Automatic dispatch and online payments are planned for later phases.
- Nearby discovery is based on an approximate 3 km radius. Delivery timing depends on vendor preparation time and the trip from each shop to the buyer.
- The web app can't place orders yet, and it doesn't use the cart API.
- Vendor Products and Photos & media use the API; vendor overview and insights still show sample figures. The admin overview, vendor approval queue, locations and categories use the API. The rider screens use the API.
- The live API sleeps when idle, so the first request can fail. Wait about a minute and try again.
- Image and video uploads don't work on the live app.
- The live shop lists test products.
- The monthly product performance report for vendors (#6) is not built.

## Acknowledgements

Built as a team capstone for the PLP Full Stack Software Engineering programme.

## Portals

Each portal needs a signed-in account with the matching role. Use the normal frontend setup above.

| Workspace | Role | Routes | Data |
| --- | --- | --- | --- |
| Admin | Admin | `/admin`, `/admin/vendors`, `/admin/locations`, `/admin/categories` | Live pending count, vendor application review, locations, and separate Products and Services category tabs |
| Vendor | Vendor | `/vendor`, `/vendor/products`, `/vendor/media`, `/vendor/insights` | Live products and media; sample overview and insights |
| Tasker | Rider | `/tasker`, `/tasker/tasks`, `/tasker/history` | Delivery API |
| Rider compatibility routes | Rider | `/rider`, `/rider/tasks`, `/rider/history` | Delivery API |

See [the portal handoff reference](docs/portals-handoff.md) for the original team notes.
