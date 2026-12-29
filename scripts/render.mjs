// Renders the 1080x1350 post image for both series.
// Style: bright infographic (sky-blue background, navy title banner with yellow accent,
// icon cards, flat illustration, "Key Takeaway" box and a yellow sticky note).
import { chromium } from 'playwright';
import { visualHtml, VIS_CSS } from './visuals.mjs';

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const accent = (plain, acc) => {
  const i = acc ? plain.indexOf(acc) : -1;
  if (i < 0) return esc(plain);
  return esc(plain.slice(0, i)) + `<em>${esc(acc)}</em>` + esc(plain.slice(i + acc.length));
};

// Simple line icons (24px grid), drawn white inside coloured circles.
const ICONS = {
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  chart: '<line x1="12" y1="20" x2="12" y2="10"/><line x1="18" y1="20" x2="18" y2="4"/><line x1="6" y1="20" x2="6" y2="15"/>',
  check: '<path d="M22 11.1V12a10 10 0 1 1-5.9-9.1"/><polyline points="22 4 12 14 9 11"/>',
  search: '<circle cx="11" cy="11" r="7.5"/><line x1="21" y1="21" x2="16.6" y2="16.6"/>',
  star: '<polygon points="12 2 15.1 8.3 22 9.3 17 14.1 18.2 21 12 17.8 5.8 21 7 14.1 2 9.3 8.9 8.3 12 2"/>',
  users: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9"/><path d="M16 3.1a4 4 0 0 1 0 7.8"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="16"/><line x1="20" y1="12" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  folder: '<path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/>',
  heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
};
const ICON_ORDER = ['target', 'sliders', 'check', 'chart', 'star', 'users', 'search', 'calendar', 'folder', 'heart'];
const COLORS = ['#F2644B', '#1F5C99', '#F5A524', '#17A38A', '#7357D9'];
const icon = (name, color, size = 64) => `<div class="ic" style="width:${size}px;height:${size}px;background:${color}">
  <svg viewBox="0 0 24 24" width="${Math.round(size * .5)}" height="${Math.round(size * .5)}" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg></div>`;
// choose an icon from the words of a point, falling back to a fixed order
const pickIcon = (text, i) => {
  const t = text.toLowerCase();
  if (/\b20\d\d\b/.test(t)) return 'calendar';
  if (/target|goal|decision|focus|start/.test(t)) return 'target';
  if (/chart|trend|dashboard|kpi|graph|bar|number/.test(t)) return 'chart';
  if (/check|valid|fix|review|accur|quality|clean/.test(t)) return 'check';
  if (/find|search|outlier|look|spot/.test(t)) return 'search';
  if (/people|team|staff|call|thank|user|reporter|district/.test(t)) return 'users';
  if (/date|week|month|calendar|deadline|time/.test(t)) return 'calendar';
  if (/file|folder|template|name|archive|sheet/.test(t)) return 'folder';
  if (/setting|rule|range|filter|tool|format/.test(t)) return 'sliders';
  return ICON_ORDER[i % ICON_ORDER.length];
};

