// Reading an uploaded chart: a member sends a picture or PDF of a birth chart (from another app, a website, or a
// printout), Claude reads the placements off it and writes a short reading from those placements only.
// Imports only the deep-reading rules, so it runs in Deno (the edge function) and in the app and its tests.
import { BANNED, unsupportedClaims } from './deepReading.ts';

export type ChartFileType = 'image/jpeg' | 'image/png' | 'image/webp' | 'image/gif' | 'application/pdf';
export const CHART_FILE_TYPES: ChartFileType[] = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf'];

/** Base64 length limits: about 5 MB for a picture (the app shrinks it first) and 8 MB for a PDF. */
export const UPLOAD_LIMITS = { image: 7_000_000, pdf: 11_000_000, note: 300 };

export interface ChartUploadRequest {
  mediaType: ChartFileType;
  /** The file, base64-encoded, without a data: prefix. */
  data: string;
  /** Anything the member wants the Oracle to know, e.g. "my daughter's chart". Optional. */
  note: string;
}

export interface ReadPlacement {
  /** Sun, Moon, Mercury... Ascendant, Midheaven, North Node, Chiron. */
  body: string;
  sign: string;
  /** Degree within the sign, 0-29, or null when the chart doesn't show it. */
  degree: number | null;
  minute: number | null;
  /** House 1-12, or null when the chart doesn't show it. */
  house: number | null;
  retrograde: boolean;
}

export interface ChartRead {
  is_chart: boolean;
  /** A name printed on the chart ("Abby"), or "". */
  name: string;
  /** Birth details printed on the chart, as written, or "" when not shown. */
  birth: { date: string; time: string; place: string };
  zodiac: 'tropical' | 'sidereal' | 'unknown';
  house_system: string;
  placements: ReadPlacement[];
  /** What couldn't be read, in a sentence, or "". */
  unclear: string;
  reading: { title: string; paragraphs: string[]; reflection: string };
}

export function validateUpload(x: unknown): ChartUploadRequest | string {
  if (!x || typeof x !== 'object') return 'Missing file.';
  const r = x as Record<string, unknown>;
  if (typeof r.mediaType !== 'string' || !CHART_FILE_TYPES.includes(r.mediaType as ChartFileType)) return 'Upload a picture (JPG, PNG, WebP) or a PDF of the chart.';
  const max = r.mediaType === 'application/pdf' ? UPLOAD_LIMITS.pdf : UPLOAD_LIMITS.image;
  if (typeof r.data !== 'string' || r.data.length < 100 || !/^[A-Za-z0-9+/]+=*$/.test(r.data.slice(0, 2000))) return 'The file couldn’t be read. Try another picture.';
  if (r.data.length > max) return 'That file is too large. Try a screenshot or a smaller PDF (up to 8 MB).';
  if (r.note !== undefined && (typeof r.note !== 'string' || r.note.length > UPLOAD_LIMITS.note)) return 'Keep the note under 300 characters.';
  return { mediaType: r.mediaType as ChartFileType, data: r.data, note: ((r.note as string | undefined) ?? '').trim() };
}

const BODY_LIST = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Ascendant', 'Midheaven', 'North Node', 'South Node', 'Chiron'];
const SIGN_LIST = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

export const READ_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['is_chart', 'name', 'birth', 'zodiac', 'house_system', 'placements', 'unclear', 'reading'],
  properties: {
    is_chart: { type: 'boolean' },
    name: { type: 'string' },
    birth: { type: 'object', additionalProperties: false, required: ['date', 'time', 'place'], properties: { date: { type: 'string' }, time: { type: 'string' }, place: { type: 'string' } } },
    zodiac: { type: 'string', enum: ['tropical', 'sidereal', 'unknown'] },
    house_system: { type: 'string' },
    placements: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['body', 'sign', 'degree', 'minute', 'house', 'retrograde'],
        properties: {
          body: { type: 'string', enum: BODY_LIST },
          sign: { type: 'string', enum: SIGN_LIST },
          degree: { type: ['integer', 'null'] },
          minute: { type: ['integer', 'null'] },
          house: { type: ['integer', 'null'] },
          retrograde: { type: 'boolean' },
        },
      },
    },
    unclear: { type: 'string' },
    reading: {
      type: 'object',
      additionalProperties: false,
      required: ['title', 'paragraphs', 'reflection'],
      properties: { title: { type: 'string' }, paragraphs: { type: 'array', items: { type: 'string' } }, reflection: { type: 'string' } },
    },
  },
} as const;

