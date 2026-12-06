# Database design

PostgreSQL 16 on Neon (production) or a local server (development). The schema lives in
[`server/src/db/schema.sql`](../server/src/db/schema.sql); `npm run db:init` applies it. Every statement is
idempotent (`CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS`), so the same file creates a new database
and upgrades an old one without losing data.

![ER diagram](er-diagram.png)

*Figure 1. ER diagram of the Dia.Beauty database, drawn in draw.io (source file: [`er-diagram.drawio`](er-diagram.drawio)).*

## Tables

| Table | Purpose | Key | Relationships |
|---|---|---|---|
| `users` | customers and admins | `id` | 1–N orders, cards, wishlist items, messages |
| `categories` | shop sections (Skincare, Vitamins, Makeup) | `id` | self-reference `parent_id` (two levels at most); 1–N products |
| `category_translations` | English names of categories | (`category_id`, `lang`) | N–1 categories |
| `products` | the catalogue (Uzbek texts, prices in UZS) | `id` | N–1 category; 1–N order items, wishlist items |
| `product_translations` | English product texts | (`product_id`, `lang`) | N–1 products |
| `payment_cards` | simulated cards (last 4 digits only) | `id` | N–1 user; 1–N orders |
| `orders` | one checkout | `id` | N–1 user, N–1 card (optional); 1–N order items |
| `order_items` | lines of an order | `id`, unique (`order_id`, `product_id`) | N–1 order, N–1 product |
| `wishlist_items` | products a user saved | (`user_id`, `product_id`) | junction table for the M–N users ↔ products |
| `contact_messages` | Contact-page messages | `id` | N–1 user (optional) |
| `site_settings` | admin-editable contacts and texts | `key` | none (key–value store) |

## Normalisation

The schema is in third normal form:

- **1NF.** Every column holds one value. An order's products are rows in `order_items`, not a list in
  `orders`; a user's saved products are rows in `wishlist_items`.
- **2NF.** In the tables with composite keys (`wishlist_items`, `product_translations`,
  `category_translations`) every non-key column depends on the whole key. For example, an English description
  depends on both the product and the language.
- **3NF.** No non-key column depends on another non-key column. The category name is stored once in
  `categories` and joined, not copied into `products`.

Two values are copied **on purpose**, because they must not change later:

- `order_items.unit_price` — the price when the order was placed. Changing a product's price later must
  not change old orders or the revenue report.
- `orders.region`, `city`, `shipping_address`, `contact_phone` — where this order went, even if the user later
  changes the default address saved in `users`.

`orders.total_amount` is derived from the items, but it is stored as the amount actually taken from the card,
inside the same transaction that writes the items.

Translations are kept in separate tables instead of extra columns (`description_en`, ...) or a JSON column.
Adding a language therefore needs no change to `products`, and a missing translation is simply a missing row:
queries use `COALESCE(translation, original)` and fall back to Uzbek.

## Constraints

Rules are enforced by the database itself, not only by the API, so they hold whatever code writes the data.

| Constraint | Rule |
|---|---|
| `users_email_key`, `idx_users_username` | unique email; unique username, case-insensitive (`LOWER(username)`) |
| `users_role_check` | `role IN ('customer', 'admin')` |
| `categories_name_key`, `idx_categories_slug` | unique category name and slug |
| `products_price_check`, `products_stock_check` | `price >= 0`, `stock_quantity >= 0` (stock can never go negative, even under concurrent orders) |
| `products_compare_price_check` | `compare_at_price IS NULL OR compare_at_price > price` |
| `products_origin_check` | `origin_country IN ('USA', 'Korea')` |
| `orders_status_check` | `status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')` |
| `orders_total_check`, `order_items_price_check`, `order_items_quantity_check` | non-negative amounts, `quantity > 0` |
| `order_items_unique_pair` | a product appears once per order |
| `cards_last4_check` | `last4 ~ '^[0-9]{4}$'`: the column cannot hold a full card number |
| `cards_type_check`, `cards_month_check`, `cards_balance_check` | known card type, month 1–12, `balance >= 0` |
| `product_tr_lang_check`, `category_tr_lang_check` | `lang IN ('en')` |

