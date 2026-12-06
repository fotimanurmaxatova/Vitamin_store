const { request, app, pool, resetDb, createUser, bearer, PASSWORD } = require('./helpers');

beforeAll(resetDb);
afterAll(() => pool.end());

const ali = { full_name: 'Ali Valiyev', username: 'ali_v', email: 'ali@example.com', phone: '+998 90 123 45 67', password: PASSWORD };

describe('POST /api/auth/register', () => {
    test('creates a customer and never returns the password hash', async () => {
        const res = await request(app).post('/api/auth/register').send(ali);
        expect(res.status).toBe(201);
        expect(res.body.user.role).toBe('customer');
        expect(res.body.user.username).toBe('ali_v');
        expect(res.body.user.phone).toBe('+998901234567'); // spaces removed
        expect(res.body.user.password_hash).toBeUndefined();
    });

    test('stores a bcrypt hash, not the plain password', async () => {
        const { rows } = await pool.query("SELECT password_hash FROM users WHERE email = 'ali@example.com'");
        expect(rows[0].password_hash).not.toBe(PASSWORD);
        expect(rows[0].password_hash).toMatch(/^\$2[aby]\$/);
    });

    test('rejects a duplicate email with 409', async () => {
        const res = await request(app).post('/api/auth/register').send({ ...ali, username: 'other_name' });
        expect(res.status).toBe(409);
        expect(res.body.errors[0].field).toBe('email');
    });

    test('rejects a duplicate username (case-insensitive) with 409', async () => {
        const res = await request(app).post('/api/auth/register')
            .send({ ...ali, username: 'ALI_V', email: 'ali2@example.com' });
        expect(res.status).toBe(409);
        expect(res.body.errors[0].field).toBe('username');
    });

    test.each([
        ['invalid email', { ...ali, username: 'x_one', email: 'not-an-email' }],
        ['short password', { ...ali, username: 'x_two', email: 'a@example.com', password: 'Ab1' }],
        ['password without a number', { ...ali, username: 'x_three', email: 'a@example.com', password: 'onlyletters' }],
        ['missing full_name', { ...ali, username: 'x_four', email: 'a@example.com', full_name: undefined }],
        ['username with spaces', { ...ali, username: 'bad name', email: 'a@example.com' }],
        ['too short username', { ...ali, username: 'ab', email: 'a@example.com' }],
        ['non-Uzbek phone', { ...ali, username: 'x_five', email: 'a@example.com', phone: '+1 202 555 0100' }],
        ['missing phone', { ...ali, username: 'x_six', email: 'a@example.com', phone: undefined }]
    ])('rejects %s with 400', async (_name, body) => {
        const res = await request(app).post('/api/auth/register').send(body);
        expect(res.status).toBe(400);
        expect(res.body.errors.length).toBeGreaterThan(0);
    });

    test('ignores a role sent by the client (mass assignment)', async () => {
        const res = await request(app).post('/api/auth/register')
            .send({ ...ali, username: 'evil', email: 'evil@example.com', role: 'admin' });
        expect(res.status).toBe(201);
        expect(res.body.user.role).toBe('customer');
    });
});

describe('POST /api/auth/login', () => {
    test('returns a token for correct username and password', async () => {
        const res = await request(app).post('/api/auth/login').send({ username: 'ali_v', password: PASSWORD });
        expect(res.status).toBe(200);
        expect(typeof res.body.token).toBe('string');
        expect(res.body.user.username).toBe('ali_v');
    });

    test('username is case-insensitive', async () => {
        const res = await request(app).post('/api/auth/login').send({ username: 'Ali_V', password: PASSWORD });
        expect(res.status).toBe(200);
    });

    test('login by email is not accepted', async () => {
        const res = await request(app).post('/api/auth/login').send({ email: 'ali@example.com', password: PASSWORD });
        expect(res.status).toBe(400);
    });

    test('wrong password and unknown username give the same 401 message', async () => {
        const wrong = await request(app).post('/api/auth/login').send({ username: 'ali_v', password: 'WrongPass1' });
        const unknown = await request(app).post('/api/auth/login').send({ username: 'nobody', password: PASSWORD });
        expect(wrong.status).toBe(401);
        expect(unknown.status).toBe(401);
        expect(wrong.body.message).toBe(unknown.body.message);
    });
});

describe('PATCH /api/auth/me', () => {
    test('updates name and phone but not role', async () => {
        const { token } = await createUser('profile@example.com');
        const res = await request(app).patch('/api/auth/me').set(bearer(token))
            .send({ full_name: 'New Name', phone: '+998 93 000 00 00', role: 'admin' });
        expect(res.status).toBe(200);
        expect(res.body.user.full_name).toBe('New Name');
        expect(res.body.user.phone).toBe('+998930000000');
        expect(res.body.user.role).toBe('customer');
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

describe('Saved delivery address', () => {
    test('can be saved, read back and cleared', async () => {
        const { token } = await createUser('address@example.com');
        let res = await request(app).patch('/api/auth/me').set(bearer(token))
            .send({ default_region: 'Toshkent shahri', default_city: 'Chilonzor', default_address: 'Bunyodkor 12' });
        expect(res.status).toBe(200);
        expect(res.body.user).toMatchObject({ default_region: 'Toshkent shahri', default_city: 'Chilonzor', default_address: 'Bunyodkor 12' });
        res = await request(app).get('/api/auth/me').set(bearer(token));
        expect(res.body.user.default_address).toBe('Bunyodkor 12');
        res = await request(app).patch('/api/auth/me').set(bearer(token)).send({ default_address: '' });
        expect(res.body.user.default_address).toBeNull();
        expect(res.body.user.default_city).toBe('Chilonzor');      // untouched fields stay
    });

    test('too long address is rejected', async () => {
        const { token } = await createUser('address2@example.com');
        const res = await request(app).patch('/api/auth/me').set(bearer(token)).send({ default_address: 'x'.repeat(300) });
        expect(res.status).toBe(400);
    });
});
