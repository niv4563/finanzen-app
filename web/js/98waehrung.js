/* ---------- Fremdwährungskonten sauber (1.99.5) ----------
   In «Finanzen» stehen alle Buchungen in CHF (so speichert es auch der Wallet-Import: «ref_currency_amount»).
   Der Kontostand eines EUR-Kontos bleibt in EUR (D.bal) und wird für Summen zum Kurs umgerechnet.
   Bisher übernahm der Bankabgleich die Revolut-EUR-Zeilen in EUR – als wären es CHF. Jetzt:
   • Neue Buchungen eines Fremdwährungskontos werden in CHF umgerechnet; der Originalbetrag bleibt (t.oa, t.ocur).
   • Kurs: aus den eigenen, schon vorhandenen Buchungen (Wallet hat sie in CHF; Median der Paare EUR↔CHF),
     sonst der Tageskurs der App (D.fx), sonst eigener Kurs. Ohne Kurs: nicht umrechnen und deutlich melden.
   • Schon da? Bei Fremdwährung zählt der Originalbetrag (t.oa) – gleiche Datei nochmals hochladen ergibt nichts Neues.
   • Alte Fehler: früher vom Bankabgleich in Fremdwährung übernommene Buchungen werden beim nächsten Hochladen
     umgerechnet (Teil von «alte Fehler beheben», Rückgängig möglich). */
var fxCurOf = acc => { const A = D.accounts.find(a => a.id === acc); return A ? accCur(A) : 'CHF'; };
function fxPairRate(X, acc){
  const q = X.rows.filter(r => r.acc === acc && r.m && dupSrc(r.m) === 'wallet' && Math.abs(r.x.sa) >= 1).map(r => dupVal(r.m) / r.x.sa).filter(v => v > .5 && v < 2).sort((a, b) => a - b);
  if(q.length >= 3) return {rate:q[Math.floor(q.length / 2)], src:`aus ${q.length} eigenen Buchungen`};
  const r = fxRate(fxCurOf(acc)); return r ? {rate:r, src:'Tageskurs'} : null;
}
// Schon da? Bei Fremdwährung den Originalbetrag vergleichen
fiMatch = (prev => function(acc, x, used){
  if(fxCurOf(acc) !== 'CHF'){ const t = txOfAcc(acc).find(t => !used.has(t.id) && t.ocur && Math.abs(+t.oa - x.sa) < 0.011 && Math.abs(bkDayDiff(t.d, x.d)) <= 3); if(t) return t; }
  return prev.apply(this, arguments); })(fiMatch);
fiApply = (prev => function(P, X, withRec){
  const conv = [], warn = [], snap0 = JSON.stringify(D);   // Rückgängig soll auch die Umrechnung zurücknehmen
  try{ for(const acc of new Set(X.rows.map(r => r.acc).filter(Boolean))){ const cur = fxCurOf(acc); if(cur === 'CHF') continue;
      const R = fxPairRate(X, acc); if(!R){ warn.push(`${accName(acc)}: kein Kurs für ${cur} – Beträge nicht umgerechnet. Unter Statistik › Umrechner einen Kurs eintragen und nochmals hochladen.`); continue; }
      for(const r of X.rows) if(r.acc === acc && !r.m && !r.x.ocur){ r.x.oa = r.x.sa; r.x.ocur = cur; r.x.sa = r2(r.x.sa * R.rate); conv.push({acc, x:r.x}); }
      // alte Fehler: frühere Bankabgleich-Buchungen dieses Kontos ohne Umrechnung
      if(X.healOn !== false){ for(const t of txOfAcc(acc)) if(t.fi && t.src === 'bank' && !t.ocur && !t.planned){ t.oa = +t.sa; t.ocur = cur; t.sa = r2(+t.sa * R.rate); if(!isTr(t)) t.a = t.c === '_inc' ? t.sa : -t.sa; S._fxFixed = (S._fxFixed || 0) + 1; } }
      S._fxInfo = (S._fxInfo || []).concat(`${accName(acc)}: 1 ${cur} = CHF ${R.rate.toFixed(4)} (${R.src})`); } }catch(e){ console.warn(e); }
  S._fxWarn = warn;
  const out = prev.apply(this, arguments);
  if(S.undo && (conv.length || S._fxFixed)) S.undo.snap = snap0;
  // Originalbetrag an den neuen Buchungen festhalten
  for(const {acc, x} of conv){ const t = txOfAcc(acc).find(t => t.fi && !t.ocur && t.d === x.d && Math.abs(+t.sa - x.sa) < 0.011); if(t){ t.oa = x.oa; t.ocur = x.ocur; } }
  return out; })(fiApply);
