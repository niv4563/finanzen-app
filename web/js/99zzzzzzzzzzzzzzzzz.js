/* =====================================================================
   1.97 – STABILISIERUNG ETAPPE 1: ZENTRALER KERN
   Ursachen, die hier an der Wurzel behoben werden:
   (1) calc() rechnete Kontostände aus einem alten Startsaldo + Budget hoch (Simulation seit 1.0),
       während andere Seiten den echten Stand aus Wallet/Bank zeigten → verschiedene Werte für
       Liquidität, Nettovermögen, Schulden, «frei für Wünsche».
       → calc() wird jetzt am echten Kontostand verankert (Vergangenheit = echte Monatsendstände,
         laufender Monat = echter Monatsanfang + erwarteter Monatsfluss, Zukunft rechnet weiter).
   (2) Drei Kontostand-Regeln (bankBalance, balAt, accBal) mit verschiedenen Buchungsarten.
       → eine Regel txDelta() für die Saldoveränderung jeder Buchung, balAt() darauf aufgebaut.
   (3) Kreditkarte = «Schuld», sobald ein Betrag offen war – auch wenn jede Abrechnung ganz bezahlt
       wird. Käufe aus Wallet wurden nicht als «seit der Abrechnung gekauft» erkannt.
       → Schuld ist nur, was nach der Fälligkeit offen bleibt (kkCardInfo/kkTot/calc einheitlich).
         Kein Kartenzins in der Prognose, solange keine Schuld besteht.
   (4) Drei Notgroschen-Rechnungen (reserveInfo, ntgInfo, Finanz-Coach) mit anderen Konten und Zielen;
       Rückstellungen und Eigenheim zählten als Notgroschen.
       → ntgCore(): ein Zweck pro Sparkonto (Notgroschen · Eigenheim · Rückstellungen · anderes),
         Rückstellung abgezogen, ein Ziel (Monate × Ø echte Ausgaben). Alle Seiten nutzen es.
   ===================================================================== */

/* ---------- (2) Eine Regel für Kontostände ---------- */
var balSrc = id => { const an = D?.bal?.[id]; return !an ? null : (an.src==='wallet' ? 'wallet' : 'bank'); };
function txDelta(t, id, src){
  src = src || balSrc(id);
  if(src==='bank') return (t.imp && t.bacc===id) ? (+t.sa || 0) : 0;
  if(t.imp) return 0;                                    // Wallet-Konten: Bankimporte sind dort schon enthalten
  if(isTr(t)){ const v = Math.abs(+t.ta || +t.a || 0); return (t.toAcc===id ? v : 0) - (t.acc===id ? v : 0); }
  return t.acc===id ? (+sv(t) || 0) : 0;
}
var balNow = id => { try{ const b = bankBalance(id); return b ? +b.v : null; }catch(e){ return null; } };
function kernFlows(id){                                   // Saldoveränderung pro Monat (nur bis heute)
  const src = balSrc(id), today = todayIso(), by = {}; if(!src) return null;
  for(const t of D.tx){ if(!t.d || t.d > today) continue; const d = txDelta(t, id, src); if(d) by[t.d.slice(0,7)] = (by[t.d.slice(0,7)]||0) + d; }
  return by;
}
balAt = function(acc, d){
  const now = balNow(acc); if(now==null) return null; const today = todayIso(); if(d >= today) return now;
  const src = balSrc(acc); let v = now;
  for(const t of D.tx){ if(t.d > d && t.d <= today) v -= txDelta(t, acc, src); }
  return r2(v);
};

