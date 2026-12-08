/* =====================================================================
   1.80.0 – AUS KORREKTUREN LERNEN
   • Änderst du eine automatisch zugeordnete Kategorie, merkt sich die App das für diesen Händler:
     Ab sofort gilt deine Wahl, und andere automatisch falsch zugeordnete Buchungen beim gleichen
     Händler werden gleich mit korrigiert (nie solche, die du selbst gesetzt hast).
   • Wiederkehrende Fehler: Liegt eine Quelle (z. B. «bekannter Händler» oder «ähnliche
     Buchungstexte») zweimal mit derselben Kategorie falsch, setzt die App diese Kategorie aus
     dieser Quelle nicht mehr selbst, sondern schlägt sie nur noch vor.
   • Unter Kategorien & Regeln › Zuordnen: Liste «Aus deinen Korrekturen gelernt» mit «Vergessen».
   • Alles bleibt auf dem Gerät.
   ===================================================================== */
var acKey = t => { const k = acMer(t); return k ? k + '|' + (acIn(t) ? 'in' : 'out') : ''; };
var acSrcKind = s => /bekannter Händler/.test(s||'') ? 'know' : /ähnliche Buchungstexte/.test(s||'') ? 'words' : /frühere Buchung/.test(s||'') ? 'hist' : /Regel/.test(s||'') ? 'rule' : '';

/* ---------- Vorschlag: gelernte Korrekturen zuerst, unzuverlässige Quellen nur noch vorschlagen ---------- */
acBest = (prev => function(t){
  const L = D.acLearn || {}, k = acKey(t), l = k && L[k];
  if(l && acOk(l.c)) return {c:l.c, p:l.n >= 2 ? 0.99 : 0.95, src:'aus deiner Korrektur gelernt'};
  const r = prev(t);
  if(r){ const bad = D.acBad?.[acSrcKind(r.src) + '>' + r.c] || 0;
    if(bad >= 2 && !/frühere Buchung|Regel/.test(r.src)) { r.p = Math.min(r.p, AC_AUTO - 0.05); r.src += ' · nur Vorschlag (war schon falsch)'; } }
  return r;
})(acBest);

/* ---------- Korrektur erkennen ---------- */
function acLearnFrom(t, before){
  if(!t || !before || before.c === t.c || !acOk(t.c) || isTr(t)) return 0;
  const k = acKey(t); if(!k) return 0;
  const wasAuto = before.ai === 2;
  D.acLearn ??= {}; const l = D.acLearn[k];
  D.acLearn[k] = {c:t.c, n:(l && l.c === t.c ? l.n : 0) + 1, at:new Date().toISOString(), name:niceName(t.n||t.text||'')};
  if(wasAuto && before.src){ D.acBad ??= {}; const key = acSrcKind(before.src) + '>' + before.c; if(acSrcKind(before.src)) D.acBad[key] = (D.acBad[key]||0) + 1; }
  // gleiche Fehler beim gleichen Händler gleich mit korrigieren (nur automatische Zuordnungen)
  let n = 0;
  if(wasAuto) for(const x of D.tx){ if(x === t || x.ai !== 2 || x.c !== before.c || acKey(x) !== k) continue; acAssign(x, t.c); x.acSrc = 'aus deiner Korrektur gelernt'; n++; }
  return n;
}
txDialog = (prev => function(t, preset={}, onDone){
  const before = t ? {c:t.c, ai:t.ai, src:t.acSrc} : null;
  return prev(t, preset, x => {
    try{ if(x && before){ const n = acLearnFrom(x, before);
      if(before.c !== x.c && acOk(x.c)) setTimeout(() => toastMsg(n ? `Gelernt: ${niceName(x.n||x.text||'')} → ${bkName(x.c)}. ${n} weitere Buchung${n>1?'en':''} gleich korrigiert.` : `Gelernt: ${niceName(x.n||x.text||'')} gehört künftig zu ${bkName(x.c)}.`), 50);
      if(n){ calc(); save(); if(typeof wbPushSoon==='function') wbPushSoon(); } } }catch(e){ console.error(e); }
    onDone?.(x);
  });
})(txDialog);
// «Ändern» bei «Bitte prüfen» ist ebenfalls eine Korrektur
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="acfix"]'); if(!a || !D) return;
  const x = S.acSus?.[+a.dataset.i]; if(!x) return;
  const before = {c:x.t.c, ai:x.t.ai, src:x.t.acSrc};
  setTimeout(() => { try{ acLearnFrom(x.t, before); save(); }catch(err){} }, 0);
}, true);

