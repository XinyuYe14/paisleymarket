// Helpers for loading events. Every page works for any event, which makes the site reusable.

const EVENT_FIELDS =
  'id, slug, name, tagline, description, location, lat, lon, starts_on, ends_on, opening_hours, application_deadline, sessions, stall_types, layout, payment_link, is_published';

// The event shown on the home page: the next one that has not finished yet.
export async function getFeaturedEvent(supabase) {
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabase
    .from('events')
    .select(EVENT_FIELDS)
    .eq('is_published', true)
    .gte('ends_on', today)
    .order('starts_on')
    .limit(1)
    .maybeSingle();
  if (data) return data;
  const { data: latest } = await supabase
    .from('events')
    .select(EVENT_FIELDS)
    .eq('is_published', true)
    .order('starts_on', { ascending: false })
    .limit(1)
    .maybeSingle();
  return latest;
}

export async function getEvent(supabase, slug) {
  const { data } = await supabase.from('events').select(EVENT_FIELDS).eq('slug', slug).maybeSingle();
  return data;
}

export function formatDateRange(start, end) {
  const s = new Date(start + 'T00:00:00');
  const e = new Date(end + 'T00:00:00');
  const opts = { day: 'numeric', month: 'long' };
  if (start === end) return s.toLocaleDateString('en-GB', { ...opts, year: 'numeric' });
  return `${s.toLocaleDateString('en-GB', opts)} – ${e.toLocaleDateString('en-GB', { ...opts, year: 'numeric' })}`;
}

export function applicationsOpen(event) {
  if (!event.application_deadline) return true;
  return new Date().toISOString().slice(0, 10) <= event.application_deadline;
}

// All pitch codes in the floor plan, e.g. A1 … C8.
export function pitchCodes(layout) {
  const rows = layout?.rows || ['A', 'B', 'C'];
  const cols = layout?.cols || 8;
  return rows.flatMap((r) => Array.from({ length: cols }, (_, i) => `${r}${i + 1}`));
}

export function lookup(list, id) {
  return (list || []).find((x) => x.id === id);
}

export const statusLabel = {
  pending: 'Under review',
  approved: 'Approved',
  rejected: 'Not successful',
};

export const paymentLabel = {
  unpaid: 'Fee unpaid',
  paid: 'Fee paid',
  waived: 'Fee waived',
};
