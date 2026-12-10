import { ChevronRight, House, LayoutDashboard, LifeBuoy, LogOut, Ticket as TicketIcon, UsersRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, ApiError, errorMessage } from './api';
import { Dashboard } from './Dashboard';
import { Login } from './Login';
import { NewTicket } from './NewTicket';
import { Queue } from './Queue';
import { TicketPage } from './TicketPage';
import { Users } from './Users';
import { roleNames, type User } from './types';
import { Brand, Failure, initials, Loading, Notice } from './ui';

function getRoute() {
  return window.location.hash.slice(1) || '/';
}

export default function App() {
  const [user, setUser] = useState<User | null>();
  const [sessionError, setSessionError] = useState('');
  const [revision, setRevision] = useState(0);
  const [route, setRoute] = useState(getRoute);
  const [signingOut, setSigningOut] = useState(false);
  const [actionError, setActionError] = useState('');
  useEffect(() => {
    const onRoute = () => { setRoute(getRoute()); window.scrollTo(0, 0); };
    const expired = () => { setUser(null); setActionError(''); };
    window.addEventListener('hashchange', onRoute);
    window.addEventListener('session-expired', expired);
    return () => {
      window.removeEventListener('hashchange', onRoute);
      window.removeEventListener('session-expired', expired);
    };
  }, []);
  useEffect(() => {
    let current = true;
    setSessionError('');
    api<{ user: User }>('/auth/me').then(
      data => { if (current) setUser(data.user); },
      cause => {
        if (!current) return;
        if (cause instanceof ApiError && cause.status === 401) setUser(null);
        else setSessionError(errorMessage(cause));
      },
    );
    return () => { current = false; };
  }, [revision]);

  async function logout() {
    setActionError('');
    setSigningOut(true);
    try {
      await api('/auth/logout', 'POST');
      setUser(null);
      window.location.hash = '/';
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setSigningOut(false);
    }
  }

  if (sessionError) return <main className="session-state"><Brand /><Failure message={sessionError} retry={() => setRevision(v => v + 1)} /></main>;
  if (user === undefined) return <main className="session-state"><Brand /><Loading label="Opening your workspace…" /></main>;
  if (!user) return <Login signedIn={setUser} />;
  const [path, query = ''] = route.split('?');
  const detailRoute = /^\/tickets\/[^/]+$/.test(path);
  let page;
  let current = 'Overview';
  if (path === '/') page = <Dashboard user={user} />;
  else if (path === '/tickets') { current = 'Ticket queue'; page = <Queue user={user} query={query} />; }
  else if (detailRoute) {
    current = 'Ticket details';
    try {
      const id = decodeURIComponent(path.slice('/tickets/'.length));
      page = <TicketPage key={id} user={user} id={id} />;
    } catch { page = <Notice>This ticket address is invalid.</Notice>; }
  } else if (path === '/new') { current = 'New ticket'; page = <NewTicket />; }
  else if (path === '/people' && user.role === 'ADMIN') { current = 'People'; page = <Users self={user} />; }
  else { current = 'Page unavailable'; page = <section className="panel padded"><h1>Page unavailable</h1><a className="text-link" href="#/">Go to overview</a></section>; }

  const links = [
    { url: '/', label: 'Overview', icon: LayoutDashboard, active: path === '/' },
    { url: '/tickets', label: 'Ticket queue', icon: TicketIcon, active: path === '/tickets' || detailRoute || path === '/new' },
    ...(user.role === 'ADMIN' ? [{ url: '/people', label: 'People', icon: UsersRound, active: path === '/people' }] : []),
  ];
  return <div className="shell">
    <a className="skip-link" href="#main-content" onClick={event => { event.preventDefault(); document.getElementById('main-content')?.focus(); }}>Skip to content</a>
    <aside className="sidebar"><a href="#/" className="brand-home" aria-label="Spruce overview"><Brand /></a>
      <div className="workspace-name"><LifeBuoy size={18} />ServiceDesk</div>
      <nav aria-label="Workspace">{links.map(({ url, label, icon: Icon, active }) =>
        <a href={'#' + url} key={url} aria-current={active ? 'page' : undefined}><Icon size={18} /><span>{label}</span></a>
      )}</nav>
      <div className="profile"><div className="profile-person"><span className="avatar">{initials(user.name)}</span><div><strong>{user.name}</strong><small>{roleNames[user.role]}</small></div></div>
        <button className="logout" onClick={() => void logout()} disabled={signingOut}><LogOut size={16} /><span>Sign out</span></button>
      </div>
    </aside>
    <div className="workspace"><header className="topbar"><House size={15} /><span>Workspace</span><ChevronRight size={13} /><strong>{current}</strong></header>
      <main tabIndex={-1} id="main-content" className="content">{actionError && <Notice>{actionError}</Notice>}{page}</main>
    </div>
  </div>;
}
