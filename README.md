# Dia.Beauty — online store for US vitamins and Korean beauty

A full-stack e-commerce web application for a small Uzbek business that sells vitamins and supplements from
the USA (NOW Foods, Solgar, Solaray) and Korean skincare and makeup. Customers browse the catalogue, register,
add a payment card, place orders and follow their delivery; the owner manages products, orders, messages and
site texts in an admin panel. Prices are in Uzbek so‘m (UZS); the interface is available in Uzbek and English.

**Live application:** https://vitamin-store.onrender.com
(free Render instance: the first request after 15 minutes of inactivity can take up to a minute while the server wakes up)

Coursework for module UDE5007CM Web Development.

## Features

**Customers**
- Registration and sign-in with username and password (JWT), "remember me"
- Catalogue in three sections (Skincare, Vitamins, Makeup) with search, brand chips, price range,
  availability, sale, bestseller and new-arrival filters, sorting and pagination
- Product pages with usage, benefits, storage and shelf life; wishlist; bag drawer and bag page
- Checkout: delivery to any region of Uzbekistan, saved default address with "Change address",
  payment from a saved card (Luhn-checked; only the last 4 digits are stored), balance top-up
- Order history with statuses Received → Processing → Out for delivery → Delivered, and cancellation with refund
- Profile, payment methods, Contact form, FAQ, delivery, returns, privacy and terms pages
- Uzbek and English (UZ | EN switch; product texts come from the API in the chosen language)

**Administrator** (`#/admin`)
- Dashboard: revenue, orders by status, best sellers, low stock, latest orders
- Product CRUD with image link and preview, sale price, stock, bestseller/new flags, English texts;
  products that were ever ordered are archived instead of deleted
- Order management with the allowed status transitions only
- Contact messages (mark as read, delete) and site settings (contacts, announcement bar, delivery and return texts in both languages)

## Technology

| Layer | Choice |
|---|---|
| Frontend | HTML5, CSS3, Bootstrap 5.3, vanilla JavaScript (ES modules, hash router), no build step |
| Backend | Node.js 18+ (tested on 22), Express 5, REST API |
| Database | PostgreSQL 16 (Neon in production), `pg` with parameterised queries |
| Security | bcrypt password hashing, JWT (HS256), express-validator, helmet (CSP, HSTS, …), CORS whitelist, express-rate-limit, 10 KB body limit |
| Tests | Jest + Supertest (106 integration tests against a separate test database) |
| Hosting | Render web service (Node) + Neon serverless PostgreSQL, HTTPS |

## Repository structure

```
Vitamin_store/
├── client/                  frontend, served as static files by Express
│   ├── index.html           single page shell (header, drawers, SVG icons)
│   ├── css/                 style.css (design tokens), components.css, pages.css, responsive.css
│   ├── js/
│   │   ├── main.js          start-up: loads shared data, registers routes
│   │   ├── router.js        hash router (#/shop?category=skincare)
│   │   ├── api.js           fetch wrapper: JWT, Accept-Language, errors, session
│   │   ├── store.js         bag and wishlist in localStorage
│   │   ├── components/      header, footer, product card, bag drawer, card form, toast
│   │   ├── pages/           one module per page (home, shop, product, checkout, account, admin, …)
│   │   ├── i18n/            uz.js, en.js dictionaries, legal texts, regions
│   │   └── utils/           escaping, formatting, storage helpers
│   └── assets/              images, logos, self-hosted fonts
├── server/
│   ├── src/
│   │   ├── index.js         reads .env, checks config, starts the HTTP server
│   │   ├── app.js           Express app: security middleware, routes, static files, errors
│   │   ├── config/db.js     PostgreSQL connection pool (TLS for Neon)
│   │   ├── routes/          URL → middleware → controller
│   │   ├── controllers/     request handling and SQL
│   │   ├── middleware/      auth (JWT, roles), validation rules, error handler
│   │   ├── utils/           HttpError, pagination, language negotiation
│   │   └── db/              schema.sql, init.js, seed.js, starter catalogue (uz + en)
│   ├── tests/               Jest + Supertest integration tests
│   └── .env.example         every environment variable, documented
├── docs/                    API, database (ER diagram), user guide, testing, deployment
├── evidence/                screenshots of the deployment
└── render.yaml              Render blueprint (build, start, health check, env vars)
```

## Installation guide (local)

