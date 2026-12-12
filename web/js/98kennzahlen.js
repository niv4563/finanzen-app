/* ---------- Gleiche Kennzahl = gleicher Wert auf jedem Reiter ----------
   • Verfügbar: Summe der Alltagskonten (dieselben Konten wie «heute frei / bis Lohn» in der
     Heute-Karte, wählbar unter «Konten wählen»). Seitenleiste und Wallet-Kopf zeigen damit dieselbe
     Grundlage. Sparkonten zählen nicht.
   • Finanz-Coach: Ausgaben pro Monat, Notgroschen und Notgroschen-Ziel kommen aus ntgCore() –
     wie unter Konten und Mein Plan (vorher eigene Rechnung mit anderen Zahlen).
   • Schuldenfrei: Der Status kommt überall aus der Monatsrechnung. Rechner mit festem Abzahlbetrag
     heissen «… bei CHF X/Mt.», damit gleich benannte Angaben nie verschiedene Werte zeigen.
   • Prognose: «Sparquote laut Budget» (geplant) statt «Sparquote» (die echte Quote im Coach).
   • Geldfluss-Reiter auch auf dem Handy (der Plan wird am PC gezeichnet). */
function kzVerfuegbar(){
  const accs = typeof dayAccs === 'function' ? dayAccs() : [mainAcc()].filter(Boolean);
  return r2(accs.reduce((s, a) => s + (+accVal(a) || 0), 0));
}
coachState = (prev => function(){ const s = prev();
  try{ const n = ntgCore();
    if(n.basis > 0) s.expenses = n.basis;
    s.reserve = n.held; s.ntgTarget = n.target;
    s.monthsRes = s.expenses > 0 ? n.held / s.expenses : 0;
    s.P.reserve = Math.round(Math.min(1, s.monthsRes / (D.settings.notMonate || 3)) * 20);
    s.score = Object.values(s.P).reduce((a, x) => a + x, 0);
  }catch(e){ console.warn(e); }
  return s; })(coachState);
coachSteps = (prev => function(s){ const R = prev.apply(this, arguments), L = R?.L || [];
  try{ const mo = D.settings.notMonate || 3, tg = s.ntgTarget ?? s.expenses * mo;
    for(const x of L){
      if(x.k === 'mini') x.d = `Reserve heute: ${s.monthsRes.toFixed(1)} Monate (CHF ${chf0(s.reserve)}). Ziel: CHF ${chf0(Math.round(s.expenses / 100) * 100)}.`;
      if(x.k === 'reserve'){ x.t = `Notgroschen: ${mo} Monate Ausgaben`; x.ok = s.monthsRes >= mo; x.d = `Ziel CHF ${chf0(tg)} – fehlt CHF ${chf0(Math.max(0, tg - s.reserve))}.`; } }
    R.cur = L.find(x => !x.ok) || L.at(-1);
  }catch(e){ console.warn(e); }
  return R; })(coachSteps);
scenarioHtml = (prev => function(){ return prev.apply(this, arguments).replace('<tr><td>Sparquote</td>', '<tr><td>Sparquote laut Budget</td>'); })(scenarioHtml);
{ const h = HUBS.find(x => x.k === 'budget'); if(h && !h.tabs.some(t => t[0] === 'geldfluss')) h.tabs.push(['geldfluss', 'Geldfluss']); }
// Beschriftungen nach dem Zeichnen angleichen (Seitenleiste, Wallet-Kopf, Mein Plan, Coach)
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked){
    const v = 'CHF ' + chf0(kzVerfuegbar()), sd = document.querySelector('#nav1 .dhead .small'); if(sd) sd.textContent = 'Verfügbar ' + v;
    const wt = document.querySelector('#main .wtotal b'); if(wt){ const x = kzVerfuegbar(); wt.textContent = 'CHF ' + chf(x); wt.classList.toggle('neg', x < 0); }
    document.querySelectorAll('#main .plstep .brk > span').forEach(e => { if(e.textContent.trim() === 'Schuldenfrei' && typeof kkAmt === 'function') e.textContent = `Karte abbezahlt bei CHF ${chf0(kkAmt())}/Mt.`; });
    document.querySelectorAll('#main .kgrid > div > span').forEach(e => { const t = e.textContent.trim(), pay = +($('#cpay')?.value || 0);
      if(t === 'Schuldenfrei' && pay) e.textContent = `Schulden weg bei CHF ${chf0(pay)}/Mt.`; if(t === 'Ausgaben typisch') e.textContent = 'Ausgaben Ø pro Monat'; });
    document.querySelectorAll('#main .cpil > b.num').forEach(b => { if(/^\d+$/.test(b.textContent.trim())) b.textContent += '/20 Pkt.'; });
  } }catch(e){ console.warn(e); }
  return r; })(render);
