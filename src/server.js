const app = require('./app');
const connectDB = require('./config/db');
const { port, mongoUri } = require('./config/env');

async function start() {
  try {
    await connectDB(mongoUri);
    app.listen(port, () => console.log(`Server listening on port ${port}`));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

start();
