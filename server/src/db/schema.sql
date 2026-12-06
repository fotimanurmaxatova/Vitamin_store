-- Vitamin & Cosmetics Online Store: database schema (PostgreSQL)
-- Safe to re-run: tables and indexes are created only if they do not exist.

-- 1. users
CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    full_name     VARCHAR(100) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    phone         VARCHAR(20),
    role          VARCHAR(20)  NOT NULL DEFAULT 'customer',
    created_at    TIMESTAMP    NOT NULL DEFAULT NOW(),
    CONSTRAINT users_role_check CHECK (role IN ('customer', 'admin'))
);

-- 2. categories
CREATE TABLE IF NOT EXISTS categories (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description TEXT
);

-- 3. products
CREATE TABLE IF NOT EXISTS products (
    id             SERIAL PRIMARY KEY,
    category_id    INTEGER       NOT NULL REFERENCES categories(id),
    name           VARCHAR(200)  NOT NULL,
    brand          VARCHAR(100),
    description    TEXT,
    price          NUMERIC(10,2) NOT NULL,
    stock_quantity INTEGER       NOT NULL DEFAULT 0,
    origin_country VARCHAR(20),
    image_url      VARCHAR(500),
    is_active      BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP     NOT NULL DEFAULT NOW(),
    CONSTRAINT products_price_check  CHECK (price >= 0),
    CONSTRAINT products_stock_check  CHECK (stock_quantity >= 0),
    CONSTRAINT products_origin_check CHECK (origin_country IN ('USA', 'Korea'))
);

-- 4. orders
CREATE TABLE IF NOT EXISTS orders (
    id               SERIAL PRIMARY KEY,
    user_id          INTEGER       NOT NULL REFERENCES users(id),
    status           VARCHAR(20)   NOT NULL DEFAULT 'pending',
    total_amount     NUMERIC(10,2) NOT NULL,
    shipping_address TEXT          NOT NULL,
    contact_phone    VARCHAR(20)   NOT NULL,
    created_at       TIMESTAMP     NOT NULL DEFAULT NOW(),
    CONSTRAINT orders_status_check CHECK (
        status IN ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled')
    ),
    CONSTRAINT orders_total_check CHECK (total_amount >= 0)
);

-- 5. order_items (junction table: orders <-> products)
CREATE TABLE IF NOT EXISTS order_items (
    id         SERIAL PRIMARY KEY,
    order_id   INTEGER       NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER       NOT NULL REFERENCES products(id),
    quantity   INTEGER       NOT NULL,
    unit_price NUMERIC(10,2) NOT NULL,
    CONSTRAINT order_items_quantity_check CHECK (quantity > 0),
    CONSTRAINT order_items_price_check    CHECK (unit_price >= 0),
    CONSTRAINT order_items_unique_pair    UNIQUE (order_id, product_id)
);

-- Indexes for foreign keys and common filters
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_origin   ON products(origin_country);
CREATE INDEX IF NOT EXISTS idx_orders_user       ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

-- ---------------------------------------------------------------
-- Dia.Beauty extensions (v2). Every statement is idempotent, so the
-- same file upgrades an existing database and builds a new one.
-- ---------------------------------------------------------------

-- Login by username (existing rows keep NULL until they set one)
ALTER TABLE users ADD COLUMN IF NOT EXISTS username VARCHAR(30);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_username ON users (LOWER(username));

-- Saved delivery address (filled when the customer chooses "save as my address")
ALTER TABLE users ADD COLUMN IF NOT EXISTS default_region  VARCHAR(60);
ALTER TABLE users ADD COLUMN IF NOT EXISTS default_city    VARCHAR(80);
ALTER TABLE users ADD COLUMN IF NOT EXISTS default_address VARCHAR(250);

-- Two-level category tree: parent (Vitaminlar) -> child (Minerallar)
ALTER TABLE categories ADD COLUMN IF NOT EXISTS parent_id  INTEGER REFERENCES categories(id) ON DELETE RESTRICT;
ALTER TABLE categories ADD COLUMN IF NOT EXISTS slug       VARCHAR(60);
ALTER TABLE categories ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_slug ON categories (slug);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories (parent_id);

-- Product details, merchandising flags and sale price
ALTER TABLE products ADD COLUMN IF NOT EXISTS compare_at_price   NUMERIC(12,2);
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_bestseller      BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS is_new             BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE products ADD COLUMN IF NOT EXISTS usage_instructions TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS benefits           TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS storage_conditions TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS shelf_life         VARCHAR(200);
ALTER TABLE products ADD COLUMN IF NOT EXISTS volume             VARCHAR(60);
-- Prices are stored in UZS, which needs more digits than the original NUMERIC(10,2)
ALTER TABLE products    ALTER COLUMN price        TYPE NUMERIC(12,2);
ALTER TABLE orders      ALTER COLUMN total_amount TYPE NUMERIC(14,2);
ALTER TABLE order_items ALTER COLUMN unit_price   TYPE NUMERIC(12,2);
DO $$ BEGIN
    ALTER TABLE products ADD CONSTRAINT products_compare_price_check
        CHECK (compare_at_price IS NULL OR compare_at_price > price);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
