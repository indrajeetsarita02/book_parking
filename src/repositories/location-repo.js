const { db } = require('../lib/json-db');

exports.findAndCountAll = (options) => db('locations').findAndCountAll(options);

exports.findAll = (options) => db('locations').findAll(options);

exports.findById = (id) => db('locations').findById(id);

exports.create = (data) => db('locations').create(data);

exports.update = (id, data) => db('locations').update(id, data);

exports.delete = (id) => db('locations').delete(id);
