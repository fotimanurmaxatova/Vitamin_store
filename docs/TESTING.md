# Testing

## Test plan

| Item | Approach |
|---|---|
| Scope | REST API (every endpoint), database rules and transactions, security configuration, the browser interface in both languages and on mobile |
| Automated integration tests | Jest + Supertest send real HTTP requests to the Express app, which talks to a real PostgreSQL **test** database (`TEST_DATABASE_URL`). The schema is applied before the run and each file empties the tables first, so tests are repeatable and independent. |
| Browser tests | scripted with Playwright (Chromium) and repeated by hand: complete user journeys, both languages, desktop 1366 px and phone 390 px |
| Security tests | automated cases (injection, tokens, headers, CORS, body size) plus manual checks (stored XSS, rate limiting, HTTPS and headers on the live site) |
| Environments | local: Node 22, PostgreSQL 16; live: Render + Neon |
| Pass criterion | every automated test passes and every manual case gives the expected result |

Run the automated tests with `cd server && npm test`.

## Automated test results

Last run: 6 December 2026 — **106 passed, 0 failed** (about 7 seconds).

| File | Area | Tests | Passed | Failed |
|---|---|---|---|---|
| `auth.test.js` | Authentication and profile | 24 | 24 | 0 |
| `products.test.js` | Catalogue, admin product CRUD, English content | 30 | 30 | 0 |
| `orders.test.js` | Orders, ownership, status workflow, admin | 23 | 23 | 0 |
| `cards.test.js` | Payment cards, wishlist, settings, contact | 21 | 21 | 0 |
| `security.test.js` | Security configuration | 8 | 8 | 0 |
| **Total** | | **106** | **106** | **0** |

What the automated tests cover, by type:

- **Functional:** register, sign in, profile and saved address; catalogue search, filters, sorting and
  pagination; product and category CRUD; placing, reading, cancelling and progressing orders; cards and
  top-ups; wishlist; settings; contact messages; English content negotiation.
- **Validation:** invalid email, short or digit-less password, bad username, non-Uzbek phone, empty items,
  zero quantity, missing address, invalid card number (Luhn), expired card, missing CVV for Visa, negative
  balance, Cyrillic card holder, old price lower than price, unknown query values, unknown settings keys.
- **Business rules and integrity:** total computed on the server (a client price is ignored), stock reduced,
  not enough stock rolls **everything** back, two simultaneous orders for the last item (only one wins),
  status transitions, refund on cancel, archiving instead of deleting ordered products.
- **Security:** passwords stored as bcrypt hashes, role sent by the client ignored (mass assignment), the same
  401 message for unknown user and wrong password, missing/garbage/expired/foreign-secret tokens rejected,
  customer gets 403 on admin routes, users cannot read or use another user's orders and cards (404),
  SQL injection in search, login and `?lang=` treated as text, security headers present and
  `X-Powered-By` hidden, malformed JSON → 400, body over 10 KB → 413, unknown origin gets no CORS header.