/* ---------- (3) Kreditkarte: Schuld = nach der Fälligkeit noch offen ---------- */
var isCardAcc = a => !!a && accGrp(a)==='karte' && !(typeof isLoanAcc==='function' && isLoanAcc(a));
kkCardInfo = (prev => function(a){
  const x = prev(a); try{
    const src = balSrc(a.id), today = todayIso();
    let spent = 0; for(const t of D.tx){ if(t.d <= x.lastBill || t.d > today || isTr(t)) continue; const d = txDelta(t, a.id, src); if(d < 0) spent -= d; }
    x.spentSince = r2(Math.max(x.spentSince || 0, spent));
    x.stmt = r2(Math.max(0, x.bal - x.spentSince)); x.rest = x.pastDue ? x.stmt : 0;
  }catch(e){}
  return x;
})(kkCardInfo);
var kkDebtOf = a => { try{ return isCardAcc(a) ? kkCardInfo(a).rest : Math.max(0, -(balNow(a.id) ?? accBal(a))); }catch(e){ return 0; } };
var kkOpen = () => r2(kkAccs().filter(isCardAcc).reduce((s,a)=>s+Math.max(0, -accBal(a)),0));   // offene Abrechnung (noch keine Schuld)
kkTot = () => r2(kkAccs().filter(isCardAcc).reduce((s,a)=>s+kkDebtOf(a),0));     // echte Kartenschuld
var loanAccs = () => D.accounts.filter(a=>!a.archived && a.kind==='debt' && !isCardAcc(a));
function debtCore(){
  const loans = loanAccs().map(a=>({a, v:r2(Math.max(0, -(balNow(a.id) ?? accBal(a)))), card:false}));
  const cards = kkAccs().filter(isCardAcc).map(a=>({a, v:kkDebtOf(a), open:r2(Math.max(0,-accBal(a))), card:true}));
  return {loans, cards, total:r2([...loans,...cards].reduce((s,x)=>s+x.v,0)), cardOpen:r2(cards.reduce((s,x)=>s+x.open,0))};
}

/* ---------- (4) Notgroschen & Reserven: eine Rechnung ---------- */
var ZWECK = [['notgroschen','Notgroschen / Reserve'],['eigenheim','Eigenheim'],['rueck','Rückstellungen (Jahreskosten, Steuern)'],['anderes','Anderes Sparziel']];
var isSaveAcc = a => !a.archived && !a.deleted && a.kind!=='debt' && (accGrp(a)==='sparen' || a.notgroschen || (typeof ntgAcc==='function' && ntgAcc()?.id===a.id));
function accZweck(a){
  if(a.zweck) return a.zweck;
  if(/eigenheim|wohneigentum|haus ?kauf/i.test(a.name)) return 'eigenheim';
  if(a.id==='rueck' || /rückstell|rueckstell|steuer/i.test(a.name)) return 'rueck';
  return 'notgroschen';
}
var _ntgC = {k:null, v:null};
function ntgCore(){
  const today = todayIso(), key = today+'|'+D.tx.length+'|'+JSON.stringify(D.bal||{}).length+'|'+D.accounts.map(a=>a.id+(a.zweck||'')+(a.archived?1:0)).join()+'|'+(D.settings.notMonate||3)+'|'+(D.settings.rueckAcc||'');
  if(_ntgC.k===key) return _ntgC.v;
  const accs = D.accounts.filter(isSaveAcc).map(a=>({a, z:accZweck(a), bal:r2(Math.max(0, balNow(a.id) ?? accBal(a)))}));
  let rk = 0; try{ if(D.settings.rueckAcc) rk = Math.max(0, +(rkState()?.stand) || 0); }catch(e){}
  const rkAcc = accs.find(x=>x.a.id===D.settings.rueckAcc && x.z==='notgroschen'), rkOn = rkAcc ? Math.min(rk, rkAcc.bal) : 0;
  const sum = z => r2(accs.filter(x=>x.z===z).reduce((s,x)=>s+x.bal,0));
  const gross = sum('notgroschen'), held = r2(Math.max(0, gross - rkOn));
  let basis = 0, basisSrc = 'Ø echte Ausgaben über alle Monate, mindestens alle Fixkosten';
  try{ basis = typeof avgOut==='function' ? avgOut(6) : 0; }catch(e){}
  if(!(basis > 0)){ basis = C?.bedarf || 0; basisSrc = 'Ø Bedarf laut Budget (noch zu wenig Buchungen)'; }
  const months = D.settings.notMonate || 3, target = basis > 0 ? Math.round(basis*months/100)*100 : 0;
  const v = {accs, gross, rueckDarauf:r2(rkOn), held, eigenheim:sum('eigenheim'), rueck:sum('rueck'), anderes:sum('anderes'),
    basis:r2(basis), basisSrc, months, target, gap:r2(Math.max(0, target-held)), mon: basis>0 ? held/basis : 0, ok: target>0 && held >= target - 0.5, known: basis>0};
  _ntgC.k = key; _ntgC.v = v; return v;
}
reserveInfo = function(){ const n = ntgCore(); return {amt:n.held, bed:n.basis||1, mon:n.mon, target:n.target, goal:n.months, core:n}; };
ntgInfo = function(){ const n = ntgCore(), a = n.accs.find(x=>x.z==='notgroschen')?.a || null;
  return {a, cur:n.held, tgt:n.target, gap:n.gap, mon: n.gap>0 ? Math.max(100, Math.ceil(n.gap/12/50)*50) : 0, ok:n.ok}; };
