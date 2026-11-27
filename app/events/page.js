import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { formatDateRange, applicationsOpen } from '@/lib/events';

export const metadata = { title: 'All events' };

export default async function EventsPage() {
  const supabase = await createClient();
  const { data: events } = await supabase
    .from('events')
    .select('id, slug, name, tagline, location, starts_on, ends_on, application_deadline')
    .eq('is_published', true)
    .order('starts_on');

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>Markets & events</h1>
        <p className="muted">Every event uses the same booking system for traders.</p>
      </div>
      <div className="grid">
        {events?.map((e) => (
          <Link key={e.id} href={`/events/${e.slug}`} className="card stall event-card">
            <span className="tag">{formatDateRange(e.starts_on, e.ends_on)}</span>
            <h3>{e.name}</h3>
            {e.tagline && <p className="muted">{e.tagline}</p>}
            <span className="small">{e.location}</span>
            <span className={`badge ${applicationsOpen(e) ? 'badge-approved' : 'badge-pending'}`}>
              {applicationsOpen(e) ? 'Applications open' : 'Applications closed'}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
