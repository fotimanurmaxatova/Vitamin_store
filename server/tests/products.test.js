const { request, app, pool, resetDb, createUser, bearer, createCategory, createProduct } = require('./helpers');

let admin, customer, vitamins, skincare;

beforeAll(async () => {
    await resetDb();
    admin = await createUser('admin@example.com', 'admin');
    customer = await createUser('customer@example.com');
    vitamins = await createCategory(admin.token, 'Vitamins');
    skincare = await createCategory(admin.token, 'Korean Skincare');
    await createProduct(admin.token, vitamins.id, { name: 'Vitamin D3', brand: 'Nature Made', price: 14.5 });
    await createProduct(admin.token, vitamins.id, { name: 'Vitamin C', brand: 'NOW Foods', price: 12 });
    await createProduct(admin.token, skincare.id, { name: 'Snail Essence', brand: 'COSRX', price: 21, origin_country: 'Korea' });
});
afterAll(() => pool.end());

describe('Categories', () => {
    test('anyone can list categories', async () => {
        const res = await request(app).get('/api/categories');
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(2);
    });

    test('customer cannot create a category (403), anonymous gets 401', async () => {
        expect((await request(app).post('/api/categories').set(bearer(customer.token)).send({ name: 'X' })).status).toBe(403);
        expect((await request(app).post('/api/categories').send({ name: 'X' })).status).toBe(401);
    });

    test('duplicate category name returns 409', async () => {
        const res = await request(app).post('/api/categories').set(bearer(admin.token)).send({ name: 'Vitamins' });
        expect(res.status).toBe(409);
    });

    test('category with products cannot be deleted (409)', async () => {
        const res = await request(app).delete(`/api/categories/${vitamins.id}`).set(bearer(admin.token));
        expect(res.status).toBe(409);
    });

    test('empty category can be updated and deleted', async () => {
        const created = await createCategory(admin.token, 'Temp');
        const upd = await request(app).put(`/api/categories/${created.id}`).set(bearer(admin.token)).send({ name: 'Temp2' });
        expect(upd.body.data.name).toBe('Temp2');
        expect((await request(app).delete(`/api/categories/${created.id}`).set(bearer(admin.token))).status).toBe(200);
        expect((await request(app).get(`/api/categories/${created.id}`)).status).toBe(404);
    });
});

describe('Products - read, search, filter, paginate', () => {
    test('lists products with pagination metadata', async () => {
        const res = await request(app).get('/api/products?limit=2&page=1');
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(2);
        expect(res.body.pagination).toMatchObject({ page: 1, limit: 2, total: 3, totalPages: 2 });
    });

    test('searches by name or brand (case-insensitive)', async () => {
        const res = await request(app).get('/api/products?search=cosrx');
        expect(res.body.data.map((p) => p.name)).toEqual(['Snail Essence']);
    });

    test('filters by category, origin and price range', async () => {
        const byCat = await request(app).get(`/api/products?category_id=${vitamins.id}`);
        expect(byCat.body.pagination.total).toBe(2);
        const byOrigin = await request(app).get('/api/products?origin_country=Korea');
        expect(byOrigin.body.pagination.total).toBe(1);
        const byPrice = await request(app).get('/api/products?min_price=13&max_price=20');
        expect(byPrice.body.data.map((p) => p.name)).toEqual(['Vitamin D3']);
    });

    test('sorts by price', async () => {
        const res = await request(app).get('/api/products?sort=price_desc');
        expect(res.body.data.map((p) => p.price)).toEqual([21, 14.5, 12]);
    });

    test('rejects invalid query values with 400', async () => {
        expect((await request(app).get('/api/products?sort=DROP')).status).toBe(400);
        expect((await request(app).get('/api/products?origin_country=Mars')).status).toBe(400);
        expect((await request(app).get('/api/products?limit=500')).status).toBe(400);
    });

    test('SQL injection in search is treated as plain text', async () => {
        const res = await request(app).get("/api/products?search=' OR '1'='1");
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveLength(0);
        const check = await pool.query('SELECT COUNT(*) FROM products');
        expect(Number(check.rows[0].count)).toBe(3);
    });

    test('unknown product returns 404, bad id returns 400', async () => {
        expect((await request(app).get('/api/products/99999')).status).toBe(404);
        expect((await request(app).get('/api/products/abc')).status).toBe(400);
    });
});

