/* =====================================================================
   98j. GOOGLE-ABGLEICH: EINSTELLUNGEN PRÜFEN (1.79.1)
   Ein Tipp prüft auf dem Handy direkt bei Google, ob alles stimmt – bevor man sich anmeldet:
   • Projekt-ID und API-Schlüssel gehören zusammen (Identity Toolkit).
   • Google-Anmeldung ist im Projekt eingeschaltet und die eingetragene Web Client ID ist genau die,
     die Firebase für Google verwendet (createAuthUri liefert die client_id des Projekts).
   • Firestore-Datenbank besteht und ist ohne Anmeldung gesperrt.
   • Google-Play-Dienste bereit, Signatur der App wie bei Google eingetragen.
   Es werden keine Anmeldedaten und keine Finanzdaten gesendet, nur die drei Einstellungen selbst.
   ===================================================================== */
async function fbSelfTest(cfg){
  const R = [], ok = (t, m) => R.push({ok: true, t, m}), bad = (t, m, fix) => R.push({ok: false, t, m, fix});
  const p = (cfg.p || '').trim(), a = (cfg.a || '').trim(), c = (cfg.c || '').trim();
  // 1. Form
  if(!/^[a-z0-9-]{6,30}$/.test(p)) bad('Projekt-ID', 'Form stimmt nicht: «' + p + '»', 'Nur Kleinbuchstaben, Ziffern und Bindestriche, z. B. finanzen-sync-a1b2c.');
  if(!/^AIza[0-9A-Za-z_-]{35}$/.test(a)) bad('API-Schlüssel', 'Form stimmt nicht (beginnt mit AIza, 39 Zeichen).', 'In Firebase › Projekteinstellungen › Allgemein den «Web-API-Schlüssel» kopieren.');
  if(!/^\d+-[a-z0-9]+\.apps\.googleusercontent\.com$/.test(c)) bad('Web Client ID', 'Form stimmt nicht.', 'Authentication › Sign-in method › Google › «Web SDK configuration» › Web client ID kopieren.');
  if(R.some(r => !r.ok)) return R;
  const j = async (url, opt) => { const r = await fetch(url, opt); let b = null; try{ b = await r.json(); }catch(e){} return {s: r.status, b}; };
  const msg = b => b?.error?.message || b?.error?.status || '';
  // 2. Schlüssel + Projekt
  try{
    const r = await j('https://identitytoolkit.googleapis.com/v1/projects?key=' + encodeURIComponent(a));
    if(r.s === 200 && r.b?.projectId === p) ok('API-Schlüssel und Projekt', 'gehören zusammen (' + p + ')');
    else if(r.s === 200) bad('API-Schlüssel und Projekt', 'Der Schlüssel gehört zum Projekt «' + (r.b?.projectId || '?') + '», nicht zu «' + p + '».', 'Projekt-ID oder Schlüssel aus demselben Firebase-Projekt nehmen.');
    else bad('API-Schlüssel', 'Google lehnt ihn ab: ' + msg(r.b), 'Schlüssel nochmals genau kopieren (Projekteinstellungen › Allgemein).');
  }catch(e){ bad('Verbindung zu Google', 'Keine Antwort: ' + (e?.message || e), 'Internetverbindung prüfen.'); return R; }
  // 3. Google-Anmeldung eingeschaltet + richtige Client-ID
  try{
    const r = await j('https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri?key=' + encodeURIComponent(a), {method: 'POST', headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({providerId: 'google.com', continueUri: 'https://' + p + '.firebaseapp.com/__/auth/handler'})});
    const real = r.b?.authUri ? new URL(r.b.authUri).searchParams.get('client_id') : null;
    if(real && real === c) ok('Google-Anmeldung im Projekt', 'eingeschaltet, Web Client ID stimmt');
    else if(real) bad('Web Client ID', 'Eingetragen ist eine andere als im Projekt. Richtig wäre: ' + real, 'Die Web Client ID unten durch die richtige ersetzen (Knopf «Richtige Web Client ID übernehmen»).', real);
    else if(/OPERATION_NOT_ALLOWED|CONFIGURATION_NOT_FOUND/.test(msg(r.b))) bad('Google-Anmeldung im Projekt', 'ist nicht eingeschaltet.', 'Firebase › Authentication › Sign-in method › Google › Aktivieren › Speichern.');
    else bad('Google-Anmeldung im Projekt', 'unklar: ' + (msg(r.b) || 'Status ' + r.s));
  }catch(e){ bad('Google-Anmeldung im Projekt', 'Prüfung nicht möglich: ' + (e?.message || e)); }
  // 4. Firestore
  try{
    const r = await j('https://firestore.googleapis.com/v1/projects/' + encodeURIComponent(p) + '/databases/(default)/documents/vaults/_selbsttest?key=' + encodeURIComponent(a));
    if(r.s === 403) ok('Firestore-Datenbank', 'vorhanden und ohne Anmeldung gesperrt');
    else if(r.s === 404 && /database/i.test(msg(r.b))) bad('Firestore-Datenbank', 'ist noch nicht angelegt.', 'Firebase › Firestore Database › «Datenbank erstellen», Standort europe-west6 (Zürich).');
    else if(r.s === 404 || r.s === 200) bad('Firestore-Regeln', 'Ohne Anmeldung ist Lesen erlaubt – zu offen.', 'Regeln aus der App (Geräte-Abgleich) in Firestore › Regeln einfügen und veröffentlichen.');
    else bad('Firestore-Datenbank', 'unklar: ' + (msg(r.b) || 'Status ' + r.s));
  }catch(e){ bad('Firestore-Datenbank', 'Prüfung nicht möglich: ' + (e?.message || e)); }
  // 5. Gerät
  if(NATIVE){
    try{ const d = await PLUG.GoogleId.diag();
      d.gms === 'ok' ? ok('Google-Play-Dienste', 'bereit' + (d.gmsVersion ? ' (' + d.gmsVersion + ')' : '')) : bad('Google-Play-Dienste', 'nicht bereit (' + d.gms + ')', 'Im Play Store «Google Play-Dienste» aktualisieren.');
      d.sha1 === FB_SHA1 ? ok('Signatur der App', 'wie bei Google eingetragen') : bad('Signatur der App', 'weicht ab: ' + d.sha1, 'App von GitHub (Releases) installieren oder diesen Fingerabdruck in Firebase bei der Android-App ergänzen.');
    }catch(e){ bad('Gerät', 'Selbsttest nicht möglich: ' + (e?.message || e), 'App auf 1.78 oder neuer aktualisieren.'); }
  }
  return R;
}
function fbSelfTestHtml(R){
  const allOk = R.every(r => r.ok);
  return `<div class="card nodeutsch" style="box-shadow:none;border:1px solid var(--line,#ddd);margin:8px 0">
    <b>${allOk ? '✓ Alles bereit – du kannst dich mit Google anmelden.' : 'Das muss noch korrigiert werden:'}</b>
    <ul class="small nodeutsch" style="padding-left:18px;margin:6px 0">${R.map(r => `<li style="margin:4px 0"><b class="${r.ok ? 'pos' : 'neg'}">${r.ok ? '✓' : '✗'} ${esc(r.t)}</b> – ${esc(r.m)}${r.fix ? `<br><span class="muted">${esc(r.fix)}</span>` : ''}</li>`).join('')}</ul>
    ${R.some(r => !r.ok && /Richtig wäre: /.test(r.m)) ? `<button class="btn sm" type="button" data-act="fbfixcid">Richtige Web Client ID übernehmen</button>` : ''}</div>`;
}
var fbCfgFromDialog = () => { const v = id => $('#' + id)?.value?.trim(); const g = fbCfgGet() || {};
  return {...g, p: v('fbp') ?? g.p, a: v('fba') ?? g.a, c: v('fbc') ?? g.c}; };
