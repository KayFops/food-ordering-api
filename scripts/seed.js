/* Seeds the database with an admin account, categories and meals.
 * Usage: npm run seed            (adds anything missing)
 *        npm run seed -- --reset (wipes categories, meals, carts and orders first)
 */
const mongoose = require('mongoose');
const { mongoUri } = require('../src/config/env');
const User = require('../src/models/User');
const Category = require('../src/models/Category');
const Food = require('../src/models/Food');
const Cart = require('../src/models/Cart');
const Order = require('../src/models/Order');

const categories = [
  { name: 'Rice Dishes', description: 'Jollof, fried rice and more' },
  { name: 'Soups & Swallow', description: 'Traditional soups served with swallow' },
  { name: 'Grills', description: 'Suya, chicken and fish from the grill' },
  { name: 'Drinks', description: 'Soft drinks, juices and zobo' },
];

const meals = [
  { name: 'Jollof Rice & Chicken', price: 3500, category: 'Rice Dishes', description: 'Smoky party jollof with grilled chicken and plantain' },
  { name: 'Fried Rice & Turkey', price: 4200, category: 'Rice Dishes', description: 'Vegetable fried rice with peppered turkey' },
  { name: 'Ofada Rice & Ayamase', price: 3800, category: 'Rice Dishes', description: 'Local rice with green pepper stew' },
  { name: 'Egusi Soup & Pounded Yam', price: 4000, category: 'Soups & Swallow', description: 'Melon seed soup with assorted meat' },
  { name: 'Efo Riro & Amala', price: 3600, category: 'Soups & Swallow', description: 'Spinach stew with amala' },
  { name: 'Beef Suya (Large)', price: 3000, category: 'Grills', description: 'Spicy skewered beef with onions and yaji' },
  { name: 'Grilled Croaker Fish', price: 6500, category: 'Grills', description: 'Whole croaker with pepper sauce' },
  { name: 'Chapman', price: 1500, category: 'Drinks', description: 'Classic Nigerian cocktail (non-alcoholic)' },
  { name: 'Zobo (50cl)', price: 800, category: 'Drinks', description: 'Chilled hibiscus drink' },
];

async function seed() {
  await mongoose.connect(mongoUri);
  console.log('Connected');

  if (process.argv.includes('--reset')) {
    await Promise.all([Order.deleteMany({}), Cart.deleteMany({}), Food.deleteMany({}), Category.deleteMany({})]);
    console.log('Cleared categories, meals, carts and orders');
  }

  const adminEmail = (process.env.ADMIN_EMAIL || 'admin@foodapp.test').toLowerCase();
  if (!(await User.exists({ email: adminEmail }))) {
    if (!process.env.ADMIN_PASSWORD) throw new Error('Set ADMIN_PASSWORD in .env before seeding');
    await User.create({
      name: process.env.ADMIN_NAME || 'Site Admin',
      email: adminEmail,
      password: process.env.ADMIN_PASSWORD,
      role: 'admin',
    });
    console.log(`Admin created: ${adminEmail}`);
  } else {
    console.log(`Admin already exists: ${adminEmail}`);
  }

  const categoryIds = {};
  for (const c of categories) {
    const doc = await Category.findOneAndUpdate({ name: c.name }, c, { upsert: true, new: true });
    categoryIds[c.name] = doc._id;
  }

  let added = 0;
  for (const m of meals) {
    if (!(await Food.exists({ name: m.name }))) {
      await Food.create({ ...m, category: categoryIds[m.category] });
      added += 1;
    }
  }
  console.log(`Categories: ${categories.length}, meals added: ${added}`);
}

seed()
  .catch((err) => { console.error('Seed failed:', err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
