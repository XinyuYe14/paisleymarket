'use client';

import { useActionState, useState } from 'react';
import { signIn, signUp } from './actions';

export default function AuthForms({ next }) {
  const [mode, setMode] = useState('signin');
  const [inState, inAction, inPending] = useActionState(signIn, null);
  const [upState, upAction, upPending] = useActionState(signUp, null);

  return (
    <div className="card">
      <div className="tabs" role="tablist">
        <a href="#" role="tab" aria-selected={mode === 'signin'} className={mode === 'signin' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setMode('signin'); }}>
          Sign in
        </a>
        <a href="#" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={(e) => { e.preventDefault(); setMode('signup'); }}>
          Create account
        </a>
      </div>

      {mode === 'signin' ? (
        <form action={inAction} className="form">
          <input type="hidden" name="next" value={next} />
          {inState?.error && <div className="notice notice-bad">{inState.error}</div>}
          <div className="field">
            <label htmlFor="in-email">Email</label>
            <input id="in-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="in-password">Password</label>
            <input id="in-password" name="password" type="password" autoComplete="current-password" required />
          </div>
          <button className="btn btn-primary" disabled={inPending}>
            {inPending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      ) : (
        <form action={upAction} className="form">
          <input type="hidden" name="next" value={next} />
          {upState?.error && <div className="notice notice-bad">{upState.error}</div>}
          {upState?.message && <div className="notice notice-ok">{upState.message}</div>}
          <div className="field">
            <label htmlFor="up-name">Your name</label>
            <input id="up-name" name="full_name" type="text" autoComplete="name" required minLength={2} />
          </div>
          <div className="field">
            <label htmlFor="up-email">Email</label>
            <input id="up-email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="field">
            <label htmlFor="up-password">Password</label>
            <input id="up-password" name="password" type="password" autoComplete="new-password" required minLength={8} />
            <span className="hint">At least 8 characters.</span>
          </div>
          <p className="small muted">
            We only use your details to manage your stall application. See our <a href="/privacy">privacy notice</a>.
          </p>
          <button className="btn btn-primary" disabled={upPending}>
            {upPending ? 'Creating account…' : 'Create account'}
          </button>
        </form>
      )}
    </div>
  );
}
