import { runSqlFile, ensureSchema } from '../config/db.js';

try {
  await ensureSchema();
  await runSqlFile('seed.sql');
  console.log('Sample students seeded (existing records preserved).');
} catch (err) {
  console.error('Database seed failed:', err.message);
  process.exitCode = 1;
} finally {
  process.exit();
}
