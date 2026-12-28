/* ---------- Kontoverlauf, Monatsvergleich, Tagesverlauf (Entwurf 2.00.00) ----------
   - Handy-Startseite: kleinere Kontokacheln (4 pro Reihe), vorne «Verfügbar» und «Reserve». Antippen öffnet den Verlauf.
   - Ansicht «Kontoverlauf» (CUSTOM_V.kverlauf):
       Standard ein Monat, Tag für Tag, mit Vormonat und gleichem Monat im Vorjahr als Vergleichslinien.
       Weitere Zeiträume: 3 Monate, 6 Monate, 1 Jahr, alles.
       Tag antippen → Tagesverlauf nach Stunden (Uhrzeit aus der Bankdatei; ohne Uhrzeit ab 0 Uhr).
       Ausgaben im Griff: bis heute gegenüber Vormonat und Vorjahr am gleichen Tag, Ø pro Tag, Hochrechnung,
       Kategorien mit der grössten Veränderung, grösste Ausgaben.
       Monatsverlauf (Zu-/Abflüsse, Stand Monatsende), letzte Buchungen.
   - «Verfügbar» = Konten, die in der Statistik zählen; «Reserve» = alle ausser Säule 3a (siehe 98summen.js). Beide in CHF; Umbuchungen zwischen ihnen zählen nicht als Ausgabe.
   Rechnet nach denselben Regeln wie die App (mit eingetragenem Stand wie balAt, sonst Startwert + Buchungen ab Startmonat). */
