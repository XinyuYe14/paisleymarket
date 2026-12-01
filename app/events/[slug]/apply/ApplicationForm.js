'use client';

import { useActionState } from 'react';
import { submitApplication } from './actions';

function Err({ msg }) {
  return msg ? (
    <span className="field-error" role="alert">
      {msg}
    </span>
  ) : null;
}

export default function ApplicationForm({ event, categories, defaultEmail }) {
  const [state, action, pending] = useActionState(submitApplication, null);
  const e = state?.errors || {};
  const v = state?.values || {};

  return (
    <form action={action} className="form card" noValidate>
      <input type="hidden" name="slug" value={event.slug} />
      {Object.keys(e).length > 0 && (
        <div className="notice notice-bad" role="alert">
          {e.form || 'Please check the highlighted fields.'}
        </div>
      )}

      <div className="row-2">
        <div className="field">
          <label htmlFor="business_name">Business or stall name</label>
          <input id="business_name" name="business_name" type="text" defaultValue={v.business_name} required maxLength={80} />
          <Err msg={e.business_name} />
        </div>
        <div className="field">
          <label htmlFor="category_id">Category</label>
          <select id="category_id" name="category_id" defaultValue={v.category_id || ''} required>
            <option value="" disabled>
              Choose…
            </option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <Err msg={e.category_id} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="description">What will you sell?</label>
        <textarea id="description" name="description" defaultValue={v.description} required minLength={20} maxLength={600} />
        <span className="hint">20–600 characters. Shown on the stalls page if you are approved.</span>
        <Err msg={e.description} />
      </div>

      <div className="row-2">
        <div className="field">
          <label htmlFor="contact_email">Contact email</label>
          <input id="contact_email" name="contact_email" type="email" defaultValue={v.contact_email ?? defaultEmail} required />
          <Err msg={e.contact_email} />
        </div>
        <div className="field">
          <label htmlFor="phone">Phone (optional)</label>
          <input id="phone" name="phone" type="tel" defaultValue={v.phone} />
          <Err msg={e.phone} />
        </div>
      </div>

      <div className="field">
        <label htmlFor="website">Website or social media (optional)</label>
        <input id="website" name="website" type="url" placeholder="https://" defaultValue={v.website} />
        <Err msg={e.website} />
      </div>

      <fieldset className="field">
        <legend>Stall type</legend>
        <div className="options">
          {(event.stall_types || []).map((t) => (
            <label key={t.id} className="option">
              <input type="radio" name="stall_type" value={t.id} defaultChecked={v.stall_type === t.id} required />
              <span>
                <b>{t.label}</b> — £{t.fee}
                {event.sessions?.length > 1 ? ' per date' : ''}
              </span>
            </label>
          ))}
        </div>
        <Err msg={e.stall_type} />
      </fieldset>

      <fieldset className="field">
        <legend>Which dates?</legend>
        <div className="options">
          {(event.sessions || []).map((s) => (
            <label key={s.id} className="option">
              <input type="checkbox" name="sessions" value={s.id} defaultChecked={v.sessions?.includes(s.id)} />
              <span>{s.label}</span>
            </label>
          ))}
        </div>
        <Err msg={e.sessions} />
      </fieldset>

      <label className="option">
        <input type="checkbox" name="needs_power" defaultChecked={v.needs_power} />
        <span>I need an electricity supply</span>
      </label>

      <div className="field">
        <label className="option">
          <input type="checkbox" name="consent" required />
          <span>
            I have read the{' '}
            <a href="/privacy" target="_blank">
              privacy notice
            </a>{' '}
            and understand that the organisers will use these details to assess my application. I can delete my data at
            any time.
          </span>
        </label>
        <Err msg={e.consent} />
      </div>

      <div>
        <button className="btn btn-primary" disabled={pending} data-umami-event="Submit application">
          {pending ? 'Sending…' : 'Submit application'}
        </button>
      </div>
    </form>
  );
}
