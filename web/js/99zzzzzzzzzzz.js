/* =====================================================================
   1.91.0  EIN BUDGET – DREI ANSICHTEN · RECHNUNGEN ALS EIGENER BEREICH
   - Übersicht, Planen und Geldfluss rechnen mit denselben Zahlen: dem Budget
     inkl. Rückstellung Jahreskosten und Rechnungen/Abos, die ins Budget kommen
     (C.m[ym].plan). Vorher rechneten Geldfluss und Abstimmung nur mit den
     eingetippten Beträgen.
   - Alle drei Seiten zeigen denselben Monat.
   - Oben überall dasselbe Band wie in der Excel-Tabelle: Fixe Ausgaben ·
     Persönliche Ausgaben · Sparen / Anlagen · Restbetrag.
   - Übersicht: Jahrestabelle im Aufbau der Excel-Tabelle (Reihenfolge der Zeilen
     und Bereiche wie beim Import).
   - Rechnungen: eigener Bereich im Menü und in der Unterleiste, offene nach
     Dringlichkeit, Geld bis zum Lohn, Verbesserungen mit einem Tipp.
   ===================================================================== */

/* ---------- Eine Quelle für alle Budget-Zahlen ---------- */
var BD_SEC = [{k:'fix', n:'Fixe Ausgaben', c:'#2f9a5a'}, {k:'pers', n:'Persönliche Ausgaben', c:'#d9822b'}, {k:'spar', n:'Sparen / Anlagen', c:'#2f6fbf'}];
var bdVal = (cid, ym) => { const m = C?.m?.[ym]; return m?.plan ? (+m.plan[cid] || 0) : (+(D.plan?.[cid]?.[ym]) || 0); };
var bdCats = () => D.cats.filter(c=>!c.archived && !c.wid && !c.deleted && c.group!=='inc');
bfIsFix = (prev => c => c?.xsec ? c.xsec==='fix' : prev(c))(bfIsFix);
var bdSec = c => c.xsec || (c.group==='spar' ? 'spar' : bfIsFix(c) ? 'fix' : 'pers');
function bdNums(ym){
  const R = {ym, inc:+(D.income?.[ym]) || 0, fix:0, pers:0, spar:0, extra:0, rows:[], adds:[]};
  for(const c of bdCats()){ const v = bdVal(c.id, ym), dp = +(D.plan?.[c.id]?.[ym]) || 0; if(Math.abs(v) < 0.005 && Math.abs(dp) < 0.005) continue;
    const s = bdSec(c); R[s] += v; R.rows.push({c, v, s, add:v - dp}); if(v - dp > 0.5){ R.extra += v - dp; R.adds.push(c.name); } }
  R.aus = R.fix + R.pers + R.spar; R.rest = R.inc - R.aus; return R;
}
// Geldfluss: Beträge der Kästchen und Drähte aus demselben Budget
flBud = (prev => (cats, ym) => { let s = 0; const rest = [];
  for(const c of cats){ if(typeof c==='string' && !c.startsWith('abo:') && C?.m?.[ym]?.plan) s += +(C.m[ym].plan[c]) || 0; else rest.push(c); }
  return s + (rest.length ? prev(rest, ym) : 0); })(flBud);
// Was im Budget steht, aber im Geldfluss fehlt – auch die Rückstellung
flCoverage = (prev => function(ym = TODAY){ const R = prev(ym);
  try{ const F = FL(), cov = new Set(); F.nodes.filter(n=>n.t==='exp').forEach(n=>flExpCats(n).forEach(c=>cov.add(c))); F.edges.forEach(e=>(e.cats||[]).forEach(c=>cov.add(c)));
    for(const c of bdCats()){ if(cov.has(c.id) || R.miss.some(m=>m.c===c.id)) continue; const v = bdVal(c.id, ym), nx = [1,2].some(i=>bdVal(c.id, ymAdd(ym,i)) > 0.5);
      if(v < 0.5 && !nx) continue; R.miss.push({k:'cat', c:c.id, v, t:catName(c.id), g:gSec(c).k}); R.tot = (R.tot||0) + v; }
    R.pct = R.tot ? Math.round((R.ok||0)/R.tot*100) : 100; }catch(e){}
  return R; })(flCoverage);
bfCats = (prev => function(from){ const r = prev(from), ms = bfMonths(from), have = new Set(r.map(c=>c.id));
  const add = bdCats().filter(c=>!have.has(c.id) && ms.some(m=>bdVal(c.id, m) > 0.5));
  return add.length ? bdCats().filter(c=>have.has(c.id) || add.includes(c)) : r; })(bfCats);
