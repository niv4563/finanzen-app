/* =====================================================================
   98h. GOOGLE-ANMELDUNG: ABLAUF SICHTBAR MACHEN (1.77.2)
   • Jeder Schritt der Anmeldung wird mit Uhrzeit festgehalten (nur auf diesem Gerät, ohne
     Anmeldedaten) und bleibt sichtbar – auch wenn die App zwischendurch neu aufbaut.
   • Antwortet Google nicht innert 60 Sekunden, sagt die App das deutlich.
   ===================================================================== */
var FB_DIAG = KEY + '.fbdiag';
function fbDiag(step, msg){
  try{
    const a = JSON.parse(localStorage.getItem(FB_DIAG) || '[]');
    a.push({t: new Date().toLocaleTimeString('de-CH'), s: step, m: String(msg||'').replace(/eyJ[\w.-]+/g,'…').slice(0, 300)});
    localStorage.setItem(FB_DIAG, JSON.stringify(a.slice(-12)));
  }catch(e){}
}
function fbDiagHtml(){
  let a = []; try{ a = JSON.parse(localStorage.getItem(FB_DIAG) || '[]'); }catch(e){}
  if(!a.length) return '';
  return `<details class="syncmore nodeutsch" open><summary class="small"><b>Letzter Google-Versuch</b> (Version ${esc(window.APP_BUILD?.version || '')})</summary>
    <ul class="small" style="padding-left:18px;margin:6px 0">${a.map(x => `<li>${esc(x.t)} · ${esc(x.s)}${x.m ? ' – ' + esc(x.m) : ''}</li>`).join('')}</ul>
    <button class="btn sm" type="button" data-act="fbdiagclr">Liste leeren</button></details>`;
}
window.addEventListener('click', e=>{ if(!e.target.closest?.('[data-act="fbdiagclr"]')) return; e.stopPropagation(); e.preventDefault();
  localStorage.removeItem(FB_DIAG); render(); }, true);

// Plugin-Aufruf beobachten (PLUG ist der Zwischenspeicher von plug())
if(NATIVE){
  const p = window.Capacitor.registerPlugin('GoogleId');
  PLUG.GoogleId = { signIn: async (o) => {
    fbDiag('Kontoauswahl angefordert', 'Client …' + String(o?.clientId||'').slice(-30));
    let done = false;
    const to = setTimeout(()=>{ if(!done){ fbDiag('Keine Antwort von Google nach 60 s'); toastMsg('Google antwortet nicht. Details unter Geräte-Abgleich.'); } }, 60000);
    try{ const r = await p.signIn(o); done = true; fbDiag('Antwort von Google erhalten', r?.idToken ? 'Anmeldenachweis da' : 'leer'); return r; }
    catch(e){ done = true; fbDiag('Fehler von Android', (e?.code ? e.code + ': ' : '') + (e?.message || e)); throw e; }
    finally{ clearTimeout(to); }
  }};
}
fbStart = (prev => async function(cfg){ localStorage.removeItem(FB_DIAG); fbDiag('Start', NATIVE ? 'Handy-App' : 'Browser'); return prev(cfg); })(fbStart);
fbFinish = (prev => async function(frag){
  fbDiag('Richte Speicher ein');
  try{ const r = await prev(frag); fbDiag('Fertig', 'Geräte-Abgleich aktiv'); return r; }
  catch(e){ fbDiag('Fehler beim Einrichten', e?.message || e); throw e; }
})(fbFinish);
// sichtbar in der Karte «Geräte-Abgleich» (solange noch nicht eingerichtet) und im Einrichten-Fenster
syncCard = (prev => function(){ const h = prev(); if(fbOn()) return h; const d = fbDiagHtml(); return d ? h.replace(/<\/div>\s*$/, d + '</div>') : h; })(syncCard);
fbSetupDialog = (prev => function(pre){ const r = prev(pre); const d = fbDiagHtml(); if(d) $('#dlg h3')?.insertAdjacentHTML('afterend', d); return r; })(fbSetupDialog);