coachState = (prev => function(){ const s = prev(); try{ const n = ntgCore(); s.reserve = n.held; s.monthsRes = n.mon;
  if(Array.isArray(s.debts)) s.debts = s.debts.filter(d=>!isCardAcc(d.a) || kkDebtOf(d.a) > 0.5).map(d=>isCardAcc(d.a) ? {...d, bal:kkDebtOf(d.a)} : d);
  s.debtTotal = r2((s.debts||[]).filter(d=>!d.full).reduce((t,d)=>t+(+d.bal||0),0)); }catch(e){} return s; })(coachState);

/* ---------- (1) calc() am echten Kontostand verankern ---------- */
function kernAnchor(res){
  const today = todayIso(), T = TODAY;
  res.anchored = {};
  for(const a of D.accounts){
    const now = balNow(a.id); if(now==null) continue;
    const by = kernFlows(a.id) || {};
    const ms = res.months.filter(m=>m<=T).sort().reverse();   // rückwärts ab heute
    let after = 0;                                             // Fluss aller Monate nach dem betrachteten
    for(const ym of ms){ const x = res.m[ym]?.acc?.[a.id]; const f = by[ym] || 0;
      if(x && !x.istSet){ const end = r2(now - after), start = r2(end - f);
        if(ym===T){ const flow = x.end - x.start + (x.interest||0); x.start = start; x.interest = kernInt(a, start); x.end = r2(start + flow - x.interest); x.real = 'start'; }
        else { x.start = start; x.end = end; x.interest = 0; x.real = 'ende'; } }
      after += f; }
    let carry = res.m[T]?.acc?.[a.id]?.end;                    // Zukunft: ab dem verankerten Monatsende weiter
    for(const ym of res.months.filter(m=>m>T)){ const x = res.m[ym]?.acc?.[a.id]; if(!x || carry==null) break; if(x.istSet) break;
      const flow = x.end - x.start + (x.interest||0); x.start = r2(carry); x.interest = kernInt(a, x.start); x.end = r2(x.start + flow - x.interest); carry = x.end; }
    res.anchored[a.id] = true;
  }
  const live = D.accounts.filter(a=>!a.archived);                // archivierte (z. B. abbezahlte) Konten zählen nicht mehr
  for(const ym of res.months){ const m = res.m[ym];
    m.netto = live.reduce((s,a)=>s+(m.acc[a.id]?.end||0),0);
    m.liquid = live.filter(a=>a.liquid).reduce((s,a)=>s+(m.acc[a.id]?.end||0),0);
    m.schulden = live.filter(a=>a.kind==='debt').reduce((s,a)=>{
      if(isCardAcc(a)) return s - (ym<=T ? (ym===T ? kkDebtOf(a) : 0) : (kkDebtOf(a) > 0.5 ? Math.max(0, -(m.acc[a.id]?.end||0)) : 0));
      if(ym===T && res.anchored[a.id]) return s + Math.min(0, balNow(a.id) || 0);   // heute: echter Stand, ohne Zins bis Monatsende
      return s + Math.min(0, m.acc[a.id]?.end||0); }, 0);
    m.schuldenfrei = m.schulden > -DEBT_TOL;
    m.frei = m.liquid - res.reserveZiel - (D.settings.puffer||0) - (m.topf||0);
  }
}
var kernInt = (a, start) => (a.rate && start < 0 && (!isCardAcc(a) || kkDebtOf(a) > 0.5)) ? -start*a.rate/1200 : 0;
calc = (prev => function(){
  const r = prev();
  try{ const n = ntgCore(); if(n.target > 0) r.reserveZiel = n.target; imTempo(() => kernAnchor(r)); C = r; if(typeof wishPlan==='function') wishPlan(); }
  catch(e){ console.warn('Kern', e); }
  return r;
})(calc);

