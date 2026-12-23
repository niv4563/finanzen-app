/* ---------- Alles am PC, ganz ohne Handy (2.10.0) ----------
   Wunsch des Besitzers (23.12.2026): «Möchte alles am PC machen.»
   • Erste Seite: «Am PC beginnen» – Passwort wählen, Wallet-Export wählen, Kontostände eintragen. Kein Handy, kein QR-Code.
   • Die Daten liegen verschlüsselt im Browser dieses PCs. Weil es dann das einzige Exemplar ist, gehört eine Sicherung dazu:
     einmal pro Woche eine verschlüsselte Datei in einen Ordner deiner Wahl (53 Stück, danach ersetzt die neue die älteste),
     dazu eine vor jedem Neustart. Sie öffnet mit dem Passwort, das beim Speichern galt («Sicherung laden»).
   • Abmelden und «Alles löschen» sagen klar, wenn es kein zweites Exemplar gibt, und verlangen das Passwort.
   • Mit dem NAS verbinden geht direkt vom PC aus (98nas.js); das Handy kommt später mit einem Code dazu. */
var PC_SOLO = KEY + '.pcSolo', PCS_AT = KEY + '.pcsAt', PCS_NAME = KEY + '.pcsOrdner';
var pcSolo = () => !NATIVE && !!localStorage.getItem(PC_SOLO) && !(typeof nasOn === 'function' && nasOn()) && !(typeof ghOn === 'function' && ghOn());
async function pcOwnPw(p){                                             // eigenes Passwort, dauerhaft auf diesem PC
  S.noDirty = true; try{ await setPin(p); } finally { S.noDirty = false; }
  localStorage.setItem(DAY_KEY, JSON.stringify({ p: null, until: PC_FOREVER, keep: 1 })); localStorage.setItem(PC_KEEP, new Date().toISOString()); localStorage.setItem(NAS_PC, '1'); localStorage.removeItem(PCD_KEY); try{ navigator.storage?.persist?.(); }catch(e){} }
function pcsStart(neu){
  dialog(`<h3>${neu ? 'Am PC beginnen' : 'Passwort für diesen PC'}</h3><p class="small">Mit diesem Passwort öffnest du Finanzen an diesem PC. Deine Daten werden damit verschlüsselt. <b>Es lässt sich nicht zurücksetzen</b>, schreib es an einem sicheren Ort auf.</p>${nasPwFields()}<p class="small bad" id="pcserr" role="status"></p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Weiter</button></div>`,
  k => { if(k !== 'ok') return; const no = nasPwCheck(); if(no){ $('#pcserr').textContent = no; return false; } const p = val('nasp');
    (async () => { if(neu){ D = blank(); D.settings.acAuto = false; (D.flags ??= {}).cls1 = true; TXI = null; } calc(); await pcOwnPw(p); localStorage.setItem(PC_SOLO, new Date().toISOString()); S.locked = false; S.view = 'start'; $('#dlg').close(); render(); toastMsg('Passwort gesetzt. Dieser PC arbeitet jetzt eigenständig.'); if(neu) setTimeout(nsOpen, 80); })().catch(e => { const m = $('#pcserr'); if(m) m.textContent = e.message || String(e); }); return false; }); }
renderWelcome = (prev => function(){ const r = prev.apply(this, arguments); if(!NATIVE) $('#main .welcome .card')?.insertAdjacentHTML('beforebegin', '<div class="card" id="pcscard"><h3>Am PC beginnen, ohne Handy</h3><p class="small muted">Passwort wählen, Wallet-Export (CSV) hochladen, Kontostände eintragen.</p><button class="btn pri" data-act="pcsneu">Am PC beginnen</button></div>'); return r; })(renderWelcome);

