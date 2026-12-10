import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { PrismaClient, type Status } from '@prisma/client';
import type { PublicUser } from '../src/auth.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/passwords.js';

type TicketSummary = {
  id: string;
  requester: { id: string };
  assignee: { id: string } | null;
  status: Status;
};
type Detail = { ticket: TicketSummary; comments: { body: string }[] };
type Counts = { open: number; inProgress: number; resolved: number; total: number };

async function readJson<T>(response: Response | Promise<Response>): Promise<T> {
  return (await response).json() as Promise<T>;
}

describe('ServiceDesk HTTP API with PostgreSQL', () => {
  const db = new PrismaClient();
  const prefix = 'test-' + randomUUID();
  const password = 'test-only-sign-in';
  const userId = (role: string) => prefix + '-' + role;
  const email = (role: string) => userId(role).toLowerCase() + '@spruce.example';
  let server: Server;
  let url: string;

  const request = (route: string, method = 'GET', cookie = '', body?: unknown) => fetch(url + route, {
    method,
    headers: { cookie, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  async function login(role: string) {
    const response = await request('/auth/login', 'POST', '', { email: email(role), password });
    assert.equal(response.status, 200);
    const setCookie = response.headers.get('set-cookie')!;
    assert.match(setCookie, /HttpOnly/);
    assert.match(setCookie, /SameSite=Strict/);
    return setCookie.split(';')[0];
  }

  before(async () => {
    const passwordHash = await hashPassword(password);
    await db.user.createMany({ data: (['EMPLOYEE', 'AGENT', 'ADMIN'] as const).map(role => ({
      id: userId(role), name: 'Test ' + role, email: email(role), role, passwordHash
    })) });
    server = createApp(db).listen(0, '127.0.0.1');
    await once(server, 'listening');
    url = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/api';
  });

  after(async () => {
    if (server?.listening) await new Promise<void>(resolve => server.close(() => resolve()));
    try {
      const ids = ['EMPLOYEE', 'AGENT', 'ADMIN'].map(userId);
      await db.$transaction([
        db.ticket.deleteMany({ where: { requesterId: { in: ids } } }),
        db.user.deleteMany({ where: { id: { in: ids } } })
      ]);
    } finally {
      await db.$disconnect();
    }
  });

  it('rejects invalid credentials and expires the cookie session on logout', async () => {
    assert.equal((await request('/auth/me')).status, 401);
    assert.equal((await request('/auth/login', 'POST', '', { email: email('EMPLOYEE'), password: 'incorrect' })).status, 401);
    const cookie = await login('EMPLOYEE');
    const profile = await readJson<{ user: PublicUser }>(request('/auth/me', 'GET', cookie));
    assert.equal(profile.user.id, userId('EMPLOYEE'));
    assert.equal(Object.hasOwn(profile.user, 'passwordHash'), false);
    assert.equal((await request('/auth/logout', 'POST', cookie)).status, 204);
    assert.equal((await request('/auth/me', 'GET', cookie)).status, 401);
  });

  it('supports creating, claiming, discussing and resolving an employee ticket', async () => {
    const employee = await login('EMPLOYEE');
    const agent = await login('AGENT');
    const created = await request('/tickets', 'POST', employee, {
      title: 'Scanner calibration', description: 'Reference page prints off centre.', priority: 'LOW'
    });
    assert.equal(created.status, 201);
    const { ticket } = await readJson<{ ticket: TicketSummary }>(created);
    const route = '/tickets/' + ticket.id;
    assert.equal(ticket.requester.id, userId('EMPLOYEE'));
    assert.equal(ticket.assignee, null);
    const claimed = await request(route + '/claim', 'POST', agent);
    assert.equal(claimed.status, 200);
    assert.equal((await readJson<{ ticket: TicketSummary }>(claimed)).ticket.assignee?.id, userId('AGENT'));
    const note = await request(route + '/comments', 'POST', employee, { body: 'The test sheet is ready.' });
    assert.equal(note.status, 201);
    assert.equal((await request(route + '/status', 'PATCH', agent, { status: 'RESOLVED' })).status, 200);
    const detail = await readJson<Detail>(request(route, 'GET', employee));
    assert.equal(detail.ticket.status, 'RESOLVED');
    assert.equal(detail.comments[0].body, 'The test sheet is ready.');
    const result = await readJson<{ tickets: TicketSummary[] }>(request('/tickets?q=Scanner&status=RESOLVED&priority=LOW', 'GET', employee));
    assert.deepEqual(result.tickets.map(item => item.id), [ticket.id]);
  });

  it('keeps ticket details, comments and dashboard totals scoped to the employee', async () => {
    const employee = await login('EMPLOYEE');
    const peerTicket = await db.ticket.create({ data: {
      requesterId: userId('AGENT'), title: 'Test loan request', description: 'Fixture for a staff request.'
    } });
    const route = '/tickets/' + peerTicket.id;
    assert.equal((await request(route, 'GET', employee)).status, 404);
    assert.equal((await request(route + '/comments', 'POST', employee, { body: 'Test note' })).status, 404);
    assert.equal((await request(route + '/claim', 'POST', employee)).status, 403);
    const { tickets } = await readJson<{ tickets: TicketSummary[] }>(request('/tickets', 'GET', employee));
    assert.ok(tickets.every(item => item.requester.id === userId('EMPLOYEE')));
    const counts = await readJson<Counts>(request('/dashboard', 'GET', employee));
    assert.equal(counts.total, tickets.length);
    assert.equal(counts.open + counts.inProgress + counts.resolved, counts.total);
  });

  it('restricts account management to administrators and preserves their access', async () => {
    const agent = await login('AGENT');
    const admin = await login('ADMIN');
    assert.equal((await request('/users', 'GET', agent)).status, 403);
    const users = await readJson<{ users: PublicUser[] }>(request('/users', 'GET', admin));
    assert.ok(users.users.some(user => user.id === userId('AGENT')));
    assert.equal((await request('/users/' + userId('ADMIN') + '/role', 'PATCH', admin, { role: 'EMPLOYEE' })).status, 409);
    const route = '/users/' + userId('EMPLOYEE') + '/role';
    const response = await request(route, 'PATCH', admin, { role: 'AGENT' });
    assert.equal(response.status, 200);
    assert.equal((await readJson<{ user: PublicUser }>(response)).user.role, 'AGENT');
  });
});
