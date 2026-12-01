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

-- Starter categories
INSERT INTO categories (name, description) VALUES
    ('Vitamins',        'Vitamins and minerals from the USA'),
    ('Supplements',     'Dietary supplements (BAD) from the USA'),
    ('OTC Medicines',   'Over-the-counter products from the USA'),
    ('Korean Skincare', 'Skincare products from Korea'),
    ('Korean Makeup',   'Makeup products from Korea')
ON CONFLICT (name) DO NOTHING;
