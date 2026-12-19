import { Router } from 'express';
import sensors from '../data/sensors.js';

const router = Router();
let nextId = Math.max(0, ...sensors.map((sensor) => sensor.id)) + 1;

function validSensor(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;

  return typeof data.name === 'string' && data.name.trim() !== ''
    && typeof data.district === 'string' && data.district.trim() !== ''
    && typeof data.noiseLevel === 'number'
    && Number.isFinite(data.noiseLevel)
    && data.noiseLevel >= 0 && data.noiseLevel <= 120
    && (data.status === 'active' || data.status === 'inactive');
}

function parseId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

router.get('/', (req, res) => {
  const { status, district } = req.query;

  if ((status !== undefined && typeof status !== 'string')
    || (district !== undefined && typeof district !== 'string')) {
    return res.status(400).json({ message: 'Invalid sensor filters' });
  }

  let result = sensors;
  if (status !== undefined) {
    result = result.filter((sensor) => sensor.status === status);
  }
  if (district !== undefined) {
    const requestedDistrict = district.trim().toLocaleLowerCase('uk-UA');
    result = result.filter((sensor) =>
      sensor.district.toLocaleLowerCase('uk-UA') === requestedDistrict
    );
  }

  res.json(result);
});

// Статичні маршрути розміщуємо раніше за /:id.
router.get('/stats', (req, res) => {
  const total = sensors.length;
  const active = sensors.filter((sensor) => sensor.status === 'active').length;
  const inactive = sensors.filter((sensor) => sensor.status === 'inactive').length;
  const sum = sensors.reduce((value, sensor) => value + sensor.noiseLevel, 0);
  const averageNoiseLevel = total ? Number((sum / total).toFixed(2)) : 0;

  res.json({ total, active, inactive, averageNoiseLevel });
});

// Збережено додаткові GET-маршрути попередньої лабораторної.
router.get('/active', (req, res) => {
  res.json(sensors.filter((sensor) => sensor.status === 'active'));
});

router.get('/district/:district', (req, res) => {
  const district = req.params.district.trim().toLocaleLowerCase('uk-UA');
  res.json(sensors.filter((sensor) =>
    sensor.district.toLocaleLowerCase('uk-UA') === district
  ));
});

router.get('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: 'Invalid sensor ID' });
  }

  const sensor = sensors.find((item) => item.id === id);
  if (!sensor) {
    return res.status(404).json({ message: 'Sensor not found' });
  }

  res.json(sensor);
});

router.post('/', (req, res) => {
  if (!validSensor(req.body)) {
    return res.status(400).json({ message: 'Invalid sensor data' });
  }

  const { name, district, noiseLevel, status } = req.body;
  const sensor = {
    id: nextId++,
    name: name.trim(),
    district: district.trim(),
    noiseLevel,
    status
  };
  sensors.push(sensor);
  res.status(201).json(sensor);
});

router.put('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: 'Invalid sensor ID' });
  }

  const sensor = sensors.find((item) => item.id === id);
  if (!sensor) {
    return res.status(404).json({ message: 'Sensor not found' });
  }
  if (!validSensor(req.body)) {
    return res.status(400).json({ message: 'Invalid sensor data' });
  }

  const { name, district, noiseLevel, status } = req.body;
  sensor.name = name.trim();
  sensor.district = district.trim();
  sensor.noiseLevel = noiseLevel;
  sensor.status = status;
  res.json(sensor);
});

router.delete('/:id', (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) {
    return res.status(400).json({ message: 'Invalid sensor ID' });
  }

  const index = sensors.findIndex((sensor) => sensor.id === id);
  if (index === -1) {
    return res.status(404).json({ message: 'Sensor not found' });
  }

  sensors.splice(index, 1);
  res.status(204).send();
});

export default router;
