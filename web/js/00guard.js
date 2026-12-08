/* =====================================================================
   00. STARTSCHUTZ (1.79.2)
   Bleibt die Seite unter der Kopfleiste leer (Fehler beim Start oder beim Aufbau einer Seite),
   zeigt die App statt einer leeren Fläche, was passiert ist – mit «Nochmals versuchen»,
   «Zur Startseite» und «Bericht kopieren». Gespeichert werden nur Fehlermeldungen, keine Daten.
   Läuft als erstes Skript und braucht nichts anderes aus der App.
   ===================================================================== */
(function(){
  var K = 'finanzen.starterr';
  function rec(m){
    try{
      var a = JSON.parse(localStorage.getItem(K) || '[]');
      a.push({t: new Date().toLocaleString('de-CH'), m: String(m || 'Unbekannter Fehler').replace(/eyJ[\w.-]+/g, '…').slice(0, 500)});
      localStorage.setItem(K, JSON.stringify(a.slice(-10)));
    }catch(e){}
  }
  function list(){ try{ return JSON.parse(localStorage.getItem(K) || '[]'); }catch(e){ return []; } }
  function report(){
    var v = (window.APP_BUILD && window.APP_BUILD.version) || '';
    return 'Finanzen ' + v + ' – Startfehler\n' + navigator.userAgent.replace(/\s+\(KHTML.*$/, '') + '\n'
      + list().map(function(x){ return x.t + ' ' + x.m; }).join('\n');
  }
  function empty(){
    var m = document.getElementById('main');
    if(!m) return false;
    if(document.getElementById('dlg') && document.getElementById('dlg').open) return false;
    return !m.textContent.trim() && !m.querySelector('input,button,svg,canvas,img,select');
  }
  function esc(s){ return String(s).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function show(force){
    if(!force && !empty()) return;
    var m = document.getElementById('main'); if(!m) return;
    var errs = list().slice(-4);
    m.innerHTML = '<div class="card" style="margin:16px">'
      + '<h3 style="margin-top:0">Die Seite konnte nicht aufgebaut werden</h3>'
      + '<p class="small">Deine Daten sind sicher gespeichert und verschlüsselt. Tippe auf «Nochmals versuchen». Klappt es nicht, kopiere den Bericht und schick ihn weiter.</p>'
      + (errs.length ? '<pre class="small nodeutsch" style="white-space:pre-wrap;max-height:35vh;overflow:auto;background:rgba(0,0,0,.05);padding:8px;border-radius:8px">'
        + esc(errs.map(function(x){ return x.t + '\n' + x.m; }).join('\n\n')) + '</pre>' : '<p class="small muted">Es wurde keine Fehlermeldung aufgezeichnet.</p>')
      + '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:8px">'
      + '<button class="btn pri" type="button" data-guard="reload">Nochmals versuchen</button>'
      + '<button class="btn" type="button" data-guard="home">Zur Startseite</button>'
      + '<button class="btn" type="button" data-guard="copy">Bericht kopieren</button></div></div>';
  }
  document.addEventListener('click', function(e){
    var b = e.target && e.target.closest && e.target.closest('[data-guard]'); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    var a = b.getAttribute('data-guard');
    if(a === 'reload'){ location.reload(); return; }
    if(a === 'copy'){
      var t = report();
      if(navigator.clipboard) navigator.clipboard.writeText(t).then(function(){ b.textContent = 'Kopiert ✓'; }, function(){ b.textContent = 'Kopieren nicht möglich'; });
      return;
    }
    if(a === 'home'){
      try{ try{ S.view = 'start'; }catch(x){} if(typeof render === 'function') render(); }catch(err){ rec('Startseite: ' + (err && (err.stack || err.message) || err)); show(true); }
    }
  }, true);
  window.addEventListener('error', function(e){ rec((e.message || 'Fehler') + ' (' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || '?') + ')' + (e.error && e.error.stack ? '\n' + String(e.error.stack).split('\n').slice(1, 4).join('\n') : '')); setTimeout(show, 80); });
  window.addEventListener('unhandledrejection', function(e){ var r = e.reason; rec('Promise: ' + (r && (r.stack || r.message) || r)); setTimeout(show, 80); });
  window.addEventListener('load', function(){ setTimeout(show, 6000); setTimeout(show, 15000); });
  window.__guardRec = rec; window.__guardShow = show;
})();
