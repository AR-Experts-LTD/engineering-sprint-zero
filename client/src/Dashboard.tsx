import { ArrowRight, CircleCheck, CircleDot, Hourglass, Inbox, Layers3, UserRoundX } from 'lucide-react';
import { useResource } from './api';
import { Failure, Loading, NewTicketLink, TicketRows } from './ui';
import type { DashboardCounts, Ticket, User } from './types';

export function Dashboard({ user }: { user: User }) {
  const counts = useResource<DashboardCounts>('/dashboard');
  const recent = useResource<{ tickets: Ticket[] }>('/tickets');
  const data = counts.data;
  const metrics = data && [
    { name: 'All tickets', value: data.total, icon: Layers3, className: 'all', url: '#/tickets' },
    { name: 'Open', value: data.open, icon: CircleDot, className: 'open', url: '#/tickets?status=OPEN' },
    { name: 'In progress', value: data.inProgress, icon: Hourglass, className: 'in_progress', url: '#/tickets?status=IN_PROGRESS' },
    { name: 'Resolved', value: data.resolved, icon: CircleCheck, className: 'resolved', url: '#/tickets?status=RESOLVED' },
  ];
  const latest = recent.data?.tickets.slice().sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt)).slice(0, 5);
  return <>
    <div className="page-heading"><div><h1>Overview</h1><p>{user.role === 'EMPLOYEE' ? 'A snapshot of your support requests.' : 'A snapshot of your team’s support queue.'}</p></div><NewTicketLink /></div>
    {counts.error ? <Failure message={counts.error} retry={counts.reload} /> : !data || !metrics ? <Loading /> : <>
      <section className="metrics" aria-label="Ticket summary">{metrics.map(({ name, value, icon: Icon, className, url }) =>
        <a className={'metric ' + className} key={name} href={url}><span className="metric-top"><span>{name}</span><Icon size={18} /></span><strong>{value}</strong></a>
      )}</section>
      <section className="distribution panel" aria-label="Queue status">
        <div className="dist-heading"><span className="box-icon"><Inbox size={21} /></span><h2>Queue status</h2></div>
        <div className="dist-bars">
          <div className="stack" aria-label={`${data.open} open, ${data.inProgress} in progress, ${data.resolved} resolved`}>
            {metrics.slice(1).map(metric => <i key={metric.name} className={metric.className} style={{ flexGrow: metric.value }} />)}
          </div>
          <div className="legend">{metrics.slice(1).map(metric => <span key={metric.name}><i className={metric.className} />{metric.name}</span>)}</div>
        </div>
        <span className="unassigned"><UserRoundX size={16} /><strong>{data.unassigned}</strong> unassigned</span>
      </section>
    </>}
    <section className="panel"><div className="panel-heading"><h2>Recently updated</h2><a className="text-link" href="#/tickets">View queue <ArrowRight size={15} /></a></div>
      {recent.error ? <Failure message={recent.error} retry={recent.reload} /> : latest ? <TicketRows tickets={latest} condensed empty="Your queue is empty. Create a ticket to get started." /> : <Loading />}
    </section>
  </>;
}
