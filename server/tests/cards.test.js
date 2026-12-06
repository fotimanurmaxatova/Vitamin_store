const { request, app, pool, resetDb, createUser, bearer, createCategory, createProduct, VISA, UZCARD } = require('./helpers');

let admin, carol, dave, product;

const cardBody = (over = {}) => ({
    card_number: UZCARD, holder_name: 'Carol Smith', expiry: '09/29', balance: 500000, ...over
});
const balanceOf = async (id) => Number((await pool.query('SELECT balance FROM payment_cards WHERE id = $1', [id])).rows[0].balance);

beforeAll(async () => {
    await resetDb();
    admin = await createUser('admin@example.com', 'admin');
    carol = await createUser('carol@example.com', 'customer', { withCard: false });
    dave = await createUser('dave@example.com');
    const cat = await createCategory(admin.token);
    product = await createProduct(admin.token, cat.id, { name: 'Toner', price: 150000, stock_quantity: 10 });
});
afterAll(() => pool.end());

describe('Payment cards (simulated)', () => {
    test('ordering without any card returns 402', async () => {
        const res = await request(app).post('/api/orders').set(bearer(carol.token)).send({
            items: [{ product_id: product.id, quantity: 1 }], shipping_address: 'Toshkent', contact_phone: '+998901112233'
        });
        expect(res.status).toBe(402);
    });

    test('adds an Uzcard and stores only the last four digits', async () => {
        const res = await request(app).post('/api/cards').set(bearer(carol.token)).send(cardBody());
        expect(res.status).toBe(201);
        expect(res.body.data).toMatchObject({ card_type: 'Uzcard', last4: '0007', balance: 500000, holder_name: 'CAROL SMITH' });
        const { rows } = await pool.query('SELECT * FROM payment_cards WHERE id = $1', [res.body.data.id]);
        expect(JSON.stringify(rows[0])).not.toContain('8600000000000007');
    });

    test.each([
        ['a number that fails the Luhn check', { card_number: '8600 0000 0000 0001' }],
        ['an unsupported card type', { card_number: '3530 1113 3330 0000' }],
        ['an expired card', { expiry: '01/20' }],
        ['a bad expiry format', { expiry: '13/30' }],
        ['a Visa without CVV', { card_number: VISA }],
        ['a negative balance', { balance: -5 }],
        ['a Cyrillic holder name', { holder_name: 'Кэрол' }]
    ])('rejects %s with 400', async (_n, over) => {
        const res = await request(app).post('/api/cards').set(bearer(carol.token)).send(cardBody(over));
        expect(res.status).toBe(400);
    });

    test('an order is paid from the chosen card and refunded on cancel', async () => {
        const card = (await request(app).get('/api/cards').set(bearer(carol.token))).body.data[0];
        const res = await request(app).post('/api/orders').set(bearer(carol.token)).send({
            items: [{ product_id: product.id, quantity: 2 }], card_id: card.id,
            shipping_address: 'Chilonzor 5', region: 'Toshkent shahri', city: 'Chilonzor', contact_phone: '+998901112233'
        });
        expect(res.status).toBe(201);
        expect(res.body.data.total_amount).toBe(300000);
        expect(res.body.data.payment_card).toMatchObject({ card_type: 'Uzcard', last4: '0007' });
        expect(await balanceOf(card.id)).toBe(200000);

        const cancel = await request(app).patch(`/api/orders/${res.body.data.id}/cancel`).set(bearer(carol.token));
        expect(cancel.status).toBe(200);
        expect(await balanceOf(card.id)).toBe(500000);
    });

    test('insufficient balance returns 402 and changes nothing', async () => {
        const card = (await request(app).get('/api/cards').set(bearer(carol.token))).body.data[0];
        const stockBefore = (await pool.query('SELECT stock_quantity FROM products WHERE id = $1', [product.id])).rows[0].stock_quantity;
        const res = await request(app).post('/api/orders').set(bearer(carol.token)).send({
            items: [{ product_id: product.id, quantity: 4 }], card_id: card.id,
            shipping_address: 'Chilonzor 5', contact_phone: '+998901112233'
        });
        expect(res.status).toBe(402);
        expect(await balanceOf(card.id)).toBe(500000);
        const stockAfter = (await pool.query('SELECT stock_quantity FROM products WHERE id = $1', [product.id])).rows[0].stock_quantity;
        expect(stockAfter).toBe(stockBefore);
    });

    test('another customer cannot use, top up or delete my card', async () => {
        const card = (await request(app).get('/api/cards').set(bearer(carol.token))).body.data[0];
        const order = await request(app).post('/api/orders').set(bearer(dave.token)).send({
            items: [{ product_id: product.id, quantity: 1 }], card_id: card.id,
            shipping_address: 'X', contact_phone: '+998901112233'
        });
        expect(order.status).toBe(402);
        expect((await request(app).patch(`/api/cards/${card.id}/top-up`).set(bearer(dave.token)).send({ amount: 5000 })).status).toBe(404);
        expect((await request(app).delete(`/api/cards/${card.id}`).set(bearer(dave.token))).status).toBe(404);
    });

    test('top-up adds to the balance', async () => {
        const card = (await request(app).get('/api/cards').set(bearer(carol.token))).body.data[0];
        const res = await request(app).patch(`/api/cards/${card.id}/top-up`).set(bearer(carol.token)).send({ amount: 100000 });
        expect(res.status).toBe(200);
        expect(res.body.data.balance).toBe(600000);
    });
});

