const { request, app, pool, resetDb, createUser, bearer, createCategory, createProduct } = require('./helpers');

let admin, alice, bob, vitaminC, serum;

const orderBody = (items) => ({
    items, shipping_address: 'Tashkent, Chilonzor 5', contact_phone: '+998901234567'
});
const stockOf = async (id) =>
    (await pool.query('SELECT stock_quantity FROM products WHERE id = $1', [id])).rows[0].stock_quantity;

beforeAll(async () => {
    await resetDb();
    admin = await createUser('admin@example.com', 'admin');
    alice = await createUser('alice@example.com');
    bob = await createUser('bob@example.com');
    const cat = await createCategory(admin.token);
    vitaminC = await createProduct(admin.token, cat.id, { name: 'Vitamin C', price: 10.5, stock_quantity: 10 });
    serum = await createProduct(admin.token, cat.id, { name: 'Serum', price: 20, stock_quantity: 2 });
});
afterAll(() => pool.end());

describe('POST /api/orders', () => {
    test('requires authentication', async () => {
        const res = await request(app).post('/api/orders').send(orderBody([{ product_id: vitaminC.id, quantity: 1 }]));
        expect(res.status).toBe(401);
    });

    test('creates an order, computes the total on the server and reduces stock', async () => {
        const res = await request(app).post('/api/orders').set(bearer(alice.token))
            .send(orderBody([{ product_id: vitaminC.id, quantity: 3 }, { product_id: serum.id, quantity: 1 }]));
        expect(res.status).toBe(201);
        expect(res.body.data.status).toBe('pending');
        expect(res.body.data.total_amount).toBe(51.5); // 3 * 10.50 + 20
        expect(res.body.data.items).toHaveLength(2);
        expect(await stockOf(vitaminC.id)).toBe(7);
        expect(await stockOf(serum.id)).toBe(1);
    });

    test('ignores a price sent by the client', async () => {
        const res = await request(app).post('/api/orders').set(bearer(alice.token)).send(
            orderBody([{ product_id: vitaminC.id, quantity: 1, unit_price: 0.01, price: 0.01 }]));
        expect(res.status).toBe(201);
        expect(res.body.data.total_amount).toBe(10.5);
    });

    test('merges duplicate product lines', async () => {
        const res = await request(app).post('/api/orders').set(bearer(alice.token)).send(
            orderBody([{ product_id: vitaminC.id, quantity: 1 }, { product_id: vitaminC.id, quantity: 2 }]));
        expect(res.status).toBe(201);
        expect(res.body.data.items).toHaveLength(1);
        expect(res.body.data.items[0].quantity).toBe(3);
    });

    test('insufficient stock returns 409 and rolls EVERYTHING back', async () => {
        const before = { vitaminC: await stockOf(vitaminC.id), serum: await stockOf(serum.id) };
        const ordersBefore = Number((await pool.query('SELECT COUNT(*) FROM orders')).rows[0].count);

        const res = await request(app).post('/api/orders').set(bearer(bob.token)).send(
            orderBody([{ product_id: vitaminC.id, quantity: 1 }, { product_id: serum.id, quantity: 5 }]));

        expect(res.status).toBe(409);
        expect(res.body.errors[0].product_id).toBe(serum.id);
        expect(await stockOf(vitaminC.id)).toBe(before.vitaminC);
        expect(await stockOf(serum.id)).toBe(before.serum);
        const ordersAfter = Number((await pool.query('SELECT COUNT(*) FROM orders')).rows[0].count);
        expect(ordersAfter).toBe(ordersBefore);
    });

    test('unknown product returns 409 with details', async () => {
        const res = await request(app).post('/api/orders').set(bearer(bob.token))
            .send(orderBody([{ product_id: 99999, quantity: 1 }]));
        expect(res.status).toBe(409);
    });

    test.each([
        ['empty items', { items: [], shipping_address: 'x', contact_phone: '+998901234567' }],
        ['zero quantity', { items: [{ product_id: 1, quantity: 0 }], shipping_address: 'x', contact_phone: '+998901234567' }],
        ['missing address', { items: [{ product_id: 1, quantity: 1 }], contact_phone: '+998901234567' }],
        ['bad phone', { items: [{ product_id: 1, quantity: 1 }], shipping_address: 'x', contact_phone: 'abc' }]
    ])('rejects %s with 400', async (_n, body) => {
        const res = await request(app).post('/api/orders').set(bearer(bob.token)).send(body);
        expect(res.status).toBe(400);
    });

    test('two simultaneous orders for the last item: only one wins', async () => {
        const cat = (await pool.query('SELECT id FROM categories LIMIT 1')).rows[0].id;
        const last = await createProduct(admin.token, cat, { name: 'Last One', price: 5, stock_quantity: 1 });
        const body = orderBody([{ product_id: last.id, quantity: 1 }]);
        const [a, b] = await Promise.all([
            request(app).post('/api/orders').set(bearer(alice.token)).send(body),
            request(app).post('/api/orders').set(bearer(bob.token)).send(body)
        ]);
        expect([a.status, b.status].sort()).toEqual([201, 409]);
        expect(await stockOf(last.id)).toBe(0);
    });
});

