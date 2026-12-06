# Dia.Beauty REST API

Base URL (production): `https://vitamin-store.onrender.com/api`
Base URL (local): `http://localhost:3000/api`

The frontend and the API are served by the same Express server, so the browser calls the API on the same origin.
All request and response bodies are JSON (`Content-Type: application/json`). Request bodies are limited to 10 KB.

## Conventions

### Authentication

Protected endpoints need a JSON Web Token in the `Authorization` header:

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

The token is returned by `POST /auth/login`. It is signed with HS256, contains only the user id and role
(`{ "id": 240, "role": "customer" }`), and expires after `JWT_EXPIRES_IN` (1 hour by default).
The server keeps no session: every request is authenticated from its token alone.

| Marker | Meaning |
|---|---|
| Public | no token needed |
| User | any signed-in user (customer or admin) |
| Admin | a token whose role is `admin` |

### Language

Product and category texts exist in Uzbek (default) and English. The language is chosen from the
`Accept-Language` request header (`en`, `en-US,en;q=0.9`, `uz`, ...); `?lang=en` or `?lang=uz` overrides it.
Missing English fields fall back to Uzbek. Responses that depend on the language carry `Vary: Accept-Language`.

### Response shape

Success:

```json
{ "status": "success", "data": { } }
```

Lists that are paginated add:

```json
"pagination": { "page": 1, "limit": 12, "total": 25, "totalPages": 3 }
```

Error (the same shape everywhere):

```json
{ "status": "error", "message": "Validation failed",
  "errors": [ { "field": "email", "message": "A valid email is required" } ] }
```

`errors` is present only for validation and business-rule errors. Server errors (500) never include
internal details; they are logged on the server only.

### Status codes used

| Code | When |
|---|---|
| 200 OK | successful read, update or delete |
| 201 Created | a user, product, category, card, order or message was created |
| 400 Bad Request | validation failed, invalid JSON, invalid id |
| 401 Unauthorized | no token, invalid or expired token, wrong login |
| 402 Payment Required | no payment card, or the card balance is lower than the order total |
| 403 Forbidden | signed in, but not allowed (customer calling an admin endpoint) |
| 404 Not Found | the record does not exist, or belongs to another user |
| 409 Conflict | duplicate username/email/category, not enough stock, an order status that cannot change |
| 413 Payload Too Large | request body over 10 KB |
| 429 Too Many Requests | rate limit reached |
| 500 Internal Server Error | unexpected error |

### Rate limits (per IP, 15-minute window)

| Scope | Limit |
|---|---|
| All `/api` requests | 300 |
| `POST /auth/login`, `POST /auth/register` | 20 |
| `POST /contact` | 5 |

Responses include `RateLimit` and `RateLimit-Policy` headers (IETF draft 7).

---

## Health

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/health` | Public | `{"status":"ok"}`; used to check that the server is up |
| GET | `/db-health` | Public | runs `SELECT NOW()`; `{"status":"connected","serverTime":"..."}` |

---

## Authentication and profile

### `POST /auth/register` — Public

Creates a customer account.

| Field | Rules |
|---|---|
| `full_name` | required, max 100 |
| `username` | required, 3–30 characters: letters, digits, `_`, `.`; stored in lower case; unique |
| `email` | required, valid email; unique |
| `phone` | required, `+998XXXXXXXXX` (spaces and dashes are removed first) |
| `password` | required, at least 8 characters with at least one letter and one digit; stored as a bcrypt hash |

```http
POST /api/auth/register
Content-Type: application/json

{ "full_name": "Malika Karimova", "username": "malika", "email": "malika@example.com",
  "phone": "+998901234567", "password": "Malika2026" }
```

`201 Created`

```json
{ "status": "success", "message": "Registration successful",
  "user": { "id": 240, "full_name": "Malika Karimova", "username": "malika", "email": "malika@example.com",
            "phone": "+998901234567", "role": "customer", "created_at": "2026-12-06T10:15:46.643Z" } }
```

Errors: `400` validation (every failing field is listed), `409` username or email already used.

### `POST /auth/login` — Public

```json
{ "username": "malika", "password": "Malika2026" }
```

The username is case-insensitive. Signing in with the email address is not accepted.

`200 OK`

```json
{ "status": "success", "message": "Login successful", "token": "eyJhbGciOi...",
  "user": { "id": 240, "full_name": "Malika Karimova", "username": "malika", "role": "customer" } }
