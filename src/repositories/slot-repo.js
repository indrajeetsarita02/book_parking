import { db, resolveIncludes } from '../lib/json-db.js';

export function findAndCountAll({ where, limit, offset, include, order } = {}) {
  const result = db('parking_slots').findAndCountAll({ where, limit, offset, order });
  return { rows: resolveIncludes(result.rows, include), count: result.count };
}

export function findAll({ where, include, order } = {}) {
  const rows = db('parking_slots').findAll({ where, order });
  return resolveIncludes(rows, include);
}

export function findById(id) {
  return db('parking_slots').findById(id);
}

export function findByLocation(locationId) {
  return db('parking_slots').findAll({ where: { location_id: Number(locationId) } });
}

export function create(data) {
  return db('parking_slots').create(data);
}

export function bulkCreate(data) {
  return db('parking_slots').bulkCreate(data);
}

export function update(id, data) {
  return db('parking_slots').update(id, data);
}

export function deleteSlot(id) {
  return db('parking_slots').delete(id);
}
