import { saveEvent } from './actions';

// Used both to create a new event and to edit an existing one.
export default function EventForm({ event }) {
  const sessionsText = (event?.sessions || []).map((s) => s.label).join('\n');
  const typesText = (event?.stall_types || []).map((t) => `${t.label} | ${t.fee}`).join('\n');

  return (
    <form action={saveEvent} className="form card">
      {event && <input type="hidden" name="id" value={event.id} />}
      <input type="hidden" name="event_slug" value={event?.slug || ''} />
      <input type="hidden" name="tab" value={event ? 'settings' : 'new'} />
      <input type="hidden" name="sessions_unchanged" value={sessionsText} />
      <input type="hidden" name="types_unchanged" value={typesText} />

      <div className="row-2">
        <div className="field">
          <label htmlFor="name">Event name</label>
          <input id="name" name="name" type="text" defaultValue={event?.name} required />
        </div>
        <div className="field">
          <label htmlFor="slug">Web address</label>
          <input id="slug" name="slug" type="text" defaultValue={event?.slug} placeholder="paisley-easter-2027" required pattern="[a-z0-9-]{3,40}" />
          <span className="hint">Used in the link: /events/web-address</span>
        </div>
      </div>
      <div className="field">
        <label htmlFor="tagline">Tagline</label>
        <input id="tagline" name="tagline" type="text" defaultValue={event?.tagline || ''} />
      </div>
      <div className="field">
        <label htmlFor="description">Description</label>
        <textarea id="description" name="description" defaultValue={event?.description || ''} />
      </div>
      <div className="row-2">
        <div className="field">
          <label htmlFor="location">Location</label>
          <input id="location" name="location" type="text" defaultValue={event?.location} required />
        </div>
        <div className="row-2">
          <div className="field">
            <label htmlFor="lat">Latitude</label>
            <input id="lat" name="lat" type="text" defaultValue={event?.lat ?? ''} inputMode="decimal" />
          </div>
          <div className="field">
            <label htmlFor="lon">Longitude</label>
            <input id="lon" name="lon" type="text" defaultValue={event?.lon ?? ''} inputMode="decimal" />
          </div>
        </div>
      </div>
      <div className="row-2">
        <div className="field">
          <label htmlFor="starts_on">First day</label>
          <input id="starts_on" name="starts_on" type="date" defaultValue={event?.starts_on} required />
        </div>
        <div className="field">
          <label htmlFor="ends_on">Last day</label>
          <input id="ends_on" name="ends_on" type="date" defaultValue={event?.ends_on} required />
        </div>
        <div className="field">
          <label htmlFor="application_deadline">Applications close</label>
          <input id="application_deadline" name="application_deadline" type="date" defaultValue={event?.application_deadline || ''} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="opening_hours">Opening hours</label>
        <input id="opening_hours" name="opening_hours" type="text" defaultValue={event?.opening_hours || ''} />
      </div>
      <div className="row-2">
        <div className="field">
          <label htmlFor="sessions">Dates traders can book (one per line)</label>
          <textarea id="sessions" name="sessions" defaultValue={sessionsText} placeholder={'Fri 4 – Sun 6 December\nFri 11 – Sun 13 December'} />
        </div>
        <div className="field">
          <label htmlFor="stall_types">Stall types (one per line: name | fee in £)</label>
          <textarea id="stall_types" name="stall_types" defaultValue={typesText} placeholder={'Small table (2 m) | 60\nStandard chalet (3 m) | 120'} />
        </div>
      </div>
      <div className="row-2">
        <div className="field">
          <label htmlFor="rows">Site plan rows</label>
          <input id="rows" name="rows" type="text" defaultValue={(event?.layout?.rows || ['A', 'B', 'C']).join(', ')} />
          <span className="hint">Letters separated by commas, e.g. A, B, C</span>
        </div>
        <div className="field">
          <label htmlFor="cols">Pitches per row</label>
          <input id="cols" name="cols" type="text" inputMode="numeric" defaultValue={event?.layout?.cols || 8} />
        </div>
      </div>
      <div className="field">
        <label htmlFor="payment_link">Stripe payment link (optional)</label>
        <input id="payment_link" name="payment_link" type="url" defaultValue={event?.payment_link || ''} placeholder="https://buy.stripe.com/test_..." />
        <span className="hint">Create one in the Stripe dashboard (test mode). Approved traders see a “Pay” button.</span>
      </div>
      <label className="option">
        <input type="checkbox" name="is_published" defaultChecked={event ? event.is_published : true} />
        <span>Show this event on the public site</span>
      </label>
      <div>
        <button className="btn btn-primary">{event ? 'Save changes' : 'Create event'}</button>
      </div>
    </form>
  );
}
