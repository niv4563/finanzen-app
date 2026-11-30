/* =====================================================================
   98g. GOOGLE-ANMELDUNG DIREKT IN DER APP (1.77.0)
   • Kein Browser, keine Webseite dazwischen: Android zeigt die eigene Google-Kontoauswahl
     (Credential Manager). Google gibt den Anmeldenachweis nur an diese App – erkannt an
     Paketname und Signatur-Zertifikat, die im Firebase-Projekt hinterlegt sind.
   • Vorher lief die Rückkehr über niv4563.github.io; Chrome hat das (zu Recht vorsichtig)
     als gefährlich gewarnt. Dieser Weg ist ganz entfernt.
   • 1.77.1: App sperrt sich während der Kontoauswahl nicht mehr (die Sperre hat das Google-Fenster
     sofort wieder geschlossen); Aufruf im Haupt-Thread von Android.
   • Eingerichtet wird nur auf dem Handy. Der PC verbindet sich danach wie immer per QR-Code.
   ===================================================================== */
fbSetupDialog = (prev => function(pre){
  if(!NATIVE){
    dialog(`<h3>Geräte-Abgleich mit Google</h3>
      <p class="small">Den Abgleich mit Google richtest du einmal auf dem <b>Handy</b> ein (Finanzen-App › Einstellungen › Daten &amp; Sicherheit › Geräte-Abgleich).</p>
      <p class="small muted">Der PC braucht keine eigene Anmeldung: Er verbindet sich danach wie gewohnt per QR-Code mit dem Handy.</p>
      <div class="acts"><button class="btn pri" data-dlg="cancel">Verstanden</button></div>`, ()=>{});
    return;
  }
  return prev(pre);
})(fbSetupDialog);

fbStart = (prev => async function(cfg){
  if(!NATIVE) return fbSetupDialog();
  if(S.fbRenew && !cfg.renew) cfg = {...cfg, renew:S.fbRenew};
  const rnd = () => b64u(crypto.getRandomValues(new Uint8Array(24)));
  const st = 'a.' + rnd(), nonce = rnd();
  localStorage.setItem(FB_CFG, JSON.stringify({...cfg, st, nonce, t: Date.now()}));
  let r;
  S.extUntil = Date.now() + 5*60000;                                // Google-Fenster ist ein eigenes Fenster: App dabei nicht sperren
  toastMsg('Google-Kontoauswahl wird geöffnet …');
  try{ r = await plug('GoogleId').signIn({clientId: cfg.c, nonce}); }
  catch(e){
    if(e?.code === 'CANCELED'){
      dialog(`<h3>Google-Anmeldung</h3><p class="small">${esc(e?.message || 'Die Anmeldung wurde abgebrochen.')}</p>
        <p class="small muted">Falls gar kein Google-Fenster erschienen ist: kurz warten (Google kennt die App nach dem Eintragen erst nach einigen Minuten) und nochmals versuchen.</p>
        <div class="acts"><button class="btn pri" data-dlg="cancel">Schliessen</button></div>`, ()=>{});
      return;
    }
    const msg = e?.message || String(e);
    dialog(`<h3>Google-Anmeldung</h3><p class="small neg">${esc(msg)}</p>
      <p class="small muted">Prüfe, ob im Firebase-Projekt die Android-App mit dem Fingerabdruck eingetragen ist (Anleitung unter «Einmal einrichten»). Nach dem Eintragen kann es einige Minuten dauern.</p>
      <div class="acts"><button class="btn pri" data-dlg="cancel">Schliessen</button></div>`, ()=>{});
    return;
  }
  if(!r?.idToken) return;
  fbFinishUi('#id_token=' + encodeURIComponent(r.idToken) + '&state=' + encodeURIComponent(st));
})(fbStart);