/* ---------- Anzeige: Schulden ehrlich, Reserven aufgeschlüsselt ---------- */
function debtListHtml(){
  const K = debtCore(), rows = [];
  for(const x of K.loans) rows.push(`<div class="li"><span class="sp">${esc(x.a.name)}<br><span class="small muted">${x.a.rate?x.a.rate+' % Zins':'ohne Zins'}</span></span><b class="num ${x.v>0.5?'neg':'pos'}">${x.v>0.5?'CHF '+chf0(x.v):'schuldenfrei ✓'}</b></div>`);
  for(const x of K.cards) rows.push(`<div class="li"><span class="sp">${esc(x.a.name)}<br><span class="small muted">${x.v>0.5 ? 'nach der Fälligkeit noch offen – das ist eine Schuld' : x.open>0.5 ? `offene Abrechnung CHF ${chf0(x.open)} – wird bezahlt, keine Schuld` : 'nichts offen'}</span></span><b class="num ${x.v>0.5?'neg':'pos'}">${x.v>0.5?'CHF '+chf0(x.v):'keine Schuld ✓'}</b></div>`);
  return rows.join('') || '<p class="muted">Keine Kredite und keine Kreditkarten erfasst.</p>';
}
cardDebts = function(){
  const K = debtCore(); if(!K.loans.length && !K.cards.length) return '';
  const zins = K.loans.reduce((s,x)=>s+x.v*(x.a.rate||0)/1200,0) + K.cards.reduce((s,x)=>s+x.v*(x.a.rate||12)/1200,0);
  return `<div class="xcard"><div class="ah"><div><h3>Schulden</h3><span class="small muted">Nur was wirklich geschuldet ist – eine Kartenabrechnung, die du bezahlst, zählt nicht.</span></div></div>
    <div class="kpibig"><div><span class="small muted">Total</span><b class="num ${K.total>0.5?'out':''}">CHF ${chf(K.total)}</b></div><div class="r"><span class="small muted">Zinsen pro Monat ca.</span><b class="num" style="font-size:16px">CHF ${chf(zins)}</b></div></div>
    <div class="list">${debtListHtml()}</div></div>`;
};
cardCredit = (prev => function(){ return prev().replace(/Schuld CHF/g, 'offen CHF'); })(cardCredit);
vKonten = (prev => function(){
  let h = prev();
  h = h.replace(/(<div class="card"><h3>Schulden<\/h3><div class="list">)[\s\S]*?(<\/div>\s*<p class="small muted" style="margin-bottom:0">)/, (m, a, b)=>a + debtListHtml() + b);
  return h.replace(/(<div class="grid g2 mt">)/, ntgCardHtml() + '$1');
})(vKonten);
function ntgCardHtml(){
  const n = ntgCore(); if(!n.accs.length) return '';
  const pct = n.target > 0 ? Math.min(100, Math.round(n.held/n.target*100)) : 0;
  const row = (l, v, cls='') => `<div class="li"><span class="sp">${l}</span><b class="num ${cls}">CHF ${chf0(v)}</b></div>`;
  return `<div class="card mt kern-ntg"><h3>Reserven & Sparziele</h3>
    <p class="small muted">Getrennt nach Zweck – nichts zählt doppelt. Geplante Sparbeträge sind hier nicht enthalten, nur was heute auf den Konten liegt.</p>
    <div class="list">
      ${row('<b>Notgroschen</b> (frei verfügbar für Unerwartetes)', n.held)}
      ${n.rueckDarauf>0.5 ? row('<span class="muted">davon abgezogen: Rückstellung auf demselben Konto</span>', -n.rueckDarauf) : ''}
      ${row('Eigenheim', n.eigenheim)}${n.rueck>0.5 ? row('Rückstellungen (eigenes Konto)', n.rueck) : ''}${n.anderes>0.5 ? row('Andere Sparziele', n.anderes) : ''}
    </div>
    ${n.known ? `<p class="small" style="margin:8px 0 2px">Notgroschen-Ziel: <b>CHF ${chf0(n.target)}</b> = ${n.months} × CHF ${chf0(n.basis)} <span class="muted">(${esc(n.basisSrc)})</span> · erreicht <b>${pct} %</b>${n.gap>0.5?` · fehlt CHF ${chf0(n.gap)}`:' ✓'}</p>${typeof rkBar==='function'?rkBar(pct, n.ok?'#1baf7a':'#eb6834'):''}`
      : '<p class="small neg">Ziel nicht berechenbar: Es fehlen Buchungen und ein Budget, um die monatlichen Ausgaben zu kennen.</p>'}
    <details class="mt"><summary class="small">Zweck der Sparkonten festlegen</summary>
      ${n.accs.map(x=>`<label class="li"><span class="sp">${esc(x.a.name)} <span class="small muted">CHF ${chf0(x.bal)}</span></span><select data-act="kzweck" data-id="${esc(x.a.id)}">${ZWECK.map(([k,l])=>`<option value="${k}" ${x.z===k?'selected':''}>${l}</option>`).join('')}</select></label>`).join('')}
    </details></div>`;
}
document.addEventListener('change', e=>{ const s = e.target.closest?.('[data-act="kzweck"]'); if(!s || !D) return;
  const a = D.accounts.find(x=>x.id===s.dataset.id); if(!a) return; a.zweck = s.value; _ntgC.k = null; save(); calc(); render(); toastMsg(`${a.name}: ${ZWECK.find(z=>z[0]===s.value)[1]}`); }, true);

