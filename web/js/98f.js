/* =====================================================================
   98f. GOOGLE-ABGLEICH ABSICHERN (1.76.0)
   • Speicher nur für dich: Nach der Anmeldung zeigt die App die Firestore-Regeln mit DEINER
     Benutzer-ID. Danach kann sonst niemand – auch kein anderes Google-Konto – im Projekt
     etwas lesen oder schreiben. Bis das bestätigt ist, erinnert die Karte daran.
   • Gerät verloren: Google-Zugang in Firebase löschen und neu anmelden. Das erzeugt ein neues
     Konto UND einen neuen Schlüssel; der Zugang des verlorenen Geräts ist danach wertlos.
   ===================================================================== */
var fbRulesFor = u => `rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /vaults/${u} {
      allow read, write: if request.auth != null && request.auth.uid == '${u}';
    }
    match /vaults/${u}/parts/{p} {
      allow read, write: if request.auth != null && request.auth.uid == '${u}';
    }
    match /{document=**} { allow read, write: if false; }
  }
}`;
var fbConsole = (p, part) => `https://console.firebase.google.com/project/${encodeURIComponent(p)}/${part}`;
var fbPinned = () => { try{ return fbOn() && D?.fbPin === ghParse(SYNCCODE).u; }catch(e){ return false; } };

function fbRulesDialog(first){
  let o; try{ o = ghParse(SYNCCODE); }catch(e){ return; }
  if(!o.fb) return;
  const rules = fbRulesFor(o.u);
  dialog(`<h3>${first ? 'Letzter Schritt: ' : ''}Speicher nur für dich sperren</h3>
    <p class="small muted" style="margin-top:-8px">Damit kann ausser deinem Google-Konto niemand etwas in deinem Firebase-Projekt lesen oder ablegen – auch nicht, wer sich mit einem anderen Google-Konto anmeldet.</p>
    <ol class="small nodeutsch" style="padding-left:18px;line-height:1.6;margin:6px 0">
      <li><a href="${esc(fbConsole(o.p, 'firestore/rules'))}" target="_blank" rel="noopener noreferrer">Firestore › Rules öffnen</a></li>
      <li>Alles löschen und diesen Text einfügen (Kopieren-Knopf unten):</li>
    </ol>
    <pre class="fbrules nodeutsch" id="fbrtxt">${esc(rules)}</pre>
    <button class="btn sm" type="button" id="fbrcopy">Regeln kopieren</button>
    <ol class="small nodeutsch" start="3" style="padding-left:18px;line-height:1.6;margin:8px 0">
      <li>«Publish» drücken.</li>
    </ol>
    <p class="small muted">Deine Benutzer-ID <code class="nodeutsch">${esc(o.u)}</code> ist kein Passwort; sie sagt nur, welches Konto zugreifen darf.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Später</button><button class="btn pri" data-dlg="ok">Erledigt – veröffentlicht</button></div>`,
  ()=>{ D.fbPin = o.u; save(); render(); toastMsg('Speicher ist nur für dich gesperrt'); });
  $('#fbrcopy')?.addEventListener('click', async ()=>{
    try{ await navigator.clipboard.writeText(rules); toastMsg('Regeln kopiert'); }
    catch(e){ const r = document.createRange(); r.selectNodeContents($('#fbrtxt')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); toastMsg('Markiert – jetzt kopieren'); }
  });
}

function fbLostDialog(){
  let o; try{ o = ghParse(SYNCCODE); }catch(e){ return; }
  if(!o.fb) return;
  dialog(`<h3>Gerät verloren oder gestohlen?</h3>
    <p class="small muted" style="margin-top:-8px">Lesen kann ein fremdes Gerät deine Daten nur entsperrt. So machst du seinen Zugang sofort wertlos:</p>
    <ol class="small nodeutsch" style="padding-left:18px;line-height:1.6;margin:6px 0">
      <li><a href="${esc(fbConsole(o.p, 'authentication/users'))}" target="_blank" rel="noopener noreferrer">Firebase › Authentication › Users</a> öffnen, bei deinem Konto (${esc(o.e || 'Google')}) ⋮ › <b>Konto löschen</b>. Damit ist die Anmeldung auf allen Geräten ungültig.</li>
      <li>Hier <b>«Neu mit Google anmelden»</b>. Die App legt ein neues Konto mit einem <b>neuen Schlüssel</b> an und lädt deine Daten von diesem Gerät hoch.</li>
      <li>Die Regeln mit der neuen Benutzer-ID veröffentlichen (die App zeigt sie gleich an).</li>
      <li>PC: wie jeden Tag per QR-Code anmelden. Ein weiteres eigenes Handy: App-Daten löschen und neu per QR-Code verbinden.</li>
      <li>Optional: unter <a href="${esc(fbConsole(o.p, 'firestore/data'))}" target="_blank" rel="noopener noreferrer">Firestore › Data</a> den alten Eintrag unter «vaults» löschen. Er ist mit dem alten Schlüssel verschlüsselt und für niemanden mehr erreichbar.</li>
    </ol>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Neu mit Google anmelden</button></div>`,
  ()=>{ const c = fbCfgGet() || {};
    if(c.c && c.p === o.p) fbStart({p:o.p, a:o.a, c:c.c, renew:o.u});
    else setTimeout(()=>fbSetupDialog({p:o.p, a:o.a, renew:o.u}), 50); });
}

