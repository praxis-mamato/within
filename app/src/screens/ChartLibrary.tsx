/**
 * The chart library: members and class members upload a picture or PDF of any birth chart (their own from another
 * app, a friend's, a client's), the Oracle reads it, and it's saved in their Within account to read again and talk
 * through. The hosts of a class (Maggie, Shannon) also see their students' charts here, to prepare 1:1 readings.
 */
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Back, ConfirmButton } from '../components/ui';
import { OracleChat } from '../components/OracleChat';
import { Paywall } from '../components/Paywall';
import { ACCEPT, chartById, chartFacts, classInfo, deleteChart, libraryCharts, originalUrl, placementLine, prepareChartFile, readChart, updateChart, type ChartRead, type SavedChart } from '../services/chartUpload';
import { loadPlaces, placeLabel, searchPlaces } from '../geo/places';
import { useAccount } from '../services/AccountContext';
import { useStore, type Birth } from '../state';

type ClassInfo = Awaited<ReturnType<typeof classInfo>>;
const NO_CLASS: ClassInfo = { inClass: false, host: false, names: {} };

function useClassInfo(): ClassInfo | null {
  const { account } = useAccount();
  const [info, setInfo] = useState<ClassInfo | null>(null);
  useEffect(() => {
    if (!account) return setInfo(NO_CLASS);
    void classInfo(account.id).then(setInfo, () => setInfo(NO_CLASS));
  }, [account]);
  return info;
}

const newId = () => Math.random().toString(36).slice(2, 10);

/** "☉ Cancer · ☽ Scorpio · ↑ Aries", from whatever the chart showed. */
export function bigThree(r: ChartRead): string {
  const sign = (b: string) => r.placements.find((p) => p.body === b)?.sign;
  return [
    ['☉', sign('Sun')],
    ['☽', sign('Moon')],
    ['↑', sign('Ascendant')],
  ]
    .filter(([, s]) => s)
    .map(([g, s]) => `${g} ${s}`)
    .join(' · ');
}

