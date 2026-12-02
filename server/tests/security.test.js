const { request, app, pool, resetDb, createUser, bearer } = require('./helpers');

beforeAll(resetDb);
afterAll(() => pool.end());

describe('Security configuration', () => {
    test('sends security headers and hides X-Powered-By', async () => {
        const res = await request(app).get('/api/health');
        expect(res.headers['x-powered-by']).toBeUndefined();
        expect(res.headers['x-content-type-options']).toBe('nosniff');
        expect(res.headers['content-security-policy']).toContain("default-src 'self'");
        expect(res.headers['x-frame-options']).toBeDefined();
    });

    test('malformed JSON returns 400 with the standard error shape', async () => {
        const res = await request(app).post('/api/auth/login')
            .set('Content-Type', 'application/json').send('{"email": ');
        expect(res.status).toBe(400);
        expect(res.body.status).toBe('error');
    });

    test('a body larger than 10kb is rejected with 413', async () => {
        const res = await request(app).post('/api/auth/login')
            .send({ email: 'a@example.com', password: 'x'.repeat(20000) });
        expect(res.status).toBe(413);
    });

    test('unknown API routes return a JSON 404', async () => {
        const res = await request(app).get('/api/does-not-exist');
        expect(res.status).toBe(404);
        expect(res.body.status).toBe('error');
    });

    test('SQL injection in the login form does not log anyone in', async () => {
        await createUser('victim@example.com');
        const res = await request(app).post('/api/auth/login')
            .send({ email: "victim@example.com' OR '1'='1", password: "' OR '1'='1" });
        expect(res.status).toBe(400); // fails email validation before reaching the database
    });

    test('an expired token is rejected', async () => {
        const jwt = require('jsonwebtoken');
        const expired = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET, { expiresIn: -10 });
        expect((await request(app).get('/api/admin/ping').set(bearer(expired))).status).toBe(401);
    });

    test('a token signed with another secret is rejected', async () => {
        const jwt = require('jsonwebtoken');
        const forged = jwt.sign({ id: 1, role: 'admin' }, 'wrong-secret');
        expect((await request(app).get('/api/admin/ping').set(bearer(forged))).status).toBe(401);
    });

    test('CORS: an unknown origin gets no Access-Control-Allow-Origin header', async () => {
        const res = await request(app).get('/api/health').set('Origin', 'https://evil.example');
        expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
});
