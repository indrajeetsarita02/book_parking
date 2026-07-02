import { db } from '../lib/json-db.js';

function _excludePassword(rows) {
  return rows.map(({ password, ...rest }) => rest);
}

export function findAndCountAll(options) {
  const result = db('users').findAndCountAll(options);
  return { rows: _excludePassword(result.rows), count: result.count };
}

export function findById(id) {
  const user = db('users').findById(id);
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
}

export function findOne(where) {
  return db('users').findOne(where);
}

export function findByEmail(email) {
  return db('users').findOne({ where: { email } });
}

export function create(data) {
  const user = db('users').create(data);
  const { password, ...rest } = user;
  return rest;
}

export function update(id, data) {
  return db('users').update(id, data);
}

export function destroy(where) {
  return db('users').destroy(where);
}

export function deleteUser(id) {
  return db('users').delete(id);
}
