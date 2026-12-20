const mongoose = require('mongoose');
async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is missing');
  }
  await mongoose.connect(process.env.MONGODB_URI, {
    dbName: process.env.MONGODB_DB || 'acoustic_guard',
    serverSelectionTimeoutMS: 10000
  });
  console.log('MongoDB connected:', mongoose.connection.name);
}
module.exports = connectDatabase;
