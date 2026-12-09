/* =====================================================================
   99zzzzz. VERSION 1.85.0 – KREDITKARTEN-WÄCHTER
   • Vergleicht, was auf der Kreditkarte offen ist, mit dem Geld, das bis zum nächsten Lohn
     dafür übrig bleibt (Zahlungskonten − Zahlungen bis zum Lohn − Essen).
   • Zeigt «Mit der Karte noch möglich: CHF …» – so viel geht noch, ohne dass ein Rest bleibt.
   • Warnt früh (Heute-Karte, Glocke, «Bis zum nächsten Lohn»), wenn die Karte nicht mehr ganz
     bezahlt werden könnte.
   • Bleibt nach einer Abrechnung ein Rest stehen, plant die App einen Abzahlbetrag ein
     (nur wenn noch keiner festgelegt ist; jederzeit änderbar).
   ===================================================================== */
var lastDayOfMonthDay = d => { const t = todayIso(); let ym = TODAY;
  for(let k=0;k<3;k++){ const dd = ym+'-'+String(Math.min(d, +mEnd(ym).slice(8))).padStart(2,'0'); if(dd <= t) return dd; ym = ymAdd(ym,-1); } return dAdd(t,-30); };
function kkCardInfo(a){
  const today = todayIso(), bal = Math.max(0, -accBal(a)), bd = +a.billDay, dd = +a.dueDay;
  const lastBill = bd>=1 && bd<=31 ? lastDayOfMonthDay(bd) : dAdd(today, -30);
  let dueAfter = null;
  if(dd>=1 && dd<=31){ let ym = lastBill.slice(0,7), k = 0; while(k++<3){ const x = ym+'-'+String(Math.min(dd, +mEnd(ym).slice(8))).padStart(2,'0'); if(x > lastBill){ dueAfter = x; break; } ym = ymAdd(ym,1); } }
  else dueAfter = dAdd(lastBill, 20);
  const spentSince = r2(D.tx.filter(t=>t.acc===a.id && t.d>lastBill && t.d<=today && !isTr(t) && (+t.sa||0)<0).reduce((s,t)=>s+Math.abs(+t.sa||0),0));
  const stmt = r2(Math.max(0, bal - spentSince));                 // Betrag der letzten Abrechnung, der noch offen ist
  const pastDue = today > dueAfter, rest = pastDue ? stmt : 0;   // nach der Fälligkeit noch offen = Rest
  return {a, bal, lastBill, dueAfter, spentSince, stmt, rest, pastDue, full: typeof cardFullOf==='function' ? cardFullOf(a) : false, limit:+a.limit||0};
}
function isCardPay(x, ids){
  if(x.plan){ const p = (D.plans||[]).find(p=>p.id===x.plan); if(p && (ids.has(p.to) || ids.has(p.acc2))) return true; }
  return /kreditkarte|karte begleichen|kartenabrechnung|visa|mastercard/i.test(String(x.n||'')) && /übertrag|transfer|⇄|dauerauftrag/i.test(String(x.sub||''));
}
function kkGuard(){
  const cards = kkAccs(); if(!cards.length) return null;
  let P; try{ P = payCycle(); }catch(e){ return null; }
  const ids = new Set(cards.map(a=>a.id)), det = cards.map(kkCardInfo).filter(x=>x.bal>0.5 || x.spentSince>0);
  const open = r2(det.reduce((s,x)=>s+x.bal,0));
  const cardPay = r2(P.pay.filter(x=>isCardPay(x, ids)).reduce((s,x)=>s+x.v,0));
  const cover = r2(P.liquid - (P.sumPay - cardPay) - P.food.v), room = r2(cover - open), rest = r2(det.reduce((s,x)=>s+x.rest,0));
  const lvl = room < 0 || rest > 20 ? 'bad' : room < 150 ? 'warn' : 'ok';
  return {open, cover, room, rest, det, cardPay, lvl, P};
}
// Rest nach einer Abrechnung: Abzahlbetrag einplanen (einmal, nur wenn keiner festgelegt ist)
function kkAutoRepay(G){
  if(!G || G.rest <= 20) return false; const K = PL();
  if(+K.kkAmt > 0) return false;
  if(K.kkAutoAt && dDiff(K.kkAutoAt, todayIso()) < 60) return false;     // vom Nutzer gelöscht → 60 Tage Ruhe
  const amt = G.cover >= G.open ? Math.ceil(G.rest/50)*50 : Math.max(50, Math.ceil(G.rest/6/50)*50);   // reicht das Geld: ganzer Rest in einem Monat
  K.kkAmt = amt; K.kkAutoAt = todayIso(); K.kkAutoRest = G.rest;
  try{ if(typeof flSync==='function' && FL().nodes.length) flSync(); }catch(e){}
  return amt;
}
render = (prev => function(){
  try{ if(D && !S.locked){ const k = todayIso()+'|'+D.tx.length+'|'+kkTot(); if(S._kkG !== k){ S._kkG = k; const G = kkGuard(); const amt = kkAutoRepay(G);
      if(amt){ save(); setTimeout(()=>toastMsg(`Kreditkarte: Rest von CHF ${chf0(G.rest)} nach der Abrechnung – Abzahlung CHF ${chf0(amt)} pro Monat eingeplant`), 400); } } } }catch(e){ console.warn(e); }
  return prev.apply(this, arguments);
})(render);