// Einrichtungsfenster: Werte vorbelegen und «neu anmelden» weitergeben
fbSetupDialog = (prev => function(pre){
  if(pre){ try{ localStorage.setItem(FB_CFG, JSON.stringify({...(fbCfgGet()||{}), p:pre.p, a:pre.a})); }catch(e){} }
  prev();
  if(pre?.renew) S.fbRenew = pre.renew; else S.fbRenew = null;
})(fbSetupDialog);
fbStart = (prev => function(cfg){ return prev(S.fbRenew && !cfg.renew ? {...cfg, renew:S.fbRenew} : cfg); })(fbStart);

// Abschluss der Anmeldung: neues Konto bei «Gerät verloren», danach Regeln zeigen
fbFinish = (prev => async function(frag){
  const c = fbCfgGet() || {};
  if(!c.renew) { await prev(frag); if($('#dlg').open) $('#dlg').close(); fbRulesDialog(true); return; }
  // Neu anmelden: nur mit einem NEUEN Firebase-Konto (altes gelöscht), sonst wäre der alte Zugang noch gültig
  const oldU = c.renew, oldCode = SYNCCODE;
  SYNCCODE = null;
  const realFetch = window.fetch; S.fbSame = false;
  try{
    window.fetch = async function(url, opt){                       // Antwort von signInWithIdp prüfen, bevor etwas gespeichert wird
      const r = await realFetch.apply(this, arguments);
      if(String(url).includes('accounts:signInWithIdp') && r.ok){
        const j = await r.clone().json().catch(()=>({}));
        if(j.localId === oldU){ S.fbSame = true; return new Response('{"error":{"message":"SAME_ACCOUNT"}}', {status:400}); }
      }
      return r;
    };
    await prev(frag);
    D.fbPin = null; await save();
  } catch(e){
    if(!SYNCCODE) SYNCCODE = oldCode;
    if(S.fbSame) throw new Error('Dein bisheriges Konto ist in Firebase noch nicht gelöscht (Schritt 1). Erst dann ist der Zugang des verlorenen Geräts ungültig.');
    throw e;
  }
  finally{ window.fetch = realFetch; }
  if($('#dlg').open) $('#dlg').close();
  fbRulesDialog(true);
})(fbFinish);
// fbFinishUi ruft fbFinish über den Namen auf – gleiche Funktion, neue Fassung

// Karte «Geräte-Abgleich»: Erinnerung, bis die Regeln gesetzt sind, und Notfall-Knopf
syncCard = (prev => function(){
  let h = prev(); if(!fbOn()) return h;
  const add = (fbPinned()
      ? `<p class="small pos" style="margin:0 0 8px">✓ Speicher ist nur für dein Konto gesperrt.</p>`
      : `<div class="pcwarn card" style="margin:0 0 10px;padding:10px 12px"><div style="flex:1;min-width:200px"><b>Noch offen: Speicher nur für dich sperren</b><div class="small muted">Ohne diesen Schritt könnten sich Fremde im Projekt ein eigenes Fach anlegen (lesen können sie deine Daten nicht).</div></div><button class="btn sm pri" type="button" data-act="fbrules">Jetzt sperren</button></div>`)
    + `<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 8px">${fbPinned() ? '<button class="btn sm" type="button" data-act="fbrules">Regeln nochmals zeigen</button>' : ''}<button class="btn sm" type="button" data-act="fblost">Gerät verloren?</button></div>`;
  return h.replace(/(Ende-zu-Ende verschlüsselt<\/p>)/, '$1' + add);
})(syncCard);
window.addEventListener('click', e=>{ const a = e.target.closest?.('[data-act="fbrules"],[data-act="fblost"]'); if(!a) return; e.stopPropagation(); e.preventDefault();
  if($('#dlg').open) $('#dlg').close();
  if(a.dataset.act === 'fbrules') fbRulesDialog(false); else fbLostDialog(); }, true);
