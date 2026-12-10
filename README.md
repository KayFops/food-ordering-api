# Food Ordering API

A REST API backend for a food ordering platform. Customers browse a menu, build a cart, check out and track their orders. Restaurant admins manage the menu and move each order from *pending* to *delivered*.

Built with **Node.js, Express and MongoDB** as the TS Academy Backend Development Capstone (individual).

- **Live API:** `https://<your-render-service>.onrender.com` *(fill in after deploying)*
- **Interactive docs (Swagger):** `<live API>/api-docs`
- **Postman collection:** [`docs/postman_collection.json`](docs/postman_collection.json)

---

## Problem being solved

Small restaurants and food vendors often take orders by phone or chat. Orders get lost, prices get quoted wrongly, and customers keep calling to ask where their food is. This API gives them one reliable backend that:

- publishes an up-to-date menu with real prices and availability,
- turns a customer's cart into an order with a total calculated on the server,
- records every status change so customers can see where their order is.

## Target users

| User | What they do |
|------|--------------|
| **Customer** | Registers, browses and searches meals, manages a cart, places orders, tracks and cancels orders |
| **Admin** (restaurant staff) | Manages categories and meals, sees all orders, updates order status |

A frontend (web or mobile) would consume this API. The API itself is the product.

## MVP features

**Customer**
1. Register and log in (JWT)
2. Browse meals with search, category filter, price filter, sorting and pagination
3. View meal details
4. Add meals to a cart, change quantities, remove items
5. Check out: place an order from the cart
6. View order history and a single order's status and history
7. Cancel an order while it is still pending

**Admin**
1. Log in
2. Create, update and delete categories
3. Create, update (including price and availability) and delete meals
4. View all orders, filtered by status
5. Move orders through the lifecycle

### Business rules
- Public registration always creates a **customer**. Admin accounts are only created by the seed script, so nobody can make themselves an admin through the API.
- Unavailable or deleted meals cannot be added to the cart.
- Adding a meal already in the cart increases its quantity. Maximum 50 of one meal.
- **Checkout** re-checks that every meal is still available, takes prices from the database (never from the client), computes the total on the server, saves a **snapshot** of each meal's name and price in the order, and empties the cart.
- Later menu price changes or meal deletions never change past orders.
- Order status follows a fixed lifecycle. Any other change is rejected with `400`:

  ```
  pending ──► confirmed ──► preparing ──► out_for_delivery ──► delivered
     │            │
     └──► cancelled ◄┘
  ```
- Customers can cancel only their **own** orders, and only while **pending**.
- Asking for another customer's order returns `404`, so customers can't find out which order IDs exist.
- A category can't be deleted while it still has meals (`409`).

## Technology stack

| Concern | Choice |
|---------|--------|
| Runtime / framework | Node.js 18+, Express 4 |
| Database | MongoDB with Mongoose ODM |
| Auth | JSON Web Tokens (`jsonwebtoken`), passwords hashed with `bcryptjs` (12 rounds) |
| Validation | Joi |
| Security middleware | helmet, cors, express-rate-limit, express-mongo-sanitize, 10 kb body limit |
| Docs | OpenAPI 3 (Swagger UI at `/api-docs`), Postman collection |
| Tests | Jest, Supertest, mongodb-memory-server |
| Deployment | Render (web service) + MongoDB Atlas |

## Architecture

Each request passes through clearly separated layers:

```
Client request
   ↓
Route            src/routes/*           URL + HTTP method → middleware chain
   ↓
Middleware       src/middleware/        protect (JWT) → authorize(role) → validate(Joi)
   ↓
Controller       src/controllers/       reads req, calls a service, sends the response
   ↓
Service          src/services/          business rules (cart limits, checkout, status lifecycle)
   ↓
Model / DB       src/models/            Mongoose schemas, indexes, constraints
   ↓
Response         utils/apiResponse.js   { success, message, data, meta? }
                 middleware/errorHandler.js turns every error into the same shape
```

