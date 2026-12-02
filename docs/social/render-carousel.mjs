// Instagram carousel ad slides in the warm "paper and line drawing" look (Dec 2026).
// Usage: node docs/social/render-carousel.mjs <slides.json> <outDir>
// Each slide: { file, note, title, lines[], art: "sun"|"moon"|"rising"|"sky"|"ask" }. Renders 1080×1350 JPGs.
import { readFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const [file, outDir] = process.argv.slice(2);
const slides = JSON.parse(readFileSync(file, 'utf8'));
mkdirSync(outDir, { recursive: true });
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const C = { paper: '#F4ECDF', ink: '#2A2630', soft: '#6B5F57', clay: '#C2603A', dusk: '#3E4E78', moon: '#FBF6EC', fill: '#EBE1CF' };
const FONTS = `<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Caveat:wght@500;600&family=DM+Sans:wght@400;500&display=block" rel="stylesheet">`;
const wrap = (s, body) => `<svg width="${s}" height="${s}" viewBox="0 0 400 400">
  <defs><filter id="w"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="7"/></filter></defs>
  <g filter="url(#w)" fill="none" stroke="${C.ink}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
const spark = (x, y, r, c) => `<path d="M${x - r} ${y} l${2 * r} 0 M${x} ${y - r} l0 ${2 * r}" stroke="${c}" stroke-width="3"/>`;
const rays = (cx, cy, r1, r2, n, from = 0, to = 360) => Array.from({ length: n }, (_, i) => {
  const a = ((from + (to - from) * (n === 1 ? 0 : i / (n - 1))) * Math.PI) / 180;
  return `M${(cx + r1 * Math.cos(a)).toFixed(1)} ${(cy + r1 * Math.sin(a)).toFixed(1)} L${(cx + r2 * Math.cos(a)).toFixed(1)} ${(cy + r2 * Math.sin(a)).toFixed(1)}`;
}).join(' ');

const ART = {
  sun: (s) => wrap(s, `<circle cx="200" cy="200" r="88" fill="${C.moon}"/>
    <path d="${rays(200, 200, 112, 160, 12, 0, 330)}" stroke="${C.clay}"/>
    <path d="M168 190 q10 -10 20 0 M212 190 q10 -10 20 0 M175 228 q25 22 50 0" stroke-width="3.5"/>
    ${spark(50, 60, 9, C.dusk)}${spark(352, 345, 8, C.dusk)}`),
  moon: (s) => wrap(s, `<path d="M235 70 A135 135 0 1 0 330 270 A110 110 0 1 1 235 70 Z" fill="${C.moon}"/>
    <circle cx="150" cy="250" r="14" fill="${C.fill}" stroke-width="3"/><circle cx="125" cy="180" r="9" fill="${C.fill}" stroke-width="3"/>
    ${spark(320, 90, 10, C.clay)}${spark(355, 160, 6, C.dusk)}${spark(60, 345, 8, C.dusk)}`),
  rising: (s) => wrap(s, `<path d="M200 270 m-90 0 a90 90 0 0 1 180 0" fill="${C.moon}"/>
    <path d="${rays(200, 270, 112, 150, 7, 190, 350)}" stroke="${C.clay}"/>
    <path d="M30 270 L370 270" stroke-width="4.5"/>
    <path d="M70 305 q40 -10 80 0 M190 320 q50 -10 100 0 M110 345 q40 -8 70 0" stroke="${C.dusk}" stroke-width="3"/>
    <path d="M200 105 l0 -45 M185 75 l15 -15 l15 15" stroke="${C.dusk}" stroke-width="3"/>`),
  sky: (s) => wrap(s, `<ellipse cx="200" cy="210" rx="165" ry="70" stroke="${C.dusk}" stroke-width="3" stroke-dasharray="2 14"/>
    <ellipse cx="200" cy="210" rx="105" ry="44" stroke="${C.dusk}" stroke-width="3" stroke-dasharray="2 12"/>
    <circle cx="200" cy="210" r="34" fill="${C.moon}"/><circle cx="200" cy="210" r="5" fill="${C.ink}"/>
    <circle cx="300" cy="182" r="14" fill="${C.clay}" stroke="${C.ink}"/>
    <circle cx="82" cy="250" r="22" fill="${C.moon}"/><path d="M50 258 q32 -24 66 -14" stroke-width="3"/>
    <circle cx="140" cy="178" r="9" fill="${C.fill}"/>
    ${spark(70, 80, 9, C.clay)}${spark(330, 70, 7, C.dusk)}${spark(250, 340, 8, C.clay)}${spark(120, 340, 6, C.dusk)}`),
  ask: (s) => wrap(s, `<path d="M70 90 h260 q25 0 25 25 v130 q0 25 -25 25 h-150 l-60 50 l10 -50 h-60 q-25 0 -25 -25 v-130 q0 -25 25 -25 z" fill="${C.moon}"/>
    <path d="M110 140 h170 M110 180 h140 M110 220 h90" stroke="${C.dusk}" stroke-width="3.5"/>
    <path d="M300 235 q0 -16 12 -16 q12 0 12 12 q0 8 -12 14 v8 M312 268 l0 1" stroke="${C.clay}" stroke-width="4"/>
    ${spark(360, 60, 9, C.clay)}${spark(50, 330, 8, C.dusk)}`),
};

const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
for (const [idx, p] of slides.entries()) {
  const W = 1080, H = 1350;
  const dots = slides.map((_, i) => `<span style="display:inline-block;width:14px;height:14px;border-radius:50%;margin:0 7px;${i === idx ? `background:${C.clay}` : `border:2px solid ${C.soft};box-sizing:border-box`}"></span>`).join('');
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(`<html><head>${FONTS}</head>
<body style="margin:0;width:${W}px;height:${H}px;overflow:hidden;background:${C.paper};color:${C.ink};font-family:'DM Sans',sans-serif;position:relative">
<div style="position:absolute;inset:0;opacity:.35;background-image:radial-gradient(#00000014 1px,transparent 1px);background-size:6px 6px"></div>
<div style="position:absolute;left:80px;top:64px;font-family:'DM Sans';font-weight:500;letter-spacing:.18em;font-size:26px;color:${C.soft}">0${idx + 1} / 0${slides.length}</div>
<div style="position:absolute;left:0;right:0;top:120px;text-align:center">
  <div style="font-family:Caveat,cursive;font-size:56px;color:${C.clay};transform:rotate(-3deg)">${esc(p.note)}</div>
  <div style="margin-top:6px">${ART[p.art](480)}</div>
  <div style="margin:20px 80px 0;font-family:Fraunces,serif;font-weight:600;font-size:96px;line-height:1.02;letter-spacing:-.01em">${esc(p.title)}</div>
  ${p.lines.map((l, i) => `<p style="margin:${i ? 16 : 28}px 100px 0;font-size:38px;line-height:1.38;color:${i ? C.dusk : C.soft}">${esc(l)}</p>`).join('')}
</div>
<div style="position:absolute;left:0;right:0;bottom:118px;text-align:center">${dots}</div>
<div style="position:absolute;left:0;right:0;bottom:50px;text-align:center;font-family:Fraunces,serif;font-size:30px;color:${C.soft}">within <span style="color:${C.clay}">·</span> withinoracle.app</div>
</body></html>`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${outDir}/${p.file}.jpg`, type: 'jpeg', quality: 92 });
  await page.close();
  console.log('rendered', p.file);
}
await browser.close();
