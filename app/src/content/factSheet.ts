/**
 * The fact sheet for a chart: calculated placements only, never the person's name, birth date,
 * time, place, journal, or relationship notes. Pure, so it runs in the app and in the MCP server (mcp/).
 */
import { fmtDeg, southNodeOf, type NatalChart } from '../astro/natal';
import { allAspects, aspectPatterns, dashaCalendar, lordshipYogas, monthAhead, synastry, vargas } from '../astro/deep';
import { vedicYogas, type ReadingSection } from './fullReading';
import { chartArchetypes } from './archetypes';
import { placidusCusps, SIGNS } from '../astro/chart';
import { progressions, solarArc, solarReturn, yearAhead } from '../astro/progressions';
import { weekAhead } from '../astro/week';
import type { Kind } from '../../../supabase/functions/_shared/deepReading';
import { LIMITS } from '../../../supabase/functions/_shared/deepReading';

interface Place {
  lat: number;
  lon: number;
}

function progressionFacts(c: NatalChart, place: Place): string[] {
  const now = new Date();
  const pr = progressions(c, place.lat, place.lon, now);
  const f = pr.planets.map((p) => `Progressed ${p.body} in ${p.sign} ${fmtDeg(p.degree)}${p.house ? `, natal house ${p.house}` : ''}${p.retrograde ? ', retrograde' : ''} (Western, secondary progression)`);
  if (pr.moon.nextIngress) f.push(`Progressed Moon enters ${pr.moon.nextSign} around ${pr.moon.nextIngress} (Western)`);
  f.push(`Progressed lunar phase angle ${Math.round(pr.phase.angle)}°${pr.phase.lastNewMoon ? `, last progressed New Moon around ${pr.phase.lastNewMoon.slice(0, 7)}` : ''} (Western)`);
  for (const x of pr.contacts.slice(0, 8)) f.push(`Progressed ${x.progressed} ${x.aspect} natal ${x.natal}${x.exact ? `, exact around ${x.exact.slice(0, 7)}` : `, within ${fmtDeg(x.orbNow)}`} (Western)`);
  const sa = solarArc(c, place.lat, place.lon, now);
  for (const x of sa.contacts.slice(0, 6)) f.push(`Solar arc ${x.directed} ${x.aspect} natal ${x.natal}${x.exact ? `, exact around ${x.exact.slice(0, 7)}` : ''} (Western)`);
  for (const w of yearAhead(c, place.lat, place.lon, now).slice(0, 14)) f.push(`${w.start} to ${w.end}: transiting ${w.transiting} ${w.aspect} natal ${w.natal}, closest ${w.exact.join(', ')} (Western)`);
  const sr = solarReturn(c, place.lat, place.lon, now);
  if (sr) f.push(`Solar return this year: ${sr.ascendant} rising${sr.sunHouse ? `, Sun in return house ${sr.sunHouse}` : ''}, return Moon in ${sr.moonSign} (Western)`);
  return f;
}

const at = (lon: number) => `${fmtDeg(((lon % 30) + 30) % 30)} ${SIGNS[Math.floor((((lon % 360) + 360) % 360) / 30)]}`;

/** The next ten days planet by planet: where each planet is, the house it crosses, and each dated contact. */
function weekFacts(c: NatalChart, place: Place): string[] {
  const now = new Date();
  const w = weekAhead(c, place.lat, place.lon, now);
  const f = [`Today is ${now.toISOString().slice(0, 10)}; the week runs ${w.start} to ${w.end}`];
  for (const m of w.movers) {
    f.push(`Transiting ${m.mover} in ${m.sign} ${fmtDeg(m.lon % 30)}${m.retrograde ? ', retrograde' : ''}${m.house ? `, moving through natal house ${m.house}` : ''} (Western)`);
    for (const x of m.contacts) f.push(`${x.date}: transiting ${m.mover} ${x.aspect} natal ${x.natal} (${at(x.natalLon)}), within ${fmtDeg(x.orb)} (Western)`);
    if (m.station) f.push(`${m.station.date}: ${m.mover} turns ${m.station.turns} (Western)`);
    if (m.ingress) f.push(`${m.ingress.date}: ${m.mover} enters ${m.ingress.sign} (Western)`);
  }
  for (const l of w.lunations) {
    f.push(`${l.date}: ${l.kind} at ${at(l.lon)}${l.house ? `, natal house ${l.house}` : ''} (Western)`);
    for (const a of l.aspects.slice(0, 3)) f.push(`${l.date}: the ${l.kind} is ${a.aspect} natal ${a.natal} (${at(a.natalLon)}), within ${fmtDeg(a.orb)} (Western)`);
  }
  return f;
}

