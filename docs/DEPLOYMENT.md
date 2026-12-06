# Deployment and server configuration

Live site: **https://vitamin-store.onrender.com** (Render web service, free plan) with the database on
**Neon** (serverless PostgreSQL, AWS eu-central-1).

## Architecture

```
 Browser ──HTTPS (TLS 1.2/1.3, port 443)──► Render edge / load balancer ──HTTP──► Node.js process (Express)
   │                                          (TLS termination,                    PORT set by Render
   │                                           HTTP→HTTPS redirect,                  │
   │                                           X-Forwarded-For)                      ├─ /api/*  REST API (JSON)
   │                                                                                 ├─ /vendor/bootstrap
   │                                                                                 └─ /*      client/ static files
   │                                                                                     │
   └─ runs the frontend (HTML/CSS/JS) and stores                                         ▼ TLS (verify-full)
      the JWT, bag and wishlist in localStorage                               Neon PostgreSQL (port 5432)
```

One Express server serves both the API and the frontend, so the browser always talks to a single origin
(`https://vitamin-store.onrender.com`). This removes the need for CORS in normal use and lets the
Content-Security-Policy allow only `'self'`.

## Render configuration

The service is described in [`render.yaml`](../render.yaml) (Render Blueprint). The live service was set up in
the Render dashboard with the same values:

| Setting | Value | Why |
|---|---|---|
| Runtime | Node | Express application |
| Root directory | `server` | `package.json` is in `server/`; the code reads the frontend from `../client` |
| Build command | `npm ci --omit=dev` | installs exactly the versions in `package-lock.json`, without test tools |
| Start command | `npm start` → `node src/index.js` | no build step; plain Node process |
| Health check | `/api/health` | Render switches traffic to a new deploy only when it answers, and watches it afterwards |
| Auto-deploy | on commit to `main` | every `git push` builds and deploys a new version |
| Plan | free | sleeps after 15 minutes without traffic (cold start up to ~50 s) |

### Environment variables and secrets

| Variable | Where it is set | Notes |
|---|---|---|
| `NODE_ENV` | `production` | turns on HSTS-friendly CSP (`upgrade-insecure-requests`), longer cache for images, no debug detail in errors |
| `DATABASE_URL` | Render dashboard (secret) | Neon connection string with `sslmode=verify-full` |
| `JWT_SECRET` | Render dashboard (secret) | ≥ 32 random characters; the server warns at start-up if it is shorter |
| `JWT_EXPIRES_IN` | `1h` | token lifetime |
| `CORS_ORIGINS` | empty | same-origin only |
| `PORT` | set by Render | the app listens on `process.env.PORT` |

Secrets are never in the repository:

- `server/.env` is listed in `.gitignore`; only `server/.env.example` (no real values) is committed.
- On Render the values live in the encrypted Environment settings.
- `src/index.js` stops at start-up with a clear message if `DATABASE_URL` or `JWT_SECRET` is missing
  ("fail fast"), instead of failing later on the first request.
- The test suite refuses to run unless `TEST_DATABASE_URL` is set and differs from `DATABASE_URL`, so tests can
  never empty the real database.

### Port binding and process start-up

`src/index.js` loads `.env` (locally), checks the required variables, builds the Express app and calls
`app.listen(process.env.PORT || 3000)`. After the server is listening it checks that the database schema is
current and prints a warning if `npm run db:init` has not been run. Render routes traffic to the service only
once the port is open and `/api/health` answers.

### TLS termination, routing and the reverse proxy

