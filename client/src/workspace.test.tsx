import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Login } from './Login';
import { Queue } from './Queue';
import { TicketPage } from './TicketPage';
import type { Ticket, User } from './types';

const employee: User = { id: 'person-one', name: 'Ari Birch', role: 'EMPLOYEE', email: 'ari@spruce.example' };
const ticket: Ticket = {
  id: 'SD-TEST', title: 'Printer paper delivery', description: 'Please restock the studio.',
  status: 'OPEN', priority: 'LOW', requester: employee, assignee: null,
  createdAt: '2025-10-01T12:00:00Z', updatedAt: '2025-10-01T12:00:00Z',
};

function json(value: unknown, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: { 'Content-Type': 'application/json' } });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  window.location.hash = '';
});

describe('workspace', () => {
  it('opens a session with the selected demo account', async () => {
    const request = vi.fn().mockResolvedValue(json({ user: employee }));
    vi.stubGlobal('fetch', request);
    const signedIn = vi.fn();
    render(<Login signedIn={signedIn} />);
    fireEvent.click(screen.getByRole('button', { name: 'Employee' }));
    await waitFor(() => expect(signedIn).toHaveBeenCalledWith(employee));
    expect(request).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({
      method: 'POST', credentials: 'same-origin',
      body: JSON.stringify({ email: 'employee@spruce.example', password: 'Spruce-Desk-42' }),
    }));
  });

  it('keeps the sign-in form open when credentials are rejected', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(json({ error: { message: 'Invalid credentials.' } }, 401)));
    const signedIn = vi.fn();
    render(<Login signedIn={signedIn} />);
    fireEvent.change(screen.getByLabelText('Email address'), { target: { value: 'ari@spruce.example' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'wrong-password' } });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/ }));
    expect((await screen.findByRole('alert')).textContent).toBe('Invalid credentials.');
    expect(signedIn).not.toHaveBeenCalled();
  });

  it('requests the active filters and opens the matching ticket', async () => {
    const request = vi.fn().mockResolvedValue(json({ tickets: [ticket] }));
    vi.stubGlobal('fetch', request);
    render(<Queue user={employee} query="q=Printer&status=OPEN" />);
    const link = await screen.findByRole('link', { name: /Printer paper delivery/ });
    expect(link.getAttribute('href')).toBe('#/tickets/SD-TEST');
    expect(request.mock.calls[0][0]).toBe('/api/tickets?q=Printer&status=OPEN');
    expect((screen.getByRole('searchbox') as HTMLInputElement).value).toBe('Printer');
  });

  it('posts a comment and refreshes the conversation', async () => {
    const request = vi.fn()
      .mockResolvedValueOnce(json({ ticket, comments: [] }))
      .mockResolvedValueOnce(json({ comment: { id: 'c1' } }, 201))
      .mockResolvedValueOnce(json({ ticket, comments: [{
        id: 'c1', body: 'One pack is enough.', author: employee, createdAt: ticket.createdAt,
      }] }));
    vi.stubGlobal('fetch', request);
    render(<TicketPage user={employee} id={ticket.id} />);
    fireEvent.change(await screen.findByLabelText('Add a comment'), { target: { value: 'One pack is enough.' } });
    fireEvent.click(screen.getByRole('button', { name: 'Post comment' }));
    await screen.findByText('One pack is enough.', { selector: 'p' });
    expect(request.mock.calls[1]).toEqual(['/api/tickets/SD-TEST/comments', expect.objectContaining({
      method: 'POST', body: JSON.stringify({ body: 'One pack is enough.' }),
    })]);
  });
});
