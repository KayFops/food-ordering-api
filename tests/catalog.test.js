const {
  connect, clear, close, createUser, createAdmin, createMenu, api, auth,
} = require('./setup');

beforeAll(connect);
afterEach(clear);
afterAll(close);

describe('Public menu', () => {
  let menu;
  beforeEach(async () => { menu = await createMenu(); });

  it('lists only available meals with pagination meta', async () => {
    const res = await api().get('/api/foods');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data.map((f) => f.name)).not.toContain('Ofada Rice');
    expect(res.body.meta).toEqual({ page: 1, limit: 10, total: 3, totalPages: 1 });
  });

  it('paginates', async () => {
    const res = await api().get('/api/foods?limit=2&page=2&sort=price');
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('Fried Rice');
    expect(res.body.meta.totalPages).toBe(2);
  });

  it('searches by name/description, case-insensitive', async () => {
    const res = await api().get('/api/foods?search=JOLL');
    expect(res.body.data.map((f) => f.name)).toEqual(['Jollof Rice']);
  });

  it('treats regex characters in search literally', async () => {
    const res = await api().get('/api/foods?search=.*');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(0);
  });

  it('filters by category name or id, and by price range', async () => {
    const byName = await api().get('/api/foods?category=drinks');
    expect(byName.body.data.map((f) => f.name)).toEqual(['Zobo']);

    const byId = await api().get(`/api/foods?category=${menu.rice._id}`);
    expect(byId.body.data).toHaveLength(2);

    const byPrice = await api().get('/api/foods?minPrice=1000&maxPrice=3600');
    expect(byPrice.body.data.map((f) => f.name)).toEqual(['Jollof Rice']);
  });

  it('rejects maxPrice below minPrice', async () => {
    const res = await api().get('/api/foods?minPrice=5000&maxPrice=100');
    expect(res.status).toBe(400);
  });

  it('gets one meal with its category', async () => {
    const res = await api().get(`/api/foods/${menu.jollof._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.category.name).toBe('Rice Dishes');
  });

  it('returns 400 for an invalid id and 404 for a missing meal', async () => {
    expect((await api().get('/api/foods/123')).status).toBe(400);
    const missing = await api().get('/api/foods/665f1c2ab4d3e2a1f0c9b999');
    expect(missing.status).toBe(404);
    expect(missing.body.message).toBe('Meal not found');
  });

  it('lists categories', async () => {
    const res = await api().get('/api/categories');
    expect(res.body.data.map((c) => c.name)).toEqual(['Drinks', 'Rice Dishes']);
  });
});

describe('Admin menu management', () => {
  let admin;
  let customer;
  let menu;
  beforeEach(async () => {
    admin = await createAdmin();
    customer = await createUser();
    menu = await createMenu();
  });

  it('blocks unauthenticated (401) and customers (403)', async () => {
    const body = { name: 'Meat Pie', price: 1200, category: String(menu.rice._id) };
    expect((await api().post('/api/admin/foods').send(body)).status).toBe(401);
    const res = await api().post('/api/admin/foods').set(auth(customer.token)).send(body);
    expect(res.status).toBe(403);
    expect(res.body.message).toBe('You do not have permission to perform this action');
  });

  it('creates, updates and deletes a meal', async () => {
    const created = await api().post('/api/admin/foods').set(auth(admin.token))
      .send({ name: 'Meat Pie', price: 1200, category: String(menu.rice._id) });
    expect(created.status).toBe(201);
    const id = created.body.data._id;

    const updated = await api().put(`/api/admin/foods/${id}`).set(auth(admin.token)).send({ price: 1500, isAvailable: false });
    expect(updated.status).toBe(200);
    expect(updated.body.data.price).toBe(1500);
    expect(updated.body.data.isAvailable).toBe(false);

    const all = await api().get('/api/admin/foods?available=false').set(auth(admin.token));
    expect(all.body.data.map((f) => f.name)).toEqual(expect.arrayContaining(['Meat Pie', 'Ofada Rice']));

    expect((await api().delete(`/api/admin/foods/${id}`).set(auth(admin.token))).status).toBe(200);
    expect((await api().get(`/api/foods/${id}`)).status).toBe(404);
  });

  it('validates meal input', async () => {
    const res = await api().post('/api/admin/foods').set(auth(admin.token)).send({ name: 'X', price: -5 });
    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual(expect.arrayContaining(['name', 'price', 'category']));
  });

  it('rejects a meal whose category does not exist', async () => {
    const res = await api().post('/api/admin/foods').set(auth(admin.token))
      .send({ name: 'Ghost meal', price: 100, category: '665f1c2ab4d3e2a1f0c9b999' });
    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Category does not exist');
  });

  it('rejects an empty update', async () => {
    const res = await api().put(`/api/admin/foods/${menu.jollof._id}`).set(auth(admin.token)).send({});
    expect(res.status).toBe(400);
  });

  it('manages categories and blocks deleting one that has meals', async () => {
    const created = await api().post('/api/admin/categories').set(auth(admin.token)).send({ name: 'Pastries' });
    expect(created.status).toBe(201);

    const dup = await api().post('/api/admin/categories').set(auth(admin.token)).send({ name: 'pastries' });
    expect(dup.status).toBe(409);

    const blocked = await api().delete(`/api/admin/categories/${menu.rice._id}`).set(auth(admin.token));
    expect(blocked.status).toBe(409);

    const ok = await api().delete(`/api/admin/categories/${created.body.data._id}`).set(auth(admin.token));
    expect(ok.status).toBe(200);
  });
});
