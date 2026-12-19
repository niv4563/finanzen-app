/* ---------- Budgets nach Monat/Jahr mit Umschalter; Statistik: Vermögen und Berichte (1.99.13) ----------
   Budgetkarte (Handy, Reiter «Budgets & Ziele»): pro Kategorie ausgegeben in % oder verbleibend in CHF,
   Monat oder ganzes Jahr. Wöchentliche und einmalige Budgets gibt es im Modell nicht – dafür bleibt der Plan monatlich.
   Statistik bekommt die Reiter «Vermögen» (Konten, Schulden, Währungen) und «Berichte» (Tabellen und Vergleich). */
function hdBudgetCard(){
  const per = S.bper2 || 'm', mode = S.bmode2 || 'pct', ym = C.m[S.ym] ? S.ym : TODAY, y = ym.slice(0, 4);
  const months = per === 'm' ? [ym] : C.months.filter(m => m.startsWith(y)), label = per === 'm' ? ymLabel(ym) : 'Jahr ' + y;
  const rows = D.cats.filter(c => !c.archived).map(c => ({c,
    plan: months.reduce((s, m) => s + (+C.m[m]?.plan?.[c.id] || 0), 0), ist: months.reduce((s, m) => s + Math.max(0, +C.ist?.[c.id]?.[m] || 0), 0)}))
    .filter(x => x.plan > 0).sort((a, b) => b.ist / b.plan - a.ist / a.plan);
  const P = rows.reduce((s, x) => s + x.plan, 0), I = rows.reduce((s, x) => s + x.ist, 0), idx = C.months.indexOf(ym);
  const line = x => { const p = x.ist / x.plan, left = x.plan - x.ist, col = p > 1 ? 'var(--bad)' : p > .85 ? 'var(--warn)' : 'var(--ok,#2e8b57)';
    return `<div class="brow3"><div class="row"><span class="sp nm">${esc(x.c.name)}</span><b class="num ${left < 0 && mode === 'rest' ? 'neg' : ''}">${mode === 'pct' ? Math.round(p * 100) + ' %' : (left < 0 ? '−' : '') + 'CHF ' + chf0(Math.abs(left))}</b></div>
      <div class="bar"><i style="width:${Math.min(100, p * 100)}%;background:${col}"></i></div>
      <div class="small muted">${mode === 'pct' ? 'CHF ' + chf0(x.ist) + ' von ' + chf0(x.plan) : (left < 0 ? 'zu viel · ' : 'übrig · ') + 'CHF ' + chf0(x.ist) + ' von ' + chf0(x.plan)}</div></div>`; };
  const seg = (k, cur, items, act) => `<div class="seg" style="margin:8px 0">${items.map(([v, l]) => `<button type="button" class="${cur === v ? 'on' : ''}" data-act="${act}" data-v="${v}">${l}</button>`).join('')}</div>`;
  return `<div class="xcard hbudget"><div class="ah"><div><h3>Meine Budgets</h3><span class="small muted">Wie viel ist von jedem Budget schon weg?</span></div></div>
    ${seg('per', per, [['m', 'Monatlich'], ['y', 'Jährlich']], 'bper2')}
    <div class="row" style="align-items:center;gap:8px"><button type="button" class="btn sm" data-act="bdm" data-d="-1" ${per === 'm' && idx > 0 ? '' : 'disabled'} aria-label="Vorheriger Monat">‹</button><b class="sp" style="text-align:center">${esc(label)}</b><button type="button" class="btn sm" data-act="bdm" data-d="1" ${per === 'm' && idx < C.months.length - 1 ? '' : 'disabled'} aria-label="Nächster Monat">›</button></div>
    ${seg('mode', mode, [['pct', 'Ausgegeben (%)'], ['rest', 'Verbleibend (CHF)']], 'bmode2')}
    ${rows.length ? `<div class="small muted" style="margin:0 0 6px">Total: CHF ${chf0(I)} von ${chf0(P)} ausgegeben</div>${rows.map(line).join('')}` : '<p class="small muted">Für diesen Zeitraum ist noch kein Budget geplant. Unter «Plan bearbeiten» Beträge eintragen.</p>'}
    <a class="wmore" data-go="budgetedit">Plan bearbeiten</a></div>`;
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="bper2"],[data-act="bmode2"],[data-act="bdm"]'); if(!a || !D) return; e.stopPropagation();
  if(a.dataset.act === 'bper2') S.bper2 = a.dataset.v; else if(a.dataset.act === 'bmode2') S.bmode2 = a.dataset.v;
  else { const i = C.months.indexOf(C.m[S.ym] ? S.ym : TODAY) + (+a.dataset.d); if(C.months[i]) S.ym = C.months[i]; }
  render();
}, true);
(prev => { render = function(){ const r = prev.apply(this, arguments); queueMicrotask(() => { try{
    const main = document.getElementById('main');
    if(!main || !D || S.locked || window.innerWidth > 820 || S.view !== 'start' || S.stab !== 'budgets' || main.querySelector('.hbudget')) return;
    main.querySelector(':scope > .stabs')?.insertAdjacentHTML('afterend', hdBudgetCard()); }catch(e){ console.warn('budgetkarte', e); } }); return r; }; })(render);

// Statistik: zwei weitere Reiter
if(!STAB.some(t => t[0] === 'verm')) STAB.push(['verm', 'Vermögen'], ['ber', 'Berichte']);
vStatistik = (prev => function(){
  const tab = S.atab2 || 'saldo'; if(tab !== 'verm' && tab !== 'ber') return prev.apply(this, arguments);
  const a = apGet(), body = tab === 'verm'
    ? `<div class="agrid">${cardWealth()}${cardByAccount(a)}${cardDebts()}</div>`
    : `<div class="agrid">${cardCompare(a)}${cashTable(a)}${balTable(a)}${report(a)}</div>`;
  return `<div class="stabs">${STAB.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-act="atab2" data-t="${k}">${l}</button>`).join('')}</div>${body}${perSheet()}`;
})(vStatistik);