/* ---------- Sicherung pro Woche in einen Ordner ---------- */
const pcsDb = () => new Promise((ok, no) => { const r = indexedDB.open('finanzen-ordner', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const pcsKv = async (m, v) => { const db = await pcsDb(); try{ return await new Promise((ok, no) => { const t = db.transaction('kv', m === 'get' ? 'readonly' : 'readwrite'), s = t.objectStore('kv'), r = m === 'get' ? s.get('dir') : v ? s.put(v, 'dir') : s.delete('dir'); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error || r.error); }); } finally { db.close(); } };      // erst fertig, wenn es wirklich gespeichert ist
const PCS_RE = /^Finanzen_Woche_\d{4}-\d\d-\d\d\.json$/, PCS_RE2 = /^Finanzen_vor-[a-z]+_\d{4}-\d\d-\d\d_\d{4}\.json$/;
var pcsDue = () => { const a = localStorage.getItem(PCS_AT); return !a || dDiff(a.slice(0, 10), todayIso()) >= 7; };
async function pcsWrite(dir, why){
  if(!D || !CK) throw new Error('Zuerst ein Passwort für diesen PC setzen.');
  const now = new Date(), day = todayIso(), name = why ? `Finanzen_${why}_${day}_${String(now.getHours()).padStart(2, '0')}${String(now.getMinutes()).padStart(2, '0')}.json` : `Finanzen_Woche_${dAdd(day, -((now.getDay() + 6) % 7))}.json`;
  const data = JSON.parse(JSON.stringify(D, (k, v) => (k === '_p' || k === '_xr' || k === '_xrPc' || k === '_sb' || k === '_pcb') ? undefined : v)), txt = JSON.stringify({ format: 'finanzen-backup-enc', at: now.toISOString(), ...await encryptObj(CK, SALT, data) });
  const f = await dir.getFileHandle(name, { create: true }), w = await f.createWritable(); await w.write(txt); await w.close();
  if(await (await f.getFile()).text() !== txt) throw new Error('Die Datei kam nicht vollständig im Ordner an.');                   // zurücklesen: erst dann gilt sie als Sicherung
  if(!why) localStorage.setItem(PCS_AT, now.toISOString());
  const W = [], V = []; for await(const n of dir.keys()){ if(PCS_RE.test(n)) W.push(n); else if(PCS_RE2.test(n)) V.push(n); }
  for(const n of [...W.sort().reverse().slice(53), ...V.sort((a, b) => a.slice(-20) < b.slice(-20) ? 1 : -1).slice(8)]) await dir.removeEntry(n).catch(() => {});
  D.backupAt = now.toISOString(); return name; }
var PCS = { err: '', busy: false };
async function pcsPick(){ if(!window.showDirectoryPicker){ exportJson(); return; }
  let dir; try{ dir = await showDirectoryPicker({ id: 'finanzen', mode: 'readwrite', startIn: 'documents' }); }catch(e){ return; }
  try{ await pcsWrite(dir); await pcsKv('put', dir); localStorage.setItem(PCS_NAME, dir.name); PCS.err = ''; toastMsg('Gesichert. Ab jetzt einmal pro Woche in diesen Ordner.'); }catch(e){ PCS.err = e.message || String(e); toastMsg('Sicherung nicht gelungen: ' + PCS.err); } render(); }
async function pcsRun(why, ask){ if(NATIVE || !localStorage.getItem(PCS_NAME)) return false; const dir = await pcsKv('get'); if(!dir) return false;
  let p = await dir.queryPermission({ mode: 'readwrite' }); if(p !== 'granted' && ask) p = await dir.requestPermission({ mode: 'readwrite' }); if(p !== 'granted') throw new Error('Der Browser braucht deine Erlaubnis für den Ordner.'); await pcsWrite(dir, why); return true; }
async function pcsWeek(ask){ if(PCS.busy || NATIVE || !D || S.locked || !CK || !localStorage.getItem(PCS_NAME) || !pcsDue()) return; PCS.busy = true; const vorher = PCS.err;
  try{ if(await pcsRun('', ask)){ PCS.err = ''; toastMsg('Wochensicherung gespeichert'); render(); } else throw new Error('Der Ordner ist nicht mehr gemerkt.'); }catch(e){ PCS.err = e.message || String(e); if(PCS.err !== vorher) render(); } finally { PCS.busy = false; } }
// Der Browser gibt den Ordner erst nach einem Klick frei: beim ersten Klick nach dem Öffnen still versuchen, sonst Hinweis mit Knopf
document.addEventListener('click', e => { if(!e.target.closest?.('[data-act^="pcs"]')) pcsWeek(false); }, true);
const pcsHint = () => { if(NATIVE || !D || !CK || !(pcSolo() || (typeof nasOn === 'function' && nasOn()))) return ''; const o = localStorage.getItem(PCS_NAME), a = localStorage.getItem(PCS_AT);
  if(!o && (!pcSolo() || !pcsDue())) return ''; if(o && !(PCS.err && pcsDue())) return '';
  return `<div class="hint row" id="pcshint" style="flex-wrap:wrap;gap:8px"><span class="sp">${o ? `<b>Wochensicherung fällig.</b> ${esc(PCS.err)}` : '<b>Deine Daten liegen nur auf diesem PC.</b> Wähle einen Ordner, dann sichert die App einmal pro Woche.'}</span><button class="btn sm pri" data-act="${o ? 'pcsnow' : 'pcspick'}">${o ? 'Jetzt sichern' : window.showDirectoryPicker ? 'Ordner wählen' : 'Sicherung speichern'}</button></div>`; };
render = (prev => function(){ const r = prev.apply(this, arguments); queueMicrotask(() => { try{ if(S.view === 'start' && !S.locked && !$('#pcshint')){ const h = pcsHint(); if(h) $('#main')?.insertAdjacentHTML('afterbegin', h); } }catch(e){ console.warn('pcs', e); } }); return r; })(render);
vDaten2 = (prev => function(){ let h = prev.apply(this, arguments); if(NATIVE || !D) return h; const o = localStorage.getItem(PCS_NAME), a = localStorage.getItem(PCS_AT), tag = grobTag();
  if(tag) return h;
  const c = !CK ? '<section class="card" id="pcsbox"><h3>Nur mit diesem PC arbeiten</h3><p class="small">Setze ein eigenes Passwort. Danach öffnest du Finanzen hier ohne Handy, und die Daten sind verschlüsselt.</p><button class="btn pri" data-act="pcspw">Passwort setzen</button></section>'
    : `<section class="card" id="pcsbox"><h3>Sicherung auf diesem PC</h3><p class="small">${o ? `Einmal pro Woche in den Ordner «${esc(o)}», ein Jahr lang. Danach ersetzt die neue die älteste.${a ? ` Letzte: ${nbD(a.slice(0, 10))}.` : ''}` : window.showDirectoryPicker ? 'Einmal pro Woche eine verschlüsselte Datei in einen Ordner deiner Wahl, zum Beispiel auf deinem NAS. Ein Jahr lang, danach ersetzt die neue die älteste.' : 'Dieser Browser kann nicht selbst in einen Ordner speichern. Mit Edge oder Chrome geht es. Hier die Sicherung von Hand speichern.'}</p>${PCS.err ? `<p class="small bad">${esc(PCS.err)}</p>` : ''}<div class="row" style="gap:8px;flex-wrap:wrap">${o ? '<button class="btn sm pri" data-act="pcsnow">Jetzt sichern</button>' : ''}<button class="btn sm${o ? '' : ' pri'}" data-act="pcspick">${o ? 'Anderer Ordner' : window.showDirectoryPicker ? 'Ordner wählen' : 'Sicherung speichern'}</button></div></section>`;
  return h.includes('id="nscard"') ? h.replace(/(<section class="card" id="nscard">.*?<\/section>)/s, (m) => m + c) : c + h; })(vDaten2);
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="pcsneu"],[data-act="pcspw"],[data-act="pcspick"],[data-act="pcsnow"]'); if(!b) return; e.preventDefault(); e.stopPropagation(); const a = b.dataset.act;
  if(a === 'pcsneu') pcsStart(true); else if(a === 'pcspw') pcsStart(false); else if(a === 'pcspick') pcsPick();
  else (async () => { try{ if(await pcsRun('', true)){ PCS.err = ''; toastMsg('Gesichert'); } else await pcsPick(); }catch(x){ PCS.err = x.message || String(x); toastMsg('Sicherung nicht gelungen: ' + PCS.err); } render(); })(); }, true);

