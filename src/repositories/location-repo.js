import { db } from '../lib/json-db.js';

export async function findAndCountAll(options) {
  return db('locations').findAndCountAll(options);
}

export async function findAll(options) {
  return db('locations').findAll(options);
}

export async function findById(id) {
  return db('locations').findById(id);
}

export async function create(data) {
  return db('locations').create(data);
}

export async function update(id, data) {
  return db('locations').update(id, data);
}

export async function deleteLocation(id) {
  return db('locations').delete(id);
}
