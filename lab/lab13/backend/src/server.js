require('dotenv').config();
const mongoose = require('mongoose');
const app = require('./app');
const connectDatabase = require('./config/database');
const Sensor = require('./models/sensor.model');
const { seedIfEmpty } = require('./services/seed');
async function start() {
  await connectDatabase();
  await Sensor.init();
  if (process.env.SEED_ON_START === 'true') await seedIfEmpty();
  const port = process.env.PORT || 3000;
  const server = app.listen(port, '0.0.0.0', () => console.log(`HTTP port ${port}`));
  let stopping = false;
  function shutdown() {
    if (stopping) return;
    stopping = true;
    const timeout = setTimeout(() => process.exit(1), 10000);
    timeout.unref();
    server.close(async () => {
      try { await mongoose.disconnect(); process.exit(0); }
      catch { process.exit(1); }
    });
  }
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}
start().catch(err => {
  console.error('Startup failed:', err.name, err.name === 'MongooseServerSelectionError'
    ? '(check Atlas Network Access, credentials and cluster status)' : '');
  process.exit(1);
});
