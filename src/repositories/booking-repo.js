const { db, resolveIncludes } = require('../lib/json-db');

const DEFAULT_INCLUDE = [
  { model: { name: 'User' }, attributes: ['id', 'name', 'email', 'mobile'] },
  { model: { name: 'Location' }, attributes: ['id', 'name', 'city', 'state'] },
  { model: { name: 'ParkingSlot' }, attributes: ['id', 'slot_number', 'floor'] },
];

const DETAIL_INCLUDE = [
  { model: { name: 'User' }, attributes: ['id', 'name', 'email', 'mobile'] },
  { model: { name: 'Location' }, attributes: ['id', 'name', 'address', 'city', 'state'] },
  { model: { name: 'ParkingSlot' }, attributes: ['id', 'slot_number', 'floor', 'price_per_hour'] },
];

exports.findAndCountAll = (options) => {
  const { include, ...rest } = options;
  const result = db('bookings').findAndCountAll(rest);
  return { rows: resolveIncludes(result.rows, include || DEFAULT_INCLUDE), count: result.count };
};

exports.findAll = (options) => {
  const { include, ...rest } = options;
  const rows = db('bookings').findAll(rest);
  return resolveIncludes(rows, include || DEFAULT_INCLUDE);
};

exports.findById = (id) => {
  const row = db('bookings').findById(id);
  if (!row) return null;
  const resolved = resolveIncludes([row], DETAIL_INCLUDE);
  return resolved[0] || null;
};

exports.findOverlapping = (slotId, date, startTime, endTime) => db('bookings').findAll({
  where: {
    slot_id: Number(slotId),
    date,
    booking_status: ['pending', 'confirmed', 'checked_in'],
  },
});

exports.create = (data) => db('bookings').create(data);

exports.update = (id, data) => db('bookings').update(id, data);

exports.delete = (id) => db('bookings').delete(id);
