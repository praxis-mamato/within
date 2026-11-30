// Reels and Stories in the warm "paper and line drawing" look (Maggie, Nov 30: "the reels and stories are all
// the old crystal ball. we need more like the fullmoon now"). Same look as render-warm.mjs: cream paper,
// hand-drawn line art that draws itself in, a Fraunces headline, a Caveat handwritten note, terracotta and
// dusk-blue accents. 1080×1920 MP4 (30 fps, H.264 + AAC) plus a cover or still JPEG.
// Usage, with Playwright and ffmpeg installed:
//   node docs/social/render-warm-reel.mjs reels   docs/social/reels-2026-12.json app/public/social/reels   [from-date] [to-date]
//   node docs/social/render-warm-reel.mjs stories docs/social/queue-2026-12.json app/public/social/stories [from-date] [to-date]
// Files are named warm-<date>.mp4 (+ warm-<date>-cover.jpg for reels, warm-<date>.jpg for stories).
// Reels take the same JSON as render-reel.mjs (formats scenes / signs / pause / pick). The drawing for each scene
// is picked from its `word` (a planet, sign, date, degree, VEDIC, ASK…); an abstract word ("BIG TALK") gets the
// reel's own planet with the word handwritten underneath. An entry or item can force one with "art": "saturn".
// Stories take a queue entry (kicker, title, lines[0], orb) and run 7 seconds.
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { chromium } from 'playwright';

const [mode, file, outDir, from, to] = process.argv.slice(2);
const entries = JSON.parse(readFileSync(file, 'utf8')).filter((e) => (!from || e.date >= from) && (!to || e.date <= (to ?? from)));
const FPS = 30;
mkdirSync(outDir, { recursive: true });

