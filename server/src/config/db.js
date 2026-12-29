import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import mysql from 'mysql2/promise';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '../..');
const repoRoot = path.resolve(serverRoot, '..');

// Prefer server/.env, fall back to repo-root .env, then environment variables.
dotenv.config({ path: path.join(serverRoot, '.env') });
dotenv.config({ path: path.join(repoRoot, '.env') });

export const dbConfig = {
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

export const pool = mysql.createPool(dbConfig);

/** Verify connectivity and return basic server info. */
export async function verifyDatabaseConnection() {
  const [rows] = await pool.query('SELECT DATABASE() AS database, VERSION() AS version');
  return rows[0];
}

/** Execute a .sql file using a connection with multi-statement support. */
export async function runSqlFile(sqlFile, overrides = {}) {
  const connection = await mysql.createConnection({
    ...dbConfig,
    ...overrides,
    multipleStatements: true,
  });

  try {
    const sql = await fs.readFile(path.join(serverRoot, 'db', sqlFile), 'utf8');
    await connection.query(sql);
  } finally {
    await connection.end();
  }
}

/** Ensure database and table exist; safe to call on startup. */
export async function ensureSchema() {
  await runSqlFile('schema.sql', {
    user: process.env.DB_ADMIN_USER || process.env.DB_USER || 'student_app',
    password: process.env.DB_ADMIN_PASSWORD ?? process.env.DB_PASSWORD ?? 'student_app_password',
    database: undefined,
  });
}
