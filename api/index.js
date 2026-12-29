import app from '../server/src/app.js';
import { ensureSchema } from '../server/src/config/db.js';

// Runs once per serverless instance; failures surface via /api/health and route errors.
await ensureSchema().catch((err) => console.error('Schema check failed:', err.message));

export default app;
