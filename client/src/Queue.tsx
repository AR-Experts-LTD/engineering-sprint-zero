import { Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useResource } from './api';
import { Failure, Loading, NewTicketLink, TicketRows } from './ui';
import { priorityNames, statusNames, type Ticket, type User } from './types';

export function Queue({ query, user }: { query: string; user: User }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const list = useResource<{ tickets: Ticket[] }>('/tickets' + (query ? '?' + query : ''));
  useEffect(() => {
    const params = new URLSearchParams(query);
    setSearch(params.get('q') ?? '');
    setStatus(params.get('status') ?? '');
    setPriority(params.get('priority') ?? '');
  }, [query]);

  function apply(event: FormEvent) {
    event.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (status) params.set('status', status);
    if (priority) params.set('priority', priority);
    const suffix = params.size ? '?' + params.toString() : '';
    window.location.hash = '/tickets' + suffix;
  }

  return <>
    <div className="page-heading"><div><h1>Ticket queue</h1><p>{user.role === 'EMPLOYEE' ? 'Find and follow your support requests.' : 'Review and manage incoming support requests.'}</p></div><NewTicketLink /></div>
    <section className="panel">
      <form className="filters" onSubmit={apply}>
        <label className="search"><span>Search</span><span className="search-control"><Search size={17} /><input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search tickets" type="search" /></span></label>
        <label>Status<select value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{Object.entries(statusNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
        <label>Priority<select value={priority} onChange={e => setPriority(e.target.value)}><option value="">All priorities</option>{Object.entries(priorityNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}</select></label>
        <button type="submit" className="button"><SlidersHorizontal size={15} />Apply</button>
        {query && <a href="#/tickets" className="text-link">Clear</a>}
      </form>
      {list.error ? <Failure message={list.error} retry={list.reload} /> : !list.data ? <Loading /> : <>
        <div className="panel-heading"><h2>{query ? 'Matching tickets' : 'All tickets'}</h2><span className="count">{list.data.tickets.length}</span></div>
        <TicketRows tickets={list.data.tickets} empty={query ? 'No tickets match these filters.' : 'Your queue is empty. Create a ticket to get started.'} />
      </>}
    </section>
  </>;
}
