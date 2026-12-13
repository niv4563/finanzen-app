/* ---------- 1.99.0: ALLTAGSBUDGET BIS ZUM LOHN UND GELDFLUSS-AUTOMATIK ----------
   Startseite: Karte «Alltagsbudget bis zum Lohn» – pro Alltags-Kategorie (Lebensmittel, Restaurant &
   Take Away, Haushalt, …), wie viel Budget seit dem letzten Lohn noch übrig ist, wie viel pro Tag,
   ob das Tempo passt und ob ein Überzug durch nicht verplantes Budget gedeckt ist.
   Geldfluss: Knopf «Automatik» (Aussehen und Bedienung des Geldfluss-Plans bleiben unverändert):
   • Überträge zwischen eigenen Konten automatisch erkennen – auch ohne Markierung «Übertrag»
     (Gegenbuchung, Zielkonto, eigene IBAN/Kontoname, Dauerauftrag, Kreditkartenzahlung). Wirkt auf
     «effektiv» an den Drähten; auf Wunsch einmalig als Übertrag markieren (mit Rückgängig).
   • Vergleich Bisher · Jetzt · Zukunft als zuklappbare Karte unter dem Geldfluss.
   • Zwecke über Zwischenkonten (z. B. Steuern übers Sparkonto) zählen nicht als «gespart». */
var lbS = () => (D.settings ??= {});
var lbAccOk = id => !!D.accounts.find(a => a.id === id);
var lbGrp = id => { const a = D.accounts.find(x => x.id === id); return a && typeof accGrp === 'function' ? accGrp(a) : 'alltag'; };
var lbIsSave = id => ['sparen', 'vorsorge', 'invest'].includes(lbGrp(id));

