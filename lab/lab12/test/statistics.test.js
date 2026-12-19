const test = require('node:test');
const assert = require('node:assert/strict');
// Replace the database model with a stub; no connection or dependencies required.
const path = require.resolve('../src/models/sensor.model');
let stages, rows;
require.cache[path] = { id:path, filename:path, loaded:true, exports: { aggregate: async p => { stages=p; return rows; } } };
const c = require('../src/controllers/statistics.controller');
const response = () => ({json(data){this.data=data;}});
test('by-status groups then projects and sorts', async () => {
  rows = [{status:'active',total:10}]; const res=response(); await c.byStatus({},res);
  assert.equal(stages[0].$group._id,'$status'); assert.deepEqual(res.data,rows);
});
test('aggregate search matches, sorts and facets with correct metadata', async () => {
  rows=[{data:[{name:'Sensor-001'}],count:[{total:11}]}]; const res=response();
  await c.search({query:{location:'Львів',minNoise:'40',page:'2',limit:'5'}},res);
  assert.deepEqual(stages[0].$match,{location:'Львів',noiseLevel:{$gte:40}});
  assert.equal(stages[2].$facet.data[0].$skip,5);
  assert.equal(stages[2].$facet.data[1].$limit,5);
  assert.deepEqual(res.data.pagination,{page:2,limit:5,total:11,totalPages:3});
});
test('aggregate search handles empty results', async () => {
  rows=[{data:[],count:[]}];const res=response(); await c.search({query:{}},res);
  assert.deepEqual(res.data,{data:[],pagination:{page:1,limit:10,total:0,totalPages:0}});
});
test('summary handles empty collection', async () => {
  rows=[];const res=response(); await c.summary({},res);assert.equal(res.data.total,0);assert.equal(res.data.avgNoise,null);
});
