import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

// Handles the link in Supabase's confirmation email.
export async function GET(request) {
  const { searchParams, origin } = new URL(request.url);
  const tokenHash = searchParams.get('token_hash');
  const type = searchParams.get('type');
  const code = searchParams.get('code');
  const next = searchParams.get('next')?.startsWith('/') ? searchParams.get('next') : '/dashboard';

  const supabase = await createClient();
  let error = null;
  if (code) {
    ({ error } = await supabase.auth.exchangeCodeForSession(code));
  } else if (tokenHash && type) {
    ({ error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash }));
  }

  return NextResponse.redirect(`${origin}${error ? '/login' : next}`);
}
