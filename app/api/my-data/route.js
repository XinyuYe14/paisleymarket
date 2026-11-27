import { NextResponse } from 'next/server';
import { getSession } from '@/lib/supabase/server';

// GDPR right of access: returns everything stored about the signed-in user.
export async function GET() {
  const { supabase, user, profile } = await getSession();
  if (!user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const { data: applications } = await supabase.from('applications').select('*').eq('user_id', user.id);

  const body = {
    exported_at: new Date().toISOString(),
    account: { id: user.id, email: user.email, created_at: user.created_at },
    profile,
    applications,
  };

  return new NextResponse(JSON.stringify(body, null, 2), {
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="my-market-data.json"',
    },
  });
}