```

Errors: `400` missing field, `401` `"Invalid username or password"`. The message is the same whether the username
or the password is wrong, and an unknown username still runs a bcrypt comparison, so usernames cannot be
discovered from the reply or from its timing.

### `GET /auth/me` — User

Returns the signed-in user, including the saved delivery address
(`default_region`, `default_city`, `default_address`).

### `PATCH /auth/me` — User

Partial update; only the fields sent are changed. An empty string clears an address field.

| Field | Rules |
|---|---|
| `full_name` | max 100 |
| `phone` | `+998XXXXXXXXX` |
| `default_region` | max 60 |
| `default_city` | max 80 |
| `default_address` | max 250 |

Returns `200` with the updated `user`.

---

## Catalogue

### `GET /products` — Public

Active products, paginated.

| Query | Description |
|---|---|
| `page`, `limit` | page number (≥ 1) and size (1–50, default 12) |
| `search` | text in the name, brand or category (max 100) |
| `category` | one or more category slugs, comma separated: `skincare,makeup` |
| `category_id` | a category id |
| `brand` | one or more brands, comma separated |
| `origin_country` | `USA` or `Korea` |
| `min_price`, `max_price` | price range in UZS |
| `in_stock`, `on_sale`, `bestseller`, `is_new` | `true` to filter |
| `sort` | `newest` (default), `popular`, `price_asc`, `price_desc`, `name` |
| `lang` | `uz` or `en` (overrides `Accept-Language`) |

```http
GET /api/products?category=vitamins&limit=1&sort=price_asc
Accept-Language: en
```

`200 OK`

```json
{ "status": "success",
  "data": [ { "id": 23, "category_id": 6, "category_name": "Vitamins", "category_slug": "vitamins",
              "name": "Zinc 50 mg", "brand": "NOW Foods", "price": 51000, "compare_at_price": null,
              "stock_quantity": 10, "origin_country": "USA", "image_url": "https://...",
              "is_active": true, "is_bestseller": false, "is_new": false,
              "description": "Zinc gluconate. An essential mineral for immunity, skin and hair.",
              "benefits": "...", "usage_instructions": "...", "storage_conditions": "...",
              "shelf_life": "The expiry date is printed on the package", "volume": "100 tablets",
              "created_at": "2026-12-03T06:54:19.144Z" } ],
  "pagination": { "page": 1, "limit": 1, "total": 25, "totalPages": 25 } }
```

A product is "on sale" when `compare_at_price` (the old price) is set; it is always higher than `price`.

### `GET /products/:id` — Public

One active product in the requested language. `404` if it does not exist or is archived.

### `GET /products/brands?category=vitamins` — Public

Brands with the number of active products, for the brand filter:
`[{ "name": "NOW Foods", "product_count": 10 }, ...]`

### `POST /products` — Admin

| Field | Rules |
|---|---|
| `name` | required, max 200 |
| `category_id` | required, an existing category |
| `price` | required, number ≥ 0 (UZS) |
| `compare_at_price` | optional, must be greater than `price` |
| `stock_quantity` | integer ≥ 0, default 0 |
| `brand` | max 100 |
| `origin_country` | `USA` or `Korea` |
| `image_url` | `https://...` link or a `/assets/images/...` path, max 500 |
| `description` | max 5000 |
| `benefits`, `usage_instructions`, `storage_conditions` | max 3000 each |
| `shelf_life` | max 200 |
| `volume` | max 60 |
| `is_active`, `is_bestseller`, `is_new` | booleans |
| `translations` | optional: `{ "en": { "description", "benefits", "usage_instructions", "storage_conditions", "shelf_life", "volume" } }` |

Returns `201` with the product (Uzbek originals) and its `translations`.

### `PUT /products/:id` — Admin

Partial update with the same fields; only the fields sent change. Sending only `translations` updates the
English texts. Clearing every English field deletes the translation row. Returns `200`.

### `DELETE /products/:id` — Admin

Deletes the product. If the product appears in any order it is **archived** instead
(`is_active = false`), so order history stays complete:

```json
{ "status": "success", "archived": true,
  "message": "Product has order history, so it was archived instead of deleted" }
```

### Categories

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/categories` | Public | flat list with `product_count`; `?tree=true` nests subcategories under `children` |
| GET | `/categories/:id` | Public | one category |
| POST | `/categories` | Admin | `{ name, description?, slug?, parent_id?, sort_order? }` → `201`; `409` duplicate name or slug |
| PUT | `/categories/:id` | Admin | same fields → `200` |
| DELETE | `/categories/:id` | Admin | `409` while products or subcategories still use it |

Only two levels are allowed (a parent must itself be top-level).

---

## Payment cards — User

Cards are simulated: the user types a balance. The server checks the number with the Luhn algorithm and the
card prefix, stores **only the last 4 digits**, and never stores the CVV.

| Method | Path | Description |
|---|---|---|
| GET | `/cards` | the user's cards |
| POST | `/cards` | add a card (max 5 per user) |
| PATCH | `/cards/:id/top-up` | `{ "amount": 500000 }` (1 000 – 1 000 000 000) |
| DELETE | `/cards/:id` | remove a card; past orders keep their record |

`POST /cards` body:

| Field | Rules |
|---|---|
| `card_number` | 16 digits (spaces allowed), Uzcard 8600/5614, Humo 9860, Visa 4, Mastercard 51–55/2221–2720, valid Luhn checksum |
| `holder_name` | Latin letters, max 100 |
| `expiry` | `MM/YY`, not in the past, at most 15 years ahead |
| `cvv` | 3 digits, required for Visa and Mastercard only; checked, then discarded |
| `balance` | 0 – 1 000 000 000 |

`201 Created`

```json
{ "status": "success", "data": { "id": 68, "holder_name": "MALIKA K", "card_type": "Uzcard", "last4": "0007",
  "expiry_month": 12, "expiry_year": 2029, "balance": 2000000, "created_at": "2026-12-06T10:15:47.007Z" } }