function kkGuardHtml(G, compact){
  if(!G) return '';
  const col = G.lvl==='bad' ? 'var(--bad)' : G.lvl==='warn' ? 'var(--warn)' : 'var(--ok)';
  const head = G.room < 0 ? `<b style="color:var(--bad)">Die Karte könnte nicht ganz bezahlt werden.</b> Es fehlen CHF ${chf0(-G.room)}.`
    : `Mit der Karte noch möglich: <b style="color:${col}">CHF ${chf0(G.room)}</b> – ohne dass ein Rest bleibt.`;
  const restTxt = G.rest > 0.5 ? (G.cover >= G.open ? ` Rest aus der letzten Abrechnung CHF ${chf0(G.rest)} – <b>jetzt ganz bezahlen</b>, das Geld reicht.` : ` Rest aus der letzten Abrechnung CHF ${chf0(G.rest)} – Abzahlung CHF ${chf0(kkAmt())} pro Monat.`) : '';
  if(compact) return `<div class="kkg small" style="margin:6px 0 0;padding:6px 10px;border-radius:10px;background:color-mix(in srgb,${col} 10%,var(--card))">${head}${restTxt}</div>`;
  const rows = G.det.map(x=>`<div class="li"><span class="sp"><b>${esc(accName(x.a.id))}</b><em class="small muted" style="display:block;font-style:normal">offen CHF ${chf0(x.bal)} · seit Abrechnung ${dShort(x.lastBill)} neu CHF ${chf0(x.spentSince)}${x.a.dueDay?` · zahlbar bis ${dShort(x.dueAfter)}`:''}${x.rest>0.5?` · <span class="neg">Rest aus letzter Abrechnung CHF ${chf0(x.rest)}</span>`:''}</em></span>${x.limit?`<span class="small muted">Limite ${chf0(x.limit)}</span>`:''}</div>`).join('');
  const tips = [];
  if(G.room < 0) tips.push('Bis zum Lohn nichts mehr mit der Karte zahlen – Debitkarte oder TWINT nehmen, dann geht nur weg, was da ist.');
  if(G.rest > 0.5 && G.cover >= G.open) tips.push(`<b>Zahl den Rest von CHF ${chf0(G.rest)} jetzt ganz</b> – das Geld bis zum Lohn reicht, und es fällt kein weiterer Zins an.`);
  else if(G.rest > 0.5) tips.push(`Rest von CHF ${chf0(G.rest)} kostet rund ${chf0(G.rest*kkZins()/100/12)} Franken Zins pro Monat. Abzahlung: CHF ${chf0(kkAmt())} pro Monat${PL().kkAutoAt?' (automatisch eingeplant, unter Mein Plan änderbar)':''}.`);
  if(G.det.some(x=>!x.a.billDay || !x.a.dueDay)) tips.push('Trag bei der Karte Abrechnungstag und «zahlbar bis» ein (Konto antippen › Kontoangaben) – dann rechnet der Wächter genauer.');
  if(!G.det.every(x=>x.full)) tips.push('Bei der Bank «ganzer Betrag» als Lastschrift einstellen, nicht «Minimalbetrag».');
  return `<div class="card mt kkguard" style="border-left:4px solid ${col}"><h3 style="margin:0 0 4px">Kreditkarten-Wächter</h3>
    <p class="small" style="margin:0 0 6px">${head}</p>
    <div class="small muted" style="margin-bottom:6px">Bis zum Lohn ${G.P.pd?dShort(G.P.pd.d):''} für die Karte verfügbar: Konten ${chf0(G.P.liquid)} − Zahlungen ${chf0(G.P.sumPay - G.cardPay)} − Essen ${chf0(G.P.food.v)} = <b>CHF ${chf0(G.cover)}</b> · auf der Karte offen: <b>CHF ${chf0(G.open)}</b></div>
    ${rows}${tips.length?`<ul class="small" style="margin:6px 0 0;padding-left:18px">${tips.map(t=>`<li>${t}</li>`).join('')}</ul>`:''}</div>`;
}
// Heute-Karte: Zeile zur Karte
todayCard = (prev => function(){ const h = prev(); try{ const G = kkGuard(); if(!G || (!G.open && G.lvl==='ok' && !G.det.length)) return h;
  return h.replace('<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm ghost" data-act="lohnplan">', kkGuardHtml(G, true) + '<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm ghost" data-act="lohnplan">'); }catch(e){ return h; } })(todayCard);
