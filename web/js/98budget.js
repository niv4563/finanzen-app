/* ---------- Budget › Übersicht: ein klarer Block statt mehrerer Karten mit verschiedenen Zahlen ----------
   • Pro Monat: Einkommen − Ausgaben = Rest, darunter die Kategorien nach Gruppe.
   • Alle Zahlen kommen aus derselben Monatsrechnung (C.m) wie Planen, Einkommen und Geldfluss –
     dieselbe Zahl steht überall gleich.
   • Miete ist EINE Zeile. Was vom Konto der Miete weiterbezahlt wird (z. B. Hypothek und Nebenkosten
     von einem Wohnkonto), steht nur als Aufteilung darunter und zählt nicht nochmals.
   • Sind Hypothek oder Nebenkosten zusätzlich als eigene Kategorie budgetiert, wird das gemeldet und
     lässt sich mit einem Tipp zusammenfassen (mit Rückgängig). */
const BK_GORDER = ['fix', 'leben', 'freizeit', 'schulden', 'spar'];
function bkMiete(){ return D.cats.find(c => c.id === 'miete') || D.cats.find(c => /^miete\b/i.test(c.name)); }
function bkMieteTeile(){ const mc = bkMiete(); if(!mc) return [];
  return D.cats.filter(c => c !== mc && !c.archived && /hypothek|nebenkosten/i.test(c.name)); }
