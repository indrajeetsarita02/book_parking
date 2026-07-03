import { db, resolveIncludes } from '../lib/json-db.js';

export async function findAndCountAll({ where, limit, offset, include, order } = {}) {
  const result = await db('parking_slots').findAndCountAll({ where, limit, offset, order });
  const rows = await resolveIncludes(result.rows, include);
  return { rows, count: result.count };
}

export async function findAll({ where, include, order } = {}) {
  const rows = await db('parking_slots').findAll({ where, order });
  return resolveIncludes(rows, include);
}

export async function findById(id) {
  return db('parking_slots').findById(id);
}

export async function findByLocation(locationId) {
  return db('parking_slots').findAll({ where: { location_id: Number(locationId) } });
}

export async function create(data) {
  return db('parking_slots').create(data);
}

export async function bulkCreate(data) {
  return db('parking_slots').bulkCreate(data);
}

export async function update(id, data) {
  return db('parking_slots').update(id, data);
}

export async function deleteSlot(id) {
  return db('parking_slots').delete(id);
}
