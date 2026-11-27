'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getSession } from '@/lib/supabase/server';

// A trader withdraws (deletes) one of their own applications.
export async function withdrawApplication(formData) {
  const { supabase, user } = await getSession();
  if (!user) redirect('/login');
  await supabase.from('applications').delete().eq('id', String(formData.get('id'))).eq('user_id', user.id);
  revalidatePath('/dashboard');
}

// GDPR right to erasure: deletes the account; profile, applications and stalls cascade.
export async function deleteAccount(prevState, formData) {
  if (formData.get('confirm') !== 'DELETE') {
    return { error: 'Type DELETE to confirm.' };
  }
  const { supabase, user } = await getSession();
  if (!user) redirect('/login');

  const { error } = await supabase.rpc('delete_my_account');
  if (error) return { error: error.message };

  await supabase.auth.signOut();
  redirect('/?deleted=1');
}
