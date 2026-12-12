import { chironLongitude } from './chart';
import { computeNatal, southNodeOf } from './natal';

// Swiss Ephemeris 2.10 (swetest -pD, apparent geocentric, true ecliptic of date), UT.
const REFERENCE: [string, number][] = [
  ['1901-01-01T00:00:00Z', 268.7246108],
  ['1930-06-15T12:00:00Z', 46.7347729],
  ['1981-07-01T05:55:00Z', 51.3096763],
  ['1996-02-04T08:00:00Z', 194.3073845],
  ['2010-04-20T00:00:00Z', 329.9883502],
  ['2026-12-12T00:00:00Z', 26.5680045],
  ['2075-09-01T18:00:00Z', 25.7265478],
  ['2118-06-30T00:00:00Z', 1.9117278],
];
const sep = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

describe('Chiron', () => {
  it('matches Swiss Ephemeris within a few arcseconds, 1900–2119', () => {
    for (const [iso, lon] of REFERENCE) expect(sep(chironLongitude(new Date(iso))!, lon) * 3600, iso).toBeLessThan(5);
  });

  it('is left out, not guessed, outside the table', () => {
    expect(chironLongitude(new Date('1850-01-01T00:00:00Z'))).toBeNull();
    expect(chironLongitude(new Date('2150-01-01T00:00:00Z'))).toBeNull();
  });

  it('reads a real chart: Abby, 1 July 1981 00:55, Quincy IL', () => {
    const c = computeNatal({ date: '1981-07-01', time: '00:55', timePrecision: 'exact', windowMinutes: 0, lat: 39.9356, lon: -91.4099, tz: 'America/Chicago' });
    const chiron = c.western.planets.find((p) => p.body === 'Chiron')!;
    expect(chiron.sign).toBe('Taurus');
    expect(Math.floor(chiron.degree)).toBe(21);
    expect(Math.floor((chiron.degree % 1) * 60)).toBe(18);
    expect(chiron.house).toBe(2);
    const south = southNodeOf(c)!;
    const north = c.western.planets.find((p) => p.body === 'Node')!;
    expect(south.sign).toBe('Aquarius');
    expect(Math.floor(south.degree)).toBe(1);
    expect(sep(south.longitude, north.longitude)).toBeCloseTo(180, 6);
    expect(south.house).toBe(((north.house! + 5) % 12) + 1);
  });
});