// Flat illustration: laptop with a dashboard, magnifier and plant.
const ILLUSTRATION = `<svg viewBox="0 0 360 300" width="100%" height="100%" aria-hidden="true">
  <ellipse cx="180" cy="270" rx="160" ry="16" fill="#C9DDF0"/>
  <rect x="40" y="58" width="250" height="160" rx="14" fill="#1F3B5C"/>
  <rect x="52" y="70" width="226" height="136" rx="6" fill="#F7FBFF"/>
  <rect x="66" y="86" width="90" height="10" rx="5" fill="#C9DDF0"/>
  <rect x="70" y="150" width="20" height="44" rx="4" fill="#1F5C99"/>
  <rect x="98" y="128" width="20" height="66" rx="4" fill="#1F5C99"/>
  <rect x="126" y="140" width="20" height="54" rx="4" fill="#F5A524"/>
  <rect x="154" y="112" width="20" height="82" rx="4" fill="#1F5C99"/>
  <circle cx="232" cy="130" r="30" fill="#C9DDF0"/>
  <path d="M232 130 L232 100 A30 30 0 0 1 259 143 Z" fill="#F2644B"/>
  <path d="M232 130 L259 143 A30 30 0 0 1 214 154 Z" fill="#17A38A"/>
  <polyline points="196 196 214 182 232 188 262 168" fill="none" stroke="#17A38A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M20 218 H310 L296 240 H34 Z" fill="#AFC8E2"/>
  <circle cx="300" cy="84" r="30" fill="none" stroke="#1F3B5C" stroke-width="10"/>
  <circle cx="300" cy="84" r="24" fill="#FFFFFF" opacity=".55"/>
  <line x1="322" y1="106" x2="346" y2="132" stroke="#1F3B5C" stroke-width="12" stroke-linecap="round"/>
  <rect x="316" y="214" width="26" height="34" rx="5" fill="#F2644B"/>
  <path d="M329 214 C318 188 300 190 296 176 C314 178 326 190 329 214 Z" fill="#5FB27A"/>
  <path d="M329 214 C336 186 352 184 356 170 C340 176 332 190 329 214 Z" fill="#3E9B62"/>
</svg>`;

const LEAF = (x, y, r, s, c) => `<svg class="leaf" style="left:${x}px;top:${y}px;transform:rotate(${r}deg) scale(${s})" width="120" height="200" viewBox="0 0 120 200" aria-hidden="true">
  <path d="M60 196 C60 140 60 80 60 6" stroke="${c}" stroke-width="5" fill="none"/>
  <path d="M60 60 C20 50 8 20 14 6 C40 12 58 30 60 60 Z" fill="${c}"/><path d="M60 100 C100 92 114 60 108 44 C80 52 62 72 60 100 Z" fill="${c}"/>
  <path d="M60 140 C20 132 6 102 12 86 C40 94 58 112 60 140 Z" fill="${c}"/></svg>`;

const BASE = `
<link href="https://fonts.googleapis.com/css2?family=Poppins:ital,wght@0,500;0,600;0,700;0,800;1,700;1,800&family=Inter:wght@400;500;600&family=Kalam:wght@700&display=block" rel="stylesheet">
<style>
*{box-sizing:border-box;margin:0}body{margin:0}
:root{--navy:#123B61;--navy2:#1F5C99;--ink:#13243A;--muted:#4A5B70;--sky:#E8F3FC;--card:#F6FAFE;--line:#CFE1F2;--yellow:#FFC83D;--coral:#F2644B}
.c{width:1080px;height:1350px;position:relative;overflow:hidden;padding:56px 60px 46px;display:flex;flex-direction:column;color:var(--ink);font-family:Inter,sans-serif;
  background:radial-gradient(circle at 12% 8%,#FFFFFF 0,rgba(255,255,255,0) 32%),radial-gradient(circle at 92% 60%,#D6E9F8 0,rgba(214,233,248,0) 40%),linear-gradient(170deg,#EEF6FD 0%,#DCEBF8 100%)}
.leaf{position:absolute;opacity:.85;z-index:0}
.c>*:not(.leaf){position:relative;z-index:1}
.series{align-self:center;display:flex;gap:10px;align-items:center;font-family:Poppins;font-weight:700;font-size:20px;letter-spacing:2px;text-transform:uppercase;color:var(--navy2)}
.series i{display:block;width:34px;height:4px;border-radius:2px;background:var(--yellow)}
.banner{margin-top:14px;align-self:stretch;background:var(--navy);border-radius:28px;padding:24px 34px;text-align:center;box-shadow:0 10px 0 rgba(18,59,97,.18);position:relative}
.banner h1{font-family:Poppins;font-weight:800;color:#fff;line-height:1.12;letter-spacing:-.5px;text-wrap:balance}
.banner h1 em{font-style:normal;color:var(--yellow)}
.spark{position:absolute;top:50%;width:46px;height:46px;margin-top:-23px}
.spark.l{left:-40px}.spark.r{right:-40px;transform:scaleX(-1)}
.sub{margin-top:18px;text-align:center;font-family:Poppins;font-style:italic;font-weight:700;font-size:27px;color:var(--ink);line-height:1.25;text-wrap:balance}
.sub u{text-decoration:none;background:linear-gradient(transparent 72%,var(--yellow) 72%,var(--yellow) 90%,transparent 90%)}
.ic{flex:none;border-radius:50%;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 0 rgba(0,0,0,.08)}
.cardx{background:var(--card);border:2px solid var(--line);border-radius:20px}
.take{display:flex;gap:20px;align-items:center;background:#fff;border:2.5px solid var(--navy2);border-radius:24px;padding:20px 24px 20px 20px}
.take .bulb{flex:none;width:78px;height:78px;border-radius:50%;background:#FFF1C7;display:flex;align-items:center;justify-content:center}
.take .lbl{display:inline-block;background:var(--navy);color:var(--yellow);font-family:Poppins;font-weight:800;font-size:22px;padding:5px 16px;border-radius:12px;margin-bottom:8px}
.take p{font-size:24px;line-height:1.35;font-weight:500;color:var(--ink)}
.sticky{background:var(--yellow);padding:16px 24px 18px;transform:rotate(-3deg);box-shadow:0 10px 20px rgba(0,0,0,.14);font-family:Kalam,cursive;font-weight:700;color:#1C2A3D;line-height:1.12;text-align:center;border-radius:6px}
.foot{margin-top:auto;padding-top:14px;display:flex;justify-content:space-between;gap:20px;font-size:17px;color:var(--muted);border-top:2px solid rgba(18,59,97,.15)}
.foot b{color:var(--navy)} .foot span:last-child{white-space:nowrap}
</style>`;

