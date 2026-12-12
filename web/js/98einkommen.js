/* ---------- Budget › Einkommen: eigener Reiter für das geplante Einkommen ----------
   Nur das Budget (geplant): Lohn und Nebeneinkommen pro Monat ansehen und ändern – auf dem Handy
   gleich gut wie am PC. Was effektiv eingegangen ist, zeigen weiterhin die Buchungen.
   Ändern läuft über den bestehenden Dialog incDialog (nur dieser Monat · ab diesem Monat · ganzes Jahr). */
function vEinkommen(){
  const years = [...new Set(C.months.map(m => m.slice(0, 4)))];
  let y = S.incY && years.includes(S.incY) ? S.incY : (years.includes(TODAY.slice(0, 4)) ? TODAY.slice(0, 4) : years.at(-1));
  if(!y) return head('Einkommen') + '<div class="card"><p class="muted">Noch kein Budget vorhanden.</p></div>';
  S.incY = y;
  const ms = C.months.filter(m => m.startsWith(y)), side = (D.incSide || []).filter(s => ms.some(m => +(s.plan?.[m]) > 0));
  const tot = ms.reduce((a, m) => a + (+D.income[m] || 0), 0), lohnY = ms.reduce((a, m) => a + lohnOf(m), 0);
  const yi = years.indexOf(y);
  const nav = `<div class="row" style="gap:8px;align-items:center;margin:0 0 10px">
      <button class="btn sm" data-act="einky" data-y="${years[yi - 1] || ''}" ${yi > 0 ? '' : 'disabled'} aria-label="Vorheriges Jahr">‹</button>
      <b style="min-width:4em;text-align:center">${y}</b>
      <button class="btn sm" data-act="einky" data-y="${years[yi + 1] || ''}" ${yi < years.length - 1 ? '' : 'disabled'} aria-label="Nächstes Jahr">›</button></div>`;
  const rows = ms.map(m => { const l = lohnOf(m), s = isSum(m), cur = m === TODAY;
    return `<div class="li" style="align-items:center;gap:10px${cur ? ';background:var(--soft,rgba(23,50,90,.06))' : ''}">
      <div class="sp"><b>${ymLabel(m)}</b>${cur ? ' <span class="tag">jetzt</span>' : ''}<div class="small muted">Lohn CHF ${chf0(l)}${s ? ` · Nebeneinkommen CHF ${chf0(s)}` : ''}</div></div>
      <b class="num">CHF ${chf0(l + s)}</b>
      <button class="btn sm" data-act="incedit" data-id="_lohn" data-ym="${m}" aria-label="Lohn ${ymLabel(m)} ändern">Lohn ändern</button></div>`; }).join('');
  const sideRows = side.map(s => `<div class="li" style="align-items:center;gap:10px"><div class="sp"><b>${esc(s.name)}</b>
      <div class="small muted">${ms.filter(m => +(s.plan?.[m]) > 0).map(m => ymShort(m) + ' ' + chf0(+s.plan[m])).join(' · ')}</div></div>
      <button class="btn sm" data-act="incedit" data-id="${s.id}" data-ym="${ms.find(m => +(s.plan?.[m]) > 0) || ms[0]}">Ändern</button></div>`).join('');
  return head('Einkommen', 'Geplantes Einkommen im Budget. Was effektiv eingegangen ist, siehst du in den Buchungen.') + `
    <div class="stats">${kpi('Einkommen ' + y, chf0(tot), 'geplant, ganzes Jahr')}${kpi('davon Lohn', chf0(lohnY), 'Ø ' + chf0(lohnY / Math.max(1, ms.length)) + ' pro Monat')}${kpi('Nebeneinkommen', chf0(tot - lohnY), side.length + ' Posten')}</div>
    <div class="card mt">${nav}<h3 style="margin:0 0 4px">Lohn netto pro Monat</h3>
      <p class="small muted" style="margin:0 0 6px">Tippe auf «Lohn ändern». Du wählst dann, ob der Betrag nur für diesen Monat, ab diesem Monat oder fürs ganze Jahr gilt – z. B. den 13. Monatslohn nur im Auszahlungsmonat.</p>
      <div class="list">${rows}</div></div>
    <div class="card mt"><h3 style="margin:0 0 4px">Nebeneinkommen</h3>
      <div class="list">${sideRows || '<p class="small muted">Keine Nebeneinkommen in diesem Jahr.</p>'}</div>
      <button class="btn sm" style="margin-top:8px" data-act="incedit" data-id="new" data-ym="${ms.includes(TODAY) ? TODAY : ms[0]}">+ Nebeneinkommen</button></div>`;
}
TITLES.einkommen = 'Einkommen';
CUSTOM_V.einkommen = vEinkommen;
(() => { const h = HUBS.find(x => x.k === 'budget'); if(h && !h.tabs.some(t => t[0] === 'einkommen')){ const i = h.tabs.findIndex(t => t[0] === 'budgetedit'); h.tabs.splice(i >= 0 ? i + 1 : h.tabs.length, 0, ['einkommen', 'Einkommen']); } })();
document.addEventListener('click', e => { const a = e.target.closest('[data-act="einky"]'); if(!a || !D || !a.dataset.y) return; e.stopPropagation(); S.incY = a.dataset.y; render(); }, true);
