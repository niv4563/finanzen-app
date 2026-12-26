/* ---------- Oberfläche 2.00: weniger Seiten, klare Bereiche ----------
   1. Menü: 9 Einträge statt 18. Bereiche mit Reitern (Buchungen, Budget, Kommende Zahlungen, Planen, Gönnen,
      Analyse, Kategorien & Regeln, Einstellungen). Keine Seite fällt weg, alle bleiben über Reiter erreichbar.
      Wird bei jedem Zeichnen neu gesetzt (schnell), weil andere Dateien HUBS/NAV4/TABS beim Laden noch ergänzen.
   2. Unterleiste Handy: Start, Buchungen, Budget, Planen, Analyse (+ Menü).
   3. Aufräumen nach jedem Zeichnen:
      – Karte «Lohn ist da» nur noch im Budget und auf der Startseite (nicht mehr auf 4 weiteren Seiten);
      – Hinweis «Konten ohne Kontostand» nur noch auf der Startseite, dort kurz;
      – doppelte Überschrift unter der Kopfzeile ausgeblendet;
      – einleitender Erklärtext auf eine Zeile gekürzt, «Mehr» klappt ihn auf;
      – leere Seiten bekommen eine klare nächste Aktion. */
var UI2 = { done: false, ic: null, all: null };
const UI2_DUP = { rechnungen: /^Rechnungen$/, einkommen: /^Einkommen$/, mbw: /^Kategorien ordnen$/, angaben: /^Angaben ergänzen$/, wuensche: /^(Wünsche|Erlebnisse)/,
  analyse: /^Ausgaben-Analyse/, prognose: /^Prognose/, kaufen: /^Kaufliste$/, steuern: /^Steuern$/, ziele: /^Ziele/, plan: /^Mein Plan$/ };
