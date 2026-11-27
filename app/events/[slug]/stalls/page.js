import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getEvent } from '@/lib/events';
import EventNav from '@/components/EventNav';
import FloorPlan from '@/components/FloorPlan';

export const metadata = { title: 'Stalls & map' };

export default async function StallsPage({ params, searchParams }) {
  const { slug } = await params;
  const { category } = await searchParams;
  const supabase = await createClient();
  const event = await getEvent(supabase, slug);
  if (!event) notFound();

  const [{ data: categories }, { data: allStalls }] = await Promise.all([
    supabase.from('categories').select('id, name').order('id'),
    supabase
      .from('stalls')
      .select('id, name, description, pitch_code, category_id, categories(name)')
      .eq('event_id', event.id)
      .eq('is_published', true)
      .order('name'),
  ]);

  const stalls = category ? allStalls?.filter((s) => String(s.category_id) === category) : allStalls;

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>{event.name}</h1>
      </div>
      <EventNav event={event} active="stalls" />

      <h2>Site plan</h2>
      <p className="muted">Hover over a pitch to see who is trading there.</p>
      <FloorPlan layout={event.layout} stalls={allStalls} categories={categories} />

      <h2 style={{ marginTop: 40 }}>Stall directory</h2>
      <nav className="chips" aria-label="Filter by category">
        <Link href={`/events/${slug}/stalls`} className={`chip ${!category ? 'active' : ''}`}>
          All
        </Link>
        {categories?.map((c) => (
          <Link
            key={c.id}
            href={`/events/${slug}/stalls?category=${c.id}`}
            className={`chip ${String(c.id) === category ? 'active' : ''}`}
          >
            {c.name}
          </Link>
        ))}
      </nav>

      {stalls?.length ? (
        <div className="grid">
          {stalls.map((s) => (
            <article key={s.id} className="card stall">
              <span className="tag">{s.categories?.name}</span>
              <h3>{s.name}</h3>
              <p className="muted">{s.description}</p>
              {s.pitch_code && <span className="pitch">Pitch {s.pitch_code}</span>}
            </article>
          ))}
        </div>
      ) : (
        <div className="card empty">
          <p>No stalls in this category yet.</p>
          <Link href={`/events/${slug}/apply`} className="btn btn-primary">
            Apply for a stall
          </Link>
        </div>
      )}
    </div>
  );
}
