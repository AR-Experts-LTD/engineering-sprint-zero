import path from 'node:path';
import express from 'express';
import type { ErrorRequestHandler } from 'express';
import { Prisma, type PrismaClient } from '@prisma/client';
import { authRoutes, requireSession } from './auth.js';
import { HttpError } from './http.js';
import { ticketRoutes, visibility } from './tickets.js';
import { userRoutes } from './users.js';

export function createApp(db: PrismaClient, webDist?: string) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set('X-Content-Type-Options', 'nosniff');
    next();
  });
  const api = express.Router();
  api.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const origin = req.get('origin');
    if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method) && origin) {
      const allowed = req.protocol + '://' + req.get('host');
      if (origin !== allowed) throw new HttpError(403, 'Submit changes from the ServiceDesk window.');
    }
    next();
  });
  api.use(express.json({ limit: '24kb' }));
  api.get('/health', async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    res.json({ status: 'ok' });
  });
  api.use('/auth', authRoutes(db));
  api.use(requireSession(db));
  api.use('/tickets', ticketRoutes(db));
  api.use('/users', userRoutes(db));
  api.get('/dashboard', async (_req, res) => {
    const tickets = await db.ticket.findMany({ where: visibility(res.locals.user), select: { status: true, assigneeId: true } });
    res.json({
      total: tickets.length,
      open: tickets.filter(ticket => ticket.status === 'OPEN').length,
      inProgress: tickets.filter(ticket => ticket.status === 'IN_PROGRESS').length,
      resolved: tickets.filter(ticket => ticket.status === 'RESOLVED').length,
      unassigned: tickets.filter(ticket => !ticket.assigneeId).length
    });
  });
  api.use((_req, _res) => { throw new HttpError(404, 'API route not found.'); });
  app.use('/api', api);

  if (webDist) {
    const directory = path.resolve(webDist);
    app.use(express.static(directory));
    app.get('/{*route}', (req, res, next) => {
      if (!req.accepts('html') || path.extname(req.path)) { next(); return; }
      res.sendFile(path.join(directory, 'index.html'));
    });
  }

  const handleError: ErrorRequestHandler = (error, _req, res, next) => {
    if (res.headersSent) { next(error); return; }
    let status = 500;
    let message = 'ServiceDesk could not finish this request.';
    if (error instanceof HttpError) {
      status = error.status;
      message = error.message;
    } else if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      status = 404;
      message = 'Record not found.';
    } else if (error?.type === 'entity.parse.failed' || error?.type === 'entity.too.large') {
      status = error.type === 'entity.too.large' ? 413 : 400;
      message = status === 413 ? 'Request body is too large.' : 'Request body must be valid JSON.';
    } else {
      console.error('ServiceDesk request failed:', error instanceof Error ? error.name : 'unexpected error');
    }
    res.status(status).json({ error: { message } });
  };
  app.use(handleError);
  return app;
}
