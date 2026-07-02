const fs = require('fs');
const path = require('path');

function loadJSON(name) {
  const filePath = path.join(process.cwd(), 'data', `${name}.json`);
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  } catch {
    return [];
  }
}

function saveJSON(name, data) {
  const filePath = path.join(process.cwd(), 'data', `${name}.json`);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
}

class JsonDB {
  constructor(collectionName) {
    this.name = collectionName;
    this.data = loadJSON(collectionName);
    this.nextId = 1;
    this._initIds();
  }

  _initIds() {
    let maxId = 0;
    this.data.forEach(item => {
      if (item.id == null) {
        item.id = ++maxId;
      } else {
        maxId = Math.max(maxId, Number(item.id));
      }
    });
    this.nextId = maxId + 1;
  }

  _persist() {
    saveJSON(this.name, this.data);
  }

  _match(item, where) {
    if (!where) return true;

    if (where.$or && Array.isArray(where.$or)) {
      return where.$or.some(subWhere => this._match(item, subWhere));
    }

    const keys = [...Object.keys(where), ...Object.getOwnPropertySymbols(where)];
    for (const key of keys) {
      const value = where[key];
      if (value && typeof value === 'object' && !Array.isArray(value) && value.constructor === Object) {
        const op = Object.keys(value)[0];
        const opVal = value[op];
        if (op === '$gte') { if (!(item[key] >= opVal)) return false; }
        else if (op === '$lte') { if (!(item[key] <= opVal)) return false; }
        else if (op === '$gt') { if (!(item[key] > opVal)) return false; }
        else if (op === '$lt') { if (!(item[key] < opVal)) return false; }
        else if (op === '$ne') { if (item[key] === opVal) return false; }
        else if (op === '$like') {
          const pattern = opVal.replace(/%/g, '.*');
          if (!new RegExp(pattern, 'i').test(String(item[key] || ''))) return false;
        }
        else return false;
      } else if (Array.isArray(value)) {
        if (!value.includes(item[key])) return false;
      } else if (item[key] !== value) {
        return false;
      }
    }
    return true;
  }

  _clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  _applyOrder(results, order) {
    if (!order || order.length === 0) return results;
    const [field, dir] = order[0];
    return [...results].sort((a, b) => {
      const aVal = a[field] ?? '';
      const bVal = b[field] ?? '';
      if (typeof aVal === 'string') {
        return dir === 'DESC' ? bVal.localeCompare(aVal) : aVal.localeCompare(bVal);
      }
      return dir === 'DESC' ? bVal - aVal : aVal - bVal;
    });
  }

  findAndCountAll({ where, limit, offset, order } = {}) {
    let results = this.data.filter(item => this._match(item, where));
    const count = results.length;
    results = this._applyOrder(results, order);
    if (offset) results = results.slice(Number(offset));
    if (limit) results = results.slice(0, Number(limit));
    return { rows: this._clone(results), count };
  }

  findAll({ where, order } = {}) {
    let results = this.data.filter(item => this._match(item, where));
    results = this._applyOrder(results, order);
    return this._clone(results);
  }

  findOne({ where } = {}) {
    const item = this.data.find(item => this._match(item, where));
    return item ? this._clone(item) : null;
  }

  findById(id) {
    const item = this.data.find(d => d.id === Number(id));
    return item ? this._clone(item) : null;
  }

  findByPk(id) {
    return this.findById(id);
  }

  create(data) {
    const now = new Date().toISOString();
    const newItem = { id: this.nextId++, ...data, createdAt: now, updatedAt: now };
    this.data.push(newItem);
    this._persist();
    return this._clone(newItem);
  }

  bulkCreate(items) {
    const now = new Date().toISOString();
    const created = items.map(item => {
      const newItem = { id: this.nextId++, ...item, createdAt: now, updatedAt: now };
      this.data.push(newItem);
      return newItem;
    });
    this._persist();
    return this._clone(created);
  }

  update(id, data) {
    const index = this.data.findIndex(d => d.id === Number(id));
    if (index === -1) return [0];
    this.data[index] = { ...this.data[index], ...data, updatedAt: new Date().toISOString() };
    this._persist();
    return [1];
  }

  destroy({ where } = {}) {
    const before = this.data.length;
    this.data = this.data.filter(item => !this._match(item, where));
    const affected = before - this.data.length;
    this._persist();
    return affected;
  }

  delete(id) {
    const index = this.data.findIndex(d => d.id === Number(id));
    if (index === -1) return 0;
    this.data.splice(index, 1);
    this._persist();
    return 1;
  }

  count({ where } = {}) {
    return this.data.filter(item => this._match(item, where)).length;
  }

  sum(field, { where } = {}) {
    return this.data
      .filter(item => this._match(item, where))
      .reduce((sum, item) => sum + parseFloat(item[field] || 0), 0);
  }

  toJSON() {
    return this._clone({});
  }
}

const instances = {};

function db(collectionName) {
  if (!instances[collectionName]) {
    instances[collectionName] = new JsonDB(collectionName);
  }
  return instances[collectionName];
}

const MODEL_MAP = {
  User: { collection: 'users', fk: 'user_id' },
  Location: { collection: 'locations', fk: 'location_id' },
  ParkingSlot: { collection: 'parking_slots', fk: 'slot_id' },
};

function resolveIncludes(rows, include) {
  if (!include || include.length === 0) return rows;
  return rows.map(row => {
    const joined = { ...row };
    for (const inc of include) {
      const modelName = inc.model?.name || inc.as;
      if (!modelName) continue;
      const mapping = MODEL_MAP[modelName];
      if (!mapping) continue;
      const targetDb = db(mapping.collection);
      const fkValue = row[mapping.fk];
      let related = null;
      if (fkValue != null) {
        const target = targetDb.findById(fkValue);
        if (target) {
          if (inc.attributes) {
            const filtered = {};
            inc.attributes.forEach(attr => { filtered[attr] = target[attr]; });
            related = filtered;
          } else {
            related = target;
          }
        }
      }
      joined[modelName] = related;
    }
    return joined;
  });
}

module.exports = { db, JsonDB, resolveIncludes };