describe('Products - admin CRUD', () => {
    test('customer cannot create a product', async () => {
        const res = await request(app).post('/api/products').set(bearer(customer.token))
            .send({ category_id: vitamins.id, name: 'X', price: 1 });
        expect(res.status).toBe(403);
    });

    test('rejects invalid product data with 400', async () => {
        const res = await request(app).post('/api/products').set(bearer(admin.token))
            .send({ category_id: vitamins.id, name: '', price: -5, origin_country: 'Mars' });
        expect(res.status).toBe(400);
        expect(res.body.errors.length).toBeGreaterThanOrEqual(3);
    });

    test('unknown category_id returns 400', async () => {
        const res = await request(app).post('/api/products').set(bearer(admin.token))
            .send({ category_id: 9999, name: 'Ghost', price: 5 });
        expect(res.status).toBe(400);
    });

    test('admin can create, update and delete a product', async () => {
        const created = await createProduct(admin.token, vitamins.id, { name: 'Zinc', price: 9 });
        expect(created.price).toBe(9);

        const upd = await request(app).put(`/api/products/${created.id}`).set(bearer(admin.token))
            .send({ price: 11.25, stock_quantity: 3 });
        expect(upd.status).toBe(200);
        expect(upd.body.data).toMatchObject({ price: 11.25, stock_quantity: 3, name: 'Zinc' });

        const del = await request(app).delete(`/api/products/${created.id}`).set(bearer(admin.token));
        expect(del.body.archived).toBe(false);
        expect((await request(app).get(`/api/products/${created.id}`)).status).toBe(404);
    });
});

describe('Dia.Beauty catalog features', () => {
    let token, parent, child, sale;
    beforeAll(async () => {
        const boss = await createUser('catalog-admin@example.com', 'admin');
        token = boss.token;
        parent = (await request(app).post('/api/categories').set(bearer(token))
            .send({ name: 'Skincare', slug: 'skincare' })).body.data;
        child = (await request(app).post('/api/categories').set(bearer(token))
            .send({ name: 'Tonerlar', slug: 'toners', parent_id: parent.id })).body.data;
        await createProduct(token, child.id, { name: 'Heartleaf Toner', brand: 'Anua', price: 277000, is_bestseller: true });
        sale = await createProduct(token, child.id, { name: 'Centella Ampoule', brand: 'SKIN1004', price: 239000, compare_at_price: 266000 });
    });

    test('a third category level is refused', async () => {
        const res = await request(app).post('/api/categories').set(bearer(token))
            .send({ name: 'Too deep', parent_id: child.id });
        expect(res.status).toBe(400);
    });

    test('filtering by a parent slug includes products of its children', async () => {
        const res = await request(app).get('/api/products?category=skincare');
        expect(res.body.data.map((p) => p.name).sort()).toEqual(['Centella Ampoule', 'Heartleaf Toner']);
        expect(res.body.data[0].parent_category_slug).toBe('skincare');
    });

    test('brand, on_sale and bestseller filters work', async () => {
        expect((await request(app).get('/api/products?brand=anua')).body.data).toHaveLength(1);
        expect((await request(app).get('/api/products?brand=Anua,SKIN1004')).body.data).toHaveLength(2);
        const onSale = (await request(app).get('/api/products?on_sale=true')).body.data;
        expect(onSale.map((p) => p.id)).toEqual([sale.id]);
        expect(onSale[0].compare_at_price).toBe(266000);
        expect((await request(app).get('/api/products?bestseller=true')).body.data[0].name).toBe('Heartleaf Toner');
    });

    test('brands endpoint lists brands with counts', async () => {
        const res = await request(app).get('/api/products/brands?category=skincare');
        expect(res.body.data).toEqual([{ name: 'Anua', product_count: 1 }, { name: 'SKIN1004', product_count: 1 }]);
    });

    test('tree=true nests subcategories', async () => {
        const res = await request(app).get('/api/categories?tree=true');
        const skincare = res.body.data.find((c) => c.slug === 'skincare');
        expect(skincare.children.map((c) => c.slug)).toEqual(['toners']);
        expect(skincare.product_count).toBe(2);
    });

    test('compare_at_price lower than price is rejected', async () => {
        const res = await request(app).put(`/api/products/${sale.id}`).set(bearer(token)).send({ compare_at_price: 1000 });
        expect(res.status).toBe(400);
    });

    test('sort=popular is accepted', async () => {
        expect((await request(app).get('/api/products?sort=popular')).status).toBe(200);
    });
});

