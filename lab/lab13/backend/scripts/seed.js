require('dotenv').config();
const mongoose = require('mongoose');
const connectDatabase = require('../src/config/database');
const Sensor = require('../src/models/sensor.model');
const { seedIfEmpty } = require('../src/services/seed');
async function main() {
  await connectDatabase();
  await Sensor.init();
  await seedIfEmpty();
}
main().catch(err => {
  console.error('Seed failed:', err.name);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
