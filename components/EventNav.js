import Link from 'next/link';

// Sub-navigation shown on every page of one event.
export default function EventNav({ event, active }) {
  const base = `/events/${event.slug}`;
  const items = [
    ['overview', base, 'Overview'],
    ['stalls', `${base}/stalls`, 'Stalls & map'],
    ['whats-on', `${base}/whats-on`, "What's on"],
    ['apply', `${base}/apply`, 'Apply for a stall'],
  ];
  return (
    <nav className="tabs event-tabs" aria-label={`${event.name} pages`}>
      {items.map(([key, href, label]) => (
        <Link key={key} href={href} className={active === key ? 'active' : ''}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