/* ---------- Überträge automatisch erkennen ---------- */
var AT_WHY = {paar:'Gegenbuchung auf dem anderen Konto', ziel:'Zielkonto in der Buchung', text:'eigene IBAN oder Kontoname im Text', dauer:'Dauerauftrag', karte:'Zahlung an die Kreditkarte'};
var _atC = new Map();
// Erkennt Überträge, die bisher NICHT gezählt werden: unmarkierte Buchungen und markierte Bankbuchungen ohne Gegenstück.
function atDetect(from, to){
  const key = from + to + D.tx.length + (D.plans || []).length + (D.savedAt || '');
  if(_atC.has(key)) return _atC.get(key); if(_atC.size > 60) _atC.clear();
  const R = {list:[], used:new Set()}, f3 = dAdd(from, -3), t3 = dAdd(to, 3);
  const L = D.tx.filter(t => t.d >= f3 && t.d <= t3 && !t.planned && !t.vorm && lbAccOk(bkAcc(t)) && Math.abs(sv(t)) > 0.004 && !(isTr(t) && !t.imp));
  const outs = L.filter(t => sv(t) < 0).sort((a, b) => a.d.localeCompare(b.d)), ins = L.filter(t => sv(t) > 0);
  const add = (o, A, B, v, why, i) => { if(!A || !B || A === B || !(v > 0)) return; R.used.add(o.id); if(i) R.used.add(i.id); if(o.d >= from && o.d <= to) R.list.push({o, i, A, B, v:r2(v), why}); };
  // markierte Bankbuchungen, die die bisherige Rechnung schon paart (Gegenstück ebenfalls markiert), bleiben wie sie sind
  const trIns = ins.filter(isTr), done = new Set();
  for(const o of outs.filter(t => isTr(t))){ if(o.toAcc){ done.add(o.id); continue; } const v = -sv(o);
    const p = trIns.find(i => !done.has(i.id) && bkAcc(i) !== bkAcc(o) && Math.abs(Math.abs(sv(i)) - v) < 0.02 && Math.abs(dDiff(i.d, o.d)) <= 3);
    if(p){ done.add(o.id); done.add(p.id); } }
  const open = t => !done.has(t.id) && !R.used.has(t.id);
  // 1. Gegenbuchung
  for(const o of outs){ if(!open(o)) continue; const A = bkAcc(o), v = -sv(o); if(!isTr(o) && v < 20) continue;
    const m = ins.filter(i => open(i) && bkAcc(i) !== A && Math.abs(sv(i) - v) < 0.02 && Math.abs(dDiff(i.d, o.d)) <= 3)
      .sort((a, b) => (isTr(b) - isTr(a)) || Math.abs(dDiff(a.d, o.d)) - Math.abs(dDiff(b.d, o.d)))[0];
    if(m) add(o, A, bkAcc(m), v, 'paar', m); }
  // 2.–5. nur eine Seite vorhanden
  const ibans = Object.entries(D.accMap || {}).filter(([k, v]) => /^id:(CH|LI)/i.test(k) && lbAccOk(v)).map(([k, v]) => [k.slice(3).replace(/\s/g, '').toUpperCase(), v]);
  const names = D.accounts.filter(a => !a.archived && bkNorm(a.name).length >= 6 && /konto|karte|3a|depot|spar|visa|master/i.test(a.name)).map(a => [bkNorm(a.name), a.id]);
  const cards = D.accounts.filter(a => !a.archived && lbGrp(a.id) === 'karte' && !(typeof isLoanAcc === 'function' && isLoanAcc(a)));
  const own = (t, self) => { const raw = String(t.n || '').replace(/\s/g, '').toUpperCase(), nn = bkNorm(t.n);
    return (ibans.find(([ib, a]) => a !== self && raw.includes(ib)) || names.find(([nm, a]) => a !== self && nn.includes(nm)) || [])[1]; };
  for(const o of outs){ if(!open(o)) continue; const A = bkAcc(o), v = -sv(o);
    if(o.toAcc && lbAccOk(o.toAcc)){ add(o, A, o.toAcc, v, 'ziel'); continue; }
    const B = own(o, A); if(B){ add(o, A, B, v, 'text'); continue; }
    const p = (D.plans || []).find(p => p.type === 'tr' && !p.off && p.acc === A && p.to && lbAccOk(p.to) && Math.abs((+p.amount || 0) - v) <= Math.max(0.02, v * 0.01)
      && Math.abs(+o.d.slice(8) - (+p.day || +String(p.start || '').slice(8) || +o.d.slice(8))) <= 4);
    if(p){ add(o, A, p.to, v, 'dauer'); continue; }
    if(cards.length === 1 && cards[0].id !== A && (isTr(o) || BK_TRANSFER_RX.test(o.n || '')) && /kredit|karte|visa|master|amex|lsv/i.test(o.n || '')) add(o, A, cards[0].id, v, 'karte'); }
  _atC.set(key, R); return R;
}
var atOn = () => lbS().flAutoTr === true;
var atUsed = ym => atOn() ? atDetect(ym + '-01', mEnd(ym)).used : new Set();
// «effektiv» im Geldfluss: erkannte Überträge zählen mit, erkannte Buchungen nicht mehr als Ausgabe/Einnahme
flTrMatrix = (prev => function(ym){ const M = prev.apply(this, arguments);
  try{ if(atOn()) for(const x of atDetect(ym + '-01', mEnd(ym)).list){ const k = x.A + '>' + x.B; M[k] = (M[k] || 0) + x.v; } }catch(e){ console.warn(e); }
  return M; })(flTrMatrix);
flSpend = (prev => function(cats, acc, ym){ if(!atOn()) return prev.apply(this, arguments);
  const U = atUsed(ym), S2 = new Set(cats); let x = prev.apply(this, arguments);
  for(const t of flMonthTx(ym)) if(U.has(t.id) && S2.has(bhKey(t.c)) && (!acc || bkAcc(t) === acc)) x -= kSpend(t) || 0;
  return Math.max(0, x); })(flSpend);
flIncIn = (prev => function(acc, ym){ if(!atOn()) return prev.apply(this, arguments);
  const U = atUsed(ym); let x = prev.apply(this, arguments);
  for(const t of flMonthTx(ym)) if(U.has(t.id) && t.c === '_inc' && bkAcc(t) === acc) x -= Math.max(0, sv(t));
  return Math.max(0, x); })(flIncIn);
// einmalig als Übertrag markieren (nur Bankbuchungen; mit Rückgängig)
function atMark(list){
  const snap = JSON.stringify(D); let n = 0;
  for(const x of list){ for(const t of [x.o, x.i].filter(Boolean)){ const T = D.tx.find(y => y.id === t.id); if(!T || !T.imp) continue;
      if(!isTr(T)) T.cOrig = T.c; T.c = BK_TRANSFER; T.a = 0; if(T === D.tx.find(y => y.id === x.o.id)) T.toAcc = x.B; n++; } }
  _atC.clear(); calc(); save(); S.undo = {snap, label:`${n} Buchungen als Übertrag markiert`}; return n;
}

