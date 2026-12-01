import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import { lookup, statusLabel, paymentLabel } from '@/lib/events';
import { withdrawApplication } from './actions';
import DeleteAccount from './DeleteAccount';

export const metadata = { title: 'My applications' };

export default async function DashboardPage({ searchParams }) {
  const { submitted } = await searchParams;
  const { supabase, user, profile } = await getSession();

  const { data: apps } = await supabase
    .from('applications')
    .select(
      'id, business_name, status, payment_status, fee_amount, admin_note, stall_type, sessions, created_at, categories!applications_category_id_fkey(name), events!applications_event_id_fkey(id, slug, name, sessions, stall_types, payment_link), stalls(pitch_code)'
    )
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  const eventIds = [...new Set((apps || []).map((a) => a.events?.id).filter(Boolean))];
  const { data: news } = eventIds.length
    ? await supabase
        .from('announcements')
        .select('id, title, body, created_at, events(name)')
        .in('event_id', eventIds)
        .order('created_at', { ascending: false })
        .limit(10)
    : { data: [] };

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Hello{profile?.full_name ? `, ${profile.full_name}` : ''}</h1>
        <p className="muted">Signed in as {user.email}</p>
      </div>

      {submitted && (
        <div className="notice notice-ok" role="status">
          <b>Thank you — your application has been received.</b> The organisers will review it and update the status
          below.
        </div>
      )}

      {news?.length > 0 && (
        <section style={{ marginBottom: 32 }}>
          <h2>Messages from the organisers</h2>
          <div className="grid">
            {news.map((n) => (
              <article key={n.id} className="card">
                <span className="tag">{n.events?.name}</span>
                <h3 style={{ marginTop: 10 }}>{n.title}</h3>
                <p className="small" style={{ whiteSpace: 'pre-line' }}>
                  {n.body}
                </p>
                <span className="small muted">{new Date(n.created_at).toLocaleDateString('en-GB')}</span>
              </article>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="btn-row" style={{ justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h2 style={{ margin: 0 }}>My applications</h2>
          <Link href="/events" className="btn btn-primary btn-sm">
            New application
          </Link>
        </div>

        {apps?.length ? (
          <div className="grid">
            {apps.map((a) => {
              const type = lookup(a.events?.stall_types, a.stall_type);
              const dates = a.sessions.map((s) => lookup(a.events?.sessions, s)?.label || s);
              // Fee stored by the database when the application was submitted.
              const fee = a.fee_amount != null ? Number(a.fee_amount) : type ? type.fee * Math.max(1, a.sessions.length) : null;
              const pitch = Array.isArray(a.stalls) ? a.stalls[0]?.pitch_code : a.stalls?.pitch_code;
              return (
                <article key={a.id} className="card stall">
                  <div className="btn-row">
                    <span className={`badge badge-${a.status}`}>{statusLabel[a.status]}</span>
                    {a.status === 'approved' && (
                      <span className={`badge ${a.payment_status === 'unpaid' ? 'badge-pending' : 'badge-approved'}`}>
                        {paymentLabel[a.payment_status]}
                      </span>
                    )}
                  </div>
                  <h3>{a.business_name}</h3>
                  <dl className="kv small">
                    <dt>Event</dt>
                    <dd>
                      <Link href={`/events/${a.events?.slug}`}>{a.events?.name}</Link>
                    </dd>
                    <dt>Category</dt>
                    <dd>{a.categories?.name}</dd>
                    <dt>Stall</dt>
                    <dd>{type?.label || a.stall_type}</dd>
                    <dt>Dates</dt>
                    <dd>{dates.join(', ')}</dd>
                    {pitch && (
                      <>
                        <dt>Pitch</dt>
                        <dd>
                          <Link href={`/events/${a.events?.slug}/stalls`}>{pitch}</Link>
                        </dd>
                      </>
                    )}
                    {fee != null && (
                      <>
                        <dt>Fee</dt>
                        <dd>£{fee}</dd>
                      </>
                    )}
                  </dl>
                  {a.admin_note && (
                    <p className="small">
                      <b>Note from the organisers:</b> {a.admin_note}
                    </p>
                  )}
                  {a.status === 'approved' && a.payment_status === 'unpaid' && a.events?.payment_link && (
                    <a
                      className="btn btn-primary btn-sm"
                      href={`${a.events.payment_link}${a.events.payment_link.includes('?') ? '&' : '?'}client_reference_id=${a.id}`}
                      target="_blank"
                      rel="noreferrer"
                      data-umami-event="Pay stall fee"
                    >
                      Pay £{fee} securely with Stripe
                    </a>
                  )}
                  {a.status === 'pending' && (
                    <form action={withdrawApplication}>
                      <input type="hidden" name="id" value={a.id} />
                      <button className="btn btn-ghost btn-sm">Withdraw</button>
                    </form>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="card empty">
            <p>You have not applied yet.</p>
            <Link href="/events" className="btn btn-primary">
              Choose an event
            </Link>
          </div>
        )}
      </section>

      <section className="section" style={{ paddingTop: 40 }}>
        <h2>My data</h2>
        <div className="grid-2">
          <div className="card">
            <h3>Download my data</h3>
            <p className="muted small">
              Get a copy of everything we hold about you (your profile and applications) as a JSON file.
            </p>
            <a className="btn btn-ghost btn-sm" href="/api/my-data">
              Download
            </a>
          </div>
          <div className="card">
            <h3>Delete my account</h3>
            <p className="muted small">This permanently removes your account, applications and any approved stall.</p>
            <DeleteAccount />
          </div>
        </div>
      </section>
    </div>
  );
}
