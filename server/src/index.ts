import { PrismaClient } from '@prisma/client';
import { createApp } from './app.js';

const db = new PrismaClient();
const port = Number(process.env.PORT ?? 4100);
const host = process.env.HOST ?? '127.0.0.1';
await db.$connect();
const webDirectory = process.env.WEB_DIST ?? process.argv[2];
const server = createApp(db, webDirectory).listen(port, host, () => {
  console.log('ServiceDesk is listening on ' + host + ':' + port);
});
function stop() {
  server.close(async () => { await db.$disconnect(); });
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
