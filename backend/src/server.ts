/**
 * FILE: server.ts - the program's entry point (`node dist/server.js`).
 * 1) applies pending database migrations, 2) starts the HTTP server, 3) shuts down cleanly
 * so the host (Docker/Render) can stop it without cutting requests in half.
 */
import { createApp } from './app.js';
import { config } from './config.js';
import { migrate } from './db/migrate.js';
import { pool } from './db/pool.js';

async function main() {
  // Create/upgrade the tables before accepting requests (on by default; see config.runMigrations).
  if (config.runMigrations) await migrate();

  const server = createApp().listen(config.port, () => {
    console.log(`Write & Read API listening on port ${config.port} (${config.env})`);
  });

  // Graceful shutdown: when Docker/Render sends SIGTERM, stop taking new requests,
  // let the running ones finish, close the database connections, then exit.
  const shutdown = (signal: string) => {
    console.log(`${signal} received, shutting down`);
    server.close(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

main().catch((err) => {
  console.error('Failed to start the server', err);
  process.exit(1);
});
