const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const routes = require('./routes/sensor.routes');
const app = express();
app.disable('x-powered-by');
const origins = (process.env.CORS_ORIGIN || 'http://localhost:4200').split(',').map(s => s.trim()).filter(origin => origin && origin !== '*');
app.use(cors({ origin: origins }));
app.use(express.json({ limit: '32kb' }));
app.get('/', (req, res) => res.json({ service: 'Acoustic Guard',
  endpoints: ['/health', '/api/sensors', '/api/sensors/search',
    '/api/sensors/statistics/summary', '/api/sensors/statistics/by-location',
    '/api/sensors/statistics/by-status', '/api/sensors/statistics/low-battery',
    '/api/sensors/statistics/top-noise'] }));
app.get('/health', (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'unavailable',
    database: connected ? 'connected' : 'disconnected'
  });
});
app.use('/api/sensors', routes);
app.use((req, res) => res.status(404).json({ error: 'Route not found' }));
app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err.name === 'ValidationError' || err.name === 'CastError') {
    return res.status(400).json({ error: err.message });
  }
  if (err.status >= 400 && err.status < 500) {
    return res.status(err.status).json({ error: err.message });
  }
  console.error(err.name);
  res.status(500).json({ error: 'Internal server error' });
});
module.exports = app;
