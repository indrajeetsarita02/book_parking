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

export async function findAndCountAll(options) {
  const { include, ...rest } = options;
  const result = await db('bookings').findAndCountAll(rest);
  const rows = await resolveIncludes(result.rows, include || DEFAULT_INCLUDE);
  return { rows, count: result.count };
}

export async function findAll(options) {
  const { include, ...rest } = options;
  const rows = await db('bookings').findAll(rest);
  return resolveIncludes(rows, include || DEFAULT_INCLUDE);
}

export async function findById(id) {
  const row = await db('bookings').findById(id);
  if (!row) return null;
  const resolved = await resolveIncludes([row], DETAIL_INCLUDE);
  return resolved[0] || null;
}

export async function findOverlapping(slotId, date, startTime, endTime) {
  return db('bookings').findAll({
    where: {
      slot_id: Number(slotId),
      date,
      booking_status: ['pending', 'confirmed', 'checked_in'],
    },
  });
}

export async function create(data) {
  return db('bookings').create(data);
}

export async function update(id, data) {
  return db('bookings').update(id, data);
}

export async function deleteBooking(id) {
  return db('bookings').delete(id);
}
