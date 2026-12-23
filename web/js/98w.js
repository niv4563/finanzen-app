/* =====================================================================
   1.80.0 – PC MERKEN: EINMAL VERBINDEN, DANN BLEIBT DER PC VERBUNDEN
   • Nach dem Scannen des QR-Codes fragt der PC: «Diesen PC merken?» Mit einer eigenen PC-PIN
     (mind. 6 Ziffern) bleibt er dauerhaft verbunden – kein täglicher QR-Code mehr. Danach lässt sich
     auch Fingerabdruck / Windows Hello einrichten.
   • Die Daten auf dem PC sind mit dieser PIN verschlüsselt (wie auf dem Handy). Wer den PC benutzt,
     kommt ohne PIN oder Windows Hello nicht an die Daten.
   • «Nur heute» verhält sich wie bisher: Abmeldung um 23:59.
   • Abmelden: am PC unter Einstellungen › «Diesen PC abmelden». Mit Geräte-Abgleich auch am Handy
     unter Einstellungen › Geräte verbinden › «Gemerkte PCs» – der PC löscht seine Kopie beim nächsten Abgleich.
   ===================================================================== */
var PC_KEEP = KEY + '.pcKeep', PC_ID = KEY + '.pcId', PC_FOREVER = '9999-12-31T00:00:00Z';
var pcKept = () => !NATIVE && !!localStorage.getItem(PC_KEEP);
var pcId = () => { let i = localStorage.getItem(PC_ID); if(!i){ i = 'pc' + b64u(crypto.getRandomValues(new Uint8Array(9))); localStorage.setItem(PC_ID, i); } return i; };
var pcName = () => { const u = navigator.userAgent; const os = /Windows/.test(u) ? 'Windows' : /Mac OS/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'PC';
  const br = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'Browser'; return `${os} · ${br}`; };

function pcKeepDialog(){
  if(NATIVE || pcKept() || !D) return;
  dialog(`<h3>Diesen PC merken?</h3>
    <p class="small muted" style="margin-top:-6px">Dann bleibt der PC verbunden und du musst nicht jeden Tag den QR-Code scannen. Die Daten auf dem PC werden mit einer eigenen PIN verschlüsselt. Nur auf deinem eigenen PC wählen.</p>
    <label class="f">PC-PIN (mind. 6 Ziffern)<input id="pckp1" type="password" inputmode="numeric" autocomplete="new-password" maxlength="12"></label>
    <label class="f">PIN wiederholen<input id="pckp2" type="password" inputmode="numeric" autocomplete="new-password" maxlength="12"></label>
    <p class="small neg" id="pckmsg"></p>
    <div class="acts"><button class="btn" data-dlg="today">Nur heute (bis 23:59)</button><button class="btn pri" data-dlg="keep">PC merken</button></div>`,
  k => {
    if(k !== 'keep') return;
    const a = $('#pckp1')?.value || '', b = $('#pckp2')?.value || '';
    if(!/^\d{6,12}$/.test(a)){ $('#pckmsg').textContent = 'Bitte mindestens 6 Ziffern.'; return false; }
    if(a !== b){ $('#pckmsg').textContent = 'Die beiden PINs sind nicht gleich.'; return false; }
    (async () => {
      S.noDirty = true; try{ await setPin(a); } finally{ S.noDirty = false; }
      localStorage.setItem(DAY_KEY, JSON.stringify({p:null, until:PC_FOREVER, keep:1}));
      localStorage.setItem(PC_KEEP, new Date().toISOString());
      D.pcs ??= {}; D.pcs[pcId()] = {name:pcName(), at:new Date().toISOString()}; await save();
      toastMsg('Dieser PC bleibt verbunden');
      if(typeof pkOk === 'function' && pkOk() && !localStorage.getItem(PK_KEY)){ S.pkPin = a; setTimeout(() => { try{ pkOffer(); }catch(e){} }, 700); }
    })().catch(e => toastMsg('Merken fehlgeschlagen: ' + (e.message || e)));
  });
}
// nach jedem erfolgreichen Verbinden per QR-Code fragen
webDataLogin = (prev => async function(){ const r = await prev.apply(this, arguments); setTimeout(pcKeepDialog, 400); return r; })(webDataLogin);
webGhLogin = (prev => async function(){ const r = await prev.apply(this, arguments); setTimeout(pcKeepDialog, 400); return r; })(webGhLogin);
// Meldung «bis 23:59» nicht zeigen, wenn der PC gemerkt ist
toastMsg = (prev => function(t){ if(pcKept() && /bis (heute )?23:59/.test(String(t))) t = 'Verbunden'; return prev.call(this, t); })(toastMsg);