```
food-ordering-api/
├── src/
│   ├── app.js                 Express app: security middleware, routes, docs, error handler
│   ├── server.js              Connects to MongoDB, then starts listening
│   ├── config/                env.js (loads & checks env vars), db.js
│   ├── models/                User, Category, Food, Cart, Order
│   ├── validations/           Joi schemas for every request body / query / param
│   ├── middleware/            auth.js (protect, authorize), validate.js, errorHandler.js
│   ├── services/              auth, category, food, cart, order: all business logic
│   ├── controllers/           Thin HTTP handlers
│   ├── routes/                auth, categories, foods, cart, orders, admin
│   └── utils/                 ApiError, apiResponse, asyncHandler, pagination, escapeRegex
├── scripts/seed.js            Creates the admin account, categories and sample meals
├── tests/                     Jest + Supertest suites (in-memory MongoDB)
├── docs/                      openapi.yaml, postman_collection.json
├── render.yaml                Render deployment blueprint
└── .env.example               Required environment variables (no real secrets)
```

**Why services are separate from controllers:** controllers only deal with HTTP. Services hold the rules, so they can be reused (for example, checkout calls the cart service to empty the cart) and read without HTTP details getting in the way.

## Database design

```
User 1 ── 1 Cart          Cart.items[] ──► Food
User 1 ── * Order         Order.items[] ──► Food (+ name/price snapshot)
Category 1 ── * Food
```

| Collection | Key fields | Constraints and indexes |
|-----------|-----------|-----------------------|
| **users** | name, email, password, role, phone, address | `email` unique + lowercase; `password` hashed, `select:false`, removed from JSON; `role` enum `customer`/`admin` |
| **categories** | name, description | `name` unique |
| **foods** | name, description, price, category → Category, imageUrl, isAvailable | `price` > 0; index `{category, isAvailable}`, index `{name}` |
| **carts** | user → User, items[{ food → Food, quantity }] | `user` unique (one cart per user); `quantity` ≥ 1 |
| **orders** | user → User, items[{ food, name, unitPrice, quantity, subtotal }], totalAmount, deliveryAddress, paymentMethod, status, statusHistory[{ status, changedAt, changedBy }] | `status` and `paymentMethod` enums; at least one item; indexes `{user, createdAt}` and `{status, createdAt}` |

All collections have `createdAt` / `updatedAt` timestamps.

## Installation

Prerequisites: **Node.js 18+** and a MongoDB database (local MongoDB, Docker, or a free MongoDB Atlas cluster).

```bash
git clone https://github.com/<your-username>/food-ordering-api.git
cd food-ordering-api
npm install
cp .env.example .env      # then edit .env
npm run seed              # creates the admin account, categories and meals
npm run dev               # or: npm start
```

The API runs at `http://localhost:5000`. The docs are at `http://localhost:5000/api-docs`.

## Environment variables

| Variable | Required | Example | Purpose |
|----------|----------|---------|---------|
| `MONGO_URI` | yes | `mongodb+srv://user:pass@cluster.x.mongodb.net/food_ordering` | Database connection string |
| `JWT_SECRET` | yes | a long random string | Signs authentication tokens |
| `JWT_EXPIRES_IN` | no | `1d` | Token lifetime (default `1d`) |
| `PORT` | no | `5000` | HTTP port (Render sets this itself) |
| `NODE_ENV` | no | `development` / `production` | Enables request logging in development |
| `CORS_ORIGIN` | no | `*` or `https://app.example.com` | Allowed origins, comma-separated |
| `ADMIN_NAME` / `ADMIN_EMAIL` / `ADMIN_PASSWORD` | for seeding | `admin@foodapp.test` / strong password | Admin account the seed script creates |

The server refuses to start if `MONGO_URI` or `JWT_SECRET` is missing. `.env` is in `.gitignore` and is never committed. Generate a secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Running the application

