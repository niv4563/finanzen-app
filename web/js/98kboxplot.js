/* ---------- Boxplot: Wie stark schwanken die Monatswerte? ----------
   Ein Boxplot pro Zeile zeigt die letzten 12 abgeschlossenen Monate:
   Box = mittlere Hälfte der Monate (25 %–75 %), Strich in der Box = Median (typischer Monat),
   Linie = kleinster bis grösster normaler Monat, Punkt = Ausreisser, ◆ = Budget dieses Monats.
   Gemeinsame Achse für alle Zeilen, damit sich die Zeilen vergleichen lassen.
   Eingebaut in: Budget › Übersicht, Planen, Einkommen und Analyse. Nur HTML/CSS (prozentuale
   Positionen) – passt sich jeder Fensterbreite an, auf Handy und PC gleich. */
function bpQ(s, p){ const i = (s.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i); return s[lo] + (s[hi] - s[lo]) * (i - lo); }
function bpStats(vals){ const s = vals.filter(v => isFinite(v)).sort((a, b) => a - b); if(s.length < 3) return null;
  const q1 = bpQ(s, .25), med = bpQ(s, .5), q3 = bpQ(s, .75), iqr = q3 - q1, lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
  const inner = s.filter(v => v >= lo && v <= hi);
  return {n: s.length, min: s[0], max: s.at(-1), q1, med, q3, wlo: inner[0] ?? q1, whi: inner.at(-1) ?? q3, out: s.filter(v => v < lo || v > hi)}; }
// Abgeschlossene Monate mit Buchungen (höchstens 12, vor dem aktuellen Monat)
function bpMonths(){ const have = new Set(D.tx.map(t => (t.d || '').slice(0, 7))); const out = [];
  for(let i = 1; i <= 24 && out.length < 12; i++){ const m = ymAdd(TODAY, -i); if(have.has(m)) out.push(m); } return out.reverse(); }
function bpCatRows(){ const ms = bpMonths(); if(ms.length < 3) return {ms, rows: []};
  const m = C.m[TODAY] || {plan: {}}, rows = [];
  for(const c of D.cats){ if(c.archived || !['fix', 'leben', 'freizeit'].includes(c.group) || c.id === 'rueck') continue;
    const st = bpStats(ms.map(x => +(C.ist?.[c.id]?.[x]) || 0)); if(!st || st.max < 1) continue;
    rows.push({id: c.id, name: c.name, st, bud: +(m.plan?.[c.id]) || 0}); }
  rows.sort((a, b) => b.st.med - a.st.med); return {ms, rows}; }
function bpIncRow(){ const ms = bpMonths(); const st = bpStats(ms.map(x => D.tx.filter(t => t.d.startsWith(x) && (t.c === '_inc' || (typeof brIsInc === 'function' && brIsInc(t)))).reduce((s, t) => s + (typeof inAmt === 'function' ? inAmt(t) : Math.abs(+t.a || 0)), 0)));
  return {ms, rows: st && st.max >= 1 ? [{id: '_inc', name: 'Einkommen', st, bud: +(D.income?.[TODAY]) || 0}] : []}; }
