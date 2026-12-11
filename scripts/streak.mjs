// Builds assets/streak.svg from the public contribution graph (includes private counts when enabled).
import { writeFileSync } from 'node:fs';

const user = process.env.GH_USER || 'Reizoo';
const html = await (await fetch(`https://github.com/users/${user}/contributions`, { headers: { 'User-Agent': 'streak-card' } })).text();

const ids = Object.fromEntries([...html.matchAll(/data-date="([\d-]+)" id="(contribution-day-component-[\d-]+)"/g)].map(m => [m[2], m[1]]));
const counts = {};
for (const m of html.matchAll(/for="(contribution-day-component-[\d-]+)"[^>]*>(\d+|No) contribution/g)) {
  if (ids[m[1]]) counts[ids[m[1]]] = m[2] === 'No' ? 0 : Number(m[2]);
}
const days = Object.entries(counts).sort(([a], [b]) => a.localeCompare(b));
if (days.length < 300) throw new Error(`parsed only ${days.length} days, page format changed?`);

const total = days.reduce((s, [, n]) => s + n, 0);
let cur = 0, curStart = null;
for (let i = days.length - 1; i >= 0; i--) {
  if (days[i][1] > 0) { cur++; curStart = days[i][0]; }
  else if (i !== days.length - 1) break; // today may still be empty
}
let best = 0, run = 0, bestStart = null, bestEnd = null, runStart = null;
for (const [d, n] of days) {
  if (n > 0) { if (!run) runStart = d; run++; if (run > best) { best = run; bestStart = runStart; bestEnd = d; } }
  else run = 0;
}
const fmt = d => d ? new Date(d + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '';
const lastActive = [...days].reverse().find(([, n]) => n > 0)?.[0];
const n = x => x.toLocaleString('en-GB');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="195" viewBox="0 0 495 195" font-family="Segoe UI, Ubuntu, sans-serif">
<rect width="495" height="195" rx="6" fill="#0D1117"/>
<line x1="165" y1="28" x2="165" y2="170" stroke="#30363D"/>
<line x1="330" y1="28" x2="330" y2="170" stroke="#30363D"/>
<g text-anchor="middle">
  <text x="82.5" y="92" fill="#FFFFFF" font-size="28" font-weight="700">${n(total)}</text>
  <text x="82.5" y="130" fill="#C9D1D9" font-size="14">Contributions</text>
  <text x="82.5" y="152" fill="#8B949E" font-size="12">last 12 months</text>
  <circle cx="247.5" cy="71" r="40" fill="none" stroke="#FFFFFF" stroke-width="5"/>
  <text x="247.5" y="81" fill="#FFFFFF" font-size="28" font-weight="700">${cur}</text>
  <text x="247.5" y="138" fill="#C9D1D9" font-size="14" font-weight="700">Current Streak</text>
  <text x="247.5" y="160" fill="#8B949E" font-size="12">${cur ? `${fmt(curStart)} - ${fmt(lastActive)}` : 'resting'}</text>
  <text x="412.5" y="92" fill="#FFFFFF" font-size="28" font-weight="700">${best}</text>
  <text x="412.5" y="130" fill="#C9D1D9" font-size="14">Longest Streak</text>
  <text x="412.5" y="152" fill="#8B949E" font-size="12">${fmt(bestStart)} - ${fmt(bestEnd)}</text>
</g>
</svg>
`;
writeFileSync('assets/streak.svg', svg);
console.log({ total, cur, best });
