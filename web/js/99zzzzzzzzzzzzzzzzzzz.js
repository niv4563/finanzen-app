/* ---------- 1.97.5: «Bis zum Lohn» mit erwarteten Einnahmen, ohne Sparüberträge ----------
   Ursachen: (a) Einnahmen bis zum nächsten Lohn wurden nie gezählt (nur Beträge > 0), auch nicht ein
   geplanter 13. Monatslohn aus dem Budget. (b) Überträge auf eigene Spar-, Vorsorge- und Anlagekonten
   (z. B. Säule 3a im Dezember) zählten als Rechnung, die vor dem Lohn bezahlt werden muss – obwohl sie
   freiwillig sind und aus dem Lohn kommen. (c) Geplante Zahlungen von vor mehr als 5 Tagen, die nicht
   eindeutig erkannt wurden, zählten weiter als offen. */
function isSaveTr(x, ids){
  if(isCardPay(x, ids)) return false;
  if(x.plan){ const p = (D.plans||[]).find(p=>p.id===x.plan); if(p && p.type==='tr') return !(ids.has(p.to) || ids.has(p.acc2)); }
  return !!x.tr;
}
function expIncome(P){
  const today = P.today, until = P.until, out = [];
  for(const x of upcoming(P.days+1)) if(x.v < 0 && x.d >= today && x.d < until) out.push({d:x.d, n:x.n, v:r2(-x.v), sub:x.sub||'Einnahme'});
  // 1.97.6: Budget pro Lohnzyklus statt pro Kalendermonat. Der Zyklus geht vom letzten bis zum nächsten Lohntag
  // (gleicher Tag einen Monat vorher). Er gehört zum Budgetmonat, in dem seine Mitte liegt – so zählt ein Lohn vom
  // 25. Nov. für den Dezember und ein Lohn vom 4. Dez. ebenfalls. Eingegangen = jede Einnahme (auch mit
  // Wallet-Kategorie «Einkommen»), keine Überträge.
  const day = +until.slice(8), pm = ymAdd(until.slice(0,7), -1);
  let from = pm+'-'+String(Math.min(day, +mEnd(pm).slice(8))).padStart(2,'0');
  if(P.ls?.d && P.ls.d < from && dDiff(P.ls.d, from) <= 10) from = P.ls.d;   // Lohn kam früher (Dezember): er gehört zu diesem Zyklus, sonst würde er nochmals erwartet
  const bm = dAdd(from, Math.round(dDiff(from, until)/2)).slice(0,7), planned = +(C.m[bm]?.inc ?? D.income?.[bm] ?? 0);
  const got = r2(D.tx.filter(t=>t.d>=from && t.d<=today && !isTr(t) && brIsInc(t) && sv(t)>0).reduce((s,t)=>s+(+sv(t)||0),0));
  const listed = out.reduce((s,x)=>s+x.v,0), rest = r2(planned - got - listed);
  P.incBase = {from, bm, planned, got};
  if(planned > 0 && rest > 100) out.push({d:dAdd(until,-1), n:'Erwartete Einnahme laut Budget', v:rest, sub:`Budget ${ymLabel(bm)}: geplant CHF ${chf0(planned)}, seit ${dShort(from)} eingegangen CHF ${chf0(got)}`, budget:true});
  return out;
}
payCycle = (prev => function(){
  const P = prev();
  try{
    const ids = new Set((typeof kkAccs==='function' ? kkAccs() : []).map(a=>a.id)), old = dAdd(P.today, -5);
    P.saveTr = P.pay.filter(x=>isSaveTr(x, ids));
    P.pay = P.pay.filter(x=>!isSaveTr(x, ids) && !(x.d < old && x.k!=='bill' && x.go!=='rechnungen'));
    P.sumPay = r2(P.pay.reduce((s,x)=>s+x.v,0));
    P.inc = expIncome(P); P.sumInc = r2(P.inc.reduce((s,x)=>s+x.v,0));
    P.liquidReal = P.liquid; P.liquid = r2(P.liquid + P.sumInc);
    P.free = r2(P.liquid - P.sumPay - P.food.v - P.sumIt);
    P.canWait = P.pay.filter(x=>x.k==='bill' && x.payDue && x.payDue >= P.until);
  }catch(e){ console.warn(e); }
  return P;
})(payCycle);
var incNote = P => P.sumInc > 0.5 ? `inkl. erwartet bis zum Lohn CHF ${chf0(P.sumInc)} (${P.inc.map(x=>esc(x.budget ? x.n+': '+x.sub : x.n)).join(', ')}) – zählt erst, wenn es eingeht. Ohne: CHF ${chf0(r2(P.liquidReal - P.sumPay - P.food.v))}.` : '';
ltCard = (prev => function(onStart){ const h = prev(onStart); if(!h) return h;
  try{ const P = payCycle();
    const rows = P.inc.map(x=>`<div class="ltrow"><span class="sp"><b>${esc(x.n)}</b><em>${esc(x.sub)}${x.budget?' · noch nicht eingegangen':' · '+dShort(x.d)}</em></span><b class="num in">+ CHF ${chf0(x.v)}</b></div>`).join('');
    const sv = P.saveTr?.length ? `<p class="small muted" style="margin:6px 0 0">Nicht als Rechnung gezählt: Überträge auf eigene Spar- und Vorsorgekonten (CHF ${chf0(P.saveTr.reduce((s,x)=>s+x.v,0))}) – die kommen aus dem Lohn.</p>` : '';
    return h.replace(/Auf deinen Zahlungskonten: <b>CHF [^<]*<\/b>\./, `Auf deinen Zahlungskonten: <b>CHF ${chf0(P.liquidReal)}</b>${P.sumInc>0.5?`, dazu erwartet bis zum Lohn <b>CHF ${chf0(P.sumInc)}</b>`:''}.`)
      .replace(/(<h4 class="small" style="margin:8px 0 4px">1\. Bezahlen)/, (rows ? `<h4 class="small" style="margin:8px 0 4px">Kommt noch herein bis ${dShort(P.until)}</h4>${rows}` : '') + '$1')
      .replace(/(<h4 class="small" style="margin:10px 0 4px">2\. Essen)/, sv + '$1'); }catch(e){ return h; } })(ltCard);
todayCard = (prev => function(){ const h = prev(); if(!h) return h;
  try{ const P = payCycle(), n = incNote(P); if(!n) return h;
    return h.replace(/(<ul class="small" style="margin:4px 0 0|<p class="small muted" style="margin:0">Heute ist)/, `<p class="small muted" style="margin:0 0 6px">${n}</p>$1`); }catch(e){ return h; } })(todayCard);
cardPayday = (prev => function(){ const h = prev(); try{ const P = payCycle(); return P.sumInc > 0.5 ? h.replace('>Konten ', '>Konten + erwartet ') : h; }catch(e){ return h; } })(cardPayday);