fiDone = (prev => function(st){ const r = prev.apply(this, arguments); const info = S._fxInfo || [], warn = S._fxWarn || [], fixed = S._fxFixed || 0; S._fxInfo = S._fxWarn = null; S._fxFixed = 0;
  if(info.length || warn.length) setTimeout(() => $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', `<p class="small">${info.length ? 'Fremdwährung in CHF umgerechnet – ' + info.map(esc).join('; ') + (fixed ? `. ${fixed} früher übernommene Buchungen nachträglich umgerechnet.` : '.') : ''}${warn.length ? '<br><b class="bad">' + warn.map(esc).join('<br>') + '</b>' : ''}</p>`), 45);
  return r; })(fiDone);
// In der Liste: Originalbetrag anzeigen (z. B. «EUR 20.00»)
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'buchungen') for(const row of document.querySelectorAll('#main [data-id]')){ const t = D.tx.find(x => x.id === row.dataset.id); if(!t?.ocur || row.querySelector('.fxo')) continue;
    row.querySelector('.wend span, .wend')?.insertAdjacentHTML('beforeend', `<span class="fxo small muted" style="display:block">${esc(t.ocur)} ${chf(Math.abs(+t.oa))}</span>`); } }catch(e){ console.warn(e); }
  return r; })(render);

/* ---------- Abschied von Wallet (Etappe 5) ----------
   «Wallet abschliessen» unter Daten › Ohne Wallet arbeiten: hält das Datum fest. Danach fragt die App bei einem
   Wallet-Export nach (nur noch als Archiv sinnvoll) und die Erinnerung zum Hochladen der Kontoauszüge bleibt.
   Wallet-Buchungen bleiben unverändert in der App. */
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ const card = D && !S.locked && S.view === 'daten' && $('#wlready'); if(card && !$('#wldone')){ const done = D.settings.walletDone, R = wlReady(), ready = R.length && R.every(x => x.ok);
    card.insertAdjacentHTML('beforeend', done ? `<p class="small" id="wldone">Wallet abgeschlossen am ${esc(dShort(done))} – «Finanzen» ist jetzt dein einziges Programm. <button class="btn sm ghost" data-act="wlundone">Rückgängig</button></p>`
      : `<p class="small" id="wldone">${ready ? 'Alle Konten sind aktuell. Wenn du Wallet nicht mehr brauchst:' : 'Wenn alle Konten «✓ aktuell» zeigen, kannst du Wallet abschliessen.'} <button class="btn sm ${ready ? 'pri' : 'ghost'}" data-act="wldone">Wallet abschliessen</button></p>`); } }catch(e){ console.warn(e); }
  return r; })(render);
document.addEventListener('click', e => { const b = e.target.closest('[data-act="wldone"],[data-act="wlundone"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation();
  if(b.dataset.act === 'wlundone'){ delete D.settings.walletDone; save(); render(); return; }
  dialog(`<h3>Wallet abschliessen?</h3><p class="small">Ab jetzt führst du deine Finanzen nur noch hier. So geht es weiter:</p>
    <ul class="small"><li>Jeden Monat die Kontoauszüge aller Konten hochladen (Erinnerung am 1.).</li><li>Barzahlungen von Hand erfassen (Vorlagen helfen).</li>
    <li>Deine Wallet-Buchungen bleiben hier unverändert. Einen letzten Wallet-Export kannst du noch als Archiv importieren.</li><li>Das Wallet-Abo kündigst du selbst in Wallet bzw. im App-Store.</li></ul>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Abschliessen</button></div>`,
  k => { if(k === 'ok') D.settings.walletDone = todayIso(); }); }, true);
// Nach dem Abschluss: Wallet-Export nur noch bewusst importieren
bkApply = (prev => function(results){
  try{ if(D.settings.walletDone && (results || []).some(r => r.f?.wallet) && !confirm('Wallet ist abgeschlossen. Diesen Wallet-Export trotzdem importieren (z. B. als letztes Archiv)? Schon Vorhandenes wird übersprungen.')) return; }catch(e){}
  return prev.apply(this, arguments); })(bkApply);
