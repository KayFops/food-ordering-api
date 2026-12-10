const {
  connect, clear, close, createUser, createAdmin, createMenu, api, auth,
} = require('./setup');
const Food = require('../src/models/Food');

beforeAll(connect);
afterEach(clear);
afterAll(close);

describe('Orders', () => {
  let customer;
  let admin;
  let menu;

  beforeEach(async () => {
    customer = await createUser();
    admin = await createAdmin();
    menu = await createMenu();
  });

  const addToCart = (token, foodId, quantity) => api().post('/api/cart/items').set(auth(token))
    .send({ foodId: String(foodId), quantity });
  const checkout = (token, body = {}) => api().post('/api/orders').set(auth(token)).send(body);
  const setStatus = (id, status) => api().patch(`/api/admin/orders/${id}/status`).set(auth(admin.token)).send({ status });

  it('refuses to check out an empty cart', async () => {
    const res = await checkout(customer.token);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/cart is empty/);
  });

  it('places an order from the cart, snapshots prices and clears the cart', async () => {
    await addToCart(customer.token, menu.jollof._id, 2);
    await addToCart(customer.token, menu.zobo._id, 3);

    const res = await checkout(customer.token, { deliveryAddress: '5 Marina Road, Lagos', paymentMethod: 'card' });
    expect(res.status).toBe(201);
    const order = res.body.data;
    expect(order.status).toBe('pending');
    expect(order.totalAmount).toBe(2 * 3500 + 3 * 800);
    expect(order.deliveryAddress).toBe('5 Marina Road, Lagos');
    expect(order.items).toHaveLength(2);
    expect(order.statusHistory[0].status).toBe('pending');

    const cart = await api().get('/api/cart').set(auth(customer.token));
    expect(cart.body.data.items).toHaveLength(0);

    // A later price change does not affect the existing order.
    await api().put(`/api/admin/foods/${menu.jollof._id}`).set(auth(admin.token)).send({ price: 9999 });
    const fetched = await api().get(`/api/orders/${order._id}`).set(auth(customer.token));
    expect(fetched.body.data.totalAmount).toBe(9400);
    expect(fetched.body.data.items.find((i) => i.name === 'Jollof Rice').unitPrice).toBe(3500);
  });

  it('uses the profile address when none is given', async () => {
    await addToCart(customer.token, menu.zobo._id, 1);
    const res = await checkout(customer.token);
    expect(res.body.data.deliveryAddress).toBe('1 Test Street, Lagos');
  });

  it('refuses checkout if a meal became unavailable after it was added', async () => {
    await addToCart(customer.token, menu.jollof._id, 1);
    await Food.findByIdAndUpdate(menu.jollof._id, { isAvailable: false });
    const res = await checkout(customer.token);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/no longer available: Jollof Rice/);
  });

  it('validates the payment method', async () => {
    await addToCart(customer.token, menu.zobo._id, 1);
    const res = await checkout(customer.token, { paymentMethod: 'bitcoin' });
    expect(res.status).toBe(400);
  });

  it("lists only the customer's own orders and hides other customers' orders", async () => {
    await addToCart(customer.token, menu.zobo._id, 1);
    const mine = (await checkout(customer.token)).body.data;

    const other = await createUser();
    await addToCart(other.token, menu.jollof._id, 1);
    await checkout(other.token);

    const list = await api().get('/api/orders').set(auth(customer.token));
    expect(list.body.data).toHaveLength(1);
    expect(list.body.meta.total).toBe(1);

    const peek = await api().get(`/api/orders/${mine._id}`).set(auth(other.token));
    expect(peek.status).toBe(404);

    const adminList = await api().get('/api/admin/orders').set(auth(admin.token));
    expect(adminList.body.data).toHaveLength(2);
  });

  it('moves through the full lifecycle and rejects invalid transitions', async () => {
    await addToCart(customer.token, menu.jollof._id, 1);
    const { _id: id } = (await checkout(customer.token)).body.data;

    const skip = await setStatus(id, 'delivered');
    expect(skip.status).toBe(400);
    expect(skip.body.message).toMatch(/Cannot change order status from 'pending' to 'delivered'/);

    for (const status of ['confirmed', 'preparing', 'out_for_delivery', 'delivered']) {
      const res = await setStatus(id, status);
      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe(status);
    }

    const closed = await setStatus(id, 'cancelled');
    expect(closed.status).toBe(400);

    const tracked = await api().get(`/api/orders/${id}`).set(auth(customer.token));
    expect(tracked.body.data.status).toBe('delivered');
    expect(tracked.body.data.statusHistory.map((h) => h.status))
      .toEqual(['pending', 'confirmed', 'preparing', 'out_for_delivery', 'delivered']);

    const filtered = await api().get('/api/orders?status=delivered').set(auth(customer.token));
    expect(filtered.body.data).toHaveLength(1);
  });

  it('lets a customer cancel only while the order is pending', async () => {
    await addToCart(customer.token, menu.zobo._id, 1);
    const first = (await checkout(customer.token)).body.data;
    const cancelled = await api().patch(`/api/orders/${first._id}/cancel`).set(auth(customer.token));
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.data.status).toBe('cancelled');

    await addToCart(customer.token, menu.zobo._id, 1);
    const second = (await checkout(customer.token)).body.data;
    await setStatus(second._id, 'confirmed');
    const tooLate = await api().patch(`/api/orders/${second._id}/cancel`).set(auth(customer.token));
    expect(tooLate.status).toBe(400);
    expect(tooLate.body.message).toMatch(/Only pending orders can be cancelled/);
  });

  it('protects order routes by role', async () => {
    expect((await api().get('/api/orders')).status).toBe(401);
    expect((await api().get('/api/admin/orders').set(auth(customer.token))).status).toBe(403);
    expect((await api().post('/api/orders').set(auth(admin.token)).send({})).status).toBe(403);
    const badStatus = await setStatus('665f1c2ab4d3e2a1f0c9b999', 'shipped');
    expect(badStatus.status).toBe(400);
    const missing = await setStatus('665f1c2ab4d3e2a1f0c9b999', 'confirmed');
    expect(missing.status).toBe(404);
  });
});
