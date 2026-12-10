import { UsersRound } from 'lucide-react';
import { useState } from 'react';
import { api, errorMessage, useResource } from './api';
import { roleNames, type Role, type User } from './types';
import { Failure, initials, Loading, Notice } from './ui';

export function Users({ self }: { self: User }) {
  const directory = useResource<{ users: User[] }>('/users');
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  async function setRole(id: string, role: Role) {
    setError('');
    setBusy(id);
    try {
      await api('/users/' + encodeURIComponent(id) + '/role', 'PATCH', { role });
      directory.reload();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy('');
    }
  }
  return <>
    <div className="page-heading"><div><h1>People</h1><p>Manage roles for your workspace.</p></div></div>
    {error && <Notice>{error}</Notice>}
    <section className="panel"><div className="panel-heading"><h2 className="icon-heading"><UsersRound size={19} /> Workspace members</h2></div>
      {directory.error ? <Failure message={directory.error} retry={directory.reload} /> : !directory.data ? <Loading /> : <ul className="members">{directory.data.users.map(user => <li key={user.id}>
        <span className="avatar">{initials(user.name)}</span>
        <div className="person"><strong>{user.name}{user.id === self.id && ' (you)'}</strong><span>{user.email}</span></div>
        <select aria-label={'Role for ' + user.name} disabled={user.id === self.id || busy === user.id} value={user.role} onChange={e => void setRole(user.id, e.target.value as Role)}>
          {Object.entries(roleNames).map(([value, name]) => <option key={value} value={value}>{name}</option>)}
        </select>
      </li>)}</ul>}
    </section>
  </>;
}
