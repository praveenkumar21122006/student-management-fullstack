import { ensureSchema } from '../config/db.js';

try {
  await ensureSchema();
  console.log('Database schema is ready.');
} catch (err) {
  console.error('Database setup failed:', err.message);
  process.exitCode = 1;
} finally {
  process.exit();
}
