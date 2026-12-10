const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const mongoSanitize = require('express-mongo-sanitize');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
const YAML = require('js-yaml');
const fs = require('fs');

const { nodeEnv, corsOrigin } = require('./config/env');
const routes = require('./routes');
const { sendSuccess } = require('./utils/apiResponse');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const openApiSpec = YAML.load(fs.readFileSync(path.join(__dirname, '..', 'docs', 'openapi.yaml'), 'utf8'));

const app = express();

// ---- Security & parsing middleware ----
app.disable('x-powered-by');
app.set('trust proxy', 1); // correct client IPs for rate limiting behind Render's proxy
app.use(helmet());
app.use(cors({ origin: corsOrigin === '*' ? '*' : corsOrigin.split(',').map((o) => o.trim()) }));
app.use(express.json({ limit: '10kb' }));
app.use(mongoSanitize()); // strips $ and . from input to block NoSQL injection
if (nodeEnv === 'development') app.use(morgan('dev'));

// ---- Routes ----
app.get('/', (req, res) => sendSuccess(res, {
  message: 'Food Ordering API is running. See /api-docs for documentation.',
}));
app.get('/api/health', (req, res) => sendSuccess(res, { message: 'OK', data: { uptime: process.uptime() } }));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, {
  customSiteTitle: 'Food Ordering API Docs',
  swaggerOptions: { persistAuthorization: true },
}));
app.get('/api-docs.json', (req, res) => res.json(openApiSpec));
app.use('/api', routes);

// ---- 404 + central error handler (must be last) ----
app.use(notFound);
app.use(errorHandler);

module.exports = app;
