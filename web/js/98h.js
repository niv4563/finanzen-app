/* =====================================================================
   98h. GOOGLE-ANMELDUNG: ABLAUF SICHTBAR MACHEN (1.77.2, Bericht und zweiter Weg 1.78)
   • Jeder Schritt der Anmeldung wird mit Uhrzeit festgehalten (nur auf diesem Gerät, ohne
     Anmeldedaten) und bleibt sichtbar – auch wenn die App zwischendurch neu aufbaut.
   • Antwortet Google nicht, sagt die App das deutlich; bei Fehlern öffnet sich ein Bericht zum Kopieren.
   ===================================================================== */
var FB_DIAG = KEY + '.fbdiag';
function fbDiag(step, msg){
  try{
    const a = JSON.parse(localStorage.getItem(FB_DIAG) || '[]');
    a.push({t: new Date().toLocaleTimeString('de-CH'), s: step, m: String(msg||'').replace(/eyJ[\w.-]+/g,'…').slice(0, 300)});
    localStorage.setItem(FB_DIAG, JSON.stringify(a.slice(-30)));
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
// 1.78: Selbsttest vorab (Play-Dienste, Signatur der installierten App), Schritte aus Android übernehmen,
//       bei Fehler oder ohne Antwort öffnet sich der Bericht von selbst.
var FB_LASTCFG = null;
if(NATIVE){
  const p = plug('GoogleId');                                     // 1.79.3: über die Brücke aus 14.js (window.Capacitor.registerPlugin gibt es in der App nicht)
  PLUG.GoogleId = { diag: o => p.diag(o), signIn: async (o) => {
    try{
      const d = await p.diag();
      fbDiag('Gerät', `${d.geraet} · Android ${d.android} · Play-Dienste ${d.gms}${d.gmsVersion ? ' ' + d.gmsVersion : ''}`);
      fbDiag('Signatur der App', d.sha1 === FB_SHA1 ? 'stimmt mit Google-Eintrag überein' : 'WEICHT AB: ' + d.sha1);
    }catch(e){ fbDiag('Selbsttest nicht möglich', e?.message || e); }
    fbDiag('Kontoauswahl angefordert', (o?.mode === 'gis' ? 'direkt über Play-Dienste · ' : '') + 'Client …' + String(o?.clientId||'').slice(-30));
    let done = false;
    const to = setTimeout(()=>{ if(!done){ fbDiag('Keine Antwort von Google nach 3 Minuten'); fbReportDialog('Google hat nicht geantwortet.'); } }, 180000);
    const logSteps = st => { try{ (Array.isArray(st) ? st : JSON.parse(st||'[]')).forEach(x => fbDiag('Android', x)); }catch(e){} };
    try{ const r = await p.signIn(o); done = true; logSteps(r?.steps); fbDiag('Antwort von Google erhalten', (r?.idToken ? 'Anmeldenachweis da' : 'leer') + (r?.via ? ' · ' + r.via : '')); return r; }
    catch(e){ done = true; logSteps(e?.data?.steps); fbDiag('Fehler von Android', (e?.code ? e.code + ': ' : '') + (e?.message || e)); throw e; }
    finally{ clearTimeout(to); }
  }};
}
function fbDiagText(){
  let a = []; try{ a = JSON.parse(localStorage.getItem(FB_DIAG) || '[]'); }catch(e){}
  return `Finanzen ${window.APP_BUILD?.version || ''} – Google-Anmeldung\n` + a.map(x => `${x.t} ${x.s}${x.m ? ': ' + x.m : ''}`).join('\n');
}
function fbReportDialog(msg, code){
  const t = fbDiagText();
  const hint = code === 'GMS_10' || /DEVELOPER_ERROR|28444/.test(t)
      ? 'Google kennt die App mit diesem Fingerabdruck nicht. Im Firebase-Projekt unter Projekteinstellungen › Android-App den SHA-1-Fingerabdruck prüfen.'
    : /WEICHT AB/.test(t) ? 'Die installierte App ist anders signiert als bei Google eingetragen. Bitte die App von GitHub (Releases) installieren.'
    : /Play-Dienste Code/.test(t) ? 'Die Google-Play-Dienste auf dem Handy sind nicht bereit. Im Play Store «Google Play-Dienste» aktualisieren.'
    : 'Du kannst es direkt nochmals über die Google-Play-Dienste versuchen. Klappt es nicht, «Bericht kopieren» und in den Chat einfügen.';
  dialog(`<h3>Google-Anmeldung hat nicht geklappt</h3>
    <p class="small neg">${esc(msg)}</p><p class="small">${esc(hint)}</p>
    <pre class="small nodeutsch" style="white-space:pre-wrap;max-height:40vh;overflow:auto;background:var(--soft,#f3f4f6);padding:8px;border-radius:8px">${esc(t)}</pre>
    <p class="small muted">Der Bericht enthält keine Anmeldedaten und keine Finanzdaten.</p>
    <div class="acts"><button class="btn" data-dlg="copy">Bericht kopieren</button><button class="btn" data-dlg="gis">Nochmals über Play-Dienste</button><button class="btn pri" data-dlg="cancel">Schliessen</button></div>`,
    k => {
      if(k === 'copy'){ navigator.clipboard?.writeText(t).then(()=>toastMsg('Bericht kopiert')).catch(()=>toastMsg('Kopieren nicht möglich – bitte Screenshot')); return false; }
      if(k === 'gis'){ $('#dlg').close(); if(FB_LASTCFG){ S.fbMode = 'gis'; Promise.resolve(fbStart(FB_LASTCFG)).finally(()=>{ S.fbMode = null; }); } return false; }
      return false;
    });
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
