import Link from 'next/link';
import { getSession } from '@/lib/supabase/server';
import { getFeaturedEvent } from '@/lib/events';

export default async function Header() {
  const { supabase, user, profile } = await getSession();
  const featured = await getFeaturedEvent(supabase);
  const isAdmin = profile?.role === 'admin';
  const base = featured ? `/events/${featured.slug}` : '/events';

  return (
    <header className="site-header">
      <div className="wrap">
        <Link href="/" className="brand">
          <span className="star" aria-hidden="true">✦</span> Paisley Markets
        </Link>
        <input type="checkbox" id="nav-toggle" className="nav-toggle" aria-label="Show menu" />
        <label htmlFor="nav-toggle" className="nav-btn" aria-hidden="true">
          <span className="bars" /> Menu
        </label>
        <nav className="nav" aria-label="Main">
          <Link href="/events">Events</Link>
          {featured && <Link href={`${base}/stalls`}>Stalls</Link>}
          {featured && <Link href={`${base}/whats-on`}>What&apos;s on</Link>}
          {user ? (
            <>
              <Link href="/dashboard">My applications</Link>
              {isAdmin && <Link href="/admin">Admin</Link>}
              <form action="/auth/signout" method="post">
                <button type="submit">Sign out</button>
              </form>
            </>
          ) : (
            <Link href="/login">Sign in</Link>
          )}
          {featured && (
            <Link href={`${base}/apply`} className="cta" data-umami-event="Apply CTA (header)">
              Apply for a stall
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