const SPARK = `<svg viewBox="0 0 46 46" aria-hidden="true"><g stroke="#FFC83D" stroke-width="5" stroke-linecap="round"><line x1="24" y1="6" x2="30" y2="16"/><line x1="8" y1="22" x2="20" y2="24"/><line x1="12" y1="38" x2="22" y2="32"/></g></svg>`;
const BULB = `<svg viewBox="0 0 24 24" width="44" height="44" fill="#FFC83D" stroke="#123B61" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V16h5.2v-.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z"/></svg>`;
const decor = () => LEAF(-34, 980, 18, 1.15, '#7DBE8F') + LEAF(950, -30, 200, .9, '#9CCDAA');
const frameTop = (series, h1html, size, sub) => `
  <div class="series"><i></i>${series}<i></i></div>
  <div class="banner"><div class="spark l">${SPARK}</div><div class="spark r">${SPARK}</div><h1 style="font-size:${size}px">${h1html}</h1></div>
  ${sub ? `<div class="sub">${sub}</div>` : ''}`;

function tipVisualHtml(t, meta) {
  const cmp = meta.compact || 0;
  const pts = t.points.slice(0, 4);
  const h1 = (t.headline.length > 52 ? 48 : 54) - cmp * 4;
  return `<!doctype html><meta charset="utf-8">${BASE}<style>${VIS_CSS}
  .vis{margin-top:${26 - cmp * 8}px;background:rgba(255,255,255,.6);border-radius:24px;padding:16px 22px 14px;position:relative}
  .vis .vh{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
  .vis .vh b{font-family:Poppins;font-weight:700;font-size:21px;color:var(--navy)}
  .vis .vh span{background:#FFF1C7;color:#7A5A00;font-size:14px;font-weight:700;letter-spacing:1px;padding:5px 12px;border-radius:999px}
  .grid{margin-top:${18 - cmp * 5}px;display:grid;grid-template-columns:1fr 1fr;gap:${14 - cmp * 3}px}
  .pt{display:flex;gap:14px;align-items:flex-start;padding:${16 - cmp * 3}px 18px}
  .pt b{display:block;font-family:Poppins;font-weight:700;font-size:${22 - cmp * 2}px;color:var(--ink);line-height:1.15}
  .pt span{display:block;font-size:${18 - cmp}px;line-height:1.33;color:var(--muted);margin-top:3px}
  .low{margin-top:${18 - cmp * 5}px;display:grid;grid-template-columns:1fr 290px;gap:22px;align-items:center}
  .take p{font-size:${22 - cmp}px}
  .sticky{font-size:${27 - cmp * 3}px}
  </style>
  <div class="c">${decor()}
    ${frameTop(`Data Tip #${meta.no} · ${esc(t.topic)}`, accent(t.headline, t.accent), h1, '')}
    <div class="vis"><div class="vh"><b>${esc(t.visual.caption || 'How it looks in practice')}</b><span>ILLUSTRATIVE EXAMPLE</span></div><div class="vin">${visualHtml(t.visual)}</div></div>
    <div class="grid">${pts.map((p, i) => `<div class="cardx pt">${icon(pickIcon(p.title + ' ' + p.text, i), COLORS[i % COLORS.length], 50)}<div><b>${esc(p.title)}</b><span>${esc(p.text)}</span></div></div>`).join('')}</div>
    <div class="low">
      <div class="take"><div class="bulb">${BULB}</div><div><div class="lbl">Key Takeaway</div><p>${esc(t.pointer || t.sticky)}</p></div></div>
      <div class="sticky">${esc(t.sticky)}</div>
    </div>
    <div class="foot"><span>Practical tips for health MIS teams in Pakistan</span><span><b>Sarmad Ali</b> · MIS & Data</span></div>
  </div>`;
}

function tipHtml(t, meta) {
  if (t.visual) return tipVisualHtml(t, meta);
  const cmp = meta.compact || 0;
  const pts = t.points.slice(0, 4);
  const h1 = (t.headline.length > 52 ? 50 : 56) - cmp * 4;
  return `<!doctype html><meta charset="utf-8">${BASE}<style>
  .body{margin-top:${30 - cmp * 8}px;display:grid;grid-template-columns:330px 1fr;gap:26px;align-items:stretch;flex:${cmp ? 'none' : 1};max-height:760px}
  .art{display:flex;flex-direction:column;gap:16px}
  .art .pic{background:rgba(255,255,255,.55);border-radius:24px;padding:18px;flex:1;display:flex;align-items:center}
  .art .tag{background:var(--navy);color:#fff;border-radius:20px;padding:18px 20px;text-align:center;font-family:Poppins;font-weight:700;font-size:22px;line-height:1.25}
  .art .tag b{display:block;color:var(--yellow);font-size:15px;letter-spacing:2px;text-transform:uppercase;margin-bottom:6px}
  .rows{display:flex;flex-direction:column;justify-content:space-between;gap:${14 - cmp * 3}px}
  .row{flex:1;display:flex;gap:18px;align-items:center;padding:${18 - cmp * 4}px 20px}
  .row b{display:block;font-family:Poppins;font-weight:700;font-size:${26 - cmp * 2}px;color:var(--ink);line-height:1.15}
  .row span{display:block;font-size:${22 - cmp * 2}px;line-height:1.35;color:var(--muted);margin-top:4px}
  .low{margin-top:${30 - cmp * 8}px;display:grid;grid-template-columns:1fr 300px;gap:22px;align-items:center}
  .sticky{font-size:${30 - cmp * 3}px}
  </style>
  <div class="c">${decor()}
    ${frameTop(`Data Tip #${meta.no} · ${esc(t.topic)}`, accent(t.headline, t.accent), h1, '')}
    <div class="body">
      <div class="art"><div class="pic">${ILLUSTRATION}</div><div class="tag"><b>Topic</b>${esc(t.topic)}</div></div>
      <div class="rows">${pts.map((p, i) => `<div class="cardx row">${icon(pickIcon(p.title + ' ' + p.text, i), COLORS[i % COLORS.length])}<div><b>${esc(p.title)}</b><span>${esc(p.text)}</span></div></div>`).join('')}</div>
    </div>
    <div class="low">
      <div class="take"><div class="bulb">${BULB}</div><div><div class="lbl">Key Takeaway</div><p>${esc(t.pointer || t.sticky)}</p></div></div>
      <div class="sticky">${esc(t.sticky)}</div>
    </div>
    <div class="foot"><span>Practical tips for MIS, data & health programme teams</span><span><b>Sarmad Ali</b> · MIS & Data</span></div>
  </div>`;
}

function researchHtml(b, meta) {
  const cmp = meta.compact || 0;
  const bars = (b.bars || []).slice(0, [5, 4, 3][cmp]);
  const facts = (b.facts || []).slice(0, [3, 2, 2][cmp]);
  const h1 = (b.headline_plain.length > 56 ? 46 : 52) - cmp * 4;
  const max = Math.max(100, ...bars.map(x => x.value));
  const barRows = bars.map((x, i) => `<div class="cardx br">${icon(pickIcon(x.label, i + 1), COLORS[(i + 1) % COLORS.length], 52)}
      <div class="bt"><div class="bl"><b>${esc(x.label)}</b>${x.sub ? `<span>${esc(x.sub)}</span>` : ''}</div>
      <div class="bw"><i style="width:${Math.max(2, x.value / max * 100)}%;background:${COLORS[(i + 1) % COLORS.length]}"></i></div></div>
      <em>${esc(x.value)}%</em></div>`).join('');
  const factRows = facts.map((f, i) => `<div class="cardx fr">${icon(['users', 'chart', 'calendar'][i % 3], COLORS[(i + 3) % COLORS.length], 52)}<div><b>${esc(f.value)}</b><span>${esc(f.label)}</span></div></div>`).join('');
  return `<!doctype html><meta charset="utf-8">${BASE}<style>
  .body{margin-top:${22 - cmp * 6}px;display:grid;grid-template-columns:330px 1fr;gap:24px;align-items:start}
  .left{display:flex;flex-direction:column;gap:16px}
  .stat{background:var(--navy);color:#fff;border-radius:26px;padding:24px 24px 26px;text-align:center}
  .stat .num{font-family:Poppins;font-weight:800;font-size:${b.big_value.length > 6 ? 62 : 82}px;line-height:1;color:var(--yellow);letter-spacing:-1px}
  .stat p{margin-top:12px;font-size:20px;line-height:1.35;color:#E3EEF9}
  .pic{background:rgba(255,255,255,.55);border-radius:24px;padding:12px;height:${[250, 210, 170][cmp]}px}
  .right{display:flex;flex-direction:column;gap:${12 - cmp * 2}px}
  .br{display:grid;grid-template-columns:auto 1fr auto;gap:14px;align-items:center;padding:${14 - cmp * 2}px 18px}
  .bl b{font-family:Poppins;font-weight:700;font-size:${21 - cmp}px;line-height:1.15;display:block}
  .bl span{font-size:16px;color:var(--muted)}
  .bw{margin-top:8px;height:14px;border-radius:7px;background:#DCE8F4;overflow:hidden}.bw i{display:block;height:100%;border-radius:7px}
  .br em{font-style:normal;font-family:Poppins;font-weight:800;font-size:${28 - cmp * 2}px;color:var(--ink)}
  .fr{display:flex;gap:14px;align-items:center;padding:${14 - cmp * 2}px 18px}
  .fr b{display:block;font-family:Poppins;font-weight:800;font-size:${28 - cmp * 2}px;color:var(--navy2);line-height:1.05}
  .fr span{display:block;font-size:18px;line-height:1.3;color:var(--muted)}
  .meta{font-size:17px;color:var(--muted);text-align:center}
  .low{margin-top:${20 - cmp * 5}px;display:grid;grid-template-columns:1fr 330px;gap:22px;align-items:center}
  .sticky{font-size:${b.limitation.length > 110 ? 21 : 24}px;transform:rotate(3deg)}
  .sticky small{display:block;font-size:.8em;opacity:.8;margin-bottom:4px}
  .new{display:inline-block;margin-left:8px;background:var(--coral);color:#fff;border-radius:999px;padding:2px 12px;font-size:16px;letter-spacing:1px}
  </style>
  <div class="c">${decor()}
    ${frameTop(`Research Brief #${meta.no}<span class="new">NEW · ${esc(meta.year)}</span>`, accent(b.headline_plain, b.headline_accent), h1, `<u>${esc(b.topic)}</u>`)}
    <div class="body">
      <div class="left">
        <div class="stat"><div class="num">${esc(b.big_value)}</div><p>${esc(b.big_label)}</p></div>
        <div class="pic">${ILLUSTRATION}</div>
      </div>
      <div class="right">${barRows}${factRows}${cmp < 2 ? `<div class="meta">${esc(b.design)}</div>` : ''}</div>
    </div>
    <div class="low">
      <div class="take"><div class="bulb">${BULB}</div><div><div class="lbl">Key Takeaway</div><p>${esc(b.why)}</p></div></div>
      <div class="sticky"><small>Keep in mind</small>${esc(b.limitation)}</div>
    </div>
    <div class="foot"><span>Source: ${esc(meta.sourceShort)}</span><span><b>Sarmad Ali</b> · MIS & Data</span></div>
  </div>`;
}

export async function renderPng(kind, content, meta, outPath) {
  // layouts shrink step by step until everything fits
  for (let compact = 0; compact <= 2; compact++) {
    const r = await renderOnce(kind, content, { ...meta, compact }, outPath);
    if (!r.overflow) return { ...r, compact };
  }
  return { overflow: true };
}

async function renderOnce(kind, content, meta, outPath) {
  const html = kind === 'research' ? researchHtml(content, meta) : tipHtml(content, meta);
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  // tip visuals: enlarge the mock visual to use the free space above the footer
  await page.evaluate(() => {
    const vin = document.querySelector('.vin'); if (!vin) return;
    const foot = document.querySelector('.foot'); const low = document.querySelector('.low');
    const free = foot.getBoundingClientRect().top - 14 - low.getBoundingClientRect().bottom;
    const h = vin.getBoundingClientRect().height, w = vin.getBoundingClientRect().width;
    if (free <= 0 || h <= 0) return;
    let z = Math.min(1.6, (h + free) / h);
    // shrink the zoom until nothing inside is cut off sideways
    for (; z > 1; z -= 0.04) {
      vin.style.zoom = z; vin.style.width = (w / z) + 'px'; vin.style.margin = '0 auto';
      const fitsV = low.getBoundingClientRect().bottom <= foot.getBoundingClientRect().top - 14;
      const clipped = [vin, ...vin.querySelectorAll('.vwin')].some(e => e.scrollWidth > e.clientWidth + 1);
      if (!clipped && fitsV) break;
    }
    if (z <= 1) { vin.style.zoom = 1; vin.style.width = ''; }
    // spread any space that is still left over the panel and the point cards
    const left = foot.getBoundingClientRect().top - 14 - low.getBoundingClientRect().bottom;
    if (left > 8) {
      const vis = document.querySelector('.vis');
      vis.style.paddingTop = (16 + left * 0.3) + 'px'; vis.style.paddingBottom = (14 + left * 0.3) + 'px';
      document.querySelectorAll('.pt').forEach(e => { e.style.paddingTop = e.style.paddingBottom = (16 + left * 0.08) + 'px'; });
    }
  });
  // layout guard: the last block before the footer must end above it
  const overflow = await page.evaluate(() => {
    const c = document.querySelector('.c'); const foot = document.querySelector('.foot');
    const blocks = [...c.children].filter(e => e !== foot && !e.classList.contains('leaf'));
    const bottom = Math.max(...blocks.map(e => e.getBoundingClientRect().bottom));
    return bottom > foot.getBoundingClientRect().top - 6;
  });
  await page.screenshot({ path: outPath });
  await browser.close();
  return { overflow };
}