function bkMonths(){ return C.months; }
function vBudgetKlar(){
  const ms = bkMonths(); if(!ms.length) return '<div class="card"><p class="muted">Noch kein Budget vorhanden.</p></div>';
  let ym = S.bkM && ms.includes(S.bkM) ? S.bkM : (ms.includes(TODAY) ? TODAY : ms[0]); S.bkM = ym;
  const m = C.m[ym], i = ms.indexOf(ym), inc = +m.inc || 0, out = +m.out || 0, rest = inc - out;
  const mc = bkMiete(), teile = bkMieteTeile(), doppelt = teile.filter(c => +(m.plan[c.id]) > 0);
  const byG = {};
  for(const c of D.cats){ const v = +(m.plan[c.id]) || 0; if(v < 0.5) continue;
    const g = BK_GORDER.includes(c.group) ? c.group : (c.id === 'rueck' ? 'fix' : 'freizeit'); (byG[g] ??= []).push([c, v]); }
  const mieteDetail = () => { if(!mc || !mc.acc) return ''; const A = D.accounts.find(a => a.id === mc.acc); if(!A) return '';
    const fix = +((A.outM?.[ym] ?? A.out) || 0), ein = +(m.plan[mc.id]) || 0;
    const parts = (D.settings.mieteTeile || []).filter(t => t.v > 0);
    const was = parts.length ? parts.map(t => `${esc(t.name)} CHF ${chf0(t.v)}`).join(' · ') : (fix ? `${esc(A.outLabel || 'Fixe Zahlungen')} CHF ${chf0(fix)}` : '');
    if(!was) return `<div class="small muted">geht aufs ${esc(A.name)}</div>`;
    const bleibt = ein - (parts.length ? parts.reduce((a, t) => a + t.v, 0) : fix);
    return `<div class="small muted">geht aufs ${esc(A.name)} · davon bezahlt: ${was}${Math.abs(bleibt) >= 1 ? ` · ${bleibt > 0 ? 'bleibt' : 'fehlt'} CHF ${chf0(Math.abs(bleibt))} auf dem Konto` : ''} – zählt nicht nochmals</div>`; };
  const grp = BK_GORDER.filter(g => byG[g]).map(g => { const L = byG[g].sort((a, b) => b[1] - a[1]), sum = L.reduce((a, x) => a + x[1], 0);
    return `<div class="bkg"><div class="li" style="background:var(--soft,rgba(23,50,90,.06));font-weight:600"><span class="sp">${esc(GROUPS[g]?.n || g)}</span><b class="num">CHF ${chf0(sum)}</b></div>
      ${L.map(([c, v]) => `<div class="li" ${c.id === 'rueck' ? 'data-go="jahr"' : `data-act="budedit" data-c="${c.id}" data-ym="${ym}"`} style="cursor:pointer;align-items:flex-start;gap:10px">
        <div class="sp"><span>${esc(c.name)}</span>${c === mc ? mieteDetail() : ''}${doppelt.includes(c) ? '<div class="small neg">ist schon in der Miete enthalten – zählt doppelt</div>' : ''}</div>
        <span class="num">CHF ${chf0(v)}</span></div>`).join('')}</div>`; }).join('');
  const warn = doppelt.length ? `<div class="card mt" style="border:2px solid var(--warn,#c77700)"><h3 style="margin:0 0 4px">Doppelt gezählt</h3>
      <p class="small" style="margin:0 0 8px">${doppelt.map(c => '«' + esc(c.name) + '»').join(' und ')} ${doppelt.length > 1 ? 'sind' : 'ist'} zusätzlich zur Miete budgetiert. Das Geld dafür ist aber schon in der Miete enthalten.</p>
      <button class="btn" data-act="bkmerge">Unter Miete zusammenfassen</button>
      <p class="small muted" style="margin:6px 0 0">Ab ${ymLabel(TODAY)} zählt nur noch die Miete. ${doppelt.length > 1 ? 'Die Beträge bleiben' : 'Der Betrag bleibt'} als Aufteilung unter der Miete sichtbar. Frühere Monate bleiben unverändert. Rückgängig möglich.</p></div>` : '';
  const nav = `<div class="row" style="gap:8px;align-items:center;justify-content:space-between">
      <button class="btn sm" data-act="bkm" data-m="${ms[i - 1] || ''}" ${i > 0 ? '' : 'disabled'} aria-label="Vorheriger Monat">‹</button>
      <b>${ymLabel(ym)}${ym === TODAY ? ' <span class="tag">jetzt</span>' : ''}</b>
      <button class="btn sm" data-act="bkm" data-m="${ms[i + 1] || ''}" ${i < ms.length - 1 ? '' : 'disabled'} aria-label="Nächster Monat">›</button></div>`;
  // Platzhalter: ältere Zusatzkarten (Abstimmung, Monatsbalken, Excel-Tabelle) prüfen diese IDs und
  // werden auf der Übersicht dadurch nicht nochmals eingefügt – sie zeigten dieselben Zahlen anders.
  return '<i id="synccard" hidden></i><i id="bdband" hidden></i>' + head('Budget', 'Dein Plan für den Monat. Antippen zum Ändern.') + `
    <div class="card">${nav}
      <div class="bdiff" style="display:grid;grid-template-columns:1fr auto 1fr auto 1fr;gap:6px;align-items:end;margin-top:12px;text-align:center">
        <div><div class="small muted">Einkommen</div><b class="num">${chf0(inc)}</b></div><span>−</span>
        <div><div class="small muted">Ausgaben</div><b class="num">${chf0(out)}</b></div><span>=</span>
        <div><div class="small muted">Rest</div><b class="num ${rest < -0.5 ? 'neg' : ''}">${rest < -0.5 ? '−' : ''}${chf0(Math.abs(rest))}</b></div></div>
      ${rest < -0.5 ? `<p class="small neg" style="margin:8px 0 0">CHF ${chf0(-rest)} mehr verplant als Einkommen.</p>` : ''}
    </div>${warn}
    <div class="card mt"><div class="list">${grp || '<p class="small muted">In diesem Monat ist nichts budgetiert.</p>'}</div>
      <div class="li" style="font-weight:700;display:flex;gap:10px;align-items:center"><span class="sp" style="flex:1">Ausgaben total</span><b class="num">CHF ${chf0(out)}</b></div>
      <p class="small muted" style="margin:6px 0 0">Ausgaben inkl. Sparen und Schuldenabbau. Gleiche Zahlen wie unter Planen, Einkommen und Geldfluss.</p></div>
    <div class="row mt" style="gap:8px;flex-wrap:wrap"><button class="btn ghost" data-go="budgetedit">Budget planen ›</button><button class="btn ghost" data-go="einkommen">Einkommen ändern ›</button><button class="btn ghost" data-act="xlsxplan2">Excel hochladen</button></div>`;
}
function bkMerge(){
  const mc = bkMiete(); if(!mc) return; const snap = JSON.stringify(D), teile = bkMieteTeile(), parts = [];
  for(const c of teile){ const p = D.plan[c.id] || {}; const v = +(p[TODAY] ?? 0) || +Object.entries(p).filter(([k]) => k >= TODAY).map(x => x[1]).find(x => +x > 0) || 0;
    if(v > 0) parts.push({name: c.name.replace(/\s*&\s*Energie/i, ''), v});
    for(const k of Object.keys(p)) if(k >= TODAY) p[k] = 0; }
  if(parts.length) D.settings.mieteTeile = parts;
  calc(); save(); S.undo = {snap, label: 'Unter Miete zusammengefasst'}; render(); toastMsg('Zusammengefasst – zählt nur noch einmal');
}
TITLES.budget = 'Budget';
CUSTOM_V.budget = vBudgetKlar;
document.addEventListener('click', e => { const a = e.target.closest('[data-act="bkm"],[data-act="bkmerge"]'); if(!a || !D) return; e.stopPropagation();
  if(a.dataset.act === 'bkmerge') return bkMerge(); if(!a.dataset.m) return; S.bkM = a.dataset.m; render(); }, true);
// Die Tabelle «Aufbau wie deine Excel-Tabelle» steht neu unter Budget › Planen (nicht mehr auf der Übersicht).
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'budgetedit' && !$('#bdxl') && typeof bdXlHtml === 'function'){ const m = $('#main'), t = m?.querySelector(':scope > .hubtabs');
    const h = bdXlHtml((S.ym || TODAY).slice(0, 4)); t ? t.insertAdjacentHTML('afterend', h) : m?.insertAdjacentHTML('afterbegin', h); } }catch(e){ console.warn(e); }
  return r; })(render);
