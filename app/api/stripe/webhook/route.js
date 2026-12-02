import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// Stripe calls this endpoint after a checkout is completed.
// It confirms the payment automatically instead of the organiser updating the fee by hand.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const TOLERANCE_SECONDS = 300;

// Check the Stripe-Signature header (HMAC-SHA256 of "timestamp.body" with the endpoint secret).
function verifyStripeSignature(rawBody, header, secret, now = Math.floor(Date.now() / 1000)) {
  if (!header || !secret) return false;
  const parts = Object.fromEntries(
    header.split(',').map((p) => {
      const i = p.indexOf('=');
      return [p.slice(0, i), p.slice(i + 1)];
    })
  );
  const signatures = header
    .split(',')
    .filter((p) => p.startsWith('v1='))
    .map((p) => p.slice(3));
  const timestamp = Number(parts.t);
  if (!timestamp || signatures.length === 0) return false;
  if (Math.abs(now - timestamp) > TOLERANCE_SECONDS) return false;
  const expected = crypto.createHmac('sha256', secret).update(`${timestamp}.${rawBody}`).digest('hex');
  return signatures.some((sig) => {
    const a = Buffer.from(sig, 'hex');
    const b = Buffer.from(expected, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}

export async function POST(request) {
  const rawBody = await request.text();
  const ok = verifyStripeSignature(rawBody, request.headers.get('stripe-signature'), process.env.STRIPE_WEBHOOK_SECRET);
  if (!ok) return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });

  const event = JSON.parse(rawBody);
  if (event.type !== 'checkout.session.completed') return NextResponse.json({ received: true });

  const session = event.data?.object || {};
  const applicationId = session.client_reference_id;
  if (!applicationId || session.payment_status !== 'paid') return NextResponse.json({ received: true });

  // Server-only key: used here because Stripe's request has no signed-in user.
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: app, error: readError } = await admin
    .from('applications')
    .select('id, status, payment_status, fee_amount')
    .eq('id', applicationId)
    .maybeSingle();
  // A server error makes Stripe retry the event later, so a temporary problem is not lost.
  if (readError) return NextResponse.json({ error: readError.message }, { status: 500 });

  // Only an approved, unpaid application whose stored fee matches the amount paid in pounds is marked as paid.
  const paid = (session.amount_total ?? -1) / 100;
  const matches =
    app && app.status === 'approved' && app.payment_status === 'unpaid' &&
    (session.currency || '').toLowerCase() === 'gbp' && Number(app.fee_amount) === paid;

  if (matches) {
    const { error: updateError } = await admin
      .from('applications')
      .update({ payment_status: 'paid' })
      .eq('id', applicationId)
      .eq('payment_status', 'unpaid');
    if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });
  }
  // Anything that does not match stays unpaid for the organiser to check in the Stripe dashboard.
  return NextResponse.json({ received: true, updated: Boolean(matches), found: Boolean(app) });
}
