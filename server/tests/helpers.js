require('dotenv').config();
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET = 'test-secret-only-for-jest';
process.env.JWT_EXPIRES_IN = '1h';

const request = require('supertest');
const pool = require('../src/config/db');
const app = require('../src/app');

const resetDb = async () => {
    await pool.query('TRUNCATE order_items, orders, products, categories, users RESTART IDENTITY CASCADE');
};

const PASSWORD = 'Passw0rd123';

// Registers a user (optionally promoting to admin) and returns { token, user }.
const createUser = async (email, role = 'customer') => {
    await request(app).post('/api/auth/register')
        .send({ full_name: 'Test User', email, password: PASSWORD });
    if (role === 'admin') {
        await pool.query("UPDATE users SET role = 'admin' WHERE email = $1", [email]);
    }
    const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
    return { token: res.body.token, user: res.body.user };
};

const bearer = (token) => ({ Authorization: `Bearer ${token}` });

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

module.exports = { request, app, pool, resetDb, createUser, bearer, createCategory, createProduct, PASSWORD };