/* ---------- Übersicht: was gelernt wurde ---------- */
acCard = (prev => function(){
  let h = prev(); const L = Object.entries(D.acLearn || {}).sort((a,b) => (b[1].at||'').localeCompare(a[1].at||''));
  const bad = Object.entries(D.acBad || {}).filter(([,n]) => n >= 2);
  if(!L.length && !bad.length) return h;
  const nm = {know:'bekannter Händler', words:'ähnliche Buchungstexte', hist:'frühere Buchungen', rule:'Regel'};
  const box = `<details class="small mt" ${L.length < 6 ? 'open' : ''}><summary>Aus deinen Korrekturen gelernt (${L.length})</summary>
    ${L.slice(0,40).map(([k,l]) => `<div class="li"><span class="sp">${esc(l.name || k.split('|')[0])}${l.n>1?` <span class="muted">· ${l.n}× korrigiert</span>`:''}</span><span>${esc(bkName(l.c))}</span><button class="ibtn" data-act="aclearndel" data-k="${esc(k)}" title="Vergessen" aria-label="Vergessen">✕</button></div>`).join('')}
    ${bad.length ? `<p class="muted mt">Setzt die App nicht mehr selbst, weil es schon zweimal falsch war: ${bad.map(([k]) => { const [s,c] = k.split('>'); return esc(bkName(c)) + ' aus «' + esc(nm[s]||s) + '»'; }).join(', ')}.</p><button class="btn sm ghost" data-act="acbadreset">Wieder automatisch erlauben</button>` : ''}
  </details>`;
  return h.replace(/<\/div>\s*$/, box + '</div>');
})(acCard);
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="aclearndel"],[data-act="acbadreset"]'); if(!a || !D) return;
  e.stopPropagation(); e.preventDefault();
  if(a.dataset.act === 'aclearndel'){ delete D.acLearn?.[a.dataset.k]; toastMsg('Vergessen'); } else { D.acBad = {}; toastMsg('Wieder automatisch erlaubt'); }
  save(); render();
}, true);

/* =====================================================================
   1.80.0 – NUR DEUTSCHE BEGRIFFE, AUCH IN EINGABEFELDERN, HINWEISEN UND KNÖPFEN
   ===================================================================== */
var DE_MORE = [
  [/\bAPI[- ]Tokens?\b/g, 'Zugangsschlüssel'], [/\bAPI-Zugangsschlüssel\b/g, 'Zugangsschlüssel'], [/\bAPI\b/g, 'Schnittstelle'],
  [/\bShopping\b/g, 'Einkaufen'], [/\bTokens?\b/g, 'Zugangsschlüssel'], [/\bSnapshot\b/g, 'Momentaufnahme'],
  [/\bDashboard\b/g, 'Übersicht'], [/\bSettings\b/g, 'Einstellungen'], [/\bFeedback\b/g, 'Rückmeldung'],
];
function deMore(root){
  if(!root || root.nodeType !== 1 && root.nodeType !== 3) return;
  const fix = s => { let v = s; for(const [a,b] of DE_MORE) v = v.replace(a, b); return v; };
  const okEl = el => el && !el.closest('script,style,textarea,[contenteditable="true"],.nodeutsch');
  if(root.nodeType === 3){ if(okEl(root.parentElement)){ const v = fix(root.nodeValue); if(v !== root.nodeValue) root.nodeValue = v; } return; }
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => okEl(n.parentElement) && /API|Shopping|Token|Snapshot|Dashboard|Settings|Feedback/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP});
  const list = []; while(tw.nextNode()) list.push(tw.currentNode);
  for(const n of list){ const v = fix(n.nodeValue); if(v !== n.nodeValue) n.nodeValue = v; }
  for(const el of [root, ...root.querySelectorAll('[placeholder],[title],[aria-label]')]){ if(!el.getAttribute || !okEl(el)) continue;
    for(const at of ['placeholder','title','aria-label']){ const v = el.getAttribute(at); if(v){ const w = fix(v); if(w !== v) el.setAttribute(at, w); } } }
  for(const b of (root.matches?.('button') ? [root] : root.querySelectorAll('button'))) if(b.childElementCount === 0 && b.textContent.trim() === 'OK') b.textContent = 'Verstanden';
}
new MutationObserver(ms => { for(const m of ms) for(const n of m.addedNodes) deMore(n); }).observe(document.documentElement, {childList:true, subtree:true});
setTimeout(() => deMore(document.body), 0);
