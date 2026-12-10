import { ArrowLeft, MessageSquare, Send, UserRoundPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, errorMessage, useResource } from './api';
import { statusNames, type Status, type TicketDetail, type User } from './types';
import { dateLabel, Failure, initials, Loading, Notice, PriorityLabel, StatusChip, ticketNumber } from './ui';

export function TicketPage({ id, user }: { id: string; user: User }) {
  const path = '/tickets/' + encodeURIComponent(id);
  const detail = useResource<TicketDetail>(path);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function change(suffix: string, method: string, body?: unknown) {
    setPending(true);
    setError('');
    try {
      await api(path + suffix, method, body);
      if (suffix === '/comments') setDraft('');
      detail.reload();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }

  function comment(event: FormEvent) {
    event.preventDefault();
    if (draft.trim()) void change('/comments', 'POST', { body: draft.trim() });
  }

  if (detail.error) return <Failure message={detail.error} retry={detail.reload} />;
  if (!detail.data) return <Loading label="Loading ticket…" />;
  const { ticket, comments } = detail.data;

  return <><a className="back" href="#/tickets"><ArrowLeft size={15} /> Ticket queue</a>
    <div className="page-heading detail-heading"><div><p className="ref">{ticketNumber(ticket.id)}</p><h1>{ticket.title}</h1></div></div>
    {error && <Notice>{error}</Notice>}
    <div className="detail-grid">
      <div className="detail-main">
        <section className="panel padded"><h2>Description</h2><p className="prose">{ticket.description}</p></section>
        <section className="panel padded"><h2 className="icon-heading"><MessageSquare size={19} /> Comments <span className="count">{comments.length}</span></h2>
          {comments.length ? <ol className="comments">{comments.map(entry => <li key={entry.id}>
            <span className="avatar small-avatar">{initials(entry.author.name)}</span>
            <div><div className="comment-heading"><strong>{entry.author.name}</strong> <time dateTime={entry.createdAt}>{dateLabel(entry.createdAt, true)}</time></div><p className="prose">{entry.body}</p></div>
          </li>)}</ol> : <p className="muted">No comments yet.</p>}
          <form onSubmit={comment} className="comment-form"><label>Add a comment<textarea maxLength={2000} rows={3} required value={draft} onChange={e => setDraft(e.target.value)} /></label>
            <button className="button primary small" disabled={pending || !draft.trim()}><Send size={14} /> Post comment</button></form>
        </section>
      </div>
      <aside className="panel padded facts"><h2>Ticket details</h2>
        <dl><dt>Status</dt><dd><StatusChip value={ticket.status} /></dd>
          <dt>Priority</dt><dd><PriorityLabel value={ticket.priority} /></dd>
          <dt>Requested by</dt><dd>{ticket.requester.name}</dd>
          <dt>Assigned to</dt><dd>{ticket.assignee?.name ?? 'Unassigned'}</dd>
          <dt>Opened</dt><dd>{dateLabel(ticket.createdAt, true)}</dd>
          <dt>Updated</dt><dd>{dateLabel(ticket.updatedAt, true)}</dd>
        </dl>
        {!ticket.assignee && ticket.status !== 'RESOLVED' && <button className="button" disabled={pending} onClick={() => void change('/claim', 'POST')}><UserRoundPlus size={15} /> Claim ticket</button>}
        {user.role !== 'EMPLOYEE' && <label className="status-picker">Change status<select value={ticket.status} disabled={pending} onChange={e => void change('/status', 'PATCH', { status: e.target.value as Status })}>
          {Object.entries(statusNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select></label>}
      </aside>
    </div>
  </>;
}
