const { connect, clear, close, createUser, api, auth } = require('./setup');

beforeAll(connect);
afterEach(clear);
afterAll(close);

const valid = { name: 'Ada Obi', email: 'ada@example.com', password: 'Passw0rd!' };

describe('POST /api/auth/register', () => {
  it('registers a customer and returns a token without the password', async () => {
    const res = await api().post('/api/auth/register').send(valid);
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeDefined();
    expect(res.body.data.user.role).toBe('customer');
    expect(res.body.data.user.password).toBeUndefined();
  });

  it('ignores an attempt to self-assign the admin role', async () => {
    const res = await api().post('/api/auth/register').send({ ...valid, role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('customer');
  });

  it('stores the password hashed', async () => {
    await api().post('/api/auth/register').send(valid);
    const User = require('../src/models/User');
    const user = await User.findOne({ email: valid.email }).select('+password');
    expect(user.password).not.toBe(valid.password);
    expect(user.password.startsWith('$2')).toBe(true);
  });

  it('rejects a duplicate email with 409', async () => {
    await api().post('/api/auth/register').send(valid);
    const res = await api().post('/api/auth/register').send({ ...valid, email: 'ADA@example.com' });
    expect(res.status).toBe(409);
    expect(res.body).toEqual({ success: false, message: 'An account with this email already exists', data: null });
  });

  it('returns 400 with field errors for invalid data', async () => {
    const res = await api().post('/api/auth/register').send({ name: 'A', email: 'nope', password: 'weak' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Validation failed');
    const fields = res.body.errors.map((e) => e.field);
    expect(fields).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('rejects malformed JSON cleanly', async () => {
    const res = await api().post('/api/auth/register').set('Content-Type', 'application/json').send('{bad json');
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Malformed JSON in request body');
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => api().post('/api/auth/register').send(valid));

  it('logs in with correct credentials', async () => {
    const res = await api().post('/api/auth/login').send({ email: valid.email, password: valid.password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeDefined();
  });

  it('returns 401 for a wrong password', async () => {
    const res = await api().post('/api/auth/login').send({ email: valid.email, password: 'Wrong1234' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('returns the same 401 for an unknown email', async () => {
    const res = await api().post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Wrong1234' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('blocks NoSQL injection in the email field', async () => {
    const res = await api().post('/api/auth/login').send({ email: { $gt: '' }, password: valid.password });
    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the profile for a valid token', async () => {
    const { user, token } = await createUser();
    const res = await api().get('/api/auth/me').set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.data.email).toBe(user.email);
    expect(res.body.data.password).toBeUndefined();
  });

  it('returns 401 without a token', async () => {
    const res = await api().get('/api/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('returns 401 for a tampered token', async () => {
    const res = await api().get('/api/auth/me').set(auth('abc.def.ghi'));
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid token. Please log in again.');
  });
});

describe('General', () => {
  it('returns a JSON 404 for unknown routes', async () => {
    const res = await api().get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body).toEqual({ success: false, message: 'Route GET /api/nope not found', data: null });
  });

  it('serves the health check', async () => {
    const res = await api().get('/api/health');
    expect(res.status).toBe(200);
  });
});

describe('Email TLDs', () => {
  it('accepts non-IANA TLDs such as the seeded admin@foodapp.test', async () => {
    await createUser({ email: 'admin@foodapp.test' });
    const res = await api().post('/api/auth/login').send({ email: 'admin@foodapp.test', password: 'Passw0rd!' });
    expect(res.status).toBe(200);
  });
});