Render terminates TLS at its edge with a managed certificate for `*.onrender.com`, redirects plain HTTP to
HTTPS, and forwards the request to the Node process over Render's private network, adding
`X-Forwarded-For` and `X-Forwarded-Proto`. Because there is exactly one proxy in front of the app,
`app.set('trust proxy', 1)` is set: Express then takes the client IP from `X-Forwarded-For`, which the rate
limiter needs (otherwise every visitor would share the proxy's IP and one limit).

Routing inside the app:

1. `/api/...` → Express routers (JSON). Unknown `/api` paths return a JSON 404, never the HTML page.
2. `/vendor/bootstrap/...` → Bootstrap from `node_modules` (no CDN, so the CSP can stay `'self'`).
3. everything else → static files from `client/`. The frontend uses hash routes (`#/shop`), so the server
   never needs a catch-all rewrite.

### Database connection

`src/config/db.js` creates one `pg.Pool` (max 10 connections, 30 s idle timeout, 20 s connect timeout so that
a sleeping Neon compute can wake up). TLS is on whenever the host is not `localhost`, with
`rejectUnauthorized: true`, so the server checks Neon's certificate and the connection cannot be
intercepted. The seed script retries the first connection three times while Neon wakes up.

Schema changes are applied with `npm run db:init` (idempotent `schema.sql`) and data with `npm run seed`, run
from a developer machine against the production `DATABASE_URL`.

## Server-level security configuration

All of it is in [`server/src/app.js`](../server/src/app.js):

| Measure | Configuration | Protects against |
|---|---|---|
| Security headers (helmet) | `Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: https:; object-src 'none'; frame-ancestors 'none'; upgrade-insecure-requests`; `Strict-Transport-Security: max-age=31536000; includeSubDomains`; `X-Content-Type-Options: nosniff`; `X-Frame-Options: SAMEORIGIN`; `Referrer-Policy: no-referrer`; `Cross-Origin-Opener-Policy: same-origin` | XSS (no inline or third-party scripts can run), clickjacking, MIME sniffing, protocol downgrade |
| `X-Powered-By` removed | `app.disable('x-powered-by')` | revealing the framework |
| CORS | only origins listed in `CORS_ORIGINS` (default none); requests without an `Origin` header (same origin, curl) allowed; methods and headers limited | other websites reading the API with a visitor's browser |
| Body size limit | `express.json({ limit: '10kb' })` → `413` | large-payload denial of service |
| Rate limiting | 300 requests / 15 min per IP on `/api`; 20 on login and register; 5 on the contact form | brute-force password guessing, spam, scraping |
| Input validation | express-validator on every body, query and id | malformed and malicious input |
| Error handler | one JSON shape; 500 errors show no stack or SQL | information disclosure |
| Caching | HTML/JS/CSS `no-cache` (revalidated with ETag); images 1 day | users running stale code after a deploy |

These headers can be seen in the browser: DevTools → Network → select the document → Response Headers.

## Comparison: self-managed server with Nginx and PM2

The same application could run on a virtual server (for example Ubuntu on a VPS). Example files are in
[`docs/deployment/`](deployment/): [`nginx.conf`](deployment/nginx.conf) and
[`ecosystem.config.js`](deployment/ecosystem.config.js). The steps that Render does for us would then be manual:

| Concern | Render (used) | Self-managed (Nginx + PM2) |
|---|---|---|
| TLS certificate | automatic, renewed by Render | `certbot` (Let's Encrypt), renewal timer, `ssl_certificate` in Nginx |
| HTTP → HTTPS | automatic | `return 301 https://...` server block on port 80 |
| Reverse proxy | Render edge | Nginx `proxy_pass http://127.0.0.1:3000` with `X-Forwarded-*` headers |
| Static files | served by Express | served directly by Nginx (`root /srv/dia-beauty/client`), faster |
| Process start and restart | Render starts `npm start`, restarts on crash | PM2 (`pm2 start`, cluster mode, `pm2 startup` for reboots) |
| Firewall | managed by Render | `ufw allow 22,80,443/tcp`, `ufw deny 3000`; SSH keys only |
| Deploys | `git push` | `git pull && npm ci && pm2 reload dia-beauty`, or a CI pipeline |
| OS updates, monitoring, logs | Render | the owner: `unattended-upgrades`, log rotation, uptime checks |
| Secrets | dashboard environment | `.env` with `chmod 600`, owned by a non-root service user |
| Cost | free (with cold starts) | ~5 USD/month VPS, always on |

With PM2 in cluster mode the in-memory rate-limit counters would be per process; a shared store (Redis) or
Nginx `limit_req` (as in the example) would be needed for one limit across processes.

**Why Render was chosen:** it removes the manual operations above (certificates, proxy, firewall, process
supervision, OS patching) that are easy to misconfigure, deploys from Git in under a minute, and is free.
For this project's traffic the trade-offs are acceptable: cold starts after inactivity, and less control
over the proxy and TLS settings. A real shop with steady traffic would move to a paid always-on instance, or
to a VPS with the configuration above when finer control or lower cost at scale matters more than convenience.

## Deploying a new version

1. Run the tests locally: `cd server && npm test`.
2. If `schema.sql` changed: `npm run db:init` (and `npm run seed` if the catalogue changed) with the
   production `DATABASE_URL` in `.env`.
3. `git push` to `main` → Render builds and deploys; follow it under **Deploys**.
4. Check `https://vitamin-store.onrender.com/api/health` and `/api/db-health`.

## Evidence

Screenshots of the platform configuration are in [`evidence/`](../evidence/): Render dashboard, environment
variables (values hidden), the deployed health check and the Neon dashboard.
