import { notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { getEvent } from '@/lib/events';
import EventHome from '@/components/EventHome';

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const supabase = await createClient();
  const event = await getEvent(supabase, slug);
  return { title: event?.name || 'Event' };
}

export default async function EventPage({ params }) {
  const { slug } = await params;
  const supabase = await createClient();
  const event = await getEvent(supabase, slug);
  if (!event) notFound();
  return <EventHome supabase={supabase} event={event} />;
}
