/* ---------- Handy-Startseite (1.99.13): kompakt wie eine App ----------
   Auf dem Handy (Breite bis 820 px) zuerst das Wichtigste: Kontokacheln, Tachometer, die grossen Auswertungen.
   Die langen Erklär-Karten («Heute», «Alltagsbudget», «Lohn ist da» …) wandern in «Mehr Übersicht» ans Ende.
   Eigenes Design; nur die Anordnung folgt dem Prinzip gängiger Finanz-Apps. Am PC bleibt alles wie bisher. */
var hdOut = t => bdSkip(t) ? 0 : (t.imp ? +t.sa || 0 : (t.c === '_inc' ? +t.a || 0 : -(+t.a || 0)));
function hdFlow(from, to){
  let ein = 0, aus = 0;
  for(const t of D.tx){ if(t.d < from || t.d > to) continue; const v = hdOut(t); if(v > 0) ein += v; else aus -= v; }
  return {ein: r2(ein), aus: r2(aus)};
}
function hdGauge(frac, label, value, sub, big){
  const f = Math.max(0, Math.min(1, isFinite(frac) ? frac : 0)), ang = -90 + 180 * f, r = 46, cx = 60, cy = 58;
  const arc = (a0, a1, col) => { const p = a => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1); return `<path d="M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="butt"/>`; };
  return `<div class="hgauge ${big ? 'big' : ''}"><svg viewBox="0 0 120 68" role="img" aria-label="${esc(label)}: ${esc(value)}">${arc(-90, -35, 'var(--bad,#c0392b)')}${arc(-33, 33, 'var(--warn,#d9962b)')}${arc(35, 90, 'var(--ok,#2e8b57)')}
    <line x1="${cx}" y1="${cy}" x2="${(cx + 38 * Math.sin(ang * Math.PI / 180)).toFixed(1)}" y2="${(cy - 38 * Math.cos(ang * Math.PI / 180)).toFixed(1)}" stroke="var(--ink,#222)" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="5" fill="var(--ink,#222)"/></svg>
    <b class="num">${esc(value)}</b><span class="small muted">${esc(label)}</span>${sub ? `<span class="small muted">${esc(sub)}</span>` : ''}</div>`;
}
function hdTiles(){
  const accs = activeAccs().filter(a => !a.archived);
  // Genauer Betrag in der Währung des Kontos (wie Bank und Wallet), nicht gerundet und nicht umgerechnet
  return `<div class="htiles">${accs.map(a => { const cur = accCur(a), raw = +accValRaw(a) || 0, v = accVal(a), miss = typeof balMissing === 'function' && balMissing(a), dim = !v && !miss;
    return `<button type="button" class="ht ${dim ? 'dim' : ''}" data-act="baledit" data-id="${a.id}" style="${dim ? '' : 'background:' + wAccColor(a)}"><span class="n">${esc(a.name)}</span><b class="num">${cur !== 'CHF' ? '<small>' + esc(cur) + '</small> ' : ''}${raw < 0 ? '−' : ''}${chf(Math.abs(raw))}</b>${miss ? '<span class="m">Stand fehlt</span>' : ''}</button>`; }).join('')}
    <button type="button" class="ht add" data-go="konten"><span class="n">Konten verwalten</span><b>+</b></button></div>`;
}
function hdDash(){
  const to = todayIso(), f30 = dAdd(to, -29), fp = dAdd(to, -59), tp = dAdd(to, -30), cur = hdFlow(f30, to), prv = hdFlow(fp, tp);
  const liquid = activeAccs().filter(a => !a.archived && (a.liquid || a.main)).reduce((s, a) => s + accVal(a), 0);
  const up = (typeof upcoming === 'function' ? upcoming(30) : []).reduce((s, x) => s + (+x.v || 0), 0);
  const monthly = Math.max(1, cur.aus), months = liquid / monthly, net = cur.ein - cur.aus;
  const debt = D.accounts.filter(a => a.kind === 'debt' && !a.archived).reduce((s, a) => s + Math.max(0, -accVal(a)), 0);
  const dAus = prv.aus ? (cur.aus - prv.aus) / prv.aus * 100 : 0;
  return `<div class="xcard hdash"><div class="ah"><div><h3>Mein Überblick</h3><span class="small muted">Letzte 30 Tage und Ausblick auf die nächsten 30</span></div></div>
    <div class="hg2">${hdGauge(months / 3, 'Reserve', months.toFixed(1).replace('.', ',') + ' Mt.', 'so lange reicht das flüssige Geld', true)}
      ${hdGauge(cur.ein ? 0.5 + net / cur.ein / 2 : 0.5, 'Cashflow', (net < 0 ? '−' : '+') + chf0(Math.abs(net)), 'Einnahmen minus Ausgaben', true)}</div>
    <div class="hg4">${hdGauge(1 - Math.min(1, cur.ein ? cur.aus / cur.ein : 1), 'Ausgaben', chf0(cur.aus), prv.aus ? (dAus > 0 ? '+' : '−') + Math.abs(Math.round(dAus)) + ' %' : '')}
      ${hdGauge(cur.ein ? (cur.ein - cur.aus) / cur.ein * 2.5 : 0, 'Sparquote', cur.ein ? Math.round((cur.ein - cur.aus) / cur.ein * 100) + ' %' : '–')}
      ${hdGauge(liquid > 0 ? 1 - Math.min(1, up / liquid) : 0, 'Ausblick', chf0(liquid - up), 'nach geplanten Zahlungen')}
      ${hdGauge(debt ? 1 - Math.min(1, debt / Math.max(1, Math.abs(liquid) + debt)) : 1, 'Schulden', chf0(debt))}</div></div>`;
}
function hdArrange(){
  try{ const main = document.getElementById('main');
    if(!main || !D || S.locked || S.view !== 'start' || window.innerWidth > 820) return;
    if((S.stab || 'konten') !== 'konten'){   // Reiter «Budgets & Ziele»: Karten über den Reitern nach unten
      const tb = main.querySelector(':scope > .stabs'); if(!tb || main.querySelector('.hmore')) return;
      const pre = []; for(const el of [...main.children]){ if(el === tb) break; pre.push(el); }
      if(pre.length){ const det = document.createElement('details'); det.className = 'card mt hmore'; det.innerHTML = '<summary><b>Mehr Übersicht</b> <span class="small muted">Prognose, Lohn, Hinweise</span></summary>'; main.appendChild(det); pre.forEach(w => det.appendChild(w)); }
      return; }
    if(main.querySelector('.htiles')) return;
    const q = s => main.querySelector(':scope > ' + s), tabs = q('.stabs'); if(!tabs) return;
    q('.alist')?.remove();
    tabs.insertAdjacentHTML('afterend', hdTiles());
    const chips = q('.hchips'); if(chips) main.querySelector('.htiles').after(chips);
    (chips || main.querySelector('.htiles')).insertAdjacentHTML('afterend', hdDash());
    const wordy = ['.todaycard', '.lbcard', '.ltcard', ':scope > section.card'].map(s => main.querySelector(s.startsWith(':scope') ? s : ':scope > ' + s)).filter(Boolean);
    if(wordy.length){ const det = document.createElement('details'); det.className = 'card mt hmore'; det.innerHTML = '<summary><b>Mehr Übersicht</b> <span class="small muted">Heute, Lohn, Alltagsbudget, Prognose</span></summary>';
      const end = main.querySelector(':scope > .homeedit'); (end ? main.insertBefore(det, end) : main.appendChild(det)); wordy.forEach(w => det.appendChild(w)); }
  }catch(e){ console.warn('handy', e); }
}
render = (prev => function(){ const r = prev.apply(this, arguments); queueMicrotask(hdArrange); return r; })(render);
