'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/supabase/server';

async function requireAdmin() {
  const session = await getSession();
  if (!session.user) redirect('/login?next=/admin');
  if (session.profile?.role !== 'admin') redirect('/dashboard');
  return session;
}

function refresh() {
  revalidatePath('/', 'layout');
}

function back(formData, extra = {}) {
  const params = new URLSearchParams({
    event: String(formData.get('event_slug') || ''),
    tab: String(formData.get('tab') || 'applications'),
    ...extra,
  });
  redirect(`/admin?${params}`);
}

const str = (formData, key) => String(formData.get(key) || '').trim();

// ---------- Applications ----------

// Approve: mark approved and publish a stall on the site plan.
export async function approveApplication(formData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, 'id');
  const note = str(formData, 'note') || null;
  const pitch = str(formData, 'pitch') || null;

  const { data: app, error } = await supabase
    .from('applications')
    .update({ status: 'approved', admin_note: note, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('id, event_id, business_name, category_id, description')
    .single();
  if (error || !app) back(formData, { error: error?.message || 'Application not found' });

  const { error: stallError } = await supabase.from('stalls').upsert(
    {
      event_id: app.event_id,
      application_id: app.id,
      name: app.business_name,
      category_id: app.category_id,
      description: app.description,
      pitch_code: pitch,
      is_published: true,
    },
    { onConflict: 'application_id' }
  );
  refresh();
  if (stallError) back(formData, { error: `Approved, but pitch ${pitch} is already taken. Choose another pitch on the Stalls tab.` });
  back(formData);
}

// Reject: mark rejected and remove any stall that was published from it.
export async function rejectApplication(formData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, 'id');
  await supabase
    .from('applications')
    .update({ status: 'rejected', admin_note: str(formData, 'note') || null, updated_at: new Date().toISOString() })
    .eq('id', id);
  await supabase.from('stalls').delete().eq('application_id', id);
  refresh();
  back(formData);
}

export async function setPayment(formData) {
  const { supabase } = await requireAdmin();
  await supabase
    .from('applications')
    .update({ payment_status: str(formData, 'payment_status'), updated_at: new Date().toISOString() })
    .eq('id', str(formData, 'id'));
  refresh();
  back(formData);
}

// ---------- Stalls ----------

export async function updateStall(formData) {
  const { supabase } = await requireAdmin();
  const { error } = await supabase
    .from('stalls')
    .update({ pitch_code: str(formData, 'pitch') || null, is_published: formData.get('is_published') === 'on' })
    .eq('id', str(formData, 'id'));
  refresh();
  back(formData, error ? { error: 'That pitch is already taken.' } : {});
}

// ---------- Programme ----------

export async function addScheduleItem(formData) {
  const { supabase } = await requireAdmin();
  const date = str(formData, 'date');
  const time = str(formData, 'time');
  const title = str(formData, 'title');
  if (!date || !time || !title) back(formData, { error: 'Date, time and title are required.' });

  const { error } = await supabase.from('schedule_items').insert({
    event_id: str(formData, 'event_id'),
    starts_at: new Date(`${date}T${time}:00`).toISOString(),
    title,
    place: str(formData, 'place') || null,
    description: str(formData, 'description') || null,
  });
  refresh();
  back(formData, error ? { error: error.message } : {});
}

export async function deleteScheduleItem(formData) {
  const { supabase } = await requireAdmin();
  await supabase.from('schedule_items').delete().eq('id', str(formData, 'id'));
  refresh();
  back(formData);
}

// ---------- Messages to traders ----------

export async function addAnnouncement(formData) {
  const { supabase } = await requireAdmin();
  const title = str(formData, 'title');
  const body = str(formData, 'body');
  if (!title || !body) back(formData, { error: 'Title and message are required.' });
  const { error } = await supabase.from('announcements').insert({ event_id: str(formData, 'event_id'), title, body });
  refresh();
  back(formData, error ? { error: error.message } : {});
}

export async function deleteAnnouncement(formData) {
  const { supabase } = await requireAdmin();
  await supabase.from('announcements').delete().eq('id', str(formData, 'id'));
  refresh();
  back(formData);
}

// ---------- Event settings (create a new event or edit one) ----------

// "Fri 4 – Sun 6 December" per line → [{ id: "s1", label: "..." }]
function parseSessions(text) {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((label, i) => ({ id: `s${i + 1}`, label }));
}

// "Standard chalet (3 m) | 120" per line → [{ id: "t1", label: "...", fee: 120 }]
function parseStallTypes(text) {
  return text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line, i) => {
      const [label, fee] = line.split('|').map((x) => x.trim());
      return { id: `t${i + 1}`, label, fee: Number(fee) || 0 };
    });
}

export async function saveEvent(formData) {
  const { supabase } = await requireAdmin();
  const id = str(formData, 'id');

  const row = {
    name: str(formData, 'name'),
    slug: str(formData, 'slug').toLowerCase(),
    tagline: str(formData, 'tagline') || null,
    description: str(formData, 'description') || null,
    location: str(formData, 'location'),
    lat: formData.get('lat') ? Number(formData.get('lat')) : null,
    lon: formData.get('lon') ? Number(formData.get('lon')) : null,
    starts_on: str(formData, 'starts_on'),
    ends_on: str(formData, 'ends_on'),
    opening_hours: str(formData, 'opening_hours') || null,
    application_deadline: str(formData, 'application_deadline') || null,
    payment_link: str(formData, 'payment_link') || null,
    is_published: formData.get('is_published') === 'on',
    layout: {
      rows: str(formData, 'rows')
        .split(',')
        .map((r) => r.trim().toUpperCase())
        .filter(Boolean),
      cols: Math.min(20, Math.max(1, Number(formData.get('cols')) || 8)),
    },
  };

  const errors = [];
  if (!row.name) errors.push('name');
  if (!/^[a-z0-9-]{3,40}$/.test(row.slug)) errors.push('web address (3–40 lowercase letters, numbers or hyphens)');
  if (!row.location) errors.push('location');
  if (!row.starts_on || !row.ends_on) errors.push('dates');
  if (!row.layout.rows.length) errors.push('site plan rows');

  // Sessions and stall types: keep existing ids when editing so old applications still match.
  const sessionsText = str(formData, 'sessions');
  const typesText = str(formData, 'stall_types');
  const keepSessions = formData.get('sessions_unchanged') === sessionsText;
  const keepTypes = formData.get('types_unchanged') === typesText;
  if (!keepSessions) row.sessions = parseSessions(sessionsText);
  if (!keepTypes) row.stall_types = parseStallTypes(typesText);
  if (!keepSessions && !row.sessions.length) errors.push('at least one date');
  if (!keepTypes && !row.stall_types.length) errors.push('at least one stall type');

  if (errors.length) {
    back(formData, { tab: id ? 'settings' : 'new', error: `Please check: ${errors.join(', ')}.` });
  }

  const { error } = id
    ? await supabase.from('events').update(row).eq('id', id)
    : await supabase.from('events').insert(row);

  refresh();
  if (error) back(formData, { tab: id ? 'settings' : 'new', error: error.message });
  redirect(`/admin?${new URLSearchParams({ event: row.slug, tab: 'settings', saved: '1' })}`);
}