/* ---------- Versionsnummer nur unter Einstellungen › Daten & Sicherheit ---------- */
appCard = (prev => function(){ const h = prev(); if(h) return h;
  return `<div class="card mt"><h3>App</h3><p class="small">Version <b>${esc(BUILD.version||'')}</b>${BUILD.build?` · Build ${esc(BUILD.build)}`:''}</p></div>`; })(appCard);

/* ---------- Keine erfundenen Kosten im Budget ----------
   Ursache: applyUpgrades() (Nov 2026) legte geschätzte Jahreskosten ohne Grundlage direkt ins Budget.
   Unveränderte Schätzungen werden zu Vorschlägen (D.yearlySug) – nichts wird gelöscht, nichts zählt ohne Zustimmung. */
var isEstY = x => x && /schätzung/i.test(x.name||'') && ((x.id==='y_haftpflicht' && +x.amount===250) || (x.id==='y_velo' && +x.amount===150));
function kernMigrate(){
  if(!D || D.flags?.kern197) return;
  D.yearlySug ??= [];
  for(const x of [...(D.yearly||[])]) if(isEstY(x)){ D.yearly.splice(D.yearly.indexOf(x),1); if(!D.yearlySug.some(y=>y.id===x.id)) D.yearlySug.push(x); }
  D.flags = {...(D.flags||{}), kern197:true};
}
applyUpgrades = (prev => function(){ const before = new Set((D?.yearly||[]).map(x=>x.id)); prev();
  try{ if(D){ D.yearlySug ??= []; for(const x of [...D.yearly]) if(!before.has(x.id) && isEstY(x)){ D.yearly.splice(D.yearly.indexOf(x),1); if(!D.yearlySug.some(y=>y.id===x.id)) D.yearlySug.push(x); } } }catch(e){} })(applyUpgrades);
calc = (prev => function(){ try{ kernMigrate(); }catch(e){} return prev(); })(calc);
rkTopfHtml = (prev => function(compact){ const h = prev(compact); const L = D?.yearlySug||[]; if(compact || !L.length) return h;
  return `<div class="card mt"><h3>Vorschläge – noch nicht im Budget</h3><p class="small muted">Diese Jahreskosten hat die App früher geschätzt. Sie zählen erst, wenn du sie übernimmst – am besten mit dem Betrag aus deiner Police oder Rechnung.</p>
    <div class="list">${L.map(x=>`<div class="li"><span class="sp">${esc(x.name)}<br><span class="small muted">CHF ${chf0(x.amount)} pro Jahr · fällig im ${['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'][x.month-1]||x.month}</span></span><button class="btn sm" data-act="ysug" data-do="ok" data-id="${esc(x.id)}">Übernehmen</button><button class="btn sm ghost" data-act="ysug" data-do="no" data-id="${esc(x.id)}">Verwerfen</button></div>`).join('')}</div></div>` + h; })(rkTopfHtml);
document.addEventListener('click', e=>{ const b = e.target.closest?.('[data-act="ysug"]'); if(!b || !D) return; e.stopPropagation();
  const i = (D.yearlySug||[]).findIndex(x=>x.id===b.dataset.id); if(i<0) return; const x = D.yearlySug.splice(i,1)[0];
  if(b.dataset.do==='ok'){ x.name = x.name.replace(/\s*\(Schätzung[^)]*\)/i,'').trim(); x.from = ymAdd(TODAY,1); D.yearly.push(x); toastMsg(`${x.name}: ab ${ymLabel(x.from)} im Budget`); }
  else toastMsg(`${x.name} verworfen`);
  save(); calc(); render(); }, true);