function ui2Setup(){
  if(typeof HUBS === 'undefined') return; UI2.done = true;
  if(!UI2.ic) UI2.ic = {}; for(const h of HUBS) UI2.ic[h.k] ??= h.i;
  if(!UI2.all) UI2.all = {}; for(const [, items] of NAV4) for(const it of items) if(!String(it[0]).startsWith('@')) UI2.all[it[0]] ??= it;
  const icon = k => UI2.ic[k] || ICON.list, all = UI2.all;
  const has = v => !!(CUSTOM_V[v] || TITLES[v] || all[v]);
  const T = (id, l) => has(id) ? [[id, l]] : [];
  HUBS.length = 0;
  HUBS.push(
    { k: 'buch',   n: 'Buchungen',           i: all.buchungen?.[1] || ICON.list, tabs: [['buchungen', 'Liste'], ...T('kalender', 'Kalender'), ['belege', 'Belege'], ...T('import', 'Bankdateien')] },
    { k: 'konto',  n: 'Konten',              i: svgI('<path d="M4 7.5h14.5A1.5 1.5 0 0 1 20 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M4 7.5V6.5A2 2 0 0 1 6 4.5h11v3"/><path d="M20 12h-4a2 2 0 0 0 0 4h4"/>'), tabs: [['kontenalle', 'Alle Konten'], ['konten', 'Stände & Reserven']] },
    { k: 'budget', n: 'Budget',              i: icon('budget'), tabs: [['budget', 'Übersicht'], ...T('imgriff', 'Im Griff'), ['budgetedit', 'Planen'], ...T('einkommen', 'Einkommen'), ...T('geldfluss', 'Geldfluss'), ...T('regeln', 'Ampel')] },
    { k: 'zahl',   n: 'Rechnungen & Zahlungen',  i: icon('zahl'), tabs: [['kommend', 'Alle'], ...T('rechnungen', 'Rechnungen'), ...T('plaene', 'Regelmässig & Lohn'), ['abos', 'Abos'], ['jahr', 'Jahreskosten'], ...T('vorschau', 'Vorausschau')] },
    { k: 'plan',   n: 'Planen',              i: all.plan?.[1] || icon('rat'), tabs: [...T('plan', 'Übersicht'), ...T('stabil', 'Stabilität'), ['ziele', 'Ziele & Reserve'], ...T('steuern', 'Steuern'), ...T('coach', 'Tipps'), ...T('empfehlungen', 'Empfehlungen'), ...T('assistent', 'Frag die App')] },
    { k: 'goenn',  n: 'Gönnen',              i: icon('goenn'), tabs: [['goennen', 'Gönn-Topf'], ['kaufen', 'Kaufliste'], ['wuensche', 'Wünsche']] },
    { k: 'ana',    n: 'Analyse',             i: icon('ana'), tabs: [...T('bericht', 'Bericht'), ['statistik', 'Rückblick'], ['analyse', 'Ausgaben'], ...T('muster', 'Fixkosten & Muster'), ['prognose', 'Ausblick'], ...T('invest', 'Investitionen'), ...T('gesamt', 'Gesamtvermögen')] },
    { k: 'kat',    n: 'Kategorien & Regeln', i: icon('kat'), tabs: [['mbw', 'Kategorien'], ['zuordnung', 'Zuordnen'], ...T('angaben', 'Angaben ergänzen'), ['autoregeln', 'Regeln'], ...T('labels', 'Etiketten')] },
    { k: 'einst',  n: 'Einstellungen',       i: all.daten?.[1] || ICON.list, tabs: [['daten', 'Daten & Sicherheit'], ...T('wallet', 'Wallet'), ['pcverbinden', 'Server']] });
  const hub = k => { const h = HUBS.find(x => x.k === k); return ['@' + k, h.i, h.n]; };
  NAV4.length = 0;
  NAV4.push([null, [[ 'start', all.start?.[1] || ICON.start, 'Startseite' ], hub('konto'), hub('buch'), hub('budget'), hub('zahl')]],
    ['Planen & Auswerten', [hub('plan'), hub('goenn'), hub('ana')]],
    ['Einstellungen', [hub('kat'), hub('einst')]]);
  try{ if(typeof navCol === 'object'){ navCol['Planen & Auswerten'] = false; navCol['Einstellungen'] = false; } }catch(e){}
  const vs = k => HUBS.find(h => h.k === k).tabs.map(t => t[0]);
  TABS.length = 0;
  TABS.push(['start', ICON.start, 'Start', ['start', 'kverlauf']],
    ['buchungen', ICON.list, 'Buchungen', vs('buch')],
    ['budget', ICON.budget, 'Budget', [...vs('budget'), ...vs('plan'), ...vs('goenn')]],
    ['kommend', icon('zahl'), 'Zahlungen', vs('zahl')],
    ['bericht', icon('ana'), 'Analyse', vs('ana')]);
  for(const t of TABS) if(!has(t[0])) t[0] = t[3][0];
}
function ui2Tidy(){
  if(!D || S.locked) return; const v = S.view, main = $('#main'); if(!main) return;
  // Lohn-Karte nur im Budget und auf der Startseite
  if(['rechnungen', 'plan', 'kommend', 'plaene'].includes(v)) main.querySelectorAll('.ltcard').forEach(c => c.remove());
  // Startseite Handy: Kacheln, «Im Griff», Schnellknöpfe, Überblick – alles Weitere unter «Mehr Übersicht»
  if(v === 'start' && innerWidth <= 820 && S.stab !== 'budgets'){
    const extra = [...main.children].filter(el => el.matches('.hint:not(#abhint), .hsum, .plmini, .agrid.home'));
    if(extra.length){ let det = main.querySelector(':scope > details.hmore');
      if(!det){ det = document.createElement('details'); det.className = 'card mt hmore'; det.innerHTML = '<summary><b>Mehr Übersicht</b> <span class="small muted">Weitere Karten</span></summary>'; const end = main.querySelector(':scope > .homeedit'); end ? main.insertBefore(det, end) : main.appendChild(det); }
      extra.forEach(el => det.appendChild(el)); } }
  // Vorausschau-Liste: im Budget unter den Reitern, auf der Startseite unten (steht schon in «Im Griff» und «Kommende Zahlungen»)
  const va = main.querySelector(':scope > #vausschau');
  if(va){ if(v === 'start'){ const det = main.querySelector(':scope > details.hmore'), end = main.querySelector(':scope > .homeedit'); if(det) det.appendChild(va); else if(end) main.insertBefore(va, end); else main.appendChild(va); }
    else { const ht = main.querySelector(':scope > .hubtabs'); if(ht && ht.nextElementSibling !== va) ht.after(va); } }
  // Zweier-Raster mit ungerader Anzahl: letzte sichtbare Karte über die ganze Breite
  main.querySelectorAll('.g2').forEach(g => { const k = [...g.children].filter(x => x.offsetParent !== null); if(k.length > 2 && k.length % 2) k[k.length - 1].style.gridColumn = '1 / -1'; });
  // Reiter immer zuoberst
  const ht0 = main.querySelector(':scope > .hubtabs'); if(ht0 && main.firstElementChild !== ht0) main.prepend(ht0);
  // Hinweis «ohne Kontostand» nur auf der Startseite, dort kurz
  const ab = main.querySelector('#abhint');
  if(ab && v !== 'start') ab.remove();
  else if(ab && !ab.dataset.short){ ab.dataset.short = '1'; const sp = ab.querySelector('.sp'); if(sp){ sp.querySelector('.small')?.remove(); } ab.classList.add('abshort'); }
  // Bereich: Reiter und Titel immer da (manche Seiten zeichnen sich später neu)
  const h = typeof hubOf === 'function' ? hubOf(v) : null, tab = h ? (h.tabs.find(t => t[0] === v) || [])[1] : '';
  if(h){ if(!main.querySelector(':scope > .hubtabs')) try{ hubDecorate(); }catch(e){} const hh = $('header h1'); const hn = h.k === 'zahl' && innerWidth <= 820 ? 'Zahlungen' : h.n; if(hh && hh.textContent !== hn) hh.textContent = hn; }
  // doppelte Überschrift
  const title = ($('header h1')?.textContent || '').trim();
  const firstH = [...main.children].slice(0, 4).map(el => el.matches('h2') ? el : el.querySelector(':scope > h2.sp, :scope > h2')).find(Boolean);
  if(firstH && !firstH.dataset.ui2){ const t = firstH.textContent.trim(); firstH.dataset.ui2 = '1';
    if(t === title || t === tab || (UI2_DUP[v] && UI2_DUP[v].test(t))){ firstH.classList.add('ui2hide'); const row = firstH.parentElement; if(row && row !== main && row.classList.contains('row') && ![...row.children].some(c => c !== firstH && !c.classList.contains('ui2hide'))) row.classList.add('ui2hide'); } }
  main.querySelectorAll('h2:not(.ui2hide)').forEach(x => { if(x.textContent.trim() === title && x.offsetParent) x.classList.add('ui2hide'); });
  // Erklärtext auf eine Zeile
  const intro = [...main.children].slice(0, 5).find(el => el.matches('p.sub, p.small.muted') && el.textContent.length > 90);
  if(intro && !intro.dataset.ui2){ intro.dataset.ui2 = '1'; intro.classList.add('ui2clamp'); intro.insertAdjacentHTML('afterend', '<button type="button" class="ui2more" data-act="ui2more">Mehr erfahren</button>'); }
  // leere Seiten: nächste Aktion
  if(v === 'vorschau' && !main.querySelector('.ui2next') && /mindestens|noch keine|zu wenig/i.test(main.innerText))
    main.insertAdjacentHTML('beforeend', '<div class="card ui2next"><p>Die Vorausschau wird genauer, je mehr Buchungen da sind. Am schnellsten geht es mit einer Bankdatei.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-go="import">Bankdatei hochladen</button><button class="btn" data-go="imgriff">Zu «Im Griff»</button></div></div>');
  if(v === 'invest' && !main.querySelector('.ui2next') && /Keine Vorsorge- oder Anlagekonten/.test(main.innerText))
    main.insertAdjacentHTML('beforeend', '<div class="card ui2next"><p>Ein Konto wird hier gezeigt, wenn es die Art «Investkonto» oder «Langfristiges Konto» hat (z. B. Säule 3a, Depot).</p><button class="btn pri" data-go="konten">Konten öffnen</button></div>');
  if(v === 'labels' && !main.querySelector('.ui2next') && /Noch keine Etiketten/.test(main.innerText))
    main.insertAdjacentHTML('beforeend', '<div class="card ui2next"><p>Beispiel: Etikett «Ferien 2026» an alle Buchungen der Reise hängen und danach sehen, was die Ferien gekostet haben. Etiketten setzt du in einer Buchung.</p><button class="btn pri" data-go="buchungen">Zu den Buchungen</button></div>');
}
render = (prev => function(){ try{ ui2Setup(); }catch(e){ console.warn('ui2', e); } const r = prev.apply(this, arguments); queueMicrotask(() => { try{ ui2Tidy(); }catch(e){ console.warn('ui2', e); } }); return r; })(render);
document.addEventListener('click', e => { const b = e.target.closest('[data-act="ui2more"]'); if(!b) return; e.stopPropagation(); const p = b.previousElementSibling; if(p){ p.classList.toggle('ui2open'); b.textContent = p.classList.contains('ui2open') ? 'Weniger' : 'Mehr erfahren'; } }, true);
