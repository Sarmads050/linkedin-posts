// Topic-specific mock visuals for Data Tips: realistic mini spreadsheets, calendars,
// charts, phone forms and dashboards. All numbers in them are illustrative examples.
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const C = { navy: '#123B61', blue: '#1F5C99', red: '#E0483A', green: '#17A38A', amber: '#F5A524', purple: '#7357D9', grid: '#DCE8F4', muted: '#4A5B70', ink: '#13243A' };

export const VIS_CSS = `
.vwin{background:#fff;border:2px solid #CFE1F2;border-radius:16px;overflow:hidden;box-shadow:0 8px 18px rgba(18,59,97,.08)}
.vbar{display:flex;align-items:center;gap:7px;background:#EEF4FA;padding:9px 14px;border-bottom:1px solid #DCE8F4;font-size:15px;color:${C.muted};font-weight:600}
.vbar i{width:11px;height:11px;border-radius:50%;display:block}
.vbar span{margin-left:8px}
table.vs{border-collapse:collapse;width:100%;font-size:17px;font-family:Inter}
table.vs th{background:${C.navy};color:#fff;font-weight:600;text-align:left;padding:8px 10px;font-size:15px}
table.vs td{border-bottom:1px solid #E6EEF6;border-right:1px solid #F0F4F9;padding:8px 10px;color:${C.ink};white-space:nowrap}
table.vs td.rn,table.vs th.rn{background:#F3F7FB;color:#8A99AA;text-align:center;width:34px;font-weight:500}
table.vs td.bad{background:#FDE4E1;color:#B42318;font-weight:700}
table.vs td.ok{background:#DDF5EE;color:#0B7A5F;font-weight:700}
table.vs td.mask span{display:inline-block;height:14px;width:100%;min-width:70px;background:#2A3544;border-radius:3px;vertical-align:middle}
.vnote{margin-top:10px;font-size:16px;color:${C.muted};text-align:center}
`;

const win = (title, inner) => `<div class="vwin"><div class="vbar"><i style="background:#F2644B"></i><i style="background:#F5A524"></i><i style="background:#17A38A"></i><span>${esc(title)}</span></div>${inner}</div>`;

function sheet(v) {
  const cell = c => {
    const s = String(c);
    if (s.startsWith('!')) return `<td class="bad">${esc(s.slice(1))}</td>`;
    if (s.startsWith('+')) return `<td class="ok">${esc(s.slice(1))}</td>`;
    if (s === '~') return `<td class="mask"><span></span></td>`;
    return `<td>${esc(s)}</td>`;
  };
  const t = `<table class="vs"><tr><th class="rn"></th>${v.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr>
    ${v.rows.map((r, i) => `<tr><td class="rn">${i + 1}</td>${r.map(cell).join('')}</tr>`).join('')}</table>`;
  return win(v.file || 'report.xlsx', t);
}