/* ---------- Kein zweites Exemplar: nicht aus Versehen löschen ---------- */
const pcsWeg = (titel, run) => dialog(`<h3>${esc(titel)}</h3><p class="small bad" id="pcsweg"><b>Deine Daten liegen nur auf diesem PC.</b> Weder Handy noch NAS hat eine Kopie. Danach sind sie weg, ausser du hast eine Sicherungsdatei.</p><p class="small">${localStorage.getItem(PCS_AT) ? `Letzte Wochensicherung: ${nbD(localStorage.getItem(PCS_AT).slice(0, 10))}.` : 'Es gibt noch keine Wochensicherung.'}</p>
  <div class="acts"><button class="btn pri" data-dlg="cancel">Abbrechen</button><button class="btn" data-dlg="save">Sicherung speichern</button><button class="btn danger" data-dlg="ok">Trotzdem löschen</button></div>`, k => { if(k === 'save') setTimeout(exportJson, 60); if(k === 'ok') setTimeout(() => grobAsk(titel, 'Alle Daten auf diesem PC werden gelöscht. Es gibt keine zweite Kopie.', () => { [PC_SOLO, PCS_AT, NAS_PC].forEach(x => localStorage.removeItem(x)); run(); }), 60); });
pcLogout = (prev => function(){ if(!pcSolo() || !D) return prev.apply(this, arguments); pcsWeg('Diesen PC abmelden', () => { const c = window.confirm; window.confirm = () => true; try{ prev(); } finally { window.confirm = c; } }); })(pcLogout);
backupBanner = (prev => function(){ return pcSolo() ? '' : prev.apply(this, arguments); })(backupBanner);          // ein Hinweis genügt: #pcshint
delDialog = (prev => function(){ if(!pcSolo() || !D) return prev.apply(this, arguments); pcsWeg('Alle Daten löschen', wipeAll); })(delDialog);
wipeAll = (prev => function(){ [DAY_KEY, PC_KEEP, NAS_PC, PC_SOLO, PCS_AT, PCS_NAME, PCD_KEY, PK_KEY].forEach(k => localStorage.removeItem(k)); pcsKv('del').catch(() => {}); return prev.apply(this, arguments); })(wipeAll);
// Sperrbildschirm: Ohne zweites Exemplar hilft kein QR-Code – er würde diese Daten durch die vom Handy ersetzen
render = (prev => function(){ const r = prev.apply(this, arguments); if(!NATIVE && S.locked && pcSolo()){ $('#webqrbtn')?.remove(); const m = $('#pinmsg'); if(m && /vergessen/.test(m.textContent)) m.textContent = 'Passwort vergessen? Ohne das Passwort lassen sich die Daten auf diesem PC nicht öffnen, auch nicht die Sicherungen, die damit gespeichert wurden.'; } return r; })(render);
