import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, errorMessage } from './api';
import { priorityNames, type Priority, type Ticket } from './types';
import { Notice } from './ui';

export function NewTicket() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (title.trim().length < 8) {
      setError('Use at least 8 characters for the title.');
      return;
    }
    setPending(true);
    try {
      const { ticket } = await api<{ ticket: Ticket }>('/tickets', 'POST', { title: title.trim(), description: description.trim(), priority });
      window.location.hash = '/tickets/' + encodeURIComponent(ticket.id);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setPending(false);
    }
  }
  return <><a className="back" href="#/tickets"><ArrowLeft size={15} /> Ticket queue</a>
    <div className="page-heading"><div><h1>New ticket</h1><p>Tell the support team what you need help with.</p></div></div>
    <form className="panel editor" onSubmit={submit}>
      <label>Title<input required maxLength={120} value={title} onChange={e => setTitle(e.target.value)} placeholder="A short summary of the request" /></label>
      <label>Description<textarea required maxLength={4000} rows={6} value={description} onChange={e => setDescription(e.target.value)} placeholder="What happened, and who is affected?" /></label>
      <label>Priority<select value={priority} onChange={e => setPriority(e.target.value as Priority)}>{Object.entries(priorityNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
      {error && <Notice>{error}</Notice>}
      <div className="form-actions"><a className="button" href="#/tickets">Cancel</a><button className="button primary" aria-busy={pending}>Create ticket <ArrowRight size={15} /></button></div>
    </form></>;
}
