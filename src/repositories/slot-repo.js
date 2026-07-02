const { db, resolveIncludes } = require('../lib/json-db');

exports.findAndCountAll = ({ where, limit, offset, include, order } = {}) => {
  const result = db('parking_slots').findAndCountAll({ where, limit, offset, order });
  return { rows: resolveIncludes(result.rows, include), count: result.count };
};

exports.findAll = ({ where, include, order } = {}) => {
  const rows = db('parking_slots').findAll({ where, order });
  return resolveIncludes(rows, include);
};

exports.findById = (id) => db('parking_slots').findById(id);

exports.findByLocation = (locationId) => db('parking_slots').findAll({ where: { location_id: Number(locationId) } });

exports.create = (data) => db('parking_slots').create(data);

exports.bulkCreate = (data) => db('parking_slots').bulkCreate(data);

exports.update = (id, data) => db('parking_slots').update(id, data);

exports.delete = (id) => db('parking_slots').delete(id);
