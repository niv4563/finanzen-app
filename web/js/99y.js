/* =====================================================================
   1.79.4 – KAMERA, TITEL, SICHERUNGS-HINWEIS
   • Kamera (QR-Code scannen für PC oder weiteres Handy): Fragt Android nach der Erlaubnis für die
     Kamera, legt sich ein Systemfenster über die App. Die App hielt das für «App verlassen»,
     schloss das Scan-Fenster und sperrte sich – die Kamera ging nie auf. Jetzt bleibt beides
     offen, bis die Erlaubnis beantwortet ist.
   • Seiten wie Steuern, Geldfluss, Gönnen zeigen oben ihren eigenen Titel
     (vorher z. B. «Automatische Regeln»).
   • «Noch keine Sicherung» steht nur noch auf der Startseite statt auf jeder Seite.
   ===================================================================== */

/* ---------- Kamera: während der Erlaubnis-Abfrage nicht sperren und Fenster nicht schliessen ---------- */
(() => {
  const md = navigator.mediaDevices;
  if(md && typeof md.getUserMedia === 'function' && !md.__camWrap){
    const orig = md.getUserMedia.bind(md);
    md.getUserMedia = function(c){
      S.camAsk = true; S.extUntil = Math.max(S.extUntil || 0, Date.now() + 120000);
      return orig(c).finally(() => { S.camAsk = false; S.extUntil = Date.now() + 3000; });
    };
    md.__camWrap = 1;
  }
  const dc = HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.close = function(){
    if(this.id === 'dlg' && S.camAsk && document.visibilityState !== 'visible') return;   // App verliert kurz den Fokus wegen der Abfrage
    if(this.id === 'dlg' && S.camAsk && S.camPause) return;
    return dc.apply(this, arguments);
  };
  // Android meldet «pause», wenn das Erlaubnis-Fenster erscheint – dann das Scan-Fenster offen lassen
  if(typeof NATIVE !== 'undefined' && NATIVE) try{
    const A = plug('App');
    A.addListener('pause', () => { if(S.camAsk) S.camPause = true; });
    A.addListener('resume', () => { setTimeout(() => { S.camPause = false; }, 400); });
  }catch(e){}
})();
// Listener in der Reihenfolge der Registrierung: die älteren «pause»-Listener schliessen #dlg.
// Darum zusätzlich direkt beim Start des Scans markieren.
document.addEventListener('click', e => {
  if(e.target.closest('[data-act="webpairscan"],[data-act*="scan"],[data-act*="pair"],[data-act*="qr"],.sstat [data-act="ghsetup"],.sstat [data-act="ghjoin"]'))
    { S.camPause = true; S.extUntil = Math.max(S.extUntil || 0, Date.now() + 120000); setTimeout(() => { if(!S.camAsk) S.camPause = false; }, 4000); }
}, true);

/* ---------- Sicherungs-Hinweis nur auf der Startseite ---------- */
backupBanner = (prev => function(){ return ['start','home'].includes(S.view) ? prev.apply(this, arguments) : ''; })(backupBanner);

/* ---------- Eigene Seiten: richtiger Titel oben ---------- */
render = (prev => function(){
  const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && CUSTOM_V[S.view] && !hubOf(S.view)){ const h1 = $('header h1'); if(h1 && TITLES[S.view]) h1.textContent = TITLES[S.view]; } }catch(e){}
  return r;
})(render);

/* ---------- Sprache ---------- */
DE_WORDS.push([/(^|[^\d'.])1 Wünsche\b/g, '$11 Wunsch']);

/* «1 Wünsche» → «1 Wunsch» auch in Kennzahlen */
render = (prev => function(){
  const r = prev.apply(this, arguments);
  try{ const m = $('#main'); if(m) for(const el of m.querySelectorAll('.stat .s, .small')) if(el.childElementCount===0 && /^\s*1 Wünsche\s*$/.test(el.textContent)) el.textContent = '1 Wunsch'; }catch(e){}
  return r;
})(render);

/* Steuern gehört zu «Budget» in der Unterleiste */
(() => { const t0 = TABS[0]?.[3], tb = TABS.find(t => t[0]==='budget')?.[3];
  if(t0 && tb){ const i = t0.indexOf('steuern'); if(i >= 0) t0.splice(i, 1); if(!tb.includes('steuern')) tb.push('steuern'); } })();
