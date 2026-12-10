import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import type { CookieOptions, Request, RequestHandler, Response } from 'express';
import type { Prisma, PrismaClient } from '@prisma/client';
import { HttpError } from './http.js';
import { matchesPassword } from './passwords.js';

export const publicUser = { id: true, email: true, name: true, role: true } as const;
export type PublicUser = Prisma.UserGetPayload<{ select: typeof publicUser }>;

declare global {
  namespace Express {
    interface Locals {
      user: PublicUser;
    }
  }
}

const cookieName = 'spruce_session';
const sessionLifetime = 8 * 60 * 60 * 1000;
const placeholderHash = '0'.repeat(32) + '.' + '0'.repeat(128);

function tokenHash(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function sessionHash(req: Request): string | undefined {
  const cookie = req.headers.cookie?.split(';').map(value => value.trim())
    .find(value => value.startsWith(cookieName + '='));
  const token = cookie?.slice(cookieName.length + 1);
  return token && /^[a-f0-9]{64}$/.test(token) ? tokenHash(token) : undefined;
}

function cookieOptions(req: Request): CookieOptions {
  return { path: '/api', httpOnly: true, sameSite: 'strict', secure: req.secure };
}

export function requireSession(db: PrismaClient): RequestHandler {
  return async (req, res, next) => {
    const hash = sessionHash(req);
    const session = hash && await db.session.findUnique({
      where: { tokenHash: hash },
      select: { expiresAt: true, user: { select: publicUser } }
    });
    if (!session || session.expiresAt <= new Date()) {
      throw new HttpError(401, 'Sign in to continue.');
    }
    res.locals.user = session.user;
    next();
  };
}

export function requireStaff(res: Response): void {
  if (res.locals.user.role === 'EMPLOYEE') throw new HttpError(403, 'A support agent or administrator is required.');
}

export function authRoutes(db: PrismaClient): Router {
  const router = Router();
  router.post('/login', async (req, res) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || email.length > 254 || typeof password !== 'string' || password.length > 256) {
      throw new HttpError(400, 'Enter a valid email and password.');
    }
    const user = await db.user.findUnique({
      where: { email: email.trim().toLowerCase() }, select: { ...publicUser, passwordHash: true }
    });
    const valid = await matchesPassword(password, user?.passwordHash ?? placeholderHash);
    if (!valid || !user) throw new HttpError(401, 'Email or password is incorrect.');
    const token = randomBytes(32).toString('hex');
    const previousHash = sessionHash(req);
    await db.$transaction([
      db.session.deleteMany({ where: { OR: [
        { expiresAt: { lte: new Date() } }, ...(previousHash ? [{ tokenHash: previousHash }] : [])
      ] } }),
      db.session.create({ data: { tokenHash: tokenHash(token), userId: user.id, expiresAt: new Date(Date.now() + sessionLifetime) } })
    ]);
    res.cookie(cookieName, token, { ...cookieOptions(req), maxAge: sessionLifetime });
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  });
  router.get('/me', requireSession(db), (_req, res) => res.json({ user: res.locals.user }));
  router.post('/logout', async (req, res) => {
    const hash = sessionHash(req);
    if (hash) await db.session.deleteMany({ where: { tokenHash: hash } });
    res.clearCookie(cookieName, cookieOptions(req)).status(204).end();
  });
  return router;
}
