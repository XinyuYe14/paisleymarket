'use client';

import { useActionState } from 'react';
import { deleteAccount } from './actions';

export default function DeleteAccount() {
  const [state, action, pending] = useActionState(deleteAccount, null);
  return (
    <form action={action} className="form">
      <div className="field">
        <label htmlFor="confirm">Type DELETE to remove your account and all your applications</label>
        <input id="confirm" name="confirm" type="text" autoComplete="off" />
        {state?.error && <span className="field-error">{state.error}</span>}
      </div>
      <div>
        <button className="btn btn-bad btn-sm" disabled={pending}>
          {pending ? 'Deleting…' : 'Delete my account'}
        </button>
      </div>
    </form>
  );
}
