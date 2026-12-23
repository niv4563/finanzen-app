/* ---------- Buchungsliste: nichts bleibt unbemerkt ausgeblendet (2.12.1) ----------
   23.12.2026: Der Kontofilter der Liste blieb über Tage gespeichert («Kreditkarte»). Hochgeladene Buchungen des Privatkontos waren da,
   aber unsichtbar, und die App sagte es nirgends. Jetzt: deutlicher Hinweis mit Knopf, der Filter gilt nur bis zum nächsten Öffnen,
   und nach dem Hochladen zeigt die App auf Wunsch genau die Buchungen aus der Datei. */
UI_KEEP = UI_KEEP.filter(k => k !== 'facc');
render = (prev => function(){ const r = prev.apply(this, arguments); try{ if(S.view === 'buchungen' && D && !S.locked && !$('#lifilter')){ const a = S.facc, q = (S.q || '').trim(); if(a || q){
    const p = S.bper, imp = D.tx.filter(t => !t.planned && (!p || (t.d >= p.from && t.d <= p.to))), weg = a ? imp.filter(t => bkAcc(t) !== a && t.toAcc !== a && t.bacc !== a).length : 0;
    $('#facc')?.parentElement?.insertAdjacentHTML('afterend', `<div class="hint row" id="lifilter" role="status" style="gap:10px;flex-wrap:wrap;margin:10px 0"><span class="sp"><b>Du siehst nur ${a ? `«${esc(accName(a))}»` : ''}${a && q ? ' und ' : ''}${q ? `Treffer für «${esc(q)}»` : ''}.</b>${weg ? ` ${weg} ${weg === 1 ? 'Buchung' : 'Buchungen'} auf anderen Konten ${weg === 1 ? 'ist' : 'sind'} ausgeblendet.` : ''}</span><button class="btn sm pri" data-act="lialle">Alle zeigen</button></div>`); } } }catch(e){ console.warn('li', e); } return r; })(render);
fiApply = (prev => function(P){ const L = P?.accs?.flatMap(a => a.list.map(x => x.d)).sort() || []; S.fiInfo = L.length && !S._inNb ? { n: L.length, von: L[0], bis: L[L.length - 1] } : null; return prev.apply(this, arguments); })(fiApply);
fiDone = (prev => function(){ const r = prev.apply(this, arguments), I = S.fiInfo; S.fiInfo = null; if(!I) return r; S.facc = ''; S.q = '';          // «Fertig» soll nie auf eine gefilterte Liste führen
  $('#dlgbody h3')?.insertAdjacentHTML('afterend', `<p class="small" id="fidatei">In der Datei: <b>${I.n} Buchungen</b> vom ${nbD(I.von)} bis <b>${nbD(I.bis)}</b>.</p>`);
  setTimeout(() => $('#dlgbody .acts [data-dlg="ok"]')?.insertAdjacentHTML('beforebegin', `<button type="button" class="btn" data-act="lizeig" data-d="${I.bis}">Buchungen ansehen</button>`), 50); return r; })(fiDone);
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="lialle"],[data-act="lizeig"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation(); S.facc = ''; S.q = '';
  if(b.dataset.act === 'lizeig'){ $('#dlg').close(); S.view = 'buchungen'; S.bper = perRange('m', b.dataset.d); S.ym = b.dataset.d.slice(0, 7); } render(); if(b.dataset.act === 'lizeig') scrollTo(0, 0); }, true);
