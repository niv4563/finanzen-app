/* =====================================================================
   99zzzzzzz. VERSION 1.87.0 – RÜCKSTELLUNGS-TOPF: KLAR SEHEN, WO DIE JAHRESKOSTEN ZUSAMMENKOMMEN
   • Pro Posten: wie viel schon angespart ist, bis wann es reicht, was noch fehlt.
   • Verlauf Monat für Monat: Einzahlung, bezahlte Jahresrechnungen, Stand.
   • Wählbar, auf welchem echten Konto die Rückstellung liegt – mit Prüfung, ob das Geld wirklich da ist.
   • Sichtbar unter Kommende Zahlungen › Jahreskosten, im Budget und auf der Seite Konten.
   ===================================================================== */
// Rate eines Postens in einem Monat (gleich wie die Budgetrechnung)
function rkRate(x, ym){
  if(ym < x.from) return 0;
  let due = x.from; while(+due.slice(5)!==x.month) due = ymAdd(due,1);
  return (D.settings.rueckFast && ym<=due) ? x.amount/(ymDiff(x.from,due)+1) : x.amount/12;
}
// Topf Monat für Monat durchrechnen: pro Posten ansparen, im Fälligkeitsmonat bezahlen
function rkSim(toYm){
  const items = (D.yearly||[]).filter(x=>x.mode==='verteilt' && +x.amount>0);
  if(!items.length) return null;
  const start = items.map(x=>x.from).sort()[0], bal = {}, rows = [];
  for(const x of items) bal[x.id] = 0;
  for(let m = start, k = 0; m <= toYm && k < 600; m = ymAdd(m,1), k++){
    let inn = 0; const out = [];
    for(const x of items){ const r = rkRate(x, m); if(!r) continue; bal[x.id] += r; inn += r;
      if(+m.slice(5)===x.month && m >= x.from){ out.push({x, v:+x.amount, have:bal[x.id]}); bal[x.id] -= x.amount; } }
    rows.push({m, inn:r2(inn), out, outSum:r2(out.reduce((a,o)=>a+o.v,0)), stand:r2(Object.values(bal).reduce((a,b)=>a+b,0)), bal:{...bal}});
  }
  return {items, rows};
}
// Stand heute (Ende des laufenden Monats) und pro Posten
function rkState(){
  const sim = rkSim(ymAdd(TODAY, 12)); if(!sim) return null;
  const now = sim.rows.find(r=>r.m===TODAY) || sim.rows.filter(r=>r.m<=TODAY).at(-1) || {stand:0, bal:{}};
  const fut = sim.rows.filter(r=>r.m>TODAY), low = fut.reduce((a,r)=>r.stand < a.stand ? r : a, {stand:Infinity});
  const per = sim.items.map(x=>{
    let due = TODAY; while(+due.slice(5)!==x.month) due = ymAdd(due,1);
    if(due===TODAY && sim.rows.find(r=>r.m===TODAY)?.out.some(o=>o.x===x)) { due = ymAdd(due,12); }
    const have = r2(now.bal[x.id]||0), atDue = sim.rows.find(r=>r.m===due)?.out.find(o=>o.x===x)?.have ?? have;
    const bill = (D.bills||[]).filter(b=>!b.deleted && billIsYearly(b) && (bkNorm(b.creditor).includes(bkNorm(x.name).split(' ').find(w=>w.length>=4)||'#') || b.cat===x.cat)).sort((a,b)=>(b.due||b.added||'').localeCompare(a.due||a.added||''))[0];
    return {x, have, due, months: ymDiff(TODAY, due), rate: rkRate(x, ymAdd(TODAY,1)) || x.amount/12, short: r2(Math.max(0, x.amount - atDue)), pct: Math.max(0, Math.min(100, Math.round(have / x.amount * 100))), bill};
  }).sort((a,b)=>a.due.localeCompare(b.due));
  const acc = D.accounts.find(a=>a.id===D.settings.rueckAcc && !a.deleted);
  return {sim, now, stand: r2(now.stand), per, low: low.stand<Infinity ? low : null, acc, accBal: acc ? r2(accBal(acc)) : null, perM: r2(per.reduce((a,p)=>a+p.rate,0)), tot: r2(per.reduce((a,p)=>a+p.x.amount,0))};
}
var rkBar = (pct, col) => `<div style="height:6px;border-radius:4px;background:color-mix(in srgb,var(--muted) 18%,transparent);overflow:hidden;margin-top:4px"><i style="display:block;height:100%;width:${pct}%;background:${col}"></i></div>`;
function rkTopfHtml(compact){
  const R = rkState();
  if(!R) return compact ? '' : `<div class="card mt rktopf"><h3>Rückstellungs-Topf</h3><p class="small muted">Noch keine Jahreskosten «monatlich zurücklegen». Erfasse Serafe, Versicherungen, Strassenverkehrssteuer & Co. mit «+ Jahreskosten» – dann sammelt sich hier jeden Monat 1/12 davon.</p></div>`;
  const accs = activeAccs().filter(a=>a.id!=='rueck' && a.kind!=='debt');
  const cover = R.acc ? (R.accBal >= R.stand - 0.5) : null;
  const where = R.acc
    ? `Liegt auf <b>${esc(R.acc.name)}</b>: Kontostand CHF ${chf0(R.accBal)}, davon <b>Rückstellung CHF ${chf0(R.stand)}</b>${cover ? ` · frei CHF ${chf0(R.accBal - R.stand)}` : ` · <span class="neg">es fehlen CHF ${chf0(R.stand - R.accBal)} auf dem Konto</span>`}`
    : `<span style="color:var(--warn)">Noch nicht festgelegt, auf welchem Konto das Geld liegt.</span> Wähle unten ein Konto, z. B. dein Sparkonto – dann prüft die App, ob die Rückstellung wirklich da ist.`;
  if(compact) return `<div class="small" style="margin:6px 0 0">Im Topf heute: <b class="num">CHF ${chf0(R.stand)}</b> · jeden Monat + CHF ${chf0(R.perM)}${R.acc?` · liegt auf ${esc(R.acc.name)}${cover?'':` <span class="neg">(fehlt CHF ${chf0(R.stand - R.accBal)})</span>`}`:''} · <a class="link" data-go="jahr">Topf ansehen ›</a></div>`;
  const rows = R.per.map(p=>{ const col = p.short>0.5 ? 'var(--warn)' : 'var(--ok)';
    return `<div class="li" style="display:block"><div class="row" style="justify-content:space-between;gap:8px"><b>${esc(p.x.name)}</b><span class="num"><b class="${p.have<-0.5?'neg':''}">${chf0(p.have)}</b> <span class="muted small">von ${chf0(p.x.amount)}</span></span></div>
      ${rkBar(p.pct, col)}
      <div class="small muted" style="margin-top:3px">fällig im ${MN[+p.due.slice(5)-1]} ${p.due.slice(0,4)}${p.months>0?` · in ${p.months} Monat${p.months>1?'en':''}`:' · diesen Monat'} · jeden Monat + CHF ${chf0(p.rate)}${p.have<-0.5?` · <span class="neg">letzte Rechnung war noch nicht ganz angespart – der Topf hat CHF ${chf0(-p.have)} vorgeschossen</span>`:''}${p.short>0.5?` · <span style="color:var(--warn)">bei Fälligkeit fehlen CHF ${chf0(p.short)}</span>`:' · reicht bei Fälligkeit'}${p.bill?` · Rechnung erfasst: CHF ${chf0(p.bill.amount)}${p.bill.status==='bezahlt'?' (bezahlt)':p.bill.due?` (fällig ${dShort(p.bill.due)})`:''}`:''}</div></div>`; }).join('');
  const hist = R.sim.rows.filter(r=>r.m>=ymAdd(TODAY,-5) && r.m<=ymAdd(TODAY,12));
  const tab = `<details style="margin-top:10px"><summary class="small"><b>Verlauf Monat für Monat</b> – Einzahlung, bezahlt, Stand</summary>
    <table class="rktab" style="margin-top:6px"><thead><tr><th>Monat</th><th class="num">+ zurückgelegt</th><th class="num">− bezahlt</th><th class="num">Stand</th></tr></thead><tbody>
    ${hist.map(r=>`<tr style="${r.m===TODAY?'font-weight:700':''}${r.m>TODAY?';opacity:.75;font-style:italic':''}"><td>${ymLabel(r.m)}${r.out.length?`<div class="small muted">${r.out.map(o=>esc(o.x.name)).join(', ')}</div>`:''}</td><td class="num">${chf0(r.inn)}</td><td class="num">${r.outSum?chf0(r.outSum):'–'}</td><td class="num ${r.stand<-0.5?'neg':''}">${chf0(r.stand)}</td></tr>`).join('')}
    </tbody></table><p class="small muted" style="margin:4px 0 0">Fett = laufender Monat, kursiv = Planung.</p></details>`;
  return `<div class="card mt rktopf" style="border-left:4px solid ${R.acc && !cover ? 'var(--bad)' : R.low && R.low.stand < -0.5 ? 'var(--warn)' : 'var(--ok)'}">
    <h3 style="margin:0 0 2px">Rückstellungs-Topf</h3>
    <div class="row" style="gap:16px;flex-wrap:wrap;margin:6px 0">
      <div><div class="small muted">Im Topf heute</div><b class="num ${R.stand<-0.5?'neg':''}" style="font-size:1.35em">CHF ${chf0(R.stand)}</b></div>
      <div><div class="small muted">Jeden Monat dazu</div><b class="num" style="font-size:1.35em">CHF ${chf0(R.perM)}</b></div>
      <div><div class="small muted">Jahreskosten total</div><b class="num" style="font-size:1.35em">CHF ${chf0(R.tot)}</b></div></div>
    <p class="small" style="margin:4px 0 8px">${where}</p>
    ${R.low && R.low.stand < -0.5 ? `<p class="small" style="margin:0 0 8px;color:var(--warn)">Im ${ymLabel(R.low.m)} reicht der Topf nicht: es fehlen CHF ${chf0(-R.low.stand)}. Einmalig einzahlen oder «Bis zur ersten Fälligkeit ansparen» wählen.</p>` : ''}
    <div class="chips" style="padding:0;margin:0 0 8px"><button class="chip ${D.settings.rueckFast?'':'on'}" data-act="rkmode" data-v="even">Gleichmässig (1/12 pro Monat)</button><button class="chip ${D.settings.rueckFast?'on':''}" data-act="rkmode" data-v="fast">Bis zur ersten Fälligkeit ansparen</button></div>
    <label class="f" style="margin:0 0 8px">Rückstellung liegt auf<select data-act="rkacc"><option value="">– Konto wählen –</option>${accs.map(a=>`<option value="${a.id}" ${a.id===R.acc?.id?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label>
    <div class="list">${rows}</div>${tab}
    <p class="small muted" style="margin:8px 0 0">So funktioniert es: Jeden Monat gehen CHF ${chf0(R.perM)} vom Lohn in den Topf (im Budget als «Rückstellung Jahreskosten»). Am besten per Dauerauftrag auf das gewählte Konto. Kommt eine Jahresrechnung (Rechnung hochladen), wird sie aus dem Topf bezahlt – nicht aus dem Monatsbudget.</p></div>`;
}
document.addEventListener('change', e=>{ const s = e.target.closest?.('[data-act="rkacc"]'); if(!s || !D) return; e.stopPropagation();
  D.settings.rueckAcc = s.value || undefined; save(); render(); toastMsg(s.value ? `Rückstellung liegt auf ${accName(s.value)}` : 'Konto entfernt'); }, true);
// Jahreskosten-Seite: Topf ganz oben
vJahr = (prev => function(){ const h = prev(); try{ const i = h.indexOf('<div class="card mt">'); const t = rkTopfHtml(false); return i>0 ? h.slice(0,i) + t + h.slice(i) : h + t; }catch(e){ console.warn(e); return h; } })(vJahr);
// Budget: Karte «Rückstellung Jahreskosten» zeigt den Stand und führt zum Topf
rkCard = (prev => function(){ const h = prev(); try{ const c = rkTopfHtml(true); if(!c) return h;
  return h.replace('<div class="chips rkch"', c + '<div class="chips rkch"'); }catch(e){ return h; } })(rkCard);
// Konten: beim gewählten Konto sichtbar, wie viel davon Rückstellung ist
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view==='konten' && !$('#main .rkacc-note')){ const R = rkState(); if(R && Math.abs(R.stand) > 0.5){
      const cover = R.acc ? R.accBal >= R.stand - 0.5 : null;
      const html = `<div class="card mt rkacc-note small" style="padding:10px 14px"><b>Rückstellung Jahreskosten: CHF ${chf0(R.stand)}</b> ${R.acc ? `liegt auf ${esc(R.acc.name)}${cover ? ` – davon frei CHF ${chf0(R.accBal - R.stand)}` : ` – <span class="neg">auf dem Konto fehlen CHF ${chf0(R.stand - R.accBal)}</span>`}` : '– <span style="color:var(--warn)">noch keinem Konto zugeordnet</span>'} · <a class="link" data-go="jahr">Topf ansehen ›</a></div>`;
      const m = $('#main'), g = m.querySelector('.kkguard') || m.querySelector(':scope > .hubtabs, :scope > .stabs'); g ? g.insertAdjacentHTML('afterend', html) : m.insertAdjacentHTML('afterbegin', html); } } }catch(e){}
  return r; })(render);
// Glocke: Rückstellung auf dem Konto nicht gedeckt
notices = (prev => function(){ const out = prev(); try{ const R = rkState(); if(R?.acc && R.accBal < R.stand - 20)
  out.push({k:'rkacc'+TODAY, lvl:'warn', t:'Rückstellung nicht gedeckt', s:`Auf ${R.acc.name} liegen CHF ${chf0(R.accBal)}, im Topf sollten CHF ${chf0(R.stand)} sein.`, go:'jahr'}); }catch(e){}
  return out; })(notices);
