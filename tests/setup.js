// Shared test helpers: an in-memory MongoDB and quick ways to create
// users, tokens, categories and meals.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_secret';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const Food = require('../src/models/Food');
const { signToken } = require('../src/services/auth.service');

let mongod;

async function connect() {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Promise.all(Object.values(mongoose.models).map((m) => m.syncIndexes()));
}

async function clear() {
  await Promise.all(Object.values(mongoose.connection.collections).map((c) => c.deleteMany({})));
}

async function close() {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
}

let counter = 0;
async function createUser(overrides = {}) {
  counter += 1;
  const user = await User.create({
    name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'Passw0rd!',
    address: '1 Test Street, Lagos',
    ...overrides,
  });
  return { user, token: signToken(user) };
}

const createAdmin = () => createUser({ role: 'admin', name: 'Admin' });

async function createMenu() {
  const rice = await Category.create({ name: 'Rice Dishes' });
  const drinks = await Category.create({ name: 'Drinks' });
  const jollof = await Food.create({ name: 'Jollof Rice', description: 'Smoky party jollof', price: 3500, category: rice._id });
  const fried = await Food.create({ name: 'Fried Rice', price: 4000, category: rice._id });
  const zobo = await Food.create({ name: 'Zobo', price: 800, category: drinks._id });
  const soldOut = await Food.create({ name: 'Ofada Rice', price: 3800, category: rice._id, isAvailable: false });
  return { rice, drinks, jollof, fried, zobo, soldOut };
}

const api = () => request(app);
const auth = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { connect, clear, close, createUser, createAdmin, createMenu, api, auth };