function calendar(v) {
  const [y, m] = v.ym; const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(); const start = (first + 6) % 7;
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const kinds = { deadline: C.red, remind: C.amber, review: C.blue, holiday: '#9AA8B8' };
  const mark = Object.fromEntries((v.marks || []).map(x => [x.day, x]));
  let cells = ''; for (let i = 0; i < start; i++) cells += '<div></div>';
  for (let d = 1; d <= days; d++) {
    const k = mark[d]; const col = k && kinds[k.kind];
    cells += `<div style="${col ? `background:${col};color:#fff;font-weight:800;` : ''}border-radius:10px;padding:6px 0">${d}</div>`;
  }
  const legend = (v.marks || []).map(x => `<span><i style="background:${kinds[x.kind]}"></i>${esc(x.label)}</span>`).join('');
  return `<div style="display:grid;grid-template-columns:1.2fr 1fr;gap:22px;align-items:center">
    ${win(v.title, `<div style="padding:12px 16px"><div style="display:grid;grid-template-columns:repeat(7,1fr);text-align:center;font-size:14px;color:#8A99AA;font-weight:700;margin-bottom:4px">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(d => `<div>${d}</div>`).join('')}</div>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:17px;color:${C.ink}">${cells}</div></div>`)}
    <div class="vlegend" style="display:flex;flex-direction:column;gap:14px;font-size:20px;font-weight:600;color:${C.ink}">${legend}</div></div>
    <style>.vlegend span{display:flex;align-items:center;gap:12px}.vlegend i{width:22px;height:22px;border-radius:7px;display:block}</style>`;
}

function bars(v) {
  const max = v.max || Math.max(...v.items.map(x => x.value), v.threshold || 0) * 1.1;
  const bad = x => v.badAbove != null ? x.value > v.badAbove : v.badBelow != null ? x.value < v.badBelow : false;
  const pct = v.threshold != null ? v.threshold / max : 0;
  const th = v.threshold != null ? `<div style="position:absolute;top:-8px;bottom:-8px;left:calc(164px + (100% - 258px) * ${pct});border-left:3px dashed ${C.red};z-index:2"><span style="position:absolute;top:-28px;left:-80px;width:160px;text-align:center;font-size:15px;font-weight:700;color:${C.red}">${esc(v.thresholdLabel || '')}</span></div>` : '';
  return win(v.title, `<div style="padding:${v.threshold != null ? 44 : 20}px 24px 18px"><div style="position:relative">${th}
    ${v.items.map((x, i) => `<div style="display:grid;grid-template-columns:150px 1fr 80px;gap:14px;align-items:center;margin-bottom:${i < v.items.length - 1 ? 14 : 0}px">
      <div style="font-size:18px;font-weight:600;color:${C.ink}">${esc(x.label)}</div>
      <div style="height:28px;background:#EEF4FA;border-radius:8px"><div style="height:100%;width:${x.value / max * 100}%;background:${bad(x) ? C.red : (x.color || C.blue)};border-radius:8px"></div></div>
      <div style="font-family:Poppins;font-weight:800;font-size:21px;color:${bad(x) ? C.red : C.ink}">${esc(x.value)}${esc(v.unit || '')}</div></div>`).join('')}
  </div></div>`);
}

function columns(v) {
  const max = v.max || 100; const H = 230;
  return win(v.title, `<div style="padding:22px 26px 14px;position:relative">
    <div style="position:relative;height:${H}px;display:flex;align-items:flex-end;gap:22px;border-bottom:2px solid #CFE1F2">
      ${v.target != null ? `<div style="position:absolute;left:0;right:0;bottom:${v.target / max * H}px;border-top:3px dashed ${C.green}"><span style="position:absolute;right:0;top:-26px;font-size:16px;font-weight:700;color:${C.green}">Target ${v.target}${esc(v.unit || '')}</span></div>` : ''}
      ${v.items.map(x => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%">
        <div style="font-family:Poppins;font-weight:800;font-size:18px;color:${C.ink};margin-bottom:4px">${esc(x.value)}${esc(v.unit || '')}</div>
        <div style="width:100%;height:${x.value / max * H * 0.86}px;background:${x.color || C.blue};border-radius:8px 8px 0 0"></div></div>`).join('')}
    </div>
    <div style="display:flex;gap:22px;margin-top:8px">${v.items.map(x => `<div style="flex:1;text-align:center;font-size:16px;color:${C.muted};font-weight:600">${esc(x.label)}</div>`).join('')}</div>
  </div>`);
}

function phone(v) {
  const lines = Array.from({ length: 9 }, (_, i) => `<div style="height:10px;margin:9px 0;border-radius:4px;background:linear-gradient(90deg,#8B8170 ${20 + (i * 37) % 50}%,transparent 0) ;opacity:.55;filter:blur(1.2px)"></div>`).join('');
  return `<div style="display:grid;grid-template-columns:1fr 70px 1fr;align-items:center;gap:6px">
    <div style="text-align:center"><div style="font-family:Poppins;font-weight:700;font-size:18px;color:${C.red};margin-bottom:10px">BEFORE · photo on WhatsApp</div>
      <div style="transform:rotate(-4deg);background:#F4EBD6;border:8px solid #fff;box-shadow:0 8px 18px rgba(0,0,0,.18);padding:14px 16px;border-radius:6px;height:250px;position:relative">
        <div style="height:2px;background:#C9B89A;margin-bottom:6px"></div>${lines}
        <div style="position:absolute;right:10px;bottom:8px;font-size:13px;color:#8B8170">IMG_2041.jpg</div></div></div>
    <div style="font-size:46px;color:${C.navy};text-align:center;font-weight:800">→</div>
    <div style="text-align:center"><div style="font-family:Poppins;font-weight:700;font-size:18px;color:${C.green};margin-bottom:10px">AFTER · simple online form</div>
      <div style="margin:0 auto;width:230px;background:${C.navy};border-radius:28px;padding:12px 10px">
        <div style="background:#fff;border-radius:18px;padding:12px 12px 14px;text-align:left">
          <div style="font-family:Poppins;font-weight:700;font-size:15px;color:${C.navy};margin-bottom:8px">${esc(v.title)}</div>
          ${v.fields.map(f => `<div style="font-size:12px;color:${C.muted};margin-top:6px">${esc(f.label)}</div><div style="border:1.5px solid ${f.error ? C.red : '#CFE1F2'};border-radius:7px;padding:5px 8px;font-size:14px;color:${C.ink};display:flex;justify-content:space-between">${esc(f.value)}<b style="color:${f.error ? C.red : C.green}">${f.error ? '!' : '✓'}</b></div>${f.error ? `<div style="font-size:11px;color:${C.red};margin-top:2px">${esc(f.error)}</div>` : ''}`).join('')}
          <div style="margin-top:10px;background:${C.green};color:#fff;text-align:center;border-radius:8px;padding:6px;font-weight:700;font-size:14px">Submit</div>
        </div></div></div></div>`;
}

