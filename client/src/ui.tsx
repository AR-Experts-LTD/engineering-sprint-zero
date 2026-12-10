import { AlertCircle, ArrowRight, ChevronRight, Inbox, Layers3 } from 'lucide-react';
import type { ReactNode } from 'react';
import { priorityNames, statusNames, type Priority, type Status, type Ticket } from './types';

export function Brand() {
  return <span className="brand"><span className="brand-mark"><Layers3 size={23} strokeWidth={1.9} /></span>Spruce</span>;
}

export function Notice({ children }: { children: ReactNode }) {
  return <div role="alert" className="notice"><AlertCircle size={17} /><span>{children}</span></div>;
}

export function Loading({ label = 'Loading…' }: { label?: string }) {
  return <p className="loading" role="status">{label}</p>;
}

export function Failure({ message, retry }: { message: string; retry: () => void }) {
  return <div className="failure"><Notice>{message}</Notice><button className="button small" onClick={retry}>Try again</button></div>;
}

export function StatusChip({ value }: { value: Status }) {
  return <span className={'chip ' + value.toLowerCase()}><i />{statusNames[value]}</span>;
}

export function PriorityLabel({ value }: { value: Priority }) {
  return <span className={'priority ' + value.toLowerCase()}>
    <span className="bars" aria-hidden="true"><i /><i /><i /></span>{priorityNames[value]}
  </span>;
}

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
}

export function dateLabel(value: string, includeTime = false) {
  return new Intl.DateTimeFormat('en-GB', includeTime
    ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
    : { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(value));
}

export function ticketNumber(id: string) {
  return id.length <= 12 ? id.toUpperCase() : id.slice(-8).toUpperCase();
}

export function TicketRows({ tickets, empty, condensed = false }: { tickets: Ticket[]; empty: string; condensed?: boolean }) {
  if (!tickets.length) return <div className="empty"><Inbox size={26} /><p>{empty}</p></div>;
  return <div className={'ticket-table' + (condensed ? ' condensed' : '')}>
    <div className="ticket-columns" aria-hidden="true"><span>Request</span><span>Status</span><span>Priority</span>{!condensed && <span>Assigned to</span>}<span /></div>
    <ul className="rows">{tickets.map(ticket =>
      <li key={ticket.id}><a className="ticket-row" href={'#/tickets/' + encodeURIComponent(ticket.id)}>
        <span className="request-cell"><span className="ref">{ticketNumber(ticket.id)}</span><strong>{ticket.title}</strong></span>
        <span><StatusChip value={ticket.status} /></span>
        <span><PriorityLabel value={ticket.priority} /></span>
        {!condensed && <span className="assignee-cell">{ticket.assignee?.name ?? 'Unassigned'}</span>}
        <ChevronRight className="row-arrow" size={15} />
      </a></li>
    )}</ul>
  </div>;
}

export function NewTicketLink() {
  return <a href="#/new" className="button primary">New ticket <ArrowRight size={15} /></a>;
}
