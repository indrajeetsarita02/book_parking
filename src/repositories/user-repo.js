import { db } from '../lib/json-db.js';

function _excludePassword(rows) {
  return rows.map(({ password, ...rest }) => rest);
}

export async function findAndCountAll(options) {
  const result = await db('users').findAndCountAll(options);
  return { rows: _excludePassword(result.rows), count: result.count };
}

export async function findById(id) {
  const user = await db('users').findById(id);
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
}

export async function findOne(where) {
  return db('users').findOne(where);
}

export async function findByEmail(email) {
  return db('users').findOne({ where: { email } });
}

export async function create(data) {
  const user = await db('users').create(data);
  const { password, ...rest } = user;
  return rest;
}

export async function update(id, data) {
  return db('users').update(id, data);
}

export async function destroy(where) {
  return db('users').destroy(where);
}

export async function deleteUser(id) {
  return db('users').delete(id);
}
