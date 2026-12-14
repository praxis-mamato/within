/**
 * The class room for a live group class (cohort): the class times and call link, her 1:1 reading,
 * the library and the members' chat. Reached from the Stripe payment link after paying (it carries the
 * checkout session id), or any time at #/class. Open to members only; the database checks that too.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { LogoMark } from '../components/Illustrations';
import { SignInButtons } from '../components/Paywall';
import { useAccount } from '../services/AccountContext';
import { myBookings, type Booking } from '../services/astrologer';
import { COHORT_READING_PACKAGE, cohortById, members, messages, myCohorts, post, remove, type ChatMessage, type Cohort, type Member } from '../services/cohort';
import { SlotPicker } from './Astrologer';

const dayFmt: Intl.DateTimeFormatOptions = { weekday: 'long', month: 'long', day: 'numeric' };
const timeFmt: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' };

function Schedule({ cohort }: { cohort: Cohort }) {
  const now = Date.now();
  const next = cohort.sessions.findIndex((s) => new Date(s).getTime() + cohort.minutes * 60000 > now);
  return (
    <section className="card" aria-labelledby="sch-h">
      <h2 id="sch-h" style={{ marginTop: 0 }}>Your six classes</h2>
      <p className="small muted">Live on video, {cohort.minutes} minutes each, shown in your time zone. The same link works every week.</p>
      <ol className="class-weeks">
        {cohort.sessions.map((s, i) => {
          const d = new Date(s);
          return (
            <li key={s} className={i === next ? 'next' : i < next || next === -1 ? 'past' : ''}>
              <strong>Week {i + 1}: {cohort.weeks[i]}</strong>
              <span className="small muted" style={{ display: 'block' }}>
                {d.toLocaleDateString('en-US', dayFmt)} · {d.toLocaleTimeString('en-US', timeFmt)}
              </span>
            </li>
          );
        })}
      </ol>
      <a className="btn" href={cohort.callUrl} target="_blank" rel="noopener">
        Join the class call
      </a>
    </section>
  );
}

function Reading() {
  const [booking, setBooking] = useState<Booking | null | undefined>(undefined);
  const load = () => void myBookings().then((b) => setBooking(b.find((x) => x.package_id === COHORT_READING_PACKAGE) ?? null));
  useEffect(load, []);
  if (booking === undefined) return null;
  return (
    <section className="card" aria-labelledby="rd-h">
      <h2 id="rd-h" style={{ marginTop: 0 }}>Your 1:1 reading</h2>
      <p className="small">A private 45-minute reading of your chart with Maggie or Shannon, included with your seat. It means most after week 3, once you have the words for your Sun, Moon and Rising.</p>
      {!booking ? (
        <p className="small muted">Your reading is being set up. Check back in a minute.</p>
      ) : booking.first_slot ? (
        <p className="small">
          Booked for <strong>{new Date(booking.first_slot).toLocaleString('en-US', { ...dayFmt, ...timeFmt })}</strong>. {booking.status === 'scheduled' ? 'Your calendar invite has the call link.' : 'Your calendar invite with the call link follows within a day.'} To change it, write to privacy@praxisglobal.ai.
        </p>
      ) : (
        <SlotPicker booking={booking} onPicked={load} />
      )}
    </section>
  );
}

function Library({ cohort }: { cohort: Cohort }) {
  return (
    <section className="card" aria-labelledby="lib-h">
      <h2 id="lib-h" style={{ marginTop: 0 }}>The library</h2>
      <p className="small muted">Yours to keep looking at, during the class and after.</p>
      <ul className="class-library">
        {cohort.library.map((l) => (
          <li key={l.url}>
            <a href={l.url} target="_blank" rel="noopener">
              {l.title}
            </a>
            <span className="small muted" style={{ display: 'block' }}>{l.about}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Chat({ cohort, me }: { cohort: Cohort; me: string }) {
  const [people, setPeople] = useState<Member[]>([]);
  const [list, setList] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const load = () => void messages(cohort.id).then(setList);
  useEffect(() => {
    void members(cohort.id).then(setPeople);
    load();
    const t = window.setInterval(load, 15000);
    return () => clearInterval(t);
  }, [cohort.id]);
  useEffect(() => end.current?.scrollIntoView({ block: 'nearest' }), [list.length]);
  const name = (id: string) => {
    const p = people.find((x) => x.user_id === id);
    return p ? `${p.display_name}${p.role === 'host' ? ' (host)' : ''}` : 'A member';
  };
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await post(cohort.id, me, text);
      setText('');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Your message didn’t send.');
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className="card" aria-labelledby="chat-h">
      <h2 id="chat-h" style={{ marginTop: 0 }}>The group</h2>
      <p className="small muted">
        {people.length ? `${people.map((p) => p.display_name).join(', ')}.` : ''} Only the women in this class and your hosts can read this.
      </p>
      <div className="class-chat" role="log" aria-live="polite">
        {list.length === 0 && <p className="small muted">No messages yet. Say hello, and share your Sun, Moon and Rising if you know them.</p>}
        {list.map((m) => (
          <div key={m.id} className={`class-msg${m.user_id === me ? ' mine' : ''}`}>
            <span className="small muted">
              {name(m.user_id)} · {new Date(m.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
              {m.user_id === me && (
                <button type="button" className="link small" onClick={() => void remove(m.id).then(load)}>
                  Delete
                </button>
              )}
            </span>
            <p>{m.body}</p>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form onSubmit={send} className="class-send">
        <label htmlFor="chat-in" className="sr-only">
          Write to the group
        </label>
        <textarea id="chat-in" rows={2} maxLength={2000} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write to the group" />
        <button type="submit" className="btn" disabled={busy || !text.trim()}>
          {busy ? 'Sending…' : 'Send'}
        </button>
      </form>
      {error && (
        <p role="alert" className="small">
          {error}
        </p>
      )}
    </section>
  );
}

export function ClassRoom() {
  const { account, loading } = useAccount();
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');
  const [cohorts, setCohorts] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (!account) return;
    setError('');
    myCohorts(account.id, sessionId).then(setCohorts, (e) => setError(e instanceof Error ? e.message : 'Something went wrong.'));
  }, [account, sessionId, tries]);

  const cohort = cohorts?.length ? cohortById(cohorts[0]) : null;

  return (
    <div className="app class-room">
      <header className="topbar">
        <Link className="wordmark" to="/">
          <LogoMark />
          WITHIN
        </Link>
      </header>
      <main id="main">
        <p className="kicker">Live class</p>
        <h1>{cohort ? cohort.name : 'Your class room'}</h1>
        {cohort && <p className="sub">{cohort.subtitle}, with {cohort.hosts}.</p>}

        {loading ? (
          <p>Opening your class room…</p>
        ) : !account ? (
          <section className="card">
            <p>{sessionId ? 'Thank you, your seat is paid. ' : ''}Sign in with the email you paid with to open your class room. Your seat, your 1:1 reading and the group chat are kept with your Within account.</p>
            <SignInButtons />
          </section>
        ) : error ? (
          <section className="card" role="alert">
            <p>{error}</p>
            <button type="button" className="btn quiet" onClick={() => setTries((t) => t + 1)}>
              Try again
            </button>
          </section>
        ) : cohorts === null ? (
          <p>Finding your seat…</p>
        ) : !cohort ? (
          <section className="card">
            <p>You aren’t in a class yet.</p>
            <a className="btn" href="/classes">
              See the classes
            </a>
          </section>
        ) : (
          <>
            {sessionId && (
              <div className="card soft" role="status">
                <p style={{ margin: 0 }}>Welcome. Your seat is yours, and your Within membership is on. A receipt is on its way from Stripe.</p>
              </div>
            )}
            <Schedule cohort={cohort} />
            <Reading />
            <Chat cohort={cohort} me={account.id} />
            <Library cohort={cohort} />
            <section className="card soft">
              <p style={{ margin: 0 }}>
                Your seat includes Within membership until {new Date(cohort.membershipUntil).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}. <Link to="/">Open your chart in Within</Link> any time between classes.
              </p>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
