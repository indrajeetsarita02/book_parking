import { db } from '../lib/json-db.js';

export function findAndCountAll(options) {
  return db('payments').findAndCountAll(options);
}

export function findAll(options) {
  return db('payments').findAll(options);
}

export function findById(id) {
  return db('payments').findById(id);
}

export function findByBooking(bookingId) {
  return db('payments').findOne({ where: { booking_id: Number(bookingId) } });
}

export function findByTransaction(transactionId) {
  return db('payments').findOne({ where: { transaction_id: transactionId } });
}

export function create(data) {
  return db('payments').create(data);
}

export function update(id, data) {
  return db('payments').update(id, data);
}