function summary(v) {
  return `<div style="display:grid;grid-template-columns:1fr 60px 1.15fr;align-items:center;gap:6px">
    ${sheet({ file: v.file, cols: v.cols, rows: v.rows })}
    <div style="font-size:46px;color:${C.navy};text-align:center;font-weight:800">→</div>
    <div style="background:${C.navy};border-radius:18px;padding:18px 20px;color:#fff">
      <div style="font-family:Poppins;font-weight:800;color:#FFC83D;font-size:17px;letter-spacing:1px;margin-bottom:10px">ONE-MINUTE SUMMARY</div>
      ${v.lines.map(([k, t]) => `<div style="margin-bottom:9px;font-size:17px;line-height:1.35"><b style="color:#FFC83D">${esc(k)}:</b> ${esc(t)}</div>`).join('')}
    </div></div>`;
}

function dashboard(v) {
  const max = Math.max(...v.bars.map(b => b.value)) * 1.1;
  return win(v.title, `<div style="padding:16px 18px;display:grid;grid-template-columns:repeat(${v.kpis.length},1fr);gap:12px">
    ${v.kpis.map(k => `<div style="background:#F3F8FD;border-radius:12px;padding:12px 14px"><div style="font-size:14px;color:${C.muted};font-weight:600">${esc(k.label)}</div><div style="font-family:Poppins;font-weight:800;font-size:30px;color:${k.color || C.navy}">${esc(k.value)}</div><div style="font-size:13px;color:${k.trendColor || C.green};font-weight:700">${esc(k.trend || '')}</div></div>`).join('')}
    </div>
    <div style="padding:0 18px 16px"><div style="font-size:15px;font-weight:700;color:${C.ink};margin-bottom:8px">${esc(v.chartTitle)}</div>
    <div style="display:flex;align-items:flex-end;gap:14px;height:120px;border-bottom:2px solid #CFE1F2">${v.bars.map((b, i) => `<div style="flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center"><div style="font-family:Poppins;font-weight:800;font-size:15px;color:${C.ink}">${esc(b.value)}${esc(v.unit || '')}</div><div style="width:100%;height:${b.value / max * 82}%;background:${[C.blue, C.green, C.amber, C.purple, C.red][i % 5]};border-radius:6px 6px 0 0"></div></div>`).join('')}</div>
    <div style="display:flex;gap:14px;margin-top:5px">${v.bars.map(b => `<div style="flex:1;text-align:center;font-size:13px;color:${C.muted}">${esc(b.label)}</div>`).join('')}</div></div>`);
}

function merge(v) {
  return `<div style="display:grid;grid-template-columns:1.1fr 80px 1fr;align-items:center;gap:8px">
    <div style="display:flex;flex-direction:column;gap:12px">${v.variants.map(n => `<div style="background:#FDE4E1;border:2px solid #F5B5AD;color:#B42318;border-radius:12px;padding:12px 16px;font-size:20px;font-weight:600;font-family:Inter">"${esc(n)}"</div>`).join('')}
      <div style="font-size:15px;color:${C.muted};text-align:center">${esc(v.leftNote)}</div></div>
    <div style="font-size:52px;color:${C.navy};text-align:center;font-weight:800">→</div>
    <div style="background:#DDF5EE;border:2px solid #8ED9C4;border-radius:16px;padding:18px 18px;text-align:center">
      <div style="font-size:14px;color:#0B7A5F;font-weight:700;letter-spacing:1px">FACILITY CODE</div>
      <div style="font-family:Poppins;font-weight:800;font-size:28px;color:${C.navy};margin:6px 0;white-space:nowrap">${esc(v.code)}</div>
      <div style="font-size:19px;color:${C.ink};font-weight:600">${esc(v.name)}</div>
      <div style="font-size:15px;color:${C.muted};margin-top:4px">${esc(v.meta)}</div></div></div>`;
}

function stacked(v) {
  const cols = [C.green, C.red, '#4A5B70', C.amber];
  return win(v.title, `<div style="padding:18px 22px">
    ${v.rows.map(r => { const tot = r.values.reduce((a, b) => a + b, 0); return `<div style="display:grid;grid-template-columns:110px 1fr;gap:14px;align-items:center;margin-bottom:12px">
      <div style="font-size:18px;font-weight:600;color:${C.ink}">${esc(r.label)}</div>
      <div style="display:flex;height:34px;border-radius:8px;overflow:hidden">${r.values.map((x, i) => `<div style="width:${x / tot * 100}%;background:${cols[i]};color:#fff;font-size:14px;font-weight:700;display:flex;align-items:center;justify-content:center">${x / tot >= .08 ? Math.round(x / tot * 100) + '%' : ''}</div>`).join('')}</div></div>`; }).join('')}
    <div style="display:flex;gap:18px;justify-content:center;margin-top:6px;font-size:15px;color:${C.muted};font-weight:600">${v.legend.map((l, i) => `<span style="display:flex;align-items:center;gap:6px"><i style="width:14px;height:14px;border-radius:4px;background:${cols[i]};display:block"></i>${esc(l)}</span>`).join('')}</div>
  </div>`);
}

const KINDS = { sheet, calendar, bars, columns, phone, summary, dashboard, merge, stacked };
export function visualHtml(v) {
  if (!v || !KINDS[v.type]) return '';
  return KINDS[v.type](v) + (v.note ? `<div class="vnote">${esc(v.note)}</div>` : '');
}