| Command | What it does |
|---------|--------------|
| `npm run dev` | Start with auto-reload (nodemon) |
| `npm start` | Start for production |
| `npm run seed` | Add the admin account, 4 categories and 9 meals (skips any that already exist) |
| `npm run seed:reset` | Delete all categories, meals, carts and orders, then seed again |
| `npm test` | Run the automated tests |
| `npm run test:coverage` | Run the tests with a coverage report |

## API documentation

Full interactive documentation is served at **`/api-docs`**, generated from [`docs/openapi.yaml`](docs/openapi.yaml). Every endpoint lists its purpose, whether it needs authentication, request body, path and query parameters, and success and error responses. The raw spec is at `/api-docs.json`.

**Authentication:** send `Authorization: Bearer <token>`, using the token returned by register or login. In Swagger, click **Authorize**.

### Response format

```json
// Success
{ "success": true, "message": "Meal created successfully", "data": { "_id": "...", "name": "Meat Pie", "price": 1200 } }

// Paginated list
{ "success": true, "message": "Meals retrieved", "data": [ ... ],
  "meta": { "page": 1, "limit": 10, "total": 9, "totalPages": 1 } }

// Error
{ "success": false, "message": "Meal not found", "data": null }

// Validation error
{ "success": false, "message": "Validation failed", "data": null,
  "errors": [ { "field": "price", "message": "price must be a positive number" } ] }
```

| Status | When |
|--------|------|
| 200 / 201 | Success / created |
| 400 | Validation failed, invalid ID, malformed JSON, or a business rule was broken (empty cart, invalid status change, …) |
| 401 | Missing, invalid or expired token; wrong email or password |
| 403 | Logged in, but your role can't do this |
| 404 | Resource or route not found |
| 409 | Duplicate email or category, or a category still has meals |
| 429 | Too many login/register attempts |
| 500 | Unexpected error. A generic message is returned; details are only logged on the server |

### Endpoints

| Method | Endpoint | Auth | Purpose |
|--------|----------|------|---------|
| GET | `/api/health` | – | Health check |
| POST | `/api/auth/register` | – | Register a customer → user + token |
| POST | `/api/auth/login` | – | Log in → user + token |
| GET | `/api/auth/me` | Any user | Current user's profile |
| GET | `/api/categories` | – | List categories |
| GET | `/api/foods` | – | Browse available meals. Query: `search`, `category` (id or name), `minPrice`, `maxPrice`, `sort` (`price`, `-price`, `name`, `-name`, `newest`, `oldest`), `page`, `limit` |
| GET | `/api/foods/:id` | – | Meal details |
| GET | `/api/cart` | Customer | View cart with live totals |
| POST | `/api/cart/items` | Customer | Add a meal `{ foodId, quantity }` |
| PATCH | `/api/cart/items/:foodId` | Customer | Set quantity `{ quantity }` |
| DELETE | `/api/cart/items/:foodId` | Customer | Remove a meal |
| DELETE | `/api/cart` | Customer | Empty the cart |
| POST | `/api/orders` | Customer | Check out `{ deliveryAddress?, paymentMethod? }` |
| GET | `/api/orders` | Customer | My orders. Query: `status`, `page`, `limit` |
| GET | `/api/orders/:id` | Customer | Track one of my orders |
| PATCH | `/api/orders/:id/cancel` | Customer | Cancel a pending order |
| POST | `/api/admin/categories` | Admin | Create a category |
| PUT | `/api/admin/categories/:id` | Admin | Update a category |
| DELETE | `/api/admin/categories/:id` | Admin | Delete an empty category |
| GET | `/api/admin/foods` | Admin | All meals, including unavailable ones. Query: `available`, `search`, `category`, `page`, `limit` |
| POST | `/api/admin/foods` | Admin | Create a meal |
| PUT | `/api/admin/foods/:id` | Admin | Update a meal (price, availability, …) |
| DELETE | `/api/admin/foods/:id` | Admin | Delete a meal |
| GET | `/api/admin/orders` | Admin | All orders. Query: `status`, `page`, `limit` |
| GET | `/api/admin/orders/:id` | Admin | Any order, with customer details |
| PATCH | `/api/admin/orders/:id/status` | Admin | Change status `{ status }` |

