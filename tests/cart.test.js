const {
  connect, clear, close, createUser, createAdmin, createMenu, api, auth,
} = require('./setup');

beforeAll(connect);
afterEach(clear);
afterAll(close);

describe('Cart', () => {
  let customer;
  let menu;
  beforeEach(async () => {
    customer = await createUser();
    menu = await createMenu();
  });

  const add = (foodId, quantity) => api().post('/api/cart/items').set(auth(customer.token))
    .send({ foodId: String(foodId), quantity });

  it('starts empty', async () => {
    const res = await api().get('/api/cart').set(auth(customer.token));
    expect(res.status).toBe(200);
    expect(res.body.data.items).toEqual([]);
    expect(res.body.data.totalAmount).toBe(0);
  });

  it('adds meals, increments an existing line and totals with server prices', async () => {
    await add(menu.jollof._id, 2);
    await add(menu.zobo._id, 1);
    const res = await add(menu.jollof._id, 1);
    expect(res.status).toBe(200);
    const jollofLine = res.body.data.items.find((i) => i.food.name === 'Jollof Rice');
    expect(jollofLine.quantity).toBe(3);
    expect(jollofLine.subtotal).toBe(10500);
    expect(res.body.data.totalItems).toBe(4);
    expect(res.body.data.totalAmount).toBe(11300);
  });

  it('defaults quantity to 1', async () => {
    const res = await api().post('/api/cart/items').set(auth(customer.token)).send({ foodId: String(menu.zobo._id) });
    expect(res.body.data.items[0].quantity).toBe(1);
  });

  it('rejects unavailable meals and missing meals', async () => {
    const unavailable = await add(menu.soldOut._id, 1);
    expect(unavailable.status).toBe(400);
    expect(unavailable.body.message).toBe('Ofada Rice is currently unavailable');

    const missing = await add('665f1c2ab4d3e2a1f0c9b999', 1);
    expect(missing.status).toBe(404);
  });

  it('enforces quantity limits', async () => {
    expect((await add(menu.jollof._id, 0)).status).toBe(400);
    expect((await add(menu.jollof._id, 51)).status).toBe(400);
    await add(menu.jollof._id, 45);
    const over = await add(menu.jollof._id, 10);
    expect(over.status).toBe(400);
    expect(over.body.message).toBe('You can order at most 50 of a single meal');
  });

  it('updates, removes and clears items', async () => {
    await add(menu.jollof._id, 1);
    await add(menu.zobo._id, 1);

    const updated = await api().patch(`/api/cart/items/${menu.jollof._id}`).set(auth(customer.token)).send({ quantity: 4 });
    expect(updated.body.data.items.find((i) => i.food.name === 'Jollof Rice').quantity).toBe(4);

    const removed = await api().delete(`/api/cart/items/${menu.zobo._id}`).set(auth(customer.token));
    expect(removed.body.data.items).toHaveLength(1);

    const notInCart = await api().delete(`/api/cart/items/${menu.zobo._id}`).set(auth(customer.token));
    expect(notInCart.status).toBe(404);

    await api().delete('/api/cart').set(auth(customer.token));
    const after = await api().get('/api/cart').set(auth(customer.token));
    expect(after.body.data.items).toHaveLength(0);
  });

  it('keeps carts separate per user', async () => {
    await add(menu.jollof._id, 1);
    const other = await createUser();
    const res = await api().get('/api/cart').set(auth(other.token));
    expect(res.body.data.items).toHaveLength(0);
  });

  it('requires a customer login', async () => {
    expect((await api().get('/api/cart')).status).toBe(401);
    const admin = await createAdmin();
    expect((await api().get('/api/cart').set(auth(admin.token))).status).toBe(403);
  });
});
