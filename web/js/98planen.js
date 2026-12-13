/* ---------- Budget › Planen aufräumen ----------
   Unter Planen standen Karten, die es auch auf der Übersicht bzw. im Reiter Einkommen gibt:
   Abstimmungskarte («Übersicht, Planen und Geldfluss verbinden»), Monatsbalken («Budget …») und
   der Einkommensblock. Planen zeigt jetzt nur noch, was zum Planen gehört; das Einkommen hat
   einen Verweis auf den Reiter «Einkommen» (dort auch auf dem Handy änderbar).
   Geldfluss auf dem Handy: zeigt jetzt die Liste aller Verbindungen des Plans (Änderung in 86.js).
   Spätere Zusatzkarten prüfen die IDs #synccard/#bdband – leere Platzhalter verhindern, dass sie
   auf Planen erneut eingefügt werden. Die Übersicht bleibt unverändert. */
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'budgetedit'){ const m = $('#main'); if(m){
    for(const id of ['synccard', 'bdband']){ const e = m.querySelector('#' + id); if(e && !e.hidden) e.remove(); if(!m.querySelector('#' + id)) m.insertAdjacentHTML('afterbegin', `<i id="${id}" hidden></i>`); }
    const inc = [...m.querySelectorAll(':scope > .card.bdet')].find(c => (c.querySelector('h3')?.textContent || '').trim().startsWith('Einkommen'));
    if(inc) inc.outerHTML = `<div class="card mt plinc"><div class="row" style="gap:10px;align-items:center"><span class="sp"><b>Einkommen</b><em class="small muted" style="display:block;font-style:normal">Lohn und Nebeneinkommen planst du im Reiter «Einkommen».</em></span><button class="btn sm" data-go="einkommen">Einkommen ›</button></div></div>`;
  } } }catch(e){ console.warn(e); }
  return r; })(render);