### 1. Requirements

- Node.js 18 or newer and npm (`node -v`)
- Git
- A PostgreSQL database: either a free [Neon](https://neon.tech) project or PostgreSQL installed locally
- A **second, empty** database for the automated tests (a Neon branch or a local database)

### 2. Get the code and install dependencies

```bash
git clone https://github.com/fotimanurmaxatova/Vitamin_store.git
cd Vitamin_store/server
npm install
```

### 3. Configure environment variables

Copy the example file and fill it in:

```bash
cp .env.example .env          # Windows: copy .env.example .env
```

| Variable | Example | Notes |
|---|---|---|
| `PORT` | `3000` | port the server listens on |
| `NODE_ENV` | `development` | `production` on the server |
| `DATABASE_URL` | `postgresql://user:pass@host/db?sslmode=verify-full` | Neon connection string; for local PostgreSQL also set `DATABASE_SSL=false` |
| `JWT_SECRET` | 96 random hex characters | generate: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `1h` | token lifetime |
| `CORS_ORIGINS` | *(empty)* | extra allowed origins; empty = same origin only |
| `ADMIN_USERNAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | `admin`, `admin@example.com`, a strong password | used by `npm run seed` to create the admin account |
| `TEST_DATABASE_URL` | another database | used only by `npm test`; must differ from `DATABASE_URL` |

`.env` is listed in `.gitignore` and must never be committed.

### 4. Create the tables and the starter catalogue

```bash
npm run db:init     # applies src/db/schema.sql (safe to run again; upgrades an older database)
npm run seed        # 3 categories, 64 products in Uzbek and English, settings, the admin account
```

### 5. Start the application

```bash
npm run dev         # restarts on file changes; or: npm start
```

Open http://localhost:3000. The API is under http://localhost:3000/api (try `/api/health`).
Sign in with `ADMIN_USERNAME` / `ADMIN_PASSWORD` to open the admin panel.

Test cards (any future expiry date, any holder name in Latin letters, any balance):

| Type | Number | CVV |
|---|---|---|
| Uzcard | 8600 0000 0000 0007 | not needed |
| Visa | 4242 4242 4242 4242 | any 3 digits |

### 6. Run the tests

```bash
npm test
```

The tests empty and refill the database in `TEST_DATABASE_URL` only; they refuse to run if it is missing or
equal to `DATABASE_URL`.

### Troubleshooting

| Message | Fix |
|---|---|
| `Missing required environment variables` | `.env` is missing or `DATABASE_URL`/`JWT_SECRET` is empty |
| `The database schema is out of date` | run `npm run db:init`, then `npm run seed` |
| `Database not reachable yet … retrying` | Neon is waking from sleep; the seed retries by itself |
| Old page after an update | press Ctrl+F5 once |

## Deployment

The live site runs on Render (web service) with the database on Neon. `render.yaml` describes the service;
every push to `main` triggers a new deploy. After a schema change, run `npm run db:init` and `npm run seed`
against the production database. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) for the full set-up, the
security configuration, and the equivalent self-managed Nginx + PM2 configuration.

## Documentation

- [API documentation](docs/API.md) — every endpoint with request and response examples
- [Database design](docs/DATABASE.md) — ER diagram, normalisation, constraints, SQL injection protection
- [User guide](docs/USER_GUIDE.md) — how customers and the administrator use the site
- [Testing](docs/TESTING.md) — test plan, test cases and results
- [Deployment](docs/DEPLOYMENT.md) — Render + Neon configuration and the Nginx comparison

## Credits

Product names, photos and prices belong to their brands and were taken from the brands' official stores and
iHerb/Vitacost for this academic project; prices were converted to UZS at the Central Bank of Uzbekistan rate
of 3 December 2026. The looping product films (Glad2Glow on the Shop page, Plantifique PDRN on the Home page,
Medicube in the Makeup tile, Skinsens on the FAQ page) and the About-page collage photos (Medicube, Arencia, Anua)
were found on Pinterest and are used here only as illustration for this academic project. The peach serum image in the
Home "drops" band is an AI campaign by Susanne Beaues (@ssuzilife). The home hero photos (Anua, SKIN1004, Beauty of Joseon,
AXIS-Y and the capsule portrait) were also found on Pinterest and are used only as illustration. Fonts: Bodoni Moda and Jost (SIL Open Font License, see `client/assets/fonts`).