bfCheck = function(ym){
  const P = flPlan(ym), F = FL(), inc = F.nodes.filter(n=>n.t==='inc').reduce((a,n)=>a+flIncomeOf(n, ym),0), N = bdNums(ym);
  const main = F.nodes.find(n=>n.t==='acc' && n.ref===(flpMain() || mainAcc()?.id));
  const out = main ? flOut(main.id).reduce((a,e)=>a+(P.E[e.id]||0),0) : 0, inn = main ? flIn(main.id).reduce((a,e)=>a+(P.E[e.id]||0),0) : 0;
  const diff = []; if(main && Math.abs(out - N.aus) > 1) diff.push(`Geldfluss verteilt CHF ${chf0(out)}, Budget CHF ${chf0(N.aus)}`);
  if(main && Math.abs(inn - inc) > 1) diff.push(`Einkommen im Geldfluss CHF ${chf0(inn)} statt CHF ${chf0(inc)}`);
  return {ym, inc, fix:N.fix, pers:N.pers, spar:N.spar, aus:N.aus, rest:inc - N.aus, out, ok:!diff.length, diff};
};
syncCheck = (prev => function(ym){ const R = prev(ym);
  try{ const N = bdNums(R.ym); R.budTot = N.aus; R.sparBud = N.spar; R.restPlan = R.incPlan - N.aus; R.bd = N; }catch(e){}
  return R; })(syncCheck);

/* ---------- Ein Monat für Übersicht, Planen und Geldfluss ---------- */
var BD_VIEWS = ['budget','budgetedit','geldfluss'];
render = (prev => function(){
  try{ if(D && BD_VIEWS.includes(S.view)){
      if(S.view==='geldfluss'){ if(S.flYm && S.flYm!==S._bdYm) S.ym = S.flYm; else if(S.ym && S.ym!==S._bdYm) S.flYm = S.ym; }
      else if(S.ym && S.ym!==S._bdYm) S.flYm = S.ym;
      S._bdYm = S.view==='geldfluss' ? flYm() : S.ym; } }catch(e){}
  return prev.apply(this, arguments); })(render);
var bdYm = () => S.view==='geldfluss' ? flYm() : (S.ym || TODAY);

/* ---------- Band oben: wie die Kopfzeilen der Excel-Tabelle ---------- */
function bdBandHtml(ym){
  const N = bdNums(ym), tot = Math.max(N.inc, N.aus) || 1, pct = v => N.inc ? Math.round(v/N.inc*100) : 0;
  const seg = (v, c, t) => v > 0.5 ? `<span class="bdseg" style="width:${(v/tot*100).toFixed(2)}%;background:${c}" title="${esc(t)} CHF ${chf0(v)}"></span>` : '';
  const leg = BD_SEC.map(s=>`<span class="bdl"><i style="background:${s.c}"></i>${s.n} <b>CHF ${chf0(N[s.k])}</b><em>${pct(N[s.k])} %</em></span>`).join('');
  const over = N.rest < -0.5;
  return `<div class="card bdband" id="bdband">
    <div class="row bdtop"><b>Budget ${ymLabel(ym)}</b><span class="sp"></span><span class="small">Einkommen <b>CHF ${chf0(N.inc)}</b> · Ausgaben <b>CHF ${chf0(N.aus)}</b> · <span class="${over?'neg':'pos'}">${over?'zu viel verplant':'Restbetrag (nicht zugewiesen)'} <b>CHF ${chf0(N.rest)}</b></span></span></div>
    <div class="bdbar ${over?'over':''}">${BD_SEC.map(s=>seg(N[s.k], s.c, s.n)).join('')}${N.rest > 0.5 ? `<span class="bdseg rest" style="width:${(N.rest/tot*100).toFixed(2)}%" title="Restbetrag CHF ${chf0(N.rest)}"></span>` : ''}</div>
    <div class="bdleg small">${leg}<span class="bdl"><i class="rest"></i>Restbetrag <b class="${over?'neg':''}">CHF ${chf0(N.rest)}</b></span></div>
    ${N.extra > 0.5 ? `<p class="small muted" style="margin:6px 0 0">Darin CHF ${chf0(N.extra)} zusätzlich zu den eingetippten Beträgen – aus Jahreskosten, Rechnungen und Abos (${esc(N.adds.slice(0,3).join(', '))}${N.adds.length>3?' …':''}). So reicht das Geld, wenn die Rechnung kommt.</p>` : ''}
    <p class="small muted" style="margin:4px 0 0">Gleiche Zahlen in Übersicht, Planen und Geldfluss – nur anders dargestellt.</p></div>`;
}