/* ---------- 1.97.2: Nichts Altes aufwärmen ----------
   Ursachen: (a) Der Excel-Import (1.96) übernahm standardmässig eine Schuldenliste aus einem versteckten,
   veralteten Blatt und legte daraus Schulden-Konten an. (b) Der Kreditkarten-Wächter behandelte alle Konten
   der Art «Kreditkarten & Kredite» als Kreditkarte – auch Kredite und private Schulden. (c) Er plante bei einem
   «Rest» selbst eine Abzahlung ins Budget ein, ohne zu fragen.
   Korrektur: Solche Konten ohne jede Buchung und ohne Bankstand werden als abbezahlt archiviert und ausgeblendet
   (nicht gelöscht); der Wächter prüft nur echte Karten; Abzahlungen werden nur noch vorgeschlagen. */
var CARD_NAME = /karte|card|visa|master|amex|american express|cumulus|supercard|maestro|kreditk/i;
var accHasData = a => !!D.bal?.[a.id] || D.tx.some(t=>t.acc===a.id || t.bacc===a.id || t.toAcc===a.id);
isCardAcc = a => !!a && a.kind==='debt' && accGrp(a)==='karte' && !(typeof isLoanAcc==='function' && isLoanAcc(a)) && (CARD_NAME.test(a.name||'') || accHasData(a) || a.billDay || a.dueDay);
kkAccs = () => D.accounts.filter(a=>!a.archived && isCardAcc(a));
var isStaleImportDebt = a => a && a.kind==='debt' && !a.archived && !accHasData(a) && (a.xl96 || (/^k/.test(a.id) && !(+a.rate) && !(+a.out) && !a.abos && a.liquid===false && !Object.keys(a.outM||{}).length && (+a.start||0) < 0));
function kernMigrate2(){
  if(!D || D.flags?.kern1972) return;
  const done = [];
  for(const a of D.accounts) if(isStaleImportDebt(a)){ a.archived = true; a.paidOff = todayIso(); done.push(a.name); }
  const K = PL(); if(K.kkAutoAt){ delete K.kkAutoAt; delete K.kkAutoRest; K.kkAmt = 0; K.kkAutoUndone = todayIso(); }
  D.flags = {...(D.flags||{}), kern1972:true};
  try{ if(K.kkAutoUndone && typeof flSync==='function' && FL().nodes.length) flSync(); }catch(e){}
}
calc = (prev => function(){ try{ kernMigrate2(); }catch(e){} return prev(); })(calc);
kkAutoRepay = function(){ return false; };   // keine Budgetänderung ohne Zustimmung
// Komplett ausgeblendet: kein Hinweis, die archivierten Konten erscheinen nirgends mehr (Daten bleiben gespeichert).
// Excel-Import: Schuldenliste nur auf ausdrücklichen Wunsch, Abos mit Preis 0 nicht übernehmen
xlsxPlans3 = (prev => function(sheets){ const r = prev(sheets); try{ if(S._xlX){ S._xlX.debtsOn = false; S._xlX.abos = S._xlX.abos.filter(a=>a.price > 0);
  const hid = new Set((sheets||[]).filter(s=>s.hidden).map(s=>s.name)); S._xlX.debtsHidden = S._xlX.debts.some(d=>hid.has(d.sheet)); } }catch(e){} return r; })(xlsxPlans3);
xlDialog3 = (prev => function(plans){ const r = prev(plans); try{ const c = $('#x96d'); if(c){ c.checked = false;
  const t = c.closest('label')?.querySelector('.small.muted'); if(t) t.insertAdjacentHTML('afterbegin', `<b class="neg">Möglicherweise veraltet${S._xlX?.debtsHidden?' (aus einem ausgeblendeten Blatt)':''} – nur einschalten, wenn diese Schulden heute noch offen sind.</b> `); }
  const ab = $('#x96a')?.closest('label')?.querySelector('.small.muted'); if(ab) ab.innerHTML = ab.innerHTML.replace(' Abos mit Preis 0 werden pausiert übernommen.', ' Abos mit Preis 0 werden nicht übernommen.'); }catch(e){} return r; })(xlDialog3);
xlApplyExtras = (prev => function(){ const X = S._xlX; const m = prev(); try{ for(const a of D.accounts) if(a.kind==='debt' && a.startYm===TODAY && !a.xl96 && /^k/.test(a.id) && !accHasData(a) && X?.debts?.some(d=>d.name===a.name)) a.xl96 = 1; }catch(e){} return m; })(xlApplyExtras);
