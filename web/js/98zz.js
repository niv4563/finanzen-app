/* =====================================================================
   1.79.6 – DATEN-TRESOR AUF DEM HANDY: EIN UPDATE LÖSCHT NIE MEHR DEINE DATEN
   Bisher lagen die verschlüsselten Daten nur im Browser-Speicher der App (localStorage, ca. 5 MB).
   War er voll oder wurde er von Android verworfen, startete die App nach einem Update leer.
   • Jede gespeicherte Änderung landet zusätzlich als Datei im geschützten App-Ordner des Handys
     (nur diese App kann ihn lesen; er bleibt bei Updates erhalten). Gleich verschlüsselt wie bisher –
     mit PIN und Geräteschlüssel aus dem Sicherheitschip.
   • Dazu eine Tageskopie der letzten 14 Tage.
   • Beim Start: Fehlen die Daten im App-Speicher oder sind sie älter als die Datei, holt die App sie
     automatisch aus dem Tresor zurück. Danach wie gewohnt mit Finger oder PIN entsperren.
   • Passt der App-Speicher nicht mehr, wird trotzdem vollständig in die Datei gespeichert.
   • «Alle Daten löschen» löscht auch den Tresor.
   ===================================================================== */
var VAULT_DIR = 'DATA', VAULT = 'finanzen-tresor', ENC_MEM = null, VAULT_T = null, VAULT_PENDING = null;
var vaultFS = () => (typeof NATIVE !== 'undefined' && NATIVE) ? plug('Filesystem') : null;
var vaultDay = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0'); };

