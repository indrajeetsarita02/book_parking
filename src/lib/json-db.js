import pg from 'pg';

const { Pool } = pg;

// Postgres-backed data layer. Keeps the same method surface the repositories
// used with the old JSON file store, but persists to Postgres so writes work
// on read-only serverless filesystems (Vercel).

function getConnectionString() {
  return (
    process.env.POSTGRES_URL ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_PRISMA_URL ||
    process.env.POSTGRES_URL_NON_POOLING ||
    ''
  );
}

function getPool() {
  if (!globalThis.__parkingPgPool) {
    const connectionString = getConnectionString();
    if (!connectionString) {
      throw new Error(
        'Database is not configured. Set the POSTGRES_URL environment variable.'
      );
    }
    const isLocal =
      connectionString.includes('localhost') ||
      connectionString.includes('127.0.0.1');
    globalThis.__parkingPgPool = new Pool({
      connectionString,
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
    });
  }
  return globalThis.__parkingPgPool;
}

async function query(text, params) {
  return getPool().query(text, params);
}

function q(identifier) {
  return `"${String(identifier).replace(/"/g, '""')}"`;
}

// Builds a SQL condition string from a Sequelize-like `where` object,
// pushing bound values into `params`. Values are compared as text so that
// string query params (e.g. "7") match integer columns, mirroring the loose
// equality of the previous JSON store.
function buildCondition(where, params) {
  if (!where) return '';
  const parts = [];

  if (where.$or && Array.isArray(where.$or)) {
    const orParts = where.$or
      .map((sub) => buildCondition(sub, params))
      .filter(Boolean);
    if (orParts.length) {
      parts.push('(' + orParts.map((p) => `(${p})`).join(' OR ') + ')');
    }
  }

  for (const key of Object.keys(where)) {
    if (key === '$or') continue;
    const value = where[key];
    const col = q(key);

    if (
      value &&
      typeof value === 'object' &&
      !Array.isArray(value) &&
      value.constructor === Object
    ) {
      const op = Object.keys(value)[0];
      const opVal = value[op];
      if (op === '$gte' || op === '$lte' || op === '$gt' || op === '$lt') {
        const sqlOp = { $gte: '>=', $lte: '<=', $gt: '>', $lt: '<' }[op];
        params.push(opVal);
        if (typeof opVal === 'number') {
          parts.push(`${col} ${sqlOp} $${params.length}`);
        } else {
          parts.push(`${col}::text ${sqlOp} $${params.length}::text`);
        }
      } else if (op === '$ne') {
        params.push(opVal);
        parts.push(`${col}::text IS DISTINCT FROM $${params.length}::text`);
      } else if (op === '$like') {
        params.push(opVal);
        parts.push(`${col}::text ILIKE $${params.length}`);
      } else {
        parts.push('FALSE');
      }
    } else if (Array.isArray(value)) {
      params.push(value.map((v) => String(v)));
      parts.push(`${col}::text = ANY($${params.length}::text[])`);
    } else if (value === null) {
      parts.push(`${col} IS NULL`);
    } else {
      params.push(value);
      parts.push(`${col}::text = $${params.length}::text`);
    }
  }

  return parts.join(' AND ');
}

function whereClause(where, params) {
  const condition = buildCondition(where, params);
  return condition ? ` WHERE ${condition}` : '';
}

function orderClause(order) {
  if (!order || order.length === 0) return '';
  const parts = order.map(([field, dir]) => {
    const direction = String(dir).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
    return `${q(field)} ${direction}`;
  });
  return ` ORDER BY ${parts.join(', ')}`;
}

class PgTable {
  constructor(tableName) {
    this.name = tableName;
  }

  async findAndCountAll({ where, limit, offset, order } = {}) {
    const params = [];
    const wc = whereClause(where, params);
    const oc = orderClause(order);

    const countParams = [...params];
    const countRes = await query(
      `SELECT COUNT(*)::int AS count FROM ${q(this.name)}${wc}`,
      countParams
    );
    const count = countRes.rows[0]?.count ?? 0;

    let sql = `SELECT * FROM ${q(this.name)}${wc}${oc}`;
    if (limit != null) {
      params.push(Number(limit));
      sql += ` LIMIT $${params.length}`;
    }
    if (offset != null) {
      params.push(Number(offset));
      sql += ` OFFSET $${params.length}`;
    }

    const res = await query(sql, params);
    return { rows: res.rows, count };
  }