### Complete business flow (walkthrough)

```
Register ─► Login (token) ─► GET /api/categories ─► GET /api/foods ─► POST /api/cart/items
   ─► GET /api/cart ─► POST /api/orders ─► GET /api/orders/:id  (status: pending)
Admin: Login ─► PATCH /api/admin/orders/:id/status  confirmed ─► preparing ─► out_for_delivery ─► delivered
Customer: GET /api/orders/:id  (status: delivered, full statusHistory)
```

The Postman collection runs exactly this flow, including the expected failures (bad input, wrong role, invalid status change). Import `docs/postman_collection.json`, set the `baseUrl` and `adminPassword` collection variables, and run it with the **Collection Runner**.

## Security

- Passwords are hashed with bcrypt. They are never stored in plain text and never returned (`select:false` plus a `toJSON` transform).
- JWT authentication on every private route. Role checks (`authorize('admin')`, `authorize('customer')`) run on the server.
- Every body, query and path parameter is validated with Joi. Unknown fields are removed, so a client can't send `role: "admin"`.
- `express-mongo-sanitize` blocks NoSQL operator injection (`{"$gt": ""}`). Search text is regex-escaped.
- `helmet` sets secure headers. `x-powered-by` is disabled. CORS is configurable. Request bodies are limited to 10 kb.
- Login and register are rate limited to 20 requests per 15 minutes per IP.
- Login returns the same message for an unknown email and a wrong password.
- The central error handler never sends stack traces or raw database errors to the client.
- Secrets live only in environment variables. `.env` is git-ignored.

## Testing

```bash
npm test
```

47 automated tests (Jest + Supertest) run against an **in-memory MongoDB**, so no database setup is needed and each test starts with an empty database.

| Suite | Covers |
|-------|--------|
| `tests/auth.test.js` | Registration, password hashing, role cannot be self-assigned, duplicate email (409), validation errors (400), malformed JSON, login success/failure, NoSQL injection attempt, protected route with no, valid or tampered token, unknown routes (404) |
| `tests/catalog.test.js` | Only available meals listed, pagination meta, search (incl. regex characters), category and price filters, invalid id (400), not found (404), admin CRUD for meals and categories, 401/403 for non-admins, input validation, category-in-use protection |
| `tests/cart.test.js` | Add / increment / update / remove / clear, server-side totals, unavailable and missing meals, quantity limits, separate carts per user, role protection |
| `tests/orders.test.js` | Empty-cart checkout, order creation with price snapshot and cart clearing, profile address fallback, meal becoming unavailable before checkout, own-orders-only, full status lifecycle, invalid transitions, customer cancellation rules, role protection |

Manual testing: Swagger UI (`/api-docs`) or the Postman collection, which includes test assertions on every request.

## Deployment (Render + MongoDB Atlas)

1. **MongoDB Atlas:** create a free M0 cluster, add a database user, and under *Network Access* allow `0.0.0.0/0` (Render's IPs change). Copy the connection string and add a database name, e.g. `.../food_ordering?retryWrites=true&w=majority`.
2. **GitHub:** push this repository.
3. **Render:** *New → Blueprint* and select the repository. Render reads `render.yaml`, generates `JWT_SECRET` and asks for `MONGO_URI`. (Or: *New → Web Service*, build `npm ci --omit=dev`, start `npm start`, and add the environment variables by hand.)
4. **Seed production once**, from your machine with the production `MONGO_URI` and a strong `ADMIN_PASSWORD` in your local `.env`: `npm run seed`.
5. Open `https://<service>.onrender.com/api/health` and `/api-docs`.

The free Render plan sleeps when idle, so the first request after a pause can take about 30 seconds.

## License

MIT
