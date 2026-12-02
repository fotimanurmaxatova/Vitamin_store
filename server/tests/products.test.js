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
