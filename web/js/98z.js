/* =====================================================================
   1.79.5 – SPEICHER VOLL: APP STARTET TROTZDEM, DATEN BRAUCHEN WENIGER PLATZ
   Fehler auf dem Handy: «QuotaExceededError … finanzen.v1.vorUpdate». Die App legt vor jedem
   Update eine Kopie der Daten an. Mit vielen Buchungen passte diese Kopie nicht mehr in den
   Speicher der App (rund 5 MB). Der Fehler brach den Start ab – die Seite blieb leer.
   • Kopie vor dem Update: nur wenn genug Platz ist, sonst übersprungen. Nie mehr ein Abbruch.
   • Gespeicherte Daten werden vor dem Verschlüsseln gepackt (gzip) – meist 5–10× kleiner.
     Ältere, ungepackte Stände und Sicherungen lassen sich weiterhin öffnen.
   • Wird der Speicher trotzdem knapp, räumt die App zuerst Entbehrliches weg (Kopie vor dem
     Update, Fehlerprotokolle) und versucht es nochmals. Klappt das Speichern nicht, sagt sie es
     deutlich, statt still nichts mehr zu speichern.
   ===================================================================== */

/* ---------- Speichern: bei vollem Speicher Entbehrliches löschen und nochmals versuchen ---------- */
(() => {
  const set = Storage.prototype.setItem;
  const isQuota = e => e && (e.name === 'QuotaExceededError' || e.code === 22 || /quota/i.test(e.message || ''));
  const spare = () => [KEY + '.vorUpdate', 'finanzen.starterr', (typeof FB_DIAG === 'string' ? FB_DIAG : ''), KEY + '.pcdirty']
    .filter(Boolean);
  Storage.prototype.setItem = function(k, v){
    try{ return set.call(this, k, v); }
    catch(e){
      if(!isQuota(e) || this !== localStorage) throw e;
      for(const x of spare()) if(x !== k){ try{ localStorage.removeItem(x); }catch(_){} }
      return set.call(this, k, v);                          // wirft, wenn es immer noch nicht passt
    }
  };
})();

/* ---------- Kopie vor dem Update: nie den Start abbrechen ---------- */
preUpdateSnapshot = function(){
  try{
    if(BUILD.version === 'web') return;
    const prev = localStorage.getItem(KEY + '.appver');
    if(prev && prev !== BUILD.version){
      try{ localStorage.removeItem(KEY + '.vorUpdate'); }catch(e){}
      const blob = localStorage.getItem(ENC_KEY) || localStorage.getItem(KEY);
      if(blob && blob.length < 1500000){                     // nur wenn sicher genug Platz bleibt
        try{ Storage.prototype.setItem.call(localStorage, KEY + '.vorUpdate', JSON.stringify({von:prev, auf:BUILD.version, at:new Date().toISOString(), enc:!!localStorage.getItem(ENC_KEY), blob})); }
        catch(e){ try{ localStorage.removeItem(KEY + '.vorUpdate'); }catch(_){} }
      }
    }
    localStorage.setItem(KEY + '.appver', BUILD.version);
  }catch(e){ console.error(e); }
};

/* ---------- Gepackt verschlüsseln ---------- */
encryptObj = (prev => async function(key, salt, obj){
  if(typeof CompressionStream !== 'function') return prev(key, salt, obj);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const pt = await gz(te.encode(JSON.stringify(obj)), 'c');
  const ct = await crypto.subtle.encrypt({name:'AES-GCM', iv}, key, pt);
  const b = {v:1, z:1, salt:b64safe(salt), iv:b64safe(iv), ct:b64safe(ct)};
  if(KEYV2.has(key)){ b.v = 2; b.d = KEYV2.get(key) ? 1 : 0; b.kdf = 'pbkdf2-sha256-600k+hkdf'; }
  return b;
})(encryptObj);
decryptObj = (prev => async function(key, blob){
  if(!blob || !blob.z) return prev(key, blob);
  const pt = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64(blob.iv)}, key, unb64(blob.ct));
  return JSON.parse(td.decode(await gz(new Uint8Array(pt), 'd')));
})(decryptObj);

/* ---------- Speichern schlägt fehl: deutlich melden, Speicher-Kette nicht abreissen lassen ---------- */
var SAVE_ERR_AT = 0;
save = (prev => function(){
  let r;
  try{ r = prev.apply(this, arguments); }
  catch(e){ saveFailed(e); return SAVEQ; }
  SAVEQ = Promise.resolve(SAVEQ).catch(e => { saveFailed(e); });
  return SAVEQ;
})(save);
function saveFailed(e){
  console.error('Speichern fehlgeschlagen', e);
  if(Date.now() - SAVE_ERR_AT < 60000) return; SAVE_ERR_AT = Date.now();
  const voll = e && (e.name === 'QuotaExceededError' || /quota/i.test(e.message || ''));
  try{ toastMsg(voll ? 'Speicher der App ist voll – letzte Änderung nicht gespeichert. Bitte «Sicherung speichern» und mir melden.' : 'Speichern fehlgeschlagen: ' + (e?.message || e)); }catch(_){}
}
