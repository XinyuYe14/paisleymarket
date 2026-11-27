import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap section empty">
      <h1>Page not found</h1>
      <p>This page does not exist.</p>
      <Link href="/" className="btn btn-primary">
        Back to the market
      </Link>
    </div>
  );
}