  async findAll({ where, order, limit, offset } = {}) {
    const params = [];
    const wc = whereClause(where, params);
    const oc = orderClause(order);
    let sql = `SELECT * FROM ${q(this.name)}${wc}${oc}`;
    if (limit != null) {
      params.push(Number(limit));
      sql += ` LIMIT $${params.length}`;
    }
    if (offset != null) {
      params.push(Number(offset));
      sql += ` OFFSET $${params.length}`;
    }
    const res = await query(sql, params);
    return res.rows;
  }

  async findOne({ where } = {}) {
    const params = [];
    const wc = whereClause(where, params);
    const res = await query(
      `SELECT * FROM ${q(this.name)}${wc} LIMIT 1`,
      params
    );
    return res.rows[0] || null;
  }

  async findById(id) {
    if (id == null) return null;
    const res = await query(
      `SELECT * FROM ${q(this.name)} WHERE "id"::text = $1::text LIMIT 1`,
      [String(id)]
    );
    return res.rows[0] || null;
  }

  async findByPk(id) {
    return this.findById(id);
  }

  async create(data) {
    const cols = Object.keys(data);
    if (cols.length === 0) {
      const res = await query(
        `INSERT INTO ${q(this.name)} DEFAULT VALUES RETURNING *`
      );
      return res.rows[0];
    }
    const placeholders = cols.map((_, i) => `$${i + 1}`);
    const values = cols.map((c) => data[c]);
    const res = await query(
      `INSERT INTO ${q(this.name)} (${cols.map(q).join(', ')}) VALUES (${placeholders.join(', ')}) RETURNING *`,
      values
    );
    return res.rows[0];
  }

  async bulkCreate(items) {
    if (!items || items.length === 0) return [];
    const cols = Object.keys(items[0]);
    const params = [];
    const rowsSql = items.map((item) => {
      const placeholders = cols.map((c) => {
        params.push(item[c]);
        return `$${params.length}`;
      });
      return `(${placeholders.join(', ')})`;
    });
    const res = await query(
      `INSERT INTO ${q(this.name)} (${cols.map(q).join(', ')}) VALUES ${rowsSql.join(', ')} RETURNING *`,
      params
    );
    return res.rows;
  }

  async update(id, data) {
    const cols = Object.keys(data);
    if (cols.length === 0) return [0];
    const sets = cols.map((c, i) => `${q(c)} = $${i + 1}`);
    sets.push(`"updatedAt" = now()`);
    const values = cols.map((c) => data[c]);
    values.push(String(id));
    const res = await query(
      `UPDATE ${q(this.name)} SET ${sets.join(', ')} WHERE "id"::text = $${values.length}::text`,
      values
    );
    return [res.rowCount];
  }

  async destroy({ where } = {}) {
    const params = [];
    const wc = whereClause(where, params);
    const res = await query(`DELETE FROM ${q(this.name)}${wc}`, params);
    return res.rowCount;
  }

  async delete(id) {
    const res = await query(
      `DELETE FROM ${q(this.name)} WHERE "id"::text = $1::text`,
      [String(id)]
    );
    return res.rowCount;
  }

  async count({ where } = {}) {
    const params = [];
    const wc = whereClause(where, params);
    const res = await query(
      `SELECT COUNT(*)::int AS count FROM ${q(this.name)}${wc}`,
      params
    );
    return res.rows[0]?.count ?? 0;
  }

  async sum(field, { where } = {}) {
    const params = [];
    const wc = whereClause(where, params);
    const res = await query(
      `SELECT COALESCE(SUM(${q(field)}), 0) AS sum FROM ${q(this.name)}${wc}`,
      params
    );
    return Number(res.rows[0]?.sum ?? 0);
  }
}

const instances = {};

export function db(collectionName) {
  if (!instances[collectionName]) {
    instances[collectionName] = new PgTable(collectionName);
  }
  return instances[collectionName];
}

const MODEL_MAP = {
  User: { collection: 'users', fk: 'user_id' },
  Location: { collection: 'locations', fk: 'location_id' },
  ParkingSlot: { collection: 'parking_slots', fk: 'slot_id' },
};

export async function resolveIncludes(rows, include) {
  if (!include || include.length === 0) return rows;

  const result = [];
  for (const row of rows) {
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
        const target = await targetDb.findById(fkValue);
        if (target) {
          if (inc.attributes) {
            const filtered = {};
            inc.attributes.forEach((attr) => {
              filtered[attr] = target[attr];
            });
            related = filtered;
          } else {
            related = target;
          }
        }
      }
      joined[modelName] = related;
    }
    result.push(joined);
  }
  return result;
}

export { PgTable };
