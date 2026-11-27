import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SqliteRepository } from './db/sqliteStore.js';
import { createApiApp } from './app.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 4000);
const host = process.env.HOST || '0.0.0.0';
const dbPath = process.env.LOVANDUP_DB_PATH || path.resolve(__dirname, '../data/lovandup.db');

async function start() {
  const repo = new SqliteRepository(dbPath);
  await repo.init();
  const { server, broker } = createApiApp(repo);

  server.listen(port, host, () => {
    console.log(`[lov&Up API] Backend unifié prêt sur http://${host}:${port}`);
    console.log(`[lov&Up API] Base SQLite : ${dbPath}`);
    console.log(`[lov&Up API] Endpoints REST v1 + SSE temps réel actifs pour Web, iOS et Android`);
  });

  const shutdown = () => {
    broker.closeAll();
    server.close(() => {
      repo.close();
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

void start();
