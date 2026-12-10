import { Role, type PrismaClient } from '@prisma/client';
import { Router } from 'express';
import { publicUser } from './auth.js';
import { HttpError, oneOf, paramId } from './http.js';

export function userRoutes(db: PrismaClient): Router {
  const router = Router();
  router.use((_req, res, next) => {
    if (res.locals.user.role !== 'ADMIN') throw new HttpError(403, 'An administrator is required.');
    next();
  });
  router.get('/', async (_req, res) => {
    res.json({ users: await db.user.findMany({ select: publicUser, orderBy: { name: 'asc' } }) });
  });
  router.patch('/:id/role', async (req, res) => {
    const role = oneOf(req.body?.role, Role, 'role');
    const id = paramId(req);
    const actorId = res.locals.user.id;
    if (id === actorId && role !== Role.ADMIN) throw new HttpError(409, 'You cannot change your own administrator role.');
    const user = await db.$transaction(async tx => {
      // Serialise role edits so two administrators cannot simultaneously demote one another.
      await tx.$executeRaw`LOCK TABLE "User" IN SHARE ROW EXCLUSIVE MODE`;
      const actor = await tx.user.findUnique({ where: { id: actorId }, select: { role: true } });
      if (actor?.role !== Role.ADMIN) throw new HttpError(403, 'An administrator is required.');
      return tx.user.update({ where: { id }, data: { role }, select: publicUser });
    });
    res.json({ user });
  });
  return router;
}
