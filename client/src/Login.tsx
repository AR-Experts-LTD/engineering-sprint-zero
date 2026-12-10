import { ArrowRight, Headphones, KeyRound, ShieldCheck, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { api, errorMessage } from './api';
import { Brand, Notice } from './ui';
import type { User } from './types';

const accounts = [
  { short: 'employee', name: 'Employee', icon: UserRound },
  { short: 'agent', name: 'Support agent', icon: Headphones },
  { short: 'admin', name: 'Administrator', icon: ShieldCheck },
];

export function Login({ signedIn }: { signedIn: (user: User) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function signIn(address: string, pass: string) {
    setBusy(true);
    setError('');
    try {
      const { user } = await api<{ user: User }>('/auth/login', 'POST', { email: address, password: pass });
      signedIn(user);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void signIn(email.trim(), password);
  }

  return <main className="login">
    <div className="login-panel">
      <Brand />
      <div className="login-copy">
        <p className="overline"><span className="accent-rule" /> IT Operations</p>
        <h1>Service<span>Desk<span className="gold">.</span></span></h1>
        <p>One place to request support, follow a ticket, and help the team get back to work.</p>
      </div>
      <div className="contours" aria-hidden="true" />
    </div>
    <div className="login-form-wrap"><div className="login-form">
      <span className="login-icon"><KeyRound size={23} /></span>
      <h2>Sign in to ServiceDesk</h2>
      <p>Enter your workspace credentials.</p>
      <form onSubmit={submit}>
        <label>Email address<input type="email" autoComplete="username" placeholder="name@spruce.example" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} /></label>
        {error && <Notice>{error}</Notice>}
        <button className="button primary sign-in" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} /></button>
      </form>
      <div className="demo">
        <h3>Use a demo account</h3>
        <div className="demo-options">{accounts.map(({ short, name, icon: Icon }) =>
          <button type="button" key={short} disabled={busy} onClick={() => void signIn(short + '@spruce.example', 'Spruce-Desk-42')}>
            <Icon size={18} />{name}<ArrowRight size={14} />
          </button>
        )}</div>
      </div>
    </div></div>
  </main>;
}
