use('acoustic_guard');
db.sensors.aggregate([
  { $match: { location: 'Львів' } },
  { $group: { _id: '$status', total: { $sum: 1 } } },
  { $sort: { _id: 1 } }
]);
// Try $project to rename _id to status. Try $count after $match.
// Facet example on a small subset, not the final search endpoint:
db.sensors.aggregate([
  { $match: { location: 'Львів' } },
  { $facet: { firstTwo: [{ $sort: { batteryLevel: 1 } }, { $limit: 2 }],
    count: [{ $count: 'total' }] } }
]);
