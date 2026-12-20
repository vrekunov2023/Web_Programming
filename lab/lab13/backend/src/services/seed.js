const crypto = require('node:crypto');
const mongoose = require('mongoose');
const Sensor = require('../models/sensor.model');
const data = require('../../data/sensors.json');

// Stable IDs prevent duplicates if two empty-db seed runs overlap.
// Existing records (including edited demo records) are never overwritten.
async function seedIfEmpty() {
  if (await Sensor.exists({})) {
    console.log('Seed skipped: sensors collection already contains records');
    return 0;
  }
  const operations = data.map(item => {
    const hex = crypto.createHash('sha256').update('acoustic-guard-lab12:' + item.name)
      .digest('hex').slice(0, 24);
    const _id = new mongoose.Types.ObjectId(hex);
    const createdAt = new Date(item.createdAt);
    return { updateOne: { filter: { _id },
      update: { $setOnInsert: { ...item, createdAt, updatedAt: createdAt } },
      upsert: true, timestamps: false } };
  });
  const result = await Sensor.bulkWrite(operations, { timestamps: false });
  console.log(`Seed inserted ${result.upsertedCount} demo sensors`);
  return result.upsertedCount;
}
module.exports = { seedIfEmpty };
