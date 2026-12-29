import app from './app.js';
import { ensureSchema } from './config/db.js';

// Warm up schema once per serverless instance; errors surface via /api/health.
await ensureSchema().catch((err) => console.error('Schema check failed:', err.message));

export default app;