/* ---------- Übersicht: Jahrestabelle im Aufbau der Excel-Tabelle ---------- */
function bdOrder(){
  const xr = D.settings?.xlRows || [], pos = {}; xr.forEach((r, i)=>{ if(!(r.c in pos)) pos[r.c] = i; });
  return (a, b) => (a.c.id in pos ? pos[a.c.id] : 1e4 + D.cats.indexOf(a.c)) - (b.c.id in pos ? pos[b.c.id] : 1e4 + D.cats.indexOf(b.c));
}
function bdXlHtml(year){
  const ms = Array.from({length:12}, (_,i)=>`${year}-${String(i+1).padStart(2,'0')}`), NN = ms.map(bdNums), xr = new Set((D.settings?.xlRows||[]).map(r=>r.c));
  const cats = new Map(); NN.forEach(N=>N.rows.forEach(r=>{ if(!cats.has(r.c.id)) cats.set(r.c.id, {c:r.c, s:r.s}); }));
  const cell = (v, cls='', attr='') => `<td class="num ${cls}" ${attr}>${Math.abs(v) < 0.5 ? '–' : chf0(v)}</td>`;
  const tot = f => cell(NN.reduce((a,N)=>a+f(N),0), 'tot');
  const row = (lab, f, cls='') => `<tr class="${cls}"><th>${lab}</th>${NN.map(N=>cell(f(N), f(N) < -0.5 ? 'neg' : '')).join('')}${tot(f)}</tr>`;
  const sort = bdOrder(), xlOn = xr.size > 0;
  const body = BD_SEC.map(s=>{ const rs = [...cats.values()].filter(x=>x.s===s.k).sort(sort);
    if(!rs.length) return '';
    return `<tr class="bdsec" style="--sc:${s.c}"><th>${s.n}</th>${NN.map(N=>cell(N[s.k])).join('')}${tot(N=>N[s.k])}</tr>` +
      rs.map(({c})=>`<tr><th><span class="bdcn">${esc(c.name)}</span>${xlOn && !xr.has(c.id) ? '<span class="bdnx">nicht in der Excel-Tabelle</span>' : ''}</th>${ms.map((m, i)=>{ const r = NN[i].rows.find(x=>x.c.id===c.id), v = r ? r.v : 0, add = r ? r.add : 0;
        return cell(v, add > 0.5 ? 'plus' : '', `data-act="budedit" data-c="${c.id}" data-ym="${m}" title="${add > 0.5 ? `davon CHF ${chf0(add)} aus Jahreskosten, Rechnungen oder Abos` : 'Antippen zum Ändern'}"`); }).join('')}${tot(N=>(N.rows.find(x=>x.c.id===c.id)?.v)||0)}</tr>`).join(''); }).join('');
  return `<details class="card bdxl" id="bdxl" ${S.bdxlClosed ? '' : 'open'}><summary><h3>Budget ${year} – Aufbau wie deine Excel-Tabelle</h3></summary>
    <p class="small muted" style="margin:0 0 6px">Dieselben Zahlen wie oben, in der Reihenfolge deiner Tabelle. <span class="bdplus">Grün markiert</span> = enthält Jahreskosten, Rechnungen oder Abos. Antippen ändert den Betrag.${xlOn ? '' : ' Nach dem nächsten Excel-Import stehen die Zeilen in derselben Reihenfolge wie in deiner Datei.'}</p>
    <div class="ytable bdxlt"><table><thead><tr><th></th>${ms.map(m=>`<th class="num">${MS[+m.slice(5)-1]}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
      <tr class="bdsec" style="--sc:#5b6b82"><th>Übergeordnet</th>${ms.map(()=>'<td></td>').join('')}<td></td></tr>
      ${row('Restbetrag (nicht zugewiesen)', N=>N.rest, 'bdrest')}${row('Einkommen (netto)', N=>N.inc)}${row('Ausgaben', N=>N.aus)}
      ${body}</tbody></table></div></details>`;
}
document.addEventListener('toggle', ev=>{ if(ev.target?.id==='bdxl') S.bdxlClosed = !ev.target.open; }, true);
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && BD_VIEWS.includes(S.view) && !$('#bdband')){ const m = $('#main'); if(m){
      const anchor = m.querySelector('#synccard') || m.querySelector('.hubtabs'); const h = bdBandHtml(bdYm());
      anchor ? anchor.insertAdjacentHTML('afterend', h) : m.insertAdjacentHTML('afterbegin', h);
      if(S.view==='budget' && !$('#bdxl')) $('#bdband').insertAdjacentHTML('afterend', bdXlHtml((S.ym || TODAY).slice(0,4))); } } }catch(e){ console.warn(e); }
  return r; })(render);

/* ---------- Excel-Import: Reihenfolge und Bereich jeder Zeile merken ---------- */
var bdSecOf = s => { s = String(s||'').toLowerCase(); return /fix/.test(s) ? 'fix' : /spar|anlage|vorsorge|invest/.test(s) ? 'spar' : /pers|leben|freizeit|variab|wünsch|wunsch/.test(s) ? 'pers' : null; };
xlsxApply3 = (prev => function(sel, von, bis, map, mapping, o){ const r = prev.apply(this, arguments);
  try{ const rows = [];
    for(const m of mapping||[]){ const id = map?.[m.lab]; const c = id && D.cats.find(x=>x.id===id && !x.deleted); if(!c || c.group==='inc') continue;
      const s = bdSecOf(m.sec); if(s){ if(s==='spar' || c.group!=='spar') c.xsec = s; } if(!rows.some(x=>x.c===c.id)) rows.push({c:c.id, sec:s, lab:m.lab}); }
    if(rows.length){ D.settings.xlRows = rows; save(); } }catch(e){ console.warn(e); }
  return r; })(xlsxApply3);

/* ===================================================================
   RECHNUNGEN – eigener Bereich
   =================================================================== */
(() => {
  // aus «Kommende Zahlungen» herauslösen
  const z = HUBS.find(h=>h.k==='zahl'); if(z) z.tabs = z.tabs.filter(t=>t[0]!=='rechnungen');
  TITLES.rechnungen = 'Rechnungen';
  // Menü: gleich nach «Buchungen»
  const first = NAV4.find(s=>s[0]===null) || NAV4[0];
  if(first && !NAV4.some(s=>s[1].some(it=>it[0]==='rechnungen'))){ const i = first[1].findIndex(it=>it[0]==='buchungen'); first[1].splice(i >= 0 ? i+1 : 1, 0, ['rechnungen', ICON.bill || ICON.list, 'Rechnungen']); }
  // Unterleiste (Handy)
  for(const t of TABS) if(Array.isArray(t[3])) t[3] = t[3].filter(v=>v!=='rechnungen');
  if(!TABS.some(t=>t[0]==='rechnungen')){ const i = TABS.findIndex(t=>t[0]==='budget'); TABS.splice(i >= 0 ? i+1 : TABS.length, 0, ['rechnungen', ICON.bill || ICON.list, 'Rechnungen', ['rechnungen']]); }
})();

var rcDays = d => Math.round((new Date(d+'T12:00:00') - new Date(todayIso()+'T12:00:00'))/864e5);
var RC_YEARLY = /serafe|billag|strassenverkehr|verkehrssteuer|motorfahrzeug|fahrzeugsteuer|haftpflicht|hausrat|vignette|kehricht|abwasser|grundgebühr|feuerwehr|hundesteuer|jahresbeitrag|jahresgebühr|mitgliederbeitrag|versicherung/i;
function rcState(){
  const B = D.bills || [], open = B.filter(b=>b.status==='offen'), pd = nextPayday()?.d || null, today = todayIso();
  open.forEach(b=>{ b._P = billPay(b); });
  open.sort((a,b)=>a._P.opt.localeCompare(b._P.opt) || (a.due||'').localeCompare(b.due||''));
  const soon = dAdd(today, 14), late = open.filter(b=>b._P.late), now = open.filter(b=>!b._P.late && (pd ? b._P.opt < pd : b._P.opt <= soon)), pay = open.filter(b=>!b._P.late && pd && b._P.opt === pd), later = open.filter(b=>!b._P.late && (pd ? b._P.opt > pd : b._P.opt > soon));
  const wait = B.filter(b=>b.status==='angewiesen'), paid = B.filter(b=>b.status==='bezahlt').sort((a,b)=>(b.paid||'').localeCompare(a.paid||''));
  const mb = mainAcc() ? bankBalance(mainAcc().id) : null, cash = mb ? +mb.v : null;
  const sum = l => l.reduce((a,b)=>a+(+b.amount||0),0);
  return {open, late, now, pay, later, wait, paid, pd, cash, sum, today, need:sum(late) + sum(now)};
}
function rcTips(R){
  const T = [], hide = D.settings.rcHide || {}, today = todayIso(), inc = +(D.income?.[TODAY]) || Math.max(0, ...Object.values(D.income||{}).map(v=>+v||0));
  const add = (k, lvl, t, d, btn) => { if(hide[k] && hide[k] >= today) return; T.push({k, lvl, t, d, btn}); };
  if(R.late.length) add('late', 'bad', `${R.late.length} Rechnung${R.late.length===1?'':'en'} überfällig`, `${R.late.map(b=>esc(b.creditor)).slice(0,3).join(', ')} – heute zahlen, sonst kommen Mahngebühren dazu (oft CHF 20–30 pro Mahnung). Geht es nicht, beim Absender kurz eine neue Frist abmachen.`, `<button class="btn sm" data-act="billedit" data-id="${R.late[0].id}">Öffnen</button>`);
  if(R.cash != null && R.need > R.cash + 1){ const wait = R.open.filter(b=>!b._P.late && R.pd && b._P.latest >= R.pd && b._P.opt < R.pd);
    add('short', 'bad', 'Bis zum Lohn reicht das Geld nicht für alle Rechnungen', `Vor dem Lohn${R.pd?` (${dShort(R.pd)})`:''} zu zahlen: CHF ${chf0(R.need)} · auf dem Zahlungskonto: CHF ${chf0(R.cash)}.${wait.length?` ${wait.map(b=>esc(b.creditor)).join(', ')} kann bis nach dem Lohn warten.`:''} Nicht mit der Kreditkarte überbrücken – lieber beim Absender um ein paar Tage Aufschub oder eine Ratenzahlung bitten.`); }
  const noCat = R.open.filter(b=>!ownCat(b.cat));
  if(noCat.length) add('nocat', 'warn', `${noCat.length} Rechnung${noCat.length===1?'':'en'} ohne Kategorie`, 'Ohne Kategorie zählt die Rechnung nicht im Budget – dann sieht es so aus, als wäre mehr Geld frei, als es ist.', `<button class="btn sm" data-act="billedit" data-id="${noCat[0].id}">Kategorie wählen</button>`);
  // jährlich wiederkehrend → Jahreskosten
  const seen = new Set();
  for(const b of (D.bills||[]).filter(b=>b.status!=='storniert').slice().reverse()){ const key = bkNorm(b.creditor); if(seen.has(key) || billIsYearly(b)) continue;
    const same = (D.bills||[]).filter(x=>x!==b && bkNorm(x.creditor)===key && x.due && b.due && Math.abs(rcDays(x.due) - rcDays(b.due)) > 300 && Math.abs(rcDays(x.due) - rcDays(b.due)) < 430);
    if(!RC_YEARLY.test(b.creditor) && !same.length) continue; seen.add(key);
    add('y:'+key, 'tip', `${esc(b.creditor)} kommt jedes Jahr`, `In die Jahreskosten aufnehmen: Die App legt dann jeden Monat CHF ${chf0((+b.amount||0)/12)} zurück, und die nächste Rechnung ist schon bezahlt, wenn sie kommt.`, `<button class="btn sm pri" data-act="rcyear" data-id="${b.id}">In Jahreskosten aufnehmen</button>`); }
  // regelmässig (monatlich, vierteljährlich) → geplante Zahlung
  const by = {}; for(const b of D.bills||[]) if(b.due) (by[bkNorm(b.creditor)] ??= []).push(b);
  for(const [k, l] of Object.entries(by)){ if(l.length < 2 || seen.has(k)) continue; const ds = l.map(b=>b.due).sort(), gaps = ds.slice(1).map((d,i)=>rcDays(d) - rcDays(ds[i]));
    if(!gaps.every(g=>g >= 20 && g <= 100)) continue; const name = l[0].creditor, nm = bkNorm(name);
    if((D.plans||[]).some(p=>!p.off && bkNorm(p.name||'').includes(nm.split(' ')[0])) || (D.abos||[]).some(a=>bkNorm(a.name||'').includes(nm.split(' ')[0]))) continue;
    add('r:'+k, 'tip', `${esc(name)} kommt regelmässig`, `Schon ${l.length}× als Rechnung erfasst. Als geplante Zahlung eintragen oder im E-Banking per eBill bzw. Lastschrift zahlen lassen – dann vergisst du sie nie und sie ist im Budget eingeplant.`, `<button class="btn sm" data-go="plaene">Geplante Zahlungen</button>`); }
  // grosse Rechnung
  const big = R.open.filter(b=>inc && +b.amount > inc*0.3 && !billIsYearly(b));
  if(big.length) add('big:'+big[0].id, 'warn', `Grosse Rechnung: ${esc(big[0].creditor)} CHF ${chf0(big[0].amount)}`, 'Passt sie nicht ins Budget dieses Monats, beim Absender eine Ratenzahlung anfragen – das ist meist gratis. Keine Kreditkarte und keinen Kleinkredit dafür nehmen: Dort kostet es 10–14 % Zins.');
  // eBill
  const recent = (D.bills||[]).filter(b=>b.added && rcDays(b.added) > -90);
  if(recent.length >= 3) add('ebill', 'tip', 'eBill einschalten', `In den letzten 3 Monaten ${recent.length} Rechnungen erfasst. Mit eBill im E-Banking (PostFinance › eBill) kommen Rechnungen direkt dorthin, du gibst sie nur noch frei – nichts geht vergessen, keine Mahngebühr.`);
  return T;
}
function vRechnungen(){
  const R = rcState(), tips = rcTips(R), short = R.cash != null && R.need > R.cash + 1;
  const grp = (t, l, sub='') => l.length ? `<div class="card mt rcgrp"><div class="row"><h3 class="sp" style="margin:0">${t}</h3><b class="num">CHF ${chf0(R.sum(l))}</b></div>${sub?`<p class="small muted" style="margin:2px 0 6px">${sub}</p>`:''}<div class="list">${l.map(billRow).join('')}</div></div>` : '';
  const yr = String(new Date().getFullYear()), paidY = R.paid.filter(b=>(b.paid||'').startsWith(yr));
  return head('Rechnungen', 'Alle Rechnungen an einem Ort: was offen ist, wann du am besten zahlst und was sich verbessern lässt. Fotografieren oder PDF wählen – der QR-Code wird exakt gelesen, alles bleibt auf deinem Gerät.', '<button class="btn sm pri" data-act="rcphoto">📷 Rechnung erfassen</button><button class="btn sm" data-act="billnew">+ Von Hand</button>') + `
  <div class="stats">${kpi('Offen', 'CHF '+chf0(R.sum(R.open)), R.open.length+' Rechnung'+(R.open.length===1?'':'en'))}${kpi('Überfällig', R.late.length, R.late.length?'heute zahlen':'keine', R.late.length?'neg':'pos')}${kpi(R.pd?`Vor dem Lohn (${dShort(R.pd)})`:'In 2 Wochen zu zahlen', 'CHF '+chf0(R.need), R.cash!=null?`auf dem Konto CHF ${chf0(R.cash)}`:'Kontostand unbekannt', short?'neg':'')}</div>
  ${tips.length ? `<div class="card mt rctips"><h3>So geht es besser (${tips.length})</h3>${tips.map(x=>`<div class="rctip ${x.lvl}"><div class="sp"><b>${x.t}</b><div class="small">${x.d}</div></div><div class="rcbtns">${x.btn||''}<button class="btn sm ghost" data-act="rchide" data-k="${esc(x.k)}">Ausblenden</button></div></div>`).join('')}</div>` : (R.open.length ? `<div class="card mt"><p class="small" style="margin:0">✓ Alles im Griff – keine überfällige Rechnung, und das Geld reicht bis zum Lohn.</p></div>` : '')}
  ${grp('Überfällig', R.late, 'So bald wie möglich zahlen.')}
  ${grp(R.pd ? 'Vor dem Lohn zahlen' : 'In den nächsten 2 Wochen', R.now, R.pd ? 'Fällig, bevor der nächste Lohn kommt – aus dem Geld, das jetzt auf dem Konto ist.' : 'Bitte zahlen, bevor sie fällig werden.')}
  ${grp(`Am Lohntag${R.pd?' '+dShort(R.pd):''} zahlen`, R.pay, 'Zahlen, sobald der Lohn da ist – rechtzeitig vor der Fälligkeit.')}
  ${grp('Später', R.later)}
  ${grp('Angewiesen – wartet auf Abbuchung', R.wait, 'Im E-Banking bezahlt. Sobald die Abbuchung kommt, steht die Rechnung auf «bezahlt».')}
  ${!R.open.length && !R.wait.length ? `<div class="card mt"><p style="margin:0"><b>Keine offenen Rechnungen.</b></p><p class="small muted" style="margin:4px 0 0">Kommt eine Rechnung (Papier, PDF im E-Mail), gleich hier erfassen – die App erinnert dich am besten Zahltag und rechnet sie ins Budget.</p></div>` : ''}
  ${R.paid.length ? `<details class="card mt"><summary><h3>Bezahlt (${R.paid.length})${paidY.length?` · ${yr}: CHF ${chf0(R.sum(paidY))}`:''}</h3></summary><div class="list">${R.paid.slice(0,40).map(billRow).join('')}</div></details>` : ''}
  <p class="small muted">Beim nächsten Bank-Abgleich erkennt die App die Zahlung und setzt die Rechnung auf «bezahlt» – nichts zählt doppelt.</p>`;
}
CUSTOM_V.rechnungen = vRechnungen;
document.addEventListener('click', ev=>{ const a = ev.target.closest('[data-act="rcyear"],[data-act="rchide"]'); if(!a || !D) return; ev.stopPropagation(); ev.preventDefault();
  if(a.dataset.act==='rchide'){ (D.settings.rcHide ??= {})[a.dataset.k] = dAdd(todayIso(), 90); save(); render(); return; }
  const b = (D.bills||[]).find(x=>x.id===a.dataset.id); if(!b) return; D.yearly ??= [];
  const m = +((b.due || todayIso()).slice(5,7));
  D.yearly.push({id:'y'+uid(), name:b.creditor, amount:r2(+b.amount||0), month:m, mode:'verteilt', cat:ownCat(b.cat)?.id || '', from:TODAY});
  try{ ensureRueck(); }catch(e){} calc(); save(); render(); toastMsg(`${b.creditor} in den Jahreskosten – ab jetzt CHF ${chf0((+b.amount||0)/12)} pro Monat zurückgelegt`); }, true);
// Zahl offener, dringender Rechnungen im Menü und in der Unterleiste
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked){ const R = (D.bills||[]).filter(b=>b.status==='offen'), n = R.filter(b=>{ const P = billPay(b); return P.late || rcDays(P.opt) <= 7; }).length;
      document.querySelectorAll('nav a[data-go="rechnungen"]').forEach(el=>{ el.querySelector('.rcbadge')?.remove(); if(n) el.insertAdjacentHTML('beforeend', `<span class="rcbadge" aria-label="${n} bald fällig">${n}</span>`); }); } }catch(e){}
  return r; })(render);

/* ===================================================================
   GELDFLUSS: alles aus dem Budget zeigen, Sammelboxen automatisch
   =================================================================== */
// Was die Übersicht zeigt, kommt von selbst in den Geldfluss (einmal pro Kategorie –
// ein selbst gelöschtes Kästchen kommt nicht zurück, steht aber in der Abstimmung)
function fbaFill(ym){
  const F = FL(); if(!F.nodes.length) return 0; F.autoAdded ??= [];
  const main = flpAccNode(flpMain() || mainAcc()?.id) || F.nodes.find(n=>n.t==='acc'); if(!main) return 0;
  const miss = flCoverage(ym).miss.filter(m=>m.k==='cat' && !F.autoAdded.includes(m.c)); let n = 0;
  for(const m of miss){ const c = D.cats.find(x=>x.id===m.c); if(!c) continue; F.autoAdded.push(c.id);
    const s = bdSec(c), g = (F.groups||[]).find(x=>x.k===s || x.id==='g'+s), peers = F.nodes.filter(x=>g && x.g===g.id);
    const y = peers.length ? Math.max(...peers.map(x=>x.y + flHt(x))) + 20 : main.y + 200 + n*160, x = peers.length ? peers[peers.length-1].x : main.x + 660;
    if(c.group==='spar' || s==='spar'){ const acc = bfSparAcc(c, flpMain() || mainAcc()?.id);
      if(acc){ const t = flpEnsureAcc(acc, x, y); let e = F.edges.find(z=>z.f===main.id && z.t===t.id);
        if(!e){ e = {id:'e'+uid(), since:TODAY, f:main.id, t:t.id, mode:'kat', cats:[]}; F.edges.push(e); }
        if(e.mode==='kat'){ e.cats ??= []; if(!e.cats.includes(c.id)) e.cats.push(c.id); n++; continue; } } }
    const node = {id:'n'+uid(), t:'exp', ref:'c:'+c.id, x, y, pl:1, ...(g ? {g:g.id, gm:1} : {})}; F.nodes.push(node);
    F.edges.push({id:'e'+uid(), since:TODAY, f:main.id, t:node.id, mode:'deckt'}); n++; }
  return n;
}
var FBA_BY = {
  sec:{n:'Bereich wie in der Excel-Tabelle', d:'Fixe Ausgaben · Persönliche Ausgaben'},
  grp:{n:'Budget-Gruppen', d:'Grundbedürfnisse · Fixkosten · Freizeit · Persönliche Wünsche …'},
  mbw:{n:'Muss · Brauch · Will', d:'was sein muss, was du brauchst, was du willst'},
  reg:{n:'Regelmässig oder nicht', d:'jeden Monat · nur in einzelnen Monaten'},
};
var FBA_MBW = {muss:['Muss','#c4566a'], brauch:['Brauch','#d49b14'], will:['Will','#7a6ff0']};
function fbaKey(n, by){
  const cats = (()=>{ try{ return flExpCats(n); }catch(e){ return []; } })(), real = cats.filter(c=>typeof c==='string' && !c.startsWith('abo:')).map(id=>D.cats.find(x=>x.id===id)).filter(Boolean), c = real[0];
  if(by==='reg'){ const y = flYm().slice(0,4), on = Array.from({length:12},(_,i)=>`${y}-${String(i+1).padStart(2,'0')}`).filter(m=>{ try{ return flBud(cats, m) > 0.5; }catch(e){ return false; } }).length;
    return on >= 11 ? ['reg','Jeden Monat','#2f9a5a'] : ['irr','Nur in einzelnen Monaten','#d9822b']; }
  if(!c) return cats.some(x=>String(x).startsWith('abo:')) ? (by==='sec' ? ['pers', BD_SEC[1].n, BD_SEC[1].c] : ['abo','Abos','#7a6ff0']) : null;
  if(by==='grp'){ const k = c.group + (c.group==='freizeit' && c.pw ? ':pw' : ''); return [k, gLabel(c.group, c.pw), GROUPS[c.group]?.c || BD_SEC.find(s=>s.k===bdSec(c))?.c || '#7a6ff0']; }
  if(by==='mbw'){ const k = needOfCat(c), x = FBA_MBW[k] || FBA_MBW.brauch; return [k in FBA_MBW ? k : 'brauch', x[0], x[1]]; }
  const s = BD_SEC.find(x=>x.k===bdSec(c)) || BD_SEC[1]; return [s.k, s.n, s.c];
}
function fbaSync(){
  const F = FL(); if(F.boxAuto === false || !F.nodes.length) return false;
  const by = F.boxBy || 'sec', B = fbList(), before = JSON.stringify(B);
  // Box, deren Posten du selbst geändert hast, bleibt ab jetzt deine eigene
  B.forEach(b=>{ if(b.auto && b.mm && b.mm!==JSON.stringify(b.m)) b.auto = 0; });
  if(F.boxByOld && F.boxByOld!==by) F.boxes = B.filter(b=>!b.auto); F.boxByOld = by;
  const own = new Set(fbList().filter(b=>!b.auto).flatMap(b=>b.m)), want = {};
  for(const n of F.nodes){ if(!fbOk(n) || own.has(n.id)) continue; const k = fbaKey(n, by); if(!k) continue; (want[k[0]] ??= {n:k[1], c:k[2], m:[]}).m.push(n.id); }
  F.boxes = fbList().filter(b=>!b.auto || (want[b.ak] && want[b.ak].m.length >= 2));
  for(const [k, w] of Object.entries(want)){ if(w.m.length < 2) continue; let b = F.boxes.find(x=>x.auto && x.ak===k);
    const mem = w.m.map(flN);
    if(!b){ b = {id:'b'+uid(), auto:1, ak:k, name:w.n, an:w.n, c:w.c, m:[], open:false, x:Math.min(...mem.map(x=>x.x)), y:Math.min(...mem.map(x=>x.y))}; F.boxes.push(b); }
    if(b.name===b.an) b.name = w.n; b.an = w.n; b.m = w.m; b.mm = JSON.stringify(b.m); }
  const changed = JSON.stringify(F.boxes)!==before; if(changed) S._fbStat = null; return changed;
}
render = (prev => function(){
  try{ if(D && !S.locked && !NATIVE && S.view==='geldfluss' && FL().nodes.length){ let ch = false;
      if(fbaFill(flYm())){ ch = true; try{ flSync(); }catch(e){} }
      if(fbaSync()) ch = true;
      if(ch) setTimeout(()=>{ try{ save(); }catch(e){} }, 0); } }catch(e){ console.warn(e); }
  return prev.apply(this, arguments); })(render);
// Mehr › Sammelboxen automatisch
vGeldfluss = (prev => function(){ let h = prev(); if(NATIVE || !FL().nodes.length) return h; const F = FL(), on = F.boxAuto !== false;
  return h.replace('<button class="flmi" data-act="flboxauto">', `<button class="flmi" data-act="fbaset"><b>Sammelboxen automatisch: ${on ? 'ein' : 'aus'}</b><span>${on ? 'nach '+esc(FBA_BY[F.boxBy||'sec'].n) : 'nur eigene Sammelboxen'} – ändern</span></button><button class="flmi" data-act="flboxauto">`); })(vGeldfluss);
CUSTOM_V.geldfluss = vGeldfluss;
document.addEventListener('click', ev=>{ const a = ev.target.closest('[data-act="fbaset"]'); if(!a || !D) return; ev.stopPropagation(); ev.preventDefault(); a.closest('details.flmenu')?.removeAttribute('open');
  const F = FL(), by = F.boxBy || 'sec';
  dialog(`<h3>Sammelboxen automatisch</h3>
    <p class="small muted" style="margin-top:-6px">Die App fasst die Ausgaben im Geldfluss selbst zu Sammelboxen zusammen und hält sie aktuell: Neue Kategorien kommen in die passende Box, Änderungen an Gruppe oder Muss · Brauch · Will auch. Nur zur Übersicht – am Budget ändert sich nichts.</p>
    <label class="li acl"><span class="sp"><b>Automatisch zusammenfassen</b></span><input type="checkbox" class="sw" id="fbaon" ${F.boxAuto!==false?'checked':''}></label>
    <div class="f"><span>Zusammenfassen nach</span>${Object.entries(FBA_BY).map(([k, x])=>`<label class="li acl small"><input type="radio" name="fbaby" value="${k}" ${k===by?'checked':''}><span class="sp"><b>${x.n}</b><br><span class="muted">${x.d}</span></span></label>`).join('')}</div>
    <p class="small muted">Eine Box, die du selbst umbenennst, behält ihren Namen. Wählst du die Posten einer Box selbst, bleibt sie ab dann so, wie du sie eingestellt hast.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Übernehmen</button></div>`,
  k=>{ if(k!=='ok') return; F.boxAuto = $('#fbaon').checked; F.boxBy = document.querySelector('input[name="fbaby"]:checked')?.value || 'sec';
    if(!F.boxAuto) F.boxes = fbList().filter(b=>!b.auto); S._fbStat = null; save(); render(); });
}, true);