/* ---------- Zwecke über Zwischenkonten zählen nicht als «gespart» ---------- */
flSum = (prev => function(ym, P){ const s = prev.apply(this, arguments);
  try{ if(lbS().flPassSave !== false){   // was vom Sparkonto (oder einem Topf) direkt in Ausgaben fliesst, ist nicht gespart
      const pass = FL().edges.filter(e => { const f = flN(e.f), t = flN(e.t); if(!f || !t || t.t !== 'exp' || t.ref === 'g:spar') return false;
        if(t.ref.startsWith('c:')){ const c = D.cats.find(x => x.id === t.ref.slice(2)); if(c && gSec(c).k === 'spar') return false; }
        return f.t === 'pot' || (f.t === 'acc' && lbIsSave(f.ref)); }).reduce((a, e) => a + (+P?.E?.[e.id] || 0), 0);
      if(pass > 0){ s.passThru = Math.min(s.toSave, pass); s.toSave = Math.max(0, s.toSave - pass); } } }catch(e){}
  return s; })(flSum);

/* ---------- Vergleich Bisher · Jetzt · Zukunft ---------- */
function cmpIst(){
  const ms = []; for(let i = 12; i >= 1; i--){ const ym = ymAdd(TODAY, -i); if(flMonthTx(ym).length) ms.push(ym); }
  if(!ms.length) return null; const f = 1 / ms.length, g = {}, R = {inc:0, g, spar:0, n:ms.length, from:ms[0], to:ms.at(-1)};
  for(const ym of ms){ const U = atUsed(ym);
    for(const t of flMonthTx(ym)){ if(isTr(t) || U.has(t.id)) continue;
      if(brIsInc(t)){ R.inc += Math.max(0, sv(t)) * f; continue; }
      const v = kSpend(t); if(!v) continue; const c = D.cats.find(x => x.id === bhKey(t.c)), k = c ? gSec(c).k : 'offen';
      g[k] = (g[k] || 0) + v * f; if(k !== 'spar' && lbIsSave(bkAcc(t))) R.spar -= v * f; }
    for(const [k, v] of Object.entries(flTrMatrix(ym))){ const [a, b] = k.split('>'); if(lbIsSave(b) && !lbIsSave(a)) R.spar += v * f; else if(lbIsSave(a) && !lbIsSave(b)) R.spar -= v * f; } }
  R.spar += g.spar || 0; delete g.spar; return R;
}
function cmpPlan(ms){ ms = ms.filter(ym => C.m[ym]); if(!ms.length) return null; const f = 1 / ms.length, g = {}, R = {inc:0, g, spar:0, n:ms.length};
  for(const ym of ms){ const m = C.m[ym]; R.inc += (+m.inc || 0) * f; for(const c of D.cats){ const v = +(m.plan[c.id]) || 0; if(v < 0.5) continue; const k = gSec(c).k; if(k === 'spar') R.spar += v * f; else g[k] = (g[k] || 0) + v * f; } }
  return R; }
