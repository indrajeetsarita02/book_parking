import { db } from '../lib/json-db.js';

export function findAndCountAll(options) {
  return db('locations').findAndCountAll(options);
}

export function findAll(options) {
  return db('locations').findAll(options);
}

export function findById(id) {
  return db('locations').findById(id);
}

export function create(data) {
  return db('locations').create(data);
}

export function update(id, data) {
  return db('locations').update(id, data);
}

export function deleteLocation(id) {
  return db('locations').delete(id);
}