describe('Wishlist', () => {
    test('add is idempotent, list returns the product, delete removes it', async () => {
        await request(app).put(`/api/wishlist/${product.id}`).set(bearer(dave.token));
        await request(app).put(`/api/wishlist/${product.id}`).set(bearer(dave.token));
        let list = await request(app).get('/api/wishlist').set(bearer(dave.token));
        expect(list.body.data).toHaveLength(1);
        await request(app).delete(`/api/wishlist/${product.id}`).set(bearer(dave.token));
        list = await request(app).get('/api/wishlist').set(bearer(dave.token));
        expect(list.body.data).toHaveLength(0);
    });

    test('unknown product returns 404', async () => {
        expect((await request(app).put('/api/wishlist/99999').set(bearer(dave.token))).status).toBe(404);
    });
});

describe('Site settings', () => {
    test('public GET returns the whitelisted keys', async () => {
        const res = await request(app).get('/api/settings');
        expect(res.status).toBe(200);
        expect(res.body.data).toHaveProperty('telegram_username');
    });

    test('only an admin can update, and "@" is stripped', async () => {
        expect((await request(app).put('/api/admin/settings').set(bearer(dave.token)).send({ telegram_username: '@dia_beauty' })).status).toBe(403);
        const res = await request(app).put('/api/admin/settings').set(bearer(admin.token)).send({ telegram_username: '@dia_beauty' });
        expect(res.status).toBe(200);
        expect(res.body.data.telegram_username).toBe('dia_beauty');
    });

    test('unknown keys are rejected', async () => {
        const res = await request(app).put('/api/admin/settings').set(bearer(admin.token)).send({ jwt_secret: 'x' });
        expect(res.status).toBe(400);
    });
});

describe('Contact messages', () => {
    test('anyone can send a message; only an admin can read it', async () => {
        const sent = await request(app).post('/api/contact')
            .send({ name: 'Malika', contact: '+998901234567', message: 'Solgar Omega-3 qachon keladi?' });
        expect(sent.status).toBe(201);
        expect((await request(app).get('/api/admin/messages').set(bearer(dave.token))).status).toBe(403);
        const list = await request(app).get('/api/admin/messages').set(bearer(admin.token));
        expect(list.body.data[0].message).toContain('Omega-3');
    });

    test('empty message is rejected', async () => {
        const res = await request(app).post('/api/contact').send({ name: 'A', contact: 'x', message: '' });
        expect(res.status).toBe(400);
    });
});

describe('Multiple category slugs', () => {
    test('category=a,b is accepted', async () => {
        expect((await request(app).get('/api/products?category=skincare,makeup')).status).toBe(200);
        expect((await request(app).get('/api/products?category=Bad Slug')).status).toBe(400);
    });
});