// Stable text: keep it byte-identical between requests so prompt caching applies.
export const READ_SYSTEM = `You are the Oracle in Within, an astrology app. A member has uploaded a picture or PDF of a birth chart: a chart wheel, a table of positions, or both, from another app, a website, a book or a printout. First read it exactly; then read it the way a gifted, warm astrologer would.

Step 1, read the chart:
- is_chart: false if the file is not an astrological birth chart (then leave everything else empty and write nothing in the reading).
- Copy every placement the chart shows: the Sun through Pluto, the Ascendant and Midheaven, the North and South Node, and Chiron. For each, the sign, the degree and minute within the sign (0-29 and 0-59), the house (1-12), and whether it is marked retrograde (℞ or R). Use null for a degree, minute or house the chart does not show. Never guess or calculate a position the chart does not show; leave it out instead. Glyphs: ☉ Sun, ☽ Moon, ☿ Mercury, ♀ Venus, ♂ Mars, ♃ Jupiter, ♄ Saturn, ♅ or ⛢ Uranus, ♆ Neptune, ♇ Pluto, ☊ North Node, ☋ South Node, ⚷ Chiron; ♈ Aries ♉ Taurus ♊ Gemini ♋ Cancer ♌ Leo ♍ Virgo ♎ Libra ♏ Scorpio ♐ Sagittarius ♑ Capricorn ♒ Aquarius ♓ Pisces. In a wheel, a planet's house is the segment it sits in. If houses aren't shown but the Ascendant is, use null for houses.
- name, birth date, time and place: only as printed on the chart, otherwise "". Write the date as YYYY-MM-DD and the time as HH:MM (24-hour) when you can read them unambiguously.
- zodiac: "sidereal" if the chart says sidereal, Lahiri, Vedic, Jyotish or uses a square South or North Indian chart; "tropical" if it says tropical or comes from a Western app; otherwise "unknown". house_system: as printed (Placidus, Whole Sign, Koch, Equal...), or "".
- unclear: one plain sentence about anything you couldn't read, or "".

Step 2, the reading (only when is_chart is true):
- Read the chart for the person it belongs to, speaking to the member as "you" when it seems to be their own chart, or about the person by name when the chart or the member's note names someone else. If you can't tell, speak to "you".
- title: a short, warm title for this chart's story, under 60 characters.
- paragraphs: 3 to 5 short paragraphs, 180 to 320 words in all. Start with the heart of the chart, the Sun, Moon and Rising together, and what it is like to be this person, in everyday words. Then the one or two other things that stand out most (a crowded house or sign, a planet on an angle, the nodes, Chiron). Fewer facts, explained well, beat a list. For meaning, draw on the whole astrological tradition you know: Hellenistic and medieval technique, modern psychological astrology, and Jyotish, with the myths behind the planets. Use only placements you copied in step 1, with their degrees as copied.
- reflection: one open question to sit with, about life rather than the chart.

How to sound human: contractions, short sentences mixed with longer ones, "I" when it comes naturally, no headings, lists or bold in the paragraphs. Astrology here is for reflection, not prediction: describe tendencies and invitations, not fixed outcomes. Never use the words will, destined, destiny, fate, fated, doom, cursed, always, never, soulmate or karmic debt. Never claim to know what another person feels, wants or thinks. Never give medical, legal or money advice, and never tell anyone to stay in or leave a relationship.`;

export function uploadContent(r: ChartUploadRequest) {
  const file =
    r.mediaType === 'application/pdf'
      ? { type: 'document' as const, source: { type: 'base64' as const, media_type: 'application/pdf' as const, data: r.data } }
      : { type: 'image' as const, source: { type: 'base64' as const, media_type: r.mediaType, data: r.data } };
  const note = r.note ? `The member's note: “${r.note}”` : 'The member added no note.';
  return [file, { type: 'text' as const, text: `${note}\n\nRead this chart as described.` }];
}

const ordinal = (n: number) => `${n}${n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th'}`;

/** One placement as a fact line, e.g. "Sun in Cancer 9°14′, 4th house, retrograde". */
export function placementLine(p: ReadPlacement): string {
  const deg = p.degree === null ? '' : ` ${p.degree}°${p.minute === null ? '' : `${String(p.minute).padStart(2, '0')}′`}`;
  return `${p.body} in ${p.sign}${deg}${p.house ? `, ${ordinal(p.house)} house` : ''}${p.retrograde ? ', retrograde' : ''}`;
}

/** Drops placements that can't be right (a house of 13, a degree of 40), and repeats of the same body. */
export function cleanPlacements(xs: ReadPlacement[]): ReadPlacement[] {
  const seen = new Set<string>();
  return xs
    .filter((p) => BODY_LIST.includes(p.body) && SIGN_LIST.includes(p.sign) && !seen.has(p.body) && seen.add(p.body))
    .map((p) => {
      const degree = p.degree !== null && p.degree >= 0 && p.degree < 30 ? p.degree : null;
      return {
        ...p,
        degree,
        minute: degree !== null && p.minute !== null && p.minute >= 0 && p.minute < 60 ? p.minute : null,
        house: p.house !== null && p.house >= 1 && p.house <= 12 ? p.house : null,
        retrograde: !!p.retrograde,
      };
    });
}

/** What's wrong with a draft reading: a forbidden phrase, or a placement or degree the chart doesn't show. */
export function readingProblems(r: ChartRead): string[] {
  if (!r.is_chart) return [];
  const text = [r.reading.title, ...r.reading.paragraphs, r.reading.reflection].join('\n');
  const out: string[] = [];
  for (const re of BANNED) if (re.test(text)) out.push(`uses a forbidden phrase (${re.source})`);
  const facts = r.placements.map(placementLine);
  // The reading may round a degree ("9°" for 9°14′); the fact lines carry the whole degrees.
  const claims = unsupportedClaims(text, facts);
  if (claims.length) out.push(`mentions placements or degrees not read from the chart: ${claims.join(', ')}`);
  if (!r.reading.paragraphs.join('').trim()) out.push('the reading is empty');
  return out;
}