function cmpCard(){
  const fut = []; for(let i = 1; i <= 12; i++){ const ym = ymAdd(TODAY, i); if(C.m[ym] && (C.m[ym].inc > 0 || Object.values(C.m[ym].plan).some(v => v > 0))) fut.push(ym); }
  const R = {ist:cmpIst(), jetzt:cmpPlan([TODAY]), zuk:cmpPlan(fut)}, K = ['ist', 'jetzt', 'zuk'];
  const pct = (v, s) => s?.inc > 0 && Math.abs(v) >= 0.5 ? `<span class="small muted"> · ${Math.round(v / s.inc * 100)} %</span>` : '';
  const cell = (s, v) => s ? `<td class="num">${chf0(v)}${pct(v, s)}</td>` : '<td class="num muted">–</td>';
  const aus = s => Object.values(s.g).reduce((a, x) => a + x, 0);
  const row = (l, fn, cls = '') => `<tr class="${cls}"><td style="text-align:left">${l}</td>${K.map(k => cell(R[k], R[k] ? fn(R[k]) : 0)).join('')}</tr>`;
  const gs = GS.filter(s => s.k !== 'spar' && K.some(k => R[k] && Math.abs(R[k].g[s.k] || 0) >= 0.5));
  const head = R.ist ? `Ø ${ymShortY(R.ist.from)} – ${ymShortY(R.ist.to)}` : 'Bisher';
  return `<details class="card mt cmpcard" ${lbS().cmpOpen ? 'open' : ''}><summary><b>Bisher · Jetzt · Zukunft</b> <span class="small muted">· pro Monat</span></summary>
    <div class="ytable"><table><thead><tr><th style="text-align:left"></th><th class="num">Bisher (echt)<br><span class="small muted">${head}</span></th><th class="num">${esc(ymLabel(TODAY))}<br><span class="small muted">Budget</span></th><th class="num">Zukunft<br><span class="small muted">Ø Budget ${fut.length} Mt.</span></th></tr></thead><tbody>
    ${row('<b>Einkommen</b>', s => s.inc)}${gs.map(s => row(`<span class="dot" style="background:${s.c}"></span> ${esc(s.n)}`, x => x.g[s.k] || 0)).join('')}
    ${K.some(k => R[k]?.g.offen) ? row('Ohne Kategorie', s => s.g.offen || 0) : ''}${row('<b>Gespart</b>', s => s.spar)}${row('Übrig', s => s.inc - aus(s) - s.spar)}</tbody></table></div>
    <p class="small muted" style="margin:6px 0 0">Bisher = Ø deiner echten Buchungen${atOn() ? ', Überträge automatisch erkannt' : ''}. Jetzt und Zukunft = dein Budget. «Gespart» = Sparen & Vorsorge inkl. Überträge auf Spar-, Vorsorge- und Anlagekonten, ohne Zwecke, die von dort bezahlt werden (z. B. Steuern).</p></details>`;
}

/* ---------- Knopf «Automatik» und Dialog ---------- */
function atDialog(){
  const from = ymAdd(TODAY, -12) + '-01', R = atDetect(from, todayIso()), by = {};
  for(const x of R.list){ const k = x.A + '>' + x.B; (by[k] ??= {A:x.A, B:x.B, v:0, n:0, why:new Set()}); by[k].v += x.v; by[k].n++; by[k].why.add(x.why); }
  const rows = Object.values(by).sort((a, b) => b.v - a.v);
  const markable = R.list.filter(x => x.o.imp || x.i?.imp), legs = markable.reduce((a, x) => a + [x.o, x.i].filter(t => t?.imp).length, 0);
  const s = lbS(), chk = (id, on, l, d) => `<label class="chk" style="align-items:flex-start;margin:8px 0"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span><b>${l}</b><br><span class="small muted">${d}</span></span></label>`;
  dialog(`<h3>Geldfluss-Automatik</h3><p class="small muted" style="margin-top:-4px">Aussehen und Bedienung des Geldflusses bleiben gleich. Monat und Zukunft kommen aus dem Budget, «effektiv» aus deinen ausgeführten Buchungen.</p>
    ${chk('atTr', s.flAutoTr !== false, 'Überträge automatisch erkennen', 'Auch wenn Bank oder Wallet sie nicht als «Übertrag» markiert haben: Gegenbuchung auf dem anderen Konto (gleicher Betrag, höchstens 3 Tage), Zielkonto, eigene IBAN oder Kontoname im Text, Dauerauftrag, Zahlung an die Kreditkarte. Zählt bei «effektiv» an den Drähten – nicht als Ausgabe oder Einnahme.')}
    ${chk('atCmp', s.flCmp !== false, 'Vergleich Bisher · Jetzt · Zukunft zeigen', 'Zuklappbare Karte unter dem Geldfluss: Ø echte Buchungen der letzten 12 Monate, Budget dieses Monats und Ø Budget der nächsten 12 Monate, mit Prozent vom Einkommen.')}
    ${chk('atPass', s.flPassSave !== false, 'Zwecke über Zwischenkonten nicht als «gespart» zählen', 'Z. B. Steuern: Privatkonto → Sparkonto → Steueramt. Das Geld liegt nur vorübergehend auf dem Sparkonto.')}
    <h4 style="margin:12px 0 4px">In den letzten 12 Monaten erkannt: ${R.list.length} ${R.list.length === 1 ? 'Übertrag' : 'Überträge'}</h4>
    ${rows.length ? `<div class="atlist">${rows.map(r => `<div class="atrow"><b>${esc(accName(r.A))} → ${esc(accName(r.B))}</b><span class="num">${r.n}× · CHF ${chf0(r.v)}</span><span class="small muted">${[...r.why].map(w => esc(AT_WHY[w])).join(', ')}</span></div>`).join('')}</div>
      ${markable.length ? `<button class="btn sm" data-dlg="mark" style="margin-top:8px">${markable.length} ${markable.length === 1 ? 'Übertrag' : 'Überträge'} (${legs} Bankbuchungen) jetzt als Übertrag markieren</button><p class="small muted" style="margin:4px 0 0">Ändert die Kategorie dieser Buchungen auf «Übertrag» – dann stimmen auch Budget-Ist und Auswertungen. Mit Rückgängig.</p>` : ''}`
      : '<p class="small muted">Keine unmarkierten Überträge gefunden – deine Überträge sind schon richtig erfasst.</p>'}
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Übernehmen</button></div>`,
  k => { if(k === 'cancel') return;
    const s2 = lbS(); s2.flAutoTr = !!$('#atTr')?.checked; s2.flCmp = !!$('#atCmp')?.checked; s2.flPassSave = !!$('#atPass')?.checked;
    if(k === 'mark'){ const n = atMark(markable); toastMsg(`${n} Buchungen als Übertrag markiert – Rückgängig möglich`); }
    else { _atC.clear(); save(); toastMsg('Automatik übernommen'); }
    if(typeof flpCache === 'object') flpCache.k = null; render(); });
}
vGeldfluss = (prev => function(){ let h = prev.apply(this, arguments); if(!D || !FL().nodes.length) return h;
  const btn = `<button class="btn sm ${atOn() ? '' : 'pri'}" data-act="flautom" title="Überträge automatisch erkennen, Vergleich Bisher · Jetzt · Zukunft">Automatik${atOn() ? ' ✓' : ''}</button>`;
  const i = h.search(/<button[^>]*data-act="flpat"/);
  h = i >= 0 ? h.slice(0, i) + btn + h.slice(i) : `<div class="row" style="margin:0 0 8px">${btn}</div>` + h;
  const undo = S.undo ? `<div class="hint row"><span class="sp">✓ ${esc(S.undo.label)}.</span><button class="btn sm" data-act="undo">Rückgängig</button></div>` : '';
  return undo + h + (lbS().flCmp !== false ? cmpCard() : ''); })(vGeldfluss);