// «Bis zum nächsten Lohn»: Wächter mit Details
ltCard = (prev => function(onStart){ const h = prev(onStart); if(!h) return h; try{ const G = kkGuard(); if(!G || !G.det.length) return h;
  const i = h.lastIndexOf('<div class="row" style="gap:6px;margin-top:10px'); return i>0 ? h.slice(0,i) + kkGuardHtml(G).replace('card mt kkguard','kkguard').replace('border-left:4px','margin-top:10px;padding-left:10px;border-left:4px') + h.slice(i) : h; }catch(e){ return h; } })(ltCard);
// Glocke
notices = (prev => function(){ const out = prev(); try{ const G = kkGuard(); if(G){
    if(G.room < 0) out.push({k:'kkg'+todayIso().slice(0,7)+Math.round(G.room/100), lvl:'bad', t:'Kreditkarte: nicht ganz bezahlbar', s:`Offen CHF ${chf0(G.open)}, bis zum Lohn verfügbar CHF ${chf0(G.cover)} – bis dahin nicht mehr mit der Karte zahlen.`, go:'konten'});
    else if(G.lvl==='warn' && G.open > 0) out.push({k:'kkw'+todayIso().slice(0,7), lvl:'warn', t:'Kreditkarte: fast ausgeschöpft', s:`Noch CHF ${chf0(G.room)} möglich, ohne dass ein Rest bleibt.`, go:'konten'});
    if(G.rest > 20) out.push({k:'kkr'+G.det.map(x=>x.lastBill).join(''), lvl:'bad', t:'Kreditkarte: Rest aus der letzten Abrechnung', s:`CHF ${chf0(G.rest)} noch offen – Abzahlung CHF ${chf0(kkAmt())} pro Monat.`, go:'plan'}); } }catch(e){}
  return out; })(notices);
// Konten-Seite: Wächter oben
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view==='konten' && !$('#main .kkguard')){ const G = kkGuard(); if(G && G.det.length){ const m = $('#main'), a = m.querySelector(':scope > .hubtabs, :scope > .stabs'); a ? a.insertAdjacentHTML('afterend', kkGuardHtml(G)) : m.insertAdjacentHTML('afterbegin', kkGuardHtml(G)); } } }catch(e){}
  return r; })(render);
// Mitteilung, sobald die Karte nicht mehr ganz bezahlt werden könnte (einmal pro Tag)
notifyItems = (prev => function(){ const out = prev(); try{ const G = kkGuard(); if(G && G.room < 0){ const ms = new Date(todayIso()+'T18:00:00').getTime();
    if(ms > Date.now()+60000) out.push({id:1190, at:ms, title:D.settings.notifyDetail?'Kreditkarte':'Finanzen', text:D.settings.notifyDetail?`Offen CHF ${chf0(G.open)}, bis zum Lohn verfügbar CHF ${chf0(G.cover)}. Bis dahin besser nicht mehr mit der Karte zahlen.`:'Schau dir den Kreditkarten-Wächter an.'}); } }catch(e){}
  return out.sort((a,b)=>a.at-b.at).slice(0,48); })(notifyItems);
