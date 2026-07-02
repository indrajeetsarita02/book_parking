const { db } = require('../lib/json-db');

exports.findAndCountAll = (options) => db('payments').findAndCountAll(options);

exports.findAll = (options) => db('payments').findAll(options);

exports.findById = (id) => db('payments').findById(id);

exports.findByBooking = (bookingId) => db('payments').findOne({ where: { booking_id: Number(bookingId) } });

exports.findByTransaction = (transactionId) => db('payments').findOne({ where: { transaction_id: transactionId } });

exports.create = (data) => db('payments').create(data);

exports.update = (id, data) => db('payments').update(id, data);
