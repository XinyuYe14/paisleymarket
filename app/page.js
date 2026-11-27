import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';
import { getFeaturedEvent } from '@/lib/events';
import EventHome from '@/components/EventHome';

export default async function HomePage({ searchParams }) {
  const { deleted } = await searchParams;
  const supabase = await createClient();
  const event = await getFeaturedEvent(supabase);

  return (
    <>
      {deleted && (
        <div className="wrap" style={{ paddingTop: 16 }}>
          <div className="notice notice-ok" role="status">
            Your account and all of your data have been deleted.
          </div>
        </div>
      )}
      {event ? (
        <EventHome supabase={supabase} event={event} />
      ) : (
        <div className="wrap section empty">
          <h1>No events yet</h1>
          <p>Check back soon.</p>
        </div>
      )}
      <div className="wrap" style={{ paddingBottom: 24 }}>
        <p className="muted">
          Looking for another market? <Link href="/events">See all events →</Link>
        </p>
      </div>
    </>
  );
}
