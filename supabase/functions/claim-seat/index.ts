// Claims a paid seat in a live class (cohort) for the signed-in person. The seat was bought through the
// cohort's Stripe payment link; the payment is checked with Stripe, never taken from the request.
// Claiming adds her to the members list and chat, opens her 1:1 reading for booking, and turns on
// Within membership until the cohort's date. Safe to call again: it changes nothing the second time.
import type Stripe from 'npm:stripe@17';
import { admin, callingUser, cors, json } from '../_shared/clients.ts';
import { stripe, stripeConfigured } from '../_shared/stripe.ts';
import { COHORT_READING_PACKAGE, COHORTS, cohortByPaymentLink, type Cohort } from '../_shared/cohorts.ts';

const linkId = (s: Stripe.Checkout.Session) => (typeof s.payment_link === 'string' ? s.payment_link : s.payment_link?.id);
const paid = (s: Stripe.Checkout.Session) => s.status === 'complete' && (s.payment_status === 'paid' || s.payment_status === 'no_payment_required');
const field = (s: Stripe.Checkout.Session, key: string) => s.custom_fields?.find((f) => f.key === key)?.text?.value?.trim() ?? '';

/** Her paid checkout for an open cohort: the session she came back from, or one paid with her email. */
async function findSession(sessionId: unknown, email: string): Promise<Stripe.Checkout.Session | null> {
  if (typeof sessionId === 'string' && /^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) {
    const s = await stripe.checkout.sessions.retrieve(sessionId).catch(() => null);
    if (s && paid(s) && cohortByPaymentLink(linkId(s))) return s;
  }
  for (const c of COHORTS) {
    const list = await stripe.checkout.sessions.list({ payment_link: c.paymentLinkId, limit: 100 });
    const mine = list.data.find((s) => paid(s) && (s.customer_details?.email ?? '').toLowerCase() === email);
    if (mine) return mine;
  }
  return null;
}

async function grantMembership(userId: string, cohort: Cohort) {
  const { data: e } = await admin.from('entitlements').select('status, source, current_period_end').eq('user_id', userId).maybeSingle();
  // A paying subscriber keeps her subscription as it is.
  if (e && ['active', 'trialing'].includes(e.status) && e.source && e.source !== 'comp') return;
  const until = e?.source === 'comp' && e.current_period_end && e.current_period_end > cohort.membershipUntil ? e.current_period_end : cohort.membershipUntil;
  const { error } = await admin.from('entitlements').upsert({ user_id: userId, status: 'active', plan: null, source: 'comp', current_period_end: until, cancel_at_period_end: true, updated_at: new Date().toISOString() });
  if (error) throw error;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const user = await callingUser(req);
  if (!user) return json({ error: 'Sign in first.' }, 401);
  if (!stripeConfigured) return json({ error: 'Payments aren’t set up yet.' }, 503);
  const body = await req.json().catch(() => ({}));
  const email = (user.email ?? '').toLowerCase();

  // Already in a class: nothing to do.
  const { data: existing } = await admin.from('cohort_members').select('cohort_id').eq('user_id', user.id);
  if (existing?.length) return json({ ok: true, cohorts: existing.map((r) => r.cohort_id) });

  try {
    const s = await findSession(body.sessionId, email);
    const cohort = s ? cohortByPaymentLink(linkId(s)) : null;
    if (!s || !cohort) return json({ error: `We couldn’t find a class seat paid with ${user.email}. If you paid with another email, sign in with that one, or write to privacy@praxisglobal.ai.` }, 404);

    const { data: taken } = await admin.from('cohort_members').select('user_id').eq('stripe_session_id', s.id).maybeSingle();
    if (taken && taken.user_id !== user.id) return json({ error: 'This seat is already linked to another Within account. Write to privacy@praxisglobal.ai and we’ll sort it out.' }, 409);

    const collected = (s as unknown as { collected_information?: { individual_name?: string | null } }).collected_information;
    const fullName = collected?.individual_name ?? s.customer_details?.name ?? '';
    const first = fullName.trim().split(/\s+/)[0] || (user.email ?? 'Member').split('@')[0];
    const birth = [field(s, 'birthdate'), field(s, 'birthtime'), field(s, 'birthplace')].filter(Boolean).join(' · ');

    const { error: memberError } = await admin.from('cohort_members').upsert(
      { cohort_id: cohort.id, user_id: user.id, display_name: first, email: s.customer_details?.email ?? user.email, stripe_session_id: s.id, birth_details: birth || null },
      { onConflict: 'cohort_id,user_id', ignoreDuplicates: true },
    );
    if (memberError) throw memberError;

    await grantMembership(user.id, cohort);

    // Her 1:1 reading, booked like a live reading (she picks the time in her class room).
    const { error: bookingError } = await admin.from('astrologer_bookings').upsert(
      { user_id: user.id, email: s.customer_details?.email ?? user.email, package_id: COHORT_READING_PACKAGE, amount: 0, status: 'paid', paid_at: new Date().toISOString(), birth_details: birth || null, questions: `Included with ${cohort.name}`, stripe_session_id: `${s.id}:reading` },
      { onConflict: 'stripe_session_id', ignoreDuplicates: true },
    );
    if (bookingError) console.error('cohort reading booking failed', bookingError.message);

    console.log('cohort seat claimed', JSON.stringify({ cohort: cohort.id, session: s.id }));
    return json({ ok: true, cohorts: [cohort.id] });
  } catch (e) {
    console.error('claim-seat failed', e instanceof Error ? e.message : e);
    return json({ error: 'Your seat couldn’t be checked right now. Try again in a minute.' }, 502);
  }
});