const KV_PER = [['mon', 'Monat'], ['90', '3 Monate'], ['182', '6 Monate'], ['365', '1 Jahr'], ['all', 'Alles']];
const kvDim = ym => new Date(+ym.slice(0, 4), +ym.slice(5, 7), 0).getDate();
const kvYmAdd = (ym, n) => { const d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
const kvSign = v => (v < 0 ? '−' : '+') + chf0(Math.abs(v));
function kvAccs(id){ if(id === 'res' && typeof reserveAccs === 'function') return reserveAccs();
  if(typeof isL3 === 'function' && !l3Vis() && D.accounts.some(a => a.id === id && isL3(a))) return [];   // gebundene Konten nur unter Analyse › Gesamtvermögen
  if(id === 'all' && typeof availAccs === 'function') return availAccs(); return id === 'all' ? D.accounts.filter(a => !a.archived && inStats(a)) : D.accounts.filter(a => a.id === id); }
// Umrechnung in CHF – unabhängig vom Statistik-Schalter (sonst wäre ein ausgeschaltetes Konto im Verlauf immer 0)
function kvRate(a){ try{ const r = fxRate(accCur(a)); return r == null ? 0 : +r; }catch(e){ return 1; } }
function kvDelta(t, a){ const id = a.id; if(t.imp) return t.bacc === id ? (+t.sa || 0) : 0;
  if(isTr(t)){ const v = Math.abs(+t.ta || +t.a || 0); return (t.toAcc === id ? v : 0) - (t.acc === id ? v : 0); }
  return t.acc === id ? (+sv(t) || 0) : 0; }
function kvDeltaFn(a){ const src = balSrc(a.id); if(src) return t => txDelta(t, a.id, src);
  const from = (a.startYm || '0000-00') + '-01'; return t => t.d >= from ? kvDelta(t, a) : 0; }
// Ab wann ist der Stand durch Bankdateien belegt? Davor ist er aus alten Einträgen zurückgerechnet, also nur geschätzt.
const kvFrom = accs => accs.reduce((m, a) => { const f = D.buch?.[a.id]?.from || ''; return f > m ? f : m; }, '');
function kvNow(a){ const bn = (typeof balNow === 'function' && balSrc(a.id)) ? balNow(a.id) : null; return bn != null ? +bn : (+accValRaw(a) || 0); }
// Stand am Ende jedes Tages von..bis (Summe der Konten, in CHF)
function kvDaily(accs, from, to){
  const today = todayIso(), end = to < today ? to : today, out = new Map(); if(end < from) return out;
  for(const a of accs){ const f = kvDeltaFn(a), k = kvRate(a), by = new Map(); let cur = kvNow(a);
    for(const t of txKonto(a.id)){ if(!t.d || t.d > today || t.d < from) continue; const x = f(t); if(x) by.set(t.d, (by.get(t.d) || 0) + x); }
    for(let d = today; d >= from; d = dAdd(d, -1)){ if(d <= end) out.set(d, (out.get(d) || 0) + cur * k); const x = by.get(d); if(x) cur -= x; } }
  for(const [d, v] of out) out.set(d, Math.round(v * 100) / 100); return out; }
// Ausgaben (ohne Umbuchungen) mit Kategorie
function kvSpend(accs, from, to){ const ids = new Set(accs.map(a => a.id)), L = [];
  for(const a of accs){ const f = kvDeltaFn(a), k = kvRate(a);
    for(const t of txKonto(a.id)){ if(!t.d || t.d < from || t.d > to) continue; if(isTr(t) && (accs.length === 1 || (ids.has(t.acc) && ids.has(t.toAcc)))) continue;
      const x = f(t) * k; if(x < 0) L.push({ t, v: -x }); } }
  return L; }
function kvFlows(accs, from, to){ const ids = new Set(accs.map(a => a.id)), m = new Map();
  for(const a of accs){ const f = kvDeltaFn(a), k = kvRate(a);
    for(const t of txKonto(a.id)){ if(!t.d || t.d < from || t.d > to) continue; if(accs.length > 1 && isTr(t) && ids.has(t.acc) && ids.has(t.toAcc)) continue;
      const x = f(t) * k; if(!x) continue; const ym = t.d.slice(0, 7), e = m.get(ym) || { ein: 0, aus: 0 }; if(x > 0) e.ein += x; else e.aus -= x; m.set(ym, e); } }
  return m; }
function kvTicks(lo, hi){ const span = hi - lo || 1, step = Math.pow(10, Math.floor(Math.log10(span / 3))), m = [1, 2, 2.5, 5, 10].find(x => span / (x * step) <= 5) * step;
  const out = []; for(let v = Math.ceil(lo / m) * m; v <= hi + 1e-9; v += m) out.push(Math.round(v * 100) / 100); return out; }
/* Liniendiagramm: labels[], lines[{name, cls, v:[zahl|null]}], keys[] (zum Antippen), tips[] */
function kvChart({ labels, lines, keys, tips, step, aria, free, dots }){
  const W = Math.round(Math.min(760, Math.max(300, (document.querySelector('main')?.clientWidth || innerWidth) - 60))), H = W < 500 ? 210 : 250, pad = { l: 54, r: 10, t: 14, b: 26 };
  const vals = lines.flatMap(l => l.v.filter(v => v != null)); if(vals.length < 2) return '<p class="muted small">Zu wenig Daten für einen Verlauf.</p>';
  let lo = free ? Math.min(...vals) : Math.min(0, ...vals), hi = Math.max(...vals); if(hi - lo < 1){ hi += 50; lo -= 50; } const pv = (hi - lo) * (free ? .15 : .06); hi += pv; if(lo < 0 || free) lo -= pv;
  const n = labels.length, sx = i => pad.l + (n < 2 ? 0 : i * (W - pad.l - pad.r) / (n - 1)), sy = v => pad.t + (hi - v) / (hi - lo) * (H - pad.t - pad.b);
  const path = v => { let d = '', on = false; v.forEach((y, i) => { if(y == null){ on = false; return; }
      if(step && on) d += ' H' + sx(i).toFixed(1) + ' V' + sy(y).toFixed(1); else d += (on ? ' L' : ' M') + sx(i).toFixed(1) + ' ' + sy(y).toFixed(1); on = true; }); return d; };
  const every = Math.max(1, Math.round(n / (W < 500 ? 5 : 8))), xl = []; for(let i = 0; i < n; i += every) xl.push(i);
  const main = lines[0], lastI = main.v.reduce((m, v, i) => v != null ? i : m, -1), firstI = main.v.findIndex(v => v != null);
  const area = lastI > firstI ? path(main.v) + ` V${sy(Math.max(lo, 0)).toFixed(1)} H${sx(firstI).toFixed(1)} Z` : '';
  return `<div class="kvchart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(aria || 'Verlauf')}" data-n="${n}" data-l="${pad.l}" data-w="${W - pad.l - pad.r}" data-tips='${esc(JSON.stringify(tips))}' data-keys='${esc(JSON.stringify(keys || []))}'>
    ${kvTicks(lo, hi).map(v => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${sy(v).toFixed(1)}" y2="${sy(v).toFixed(1)}" class="${v === 0 ? 'z' : 'g'}"/><text x="${pad.l - 7}" y="${(sy(v) + 4).toFixed(1)}" text-anchor="end">${chf0(v)}</text>`).join('')}
    ${xl.map((i, k) => `<text x="${sx(i).toFixed(1)}" y="${H - 6}" text-anchor="${k === 0 ? 'start' : 'middle'}">${esc(labels[i])}</text>`).join('')}
    ${area ? `<path d="${area}" class="a"/>` : ''}${lines.slice(1).map(l => `<path d="${path(l.v)}" class="l ${l.cls}"/>`).join('')}<path d="${path(main.v)}" class="l"/>${dots && n <= 100 ? lines.filter(l => !l.cls || l.cls === 'est').map(l => l.v.map((v, i) => v == null ? '' : `<circle class="dp" cx="${sx(i).toFixed(1)}" cy="${sy(v).toFixed(1)}" r="${n > 45 ? 1.8 : 2.6}"/>`).join('')).join('') : ''}
    ${lastI >= 0 ? `<circle cx="${sx(lastI).toFixed(1)}" cy="${sy(main.v[lastI]).toFixed(1)}" r="4" class="end"/>` : ''}
    <line class="hx" x1="0" x2="0" y1="${pad.t}" y2="${H - pad.b}" visibility="hidden"/>
    <rect class="hit" x="${pad.l}" y="0" width="${W - pad.l - pad.r}" height="${H - pad.b}"/></svg><div class="kvtip" hidden></div></div>
    ${lines.length > 1 ? `<div class="kvleg">${lines.map(l => `<span><i class="ln ${l.cls || 'cur'}"></i>${esc(l.name)}</span>`).join('')}</div>` : ''}`;
}
function kvBars(rows){
  if(!rows.length) return '';
  const max = Math.max(1, ...rows.map(r => Math.max(r.ein, r.aus)));
  return `<div class="kvbars" role="img" aria-label="Zuflüsse und Abflüsse pro Monat">${rows.map(r => `<div class="kvm" title="${esc(ymLabel(r.ym))}: Zuflüsse ${chf0(r.ein)}, Abflüsse ${chf0(r.aus)}">
    <div class="kvb"><i class="in" style="height:${(r.ein / max * 100).toFixed(1)}%"></i><i class="out" style="height:${(r.aus / max * 100).toFixed(1)}%"></i></div>
    <span>${esc(ymLabel(r.ym).slice(0, 3))}</span></div>`).join('')}</div>
    <div class="kvleg"><span><i class="in"></i>Zuflüsse</span><span><i class="out"></i>Abflüsse</span></div>`;
}
const kvTxName = t => t.pe || t.n || (typeof catName === 'function' ? catName(t.c) : '') || 'Buchung';
/* Tagesverlauf nach Stunden */
function kvDayCard(accs, day){
  const yd = dAdd(day, -1), prev = kvDaily(accs, yd, yd).get(yd), endV = kvDaily(accs, day, day).get(day);
  if(prev == null || endV == null) return '';
  const ids = new Set(accs.map(a => a.id)), rows = [];
  for(const a of accs){ const f = kvDeltaFn(a), k = kvRate(a); for(const t of txKonto(a.id)){ if(t.d !== day) continue; if(accs.length > 1 && isTr(t) && ids.has(t.acc) && ids.has(t.toAcc)) continue; const x = f(t) * k; if(x) rows.push({ t, x, tm: t.tm || '' }); } }
  rows.sort((p, q) => (p.tm || '00') < (q.tm || '00') ? -1 : 1);
  const hours = Array.from({ length: 25 }, (_, h) => h), v = hours.map(h => { let s = prev; for(const r of rows){ const hh = r.tm ? +r.tm.slice(0, 2) + (+r.tm.slice(3, 5)) / 60 : 0; if(hh <= h) s += r.x; } return Math.round(s * 100) / 100; });
  const noTm = rows.filter(r => !r.tm).length, lbl = new Date(day + 'T12:00').toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long' });
  return `<div class="card kvday"><div class="row"><h3 class="sp">Tagesverlauf ${esc(lbl)}</h3><button class="btn sm" data-act="kvday" data-d="">Schliessen</button></div>
    ${kvChart({ labels: hours.map(h => h + ' h'), lines: [{ name: 'Stand', v }], tips: hours.map((h, i) => `${String(h).padStart(2, '0')}:00 · CHF ${chf(v[i])}`), step: true, free: true, aria: 'Stand im Tagesverlauf nach Stunden' })}
    <div class="kvstat"><div><span class="small muted">Stand am Vorabend</span><b class="num">${chf0(prev)}</b></div><div><span class="small muted">Stand am Abend</span><b class="num">${chf0(endV)}</b></div><div><span class="small muted">Veränderung</span><b class="num ${endV - prev >= 0 ? 'pos' : 'neg'}">${kvSign(endV - prev)}</b></div></div>
    ${rows.length ? rows.map(r => `<div class="row kvtx" data-act="edittx" data-id="${esc(r.t.id)}"><span class="kvtm num">${r.tm ? esc(r.tm.slice(0, 5)) : '–'}</span><span class="sp">${esc(kvTxName(r.t))}</span><b class="num ${r.x >= 0 ? 'pos' : 'neg'}">${r.x >= 0 ? '+' : '−'}${chf(Math.abs(r.x))}</b></div>`).join('') : '<p class="muted small">Keine Buchungen an diesem Tag.</p>'}
    ${noTm ? `<p class="small muted">${noTm} ${noTm > 1 ? 'Buchungen haben' : 'Buchung hat'} keine Uhrzeit und ${noTm > 1 ? 'zählen' : 'zählt'} ab 0 Uhr. Uhrzeiten kommen aus Bankdateien, die eine Zeit enthalten.</p>` : ''}</div>`;
}
/* Ausgaben im Griff */
function kvSpendCard(accs, ym){
  const today = todayIso(), isCur = ym === today.slice(0, 7), dim = kvDim(ym), day = isCur ? +today.slice(8, 10) : dim;
  const pm = kvYmAdd(ym, -1), py = kvYmAdd(ym, -12), upTo = (m, d) => m + '-' + String(Math.min(d, kvDim(m))).padStart(2, '0'), sum = L => L.reduce((s, x) => s + x.v, 0);
  const cur = kvSpend(accs, ym + '-01', upTo(ym, day)), prv = kvSpend(accs, pm + '-01', upTo(pm, day)), yr = kvSpend(accs, py + '-01', upTo(py, day)), prvAll = sum(kvSpend(accs, pm + '-01', upTo(pm, 31)));
  const c = sum(cur), p = sum(prv), y = sum(yr), avg = c / Math.max(1, day), proj = isCur ? c + Math.max(0, prvAll - p) : c;   // Rest des Monats wie im Vormonat
  const cmp = (a, b) => b ? `<span class="small ${a > b ? 'neg' : 'pos'}">${a > b ? '▲' : '▼'} ${Math.abs(Math.round((a - b) / b * 100))} %</span>` : '<span class="small muted">keine Daten</span>';
  const byCat = L => { const m = new Map(); for(const x of L){ const k = x.t.c || '_offen'; m.set(k, (m.get(k) || 0) + x.v); } return m; };
  const cc = byCat(cur), cp = byCat(prv), cats = [...new Set([...cc.keys(), ...cp.keys()])].map(k => ({ n: typeof catName === 'function' ? catName(k) : k, a: cc.get(k) || 0, b: cp.get(k) || 0 }))
    .map(x => ({ ...x, d: x.a - x.b })).filter(x => Math.abs(x.d) >= 1).sort((p1, q) => Math.abs(q.d) - Math.abs(p1.d)).slice(0, 5);
  const maxD = Math.max(1, ...cats.map(x => Math.abs(x.d))), big = cur.slice().sort((p1, q) => q.v - p1.v).slice(0, 3);
  return `<div class="card kvspend"><h3>Ausgaben im Griff · ${esc(ymLabel(ym))}</h3>
    <p class="small muted">${isCur ? `Bis heute (${day}. Tag)` : 'Ganzer Monat'}, verglichen mit dem gleichen Tag im Vormonat und im Vorjahr. Umbuchungen zählen nicht.</p>
    <div class="kvstat k4"><div><span class="small muted">Ausgegeben</span><b class="num">${chf0(c)}</b><span class="small muted">Ø ${chf0(avg)} pro Tag</span></div>
      <div><span class="small muted">Vormonat</span><b class="num">${chf0(p)}</b>${cmp(c, p)}</div>
      <div><span class="small muted">Vorjahr</span><b class="num">${chf0(y)}</b>${cmp(c, y)}</div>
      <div><span class="small muted">${isCur ? 'Erwartet bis Monatsende' : 'Vormonat ganz'}</span><b class="num">${chf0(isCur ? proj : prvAll)}</b>${isCur ? cmp(proj, prvAll) + '<span class="small muted">Rest wie im Vormonat</span>' : ''}</div></div>
    ${cats.length ? `<h4>Grösste Veränderung gegenüber Vormonat</h4>${cats.map(x => `<div class="kvcat"><span class="sp">${esc(x.n)}</span><span class="small muted num">${chf0(x.b)} → ${chf0(x.a)}</span>
      <span class="kvdbar"><i class="${x.d > 0 ? 'up' : 'dn'}" style="width:${(Math.abs(x.d) / maxD * 100).toFixed(0)}%"></i></span><b class="num ${x.d > 0 ? 'neg' : 'pos'}">${kvSign(x.d)}</b></div>`).join('')}` : ''}
    ${big.length ? `<h4>Grösste Ausgaben</h4>${big.map(x => `<div class="row kvtx" data-act="edittx" data-id="${esc(x.t.id)}"><span class="sp">${esc(kvTxName(x.t))}<br><span class="small muted">${dShort(x.t.d)} · ${esc(typeof catName === 'function' ? catName(x.t.c) : '')}</span></span><b class="num neg">−${chf(x.v)}</b></div>`).join('')}` : ''}</div>`;
}
function vKverlauf(){
  const id = S.kvAcc || 'all', accs = kvAccs(id), all = id === 'all' || id === 'res', a0 = accs[0];
  if(!accs.length) return '<div class="card"><p class="muted">Kein Konto gefunden.</p></div>';
  const today = todayIso(), per = S.kvPer || 'mon', ym = S.kvYm && S.kvYm <= today.slice(0, 7) ? S.kvYm : today.slice(0, 7);
  const nowV = accs.reduce((s, a) => s + kvNow(a) * kvRate(a), 0), miss = !all && typeof balMissing === 'function' && balMissing(a0);
  const picker = `<div class="kvacc">${[['all', 'Verfügbar'], ['res', 'Reserve']].concat(D.accounts.filter(a => !a.archived && !(typeof isL3 === 'function' && isL3(a) && !l3Vis())).map(a => [a.id, a.name])).map(([k, n]) => `<button type="button" class="${k === id ? 'on' : ''}" data-act="kvacc" data-id="${esc(k)}">${esc(n)}</button>`).join('')}</div>`;
  const dd = i => String(i).padStart(2, '0'); let chart, from, statSer;
  if(per === 'mon'){
    const dim = kvDim(ym), pm = kvYmAdd(ym, -1), py = kvYmAdd(ym, -12); from = ym + '-01';
    const cur = kvDaily(accs, from, ym + '-' + dd(dim)), pr = kvDaily(accs, pm + '-01', pm + '-' + dd(kvDim(pm))), yr = kvDaily(accs, py + '-01', py + '-' + dd(kvDim(py)));
    const days = Array.from({ length: dim }, (_, i) => i + 1), pick = (M, m, i) => i <= kvDim(m) ? (M.get(m + '-' + dd(i)) ?? null) : null;
    const lC = days.map(i => cur.get(ym + '-' + dd(i)) ?? null), lP = days.map(i => pick(pr, pm, i)), lY = days.map(i => pick(yr, py, i));
    const ab = kvFrom(accs), est = m => m + '-01' < ab, iAb = days.findIndex(i => ym + '-' + dd(i) >= ab), gs = iAb < 0 ? dim : iAb;
    const lines = [{ name: ymLabel(ym), v: gs ? lC.map((v, k) => k < gs ? null : v) : lC }]; if(gs) lines.push({ name: 'geschätzt', cls: 'est', v: lC.map((v, k) => k <= gs ? v : null) }); if(lP.some(v => v != null)) lines.push({ name: 'Vormonat' + (est(pm) ? ' (geschätzt)' : ''), cls: 'pm', v: lP }); if(lY.some(v => v != null)) lines.push({ name: 'Vorjahr' + (est(py) ? ' (geschätzt)' : ''), cls: 'py', v: lY });
    const tips = days.map((i, k) => new Date(ym + '-' + dd(i) + 'T12:00').toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'short' }) + (lC[k] != null ? ' · ' + (k < gs ? 'geschätzt ' : '') + 'CHF ' + chf(lC[k]) : '') + (lP[k] != null ? ' · Vormonat ' + chf0(lP[k]) : '') + (lY[k] != null ? ' · Vorjahr ' + chf0(lY[k]) : ''));
    chart = `<div class="kvnav"><button class="ibtn" data-act="kvym" data-n="-1" aria-label="Vorheriger Monat">‹</button><b>${esc(ymLabel(ym))}</b><button class="ibtn" data-act="kvym" data-n="1" aria-label="Nächster Monat" ${ym >= today.slice(0, 7) ? 'disabled' : ''}>›</button></div>`
      + kvChart({ labels: days.map(i => i + '.'), lines, keys: days.map(i => ym + '-' + dd(i)), tips, free: true, dots: true, aria: 'Stand Tag für Tag im Monat, mit Vormonat und Vorjahr' });
    statSer = days.map((i, k) => ({ d: ym + '-' + dd(i), v: lC[k] })).filter(p => p.v != null);
  } else {
    let first = today; const ids = new Set(accs.map(a => a.id)); for(const t of D.tx) if(t.d && t.d < first && (ids.has(t.bacc) || ids.has(t.acc) || ids.has(t.toAcc))) first = t.d;
    from = per === 'all' ? (first < dAdd(today, -3650) ? dAdd(today, -3650) : first) : dAdd(today, -(+per - 1));
    statSer = [...kvDaily(accs, from, today)].map(([d, v]) => ({ d, v }));
    const ab = kvFrom(accs), gi = statSer.findIndex(p => p.d >= ab), gs = gi < 0 ? statSer.length : gi;
    chart = kvChart({ labels: statSer.map(p => dShort(p.d)), lines: [{ name: gs ? 'laut Bank' : 'Stand', v: statSer.map((p, k) => k < gs ? null : p.v) }, ...(gs ? [{ name: 'geschätzt', cls: 'est', v: statSer.map((p, k) => k <= gs ? p.v : null) }] : [])], keys: statSer.map(p => p.d), tips: statSer.map(p => new Date(p.d + 'T12:00').toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) + ' · ' + (p.d < ab ? 'geschätzt ' : '') + 'CHF ' + chf(p.v)), free: true, dots: true, aria: 'Stand Tag für Tag' });
  }
  const s0 = statSer[0] || { v: 0, d: today }, lowP = statSer.reduce((m, p) => p.v < m.v ? p : m, s0), hiP = statSer.reduce((m, p) => p.v > m.v ? p : m, s0), diff = (statSer[statSer.length - 1] || s0).v - s0.v;
  const mFrom = per === 'mon' ? kvYmAdd(ym, -11) + '-01' : from.slice(0, 7) + '-01', fl = kvFlows(accs, mFrom, today), endOf = kvDaily(accs, mFrom, today), rows = [];
  for(let m = mFrom.slice(0, 7); m <= today.slice(0, 7); m = kvYmAdd(m, 1)){ const e = fl.get(m) || { ein: 0, aus: 0 }, last = m === today.slice(0, 7) ? today : m + '-' + dd(kvDim(m)); rows.push({ ym: m, ein: e.ein, aus: e.aus, end: endOf.get(last), est: last < kvFrom(accs) }); }
  const txs = all ? [] : D.tx.filter(t => t.d && t.d <= today && kvDeltaFn(a0)(t)).sort((x, y) => x.d < y.d || (x.d === y.d && (x.tm || '') < (y.tm || '')) ? 1 : -1).slice(0, 8);
  return picker + `
  <div class="card kvhead"><div><span class="small muted">${id === 'res' ? 'Reserve heute (ohne Säule 3a und Invest, in CHF)' : all ? 'Verfügbar heute (in CHF)' : 'Stand heute'}</span><b class="num big">${nowV < 0 ? '−' : ''}${chf(Math.abs(nowV))}</b></div>
    ${all ? '' : `<button class="btn sm" data-act="kvbal" data-id="${esc(a0.id)}">Stand ${miss ? 'eintragen' : 'ändern'}</button>`}</div>
  ${miss ? '<div class="hint">Für dieses Konto fehlt der Kontostand. Der Verlauf ist darum nur so genau wie die erfassten Buchungen.</div>' : ''}
  <div class="card"><h3>Kontostand Tag für Tag</h3>
    <div class="kvper">${KV_PER.map(([k, l]) => `<button type="button" class="${k === per ? 'on' : ''}" data-act="kvper" data-p="${k}">${l}</button>`).join('')}</div>
    ${chart}<p class="small muted kvhint">Tag antippen zeigt den Verlauf nach Stunden.${kvFrom(accs) > from ? ` Vor dem ${dShort(kvFrom(accs))} gibt es keine Bankdateien: Diese Stände sind aus alten Einträgen geschätzt.` : ''}</p>
    <div class="kvstat"><div><span class="small muted">Tiefster Stand</span><b class="num">${chf0(lowP.v)}</b><span class="small muted">${dShort(lowP.d)}</span></div>
      <div><span class="small muted">Höchster Stand</span><b class="num">${chf0(hiP.v)}</b><span class="small muted">${dShort(hiP.d)}</span></div>
      <div><span class="small muted">Veränderung</span><b class="num ${diff >= 0 ? 'pos' : 'neg'}">${kvSign(diff)}</b><span class="small muted">im Zeitraum</span></div></div></div>
  ${S.kvDay ? kvDayCard(accs, S.kvDay) : ''}
  ${kvSpendCard(accs, per === 'mon' ? ym : today.slice(0, 7))}
  <div class="card"><h3>Monatsverlauf</h3>${kvBars(rows)}
    <div class="scroll"><table class="kvtab"><thead><tr><th>Monat</th><th>Zuflüsse</th><th>Abflüsse</th><th>Saldo</th><th>Stand Ende</th></tr></thead><tbody>
    ${rows.slice().reverse().map(r => `<tr><td>${esc(ymLabel(r.ym))}</td><td class="num pos">${chf0(r.ein)}</td><td class="num neg">${chf0(r.aus)}</td><td class="num ${r.ein - r.aus >= 0 ? 'pos' : 'neg'}">${kvSign(r.ein - r.aus)}</td><td class="num"><b>${r.end != null ? (r.est ? 'ca. ' : '') + chf0(r.end) : '–'}</b></td></tr>`).join('')}</tbody></table></div>
    ${all ? '<p class="small muted">Umbuchungen zwischen deinen Konten zählen hier nicht als Zu- oder Abfluss.</p>' : ''}</div>
  ${txs.length ? `<div class="card"><h3>Letzte Buchungen</h3>${txs.map(t => { const x = kvDeltaFn(a0)(t); return `<div class="row kvtx" data-act="edittx" data-id="${esc(t.id)}"><span class="sp">${esc(kvTxName(t))}<br><span class="small muted">${dShort(t.d)}${t.tm ? ' · ' + esc(t.tm.slice(0, 5)) : ''}</span></span><b class="num ${x >= 0 ? 'pos' : 'neg'}">${x >= 0 ? '+' : '−'}${chf(Math.abs(x))}</b></div>`; }).join('')}</div>` : ''}`;
}
TITLES.kverlauf = 'Kontoverlauf';
CUSTOM_V.kverlauf = vKverlauf;
render = (prev => function(){ if(D && S.view === 'kverlauf'){ const id = S.kvAcc || 'all'; TITLES.kverlauf = id === 'all' ? 'Verfügbar' : id === 'res' ? 'Reserve' : ((D.accounts.find(a => a.id === id) || {}).name || 'Kontoverlauf'); } return prev.apply(this, arguments); })(render);
hdTiles = (prev => function(){ const h = prev.apply(this, arguments);
  try{ const tot = typeof availSum === 'function' ? availSum() : D.accounts.filter(a => !a.archived && inStats(a)).reduce((s, a) => s + accVal(a), 0), res = typeof reserveSum === 'function' ? reserveSum() : null;
    const tile = (id, n, v, m) => `<button type="button" class="ht all${id === 'res' ? ' res' : ''}" data-act="kvopen" data-id="${id}"><span class="n">${n}</span><b class="num">${v < 0 ? '−' : ''}${chf(Math.abs(v))}</b><span class="m">${m}</span></button>`;
    return h.replace(/data-act="baledit"/g, 'data-act="kvopen"').replace('<div class="htiles">', `<div class="htiles sm">${tile('all', 'Verfügbar', tot, 'Verlauf')}${res == null ? '' : tile('res', 'Reserve', res, 'langfristig')}`).replace('<span class="n">Konten verwalten</span>', '<span class="n">Verwalten</span>'); }
  catch(e){ console.warn(e); return h; } })(hdTiles);
function kvIdx(svg, e){ const box = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal, x = (e.clientX - box.left) / box.width * vb.width, n = +svg.dataset.n, l = +svg.dataset.l, w = +svg.dataset.w;
  return Math.max(0, Math.min(n - 1, Math.round((x - l) / w * (n - 1)))); }
document.addEventListener('click', e => { if(!D) return;
  const hit = e.target.closest('.kvchart .hit'); if(hit){ const svg = hit.ownerSVGElement, keys = JSON.parse(svg.dataset.keys || '[]'); if(!keys.length) return; const i = kvIdx(svg, e);
    if(keys[i] && keys[i] <= todayIso()){ S.kvDay = keys[i]; render(); setTimeout(() => document.querySelector('.kvday')?.scrollIntoView({ block: 'start' }), 30); } return; }
  const o = e.target.closest('[data-act="kvopen"],[data-act="kvacc"],[data-act="kvper"],[data-act="kvbal"],[data-act="kvym"],[data-act="kvday"]'); if(!o) return; e.stopPropagation();
  const a = o.dataset.act;
  if(a === 'kvbal'){ balDialog(o.dataset.id); return; }
  if(a === 'kvper'){ S.kvPer = o.dataset.p; S.kvDay = null; }
  else if(a === 'kvym'){ S.kvYm = kvYmAdd(S.kvYm || todayIso().slice(0, 7), +o.dataset.n); S.kvDay = null; }
  else if(a === 'kvday'){ S.kvDay = o.dataset.d || null; }
  else { S.kvAcc = o.dataset.id; S.view = 'kverlauf'; S.kvDay = null; if(a === 'kvopen'){ S.kvPer = 'mon'; S.kvYm = null; } }
  render(); if(a === 'kvopen') window.scrollTo(0, 0); }, true);
document.addEventListener('pointermove', e => { const r = e.target.closest('.kvchart .hit'); if(!r) return; const svg = r.ownerSVGElement, i = kvIdx(svg, e), tips = JSON.parse(svg.dataset.tips), vb = svg.viewBox.baseVal, box = svg.getBoundingClientRect();
  const px = +svg.dataset.l + i * +svg.dataset.w / Math.max(1, +svg.dataset.n - 1), hx = svg.querySelector('.hx'), tip = svg.parentNode.querySelector('.kvtip');
  hx.setAttribute('x1', px); hx.setAttribute('x2', px); hx.setAttribute('visibility', 'visible');
  tip.hidden = false; tip.textContent = tips[i] || ''; tip.style.left = Math.min(box.width - 8, Math.max(8, px / vb.width * box.width)) + 'px'; });
document.addEventListener('pointerleave', e => { const c = e.target.closest && e.target.closest('.kvchart'); if(!c) return; c.querySelector('.hx')?.setAttribute('visibility', 'hidden'); const t = c.querySelector('.kvtip'); if(t) t.hidden = true; }, true);
