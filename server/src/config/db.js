import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(serverRoot, '..');

// Prefer server/.env, fall back to repo-root .env, then environment variables.
dotenv.config({ path: path.join(serverRoot, '.env') });
dotenv.config({ path: path.join(repoRoot, '.env') });

export const isPostgres = Boolean(process.env.DATABASE_URL);

const mysqlConfig = {
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'student_app',
  password: process.env.DB_PASSWORD || 'student_app_password',
  database: process.env.DB_NAME || 'student_management',
  waitForConnections: true,
  connectionLimit: Number(process.env.DB_CONNECTION_LIMIT) || 10,
  queueLimit: 0,
  charset: 'utf8mb4',
};

/**
 * Thin mysql2-compatible wrapper around node-postgres for hosted deployments
 * (e.g. Vercel + Neon). Converts `?` placeholders to `$1, $2, ...`.
 */
function createPostgresPool() {
  const pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DB_CONNECTION_LIMIT) || 5,
    idleTimeoutMillis: 10000,
    connectionTimeoutMillis: 10000,
  });

  const normalize = (rows) =>
    rows.map((row) => {
      const out = { ...row };
      for (const key of ['id', 'total', 'count', 'courses', 'averageAge', 'age', 'affectedRows', 'insertId']) {
        if (out[key] !== undefined && out[key] !== null && !Number.isNaN(Number(out[key]))) {
          out[key] = Number(out[key]);
        }
      }
      return out;
    });

  return {
    async query(sql, params = []) {
      let index = 0;
      let text = sql.replace(/\?/g, () => `$${++index}`);
      if (/^\s*INSERT\b/i.test(text)) text += ' RETURNING id';
      const result = await pool.query(text, params);
      const rows = normalize(result.rows);
      const meta = {
        affectedRows: result.rowCount,
        insertId: rows[0]?.id ?? null,
      };
      return /^\s*(INSERT|UPDATE|DELETE)\b/i.test(text) ? [meta, rows] : [rows, meta];
    },
    end: () => pool.end(),
  };
}

export const pool = isPostgres ? createPostgresPool() : mysql.createPool(mysqlConfig);

/** LIKE clause matching the driver's escape syntax. */
export const LIKE_CONDITION = isPostgres
  ? '(name LIKE ? OR email LIKE ? OR course LIKE ?)'
  : '(name LIKE ? ESCAPE "\\\\" OR email LIKE ? ESCAPE "\\\\" OR course LIKE ? ESCAPE "\\\\")';

/** Verify connectivity and return basic server info. */
export async function verifyDatabaseConnection() {
  if (isPostgres) {
    const [rows] = await pool.query('SELECT current_database() AS database, version() AS version');
    return rows[0];
  }
  const [rows] = await pool.query('SELECT DATABASE() AS database, VERSION() AS version');
  return rows[0];
}

/** Execute a .sql file (uses the driver-appropriate script). */
export async function runSqlFile(sqlFile, overrides = {}) {
  const file = isPostgres ? sqlFile.replace(/\.sql$/, '.postgres.sql') : sqlFile;
  const sql = await fs.readFile(path.join(serverRoot, 'db', file), 'utf8');

  if (isPostgres) {
    await pool.query(sql);
    return;
  }

  const connection = await mysql.createConnection({
    ...mysqlConfig,
    ...overrides,
    multipleStatements: true,
  });
  try {
    await connection.query(sql);
  } finally {
    await connection.end();
  }
}

/** Ensure database and table exist; safe to call on startup. */
export async function ensureSchema() {
  if (isPostgres) {
    await runSqlFile('schema.sql');
    return;
  }
  await runSqlFile('schema.sql', {
    user: process.env.DB_ADMIN_USER || process.env.DB_USER || 'student_app',
    password: process.env.DB_ADMIN_PASSWORD ?? process.env.DB_PASSWORD ?? 'student_app_password',
    database: undefined,
  });
}
