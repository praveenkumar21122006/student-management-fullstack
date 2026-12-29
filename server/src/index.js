import app from './app.js';
import { pool, verifyDatabaseConnection, ensureSchema } from './config/db.js';

const PORT = Number(process.env.PORT) || 5000;

async function start() {
  try {
    await ensureSchema();
    const info = await verifyDatabaseConnection();
    console.log(`Connected to MySQL/MariaDB: ${info.database} (${info.version})`);

    const server = app.listen(PORT, () => {
      console.log(`Student Management API + App running at http://localhost:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });

    const shutdown = async (signal) => {
      console.log(`\nReceived ${signal}, shutting down gracefully...`);
      server.close(async () => {
        await pool.end().catch(() => {});
        process.exit(0);
      });
    };
    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('Failed to start server:', err.message);
    await pool.end().catch(() => {});
    process.exit(1);
  }
}

start();