async function vaultWrite(blob){
  const FS = vaultFS(); if(!FS || !blob) return;
  const body = JSON.stringify({v:1, at:new Date().toISOString(), app:BUILD.version, blob});
  await FS.writeFile({path:VAULT + '/aktuell.json', data:body, directory:VAULT_DIR, encoding:'utf8', recursive:true});
  const day = vaultDay();
  if(localStorage.getItem(KEY + '.vaultDay') !== day){
    await FS.writeFile({path:`${VAULT}/stand-${day}.json`, data:body, directory:VAULT_DIR, encoding:'utf8', recursive:true});
    try{ localStorage.setItem(KEY + '.vaultDay', day); }catch(e){}
    try{ const l = (await FS.readdir({path:VAULT, directory:VAULT_DIR})).files.map(f => f.name || f).filter(n => /^stand-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort();
      for(const n of l.slice(0, Math.max(0, l.length - 14))) await FS.deleteFile({path:VAULT + '/' + n, directory:VAULT_DIR}).catch(()=>{}); }catch(e){}
  }
}
function vaultSoon(blob){
  VAULT_PENDING = blob; clearTimeout(VAULT_T);
  VAULT_T = setTimeout(() => { const b = VAULT_PENDING; VAULT_PENDING = null; vaultWrite(b).catch(e => console.error('Tresor', e)); }, 800);
}
async function vaultRead(name){
  const FS = vaultFS(); if(!FS) return null;
  try{ const r = await FS.readFile({path:VAULT + '/' + (name || 'aktuell.json'), directory:VAULT_DIR, encoding:'utf8'}); const o = JSON.parse(r.data); return o && o.blob ? o : null; }
  catch(e){ return null; }
}

/* ---------- Speichern: jede verschlüsselte Fassung auch in den Tresor ---------- */
(() => {
  const set = Storage.prototype.setItem, get = Storage.prototype.getItem, rem = Storage.prototype.removeItem;
  Storage.prototype.setItem = function(k, v){
    if(this === localStorage && k === ENC_KEY && vaultFS()){
      vaultSoon(v);
      try{ const r = set.call(this, k, v); ENC_MEM = null; try{ set.call(this, KEY + '.encAt', new Date().toISOString()); }catch(e){} return r; }
      catch(e){ ENC_MEM = v; console.error('App-Speicher voll – Daten nur im Tresor', e); return; }   // Datei bekommt den vollen Stand
    }
    return set.call(this, k, v);
  };
  Storage.prototype.getItem = function(k){
    const v = get.call(this, k);
    if(this === localStorage && k === ENC_KEY && ENC_MEM && (v === null || v !== ENC_MEM)) return ENC_MEM;
    return v;
  };
  Storage.prototype.removeItem = function(k){
    if(this === localStorage && k === ENC_KEY) ENC_MEM = null;
    return rem.call(this, k);
  };
})();

/* ---------- Start: Daten aus dem Tresor zurückholen, wenn sie fehlen oder älter sind ---------- */
async function vaultRestoreOnStart(){
  if(!vaultFS()) return;
  const v = await vaultRead(); if(!v) return;
  const ls = Storage.prototype.getItem.call(localStorage, ENC_KEY), plain = localStorage.getItem(KEY);
  const lsAt = localStorage.getItem(KEY + '.encAt') || '';
  let why = '';
  if(!ls && !plain) why = 'fehlend';
  else if(ls && ls !== v.blob && v.at > lsAt && Date.parse(v.at) - Date.parse(lsAt || 0) > 2000) why = 'aelter';
  if(!why) return;
  if(D && !S.locked && why === 'aelter') return;       // schon entsperrt: nicht unter den Füssen wegziehen
  try{ Storage.prototype.setItem.call(localStorage, ENC_KEY, v.blob); }catch(e){ ENC_MEM = v.blob; }
  try{ lock(); }catch(e){}
  D = null; S.locked = true; render();
  setTimeout(() => { try{ toastMsg(why === 'fehlend' ? 'Deine Daten wurden aus dem Tresor auf dem Handy zurückgeholt. Bitte entsperren.' : 'Neuester Stand aus dem Tresor geladen.'); }catch(e){} }, 300);
}
setTimeout(() => { vaultRestoreOnStart().catch(e => console.error('Tresor', e)); }, 0);

/* ---------- Bestehende Daten beim ersten Start mit 1.79.6 gleich in den Tresor ---------- */
setTimeout(async () => {
  if(!vaultFS()) return;
  const cur = Storage.prototype.getItem.call(localStorage, ENC_KEY); if(!cur) return;
  const v = await vaultRead(); if(!v) vaultWrite(cur).catch(()=>{});
}, 2500);

/* ---------- «Alle Daten löschen» löscht auch den Tresor ---------- */
wipeAll = (prev => function(){
  const FS = vaultFS();
  if(FS) (async () => { try{ const l = (await FS.readdir({path:VAULT, directory:VAULT_DIR})).files.map(f => f.name || f);
    for(const n of l) await FS.deleteFile({path:VAULT + '/' + n, directory:VAULT_DIR}).catch(()=>{}); }catch(e){} })();
  clearTimeout(VAULT_T); VAULT_PENDING = null; ENC_MEM = null;
  try{ localStorage.removeItem(KEY + '.encAt'); localStorage.removeItem(KEY + '.vaultDay'); }catch(e){}
  return prev.apply(this, arguments);
})(wipeAll);

/* ---------- Einstellungen: Tagesstände anzeigen und zurückholen ---------- */
async function vaultList(){
  const FS = vaultFS(); if(!FS) return [];
  try{ return (await FS.readdir({path:VAULT, directory:VAULT_DIR})).files.map(f => f.name || f).filter(n => /^stand-\d{4}-\d{2}-\d{2}\.json$/.test(n)).sort().reverse(); }catch(e){ return []; }
}
function vaultCard(){
  if(!vaultFS()) return '';
  return `<div class="card mt" id="vaultcard"><h3>Tresor auf dem Handy</h3>
    <p class="small muted">Jede Änderung wird zusätzlich verschlüsselt in einem geschützten Ordner der App gespeichert. Er bleibt bei Updates erhalten. Nur beim Deinstallieren der App wird er gelöscht – dafür gibt es «Sicherung speichern».</p>
    <div id="vaultlist" class="small">Lade …</div></div>`;
}
vDaten2 = (prev => function(){ return prev.apply(this, arguments) + vaultCard(); })(vDaten2);
render = (prev => function(){
  const r = prev.apply(this, arguments);
  const el = document.getElementById('vaultlist');
  if(el && !el.dataset.done){ el.dataset.done = '1';
    vaultList().then(l => { el.innerHTML = l.length ? l.map(n => `<div class="li"><span class="sp">Stand vom ${esc(n.slice(6,16).split('-').reverse().join('.'))}</span><button class="btn sm" data-act="vaultrest" data-n="${esc(n)}">Zurückholen</button></div>`).join('') : 'Noch keine Tagesstände.'; }); }
  return r;
})(render);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act="vaultrest"]'); if(!b) return;
  e.stopPropagation(); e.preventDefault();
  (async () => {
    const v = await vaultRead(b.dataset.n); if(!v){ alert('Dieser Stand liess sich nicht lesen.'); return; }
    if(!confirm(`Stand vom ${b.dataset.n.slice(6,16).split('-').reverse().join('.')} zurückholen? Änderungen seither gehen auf diesem Gerät verloren. Danach mit Finger oder PIN entsperren.`)) return;
    try{ await vaultWrite(Storage.prototype.getItem.call(localStorage, ENC_KEY)); }catch(_){}    // aktueller Stand bleibt als Tageskopie
    try{ Storage.prototype.setItem.call(localStorage, ENC_KEY, v.blob); }catch(_){ ENC_MEM = v.blob; }
    try{ lock(); }catch(_){} D = null; S.locked = true; render();
  })();
}, true);