function bpHtml(title, R, opt = {}){
  const {ms, rows} = R;
  if(!rows.length) return `<div class="card mt bpcard"><h3 style="margin:0 0 4px">${esc(title)}</h3><p class="small muted" style="margin:0">Noch zu wenig Monate mit Buchungen (mindestens 3 nötig).</p></div>`;
  const top = Math.max(...rows.map(r => Math.max(r.st.max, r.bud))) * 1.05 || 1, X = v => Math.max(0, Math.min(100, v / top * 100));
  const step = [50, 100, 200, 250, 500, 1000, 2000, 2500, 5000, 10000].find(s => top / s <= 5) || 20000;
  const ticks = []; for(let v = 0; v <= top; v += step) ticks.push(v);
  const per = `${ymLabel(ms[0])} – ${ymLabel(ms.at(-1))}`;
  const row = r => { const s = r.st, tip = `${r.name}: typischer Monat CHF ${chf0(s.med)} · mittlere Hälfte CHF ${chf0(s.q1)}–${chf0(s.q3)} · kleinster CHF ${chf0(s.min)}, grösster CHF ${chf0(s.max)}${r.bud ? ` · Budget CHF ${chf0(r.bud)}` : ''} (${s.n} Monate)`;
    const over = r.bud > 0 && (opt.inc ? s.med < r.bud : s.med > r.bud);
    return `<div class="bpr" title="${esc(tip)}" ${r.id !== '_inc' && opt.edit ? `data-act="budedit" data-c="${r.id}" data-ym="${TODAY}"` : ''}>
      <span class="bpl">${esc(r.name)}</span>
      <div class="bpt" role="img" aria-label="${esc(tip)}">${ticks.map(v => `<i class="bpg" style="left:${X(v)}%"></i>`).join('')}
        <i class="bpw" style="left:${X(s.wlo)}%;width:${X(s.whi) - X(s.wlo)}%"></i>
        <i class="bpb" style="left:${X(s.q1)}%;width:${Math.max(.6, X(s.q3) - X(s.q1))}%"></i>
        <i class="bpm" style="left:${X(s.med)}%"></i>
        ${s.out.map(v => `<i class="bpo" style="left:${X(v)}%"></i>`).join('')}
        ${r.bud > 0 ? `<i class="bpd" style="left:${X(r.bud)}%"></i>` : ''}</div>
      <span class="bpv num">${chf0(s.med)}${over ? `<em class="${opt.inc ? 'neg' : 'neg'}">${opt.inc ? 'unter' : 'über'} Budget</em>` : ''}</span></div>`; };
  const table = `<details class="bptab"><summary class="small">Als Tabelle anzeigen</summary><div class="tw"><table><tr><th>${opt.inc ? 'Einkommen' : 'Kategorie'}</th><th class="num">kleinster</th><th class="num">25 %</th><th class="num">typisch</th><th class="num">75 %</th><th class="num">grösster</th><th class="num">Budget</th></tr>
    ${rows.map(r => `<tr><td>${esc(r.name)}</td>${[r.st.min, r.st.q1, r.st.med, r.st.q3, r.st.max].map(v => `<td class="num">${chf0(v)}</td>`).join('')}<td class="num">${r.bud ? chf0(r.bud) : '–'}</td></tr>`).join('')}</table></div></details>`;
  return `<div class="card mt bpcard"><h3 style="margin:0 0 2px">${esc(title)}</h3>
    <p class="small muted" style="margin:0 0 10px">${per} · ${ms.length} Monate. Box = mittlere Hälfte der Monate, Strich = typischer Monat, Linie = kleinster bis grösster, ◆ = Budget ${ymLabel(TODAY)}.${opt.edit ? ' Antippen zum Ändern des Budgets.' : ''}</p>
    <div class="bpr bpax"><span class="bpl"></span><div class="bpt">${ticks.filter(v => X(v) <= 90).map(v => `<span style="left:${X(v)}%">${chf0(v)}</span>`).join('')}</div><span class="bpv small muted">typisch</span></div>
    ${rows.map(row).join('')}${table}</div>`;
}
// Einbau: Übersicht und Einkommen direkt im Seiteninhalt, Planen und Analyse unten angehängt
CUSTOM_V.budget = (prev => function(){ return prev() + bpHtml('Ausgaben je Kategorie – so schwanken deine Monate', bpCatRows(), {edit: true}); })(CUSTOM_V.budget);
CUSTOM_V.einkommen = (prev => function(){ return prev() + bpHtml('Einkommen – so schwanken deine Monate', bpIncRow(), {inc: true}); })(CUSTOM_V.einkommen);
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && ['budgetedit', 'analyse'].includes(S.view) && !$('#main .bpcard')){
    $('#main')?.insertAdjacentHTML('beforeend', bpHtml('Ausgaben je Kategorie – so schwanken deine Monate', bpCatRows(), {edit: true})); } }catch(e){ console.warn(e); }
  return r; })(render);
