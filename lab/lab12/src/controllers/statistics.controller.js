const Sensor = require('../models/sensor.model');
const { parseQuery, number, bad } = require('./query');
async function summary(req, res) {
  const [result] = await Sensor.aggregate([
    { $group: { _id: null, total: { $sum: 1 },
      active: { $sum: { $cond: [{ $eq: ['$status','active'] },1,0] } },
      inactive: { $sum: { $cond: [{ $eq: ['$status','inactive'] },1,0] } },
      lowBattery: { $sum: { $cond: [{ $lt: ['$batteryLevel',20] },1,0] } },
      avgBattery: { $avg: '$batteryLevel' },
      avgNoise: { $avg: '$noiseLevel' },
      maxNoise: { $max: '$noiseLevel' } } },
    { $project: { _id: 0 } }
  ]);
  res.json(result || { total: 0, active: 0, inactive: 0,
    lowBattery: 0, avgBattery: null, avgNoise: null, maxNoise: null });
}
async function byLocation(req, res) {
  res.json(await Sensor.aggregate([
    { $group: { _id: '$location', total: { $sum: 1 },
      avgBattery: { $avg: '$batteryLevel' },
      avgNoise: { $avg: '$noiseLevel' },
      minNoise: { $min: '$noiseLevel' },
      maxNoise: { $max: '$noiseLevel' } } },
    { $project: { _id: 0, location: '$_id', total: 1,
      avgBattery: 1, avgNoise: 1, minNoise: 1, maxNoise: 1 } },
    { $sort: { location: 1 } }
  ]));
}
async function lowBattery(req, res) {
  res.json(await Sensor.aggregate([
    { $match: { batteryLevel: { $lt: 20 } } },
    { $sort: { batteryLevel: 1, _id: 1 } },
    { $set: { isCritical: true } },
    { $project: { name: 1, location: 1, batteryLevel: 1,
      isCritical: 1 } }
  ]));
}
async function topNoise(req, res) {
  if (Object.keys(req.query).some(key => key !== 'limit')) throw bad('Unknown parameter');
  const limit = number(req.query.limit ?? '5', 'limit', 1, 100, true);
  res.json(await Sensor.aggregate([
    { $sort: { noiseLevel: -1, _id: 1 } },
    { $limit: limit },
    { $project: { name: 1, location: 1, noiseLevel: 1 } }
  ]));
}
async function byStatus(req, res) {
  res.json(await Sensor.aggregate([
    { $group: { _id: '$status', total: { $sum: 1 } } },
    { $project: { _id: 0, status: '$_id', total: 1 } },
    { $sort: { status: 1 } }
  ]));
}
async function search(req, res) {
  const { filter, sort, page, limit, skip } = parseQuery(req.query);
  const [result] = await Sensor.aggregate([
    { $match: filter },
    { $sort: sort },
    { $facet: {
      data: [
        { $skip: skip },
        { $limit: limit },
        { $project: { _id: 1, id: { $toString: '$_id' }, name: 1,
          location: 1, district: 1, status: 1, batteryLevel: 1,
          noiseLevel: 1, isOnline: 1, createdAt: 1, updatedAt: 1 } }
      ],
      count: [{ $count: 'total' }]
    } }
  ]);
  const total = result?.count[0]?.total ?? 0;
  res.json({ data: result?.data ?? [], pagination: {
    page, limit, total, totalPages: Math.ceil(total / limit)
  } });
}
module.exports = { summary, byLocation, lowBattery, topNoise,
  byStatus, search };