function westernFacts(c: NatalChart): string[] {
  const f = c.western.planets.map((p) => `${p.body === 'Node' ? 'North Node' : p.body} in ${p.sign} ${fmtDeg(p.degree)}${p.house ? `, house ${p.house}` : ''}${p.retrograde ? ', retrograde' : ''} (Western, tropical)`);
  const south = southNodeOf(c);
  if (south) f.push(`South Node in ${south.sign} ${fmtDeg(south.degree)}${south.house ? `, house ${south.house}` : ''}, opposite the North Node (Western, tropical)`);
  if (!c.western.planets.some((p) => p.body === 'Chiron')) f.push('Chiron not calculated: birth year outside 1900–2119 (Western)');
  if (c.western.ascendant.certain) f.push(`Rising sign ${c.western.ascendant.value} (Western)`);
  else f.push(c.western.ascendant.options.length ? `Rising sign uncertain: ${c.western.ascendant.options.join(' or ')} (Western)` : 'Rising sign and houses unknown: no birth time (Western)');
  if (!c.western.moonSign.certain) f.push(`Moon sign uncertain: ${c.western.moonSign.options.join(' or ')} (Western)`);
  for (const a of allAspects(c).slice(0, 14)) f.push(`${a.a} ${a.aspect} ${a.b}, orb ${fmtDeg(a.orb)} (Western)`);
  for (const p of aspectPatterns(c)) f.push(`${p.name}: ${p.bodies.join(', ')} (${p.where}) (Western)`);
  for (const m of chartArchetypes(c)) f.push(`${m.heading.replace(/^Your |, twice over$/g, '')} (${m.basis.split(':')[0]}; also called ${m.archetype.also}) (archetype)`);
  return f;
}

function vedicFacts(c: NatalChart): string[] {
  const f = c.vedic.planets.map((p) => `${p.body} in ${p.rashi} (${p.sign}) ${fmtDeg(p.degree)}${p.house ? `, house ${p.house}` : ''} (Vedic, sidereal Lahiri)`);
  f.push(c.vedic.lagna.certain ? `Lagna ${c.vedic.lagna.value} (Vedic)` : 'Lagna unknown or uncertain; houses counted from the Moon (Vedic)');
  f.push(c.vedic.moonNakshatra.certain ? `Moon nakshatra ${c.vedic.nakshatra.name} pada ${c.vedic.nakshatra.pada}, lord ${c.vedic.nakshatra.lord} (Vedic)` : `Moon nakshatra uncertain: ${c.vedic.moonNakshatra.options.join(' or ')} (Vedic)`);
  for (const y of vedicYogas(c)) f.push(`${y} yoga present (Vedic)`);
  for (const y of lordshipYogas(c)) f.push(`${y.name} yoga: ${y.grahas.join(' and ')}, lords of houses ${y.houses.join(' and ')} (Vedic)`);
  const v = vargas(c);
  for (const g of v.grahas) f.push(`${g.body} navamsa (D9) in ${g.d9}${g.vargottama ? ', vargottama' : ''} (Vedic)`);
  if (v.d9Lagna) f.push(`Navamsa lagna ${v.d9Lagna} (Vedic)`);
  if (c.vedic.current) f.push(`Current dasha: ${c.vedic.current.maha.lord} mahadasha, ${c.vedic.current.antar.lord} antardasha until ${c.vedic.current.antar.end.toISOString().slice(0, 10)} (Vedic)`);
  return f;
}