/* ---------- Gemerkter PC: Abmelden am PC ---------- */
function pcLogout(){
  if(!confirm('Diesen PC abmelden? Die Kopie deiner Daten auf diesem PC wird gelöscht. Auf dem Handy bleibt alles.')) return;
  try{ if(D?.pcs) delete D.pcs[pcId()]; }catch(e){}
  localStorage.removeItem(PC_KEEP); localStorage.removeItem(PK_KEY);
  [DAY_KEY, KEY + '.pcdirty', ENC_KEY, KEY, KEY + '.sync'].forEach(k => localStorage.removeItem(k));
  try{ lock(); }catch(e){} D = null; S.locked = false; render(); toastMsg('Dieser PC ist abgemeldet');
}
vDaten2 = (prev => function(){
  let h = prev.apply(this, arguments);
  if(!NATIVE && D) h = `<div class="card"><h3>Dieser PC</h3><p class="small muted">${pcKept() ? `Gemerkt seit ${dShort(localStorage.getItem(PC_KEEP).slice(0,10))} – öffnet mit ${localStorage.getItem(NAS_PC) ? 'deinem Passwort' : 'deiner PC-PIN'}${localStorage.getItem(PK_KEY) ? ' oder Windows Hello' : ''}.` : localStorage.getItem(DAY_KEY) ? 'Verbunden bis heute 23:59.' : 'Eigenständig, noch ohne Passwort.'}</p>
    <div class="row">${pcKept() || !localStorage.getItem(DAY_KEY) ? '' : '<button class="btn sm pri" data-act="pckeep">Diesen PC merken</button>'}<button class="btn sm" data-act="pclogout">Diesen PC abmelden</button></div></div>` + h;
  return h;
})(vDaten2);

/* ---------- Handy: gemerkte PCs sehen und abmelden (über den Geräte-Abgleich) ---------- */
function pcListCard(){
  if(!NATIVE || !D) return '';
  const L = Object.entries(D.pcs || {}).filter(([id]) => !D.pcRevoke?.[id]);
  if(!L.length) return '';
  return `<div class="card mt"><h3>Gemerkte PCs</h3>
    ${L.map(([id, p]) => `<div class="li"><span class="sp">${esc(p.name || 'PC')}<br><span class="small muted">seit ${dShort(String(p.at||'').slice(0,10))}</span></span><button class="btn sm" data-act="pcrevoke" data-id="${esc(id)}">Abmelden</button></div>`).join('')}
    <p class="small muted">Der PC löscht seine Kopie, sobald er das nächste Mal abgleicht. Ohne Geräte-Abgleich am PC selbst abmelden.</p></div>`;
}
if(typeof vPcVerbinden === 'function') vPcVerbinden = (prev => function(){ return prev.apply(this, arguments) + pcListCard(); })(vPcVerbinden);
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="pckeep"],[data-act="pclogout"],[data-act="pcrevoke"]'); if(!a || !D) return;
  e.stopPropagation(); e.preventDefault();
  const k = a.dataset.act;
  if(k === 'pckeep') pcKeepDialog();
  else if(k === 'pclogout') pcLogout();
  else if(k === 'pcrevoke'){ if(!confirm('Diesen PC abmelden?')) return; D.pcRevoke ??= {}; D.pcRevoke[a.dataset.id] = new Date().toISOString(); save(); render(); toastMsg('Wird beim nächsten Abgleich des PCs abgemeldet'); }
}, true);
// PC: wurde ich am Handy abgemeldet? (nach dem Aufbau der Seite, nicht mitten drin)
function pcRevokedWipe(){
  if(NATIVE || !D || S.locked || !D.pcRevoke?.[localStorage.getItem(PC_ID)]) return;
  localStorage.removeItem(PC_KEEP); localStorage.removeItem(PK_KEY);
  [DAY_KEY, KEY + '.pcdirty', ENC_KEY, KEY, KEY + '.sync'].forEach(k => localStorage.removeItem(k));
  try{ lock(); }catch(e){} D = null; S.locked = false; render(); toastMsg('Dieser PC wurde am Handy abgemeldet');
}
render = (prev => function(){
  const r = prev.apply(this, arguments);
  try{ if(!NATIVE && D && !S.locked && D.pcRevoke?.[localStorage.getItem(PC_ID)]) setTimeout(pcRevokedWipe, 0); }catch(e){}
  return r;
})(render);
