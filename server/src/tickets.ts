import { Prisma, Priority, Status, type PrismaClient } from '@prisma/client';
import { Router } from 'express';
import { requireStaff, type PublicUser } from './auth.js';
import { HttpError, oneOf, paramId, readText } from './http.js';

const person = { select: { id: true, name: true } } as const;
const ticketFields = {
  id: true, title: true, description: true, priority: true, status: true, createdAt: true, updatedAt: true,
  requester: person, assignee: person
} as const;
const commentFields = { id: true, body: true, author: person, createdAt: true } as const;

export function visibility(user: PublicUser): Prisma.TicketWhereInput {
  return user.role === 'EMPLOYEE' ? { requesterId: user.id } : {};
}

export function ticketRoutes(db: PrismaClient): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const where = visibility(res.locals.user);
    if (req.query.status) where.status = oneOf(req.query.status, Status, 'status');
    if (req.query.priority) where.priority = oneOf(req.query.priority, Priority, 'priority');
    if (req.query.q) {
      const q = readText(req.query.q, 'Search', 1, 160);
      const literal = q.replace(/[\\%_]/g, '\\$&');
      where.OR = [{ title: { contains: literal } }, { description: { contains: literal } }];
    }
    const tickets = await db.ticket.findMany({ where, select: ticketFields, orderBy: [{ createdAt: 'desc' }, { id: 'asc' }] });
    res.json({ tickets });
  });

  router.post('/', async (req, res) => {
    const { title, description, priority } = req.body ?? {};
    const ticket = await db.ticket.create({ data: {
      title: readText(title, 'Title', 3, 120), description: readText(description, 'Description', 1, 4000),
      priority: priority === undefined ? Priority.MEDIUM : oneOf(priority, Priority, 'priority'),
      requesterId: res.locals.user.id
    }, select: ticketFields });
    res.status(201).json({ ticket });
  });

  router.get('/:id', async (req, res) => {
    const result = await db.ticket.findFirst({
      where: { id: paramId(req), ...visibility(res.locals.user) },
      select: { ...ticketFields, comments: { select: commentFields, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] } }
    });
    if (!result) throw new HttpError(404, 'Ticket not found.');
    const { comments, ...ticket } = result;
    res.json({ ticket, comments });
  });

  router.post('/:id/claim', async (req, res) => {
    requireStaff(res);
    const id = paramId(req);
    const ticket = await db.$transaction(async tx => {
      const claimed = await tx.ticket.updateMany({
        where: { id, assigneeId: null, status: { not: 'RESOLVED' } }, data: { assigneeId: res.locals.user.id }
      });
      if (!claimed.count) {
        if (!await tx.ticket.findUnique({ where: { id }, select: { id: true } })) {
          throw new HttpError(404, 'Ticket not found.');
        }
        return null;
      }
      return tx.ticket.findUniqueOrThrow({ where: { id }, select: ticketFields });
    });
    if (!ticket) {
      res.status(409).json({ message: 'Only an unassigned, unresolved ticket can be claimed.' });
      return;
    }
    res.json({ ticket });
  });

  router.patch('/:id/status', async (req, res) => {
    requireStaff(res);
    const status = oneOf(req.body?.status, Status, 'status');
    const id = paramId(req);
    const ticket = await db.ticket.update({ where: { id }, data: { status }, select: ticketFields });
    res.json({ ticket });
  });

  router.post('/:id/comments', async (req, res) => {
    const ticket = await db.ticket.findFirst({ where: { id: paramId(req), ...visibility(res.locals.user) }, select: { id: true } });
    if (!ticket) throw new HttpError(404, 'Ticket not found.');
    const body = readText(req.body?.body, 'Comment', 1, 2000);
    const [comment] = await db.$transaction([
      db.comment.create({ data: { ticketId: ticket.id, authorId: res.locals.user.id, body }, select: commentFields }),
      db.ticket.update({ where: { id: ticket.id }, data: { updatedAt: new Date() }, select: { id: true } })
    ]);
    res.status(201).json({ comment });
  });
  return router;
}