export function factSheet(kind: Kind, me: NatalChart, place: Place, other?: { chart: NatalChart; place: Place } | null): string[] {
  let f: string[];
  if (kind === 'western') f = westernFacts(me);
  else if (kind === 'vedic') f = vedicFacts(me);
  else if (kind === 'timing') {
    const m = monthAhead(me, new Date(), 30, place.lat, place.lon);
    f = [
      ...me.western.planets.map((p) => `Natal ${p.body === 'Node' ? 'North Node' : p.body} in ${p.sign} ${fmtDeg(p.degree)}${p.house ? `, house ${p.house}` : ''} (Western)`),
      ...(southNodeOf(me) ? [`Natal South Node in ${southNodeOf(me)!.sign} ${fmtDeg(southNodeOf(me)!.degree)} (Western)`] : []),
      ...weekFacts(me, place),
      ...yearAhead(me, place.lat, place.lon, new Date(), 365, ['Chiron']).map((w) => `${w.start} to ${w.end}: transiting Chiron ${w.aspect} natal ${w.natal}${w.natal === 'Chiron' && w.aspect === 'conjunct' ? ' (Chiron return)' : ''}, closest ${w.exact.join(', ')} (Western)`),
      ...m.transits.filter((t) => t.date > new Date(Date.now() + 9 * 864e5).toISOString().slice(0, 10)).slice(0, 14).map((t) => `${t.date}: transiting ${t.transiting} ${t.aspect} natal ${t.natal}, within ${fmtDeg(t.orb)} (Western)`),
      ...m.lunar.map((l) => `${l.date}: ${l.kind} in ${l.sign}${l.house ? `, natal house ${l.house}` : ''}${l.eclipse ? ', eclipse season' : ''} (Western)`),
      ...m.stations.map((s) => `${s.date}: ${s.body} turns ${s.turns} in ${s.sign} (Western)`),
      ...dashaCalendar(me, new Date(), 12).slice(0, 12).map((d) => `${d.start} to ${d.end}: ${d.lord} ${d.level} within ${d.within} (Vedic)`),
      ...progressionFacts(me, place),
    ];
  } else if (kind === 'together' && other) {
    const s = synastry(me, other.chart, placidusCusps(other.chart.utc, other.place.lat, other.place.lon), placidusCusps(me.utc, place.lat, place.lon));
    f = [
      ...me.western.planets.filter((p) => p.body !== 'Node').map((p) => `Reader's ${p.body} in ${p.sign} (Western)`),
      ...other.chart.western.planets.filter((p) => p.body !== 'Node').map((p) => `Their ${p.body} in ${p.sign} (Western)`),
      ...s.aspects.slice(0, 16).map((a) => `Reader's ${a.a} ${a.aspect} their ${a.b}, orb ${fmtDeg(a.orb)} (Western)`),
      ...s.composite.slice(0, 7).map((p) => `Composite ${p.body} in ${p.sign} (Western)`),
      `Reader's Moon in ${me.vedic.moonRashi.value ?? 'uncertain'}; their Moon in ${other.chart.vedic.moonRashi.value ?? 'uncertain'} (Vedic)`,
    ];
  } else f = [...westernFacts(me), ...vedicFacts(me)];
  return f.slice(0, LIMITS.facts).map((x) => x.slice(0, LIMITS.factChars));
}

/** The approved-library reading for the same tab, flattened, as source material. */
export function sourceLines(sections: ReadingSection[]): string[] {
  return sections
    .flatMap((s) => s.items.map((i) => `${i.heading}: ${i.text}`))
    .slice(0, LIMITS.source)
    .map((x) => x.slice(0, LIMITS.sourceChars));
}
