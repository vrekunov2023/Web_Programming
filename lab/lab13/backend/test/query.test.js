const test = require('node:test');
const assert = require('node:assert/strict');
const { parseQuery } = require('../src/controllers/query');

test('combines filters, sorts and paginates', () => {
  const q = parseQuery({location:'Львів', minNoise:'40', isOnline:'false', page:'2', limit:'5', sort:'noiseLevel', order:'asc'});
  assert.deepEqual(q.filter, {location:'Львів', noiseLevel:{$gte:40}, isOnline:false});
  assert.deepEqual(q.sort, {noiseLevel:1, _id:1});
  assert.equal(q.skip,5);
});
test('escapes regex metacharacters', () => {
  assert.equal(parseQuery({search:'a.*'}).filter.$or[0].name.$regex,'a\\.\\*');
});
test('rejects invalid values, operators and repeated params', () => {
  for(const q of [{page:'0'}, {limit:'101'}, {sort:'$where'}, {status:['active','inactive']}, {minBattery:'90',maxBattery:'20'}, {'$where':'x'}, {isOnline:'yes'}]) {
    assert.throws(() => parseQuery(q), {status:400});
  }
});
