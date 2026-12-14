import { describe, expect, it } from 'vitest';
import { cleanPlacements, placementLine, readingProblems, validateUpload, type ChartRead } from '../../../supabase/functions/_shared/chartUpload.ts';
import { chartFacts } from './chartUpload';

const read = (paragraphs: string[]): ChartRead => ({
  is_chart: true,
  name: 'Abby',
  birth: { date: '1981-07-01', time: '00:55', place: 'Quincy, IL' },
  zodiac: 'tropical',
  house_system: 'Placidus',
  placements: [
    { body: 'Sun', sign: 'Cancer', degree: 9, minute: 14, house: 4, retrograde: false },
    { body: 'Chiron', sign: 'Taurus', degree: 21, minute: 18, house: 2, retrograde: false },
  ],
  unclear: '',
  reading: { title: 'Home first', paragraphs, reflection: 'Where do you feel at home?' },
});

describe('uploaded charts', () => {
  it('writes a placement as a fact line', () => {
    expect(placementLine({ body: 'Sun', sign: 'Cancer', degree: 9, minute: 4, house: 4, retrograde: false })).toBe('Sun in Cancer 9°04′, 4th house');
    expect(placementLine({ body: 'Saturn', sign: 'Libra', degree: null, minute: null, house: 11, retrograde: true })).toBe('Saturn in Libra, 11th house, retrograde');
  });

  it('drops impossible values and repeats', () => {
    const out = cleanPlacements([
      { body: 'Sun', sign: 'Cancer', degree: 45, minute: 10, house: 13, retrograde: false },
      { body: 'Sun', sign: 'Leo', degree: 1, minute: 0, house: 5, retrograde: false },
      { body: 'Vesta', sign: 'Leo', degree: 1, minute: 0, house: 5, retrograde: false },
    ]);
    expect(out).toEqual([{ body: 'Sun', sign: 'Cancer', degree: null, minute: null, house: null, retrograde: false }]);
  });

  it('accepts a reading that uses only what the chart shows', () => {
    expect(readingProblems(read(['Your Sun in Cancer at 9° makes home the center of everything.']))).toEqual([]);
  });

  it('flags placements the chart does not show, and forbidden words', () => {
    const p = readingProblems(read(['Your Moon in Leo is bright.', 'You will find your soulmate.']));
    expect(p.some((x) => x.includes('Moon in Leo'))).toBe(true);
    expect(p.some((x) => x.includes('forbidden'))).toBe(true);
  });

  it('checks the upload', () => {
    expect(validateUpload({ mediaType: 'text/html', data: 'x' })).toMatch(/picture/);
    expect(validateUpload({ mediaType: 'image/jpeg', data: 'A'.repeat(200) })).toEqual({ mediaType: 'image/jpeg', data: 'A'.repeat(200), note: '' });
    expect(validateUpload({ mediaType: 'image/jpeg', data: 'A'.repeat(8_000_000) })).toMatch(/too large/);
  });

  it('gives the chat the chart without the name or birth details', () => {
    const f = chartFacts(read(['x']));
    expect(f).toContain('Sun in Cancer 9°14′, 4th house');
    expect(f.join(' ')).not.toMatch(/Abby|Quincy|1981/);
  });
});
