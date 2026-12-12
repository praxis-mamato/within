/**
 * The words for two charts together: the relationship's dynamics, synastry contacts, where each person
 * lands in the other's chart, the composite and Davison charts, progressed synastry, the relationship's
 * year, and the Vedic factors one by one. Possible dynamics, never what the other person feels or
 * intends, and never a compatibility score.
 */
import { fmtDeg, type NatalChart } from '../astro/natal';
import { houseOf, norm, placidusCusps } from '../astro/chart';
import { composite, crossAspects, davison, isTense, kootas, pointsOf, progressedSynastry, relationshipTimeline, type CrossAspect, type Place, type VedicSide } from '../astro/relationship';
import type { ReadingItem, ReadingSection } from './fullReading';
import * as V from './vedic';
import * as W from './western';

export type Dynamic = 'attraction' | 'emotional' | 'communication' | 'commitment' | 'growth' | 'intensity' | 'freedom' | 'ideals' | 'direction' | 'healing' | 'friction';

/** What each dynamic is, and how it tends to feel when the contacts are easy or tense. */
export const DYNAMIC_TEXT: Record<Dynamic, { name: string; ease: string; tension: string }> = {
  attraction: {
    name: 'Attraction and chemistry',
    ease: 'There is a natural pull between you. Affection and desire tend to meet without much effort.',
    tension: 'The spark is strong, and not easy to sit with. Desire and timing can pull in different directions; that friction is part of the charge.',
  },
  emotional: {
    name: 'Emotional safety',
    ease: 'You may feel at home with each other. Needs are easier to read and to meet.',
    tension: 'Your emotional rhythms differ. Feeling cared for may take asking, not guessing.',
  },
  communication: {
    name: 'Talking and understanding',
    ease: 'Conversation tends to flow. You can think out loud together.',
    tension: 'You process differently. Misreadings are likely; checking what was meant helps.',
  },
  commitment: {
    name: 'Commitment and staying power',
    ease: 'There is a steadying weight here: loyalty, structure, and the sense that this could last.',
    tension: 'Responsibility can feel heavy or uneven. One of you may feel held back, the other held responsible.',
  },
  growth: {
    name: 'Growth and generosity',
    ease: 'You encourage each other. Life may feel bigger and more hopeful together.',
    tension: 'You can egg each other on into too much. Generosity is real; so is overpromising.',
  },
  intensity: {
    name: 'Intensity and transformation',
    ease: 'The bond goes deep and can change you both for the better.',
    tension: 'Power and control can come up. The depth is real; so is the need for equal footing.',
  },
  freedom: {
    name: 'Freedom and surprise',
    ease: 'You keep each other awake. There is room to be different and to change.',
    tension: 'Excitement and instability travel together. Space and reliability both need tending.',
  },
  ideals: {
    name: 'Ideals and imagination',
    ease: 'There is tenderness and a shared imagination: music, spirit, a sense of being understood without words.',
    tension: 'It is easy to see each other as you wish rather than as you are. Clear words protect the magic.',
  },
  direction: {
    name: 'Shared direction',
    ease: 'Contacts to the North Node are read as a meeting that pulls one or both of you toward growth.',
    tension: 'It can be uncomfortable as well as compelling; the growth is the point.',
  },
  healing: {
    name: 'Old wounds and healing',
    ease: 'One of you can be gentle with the other’s tender spot. This bond can help an old hurt soften.',
    tension: 'One of you may press on the other’s tender spot without meaning to. Naming what stings, kindly, is how it becomes healing instead of hurt.',
  },
  friction: {
    name: 'Friction and anger',
    ease: 'Disagreement can turn into momentum: you push each other to act.',
    tension: 'Tempers can flare. Agreeing on how to argue matters more than avoiding it.',
  },
};

