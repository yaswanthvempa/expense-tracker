const app = require('./app');
const env = require('./config/env');
const db = require('./config/db');

async function startServer() {
  try {
    const dbInfo = await db.testConnection();
    console.log(
      `PostgreSQL connected (schema: ${dbInfo.active_schema}, server time: ${dbInfo.server_time})`
    );

    const server = app.listen(env.port, () => {
      console.log(`Server listening on http://localhost:${env.port}`);
    });

    const shutdown = async () => {
      console.log('Shutting down server...');
      server.close(async () => {
        await db.pool.end();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start server due to database error:', err.message);
    process.exit(1);
  }
}

startServer();
