# Handmade Crafts Marketplace

A React, Express and MongoDB application with Buyer and Seller accounts. Sellers publish, update and archive handmade products. Buyers browse active listings and submit requests; the related Seller accepts, rejects or completes each request. Data and historical order prices persist in MongoDB.

## Assignment 2

This is the independent IFQ636 Assignment 2 repository. Its baseline is [Assignment 1](https://github.com/camperjx/handmade-crafts-marketplace-ifq636-a1) release `v1.0.1` (`eb46c0c77082bd5d84b5136b31250ecaecc30391`). The original A1 authorship and development history remain available in the linked A1 repository. This code is an imported baseline; A2 feature work starts after the import. The planned epics are:

- **EP05 Product search and saved products**: everyone can search active product titles and sort by Newest or Price: low to high on `/products`; Buyers save products from the catalogue and review or remove them at `/saved-products`. Archived or removed products appear only as "Product no longer available".

- **EP06 Simple order notifications**: Sellers get a notification for each new order request, and Buyers get one when their request is accepted, rejected or completed. Both open `/notifications` from the nav to see their own notifications, newest first. The list loads when the page opens and when Refresh is selected. Mark as read changes a notification after the server confirms it; View request opens the request without marking it read.

Each feature is delivered on a feature branch through a reviewed pull request. GitHub Actions runs the backend, frontend and integration checks on every pull request to `main`.

## Setup

Use Node.js 22, as specified in `.nvmrc`. From the repository root:

```sh
npm ci --prefix backend --include=dev
npm ci --prefix frontend --include=dev
```

Create a private `backend/.env` using `backend/.env.example` as the key reference. Preserve existing configuration when updating an installation.

| Variable | Purpose |
| --- | --- |
| `MONGO_URI` | MongoDB connection URI for the intended application database |
| `JWT_SECRET` | Private signing secret |
| `PORT` | Backend port; default `5001` |
| `NODE_ENV` | `development` or explicitly `production` |

Keep credentials outside Git and restrict private configuration files to mode `600`.

Run development services in separate terminals:

```sh
npm run dev --prefix backend
npm start --prefix frontend
```

Open http://localhost:3000. The development frontend proxies API requests to `127.0.0.1:5001`.

## Architecture

| Layer | Responsibility |
| --- | --- |
| React frontend | Catalogue, account screens, Seller products and Buyer/Seller requests |
| Express backend | Validation, authentication, permissions and workflow rules |
| MongoDB / Mongoose | Users, Products and Orders |

Production uses one Express origin for the built frontend and `/api` routes. The server resolves `backend/.env` and `frontend/build` relative to its own directory; existing process environment takes precedence. Startup connects to MongoDB and initializes models before accepting requests.

Buyer pages include `/products`, `/products/:id/request`, `/orders` and `/saved-products`. Seller pages include `/seller/products`, `/seller/products/new` and `/seller/orders`. Both roles can use `/profile` and `/notifications`, and read their related `/orders/:id` records. API permissions are enforced independently of frontend navigation.

See the [API reference](docs/api.md) for routes, request fields, permissions and error rules.

## Production

Build the frontend, then start the backend with explicit production mode. This local example uses port `5002`:

```sh
npm run build --prefix frontend
NODE_ENV=production PORT=5002 npm start --prefix backend
```

Open http://localhost:5002. Production does not require a React development server. Root `npm start` starts development services and is not the production entry point.

Deployment URL: http://16.179.36.22:5001/products. Availability depends on the university instance and approved network access.

Release: `v1.0.1`.

`GET /api/health` returns `200` while the database driver is connected and `503` otherwise. A healthy response alone does not verify a complete user workflow. Unknown API paths return JSON `404`; private server files are not served.

## Tests

```sh
npm test --prefix backend
CI=true npm test --prefix frontend -- --watchAll=false --runInBand
```

A2 integration tests use a dedicated `hm_a2_test` MongoDB database; CI starts a temporary one automatically. To run them locally against your own test database:

```sh
export RUN_A2_DB_TESTS=1
export A2_TEST_MONGO_URI=mongodb://127.0.0.1:27017/hm_a2_test
export A2_TEST_JWT_SECRET="$(node -e 'process.stdout.write(require("crypto").randomBytes(32).toString("hex"))')"
npm run test:a2:integration --prefix backend
```

The A1 database integration checks require separate test configuration and explicit opt-in. Optional browser and Postman checks also require their local tools and inputs; these are not production dependencies.

## Known limitations

Order notifications are best effort: the Order is saved first, then the notification is attempted in the same request. A notification failure does not undo the Order and is not retried or backfilled. A process crash after the Order write can also leave a missing notification. The Order page remains the source of truth. Refresh only reads stored notifications.


- Requests do not take payment or reserve inventory. Cancellation, refunds and reopening are not implemented.
- There is no server-side JWT revocation or general version protocol for concurrent Product edits.
- Order creation is not serialized with an overlapping Product update or archive.
- A failed response may follow a committed write. Read back the latest state before repeating a submission; the UI does not automatically retry uncertain writes.
- Accounts without a valid persisted Buyer/Seller role require correction before use.

## Source and assistance

The application extends the [course authentication starter](https://github.com/nahaQUT/sampleapp_IFQ636), including its React/Express/Mongoose scaffold and bcrypt/JWT authentication. Development, testing and documentation have involved generative-tool assistance. Required coursework disclosures are maintained separately.