```

A card belonging to another user returns `404` (the API does not reveal that it exists).

---

## Orders

### `POST /orders` — User

Places an order and pays with one of the user's cards. In one database transaction the server reads the
current prices from the database (prices sent by the client are ignored), checks and reduces stock with
row locks, charges the card and stores the order. If any step fails, nothing is saved.

| Field | Rules |
|---|---|
| `items` | 1–50 items: `{ "product_id": 30, "quantity": 1 }`, quantity 1–100 |
| `shipping_address` | required, max 500 |
| `contact_phone` | required, phone number |
| `region`, `city`, `notes` | optional (60 / 80 / 500) |
| `card_id` | the card to pay with; if omitted, the user's newest card is used |

```http
POST /api/orders
Authorization: Bearer eyJhbGciOi...
Content-Type: application/json

{ "items": [ { "product_id": 30, "quantity": 1 } ], "region": "Toshkent shahri", "city": "Chilonzor",
  "shipping_address": "Bunyodkor 12", "contact_phone": "+998901234567", "card_id": 68 }
```

`201 Created`

```json
{ "status": "success", "message": "Order placed",
  "data": { "id": 69, "status": "pending", "total_amount": 387000, "region": "Toshkent shahri", "city": "Chilonzor",
            "shipping_address": "Bunyodkor 12", "contact_phone": "+998901234567", "card_id": 68,
            "payment_card": { "id": 68, "card_type": "Uzcard", "last4": "0007" },
            "items": [ { "product_id": 30, "product_name": "Omega-3 EPA & DHA Triple Strength 950 mg",
                         "quantity": 1, "unit_price": 387000, "line_total": 387000 } ] } }
```

Errors:

| Code | Example |
|---|---|
| `400` | `items` missing, quantity out of range, invalid phone |
| `402` | `"Add a payment card before ordering"`, or `"Insufficient card balance"` with `errors: [{ "field": "card_id", "message": "Card balance is 1613000, order total is 1935000" }]` |
| `409` | `"Some items cannot be ordered"` with one entry per product that is inactive or out of stock |

### Other order endpoints

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/orders` | User | the user's orders with items, newest first, paginated (10 per page) |
| GET | `/orders/:id` | User | one order; another user's order returns `404` |
| PATCH | `/orders/:id/cancel` | User | cancel an own `pending` order; stock and money are returned |
| PATCH | `/orders/:id/status` | Admin | `{ "status": "confirmed" }` |

Order status flow (enforced by the server; anything else returns `409`):

```
pending ──► confirmed ──► shipped ──► delivered
   │            │
   └────────────┴──► cancelled   (stock returned, card refunded)
```

Shown to customers as: pending = Received, confirmed = Processing, shipped = Out for delivery,
delivered = Delivered, cancelled = Cancelled.

---

## Wishlist — User

| Method | Path | Description |
|---|---|---|
| GET | `/wishlist` | saved products |
| PUT | `/wishlist/:productId` | save a product (idempotent; saving twice is not an error) |
| DELETE | `/wishlist/:productId` | remove it |

---

## Site settings and contact form

| Method | Path | Access | Description |
|---|---|---|---|
| GET | `/settings` | Public | contacts and site texts: `telegram_username`, `telegram_channel`, `instagram`, `phone`, `email`, `address`, `working_hours`, `announcement`, `delivery_info`, `return_policy`, and the English versions `address_en`, `working_hours_en`, `announcement_en`, `delivery_info_en`, `return_policy_en` |
| PUT | `/admin/settings` | Admin | any subset of the keys above; unknown keys are rejected (`400`) |
| POST | `/contact` | Public | `{ "name", "contact", "message" }` (message 5–2000 characters) → `201`; limited to 5 per 15 minutes |

---

## Admin

All `/admin` endpoints require an admin token (`401` without a token, `403` for a customer).

| Method | Path | Description |
|---|---|---|
| GET | `/admin/stats` | revenue, order counts by status, active products, customers, low-stock list, top 5 products |
| GET | `/admin/products` | every product including archived ones; same filters as `GET /products` |
| GET | `/admin/products/:id` | one product (also archived) with Uzbek originals and `translations` |
| GET | `/admin/orders` | all orders with customer name, username and email; `?status=` filter; paginated |
| GET | `/admin/messages` | contact-form messages, newest first |
| PATCH | `/admin/messages/:id/read` | mark as read |
| DELETE | `/admin/messages/:id` | delete a message |
| PUT | `/admin/settings` | see above |

`GET /admin/stats` example:

```json
{ "status": "success", "data": {
    "total_revenue": 757011, "total_orders": 4,
    "orders_by_status": { "pending": 3, "confirmed": 1, "cancelled": 1 },
    "active_products": 64, "total_customers": 5,
    "low_stock_threshold": 5, "low_stock": [ { "id": 85, "name": "...", "stock_quantity": 2 } ],
    "top_products": [ { "id": 69, "name": "Glow Serum: Propolis + Niacinamide", "units_sold": 2, "revenue": 370000 } ] } }
```
