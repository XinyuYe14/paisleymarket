import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import { lookup, pitchCodes, statusLabel, paymentLabel } from '@/lib/events';
import FloorPlan from '@/components/FloorPlan';
import EventForm from './EventForm';
import {
  approveApplication,
  rejectApplication,
  setPayment,
  updateStall,
  addScheduleItem,
  deleteScheduleItem,
  addAnnouncement,
  deleteAnnouncement,
} from './actions';

export const metadata = { title: 'Admin' };

const TABS = [
  ['applications', 'Applications'],
  ['stalls', 'Stalls & site plan'],
  ['programme', 'Programme'],
  ['messages', 'Messages to traders'],
  ['settings', 'Event settings'],
];

export default async function AdminPage({ searchParams }) {
  const sp = await searchParams;
  const tab = sp.tab || 'applications';
  const status = sp.status || 'pending';
  const { supabase, profile } = await getSession();
  if (profile?.role !== 'admin') redirect('/dashboard');

  const { data: events } = await supabase.from('events').select('*').order('starts_on');
  const event = events?.find((e) => e.slug === sp.event) || events?.[0];

  // Hidden fields every admin form sends back, so we return to the same view.
  const Back = ({ t = tab }) => (
    <>
      <input type="hidden" name="event_slug" value={event?.slug || ''} />
      <input type="hidden" name="tab" value={t} />
    </>
  );

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Organiser dashboard</h1>
        <nav className="chips" aria-label="Choose event">
          {events?.map((e) => (
            <Link key={e.id} href={`/admin?event=${e.slug}&tab=${tab === 'new' ? 'applications' : tab}`} className={`chip ${e.id === event?.id && tab !== 'new' ? 'active' : ''}`}>
              {e.name}
            </Link>
          ))}
          <Link href="/admin?tab=new" className={`chip ${tab === 'new' ? 'active' : ''}`}>
            + New event
          </Link>
        </nav>
      </div>

      {sp.error && <div className="notice notice-bad">{sp.error}</div>}
      {sp.saved && <div className="notice notice-ok">Event saved.</div>}

      {tab === 'new' ? (
        <>
          <h2>Create a new event</h2>
          <p className="muted">The same booking system works for any market or fair.</p>
          <EventForm />
        </>
      ) : !event ? (
        <div className="card empty">No events yet. Create one with “+ New event”.</div>
      ) : (
        <>
          <nav className="tabs" aria-label="Admin sections">
            {TABS.map(([key, label]) => (
              <Link key={key} href={`/admin?event=${event.slug}&tab=${key}`} className={tab === key ? 'active' : ''}>
                {label}
              </Link>
            ))}
          </nav>

          {tab === 'applications' && <Applications supabase={supabase} event={event} status={status} Back={Back} />}
          {tab === 'stalls' && <Stalls supabase={supabase} event={event} Back={Back} />}
          {tab === 'programme' && <Programme supabase={supabase} event={event} Back={Back} />}
          {tab === 'messages' && <Messages supabase={supabase} event={event} Back={Back} />}
          {tab === 'settings' && (
            <>
              <p>
                <Link href={`/events/${event.slug}`}>View public page →</Link>
              </p>
              <EventForm event={event} />
            </>
          )}
        </>
      )}
    </div>
  );
}

