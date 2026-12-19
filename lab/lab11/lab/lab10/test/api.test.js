import test from 'node:test';
import assert from 'node:assert/strict';
import app from '../src/app.js';
import sensors from '../src/data/sensors.js';

test('REST API: CRUD, validation, filters and statistics', async (t) => {
  const original = structuredClone(sensors);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const payload = {name:'  Сенсор Парк  ',district:'Галицький',noiseLevel:54,status:'active'};
  async function request(method, path, body, raw = false) {
    const response = await fetch(base + path, {
      method, headers: body === undefined ? {} : {'Content-Type':'application/json'},
      body: body === undefined ? undefined : raw ? body : JSON.stringify(body)
    });
    const text = await response.text();
    return {status:response.status, body:text ? JSON.parse(text) : null, text};
  }
  async function check(name, method, path, body, status, verify, raw) {
    await t.test(name, async () => {
      const result = await request(method,path,body,raw);
      assert.equal(result.status,status);
      if (verify) verify(result);
    });
  }
  try {
    await check('Root', 'GET','/',undefined,200,r=>assert.match(r.body.message,/Acoustic Watch/));
    await check('Initial list', 'GET','/api/sensors',undefined,200,r=>assert.equal(r.body.length,5));
    await check('Read ID 1','GET','/api/sensors/1',undefined,200,r=>assert.equal(r.body.id,1));
    await check('Initial statistics','GET','/api/sensors/stats',undefined,200,r=>assert.deepEqual(r.body,{total:5,active:4,inactive:1,averageNoiseLevel:66.4}));
    await check('Status filter','GET','/api/sensors?status=active',undefined,200,r=>{assert.equal(r.body.length,4);assert.ok(r.body.every(s=>s.status==='active'));});
    await check('District filter','GET','/api/sensors?district='+encodeURIComponent('Галицький'),undefined,200,r=>assert.deepEqual(r.body.map(s=>s.id),[1]));
    await check('Combined filters','GET','/api/sensors?status=inactive&district='+encodeURIComponent('Галицький'),undefined,200,r=>assert.deepEqual(r.body,[]));
    await check('No matches','GET','/api/sensors?district=none',undefined,200,r=>assert.deepEqual(r.body,[]));
    let id;
    await check('Create; server ID; trim strings','POST','/api/sensors',{...payload,id:900},201,r=>{id=r.body.id;assert.equal(id,6);assert.equal(r.body.name,'Сенсор Парк');});
    await check('Read created sensor','GET',`/api/sensors/${id}`,undefined,200,r=>assert.equal(r.body.noiseLevel,54));
    const replacement = {name:'Сенсор Парк Оновлений',district:'Личаківський',noiseLevel:63,status:'inactive'};
    await check('Full replacement; unchanged ID','PUT',`/api/sensors/${id}`,{...replacement,id:900},200,r=>assert.deepEqual(r.body,{id,...replacement}));
    for (const [name,patch] of [['Empty name',{name:' '}],['Noise string',{noiseLevel:'70'}],['Noise too high',{noiseLevel:150}],['Noise negative',{noiseLevel:-1}],['Unknown status',{status:'unknown'}],['Empty district',{district:''}]]) {
      await check(name,'POST','/api/sensors',{...payload,...patch},400,r=>assert.equal(r.body.message,'Invalid sensor data'));
    }
    await check('PUT invalid status','PUT','/api/sensors/1',{...payload,status:'unknown'},400);
    await check('PUT requires all fields','PUT','/api/sensors/1',{name:'Only name'},400);
    await check('Invalid JSON','POST','/api/sensors','{"name":',400,r=>assert.equal(r.body.message,'Invalid JSON'),true);
    await check('Array body','POST','/api/sensors',[],400);
    await check('Invalid ID','GET','/api/sensors/abc',undefined,400);
    await check('Zero ID','GET','/api/sensors/0',undefined,400);
    await check('Missing ID','GET','/api/sensors/999',undefined,404);
    await check('Unknown route','GET','/missing',undefined,404);
    await check('Delete with empty response','DELETE',`/api/sensors/${id}`,undefined,204,r=>assert.equal(r.text,''));
    await check('Read deleted sensor','GET',`/api/sensors/${id}`,undefined,404);
    await check('Never reuse issued ID','POST','/api/sensors',payload,201,r=>assert.equal(r.body.id,id+1));
    for (const sensor of [...sensors]) await request('DELETE',`/api/sensors/${sensor.id}`);
    await check('Empty statistics','GET','/api/sensors/stats',undefined,200,r=>assert.deepEqual(r.body,{total:0,active:0,inactive:0,averageNoiseLevel:0}));
  } finally {
    sensors.splice(0,sensors.length,...original);
    await new Promise(resolve=>server.close(resolve));
  }
});