/** One line for each kind of cross-chart contact between two personal planets. */
export const SYN_PAIR: Record<string, string> = {
  'Sun-Sun': 'your core selves',
  'Sun-Moon': 'one person’s identity and the other’s emotional needs: a classic bond',
  'Sun-Venus': 'admiration and affection',
  'Sun-Mars': 'energy and drive, encouragement or competition',
  'Sun-Mercury': 'understanding each other’s minds',
  'Moon-Moon': 'your emotional rhythms and what home feels like',
  'Moon-Venus': 'tenderness and comfort',
  'Moon-Mars': 'feelings and reactions; warmth or flashpoints',
  'Moon-Mercury': 'talking about feelings',
  'Venus-Venus': 'what you each find beautiful and how you love',
  'Venus-Mars': 'attraction and desire',
  'Mars-Mars': 'how you each act, push, and fight',
  'Mercury-Mercury': 'how you think and talk',
  'Mercury-Venus': 'kind words and shared tastes',
  'Mercury-Mars': 'debate: lively or sharp',
};

/** What each tense contact between two points can feel like, keyed "A-B" in PAIR_ORDER. Named plainly, with a way through. */
export const TENSION_PAIR: Record<string, string> = {
  'Sun-Sun': 'Two strong senses of self can compete for the same light. There is room for both of you once neither has to shrink.',
  'Sun-Moon': 'What one of you needs to feel safe can rub against what the other needs to feel like themselves. Saying the need out loud softens it.',
  'Moon-Moon': 'Your emotional rhythms run on different clocks. What comforts one of you can unsettle the other, so asking works better than assuming.',
  'Sun-Mercury': 'Words can land differently than they were meant, especially about who someone is. A pause to check what was heard saves a lot of hurt.',
  'Moon-Mercury': 'Feelings and words cross wires here: one of you talks it through, the other needs to feel it first.',
  'Mercury-Mercury': 'You think and talk in different shapes. Misunderstandings are likely, and so is learning a second way of seeing.',
  'Sun-Venus': 'Care can miss its mark: love offered in a way the other does not quite receive. Learning each other’s language of care helps.',
  'Moon-Venus': 'Comfort and affection come in different forms between you. What feels tender to one of you can feel like too much, or too little, to the other.',
  'Venus-Venus': 'You value things and show love differently. Tastes and ways of caring can clash before they enrich each other.',
  'Mercury-Venus': 'Kindness and honesty can pull apart: one of you wants it said gently, the other wants it said plainly.',
  'Sun-Mars': 'One person’s drive can press on the other’s sense of self. Encouragement can tip into pushing or competing.',
  'Moon-Mars': 'Reactions run hot here. One of you can feel pushed, the other held back, and this is often where old hurts flare first.',
  'Mercury-Mars': 'Conversations can turn into debates quickly. Sharp words travel fast; slowing down is a gift to you both.',
  'Venus-Mars': 'Affection and drive move at different speeds. The pull is real, and so is the frustration of timing.',
  'Mars-Mars': 'You each push in your own way and at your own pace. Clashes of willpower are likely; agreeing on how to disagree matters.',
  'Sun-Saturn': 'One of you can feel judged or held to a standard; the other can feel responsible for keeping things in line. A classic parent-and-child contact, and it eases with acknowledgement.',
  'Moon-Saturn': 'Feelings can meet a wall here. One of you may have felt emotionally held back or not quite met, the other weighed down by having to be the steady one. In family charts this often shows how care was rationed, and where it can now be given more freely.',
  'Mercury-Saturn': 'Words can feel corrected or weighed. One of you may hold back what you think to avoid criticism.',
  'Venus-Saturn': 'Love can feel conditional or cool, even when it is loyal. Warmth may need to be shown more plainly than comes naturally.',
  'Mars-Saturn': 'One person’s drive meets the other’s brakes. Frustration builds when one of you wants to move and the other wants to wait.',
  'Sun-Pluto': 'Power is part of this bond: one of you may feel the other trying to reshape them. Equal footing is the work.',
  'Moon-Pluto': 'Feelings run deep and can feel overwhelming or controlling. One of you can feel seen right through, the other shut out. In family charts this is often where enmeshment and old intensity live.',
  'Mercury-Pluto': 'Conversations can feel like probing or hidden agendas. Asking plainly for what you want to know helps.',
  'Venus-Pluto': 'Love here is intense and can turn possessive or jealous. Closeness and control can be hard to tell apart.',
  'Mars-Pluto': 'Power struggles can escalate fast. Strong wills meet; stepping away to cool down is wisdom, not weakness.',
  'Sun-Uranus': 'One person’s need for freedom can unsettle the other’s sense of self. Space is part of this bond, not a threat to it.',
  'Moon-Uranus': 'One of you can seem unpredictable or emotionally out of reach to the other. Stability and freedom both need room.',
  'Mercury-Uranus': 'Ideas spark, and so does impatience. One of you can feel interrupted or not quite followed.',
  'Venus-Uranus': 'Affection can come and go. The excitement is real; so is the wish for something steadier.',
  'Mars-Uranus': 'Restless energy: sudden flare-ups, sudden plans. Room to move keeps it from turning into rebellion.',
  'Sun-Neptune': 'One of you can idealize the other, or feel unseen behind a picture. Clear words protect you both.',
  'Moon-Neptune': 'You can sense each other’s moods without words, and blur into each other. Guilt, rescuing or unclear boundaries can creep in.',
  'Mercury-Neptune': 'Things said can go foggy: promises remembered differently, hints missed. Writing things down helps.',
  'Venus-Neptune': 'Love can lean on fantasy. Disappointment comes when the real person shows up, and that is also where real love starts.',
  'Mars-Neptune': 'Effort can get lost or misdirected between you. One of you may push while the other slips away.',
  'Sun-Chiron': 'One of you can touch an old ache in the other’s sense of self, simply by being who you are. Said gently, this is a bond that can help you both feel more whole.',
  'Moon-Chiron': 'Feelings meet an old hurt here. One of you may feel the other’s sore spot before either of you names it. Tenderness, and not taking it personally, helps.',
  'Mercury-Chiron': 'Words can land on a bruise. Something said lightly may sting more than it was meant to. Asking “how did that land?” goes a long way.',
  'Venus-Chiron': 'Love meets an old wound here: one of you may feel unlovable in a familiar way, the other may be the one who helps that soften. Patience with each other matters.',
  'Mars-Chiron': 'One person’s push can press right on the other’s tender spot. Slowing down and saying “that hurt” plainly keeps it from turning into a fight.',
  Chiron: 'This touches an old tender spot. It can hurt, and it’s also where real healing between you can start.',
  Jupiter: 'Generosity can tip into too much here: overpromising, overdoing, or advice that was not asked for.',
  Saturn: 'Responsibility can feel heavy or uneven between you. Patience and plain acknowledgement help.',
  Pluto: 'Depth and power meet here. Equal footing is the work.',
  Uranus: 'Change and unpredictability come with this contact. Room for both of you to be different helps.',
  Neptune: 'Ideals and blurred lines come with this contact. Clear words protect you both.',
  'North Node': 'Contacts to the North Node can be uncomfortable as well as compelling; the growth is the point.',
  Ascendant: 'This touches how you each meet the world, so first impressions and style can rub.',
  Midheaven: 'This touches ambitions and direction in life, where expectations can clash.',
  Descendant: 'This touches what you each look for in a close bond, where expectations can clash.',
  IC: 'This touches home, family and roots, where old patterns can surface.',
};

