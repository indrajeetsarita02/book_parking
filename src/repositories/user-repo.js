const { db } = require('../lib/json-db');

function _excludePassword(rows) {
  return rows.map(({ password, ...rest }) => rest);
}

exports.findAndCountAll = (options) => {
  const result = db('users').findAndCountAll(options);
  return { rows: _excludePassword(result.rows), count: result.count };
};

exports.findById = (id) => {
  const user = db('users').findById(id);
  if (!user) return null;
  const { password, ...rest } = user;
  return rest;
};

exports.findOne = (where) => db('users').findOne(where);

exports.findByEmail = (email) => db('users').findOne({ where: { email } });

exports.create = (data) => {
  const user = db('users').create(data);
  const { password, ...rest } = user;
  return rest;
};

exports.update = (id, data) => db('users').update(id, data);

exports.delete = (id) => db('users').delete(id);