CUSTOM_V.geldfluss = vGeldfluss;
document.addEventListener('toggle', e => { if(e.target?.classList?.contains('cmpcard') && D) lbS().cmpOpen = e.target.open; }, true);

/* ---------- Startseite: Alltagsbudget bis zum Lohn ---------- */
var LB_RX = /lebensmittel|restaurant|take ?away|auswärts|haushalt|drogerie|körperpflege|koerperpflege|kleider|kleidung|ausgang|freizeit|tank|benzin|öv|oev|mobilität|coiffeur|geschenk|hobby|kaffee|snack/i;
function lbCycle(){
  const P = payCycle(), today = todayIso(), until = P.until || mEnd(TODAY);
  let from = P.incBase?.from || P.ls?.d; if(!from || from > today) from = TODAY + '-01';
  const bm = P.incBase?.bm || dAdd(from, Math.round(dDiff(from, until) / 2)).slice(0, 7);
  return {P, today, from, until, bm, total:Math.max(1, dDiff(from, until)), gone:Math.max(1, dDiff(from, today) + 1), left:Math.max(1, dDiff(today, until))};
}
function lbCats(bm){
  const plan = c => +(C.m[bm]?.plan?.[c.id]) || 0, ok = c => c && !c.archived && !c.wid;
  const sel = lbS().lohnCats; if(Array.isArray(sel) && sel.length) return sel.map(id => D.cats.find(c => c.id === id)).filter(ok);
  const fixed = new Set([...(D.plans || []).filter(p => p.cat && p.type !== 'tr' && !p.off).map(p => p.cat), ...(D.yearly || []).map(y => y.cat).filter(Boolean), 'rueck']);
  return D.cats.filter(c => ok(c) && plan(c) > 0 && !fixed.has(c.id) && (['leben'].includes(c.group) || (c.group === 'freizeit' && LB_RX.test(c.name || '')) || LB_RX.test(c.name || '')) && gSec(c).k !== 'spar' && c.group !== 'fix')
    .sort((a, b) => plan(b) - plan(a)).slice(0, 8);
}
function lbData(){
  const Y = lbCycle(), cats = lbCats(Y.bm), ids = new Set(cats.map(c => c.id)), spent = {}, U = atDetect(Y.from, Y.today).used;   // erkannte Überträge sind nie Alltagsausgaben
  let offen = 0, offenN = 0;
  for(const t of D.tx){ if(t.d < Y.from || t.d > Y.today || t.planned || t.vorm || isTr(t) || U.has(t.id) || brIsInc(t)) continue; const v = kSpend(t); if(!v) continue;
    const k = bhKey(t.c); if(ids.has(k)) spent[k] = (spent[k] || 0) + v; else if(!t.c || t.c === '_offen'){ offen += v; offenN++; } }
  const rows = cats.map(c => { const plan = +(C.m[Y.bm]?.plan?.[c.id]) || 0, sp = r2(spent[c.id] || 0), rest = r2(plan - sp);
    const fc = Y.gone >= 4 ? sp / Y.gone * Y.total : null;            // Hochrechnung bis zum Lohn (erst nach ein paar Tagen)
    const st = sp > plan + 0.5 ? 'over' : fc != null && fc > plan * 1.15 ? 'fast' : fc != null && fc > plan * 1.02 ? 'tight' : 'ok';
    return {c, plan, sp, rest, perDay:Math.max(0, rest) / Y.left, fc, st}; });
  const tot = rows.reduce((a, r) => ({plan:a.plan + r.plan, sp:a.sp + r.sp}), {plan:0, sp:0});
  const over = rows.reduce((a, r) => a + Math.max(0, r.sp - r.plan) + (r.st === 'fast' && r.fc ? Math.max(0, r.fc - r.plan) : 0), 0);
  const frei = Math.max(0, +(C.m[Y.bm]?.rest) || 0);
  return {Y, rows, tot, over:r2(over), frei, offen:r2(offen), offenN};
}
var LB_ST = {ok:['Im Plan', 'var(--ok)'], tight:['Knapp', 'var(--warn)'], fast:['Zu schnell', 'var(--bad)'], over:['Überzogen', 'var(--bad)']};
function lbCard(){
  let L; try{ L = lbData(); }catch(e){ console.warn(e); return ''; }
  const {Y, rows} = L; if(!rows.length) return `<div class="card lbcard" style="margin-bottom:12px"><h3 style="margin:0 0 4px">Alltagsbudget bis zum Lohn</h3><p class="small muted" style="margin:0">Noch keine Alltags-Kategorien mit Budget. <a class="link" data-act="lbcats">Kategorien wählen</a> oder unter Budget › Planen Beträge eintragen.</p></div>`;
  const bad = rows.filter(r => r.st === 'over' || r.st === 'fast'), tight = rows.filter(r => r.st === 'tight');
  const covered = L.over > 0 && L.frei >= L.over;
  const lvl = !bad.length && !tight.length ? 'ok' : bad.length && !covered ? 'bad' : 'warn';
  const col = {ok:'var(--ok)', warn:'var(--warn)', bad:'var(--bad)'}[lvl];
  const msg = lvl === 'ok' ? '✓ Alles im Rahmen – du musst dir keine Sorgen machen.'
    : covered ? `Einzelne Kategorien laufen über, aber im Budget sind CHF ${chf0(L.frei)} nicht verplant – das deckt es. Keine Sorge.`
    : lvl === 'warn' ? 'Fast alles im Plan – bei den gelb markierten etwas zurückhalten.' : 'Bei den rot markierten aufpassen – sonst reicht das Budget nicht bis zum Lohn.';
  const row = r => { const p = r.plan > 0 ? Math.min(100, r.sp / r.plan * 100) : 100, [sl, sc] = LB_ST[r.st];
    const tip = r.st === 'over' ? ` · CHF ${chf0(-r.rest)} über Budget` : r.rest < 0.5 ? ' · Budget aufgebraucht – bis zum Lohn möglichst nichts mehr' : r.st === 'fast' ? ` · hochgerechnet CHF ${chf0(r.fc)} – höchstens CHF ${chf0(r.perDay)} pro Tag, dann reicht es` : ` · ca. CHF ${chf0(r.perDay)} pro Tag`;
    return `<div class="lbrow" data-act="budedit" data-c="${r.c.id}" data-ym="${Y.bm}" role="button"><div class="lbn"><b>${esc(r.c.name)}</b><span class="small muted">ausgegeben ${chf0(r.sp)} von ${chf0(r.plan)}${tip}</span></div>
      <div class="lbv"><b class="num ${r.rest < 0 ? 'neg' : ''}">${r.rest < 0 ? '−' : ''}CHF ${chf0(Math.abs(r.rest))}</b><span class="small" style="color:${sc}">${r.rest < 0 ? 'überzogen' : r.rest < 0.5 ? 'aufgebraucht' : 'noch übrig · ' + sl}</span></div>
      <div class="lbbar"><i style="width:${p.toFixed(1)}%;background:${sc}"></i><s style="left:${Math.min(100, Y.gone / Y.total * 100).toFixed(1)}%" title="heute"></s></div></div>`; };
  const rest = r2(L.tot.plan - L.tot.sp);
  return `<div class="card lbcard" style="border-left:4px solid ${col};margin-bottom:12px">
    <div class="row" style="align-items:baseline;gap:8px;flex-wrap:wrap"><h3 class="sp" style="margin:0">Alltagsbudget bis zum Lohn</h3><span class="small muted">${dShort(Y.from)} – ${dShort(Y.until)} · noch ${Y.left} Tag${Y.left === 1 ? '' : 'e'}</span></div>
    <p style="margin:6px 0 10px;color:${col};font-weight:600">${msg}</p>
    ${rows.map(row).join('')}
    <div class="lbrow lbtot"><div class="lbn"><b>Zusammen</b><span class="small muted">ausgegeben ${chf0(L.tot.sp)} von ${chf0(L.tot.plan)}</span></div><div class="lbv"><b class="num ${rest < 0 ? 'neg' : ''}">${rest < 0 ? '−' : ''}CHF ${chf0(Math.abs(rest))}</b><span class="small muted">ca. CHF ${chf0(Math.max(0, rest) / Y.left)} pro Tag</span></div></div>
    ${L.offenN ? `<p class="small muted" style="margin:8px 0 0">${L.offenN} ${L.offenN === 1 ? 'Einkauf' : 'Einkäufe'} seit dem Lohn ohne Kategorie (CHF ${chf0(L.offen)}) – <a class="link" data-go="zuordnung">zuordnen</a>, damit die Zahlen stimmen.</p>` : ''}
    <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm ghost" data-act="lbcats">Kategorien wählen</button><span class="small muted" style="align-self:center">Strich = heute. Antippen ändert das Budget.</span></div></div>`;
}
function lbCatsDialog(){
  const Y = lbCycle(), cur = new Set(lbCats(Y.bm).map(c => c.id));
  const cs = D.cats.filter(c => !c.archived && !c.wid && gSec(c).k !== 'spar').sort((a, b) => (+(C.m[Y.bm]?.plan?.[b.id]) || 0) - (+(C.m[Y.bm]?.plan?.[a.id]) || 0));
  dialog(`<h3>Alltags-Kategorien</h3><p class="small muted" style="margin-top:-4px">Welche Kategorien sollen auf der Startseite bis zum Lohn erscheinen?</p>
    <div style="max-height:50vh;overflow:auto">${cs.map(c => `<label class="chk"><input type="checkbox" data-lbc="${c.id}" ${cur.has(c.id) ? 'checked' : ''}> ${esc(c.name)} <span class="small muted">· Budget CHF ${chf0(+(C.m[Y.bm]?.plan?.[c.id]) || 0)}</span></label>`).join('')}</div>
    <div class="acts"><button class="btn ghost" data-dlg="auto">Automatisch</button><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Speichern</button></div>`,
  k => { if(k === 'cancel') return; const s = lbS();
    if(k === 'auto') delete s.lohnCats; else s.lohnCats = [...document.querySelectorAll('[data-lbc]')].filter(x => x.checked).map(x => x.dataset.lbc);
    save(); render(); });
}
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'start' && !$('#main .lbcard')){ const t = $('#main .todaycard'); const h = lbCard(); if(h){ t ? t.insertAdjacentHTML('afterend', h) : $('#main')?.insertAdjacentHTML('afterbegin', h); } } }catch(e){ console.warn(e); }
  return r; })(render);
document.addEventListener('click', e => { const a = e.target.closest?.('[data-act="flautom"],[data-act="lbcats"]'); if(!a || !D) return; e.stopPropagation();
  if(a.dataset.act === 'flautom') atDialog(); else lbCatsDialog(); }, true);