describe('English content (Accept-Language)', () => {
    let product;
    beforeAll(async () => {
        product = await createProduct(admin.token, vitamins.id, {
            name: 'Biotin', price: 10, description: 'Soch va tirnoq uchun', volume: '60 kapsula',
            usage_instructions: 'Kuniga 1 kapsula',
            translations: { en: { description: 'For hair and nails', volume: '60 capsules' } }
        });
    });

    test('English visitors get the translation, Uzbek visitors the original', async () => {
        const en = await request(app).get(`/api/products/${product.id}`).set('Accept-Language', 'en-US,en;q=0.9');
        expect(en.body.data).toMatchObject({ description: 'For hair and nails', volume: '60 capsules' });
        expect(en.headers.vary).toMatch(/Accept-Language/);

        const uz = await request(app).get(`/api/products/${product.id}`).set('Accept-Language', 'uz');
        expect(uz.body.data).toMatchObject({ description: 'Soch va tirnoq uchun', volume: '60 kapsula' });
    });

    test('a field without a translation falls back to Uzbek', async () => {
        const en = await request(app).get(`/api/products/${product.id}`).query({ lang: 'en' });
        expect(en.body.data.usage_instructions).toBe('Kuniga 1 kapsula');
    });

    test('no Accept-Language header means Uzbek', async () => {
        const res = await request(app).get(`/api/products/${product.id}`);
        expect(res.body.data.description).toBe('Soch va tirnoq uchun');
    });

    test('admin sees originals and translations, and can update only the English text', async () => {
        const upd = await request(app).put(`/api/products/${product.id}`).set(bearer(admin.token))
            .send({ translations: { en: { description: 'Supports hair, skin and nails', usage_instructions: 'One capsule a day' } } });
        expect(upd.status).toBe(200);
        expect(upd.body.data.description).toBe('Soch va tirnoq uchun');
        expect(upd.body.data.translations.en).toMatchObject({ description: 'Supports hair, skin and nails', usage_instructions: 'One capsule a day' });

        const en = await request(app).get(`/api/products/${product.id}`).query({ lang: 'en' });
        expect(en.body.data.usage_instructions).toBe('One capsule a day');
    });

    test('clearing every English field removes the translation', async () => {
        const empty = Object.fromEntries(['description', 'benefits', 'usage_instructions', 'storage_conditions', 'shelf_life', 'volume'].map((f) => [f, '']));
        await request(app).put(`/api/products/${product.id}`).set(bearer(admin.token)).send({ translations: { en: empty } });
        const { rows } = await pool.query('SELECT 1 FROM product_translations WHERE product_id = $1', [product.id]);
        expect(rows).toHaveLength(0);
    });

    test('only English translations are accepted', async () => {
        const res = await request(app).put(`/api/products/${product.id}`).set(bearer(admin.token))
            .send({ translations: { fr: { description: 'Pour les cheveux' } } });
        expect(res.status).toBe(400);
    });

    test('an unknown ?lang value is ignored, never put into SQL', async () => {
        const res = await request(app).get('/api/products').query({ lang: "en'; DROP TABLE products;--" });
        expect(res.status).toBe(200);
        expect(res.body.data.length).toBeGreaterThan(0);
    });
});
