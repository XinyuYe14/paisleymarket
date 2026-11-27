import { notFound } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import { getEvent, applicationsOpen } from '@/lib/events';
import EventNav from '@/components/EventNav';
import ApplicationForm from './ApplicationForm';

export const metadata = { title: 'Apply for a stall' };

export default async function ApplyPage({ params }) {
  const { slug } = await params;
  const { supabase, user } = await getSession();
  const event = await getEvent(supabase, slug);
  if (!event) notFound();
  const { data: categories } = await supabase.from('categories').select('id, name').order('id');

  return (
    <div className="wrap">
      <div className="page-head">
        <h1>{event.name}</h1>
      </div>
      <EventNav event={event} active="apply" />
      <h2>Apply for a stall</h2>
      {applicationsOpen(event) ? (
        <>
          <p className="muted">
            The organisers review every application. You can follow its status on your dashboard.
            {event.application_deadline &&
              ` Closing date: ${new Date(event.application_deadline + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}.`}
          </p>
          <ApplicationForm event={event} categories={categories || []} defaultEmail={user?.email || ''} />
        </>
      ) : (
        <div className="card empty">Applications for this event are closed.</div>
      )}
    </div>
  );
}
