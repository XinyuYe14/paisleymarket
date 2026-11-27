import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getEvent } from '@/lib/events';
import EventNav from '@/components/EventNav';

export const metadata = { title: "What's on" };

const dayKey = (d) => new Date(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Europe/London' });
const timeOf = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });

export default async function WhatsOnPage({ params }) {
  const { slug } = await params;
  const supabase = await createClient();
  const event = await getEvent(supabase, slug);
  if (!event) notFound();

  const { data: items } = await supabase
    .from('schedule_items')
    .select('id, starts_at, title, description, place')
    .eq('event_id', event.id)
    .order('starts_at');

  const days = [];
  for (const i of items || []) {
    const k = dayKey(i.starts_at);
    if (!days.length || days[days.length - 1].day !== k) days.push({ day: k, items: [] });
    days[days.length - 1].items.push(i);
  }

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>{event.name}</h1>
      </div>
      <EventNav event={event} active="whats-on" />
      <h2>Programme</h2>
      {days.length ? (
        days.map((d) => (
          <section key={d.day} style={{ marginBottom: 28 }}>
            <h3>{d.day}</h3>
            <div className="timeline">
              {d.items.map((i) => (
                <div key={i.id} className="card timeline-item">
                  <span className="time">{timeOf(i.starts_at)}</span>
                  <div>
                    <b>{i.title}</b>
                    {i.place && <div className="small muted">{i.place}</div>}
                    {i.description && <p className="small" style={{ margin: '6px 0 0' }}>{i.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))
      ) : (
        <div className="card empty">The programme will be announced soon.</div>
      )}
    </div>
  );
}
