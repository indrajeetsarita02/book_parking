import { db, resolveIncludes } from '../lib/json-db.js';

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

export function findAndCountAll(options) {
  const { include, ...rest } = options;
  const result = db('bookings').findAndCountAll(rest);
  return { rows: resolveIncludes(result.rows, include || DEFAULT_INCLUDE), count: result.count };
}

export function findAll(options) {
  const { include, ...rest } = options;
  const rows = db('bookings').findAll(rest);
  return resolveIncludes(rows, include || DEFAULT_INCLUDE);
}

export function findById(id) {
  const row = db('bookings').findById(id);
  if (!row) return null;
  const resolved = resolveIncludes([row], DETAIL_INCLUDE);
  return resolved[0] || null;
}

export function findOverlapping(slotId, date, startTime, endTime) {
  return db('bookings').findAll({
    where: {
      slot_id: Number(slotId),
      date,
      booking_status: ['pending', 'confirmed', 'checked_in'],
    },
  });
}

export function create(data) {
  return db('bookings').create(data);
}

export function update(id, data) {
  return db('bookings').update(id, data);
}

export function deleteBooking(id) {
  return db('bookings').delete(id);
}