async function Applications({ supabase, event, status, Back }) {
  const { data: all } = await supabase
    .from('applications')
    .select('id, business_name, description, contact_email, phone, website, stall_type, needs_power, sessions, status, payment_status, fee_amount, admin_note, created_at, categories!applications_category_id_fkey(name), profiles(full_name)')
    .eq('event_id', event.id)
    .order('created_at');
  const { data: taken } = await supabase.from('stalls').select('pitch_code').eq('event_id', event.id);

  const counts = Object.fromEntries(['pending', 'approved', 'rejected'].map((s) => [s, all?.filter((a) => a.status === s).length || 0]));
  const apps = all?.filter((a) => a.status === status) || [];
  const used = new Set((taken || []).map((t) => t.pitch_code).filter(Boolean));
  const free = pitchCodes(event.layout).filter((c) => !used.has(c));
  const unpaid = all?.filter((a) => a.status === 'approved' && a.payment_status === 'unpaid').length || 0;

  return (
    <>
      <div className="grid stats-grid" style={{ marginBottom: 20 }}>
        <div className="card stat">
          <b>{counts.pending}</b> waiting for review
        </div>
        <div className="card stat">
          <b>{counts.approved}</b> approved
        </div>
        <div className="card stat">
          <b>{unpaid}</b> fees unpaid
        </div>
        <div className="card stat">
          <b>{free.length}</b> pitches free
        </div>
      </div>

      <nav className="chips">
        {['pending', 'approved', 'rejected'].map((s) => (
          <Link key={s} href={`/admin?event=${event.slug}&tab=applications&status=${s}`} className={`chip ${status === s ? 'active' : ''}`}>
            {statusLabel[s]} ({counts[s]})
          </Link>
        ))}
      </nav>

      {apps.length ? (
        <div className="table-wrap card" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Trader</th>
                <th>Application</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {apps.map((a) => {
                const type = lookup(event.stall_types, a.stall_type);
                return (
                  <tr key={a.id}>
                    <td style={{ minWidth: 190 }}>
                      <b>{a.business_name}</b>
                      <div className="small muted">{a.profiles?.full_name}</div>
                      <div className="small">
                        <a href={`mailto:${a.contact_email}`}>{a.contact_email}</a>
                      </div>
                      {a.phone && <div className="small">{a.phone}</div>}
                      {a.website && (
                        <div className="small">
                          <a href={a.website} target="_blank" rel="noreferrer">
                            Website
                          </a>
                        </div>
                      )}
                      <div className="small muted">Sent {new Date(a.created_at).toLocaleDateString('en-GB')}</div>
                    </td>
                    <td>
                      <span className="tag">{a.categories?.name}</span>
                      <p className="small" style={{ marginTop: 8 }}>
                        {a.description}
                      </p>
                      <div className="small muted">
                        {type?.label || a.stall_type} · {a.sessions.map((s) => lookup(event.sessions, s)?.label || s).join('; ')}
                        {a.needs_power ? ' · needs power' : ''}
                        {a.fee_amount != null && <> · fee <b>£{Number(a.fee_amount)}</b></>}
                      </div>
                      {a.admin_note && <div className="small">Note: {a.admin_note}</div>}
                    </td>
                    <td>
                      <form className="admin-actions">
                        <Back />
                        <input type="hidden" name="id" value={a.id} />
                        <input type="text" name="note" placeholder="Note to trader (optional)" defaultValue={a.admin_note || ''} />
                        {a.status !== 'approved' && (
                          <select name="pitch" defaultValue="">
                            <option value="">Pitch: assign later</option>
                            {free.map((c) => (
                              <option key={c} value={c}>
                                Pitch {c}
                              </option>
                            ))}
                          </select>
                        )}
                        <div className="btn-row">
                          {a.status !== 'approved' && (
                            <button formAction={approveApplication} className="btn btn-ok btn-sm">
                              Approve
                            </button>
                          )}
                          {a.status !== 'rejected' && (
                            <button formAction={rejectApplication} className="btn btn-bad btn-sm">
                              Reject
                            </button>
                          )}
                        </div>
                      </form>
                      {a.status === 'approved' && (
                        <form action={setPayment} className="btn-row" style={{ marginTop: 10, alignItems: 'center' }}>
                          <Back />
                          <input type="hidden" name="id" value={a.id} />
                          <select name="payment_status" defaultValue={a.payment_status}>
                            {Object.entries(paymentLabel).map(([k, v]) => (
                              <option key={k} value={k}>
                                {v}
                              </option>
                            ))}
                          </select>
                          <button className="btn btn-ghost btn-sm">Save</button>
                        </form>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card empty">Nothing here.</div>
      )}
    </>
  );
}

async function Stalls({ supabase, event, Back }) {
  const [{ data: stalls }, { data: categories }] = await Promise.all([
    supabase.from('stalls').select('id, name, pitch_code, is_published, category_id, categories(name)').eq('event_id', event.id).order('name'),
    supabase.from('categories').select('id, name').order('id'),
  ]);
  const used = new Set((stalls || []).map((s) => s.pitch_code).filter(Boolean));
  const codes = pitchCodes(event.layout);

  return (
    <>
      <FloorPlan layout={event.layout} stalls={stalls} categories={categories} />
      <h3 style={{ marginTop: 32 }}>Approved stalls</h3>
      {stalls?.length ? (
        <div className="table-wrap card" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr>
                <th>Stall</th>
                <th>Pitch and visibility</th>
              </tr>
            </thead>
            <tbody>
              {stalls.map((s) => (
                <tr key={s.id}>
                  <td>
                    <b>{s.name}</b>
                    <div className="small muted">{s.categories?.name}</div>
                  </td>
                  <td>
                    <form action={updateStall} className="btn-row" style={{ alignItems: 'center' }}>
                      <Back />
                      <input type="hidden" name="id" value={s.id} />
                      <select name="pitch" defaultValue={s.pitch_code || ''}>
                        <option value="">No pitch</option>
                        {codes
                          .filter((c) => c === s.pitch_code || !used.has(c))
                          .map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                      </select>
                      <label className="small" style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <input type="checkbox" name="is_published" defaultChecked={s.is_published} /> Visible
                      </label>
                      <button className="btn btn-ghost btn-sm">Save</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="card empty">No stalls yet. Approve an application to add a stall.</div>
      )}
    </>
  );
}

async function Programme({ supabase, event, Back }) {
  const { data: items } = await supabase.from('schedule_items').select('id, starts_at, title, place').eq('event_id', event.id).order('starts_at');
  return (
    <div className="grid-2">
      <div>
        <h3>Programme</h3>
        {items?.length ? (
          <div className="table-wrap card" style={{ padding: 0 }}>
            <table>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id}>
                    <td className="small" style={{ whiteSpace: 'nowrap' }}>
                      {new Date(i.starts_at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })}
                    </td>
                    <td>
                      <b>{i.title}</b>
                      {i.place && <div className="small muted">{i.place}</div>}
                    </td>
                    <td>
                      <form action={deleteScheduleItem}>
                        <Back />
                        <input type="hidden" name="id" value={i.id} />
                        <button className="btn btn-ghost btn-sm">Delete</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="card empty">No programme items yet.</div>
        )}
      </div>
      <form action={addScheduleItem} className="form card">
        <Back />
        <input type="hidden" name="event_id" value={event.id} />
        <h3>Add to programme</h3>
        <div className="row-2">
          <div className="field">
            <label htmlFor="date">Date</label>
            <input id="date" name="date" type="date" min={event.starts_on} max={event.ends_on} required />
          </div>
          <div className="field">
            <label htmlFor="time">Time</label>
            <input id="time" name="time" type="time" required />
          </div>
        </div>
        <div className="field">
          <label htmlFor="title">Title</label>
          <input id="title" name="title" type="text" required />
        </div>
        <div className="field">
          <label htmlFor="place">Place</label>
          <input id="place" name="place" type="text" />
        </div>
        <div className="field">
          <label htmlFor="pdesc">Description</label>
          <textarea id="pdesc" name="description" />
        </div>
        <div>
          <button className="btn btn-primary">Add</button>
        </div>
      </form>
    </div>
  );
}

async function Messages({ supabase, event, Back }) {
  const { data: items } = await supabase.from('announcements').select('id, title, body, created_at').eq('event_id', event.id).order('created_at', { ascending: false });
  return (
    <div className="grid-2">
      <form action={addAnnouncement} className="form card">
        <Back />
        <input type="hidden" name="event_id" value={event.id} />
        <h3>New message</h3>
        <p className="small muted">Shown on the dashboard of every trader who applied to this event.</p>
        <div className="field">
          <label htmlFor="mtitle">Title</label>
          <input id="mtitle" name="title" type="text" required />
        </div>
        <div className="field">
          <label htmlFor="mbody">Message</label>
          <textarea id="mbody" name="body" required />
        </div>
        <div>
          <button className="btn btn-primary">Send to traders</button>
        </div>
      </form>
      <div>
        <h3>Sent messages</h3>
        {items?.length ? (
          items.map((m) => (
            <article key={m.id} className="card" style={{ marginBottom: 12 }}>
              <b>{m.title}</b>
              <p className="small" style={{ whiteSpace: 'pre-line', margin: '6px 0' }}>
                {m.body}
              </p>
              <div className="btn-row" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="small muted">{new Date(m.created_at).toLocaleDateString('en-GB')}</span>
                <form action={deleteAnnouncement}>
                  <Back />
                  <input type="hidden" name="id" value={m.id} />
                  <button className="btn btn-ghost btn-sm">Delete</button>
                </form>
              </div>
            </article>
          ))
        ) : (
          <div className="card empty">No messages yet.</div>
        )}
      </div>
    </div>
  );
}