CREATE INDEX IF NOT EXISTS idx_products_brand ON products (LOWER(brand));

-- 6. payment_cards: simulated wallet. Only the last 4 digits are stored;
-- the full card number and CVV never reach the database.
CREATE TABLE IF NOT EXISTS payment_cards (
    id           SERIAL PRIMARY KEY,
    user_id      INTEGER       NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    holder_name  VARCHAR(100)  NOT NULL,
    card_type    VARCHAR(20)   NOT NULL,
    last4        CHAR(4)       NOT NULL,
    expiry_month SMALLINT      NOT NULL,
    expiry_year  SMALLINT      NOT NULL,
    balance      NUMERIC(14,2) NOT NULL DEFAULT 0,
    created_at   TIMESTAMP     NOT NULL DEFAULT NOW(),
    CONSTRAINT cards_type_check    CHECK (card_type IN ('Uzcard', 'Humo', 'Visa', 'Mastercard')),
    CONSTRAINT cards_last4_check   CHECK (last4 ~ '^[0-9]{4}$'),
    CONSTRAINT cards_month_check   CHECK (expiry_month BETWEEN 1 AND 12),
    CONSTRAINT cards_balance_check CHECK (balance >= 0)
);
CREATE INDEX IF NOT EXISTS idx_cards_user ON payment_cards (user_id);

-- Delivery details and the card used for payment
ALTER TABLE orders ADD COLUMN IF NOT EXISTS region  VARCHAR(60);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS city    VARCHAR(80);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS notes   VARCHAR(500);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS card_id INTEGER REFERENCES payment_cards(id) ON DELETE SET NULL;

-- 7. wishlist_items (junction table: users <-> products)
CREATE TABLE IF NOT EXISTS wishlist_items (
    user_id    INTEGER   NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    product_id INTEGER   NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    created_at TIMESTAMP NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, product_id)
);

-- 8. site_settings: key/value pairs the admin edits (contacts, banner text)
CREATE TABLE IF NOT EXISTS site_settings (
    key        VARCHAR(50) PRIMARY KEY,
    value      TEXT        NOT NULL DEFAULT '',
    updated_at TIMESTAMP   NOT NULL DEFAULT NOW()
);
INSERT INTO site_settings (key, value) VALUES
    ('telegram_username', ''),
    ('telegram_channel',  ''),
    ('instagram',         ''),
    ('phone',             ''),
    ('email',             ''),
    ('address',           'Toshkent, O‘zbekiston'),
    ('working_hours',     ''),
    ('announcement',      'O‘zbekiston bo‘ylab yetkazib berish | Original mahsulotlar | Eng yaxshi versiyangiz uchun'),
    ('delivery_info',     ''),
    ('return_policy',     '')
ON CONFLICT (key) DO NOTHING;

-- 9. contact_messages: questions sent from the contact page
CREATE TABLE IF NOT EXISTS contact_messages (
    id         SERIAL PRIMARY KEY,
    user_id    INTEGER      REFERENCES users(id) ON DELETE SET NULL,
    name       VARCHAR(100) NOT NULL,
    contact    VARCHAR(150) NOT NULL,
    message    TEXT         NOT NULL,
    is_read    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP    NOT NULL DEFAULT NOW()
);

-- 10. Translations (one row per record and language; Uzbek stays in the main tables).
-- English visitors get COALESCE(translation, original), so a missing translation
-- falls back to Uzbek instead of showing an empty field.
CREATE TABLE IF NOT EXISTS product_translations (
    product_id         INTEGER      NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    lang               VARCHAR(5)   NOT NULL,
    description        TEXT,
    benefits           TEXT,
    usage_instructions TEXT,
    storage_conditions TEXT,
    shelf_life         VARCHAR(200),
    volume             VARCHAR(60),
    PRIMARY KEY (product_id, lang),
    CONSTRAINT product_tr_lang_check CHECK (lang IN ('en'))
);

CREATE TABLE IF NOT EXISTS category_translations (
    category_id INTEGER      NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    lang        VARCHAR(5)   NOT NULL,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    PRIMARY KEY (category_id, lang),
    CONSTRAINT category_tr_lang_check CHECK (lang IN ('en'))
);

-- English versions of the texts the admin writes in Settings
INSERT INTO site_settings (key, value) VALUES
    ('announcement_en',  'Delivery across Uzbekistan | Genuine products | For your best version'),
    ('address_en',       'Tashkent, Uzbekistan'),
    ('working_hours_en', ''),
    ('delivery_info_en', ''),
    ('return_policy_en', '')
ON CONFLICT (key) DO NOTHING;