describe('Reading orders (ownership)', () => {
    let aliceOrderId;

    beforeAll(async () => {
        const { rows } = await pool.query("SELECT id FROM orders WHERE user_id = (SELECT id FROM users WHERE email='alice@example.com') LIMIT 1");
        aliceOrderId = rows[0].id;
    });

    test('customer sees only their own orders', async () => {
        const res = await request(app).get('/api/orders').set(bearer(bob.token));
        expect(res.status).toBe(200);
        expect(res.body.data.every((o) => o.user_id === bob.user.id)).toBe(true);
    });

    test("another customer cannot read someone else's order (404)", async () => {
        expect((await request(app).get(`/api/orders/${aliceOrderId}`).set(bearer(bob.token))).status).toBe(404);
    });

    test('owner and admin can read the order', async () => {
        expect((await request(app).get(`/api/orders/${aliceOrderId}`).set(bearer(alice.token))).status).toBe(200);
        expect((await request(app).get(`/api/orders/${aliceOrderId}`).set(bearer(admin.token))).status).toBe(200);
    });

    test('only admin can list all orders', async () => {
        expect((await request(app).get('/api/admin/orders').set(bearer(alice.token))).status).toBe(403);
        const res = await request(app).get('/api/admin/orders').set(bearer(admin.token));
        expect(res.status).toBe(200);
        expect(res.body.pagination.total).toBeGreaterThan(1);
    });
});

describe('Order status workflow', () => {
    let orderId;

    beforeAll(async () => {
        const res = await request(app).post('/api/orders').set(bearer(alice.token))
            .send(orderBody([{ product_id: vitaminC.id, quantity: 2 }]));
        orderId = res.body.data.id;
    });

    test('customer cannot change status through the admin endpoint', async () => {
        const res = await request(app).patch(`/api/orders/${orderId}/status`).set(bearer(alice.token)).send({ status: 'shipped' });
        expect(res.status).toBe(403);
    });

    test('invalid transition returns 409', async () => {
        const res = await request(app).patch(`/api/orders/${orderId}/status`).set(bearer(admin.token)).send({ status: 'delivered' });
        expect(res.status).toBe(409);
    });

    test('admin moves the order forward', async () => {
        const res = await request(app).patch(`/api/orders/${orderId}/status`).set(bearer(admin.token)).send({ status: 'confirmed' });
        expect(res.status).toBe(200);
        expect(res.body.data.status).toBe('confirmed');
    });

    test('customer can cancel a pending order and the stock is restored', async () => {
        const cat = (await pool.query('SELECT id FROM categories LIMIT 1')).rows[0].id;
        const item = await createProduct(admin.token, cat, { name: 'Cancel Me', price: 4, stock_quantity: 5 });
        const created = await request(app).post('/api/orders').set(bearer(bob.token))
            .send(orderBody([{ product_id: item.id, quantity: 2 }]));
        expect(await stockOf(item.id)).toBe(3);

        const res = await request(app).patch(`/api/orders/${created.body.data.id}/cancel`).set(bearer(bob.token));
        expect(res.status).toBe(200);
        expect(res.body.data.status).toBe('cancelled');
        expect(await stockOf(item.id)).toBe(5);
    });

    test('customer cannot cancel a confirmed order or someone else\'s order', async () => {
        expect((await request(app).patch(`/api/orders/${orderId}/cancel`).set(bearer(alice.token))).status).toBe(409);
        expect((await request(app).patch(`/api/orders/${orderId}/cancel`).set(bearer(bob.token))).status).toBe(404);
    });
});

describe('Admin dashboard and archiving', () => {
    test('stats are available to admin only', async () => {
        expect((await request(app).get('/api/admin/stats').set(bearer(alice.token))).status).toBe(403);
        const res = await request(app).get('/api/admin/stats').set(bearer(admin.token));
        expect(res.status).toBe(200);
        expect(res.body.data.total_revenue).toBeGreaterThan(0);
        expect(Array.isArray(res.body.data.top_products)).toBe(true);
    });

    test('a product that was ordered is archived, not deleted', async () => {
        const res = await request(app).delete(`/api/products/${vitaminC.id}`).set(bearer(admin.token));
        expect(res.status).toBe(200);
        expect(res.body.archived).toBe(true);
        expect((await request(app).get(`/api/products/${vitaminC.id}`)).status).toBe(404);
    });

    test('admin can still open an archived product to edit or restore it', async () => {
        expect((await request(app).get(`/api/admin/products/${vitaminC.id}`).set(bearer(alice.token))).status).toBe(403);
        const res = await request(app).get(`/api/admin/products/${vitaminC.id}`).set(bearer(admin.token));
        expect(res.status).toBe(200);
        expect(res.body.data.is_active).toBe(false);
        const restored = await request(app).put(`/api/products/${vitaminC.id}`)
            .set(bearer(admin.token)).send({ is_active: true });
        expect(restored.body.data.is_active).toBe(true);
        expect((await request(app).get(`/api/products/${vitaminC.id}`)).status).toBe(200);
    });
});