The full list of test names is in the [appendix](#appendix-automated-test-cases).

## Manual and browser test cases

| # | Type | Steps | Expected result | Result |
|---|---|---|---|---|
| M1 | Functional | Register a new customer, sign out, sign in again | account created, welcome message, profile shows the data | Pass |
| M2 | Validation | Submit the register form empty, then with a 5-character password and phone `12345` | errors under each field, form not sent | Pass |
| M3 | Functional | Shop → Vitamins → brand chip "Solgar" → sort by price | only Solgar products, cheapest first, address bar updated | Pass |
| M4 | Functional | Add two products to the bag, change quantity, remove one, reload the page | bag updates at once and survives the reload | Pass |
| M5 | Functional | Checkout with a card whose balance is too low → top up → place order | error message, top-up box, then order placed, success page, bag empty | Pass |
| M6 | Functional | Place a first order with "save as usual address" ticked; place a second order | second checkout shows the saved address; "Change address" opens the form | Pass |
| M7 | Functional | Second order to another address without ticking "save" | order goes to the new address, profile keeps the old default | Pass |
| M8 | Functional | Cancel a Received order in My orders | status Cancelled, card balance restored | Pass |
| M9 | Functional (admin) | Admin: create a product with an image link, old price and English text; edit the price; delete it | product appears in the shop with a sale label and in English; then removed | Pass |
| M10 | Functional (admin) | Admin: move an order Received → Processing → Out for delivery → Delivered | customer sees each status; no further change offered | Pass |
| M11 | Functional (admin) | Admin: mark a contact message as read; save settings with an invalid Telegram channel, then a valid one | unread count decreases; clear error, then "Settings saved" | Pass |
| M12 | Internationalisation | Switch UZ → EN on every page (29 pages scanned) | no Uzbek text left in the English interface; prices in UZS, English dates, English product texts | Pass |
| M13 | Responsive | Every page at 390 px wide | no horizontal scrolling; menus and tables usable | Pass (after fix D4) |
| M14 | Security (XSS) | Register with the name `<img src=x onerror=alert(1)><script>alert(2)</script>` and open the profile | the text is displayed literally; no image element, no alert | Pass |
| M15 | Security (rate limit) | Send 21 wrong logins in a row | from the 21st attempt in the window: `429 Too Many Requests` with `Retry-After` | Pass |
| M16 | Security (access) | Customer opens `#/admin` | "This page is for administrators only"; the API answers 403 | Pass |
| M17 | Security (transport) | Open the live site; check the padlock and the response headers in DevTools | HTTPS; CSP, Strict-Transport-Security, X-Frame-Options, nosniff present | Pass locally with `NODE_ENV=production`; screenshot from the live site in the report |
| M18 | Availability | Open `/api/health` and `/api/db-health` on the live site | `{"status":"ok"}` and `{"status":"connected"}` | Pass |

## Defects found and fixed

| # | Defect | How it was found | Cause | Fix |
|---|---|---|---|---|
| D1 | Registration returned "Internal server error" | manual test after updating the code | new code ran against a database that did not have the `username` column yet | idempotent `schema.sql` migrations (`ADD COLUMN IF NOT EXISTS`) and a start-up check that warns when `npm run db:init` has not been run |
| D2 | Some clicks ran twice after visiting a page again (double toasts) | browser test | every visit added another listener to the shared `<main>` element | the router replaces `<main>` with a fresh element on each page change |
| D3 | The checkout "Add card" button submitted the whole order | browser test | a card `<form>` nested inside the delivery `<form>` (invalid HTML) | separate forms; the order button is linked with the `form` attribute |
| D4 | Profile, admin and information pages were wider than a phone screen | automated overflow check at 390 px | grid columns defaulting to `min-content` around a horizontally scrolling menu | `grid-template-columns: minmax(0, 1fr)` and `min-width: 0` |
| D5 | After a deploy, visitors still saw old pages for up to an hour | noticed on the live site | JavaScript was cached for 1 hour | HTML/JS/CSS sent with `Cache-Control: no-cache` and revalidated with ETag |
| D6 | `npm run seed` crashed with `ECONNRESET` | running the seed | the Neon database was asleep; the unhandled connection error stopped Node | the seed retries the connection; connection errors are handled |
| D7 | `npm run seed` failed with a duplicate-username error | running the seed | the admin username had already been registered as a customer | the seed promotes the existing account to admin |
| D8 | Untranslated Uzbek labels in the English interface (screen-reader labels, dates, currency) | automated scan of all pages in English | text written directly in HTML and JavaScript | moved into the dictionaries; dates and currency formatted per language |
| D9 | Revenue figure overflowed its dashboard card | screenshot review | long amount in a narrow column | wider first column, no wrapping |

Each fix was verified by repeating the failing test; D1, D2 and D4 led to the related automated or scripted
checks above.

## Appendix: automated test cases

### `auth.test.js`


**POST /api/auth/register**

- ✅ creates a customer and never returns the password hash
- ✅ stores a bcrypt hash, not the plain password
- ✅ rejects a duplicate email with 409
- ✅ rejects a duplicate username (case-insensitive) with 409
- ✅ rejects invalid email with 400
- ✅ rejects short password with 400
- ✅ rejects password without a number with 400
- ✅ rejects missing full_name with 400
- ✅ rejects username with spaces with 400
- ✅ rejects too short username with 400
- ✅ rejects non-Uzbek phone with 400
- ✅ rejects missing phone with 400
- ✅ ignores a role sent by the client (mass assignment)

**POST /api/auth/login**

- ✅ returns a token for correct username and password
- ✅ username is case-insensitive
- ✅ login by email is not accepted
- ✅ wrong password and unknown username give the same 401 message

**PATCH /api/auth/me**

- ✅ updates name and phone but not role

**Protected routes**

- ✅ GET /api/auth/me without a token returns 401
- ✅ GET /api/auth/me with a garbage token returns 401
- ✅ GET /api/auth/me with a valid token returns the user
- ✅ customer gets 403 on an admin route, admin gets 200

**Saved delivery address**

- ✅ can be saved, read back and cleared
- ✅ too long address is rejected

### `products.test.js`


**Categories**

- ✅ anyone can list categories
- ✅ customer cannot create a category (403), anonymous gets 401
- ✅ duplicate category name returns 409
- ✅ category with products cannot be deleted (409)
- ✅ empty category can be updated and deleted

**Products - read, search, filter, paginate**

- ✅ lists products with pagination metadata
- ✅ searches by name or brand (case-insensitive)
- ✅ filters by category, origin and price range
- ✅ sorts by price
- ✅ rejects invalid query values with 400
- ✅ SQL injection in search is treated as plain text
- ✅ unknown product returns 404, bad id returns 400

**Products - admin CRUD**

- ✅ customer cannot create a product
- ✅ rejects invalid product data with 400
- ✅ unknown category_id returns 400
- ✅ admin can create, update and delete a product

**Dia.Beauty catalog features**

- ✅ a third category level is refused
- ✅ filtering by a parent slug includes products of its children
- ✅ brand, on_sale and bestseller filters work
- ✅ brands endpoint lists brands with counts
- ✅ tree=true nests subcategories
- ✅ compare_at_price lower than price is rejected
- ✅ sort=popular is accepted

**English content (Accept-Language)**

- ✅ English visitors get the translation, Uzbek visitors the original
- ✅ a field without a translation falls back to Uzbek
- ✅ no Accept-Language header means Uzbek
- ✅ admin sees originals and translations, and can update only the English text
- ✅ clearing every English field removes the translation
- ✅ only English translations are accepted
- ✅ an unknown ?lang value is ignored, never put into SQL

### `orders.test.js`


**POST /api/orders**

- ✅ requires authentication
- ✅ creates an order, computes the total on the server and reduces stock
- ✅ ignores a price sent by the client
- ✅ merges duplicate product lines
- ✅ insufficient stock returns 409 and rolls EVERYTHING back
- ✅ unknown product returns 409 with details
- ✅ rejects empty items with 400
- ✅ rejects zero quantity with 400
- ✅ rejects missing address with 400
- ✅ rejects bad phone with 400
- ✅ two simultaneous orders for the last item: only one wins

**Reading orders (ownership)**

- ✅ customer sees only their own orders
- ✅ another customer cannot read someone else's order (404)
- ✅ owner and admin can read the order
- ✅ only admin can list all orders

**Order status workflow**

- ✅ customer cannot change status through the admin endpoint
- ✅ invalid transition returns 409
- ✅ admin moves the order forward
- ✅ customer can cancel a pending order and the stock is restored
- ✅ customer cannot cancel a confirmed order or someone else's order

**Admin dashboard and archiving**

- ✅ stats are available to admin only
- ✅ a product that was ordered is archived, not deleted
- ✅ admin can still open an archived product to edit or restore it

### `cards.test.js`


**Payment cards (simulated)**

- ✅ ordering without any card returns 402
- ✅ adds an Uzcard and stores only the last four digits
- ✅ rejects a number that fails the Luhn check with 400
- ✅ rejects an unsupported card type with 400
- ✅ rejects an expired card with 400
- ✅ rejects a bad expiry format with 400
- ✅ rejects a Visa without CVV with 400
- ✅ rejects a negative balance with 400
- ✅ rejects a Cyrillic holder name with 400
- ✅ an order is paid from the chosen card and refunded on cancel
- ✅ insufficient balance returns 402 and changes nothing
- ✅ another customer cannot use, top up or delete my card
- ✅ top-up adds to the balance

**Wishlist**

- ✅ add is idempotent, list returns the product, delete removes it
- ✅ unknown product returns 404

**Site settings**

- ✅ public GET returns the whitelisted keys
- ✅ only an admin can update, and "@" is stripped
- ✅ unknown keys are rejected

**Contact messages**

- ✅ anyone can send a message; only an admin can read it
- ✅ empty message is rejected

**Multiple category slugs**

- ✅ category=a,b is accepted

### `security.test.js`


**Security configuration**

- ✅ sends security headers and hides X-Powered-By
- ✅ malformed JSON returns 400 with the standard error shape
- ✅ a body larger than 10kb is rejected with 413
- ✅ unknown API routes return a JSON 404
- ✅ SQL injection in the login form does not log anyone in
- ✅ an expired token is rejected
- ✅ a token signed with another secret is rejected
- ✅ CORS: an unknown origin gets no Access-Control-Allow-Origin header
