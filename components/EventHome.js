import Link from 'next/link';
import EventNav from './EventNav';
import { applicationsOpen, formatDateRange } from '@/lib/events';

export default async function EventHome({ supabase, event }) {
  const [{ count }, { data: upcoming }] = await Promise.all([
    supabase.from('stalls').select('id', { count: 'exact', head: true }).eq('event_id', event.id).eq('is_published', true),
    supabase
      .from('schedule_items')
      .select('id, starts_at, title, place')
      .eq('event_id', event.id)
      .order('starts_at')
      .limit(3),
  ]);

  const open = applicationsOpen(event);
  const hasMap = event.lat != null && event.lon != null;
  const bbox = hasMap ? [event.lon - 0.006, event.lat - 0.003, event.lon + 0.006, event.lat + 0.003].join(',') : '';

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>{event.name}</h1>
          {event.tagline && <p>{event.tagline}</p>}
          <div className="facts">
            <span>
              <b>When</b> {formatDateRange(event.starts_on, event.ends_on)}
            </span>
            <span>
              <b>Where</b> {event.location}
            </span>
            <span>
              <b>Stalls</b> {count ?? 0} confirmed
            </span>
          </div>
          <div className="btn-row">
            <Link href={`/events/${event.slug}/stalls`} className="btn btn-light">
              Browse the stalls
            </Link>
            {open && (
              <Link href={`/events/${event.slug}/apply`} className="btn btn-primary" data-umami-event="Apply CTA (hero)">
                Apply for a stall
              </Link>
            )}
          </div>
        </div>
      </section>

      <div className="wrap">
        <EventNav event={event} active="overview" />
      </div>

      <section className="section" style={{ paddingTop: 24 }}>
        <div className="wrap grid-2">
          <div>
            <h2>About the market</h2>
            {event.description && <p>{event.description}</p>}
            {event.opening_hours && (
              <>
                <h3>Opening times</h3>
                <p>{event.opening_hours}</p>
              </>
            )}
            {event.sessions?.length > 0 && (
              <>
                <h3>Dates</h3>
                <ul>
                  {event.sessions.map((s) => (
                    <li key={s.id}>{s.label}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <img className="photo" src="/img/mulled-wine.jpg" alt="Two glasses of mulled wine with Christmas biscuits" />
        </div>
      </section>

      {upcoming?.length > 0 && (
        <section className="section" style={{ background: '#fff' }}>
          <div className="wrap">
            <h2>Coming up</h2>
            <div className="grid">
              {upcoming.map((i) => (
                <div key={i.id} className="card">
                  <span className="tag">
                    {new Date(i.starts_at).toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' })}
                  </span>
                  <h3 style={{ marginTop: 10 }}>{i.title}</h3>
                  {i.place && <p className="muted small">{i.place}</p>}
                </div>
              ))}
            </div>
            <p style={{ marginTop: 20 }}>
              <Link href={`/events/${event.slug}/whats-on`}>See the full programme →</Link>
            </p>
          </div>
        </section>
      )}

      <section className="section">
        <div className="wrap">
          <h2>Trade at the market</h2>
          <p className="muted">
            {open
              ? `Applications are open${event.application_deadline ? ` until ${new Date(event.application_deadline + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}` : ''}. Applying takes about five minutes.`
              : 'Applications for this event are closed.'}
          </p>
          <div className="grid">
            <div className="card">
              <div className="step-num">1</div>
              <h3>Create an account</h3>
              <p className="muted">Sign up with your email so you can follow your application.</p>
            </div>
            <div className="card">
              <div className="step-num">2</div>
              <h3>Tell us about your stall</h3>
              <p className="muted">Choose a category, a stall type and the dates you want to trade.</p>
            </div>
            <div className="card">
              <div className="step-num">3</div>
              <h3>Get a pitch</h3>
              <p className="muted">Approved traders get a pitch on the site plan and pay the fee online.</p>
            </div>
          </div>
        </div>
      </section>

      {hasMap && (
        <section className="section" style={{ background: '#fff' }}>
          <div className="wrap grid-2">
            <div>
              <h2>Find us</h2>
              <p>{event.location}</p>
              <p className="muted small">Map data © OpenStreetMap contributors.</p>
            </div>
            <iframe
              className="map"
              title={`Map of ${event.name}`}
              loading="lazy"
              src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${event.lat},${event.lon}`}
            />
          </div>
        </section>
      )}
    </>
  );
}
