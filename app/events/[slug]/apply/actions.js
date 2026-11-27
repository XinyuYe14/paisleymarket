'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/supabase/server';
import { getEvent, applicationsOpen } from '@/lib/events';

// Validates the application on the server (never trust the browser) and saves it.
export async function submitApplication(prevState, formData) {
  const slug = String(formData.get('slug') || '');
  const { supabase, user } = await getSession();
  if (!user) redirect(`/login?next=/events/${slug}/apply`);

  const event = await getEvent(supabase, slug);
  if (!event) return { errors: { form: 'This event no longer exists.' } };
  if (!applicationsOpen(event)) return { errors: { form: 'Applications for this event are closed.' } };

  const values = {
    business_name: String(formData.get('business_name') || '').trim(),
    category_id: Number(formData.get('category_id')),
    description: String(formData.get('description') || '').trim(),
    contact_email: String(formData.get('contact_email') || '').trim(),
    phone: String(formData.get('phone') || '').trim(),
    website: String(formData.get('website') || '').trim(),
    stall_type: String(formData.get('stall_type') || ''),
    needs_power: formData.get('needs_power') === 'on',
    sessions: formData.getAll('sessions').map(String),
  };
  const consent = formData.get('consent') === 'on';

  const errors = {};
  if (values.business_name.length < 2 || values.business_name.length > 80)
    errors.business_name = 'Business name must be 2–80 characters.';
  if (!values.category_id) errors.category_id = 'Choose a category.';
  if (values.description.length < 20 || values.description.length > 600)
    errors.description = 'Describe your stall in 20–600 characters.';
  if (!/^\S+@\S+\.\S+$/.test(values.contact_email)) errors.contact_email = 'Enter a valid email address.';
  if (values.phone && !/^[+\d][\d\s()-]{6,19}$/.test(values.phone)) errors.phone = 'Enter a valid phone number.';
  if (values.website && !/^https?:\/\/\S+\.\S+/.test(values.website))
    errors.website = 'Website must start with http:// or https://';
  if (!(event.stall_types || []).some((t) => t.id === values.stall_type)) errors.stall_type = 'Choose a stall type.';
  const validSessions = (event.sessions || []).map((s) => s.id);
  if (!values.sessions.length || values.sessions.some((s) => !validSessions.includes(s)))
    errors.sessions = 'Choose at least one date.';
  if (!consent) errors.consent = 'We need your consent to process this application.';

  if (Object.keys(errors).length) return { errors, values };

  const { error } = await supabase.from('applications').insert({
    ...values,
    phone: values.phone || null,
    website: values.website || null,
    event_id: event.id,
    user_id: user.id,
    consent_at: new Date().toISOString(),
  });
  if (error) return { errors: { form: `Could not save your application: ${error.message}` }, values };

  revalidatePath('/dashboard');
  revalidatePath('/admin');
  redirect('/dashboard?submitted=1');
}