Foreign-key actions:

| Foreign key | On delete | Why |
|---|---|---|
| `orders.user_id`, `order_items.product_id`, `products.category_id` | RESTRICT (default) | order history must stay complete; a product with orders is archived (`is_active = false`) instead |
| `order_items.order_id`, `payment_cards.user_id`, `wishlist_items.*`, `*_translations.*` | CASCADE | these rows have no meaning without their parent |
| `orders.card_id`, `contact_messages.user_id` | SET NULL | removing a card or user keeps the order or message |
| `categories.parent_id` | RESTRICT | a parent category cannot be removed while it has children |

Indexes support the frequent queries: `products(category_id)`, `products(LOWER(brand))`,
`products(origin_country)`, `orders(user_id)`, `order_items(product_id)`, `payment_cards(user_id)`,
`categories(parent_id)`.

## CRUD operations

| Entity | Create | Read | Update | Delete |
|---|---|---|---|---|
| Users | `POST /auth/register` | `GET /auth/me` | `PATCH /auth/me` | — |
| Products | `POST /products` (admin) | `GET /products`, `GET /products/:id` | `PUT /products/:id` (admin) | `DELETE /products/:id` (admin; archives if ordered) |
| Categories | `POST /categories` (admin) | `GET /categories` | `PUT /categories/:id` (admin) | `DELETE /categories/:id` (admin) |
| Cards | `POST /cards` | `GET /cards` | `PATCH /cards/:id/top-up` | `DELETE /cards/:id` |
| Orders | `POST /orders` | `GET /orders`, `GET /admin/orders` | `PATCH /orders/:id/status` (admin), `/cancel` | — (history is kept) |
| Wishlist | `PUT /wishlist/:id` | `GET /wishlist` | — | `DELETE /wishlist/:id` |
| Messages | `POST /contact` | `GET /admin/messages` | `PATCH /admin/messages/:id/read` | `DELETE /admin/messages/:id` |
| Settings | (rows created by the schema) | `GET /settings` | `PUT /admin/settings` | — |

Placing an order is one transaction (`BEGIN … COMMIT`): the product rows and the card row are locked with
`SELECT … FOR UPDATE`, prices are read from the database, stock is reduced, the card is charged and the
order and its items are inserted. Any failure rolls the whole transaction back, so two customers buying the
last item at the same time cannot both succeed, and money is never taken for an order that was not saved.
Cancelling runs the reverse (stock and balance returned) in a transaction as well.

## Protection against SQL injection

- **Parameterised queries everywhere.** Every value from a request is sent separately from the SQL text
  through `node-postgres` placeholders (`$1`, `$2`, …), so it is always treated as data:

  ```js
  await pool.query('SELECT id FROM users WHERE LOWER(username) = $1', [username]);
  ```

- **Dynamic parts come from whitelists.** Where SQL is built from parts, the parts are fixed strings chosen
  by a key, never user text: `sort=price_asc` selects `SORT_SQL.price_asc`; the columns of
  `PUT /products/:id` come from a `FIELDS` list; the language used in a join is the result of `langOf()`,
  which only returns `'uz'` or `'en'`.
- **Search text is escaped for `ILIKE`** (`%`, `_`, `\`) and then passed as a parameter.
- **Input validation first.** `express-validator` checks types, lengths and formats before a controller
  runs; ids must be positive integers.
- **Least data.** The full card number and CVV are never written to the database, and passwords are stored
  only as bcrypt hashes.

The automated tests send injection attempts (for example `?lang=en'; DROP TABLE products;--` and
`' OR '1'='1` as a username) and check that they are rejected or treated as plain text.
