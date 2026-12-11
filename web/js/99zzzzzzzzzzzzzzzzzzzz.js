/* ---------- 1.97.7: «bis Lohn» nur mit dem Alltagskonto ----------
   Ursache: Gezählt wurden alle Konten mit Merkmal «Zahlungskonto» – je nach Wallet-Angaben auch Haushalt-,
   Bargeld-, Fremdwährungs- oder Sparkonten ohne Kontoart «Sparkonto». Jetzt zählt standardmässig nur das
   Hauptkonto (Alltagskonto). Welche Konten zählen, ist in der Heute-Karte sichtbar und wählbar. */
function dayAccs(){
  const ok = a => a && !a.archived && a.kind !== 'debt';
  const sel = (D.settings.dayAccs || []).map(id => D.accounts.find(a => a.id === id)).filter(ok);
  if(sel.length) return sel;
  const m = mainAcc(); return ok(m) ? [m] : [];
}
payCycle = (prev => function(){
  const P = prev();
  try{
    const accs = dayAccs(), ids = new Set(accs.map(a => a.id));
    const planAcc = x => { if(!x.plan) return null; const p = (D.plans||[]).find(p => p.id === x.plan); return p ? p.acc : null; };
    P.dayAccs = accs.map(a => ({id:a.id, name:a.name, v:r2(accVal(a))}));
    P.pay = P.pay.filter(x => { const a = planAcc(x); return !a || ids.has(a); });   // von einem anderen Konto bezahlt → zählt hier nicht
    P.sumPay = r2(P.pay.reduce((s,x) => s + x.v, 0));
    P.inc = (P.inc||[]).filter(x => { const a = planAcc(x); return !a || ids.has(a); });
    P.sumInc = r2(P.inc.reduce((s,x) => s + x.v, 0));
    P.liquidReal = r2(P.dayAccs.reduce((s,a) => s + a.v, 0));
    P.liquid = r2(P.liquidReal + P.sumInc);
    P.free = r2(P.liquid - P.sumPay - P.food.v - P.sumIt);
  }catch(e){ console.warn(e); }
  return P;
})(payCycle);
var dayAccNote = P => P.dayAccs?.length ? `<p class="small muted" style="margin:6px 0 0">Gezählt: ${P.dayAccs.map(a => `${esc(a.name)} CHF ${chf0(a.v)}`).join(', ')} – nur dieses Geld, keine Sparkonten. <a class="link" data-act="dayaccs">Konten wählen</a></p>` : '';
todayCard = (prev => function(){ const h = prev(); if(!h) return h;
  try{ const P = payCycle(), mk = '<div class="row" style="gap:6px;margin-top:8px"><button class="btn sm ghost" data-act="lohnplan">';
    return h.includes(mk) ? h.replace(mk, dayAccNote(P) + mk) : h; }catch(e){ return h; } })(todayCard);
function dayAccDialog(){
  const cur = new Set(dayAccs().map(a => a.id)), list = activeAccs().filter(a => !a.archived && a.kind !== 'debt');
  dialog(`<h3>Welche Konten zählen für «bis Lohn»?</h3>
    <p class="small muted">Nur das Konto, mit dem du den Alltag bezahlst. Sparkonten, Notgroschen, Säule 3a und Haushaltkonto nicht anhaken.</p>
    ${list.map(a => `<label class="f" style="display:flex;gap:8px;align-items:center"><input type="checkbox" class="dayacc" value="${a.id}" ${cur.has(a.id)?'checked':''}> <span class="sp">${esc(a.name)}</span> <span class="num muted">CHF ${chf0(accVal(a))}</span></label>`).join('')}
    ${acts(true)}`, k => { if(k !== 'ok') return;
      const sel = [...document.querySelectorAll('#dlg .dayacc:checked')].map(x => x.value);
      if(!sel.length){ toastMsg('Mindestens ein Konto wählen'); return false; }
      D.settings.dayAccs = sel; });
}
document.addEventListener('click', e => { const a = e.target.closest('[data-act="dayaccs"]'); if(!a || !D) return; e.preventDefault(); e.stopPropagation(); dayAccDialog(); }, true);