// ---------- words → drawings ----------
const PLANETS = ['sun', 'moon', 'mercury', 'venus', 'mars', 'jupiter', 'saturn', 'uranus', 'neptune', 'pluto'];
const SIGNS = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces'];
const GLYPH = { aries: '♈', taurus: '♉', gemini: '♊', cancer: '♋', leo: '♌', virgo: '♍', libra: '♎', scorpio: '♏', sagittarius: '♐', capricorn: '♑', aquarius: '♒', pisces: '♓' };
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec', 'january', 'february', 'march', 'april', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const clean = (w = '') => w.replace(/-\|/g, '').replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
const planetsIn = (s) => {
  const t = s.toLowerCase().replace(/full moon|new moon/g, '');
  return PLANETS.filter((p) => new RegExp(`\\b${p}\\b`).test(t)).sort((a, b) => t.indexOf(a) - t.indexOf(b));
};
/** People-style casing for handwritten notes: lower case, with names, months and UTC/ET kept. */
function human(s = '') {
  return clean(s).replace(/^(new|full) moon\s+(?!in\b)/i, '$1 moon in ').toLowerCase().replace(/\b[a-z]+\b/g, (w) => (PLANETS.includes(w) || SIGNS.includes(w) || MONTHS.includes(w) ? w[0].toUpperCase() + w.slice(1) : ['utc', 'et', 'us'].includes(w) ? w.toUpperCase() : w)).replace(/\b(new|full) moon\b/gi, (m, a) => a[0].toUpperCase() + a.slice(1) + ' Moon');
}
/** The drawing for a word, or null when the word is abstract. */
function artFor(word = '') {
  const w = clean(word).toLowerCase();
  if (/new moon/.test(w)) return { art: 'newmoon' };
  if (/full moon/.test(w)) return { art: 'fullmoon' };
  if (/^ask|your chart|^ask yours/.test(w)) return { art: 'wheel', label: 'your chart' };
  if (/vedic/.test(w)) return { art: 'vedic', label: 'the Vedic chart' };
  const date = w.match(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\s*(\d{1,2})$/);
  if (date) return { art: 'calendar', text: [date[1][0].toUpperCase() + date[1].slice(1), date[2]], label: '' };
  if (/^\d{1,2}°\d{2}'?$/.test(w)) return { art: 'degree', text: [clean(word)], label: '' };
  const sign = SIGNS.find((s) => w === s);
  if (sign) return { art: 'glyph', text: [GLYPH[sign]], label: human(sign) };
  const ps = planetsIn(w);
  if (ps.length >= 2) return { art: 'pair', planets: ps.slice(0, 2) };
  if (ps.length === 1) return { art: ps[0] };
  const sg = SIGNS.find((s) => w.includes(s));
  if (sg) return { art: 'glyph', text: [GLYPH[sg]] };
  if (/direct|retrograde|station/.test(w)) return null;
  return null;
}
function subjectArt(r) {
  if (r.art) return { art: r.art };
  const text = `${r.hook ?? ''} ${r.title ?? ''} ${r.orb ?? ''} ${r.open ?? ''}`;
  if (/new moon/i.test(text)) return { art: 'newmoon' };
  if (/full moon/i.test(text)) return { art: 'fullmoon' };
  const ps = planetsIn(text);
  if (ps.length >= 2) return { art: 'pair', planets: ps.slice(0, 2) };
  if (ps.length === 1) return { art: ps[0] };
  return { art: 'wheel' };
}

const PAGE = `<!doctype html><html><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Caveat:wght@500;600&family=DM+Sans:wght@400;500&family=Noto+Sans+Symbols&display=block" rel="stylesheet">
<style>
:root{--paper:#F4ECDF;--ink:#2A2630;--soft:#6B5F57;--clay:#C2603A;--dusk:#3E4E78;--moon:#FBF6EC}
html,body{margin:0;width:1080px;height:1920px;overflow:hidden;background:var(--paper);color:var(--ink);font-family:'DM Sans',sans-serif}
#grain{position:absolute;inset:0;opacity:.35;background-image:radial-gradient(#00000014 1px,transparent 1px);background-size:6px 6px}
#vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,#d9c9b033 100%)}
.brand{position:absolute;left:0;right:0;text-align:center;font-family:Fraunces,serif;font-size:34px;color:var(--soft)}
.brand b{color:var(--clay);font-weight:500}
#hook{position:absolute;left:80px;right:80px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;font-family:Fraunces,serif;font-weight:600;line-height:1.02;letter-spacing:-.01em}
#hook span{display:block}
#note{position:absolute;left:0;right:0;text-align:center;font-family:Caveat,cursive;font-weight:600;color:var(--clay)}
#art{position:absolute;left:50%;transform-origin:50% 50%}
#word{position:absolute;left:0;right:0;text-align:center;font-family:Caveat,cursive;font-weight:600;color:var(--clay)}
#below{position:absolute;left:110px;right:110px;text-align:center}
#title{color:var(--dusk);letter-spacing:.16em;font-size:28px;font-weight:500}
#line{margin-top:18px;font-size:46px;line-height:1.36;color:var(--ink)}
#line .l2{color:var(--dusk)}
.trio{position:absolute;width:280px;height:340px;background:var(--moon);border:4px solid var(--ink);border-radius:14px;display:flex;align-items:center;justify-content:center;font:600 170px Caveat,cursive;color:var(--clay)}
/* reel layout */
.reel .brand{top:178px}
.reel #hook{top:250px;height:270px}
.reel #art{top:560px}
.reel #word{top:1110px;font-size:84px}
.reel #below{top:1230px}
/* story layout */
.story .brand{top:1640px}
.story #note{top:250px;font-size:70px}
.story #art{top:350px}
.story #hook{top:1080px;height:230px}
.story #below{top:1320px}
.story #line{font-size:44px;color:var(--soft)}
</style></head><body>
<div id="grain"></div><div id="vig"></div>
<div class="brand">within <b>·</b> withinoracle.app</div>
<div id="note"></div>
<div id="hook"></div>
<div id="art"></div>
<div id="word"></div>
<div id="below"><div id="title"></div><div id="line"></div></div>
<div id="trios"></div>
<script>
const C = { paper: '#F4ECDF', ink: '#2A2630', soft: '#6B5F57', clay: '#C2603A', dusk: '#3E4E78', moon: '#FBF6EC', crater: '#EBE1CF' };
// Strokes (class d) draw themselves in; fills and text (class f) fade in after; stars (class tw) twinkle.
const P = (d, o = {}) => '<path class="d" pathLength="1" d="' + d + '" stroke="' + (o.s || C.ink) + '" stroke-width="' + (o.w || 5) + '" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
const O = (cx, cy, r, o = {}) => (o.fill ? '<circle class="f" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + o.fill + '"/>' : '') + '<circle class="d" pathLength="1" cx="' + cx + '" cy="' + cy + '" r="' + r + '" stroke="' + (o.s || C.ink) + '" stroke-width="' + (o.w || 5) + '" fill="none"/>';
const star = (x, y, s, c) => '<g class="tw" style="transform-origin:' + x + 'px ' + y + 'px">' + P('M' + (x - s) + ' ' + y + ' h' + 2 * s + ' M' + x + ' ' + (y - s) + ' v' + 2 * s, { s: c, w: 4 }) + '</g>';
const T = (x, y, txt, size, font, color) => '<text class="f" x="' + x + '" y="' + y + '" text-anchor="middle" dominant-baseline="central" font-family="' + font + '" font-size="' + size + '" font-weight="600" fill="' + color + '">' + txt + '</text>';
const stars = () => star(40, 70, 9, C.clay) + star(360, 330, 8, C.clay) + star(362, 62, 7, C.dusk) + P('M36 336 q20 -8 34 6', { s: C.dusk, w: 3.5 });
const craters = (list) => list.map(([x, y, r]) => O(x, y, r, { fill: C.crater, w: 3.5 })).join('');
const ART = {
  fullmoon: () => O(200, 200, 150, { fill: C.moon }) + craters([[150, 150, 26], [245, 135, 13], [232, 238, 34], [145, 255, 11], [285, 200, 8]]) + stars(),
  newmoon: () => O(200, 200, 150, { fill: '#DCDDE6', s: C.dusk }) + P('M230 58 a150 150 0 0 1 0 284 a120 150 0 0 0 0 -284', { s: C.dusk, w: 3.5 }) + star(90, 120, 7, C.clay) + star(330, 90, 9, C.clay) + star(70, 300, 6, C.dusk) + star(345, 320, 8, C.dusk),
  moon: () => O(200, 200, 150, { fill: C.moon }) + craters([[150, 150, 26], [245, 135, 13], [232, 238, 34]]) + stars(),
  sun: () => O(200, 200, 100, { fill: '#F3DDB0' }) + Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, r1 = 125, r2 = i % 2 ? 160 : 178; return P('M' + (200 + Math.cos(a) * r1).toFixed(1) + ' ' + (200 + Math.sin(a) * r1).toFixed(1) + ' L' + (200 + Math.cos(a) * r2).toFixed(1) + ' ' + (200 + Math.sin(a) * r2).toFixed(1), { s: C.clay, w: 5 }); }).join('') + P('M160 215 q40 30 80 0', { w: 4 }) + O(165, 180, 5, { fill: C.ink, w: 2 }) + O(235, 180, 5, { fill: C.ink, w: 2 }),
  mercury: () => O(215, 200, 85, { fill: '#E7E1D6' }) + craters([[190, 170, 16], [245, 215, 22], [200, 240, 9]]) + P('M40 160 h70', { s: C.dusk, w: 4 }) + P('M20 200 h85', { s: C.dusk, w: 4 }) + P('M45 240 h65', { s: C.dusk, w: 4 }) + star(340, 80, 8, C.clay) + star(350, 320, 7, C.clay),
  venus: () => O(200, 200, 115, { fill: '#F4D8C5' }) + P('M110 165 q45 -30 90 0 t90 0', { s: C.clay, w: 4 }) + P('M100 210 q50 -25 100 0 t100 0', { s: C.clay, w: 4 }) + P('M118 255 q40 -22 82 0 t82 0', { s: C.clay, w: 4 }) + P('M330 70 c-12 -18 -38 -6 -26 14 l26 24 l26 -24 c12 -20 -14 -32 -26 -14z', { s: C.clay, w: 4 }) + star(60, 90, 8, C.dusk) + star(70, 330, 7, C.clay),
  mars: () => O(200, 205, 105, { fill: '#EDC4AE' }) + craters([[160, 175, 20], [235, 230, 26], [175, 255, 10], [245, 160, 9]]) + O(345, 95, 16, { fill: C.crater, w: 3.5 }) + O(60, 300, 11, { fill: C.crater, w: 3.5 }) + P('M300 120 q30 -40 60 -30', { s: C.dusk, w: 3 }) + star(70, 80, 8, C.clay),
  jupiter: () => O(200, 200, 135, { fill: '#F0DDC2' }) + P('M75 150 q125 -22 250 0', { w: 4 }) + P('M66 195 q134 18 268 0', { s: C.clay, w: 4 }) + P('M72 245 q128 -16 256 0', { w: 4 }) + P('M100 290 q100 14 200 0', { s: C.clay, w: 3.5 }) + '<ellipse class="f" cx="250" cy="226" rx="30" ry="15" fill="#E3A98C"/>' + '<ellipse class="d" pathLength="1" cx="250" cy="226" rx="30" ry="15" stroke="' + C.ink + '" stroke-width="3.5" fill="none"/>' + star(40, 60, 8, C.dusk) + star(365, 340, 8, C.clay),
  saturn: () => '<g transform="rotate(-16 200 200)">' + P('M28 205 A172 46 0 0 1 372 205', { s: C.dusk, w: 5 }) + '</g>' + O(200, 200, 100, { fill: '#F2E1C1' }) + P('M112 175 q88 -18 176 0', { w: 3.5 }) + P('M104 225 q96 14 192 0', { s: C.clay, w: 3.5 }) + '<g transform="rotate(-16 200 200)">' + P('M372 205 A172 46 0 0 1 28 205', { s: C.dusk, w: 5 }) + P('M352 207 A150 34 0 0 1 48 207', { s: C.dusk, w: 3 }) + '</g>' + star(60, 70, 8, C.clay) + star(345, 345, 8, C.clay),
  uranus: () => O(200, 200, 100, { fill: '#D9E5E5' }) + '<g transform="rotate(12 200 200)">' + P('M200 20 A34 180 0 0 1 200 380 A34 180 0 0 1 200 20', { s: C.dusk, w: 4.5 }) + '</g>' + P('M130 160 q70 -10 140 0', { w: 3 }) + star(60, 80, 8, C.clay) + star(345, 330, 8, C.clay) + star(340, 70, 6, C.dusk),
  neptune: () => O(200, 200, 110, { fill: '#D4DCEC' }) + P('M110 170 q22 -14 45 0 t45 0 t45 0 t45 0', { s: C.dusk, w: 4 }) + P('M98 215 q25 -14 50 0 t50 0 t50 0 t50 0', { s: C.dusk, w: 4 }) + P('M120 258 q20 -12 40 0 t40 0 t40 0 t40 0', { s: C.dusk, w: 4 }) + star(55, 70, 8, C.clay) + star(350, 335, 8, C.clay) + P('M330 60 q20 15 0 30 q-20 15 0 30', { s: C.dusk, w: 3 }),
  pluto: () => O(200, 210, 80, { fill: '#EADDD1' }) + P('M200 262 l-40 -38 c-24 -24 4 -60 40 -30 c36 -30 64 6 40 30 z', { s: C.clay, w: 4 }) + O(310, 110, 26, { fill: C.crater, w: 3.5 }) + star(60, 80, 8, C.dusk) + star(80, 330, 7, C.clay) + star(350, 320, 8, C.dusk),
  wheel: () => O(200, 200, 160, { fill: C.moon }) + O(200, 200, 112, { w: 3.5 }) + O(200, 200, 34, { w: 3 }) + Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6 + 0.26, c = Math.cos(a), s = Math.sin(a); return P('M' + (200 + c * 112).toFixed(1) + ' ' + (200 + s * 112).toFixed(1) + ' L' + (200 + c * 160).toFixed(1) + ' ' + (200 + s * 160).toFixed(1), { w: 3 }); }).join('') + O(268, 150, 10, { fill: C.clay, s: C.clay, w: 3 }) + O(140, 250, 10, { fill: C.dusk, s: C.dusk, w: 3 }) + O(230, 280, 7, { fill: C.clay, s: C.clay, w: 3 }) + P('M268 150 L140 250', { s: C.clay, w: 2.5 }) + star(30, 40, 8, C.clay) + star(375, 370, 8, C.dusk),
  vedic: () => '<rect class="f" x="60" y="60" width="280" height="280" fill="' + C.moon + '"/>' + P('M60 60 H340 V340 H60 Z', { w: 5 }) + P('M60 60 L340 340 M340 60 L60 340', { w: 3.5 }) + P('M200 60 L340 200 L200 340 L60 200 Z', { s: C.dusk, w: 4 }) + O(200, 130, 9, { fill: C.clay, s: C.clay, w: 3 }) + O(130, 200, 7, { fill: C.dusk, s: C.dusk, w: 3 }) + star(30, 30, 8, C.clay) + star(372, 372, 8, C.clay),
  calendar: (d) => '<rect class="f" x="80" y="80" width="240" height="250" rx="16" fill="' + C.moon + '"/>' + P('M96 80 H304 Q320 80 320 96 V314 Q320 330 304 330 H96 Q80 330 80 314 V96 Q80 80 96 80 Z', { w: 5 }) + '<rect class="f" x="82" y="82" width="236" height="62" rx="12" fill="#E9C2AE"/>' + P('M80 145 H320', { w: 4 }) + P('M140 60 v40 M260 60 v40', { w: 6 }) + T(200, 113, (d.text || [])[0] || '', 44, 'Fraunces', C.ink) + T(200, 245, (d.text || [])[1] || '', 140, 'Caveat', C.clay) + star(40, 330, 8, C.dusk) + star(360, 60, 8, C.clay),
  degree: (d) => O(200, 200, 150, { fill: C.moon }) + P('M75 245 A130 130 0 0 1 325 245', { s: C.dusk, w: 3.5 }) + Array.from({ length: 13 }, (_, i) => { const c = Math.cos(Math.PI + (i / 12) * Math.PI), s = Math.sin(Math.PI + (i / 12) * Math.PI); return P('M' + (200 + c * 130).toFixed(1) + ' ' + (245 + s * 130).toFixed(1) + ' L' + (200 + c * (i % 3 ? 118 : 108)).toFixed(1) + ' ' + (245 + s * (i % 3 ? 118 : 108)).toFixed(1), { s: C.dusk, w: 3 }); }).join('') + T(200, 225, (d.text || [''])[0], 84, 'Fraunces', C.ink) + star(40, 60, 8, C.clay) + star(365, 345, 8, C.clay),
  glyph: (d) => O(200, 200, 145, { fill: C.moon }) + O(200, 200, 125, { s: C.clay, w: 2.5 }) + T(200, 212, (d.text || [''])[0] + '\\uFE0E', 170, 'Noto Sans Symbols', C.ink) + star(40, 60, 8, C.clay) + star(362, 345, 8, C.dusk),
  pair: (d) => '<g transform="translate(-12 70) scale(.56)">' + ART[d.planets[0]]({}).replace(/<g class="tw".*?<\\/g>/g, '') + '</g><g transform="translate(188 70) scale(.56)">' + ART[d.planets[1]]({}).replace(/<g class="tw".*?<\\/g>/g, '') + '</g>' + P('M95 95 Q200 0 305 95', { s: C.clay, w: 4 }) + star(200, 350, 9, C.clay) + star(30, 40, 7, C.dusk) + star(375, 40, 7, C.dusk),
};
window.ART = ART;

let D = null, lastKey = '';
window.setData = (d) => { D = d; lastKey = ''; document.body.className = d.layout; };
const ease = (k) => 1 - Math.pow(1 - Math.max(0, Math.min(1, k)), 3);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
function build(s) {
  const size = D.layout === 'story' ? 700 : 560;
  const art = document.getElementById('art');
  art.style.width = art.style.height = size + 'px';
  art.style.marginLeft = -size / 2 + 'px';
  art.innerHTML = s.trio ? '' : '<svg width="' + size + '" height="' + size + '" viewBox="0 0 400 400" overflow="visible"><defs><filter id="w" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence id="turb" type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter></defs><g filter="url(#w)">' + ART[s.art.art](s.art) + '</g></svg>';
  document.getElementById('trios').innerHTML = s.trio ? [0, 1, 2].map((i) => '<div class="trio" style="left:' + (60 + i * 340) + 'px;top:640px;transform:rotate(' + [-4, 2, 5][i] + 'deg)">' + (i + 1) + '</div>').join('') : '';
  const hook = (s.hook ?? D.hook ?? '').split('|').filter(Boolean);
  const long = hook.join(' ').length > 30;
  const fs = D.layout === 'story' ? (hook.join(' ').length > 26 ? 84 : 100) : long ? 84 : 98;
  document.getElementById('hook').innerHTML = hook.map((h) => '<span style="font-size:' + fs + 'px">' + esc(h) + '</span>').join('');
  document.getElementById('note').textContent = s.note ?? '';
  document.getElementById('word').textContent = s.word ?? '';
  document.getElementById('title').textContent = s.title ?? '';
  document.getElementById('line').innerHTML = (s.line ?? '').split('|').map((x, i) => '<span class="' + (i ? 'l2' : '') + '">' + esc(x) + '</span>').join('<br>');
}
window.renderAt = (t) => {
  const s = D.scenes.find((x) => t >= x.start && t < x.start + x.dur) ?? D.scenes[D.scenes.length - 1];
  const local = t - s.start;
  const key = D.scenes.indexOf(s) + '';
  if (key !== lastKey) { lastKey = key; build(s); }
  // Hand-drawn "boil": the wobble changes a few times a second, like a drawing on paper.
  const turb = document.getElementById('turb');
  if (turb) turb.setAttribute('seed', String(4 + (Math.floor(t * 5) % 3)));
  const draw = s.flash ? 1 : ease(local / 1.0);
  document.querySelectorAll('#art .d').forEach((el, i, all) => {
    const k = s.flash ? 1 : ease((local - (i / all.length) * 0.5) / 0.7);
    el.style.strokeDasharray = '1'; el.style.strokeDashoffset = (1 - k).toFixed(4);
  });
  const fk = s.flash ? 1 : ease((local - 0.45) / 0.5);
  document.querySelectorAll('#art .f').forEach((el) => (el.style.opacity = fk.toFixed(3)));
  document.querySelectorAll('#art .tw').forEach((el, i) => { const k = 0.8 + 0.25 * Math.sin(t * 3 + i * 1.7); el.style.transform = 'scale(' + (draw * k).toFixed(3) + ')'; });
  const art = document.getElementById('art');
  art.style.transform = 'translateY(' + (6 * Math.sin(t * 1.4)).toFixed(1) + 'px) rotate(' + (0.8 * Math.sin(t * 0.9)).toFixed(2) + 'deg)';
  document.querySelectorAll('.trio').forEach((el, i) => (el.style.marginTop = (8 * Math.sin(t * 2 + i * 2.1)).toFixed(1) + 'px'));
  // Leaving a scene: everything but the headline fades a little before the next drawing starts.
  const out = s.flash || s === D.scenes[D.scenes.length - 1] ? 1 : 1 - ease((local - (s.dur - 0.25)) / 0.25);
  art.style.opacity = out.toFixed(3);
  const first = D.scenes[0] === s || s.hook;
  document.querySelectorAll('#hook span').forEach((el, i) => {
    const k = first ? ease((local - i * 0.18) / 0.5) : 1;
    el.style.opacity = k.toFixed(3); el.style.transform = 'translateY(' + ((1 - k) * 30).toFixed(1) + 'px)';
  });
  const nk = ease((local - 0.15) / 0.5);
  const note = document.getElementById('note');
  note.style.opacity = nk.toFixed(3); note.style.transform = 'rotate(-3deg) translateY(' + ((1 - nk) * 16).toFixed(1) + 'px)';
  const wk = s.flash ? 1 : ease((local - 0.55) / 0.45);
  const word = document.getElementById('word');
  word.style.opacity = (wk * out).toFixed(3); word.style.transform = 'rotate(-3deg) scale(' + (0.9 + 0.1 * wk).toFixed(3) + ')';
  const bk = s.flash ? 1 : ease((local - 0.7) / 0.5);
  const below = document.getElementById('below');
  below.style.opacity = (bk * out).toFixed(3); below.style.transform = 'translateY(' + ((1 - bk) * 24).toFixed(1) + 'px)';
};
</script></body></html>`;

// ---------- timeline ----------
function scene(it, r, extra = {}) {
  const a = (it.art && { art: it.art }) || artFor(it.word);
  const label = a?.label ?? (a ? human(it.word) : human(it.word));
  return { ...extra, art: a ?? subjectArt(r), word: a && a.label !== undefined ? a.label : label, title: it.title ?? '', line: it.line ?? '', hook: it.hook };
}
function timeline(r) {
  const scenes = [];
  let t = 0;
  const add = (s, dur) => { scenes.push({ ...s, start: t, dur }); t += dur; };
  if (r.format === 'pick') {
    add({ trio: true, art: subjectArt(r), line: 'Pick one before you scroll.|The answers are next.', chime: true }, 3.5);
    for (const [i, it] of r.items.entries()) add(scene(it, r, { title: `CARD ${i + 1}${it.title ? ` · ${it.title}` : ''}`, chime: true }), 3.2);
  } else if (r.format === 'pause' || r.format === 'signs') {
    const open = artFor(r.open ?? '') ?? subjectArt(r);
    add({ art: open, word: human(r.open ?? ''), line: r.openLine ?? '', chime: true }, 2.2);
    const each = r.each ?? (r.format === 'signs' ? 0.6 : 0.5);
    const rounds = r.rounds ?? 2;
    for (let k = 0; k < rounds; k++) for (const it of r.items) add({ ...scene(it, r), flash: true }, each);
  } else {
    for (const it of r.items) add({ ...scene(it, r), chime: true }, it.dur ?? 3.2);
  }
  // Scenes formats already end on their own "ask yours" card; the fast formats get one.
  if (r.format !== 'scenes' || !/^ASK/.test(r.items.at(-1)?.word ?? '')) add({ art: { art: 'wheel' }, word: 'your chart', line: r.end ?? 'Ask about your own chart.|Link in bio.', hook: r.endHook, chime: true }, 2.6);
  return { scenes, total: t };
}

// ---------- sound: the composed tracks (music.py) with a soft wooden "tok" instead of the old chimes ----------
const MUSIC_DIR = resolve(dirname(fileURLToPath(import.meta.url)), 'music');
const MUSIC = ['dawn', 'moonlight', 'venus', 'oracle'];
function pickMusic(data) {
  const text = `${data.music ?? ''} ${data.hook ?? ''} ${data.scenes.map((s) => `${s.title} ${s.line}`).join(' ')}`.toLowerCase();
  const byWord = data.music ?? (/venus|love|heart/.test(text) ? 'venus' : /full moon|new moon|moon/.test(text) ? 'moonlight' : null);
  let hash = 0;
  for (const c of String(data.key)) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  const name = byWord ?? MUSIC[hash % MUSIC.length];
  const f = resolve(MUSIC_DIR, `${name}.m4a`);
  return existsSync(f) ? { file: f, offset: (hash % 6) * 8 } : null;
}
function sound(scenes) {
  const toks = scenes.filter((s) => s.chime).map((s) => s.start.toFixed(2))
    .map((T) => `if(gte(t,${T}),0.09*exp(-9*(t-${T}))*(sin(2*PI*523.25*(t-${T}))+0.5*sin(2*PI*784*(t-${T}))),0)`);
  const ticks = scenes.filter((s) => s.flash).map((s) => s.start.toFixed(2))
    .map((T) => `if(gte(t,${T}),0.02*exp(-25*(t-${T}))*sin(2*PI*1046.5*(t-${T})),0)`);
  return [...toks, ...ticks, '0'].join('+');
}

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
await page.setContent(PAGE, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);

/** Cover (reels: the reel's own subject drawn large, for a varied grid) or still (stories: the story, fully drawn). */
async function cover(name, data) {
  const d = data.cover ? { ...data, scenes: [{ art: data.cover, word: '', title: '', line: '', start: 0, dur: 3 }], total: 3 } : data;
  await page.evaluate((x) => window.setData(x), d);
  await page.evaluate((t) => window.renderAt(t), Math.min(d.scenes[0].dur - 0.3, 2.4));
  await page.screenshot({ path: `${outDir}/warm-${name}${data.layout === 'story' ? '' : '-cover'}.jpg`, type: 'jpeg', quality: 92 });
  if (process.env.COVER_ONLY) console.log('cover', name);
}

async function render(name, data) {
  const tmp = resolve(outDir, `.${name}`);
  rmSync(tmp, { recursive: true, force: true });
  mkdirSync(tmp);
  await page.evaluate((d) => window.setData(d), data);
  const frames = Math.round(data.total * FPS);
  if (process.env.COVER_ONLY) return cover(name, data);
  for (let f = 0; f < frames; f++) {
    await page.evaluate((t) => window.renderAt(t), f / FPS);
    await page.screenshot({ path: `${tmp}/${String(f).padStart(5, '0')}.jpg`, type: 'jpeg', quality: 90 });
  }
  const track = pickMusic({ key: name, ...data });
  const fade = `afade=t=in:d=0.6,afade=t=out:st=${Math.max(0, data.total - 0.8).toFixed(2)}:d=0.8`;
  execFileSync('ffmpeg', [
    '-y', '-loglevel', 'error',
    '-framerate', String(FPS), '-i', `${tmp}/%05d.jpg`,
    '-f', 'lavfi', '-i', `aevalsrc=exprs='${sound(data.scenes)}':s=48000:d=${data.total.toFixed(2)}`,
    ...(track ? ['-stream_loop', '-1', '-ss', String(track.offset), '-i', track.file] : ['-f', 'lavfi', '-i', `anullsrc=r=48000:cl=stereo`]),
    '-filter_complex', `[1:a]volume=1.2,aformat=channel_layouts=stereo:sample_rates=48000[fx];[2:a]aresample=48000,volume=0.8[m];[m][fx]amix=inputs=2:normalize=0,${fade}[a]`, '-map', '0:v', '-map', '[a]',
    '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'medium',
    '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-t', data.total.toFixed(2), '-movflags', '+faststart',
    `${outDir}/warm-${name}.mp4`,
  ]);
  rmSync(tmp, { recursive: true, force: true });
  await cover(name, data);
  console.log(data.layout, `warm-${name}`, `${data.total.toFixed(1)}s`);
}

if (mode === 'stories') {
  for (const p of entries) {
    const a = (p.art && { art: p.art }) || subjectArt(p);
    await render(p.date, { layout: 'story', hook: p.title, total: 7, scenes: [{ art: a, note: human(p.kicker).replace(/^(two|three|four|five|six|seven) days\b/, 'in $1 days'), line: p.lines[0], start: 0, dur: 7, chime: true }] });
  }
} else {
  for (const r of entries) {
    const { scenes, total } = timeline(r);
    await render(r.date, { layout: 'reel', hook: r.hook, scenes, total, cover: r.coverArt ? { art: r.coverArt } : subjectArt(r) });
  }
}
await browser.close();
