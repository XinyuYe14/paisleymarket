import { redirect } from 'next/navigation';
import { getSession } from '@/lib/supabase/server';
import AuthForms from './AuthForms';

export const metadata = { title: 'Sign in' };

export default async function LoginPage({ searchParams }) {
  const { next = '/dashboard' } = await searchParams;
  const { user } = await getSession();
  if (user) redirect(next);

  return (
    <div className="wrap section">
      <div className="auth-box">
        <h1>Trader account</h1>
        <p className="muted">Sign in or create an account to apply for a stall and follow your application.</p>
        <AuthForms next={next} />
      </div>
    </div>
  );
}