/** How each kind of tense contact tends to work, added after the pair's line. */
export const TENSION_ASPECT: Record<'square' | 'opposite' | 'conjunct', string> = {
  square: 'A square: friction that asks you both to adjust, and builds strength when you do.',
  opposite: 'An opposition: you stand on opposite sides of the same thing, and each can see what the other carries.',
  conjunct: 'A conjunction: so close that it can be hard to tell whose feeling is whose.',
};

export const TENSION_TEXT = {
  title: 'Where it rubs: the tension points',
  intro: 'Every bond between two charts has places that rub. These are the contacts that ask the most of you: squares, oppositions, and meetings with Mars, Saturn, Pluto or Chiron. They are often where old patterns show up, and where the most growth is.',
  none: 'No close tense contact between your personal planets. The friction between you, if any, may come from life rather than the charts.',
};

export const KOOTA_TEXT: Record<string, { what: string; harmony: string; mixed: string; care: string }> = {
  Varna: { what: 'temperament and outlook', harmony: 'Your outlooks are alike.', mixed: 'Your outlooks differ, which can widen each of you.', care: 'Your outlooks differ.' },
  Tara: { what: 'how each birth star supports the other', harmony: 'Each of your birth stars supports the other.', mixed: 'Support flows more easily one way; notice who carries more.', care: 'Your birth stars sit at a demanding distance; patience helps.' },
  Yoni: { what: 'instinct and intimacy', harmony: 'Your instinctive natures match.', mixed: 'Your instincts differ but can learn each other.', care: 'Tradition reads your instinctive natures as at odds; physical and emotional pacing need care.' },
  'Graha Maitri': { what: 'friendship between your Moon-sign lords', harmony: 'The lords of your Moon signs are friends: a classic sign of mental rapport.', mixed: 'The lords of your Moon signs are neutral: rapport is built rather than given.', care: 'The lords of your Moon signs are at odds; differences of mind may need patience.' },
  Gana: { what: 'basic nature', harmony: 'Your natures are alike.', mixed: 'Your natures differ in a workable way.', care: 'Your natures differ strongly; tradition asks for tolerance of each other’s style.' },
  Bhakoot: { what: 'the distance between your Moon signs', harmony: 'Your Moon signs sit at a supportive distance.', mixed: 'Your Moon signs sit at a neutral distance.', care: 'Tradition reads this Moon-sign distance as asking for care around money, family, or health together.' },
  Nadi: { what: 'constitution', harmony: 'Your constitutions differ, which tradition reads as complementary.', mixed: 'Your constitutions are mixed.', care: 'You share the same nadi; tradition asks for attention to health and to family planning together.' },
};