function Upload({ inClass }: { inClass: boolean }) {
  const nav = useNavigate();
  const fileInput = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const go = async () => {
    if (!file || busy) return;
    setBusy(true);
    setError('');
    try {
      const prepared = await prepareChartFile(file);
      if (typeof prepared === 'string') throw new Error(prepared);
      const chart = await readChart(prepared, { name: name.trim(), note, fileName: file.name });
      nav(`/charts/${chart.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The Oracle couldn’t read that chart right now.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card" aria-labelledby="up-h">
      <h2 id="up-h" style={{ marginTop: 0 }}>
        Upload a chart
      </h2>
      <p className="small">A screenshot or photo of a chart wheel or a table of positions, or a PDF, from any app, website or printout. Yours, a friend’s, or a client’s.</p>
      <input
        ref={fileInput}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        id="chart-file"
        onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          setFile(f);
          setError('');
        }}
      />
      <button type="button" className="btn secondary" onClick={() => fileInput.current?.click()} disabled={busy}>
        {file ? 'Choose a different file' : 'Choose a picture or PDF'}
      </button>
      {file && <p className="small muted">{file.name}</p>}
      <label htmlFor="chart-name">Whose chart is it? (optional)</label>
      <input id="chart-name" type="text" maxLength={80} value={name} placeholder="e.g. Me, Abby, or a client’s first name" onChange={(e) => setName(e.target.value)} />
      <label htmlFor="chart-note">Anything the Oracle should know? (optional)</label>
      <input id="chart-note" type="text" maxLength={300} value={note} placeholder="e.g. My daughter’s chart. She’s 12." onChange={(e) => setNote(e.target.value)} />
      <button type="button" className="btn" disabled={!file || busy} onClick={() => void go()}>
        {busy ? 'The Oracle is reading the chart…' : 'Read this chart'}
      </button>
      {error && (
        <p className="small oracle-note" role="alert">
          {error}
        </p>
      )}
      <p className="small muted">
        The file is sent to Claude, an AI model, to read the placements and write the reading. The file, the placements and the reading are saved privately in your Within account.
        {inClass && ' Your class teachers can see the charts you upload, so they can prepare your 1:1 reading.'}
      </p>
    </section>
  );
}

function Tiles({ charts }: { charts: SavedChart[] }) {
  return (
    <ul className="chart-library">
      {charts.map((c) => (
        <li key={c.id}>
          <Link to={`/charts/${c.id}`} className="chart-tile">
            {c.thumb ? <img src={c.thumb} alt="" /> : <span className="chart-tile-pdf" aria-hidden="true">PDF</span>}
            <span>
              <strong>{c.name}</strong>
              <span className="small muted" style={{ display: 'block' }}>
                {bigThree(c.read) || `${c.read.placements.length} placements`}
              </span>
              <span className="small muted" style={{ display: 'block' }}>
                Added {new Date(c.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** The library: every chart this person uploaded, and for a class host, her students' charts. */
export default function ChartLibrary() {
  const { account, entitlement } = useAccount();
  const info = useClassInfo();
  const [charts, setCharts] = useState<SavedChart[] | null>(null);
  useEffect(() => {
    void libraryCharts().then(setCharts, () => setCharts([]));
  }, [account]);
  const mine = (charts ?? []).filter((c) => !account || c.user_id === account.id || c.user_id === 'demo');
  const students = (charts ?? []).filter((c) => account && c.user_id !== account.id && c.user_id !== 'demo');
  const byStudent = new Map<string, SavedChart[]>();
  for (const c of students) byStudent.set(c.user_id, [...(byStudent.get(c.user_id) ?? []), c]);
  const allowed = entitlement.active || !!info?.inClass;

  return (
    <div>
      <Back to="/oracle" label="The Oracle" />
      <p className="kicker">The Oracle</p>
      <h1>Your chart library</h1>
      <p className="sub">Upload any birth chart and the Oracle reads it for you. Every chart you upload is kept here to read again and talk through.</p>
      {info === null ? null : allowed ? (
        <Upload inClass={info.inClass && !info.host} />
      ) : (
        <Paywall where="reading" what="Uploading charts for the Oracle to read">
          {null}
        </Paywall>
      )}
      {mine.length > 0 && (
        <section aria-labelledby="lib-h">
          <h2 id="lib-h">Saved charts</h2>
          <Tiles charts={mine} />
        </section>
      )}
      {byStudent.size > 0 && (
        <section aria-labelledby="st-h">
          <h2 id="st-h">Your students’ charts</h2>
          <p className="small muted">Charts uploaded by the members of the classes you host. Only you, your co-hosts and the student can see them.</p>
          {[...byStudent].map(([uid, cs]) => (
            <div key={uid}>
              <h3>{info?.names[uid] ?? 'A student'}</h3>
              <Tiles charts={cs} />
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

/** Turns the birth details printed on a chart into Within's own birth details, when the town can be found. */
async function birthFrom(r: ChartRead): Promise<Birth | null> {
  const { date, time, place } = r.birth;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !place.trim()) return null;
  const places = await loadPlaces().catch(() => []);
  const hit = searchPlaces(places, place.split(',')[0].trim(), 1)[0];
  if (!hit) return null;
  const exact = /^\d{2}:\d{2}$/.test(time);
  return { date, time: exact ? time : '', timePrecision: exact ? 'exact' : 'unknown', windowMinutes: 60, place: placeLabel(hit), lat: hit.lat, lon: hit.lon, tz: hit.tz };
}

/** One uploaded chart: the Oracle's reading, the placements it read, and a conversation about it. */
export function SavedChartScreen() {
  const { id } = useParams();
  const { state, dispatch } = useStore();
  const { account } = useAccount();
  const info = useClassInfo();
  const nav = useNavigate();
  const [chart, setChart] = useState<SavedChart | null | undefined>(undefined);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState('');
  const [adding, setAdding] = useState<'idle' | 'busy' | 'none'>('idle');
  const [error, setError] = useState('');
  useEffect(() => {
    if (id) void chartById(id).then(setChart, () => setChart(null));
  }, [id, account]);
  if (chart === undefined) return <p className="small muted">Opening the chart…</p>;
  if (!chart) return <Navigate404 />;
  const r = chart.read;
  const own = !account || chart.user_id === account.id || chart.user_id === 'demo';
  const linked = chart.person_id ? state.people.find((p) => p.id === chart.person_id) : null;
  const printed = [r.birth.date, r.birth.time, r.birth.place].filter(Boolean).join(' · ');

  const addPerson = async () => {
    setAdding('busy');
    const birth = await birthFrom(r);
    if (!birth) return setAdding('none');
    const personId = newId();
    dispatch({ type: 'person/addWithBirth', id: personId, nickname: chart.name, birth, relation: 'other' });
    await updateChart(chart.id, { person_id: personId }).catch(() => undefined);
    nav('/relationship/chart');
  };
  const openOriginal = async () => {
    const url = await originalUrl(chart);
    if (url) window.open(url, '_blank', 'noopener');
    else setError('The original file isn’t available.');
  };

  return (
    <div>
      <Back to="/charts" label="Chart library" />
      <p className="kicker">{own ? 'Chart library' : `${info?.names[chart.user_id] ?? 'A student'}’s chart library`}</p>
      {renaming ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const n = name.trim();
            if (n) void updateChart(chart.id, { name: n }).then(() => setChart({ ...chart, name: n }), (x: Error) => setError(x.message));
            setRenaming(false);
          }}
        >
          <label htmlFor="rename">Name</label>
          <input id="rename" type="text" maxLength={80} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
          <button type="submit" className="btn secondary">
            Save
          </button>
        </form>
      ) : (
        <h1>
          {chart.name}{' '}
          {own && (
            <button type="button" className="link small" onClick={() => (setName(chart.name), setRenaming(true))}>
              Rename
            </button>
          )}
        </h1>
      )}
      <p className="sub">{bigThree(r)}</p>
      {chart.thumb && (
        <button type="button" className="chart-thumb" onClick={() => void openOriginal()} aria-label={`Open the chart uploaded for ${chart.name}`}>
          <img src={chart.thumb} alt="" />
        </button>
      )}
      {chart.file_path && (
        <p className="small">
          <button type="button" className="link" onClick={() => void openOriginal()}>
            Open the original {chart.media_type === 'application/pdf' ? 'PDF' : 'picture'}
          </button>
        </p>
      )}
      {error && <p className="small oracle-note">{error}</p>}

      {r.reading.paragraphs.length > 0 ? (
        <section className="card" aria-labelledby="rd-h">
          <h2 id="rd-h" style={{ marginTop: 0 }}>
            {r.reading.title || 'The Oracle’s reading'}
          </h2>
          {r.reading.paragraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          {r.reading.reflection && (
            <p>
              <em>{r.reading.reflection}</em>
            </p>
          )}
          <p className="small muted">Written with AI help from the placements read off this chart, and checked against Within’s rules.</p>
        </section>
      ) : (
        <p className="banner">The Oracle read the placements but couldn’t write a reading this time. You can still talk the chart through below.</p>
      )}

      <section className="card" aria-labelledby="pl-h">
        <h2 id="pl-h" style={{ marginTop: 0 }}>
          What the Oracle read
        </h2>
        <ul className="small">
          {r.placements.map((p) => (
            <li key={p.body}>{placementLine(p)}</li>
          ))}
        </ul>
        <p className="small muted">
          {r.zodiac === 'sidereal' ? 'Sidereal (Vedic) zodiac' : r.zodiac === 'tropical' ? 'Tropical (Western) zodiac' : 'Zodiac not stated'}
          {r.house_system ? ` · ${r.house_system} houses` : ''}
          {printed ? ` · Printed on the chart: ${printed}` : ''}
        </p>
        {r.unclear && <p className="small muted">Couldn’t read: {r.unclear}</p>}
        <p className="small muted">Read from a picture, so check anything that matters against the original.</p>
        {linked ? (
          <p className="small">
            Also in <Link to="/relationships">your people</Link> as {linked.nickname}, with Within’s own calculation of the chart.
          </p>
        ) : r.birth.date ? (
          <>
            <button type="button" className="btn secondary" disabled={adding === 'busy'} onClick={() => void addPerson()}>
              {adding === 'busy' ? 'Finding the town…' : 'Add to my people'}
            </button>
            {adding === 'none' && (
              <p className="small muted">
                The chart doesn’t show a full birth date and a town Within can find. You can add them yourself in <Link to="/relationships">your people</Link>.
              </p>
            )}
          </>
        ) : null}
      </section>

      <section className="card" aria-labelledby="tk-h">
        <h2 id="tk-h" style={{ marginTop: 0 }}>
          Ask the Oracle about this chart
        </h2>
        <Paywall where="reading" what="Talking with the Oracle">
          <OracleChat question={`The chart “${chart.name}”`} answer={r.reading.paragraphs} facts={() => chartFacts(r)} />
        </Paywall>
      </section>

      {own && (
        <ConfirmButton
          label="Delete from library"
          question="Delete this chart, its file and its reading?"
          confirmLabel="Delete it"
          onConfirm={() => void deleteChart(chart).then(() => nav('/charts'), (x: Error) => setError(x.message))}
        />
      )}
    </div>
  );
}

function Navigate404() {
  return (
    <div>
      <Back to="/charts" label="Chart library" />
      <p className="banner">That chart isn’t in your library.</p>
    </div>
  );
}
