const { request, app, pool, resetDb, createUser, bearer, PASSWORD } = require('./helpers');

beforeAll(resetDb);
afterAll(() => pool.end());

describe('POST /api/auth/register', () => {
    test('creates a customer and never returns the password hash', async () => {
        const res = await request(app).post('/api/auth/register')
            .send({ full_name: 'Ali Valiyev', email: 'ali@example.com', password: PASSWORD });
        expect(res.status).toBe(201);
        expect(res.body.user.role).toBe('customer');
        expect(res.body.user.password_hash).toBeUndefined();
    });

    test('stores a bcrypt hash, not the plain password', async () => {
        const { rows } = await pool.query("SELECT password_hash FROM users WHERE email = 'ali@example.com'");
        expect(rows[0].password_hash).not.toBe(PASSWORD);
        expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
    });

    test('rejects a duplicate email with 409', async () => {
        const res = await request(app).post('/api/auth/register')
            .send({ full_name: 'Ali', email: 'ali@example.com', password: PASSWORD });
        expect(res.status).toBe(409);
    });

    test.each([
        ['invalid email', { full_name: 'A', email: 'not-an-email', password: PASSWORD }],
        ['short password', { full_name: 'A', email: 'a@example.com', password: 'Ab1' }],
        ['password without a number', { full_name: 'A', email: 'a@example.com', password: 'onlyletters' }],
        ['missing full_name', { email: 'a@example.com', password: PASSWORD }]
    ])('rejects %s with 400', async (_name, body) => {
        const res = await request(app).post('/api/auth/register').send(body);
        expect(res.status).toBe(400);
        expect(res.body.errors.length).toBeGreaterThan(0);
    });

    test('ignores a role sent by the client (mass assignment)', async () => {
        const res = await request(app).post('/api/auth/register')
            .send({ full_name: 'Evil', email: 'evil@example.com', password: PASSWORD, role: 'admin' });
        expect(res.status).toBe(201);
        expect(res.body.user.role).toBe('customer');
    });
});

describe('POST /api/auth/login', () => {
    test('returns a token for correct credentials', async () => {
        const res = await request(app).post('/api/auth/login')
            .send({ email: 'ali@example.com', password: PASSWORD });
        expect(res.status).toBe(200);
        expect(typeof res.body.token).toBe('string');
    });

    test('wrong password and unknown email give the same 401 message', async () => {
        const wrong = await request(app).post('/api/auth/login')
            .send({ email: 'ali@example.com', password: 'WrongPass1' });
        const unknown = await request(app).post('/api/auth/login')
            .send({ email: 'nobody@example.com', password: PASSWORD });
        expect(wrong.status).toBe(401);
        expect(unknown.status).toBe(401);
        expect(wrong.body.message).toBe(unknown.body.message);
    });
});

describe('Protected routes', () => {
    test('GET /api/auth/me without a token returns 401', async () => {
        expect((await request(app).get('/api/auth/me')).status).toBe(401);
    });

    test('GET /api/auth/me with a garbage token returns 401', async () => {
        const res = await request(app).get('/api/auth/me').set(bearer('not.a.token'));
        expect(res.status).toBe(401);
    });

    test('GET /api/auth/me with a valid token returns the user', async () => {
        const { token } = await createUser('me@example.com');
        const res = await request(app).get('/api/auth/me').set(bearer(token));
        expect(res.status).toBe(200);
        expect(res.body.user.email).toBe('me@example.com');
    });

    test('customer gets 403 on an admin route, admin gets 200', async () => {
        const customer = await createUser('cust@example.com');
        const admin = await createUser('boss@example.com', 'admin');
        expect((await request(app).get('/api/admin/ping').set(bearer(customer.token))).status).toBe(403);
        expect((await request(app).get('/api/admin/ping').set(bearer(admin.token))).status).toBe(200);
    });
});