export const REL_TEXT = {
  noScore: 'Read factor by factor, with no total: a number cannot tell you how a relationship goes.',
  davison: 'The Davison chart is the real sky at the moment halfway between your two births, over the place halfway between them. Like the composite, it is read as the relationship’s own chart.',
  composite: 'The composite chart takes the midpoint of each pair of your planets and is read as a portrait of the relationship itself, apart from either of you.',
  progressed: 'Progressed synastry: how each of you has grown since birth, measured against the other’s birth chart. Contacts here describe what is being activated between you now.',
  noProgressed: 'No progressed planet is touching the other’s chart right now. These contacts come and go over years.',
  timeline: 'Slow planets crossing the relationship’s composite chart in the next year: seasons the relationship moves through together.',
  noTimeline: 'No slow planet makes an exact contact to the composite chart this year. A steadier stretch.',
  noTime: 'Houses and angles need an exact birth time for both of you.',
};

const ord = (n: number) => `${n}${['th', 'st', 'nd', 'rd'][n % 10 > 3 || Math.floor(n / 10) === 1 ? 0 : n % 10]}`;
const fmtDate = (s: string) => new Date(`${s}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const PERSONAL = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars'];
const ROLE: Record<string, string> = {
  Sun: 'sense of self', Moon: 'emotional needs', Mercury: 'way of talking', Venus: 'way of loving', Mars: 'drive', Jupiter: 'optimism', Saturn: 'sense of responsibility', Uranus: 'need for freedom', Neptune: 'ideals', Pluto: 'intensity', Chiron: 'tender spot', 'North Node': 'direction of growth', Ascendant: 'way of meeting the world', Midheaven: 'public direction', Descendant: 'idea of a partner', IC: 'sense of home',
};

const PAIR_ORDER = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Chiron', 'North Node', 'Ascendant', 'Midheaven', 'Descendant', 'IC'];
/** The line for a tense contact: the pair's own, else the slow planet's or Node's, else the angle's. */
function tensionLine(x: CrossAspect): string {
  const [p, q] = [x.a, x.b].sort((m, n) => PAIR_ORDER.indexOf(m) - PAIR_ORDER.indexOf(n));
  const slow = [p, q].find((n) => ['Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Chiron', 'North Node'].includes(n));
  return TENSION_PAIR[p === q ? `${p}-${p}` : `${p}-${q}`] ?? (slow && TENSION_PAIR[slow]) ?? TENSION_PAIR[q] ?? TENSION_PAIR[p] ?? `Your ${ROLE[x.a] ?? x.a} and their ${ROLE[x.b] ?? x.b} pull in different directions.`;
}
/** How much a tense contact asks of the relationship: personal planets and tight orbs first. */
const tensionWeight = (x: CrossAspect) =>
  ([x.a, x.b].reduce((n, p) => n + (PERSONAL.includes(p) ? 2 : ['Saturn', 'Pluto', 'Chiron'].includes(p) ? 1.5 : 1), 0)) * Math.max(0.2, 1 - x.orb / 8);

/** The contacts that ask the most of two people, strongest first. */
export function tensionPoints(aspects: CrossAspect[]): CrossAspect[] {
  return aspects.filter((x) => isTense(x) && (PERSONAL.includes(x.a) || PERSONAL.includes(x.b) || ['Saturn', 'Pluto'].includes(x.a) || ['Saturn', 'Pluto'].includes(x.b))).sort((p, q) => tensionWeight(q) - tensionWeight(p));
}

/** Which dynamic a cross-chart contact feeds. */
function dynamicOf(x: CrossAspect): Dynamic | null {
  const pair = new Set([x.a, x.b]);
  const has = (p: string) => pair.has(p);
  const other = (p: string) => (x.a === p ? x.b : x.a);
  if (has('Venus') && has('Mars')) return 'attraction';
  if ((has('Sun') && has('Venus')) || (has('Venus') && (has('Ascendant') || has('Descendant'))) || (has('Mars') && (has('Ascendant') || has('Descendant')))) return 'attraction';
  if (has('Mars') && (has('Sun') || has('Moon') || x.a === x.b) && isTense(x)) return 'friction';
  if (has('Moon') && (has('Sun') || has('Venus') || x.a === x.b)) return 'emotional';
  if (has('Mercury')) return PERSONAL.includes(other('Mercury')) || other('Mercury') === 'Mercury' ? 'communication' : null;
  if (has('Saturn') && PERSONAL.some((p) => has(p))) return 'commitment';
  if (has('Jupiter') && PERSONAL.some((p) => has(p))) return 'growth';
  if (has('Pluto') && PERSONAL.some((p) => has(p))) return 'intensity';
  if (has('Uranus') && PERSONAL.some((p) => has(p))) return 'freedom';
  if (has('Neptune') && PERSONAL.some((p) => has(p))) return 'ideals';
  if (has('Chiron') && PERSONAL.some((p) => has(p))) return 'healing';
  if (has('North Node') && PERSONAL.some((p) => has(p))) return 'direction';
  if (has('Moon')) return 'emotional';
  if (has('Mars')) return 'friction';
  return null;
}

export interface DynamicRead {
  dynamic: Dynamic;
  strength: number;
  tone: 'ease' | 'tension' | 'both';
  evidence: CrossAspect[];
}

/** The relationship's strongest dynamics, from every contact between the two charts. */
export function dynamics(aspects: CrossAspect[]): DynamicRead[] {
  const by = new Map<Dynamic, CrossAspect[]>();
  for (const x of aspects) {
    const d = dynamicOf(x);
    if (d) by.set(d, [...(by.get(d) ?? []), x]);
  }
  return [...by]
    .map(([dynamic, ev]) => {
      const w = (x: CrossAspect) => (x.aspect === 'conjunct' ? 1.2 : 1) * Math.max(0.2, 1 - x.orb / 8);
      const hard = ev.filter(isTense).reduce((n, x) => n + w(x), 0);
      const soft = ev.filter((x) => !isTense(x)).reduce((n, x) => n + w(x), 0);
      return { dynamic, strength: hard + soft, tone: (hard > soft * 1.5 ? 'tension' : soft > hard * 1.5 ? 'ease' : 'both') as DynamicRead['tone'], evidence: ev.sort((p, q) => p.orb - q.orb) };
    })
    .sort((p, q) => q.strength - p.strength);
}

/** The contacts shown under a dynamic: when it has a tense side, the tightest tense contact is always among them. */
function shownEvidence(d: DynamicRead): CrossAspect[] {
  const top = d.evidence.slice(0, 3);
  const t = d.evidence.find(isTense);
  return d.tone === 'ease' || !t || top.includes(t) ? top : [t, ...top.slice(0, 2)];
}

const vedicSide = (c: NatalChart): VedicSide | null => {
  if (!c.vedic.moonNakshatra.certain) return null;
  const moon = c.vedic.planets.find((p) => p.body === 'Moon')!;
  const n = c.vedic.nakshatra;
  const d = V.NAKSHATRA_DETAIL[n.name];
  return { rashi: moon.rashi, sign: moon.sign, nakshatra: n.name, index: n.index, gana: d.gana, yoni: d.yoni };
};

/** The full reading for two charts, in sections, strongest dynamics first. */
export function relationshipReading(me: NatalChart, mePlace: Place, them: NatalChart, themPlace: Place, name: string, now = new Date()): ReadingSection[] {
  const out: ReadingSection[] = [];
  const mine = pointsOf(me, mePlace);
  const theirs = pointsOf(them, themPlace);
  const asp = crossAspects(mine, theirs);
  const dyn = dynamics(asp);

  // 1. The dynamics.
  out.push({
    id: 'r-dynamics',
    title: `You and ${name}: the dynamics`,
    intro: 'What the contacts between your charts add up to, strongest first. Possible dynamics, not a verdict.',
    items: dyn.slice(0, 6).map((d) => ({
      heading: DYNAMIC_TEXT[d.dynamic].name,
      text: d.tone === 'both' ? `${DYNAMIC_TEXT[d.dynamic].ease} ${DYNAMIC_TEXT[d.dynamic].tension}` : DYNAMIC_TEXT[d.dynamic][d.tone],
      basis: shownEvidence(d).map((x) => `your ${x.a} ${x.aspect} their ${x.b} (${fmtDeg(x.orb)})`).join(' · '),
    })),
  });

  // 2. The tension points, named plainly.
  const tense = tensionPoints(asp);
  out.push({
    id: 'r-tension',
    title: TENSION_TEXT.title,
    intro: TENSION_TEXT.intro,
    items: tense.length
      ? tense.slice(0, 6).map((x) => ({
          heading: `Your ${x.a} ${x.aspect} ${name}’s ${x.b}`,
          text: `${tensionLine(x)} ${TENSION_ASPECT[x.aspect as keyof typeof TENSION_ASPECT]}`,
          basis: `Orb ${fmtDeg(x.orb)}`,
        }))
      : [{ heading: 'Gentle contacts', text: TENSION_TEXT.none }],
  });

  // 3. Synastry contacts, personal planets first.
  const weight = (x: CrossAspect) => Number(PERSONAL.includes(x.a)) + Number(PERSONAL.includes(x.b));
  out.push({
    id: 'r-aspects',
    title: 'Synastry: your planets and theirs',
    intro: 'Every major contact between your charts, including Chiron, the North Node and, with exact birth times, the angles.',
    tables: [{ caption: 'Contacts between your charts', columns: ['Yours', 'Aspect', 'Theirs', 'Orb'], rows: asp.slice(0, 24).map((x) => [x.a, x.aspect, x.b, fmtDeg(x.orb)]) }],
    items: [...asp]
      .sort((x, y) => weight(y) - weight(x) || x.orb - y.orb)
      .slice(0, 14)
      .map((x) => {
        const key = [x.a, x.b].sort((p, q) => PERSONAL.indexOf(p) - PERSONAL.indexOf(q)).join('-');
        return {
          heading: `Your ${x.a} ${x.aspect} ${name}’s ${x.b}`,
          text: `${SYN_PAIR[key] ? `This links ${SYN_PAIR[key]}. ` : ''}Your ${ROLE[x.a] ?? x.a} and their ${ROLE[x.b] ?? x.b} ${W.ASPECT_MEANING[x.aspect === 'conjunct' ? 'conjunction' : x.aspect === 'opposite' ? 'opposition' : x.aspect]}.`,
          basis: `Orb ${fmtDeg(x.orb)}`,
        };
      }),
  });

  // 4. House overlays.
  const meCusps = me.timePrecision === 'exact' ? placidusCusps(me.utc, mePlace.lat, mePlace.lon) : null;
  const themCusps = them.timePrecision === 'exact' ? placidusCusps(them.utc, themPlace.lat, themPlace.lon) : null;
  const key = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];
  const overlays: ReadingItem[] = [
    ...(meCusps ? theirs.filter((p) => key.includes(p.name)).map((p) => ({ heading: `${name}’s ${p.name} in your ${ord(houseOf(p.lon, meCusps))} house`, text: `This touches your ${W.HOUSE[houseOf(p.lon, meCusps)].area}, through their ${ROLE[p.name]}.`, basis: 'Their planet in your houses' })) : []),
    ...(themCusps ? mine.filter((p) => key.includes(p.name)).map((p) => ({ heading: `Your ${p.name} in ${name}’s ${ord(houseOf(p.lon, themCusps))} house`, text: `This touches their ${W.HOUSE[houseOf(p.lon, themCusps)].area}, through your ${ROLE[p.name]}.`, basis: 'Your planet in their houses' })) : []),
  ];
  out.push({ id: 'r-overlays', title: 'Where you land in each other’s lives', items: overlays.length ? overlays : [{ heading: 'Not included', text: REL_TEXT.noTime }] });

  // 5. The composite chart.
  const comp = composite(me, mePlace, them, themPlace);
  const cp = (n: string) => comp.points.find((p) => p.name === n);
  const compItems: ReadingItem[] = ['Sun', 'Moon', 'Venus', 'Mars', 'Mercury', 'Saturn', 'Ascendant']
    .map((n) => cp(n))
    .filter((p): p is NonNullable<typeof p> => !!p)
    .map((p) => ({
      heading: `Composite ${p.name} in ${p.sign}${p.house ? `, ${ord(p.house)} house` : ''}`,
      text:
        p.name === 'Sun'
          ? `The relationship’s purpose may be colored by ${W.SIGN_KEYWORD[p.sign]}${p.house ? `, lived out through ${W.HOUSE[p.house].area}` : ''}.`
          : p.name === 'Moon'
            ? `Its emotional climate may lean toward ${W.SIGN_KEYWORD[p.sign]}${p.house ? `, felt most in ${W.HOUSE[p.house].area}` : ''}.`
            : p.name === 'Ascendant'
              ? `Together you may come across with a ${p.sign} tone: ${W.SIGN_KEYWORD[p.sign]}.`
              : `${p.sign} colors your shared ${ROLE[p.name]}: ${W.SIGN_KEYWORD[p.sign]}${p.house ? `, in ${W.HOUSE[p.house].area}` : ''}.`,
      basis: `Midpoint ${fmtDeg(norm(p.lon) % 30)} ${p.sign}`,
    }));
  out.push({ id: 'r-composite', title: 'The composite chart: the relationship itself', intro: REL_TEXT.composite, items: compItems, tables: [{ caption: 'Composite positions', columns: ['Point', 'Sign', 'Degree', 'House'], rows: comp.points.map((p) => [p.name, p.sign, fmtDeg(norm(p.lon) % 30), p.house ? ord(p.house) : '—']) }] });

  // 6. The Davison chart.
  const dv = davison(me, mePlace, them, themPlace);
  const dp = (n: string) => dv.points.find((p) => p.name === n)!;
  out.push({
    id: 'r-davison',
    title: 'The Davison chart',
    intro: REL_TEXT.davison,
    items: ['Sun', 'Moon', 'Venus'].map((n) => ({
      heading: `Davison ${n} in ${dp(n).sign}${dp(n).house ? `, ${ord(dp(n).house!)} house` : ''}`,
      text: `${dp(n).sign} colors the relationship’s ${ROLE[n]}: ${W.SIGN_KEYWORD[dp(n).sign]}${dp(n).house ? `, in ${W.HOUSE[dp(n).house!].area}` : ''}.`,
      basis: `${fmtDeg(norm(dp(n).lon) % 30)} ${dp(n).sign}; midpoint ${dv.when.toISOString().slice(0, 10)}`,
    })),
  });

  // 7. Progressed synastry.
  const ps = progressedSynastry(me, mePlace, them, themPlace, now);
  out.push({
    id: 'r-progressed',
    title: 'How you are growing into each other',
    intro: REL_TEXT.progressed,
    items: ps.length
      ? ps.slice(0, 8).map((x) => ({
          heading: x.who === 'a' ? `Your progressed ${x.progressed} ${x.aspect} ${name}’s ${x.natal}` : `${name}’s progressed ${x.progressed} ${x.aspect} your ${x.natal}`,
          text: `It ${x.applying ? 'is building toward exact, and activates' : 'has just peaked, and still colors'} ${x.who === 'a' ? 'their' : 'your'} ${ROLE[x.natal] ?? x.natal} through ${x.who === 'a' ? 'your' : 'their'} growing ${ROLE[x.progressed]}.`,
          basis: `Within ${fmtDeg(x.orb)}, ${x.applying ? 'applying' : 'separating'}`,
        }))
      : [{ heading: 'Quiet for now', text: REL_TEXT.noProgressed }],
  });

  // 8. The relationship's year.
  const tl = relationshipTimeline(comp.points, now);
  out.push({
    id: 'r-timeline',
    title: 'The relationship’s year',
    intro: REL_TEXT.timeline,
    items: tl.length
      ? tl.slice(0, 10).map((t) => ({
          heading: `${fmtDate(t.date)}: ${t.mover} ${t.aspect} the composite ${t.point}`,
          text: `${t.mover} brings ${t.mover === 'Jupiter' ? 'growth and openings' : t.mover === 'Saturn' ? 'tests of commitment and structure' : t.mover === 'Uranus' ? 'change and a wish for room' : t.mover === 'Neptune' ? 'softening, ideals, and some fog' : 'depth and transformation'} to the relationship’s ${ROLE[t.point] ?? t.point}.`,
          basis: t.passes.length > 1 ? `Exact ${t.passes.map(fmtDate).join(', ')}` : 'Exact on this date',
        }))
      : [{ heading: 'A steadier year', text: REL_TEXT.noTimeline }],
  });

  // 9. Vedic factors, one by one.
  const va = vedicSide(me);
  const vb = vedicSide(them);
  if (va && vb)
    out.push({
      id: 'r-vedic',
      title: 'The Vedic view: ashtakoota, factor by factor',
      intro: `${REL_TEXT.noScore} Your Moon: ${va.nakshatra} in ${va.rashi}. ${name}’s: ${vb.nakshatra} in ${vb.rashi}.`,
      items: kootas(va, vb).map((k) => ({ heading: `${k.koota}: ${KOOTA_TEXT[k.koota].what}`, text: KOOTA_TEXT[k.koota][k.tone], basis: k.detail })),
    });
  return out;
}

/** Positions for the bi-wheel: both charts' points, and the strongest contacts between them. */
export function biWheel(me: NatalChart, mePlace: Place, them: NatalChart, themPlace: Place) {
  const mine = pointsOf(me, mePlace);
  const theirs = pointsOf(them, themPlace);
  const asc = mine.find((p) => p.name === 'Ascendant')?.lon ?? null;
  const all = crossAspects(mine, theirs).filter((x) => PERSONAL.includes(x.a) || PERSONAL.includes(x.b));
  // The tightest contacts, with the tightest tense ones always drawn, so the wheel shows where it rubs too.
  const tense = all.filter(isTense).slice(0, 5);
  const rest = all.filter((x) => !tense.includes(x)).slice(0, 14 - tense.length);
  return { mine, theirs, asc, aspects: [...tense, ...rest].sort((p, q) => p.orb - q.orb) };
}