fbSetupDialog = (prev => function(pre){ const r = prev(pre);
  const acts = $('#dlg .acts'); if(acts && $('#fbp')) acts.insertAdjacentHTML('beforebegin', `<div id="fbst"></div><button class="btn" type="button" data-act="fbselftest" style="margin:6px 0">Einstellungen prüfen</button>`);
  return r; })(fbSetupDialog);
window.addEventListener('click', async e => {
  const t = e.target.closest?.('[data-act="fbselftest"],[data-act="fbfixcid"]'); if(!t) return; e.stopPropagation(); e.preventDefault();
  if(t.dataset.act === 'fbfixcid'){ const real = (S._fbReal || ''); const i = $('#fbc'); if(i && real){ i.value = real; toastMsg('Web Client ID ersetzt – nochmals prüfen'); } return; }
  const box = $('#fbst'); if(box) box.innerHTML = '<p class="small muted">Prüfe bei Google …</p>';
  const R = await fbSelfTest(fbCfgFromDialog());
  const f = R.find(r => !r.ok && /Richtig wäre: /.test(r.m)); S._fbReal = f ? f.m.split('Richtig wäre: ')[1] : '';
  R.forEach(r => fbDiag(r.ok ? 'Prüfung ✓ ' + r.t : 'Prüfung ✗ ' + r.t, r.m));
  if(box) box.innerHTML = fbSelfTestHtml(R);
}, true);
// Im Fehlerbericht ebenfalls anbieten
fbReportDialog = (prev => function(msg, code){ prev(msg, code);
  const acts = $('#dlg .acts'); if(acts && FB_LASTCFG) acts.insertAdjacentHTML('beforebegin', `<div id="fbst"></div><button class="btn" type="button" data-act="fbselftest2" style="margin:6px 0">Einstellungen bei Google prüfen</button>`); })(fbReportDialog);
window.addEventListener('click', async e => { const t = e.target.closest?.('[data-act="fbselftest2"]'); if(!t) return; e.stopPropagation(); e.preventDefault();
  const box = $('#fbst'); if(box) box.innerHTML = '<p class="small muted">Prüfe bei Google …</p>';
  const R = await fbSelfTest(FB_LASTCFG || fbCfgGet() || {}); R.forEach(r => fbDiag(r.ok ? 'Prüfung ✓ ' + r.t : 'Prüfung ✗ ' + r.t, r.m));
  if(box) box.innerHTML = fbSelfTestHtml(R).replace(/<button[^>]*fbfixcid[^>]*>.*?<\/button>/, '<p class="small">Öffne «Mit Google anmelden» erneut und ersetze dort die Web Client ID.</p>'); }, true);
