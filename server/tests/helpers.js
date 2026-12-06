require('dotenv').config();
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-secret-only-for-jest';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');
const pool = require('../src/config/db');
const app = require('../src/app');

const resetDb = async () => {
    await pool.query('TRUNCATE contact_messages, wishlist_items, payment_cards, order_items, orders, products, categories, users RESTART IDENTITY CASCADE');
};

const PASSWORD = 'Passw0rd123';
const bearer = (token) => ({ Authorization: `Bearer ${token}` });

// A valid (Luhn) Visa test number and a valid Uzcard-style number.
const VISA = '4242 4242 4242 4242';
const UZCARD = '8600 0000 0000 0007';

const usernameOf = (email) => email.split('@')[0].replace(/[^a-z0-9_.]/gi, '_').toLowerCase().padEnd(3, '_');

// Registers a user (optionally promoting to admin), adds a payment card with a
// large balance (unless withCard is false) and returns { token, user, card }.
const createUser = async (email, role = 'customer', { withCard = true } = {}) => {
    const username = usernameOf(email);
    await request(app).post('/api/auth/register')
        .send({ full_name: 'Test User', username, email, phone: '+998901234567', password: PASSWORD });
    if (role === 'admin') {
        await pool.query("UPDATE users SET role = 'admin' WHERE email = $1", [email]);
    }
    const res = await request(app).post('/api/auth/login').send({ username, password: PASSWORD });
    let card = null;
    if (withCard) {
        const c = await request(app).post('/api/cards').set(bearer(res.body.token)).send({
            card_number: VISA, holder_name: 'TEST USER', expiry: '12/30', cvv: '123', balance: 100000000
        });
        card = c.body.data;
    }
    return { token: res.body.token, user: res.body.user, card };
};


const createCategory = async (adminToken, name = 'Vitamins') => {
    const res = await request(app).post('/api/categories').set(bearer(adminToken)).send({ name });
    return res.body.data;
};

const createProduct = async (adminToken, categoryId, overrides = {}) => {
    const res = await request(app).post('/api/products').set(bearer(adminToken)).send({
        category_id: categoryId, name: 'Vitamin C', brand: 'Brand', price: 10.5,
        stock_quantity: 10, origin_country: 'USA', ...overrides
    });
    return res.body.data;
};

module.exports = {
    request, app, pool, resetDb, createUser, bearer, createCategory, createProduct, PASSWORD, VISA, UZCARD, usernameOf
};
