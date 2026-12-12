import { computeNatal } from '../astro/natal';
import { composite, davison, isTense, kootas, relationshipTimeline, type CrossAspect, type VedicSide } from '../astro/relationship';
import { lint } from './lint';
import * as R from './relationship';
import { sampleBirths } from './samples';

const strings = (x: unknown): string[] => (typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.values(x).flatMap(strings) : []);

describe('relationship library', () => {
  it('passes the content lint', () => {
    for (const s of strings([R.DYNAMIC_TEXT, R.SYN_PAIR, R.TENSION_PAIR, R.TENSION_ASPECT, R.TENSION_TEXT, R.KOOTA_TEXT, R.REL_TEXT])) expect(lint(s), s).toEqual([]);
  });
});

describe('relationship engine', () => {
  const now = new Date('2026-10-09T12:00:00Z');
  const births = sampleBirths();
  it('reads every sample pair with no gaps and within the lint', () => {
    for (let i = 0; i < births.length; i += 3) {
      const a = births[i];
      const b = births[(i + 5) % births.length];
      const secs = R.relationshipReading(computeNatal(a, now), a, computeNatal(b, now), b, 'Sam', now);
      expect(secs[0].id).toBe('r-dynamics');
      expect(secs[0].items.length).toBeGreaterThan(0);
      expect(secs[1].id).toBe('r-tension');
      const text = secs.flatMap((s) => [s.title, s.intro ?? '', ...s.items.flatMap((x) => [x.heading, x.text, x.basis ?? '']), ...(s.tables ?? []).flatMap((t) => t.rows.flat())]);
      for (const t of text) {
        expect(t, t).not.toMatch(/undefined|NaN|\bnull\b/);
        expect(lint(t), t).toEqual([]);
      }
    }
  });
  it('names the tension points: squares, oppositions and hard conjunctions', () => {
    const tense = (aspect: CrossAspect['aspect'], a: string, b: string, orb = 1): CrossAspect => ({ a, b, aspect, orb });
    expect(isTense(tense('square', 'Moon', 'Moon'))).toBe(true);
    expect(isTense(tense('opposite', 'Sun', 'Venus'))).toBe(true);
    expect(isTense(tense('conjunct', 'Moon', 'Saturn'))).toBe(true);
    expect(isTense(tense('conjunct', 'Mars', 'Moon'))).toBe(true);
    expect(isTense(tense('conjunct', 'Venus', 'Moon'))).toBe(false);
    expect(isTense(tense('trine', 'Moon', 'Saturn'))).toBe(false);
    // A tight Moon-Saturn square leads, ahead of a wide outer-planet one; trines are left out.
    const pts = R.tensionPoints([tense('trine', 'Sun', 'Moon', 0.2), tense('square', 'Venus', 'Neptune', 5), tense('square', 'Moon', 'Saturn', 1)]);
    expect(pts.map((x) => `${x.a}-${x.b}`)).toEqual(['Moon-Saturn', 'Venus-Neptune']);
  });
  it('counts a meeting with Chiron as a tension point, with its own words', () => {
    const x: CrossAspect = { a: 'Chiron', b: 'Sun', aspect: 'conjunct', orb: 2 };
    expect(isTense(x)).toBe(true);
    expect(R.tensionPoints([x])).toHaveLength(1);
    const a = computeNatal({ date: '1981-07-01', time: '00:55', timePrecision: 'exact', windowMinutes: 0, lat: 39.9356, lon: -91.4099, tz: 'America/Chicago' });
    const b = computeNatal({ date: '1985-05-09', time: '12:00', timePrecision: 'exact', windowMinutes: 0, lat: 40.7, lon: -74, tz: 'America/New_York' });
    const secs = R.relationshipReading(a, { lat: 39.9356, lon: -91.4099 }, b, { lat: 40.7, lon: -74 }, 'Sam');
    const rub = secs.find((s) => s.id === 'r-tension')!.items.find((i) => i.heading === 'Your Chiron conjunct Sam’s Sun')!;
    expect(rub.text).toContain(R.TENSION_PAIR['Sun-Chiron']);
    expect(secs[0].items.map((i) => i.heading)).toContain(R.DYNAMIC_TEXT.healing.name);
  });
  it('shows a tension point for every sample pair, in the reading and on the wheel', () => {
    for (let i = 0; i < births.length - 1; i += 2) {
      const a = births[i];
      const b = births[(i + 7) % (births.length - 1)];
      const ca = computeNatal(a, now);
      const cb = computeNatal(b, now);
      const t = R.relationshipReading(ca, a, cb, b, 'Mom', now)[1];
      expect(t.items[0].heading).toMatch(/square|opposite|conjunct/);
      expect(R.biWheel(ca, a, cb, b).aspects.some(isTense)).toBe(true);
    }
  });
  it('builds a composite with cusps in order and a Davison chart at the midpoint', () => {
    const a = births[0];
    const b = births[7];
    const ca = computeNatal(a, now);
    const cb = computeNatal(b, now);
    const comp = composite(ca, a, cb, b);
    expect(comp.cusps).toHaveLength(12);
    for (let i = 0; i < 6; i++) expect(Math.abs(((comp.cusps![i + 6] - comp.cusps![i] + 540) % 360) - 180)).toBeCloseTo(180, 5);
    const dv = davison(ca, a, cb, b);
    expect(dv.when.getTime()).toBe((ca.utc.getTime() + cb.utc.getTime()) / 2);
    expect(relationshipTimeline(comp.points, now).every((t) => t.passes.length >= 1)).toBe(true);
  });
  it('reads the ashtakoota factors by the classical tables', () => {
    const side = (sign: string, nakshatra: string, index: number, gana: string, yoni: string): VedicSide => ({ rashi: '', sign, nakshatra, index, gana, yoni });
    // Ashwini (horse, Deva, Adi) and Shatabhisha (horse, Rakshasa, Adi): same yoni, same nadi.
    const k = kootas(side('Aries', 'Ashwini', 0, 'Deva', 'horse'), side('Aquarius', 'Shatabhisha', 23, 'Rakshasa', 'horse'));
    const by = Object.fromEntries(k.map((x) => [x.koota, x.tone]));
    expect(by.Yoni).toBe('harmony');
    expect(by.Nadi).toBe('care');
    expect(by.Gana).toBe('care');
    expect(by['Graha Maitri']).toBe('care'); // Mars and Saturn: Saturn counts Mars an enemy
    expect(by.Bhakoot).toBe('harmony'); // 11th and 3rd from each other
    // Rohini (serpent) and Uttara Ashadha (mongoose): enemy yonis.
    const k2 = kootas(side('Taurus', 'Rohini', 3, 'Manushya', 'serpent'), side('Capricorn', 'Uttara Ashadha', 20, 'Manushya', 'mongoose'));
    expect(k2.find((x) => x.koota === 'Yoni')!.tone).toBe('care');
    expect(k2.find((x) => x.koota === 'Bhakoot')!.tone).toBe('care'); // 9 and 5
  });
});
