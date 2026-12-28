/* ---------- Gemeinsamer Speicher auf dem eigenen NAS (2.7.0) ----------
   Handy und PC arbeiten auf demselben Stand. Jedes Gerät behält seine verschlüsselte Kopie und läuft ohne Verbindung weiter.
   • Verschlüsselt wird hier (gzip + AES-256-GCM, Schlüssel nur auf den Geräten). Die Versionsnummer ist mitgesichert:
     Ein alter Stand lässt sich nicht als neuer ausgeben.
   • Neues kommt über eine wartende Anfrage: Sobald ein Gerät speichert, antwortet das NAS den anderen – ohne ständiges Nachfragen.
   • Nie überschreiben: Hat das andere Gerät inzwischen gespeichert, wird zuerst zusammengeführt (Drei-Wege-Abgleich, 64.js).
   • Solange ein Fenster offen ist, bleibt der Stand stehen, damit keine Eingabe verloren geht.
   • Nur mit App-Sperre. Weitere Geräte: einmaliger Code, 10 Minuten gültig – am PC per QR-Code (2.8.0) oder abgetippt.
     Beim QR-Code geht nur diese Einladung verschlüsselt an den PC, keine Finanzdaten. Danach genügt am PC das Passwort. */
var NAS_PRE = 'nas1.', NAS = { busy: false, again: false, loop: null, t: 0, h: null, stop: false, at: 0, err: '' };
var NAS_PC = KEY + '.nasPc';                                          // dieser PC öffnet mit Passwort (98zznasqr.js)
var nasOn = () => typeof SYNCCODE === 'string' && SYNCCODE.startsWith(NAS_PRE);
const nasParse = c => JSON.parse(new TextDecoder().decode(unb64u(String(c).slice(NAS_PRE.length))));
const nasMake = o => NAS_PRE + b64u(te.encode(JSON.stringify(o)));
const nasHost = s => { const h = String(s || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '').replace(/\.$/, ''); if(!/^[a-z0-9-]+(\.[a-z0-9-]+)+\.ts\.net$/.test(h)) throw new Error('Die Adresse endet auf .ts.net, zum Beispiel finanzen.name.ts.net.'); return h; };
class NasErr extends Error{ constructor(t, s){ super(t); this.s = s; } }
async function nasCall(o, p, opt = {}, ms = 30000){
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms); opt.sig?.addEventListener('abort', () => c.abort()); let r, j;
  try{ r = await fetch('https://' + o.h + p, { method: opt.m || 'GET', body: opt.b ? JSON.stringify(opt.b) : undefined, signal: c.signal, cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
      headers: { ...(o.t ? { Authorization: 'Bearer ' + o.t } : {}), ...(opt.b ? { 'Content-Type': 'application/json' } : {}), ...(opt.h || {}) } }); j = await r.json().catch(() => null); }
  catch(e){ throw new NasErr('Das NAS ist gerade nicht erreichbar. Läuft es, und ist Tailscale auf diesem Gerät eingeschaltet?', 0); } finally { clearTimeout(t); }
  if(r.ok && j) return j; if(r.status === 409) return { konflikt: 1 };
  throw new NasErr({ 401: 'Dieses Gerät ist auf dem NAS gesperrt.', 403: j?.f || 'Nicht erlaubt.', 404: 'Auf dem NAS liegen noch keine Daten.', 429: 'Zu viele Fehlversuche. Bitte 10 Minuten warten.', 413: 'Die Daten sind zu gross.' }[r.status] || 'Fehler auf dem NAS (' + r.status + ').', r.status); }
const nasKey = k => crypto.subtle.importKey('raw', unb64u(k), 'AES-GCM', false, ['encrypt', 'decrypt']);
const nasAad = (ep, rev) => te.encode(`finanzen-nas-v1|${ep}|${rev}`);
async function nasSeal(o, ep, rev, txt){ const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: b64(iv), ct: b64big(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: nasAad(ep, rev) }, await nasKey(o.k), await gz(te.encode(txt), 'c')))) }; }
async function nasOpen(o, f){ let pt; try{ pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(f.iv), additionalData: nasAad(f.ep, f.rev) }, await nasKey(o.k), unb64(f.ct)); }catch(e){ throw new NasErr('Die Daten auf dem NAS lassen sich mit dem Schlüssel dieses Geräts nicht lesen. Es wurde nichts geändert.', -1); }
  return JSON.parse(new TextDecoder().decode(await gz(new Uint8Array(pt), 'd'))); }
/* Fingerabdruck des Inhalts: unabhängig von Reihenfolge und Zeitstempeln. Nur eine echte Änderung wird übertragen –
   sonst würden sich zwei Geräte gegenseitig endlos «Neues» schicken. */
const NAS_VOL = new Set(['savedAt', 'snapAt', 'snapYm', 'snapWhere', 'backupAt', 'walletSync', 'alerts', '_p']);
function nasCanon(x, top){ if(Array.isArray(x)){ const L = x.map(v => nasCanon(v)); return '[' + (x.length && x.every(v => v && typeof v === 'object' && v.id != null) ? L.sort() : L).join(',') + ']'; }
  if(x && typeof x === 'object') return '{' + Object.keys(x).filter(k => x[k] !== undefined && !(top && NAS_VOL.has(k))).sort().map(k => JSON.stringify(k) + ':' + (top && k === 'walletApi' && x[k] ? nasCanon({ ...x[k], last: 0 }) : top && k === 'del' ? nasCanon([...x[k]].sort()) : nasCanon(x[k]))).join(',') + '}'; return JSON.stringify(x) ?? 'null'; }
const nasHash = d => sbHash(nasCanon(d, true));
/* 2.27.0: Der Abgleich nach jeder Änderung blockierte die App am Stück (Fingerabdruck über alle Buchungen, dreimal). Jetzt in kleinen
   Schritten, dazwischen reagiert die App; und nochmals geprüft wird nur, wenn sich seit dem Übertragen wirklich etwas geändert hat. */
const nasPause = () => new Promise(r => setTimeout(r, 0));
async function nasHashLang(d){ const T = {}; for(const [k, v] of Object.entries(d)) if(Array.isArray(v) && v.length > 400 && k !== 'del'){ const L = []; let ende = performance.now() + 10; for(const x of v){ L.push(nasCanon(x)); if(performance.now() > ende){ await nasPause(); ende = performance.now() + 10; } } if(v.every(x => x && typeof x === 'object' && x.id != null)) L.sort(); T[k] = '[' + L.join(',') + ']'; await nasPause(); }
  const w = k => k in T ? T[k] : k === 'walletApi' && d[k] ? nasCanon({ ...d[k], last: 0 }) : k === 'del' ? nasCanon([...d[k]].sort()) : nasCanon(d[k]);
  const s = '{' + Object.keys(d).filter(k => d[k] !== undefined && !NAS_VOL.has(k)).sort().map(k => JSON.stringify(k) + ':' + w(k)).join(',') + '}'; await nasPause(); return sbHash(s); }
const nasStand = () => JSON.stringify({ ...D, sync: 0, savedAt: 0, _sb: 0 });
/* Zusammenführen, was Geld betrifft (gilt für jeden Geräte-Abgleich) */
function nasBal(b, l, r, pr){                                         // ein Kontostand ist ein Ganzes: nie Betrag vom einen und Tag vom anderen Gerät
  if(!l || !r) return b ? (sbEq(l, b) ? r : sbEq(r, b) ? l : l || r) : l || r; if(sbEq(l, r) || sbEq(r, b)) return l; if(sbEq(l, b)) return r;
  const K = x => [x.d, x.at || '', x.src || '', x.ok ? 1 : 0].join('|');
  if(b && K(l) === K(b) && K(r) === K(b)) return { ...(pr ? r : l), v: r2(+l.v + +r.v - +b.v), late: { ...(l.late || {}), ...(r.late || {}) }, ...(l.ids || r.ids ? { ids: [...new Set([...(l.ids || []), ...(r.ids || [])])] } : {}) };   // beide haben denselben Stand nachgeführt
  if(b && K(l) === K(b)) return r; if(b && K(r) === K(b)) return l; return (l.at || '') === (r.at || '') ? (pr ? r : l) : (r.at || '') > (l.at || '') ? r : l; }
mergeData = (prev => function(local, remote){
  const out = prev.apply(this, arguments); try{ const base = local?._sb?.b, had = local?._sb?.h?.tx, pr = (remote.savedAt || '') > (local.savedAt || '');
    for(const f of ['bal', 'buch']) if(local[f] || remote[f]){ const o = {}; for(const a of new Set([...Object.keys(local[f] || {}), ...Object.keys(remote[f] || {})])){ const l = local[f]?.[a], r = remote[f]?.[a], b = base?.[f]?.[a], v = f === 'bal' ? nasBal(b, l, r, pr) : sbEq(l, b) ? r : sbEq(r, b) ? l : pr ? r : l; if(v !== undefined) o[a] = JSON.parse(sbJ(v)); } out[f] = o; }
    // Dieselbe Bankdatei auf beiden Geräten geladen oder dieselbe Gegenbuchung zweimal erstellt: einmal behalten
    if(had){ const L = new Set(local.tx.map(t => t.id)), R = new Set(remote.tx.map(t => t.id)), key = t => t.gg ? 'g' + t.gg : t.bkd ? 'b' + Object.entries(t.bkd).map(([a, z]) => [a, z.d, z.v, z.k].join('|')).sort().join(';') : '', mine = new Map(), drop = new Set();
      for(const t of out.tx) if(!(t.id in had) && L.has(t.id) && !R.has(t.id) && key(t)) mine.set(key(t), (mine.get(key(t)) || 0) + 1);
      for(const t of out.tx) if(!(t.id in had) && R.has(t.id) && !L.has(t.id)){ const n = mine.get(key(t)) || 0; if(n && key(t)){ mine.set(key(t), n - 1); drop.add(t.id); } }
      if(drop.size){ out.tx = out.tx.filter(t => !drop.has(t.id)); out.del = [...(out.del || []), ...drop].slice(-3000); for(const an of Object.values(out.bal || {})) if(an?.late) for(const id of drop) if(id in an.late){ an.v = r2(an.v - an.late[id]); delete an.late[id]; } } }
  }catch(e){ console.warn('nas', e); } return out; })(mergeData);

async function nasSync(opt = {}){
  if(!D || S.locked || !nasOn() || NAS.stop) return; if(NAS.busy){ NAS.again = true; return; } NAS.busy = true; NAS.again = false;
  const code = SYNCCODE, alive = () => D && !S.locked && SYNCCODE === code; let pulled = false, later = 0, stand = null, gut = false;
  try{ if(!CK) throw new NasErr('Für den gemeinsamen Speicher muss die App-Sperre eingeschaltet sein.', -1); const o = nasParse(code);
    for(let n = 0; n < 6; n++){
      const q = await nasCall(o, `/v1/neu?sofort=1&rev=0&ep=x`); if(!alive()) return; const s = D.sync || {};
      let ep = q.ep, rev = q.rev;
      if(rev && (rev !== s.rev || ep !== s.ep)){
        const f = await nasCall(o, '/v1/daten', {}, 90000), rem = await nasOpen(o, f); if(!alive()) return;
        if($('#dlg')?.open){ later = 1500; break; }                   // offenes Fenster: Eingabe zuerst fertig machen lassen
        if(f.ep !== s.ep || f.rev < (s.rev || 0)) delete D._sb;       // NAS neu aufgesetzt oder zurückgesetzt: vereinen statt «gelöscht» annehmen
        const c0 = D.syncConf?.length || 0; D = mergeData(D, rem); D._sb = { ...sbSnap(rem), rev: f.rev }; D.sync = { rev: f.rev, ep: f.ep, h: nasHash(rem), at: s.at, dirty: true }; TXI = null; ep = f.ep; rev = f.rev; pulled = true; calc();
        if((D.syncConf?.length || 0) > c0) toastMsg('Auf beiden Geräten geändert – bitte unter Einstellungen › Daten & Sicherheit prüfen'); }
      stand = nasStand(); const pay = syncPayload(D); await nasPause(); const h = await nasHashLang(pay); if(!alive()) return;
      if(rev && h === D.sync?.h){ D.sync = { ...D.sync, rev, ep, dirty: false }; break; }
      const w = await nasCall(o, '/v1/daten', { m: 'PUT', b: await nasSeal(o, ep, rev + 1, JSON.stringify(pay)), h: { 'If-Match': ep + ':' + rev } }, 90000); if(!alive()) return;
      if(w.konflikt) continue;
      D._sb = { ...sbSnap(pay), rev: w.rev }; const mehr = nasStand() !== stand && nasHash(syncPayload(D)) !== h; D.sync = { rev: w.rev, ep: w.ep, h, dirty: mehr }; if(mehr) NAS.again = true; break; }
    gut = true; if(!later){ NAS.at = Date.now(); NAS.err = ''; D.sync = { ...D.sync, at: new Date().toISOString(), err: null }; }
  }catch(e){ if(alive()){ NAS.err = e.message || String(e); if(e.s === 401) NAS.stop = true; D.sync = { ...(D.sync || {}), err: NAS.err }; } }
  finally{ NAS.busy = false; if(alive()){ if(gut || pulled || NAS.stop){ const nd = S.noDirty; S.noDirty = true; try{ await save(); } finally { S.noDirty = nd; } }   // nicht erreichbar: nichts Neues zu speichern
    // Während dieses Speicherns Erfasstes galt sonst als schon übertragen (2.9.0): am Inhalt prüfen, nicht am Merker
    if(alive() && gut && D.sync?.h && !D.sync.dirty && nasStand() !== stand && nasHash(syncPayload(D)) !== D.sync.h){ D.sync = { ...D.sync, dirty: true }; if(!NAS.err) NAS.again = true; }
    nasShow(); if(pulled){ safeRender(); if(!opt.still) toastMsg('Aktualisiert – Änderung vom anderen Gerät'); } if(NAS.again || later){ clearTimeout(NAS.t); NAS.t = setTimeout(() => nasSync(), later || 400); } } } }
syncSoon = (prev => function(){ if(!nasOn()) return prev.apply(this, arguments); clearTimeout(NAS.t); NAS.t = setTimeout(() => nasSync(), 700); })(syncSoon);
// Wartende Anfrage: antwortet, sobald ein anderes Gerät gespeichert hat
async function nasLoop(){ if(NAS.loop || !nasOn()) return; const c = NAS.loop = new AbortController(); let warte = 2000;
  await nasSync({ still: true });
  while(!c.signal.aborted && D && !S.locked && nasOn() && !NAS.stop){ try{ const s = D.sync || {}; if(s.dirty && !NAS.busy && NAS.err) await nasSync();
      const q = await nasCall(nasParse(SYNCCODE), `/v1/neu?rev=${s.rev || 0}&ep=${encodeURIComponent(s.ep || 'x')}`, { sig: c.signal }, 40000); warte = 2000; if(c.signal.aborted) break; if(NAS.err){ NAS.err = ''; nasShow(); }
      if(D && (q.rev !== D.sync?.rev || q.ep !== D.sync?.ep)){ await nasSync(); await new Promise(r => setTimeout(r, $('#dlg')?.open ? 1500 : 150)); }
    }catch(e){ if(c.signal.aborted) break; NAS.err = e.message; if(e.s === 401){ NAS.stop = true; if(D) D.sync = { ...(D.sync || {}), err: NAS.err }; } nasShow(); await new Promise(r => setTimeout(r, warte)); warte = Math.min(30000, warte * 1.7); } }
  if(NAS.loop === c) NAS.loop = null; }
const nasHalt = () => { NAS.loop?.abort(); NAS.loop = null; };
render = (prev => function(){ const r = prev.apply(this, arguments); if(D && !S.locked && nasOn() && !NAS.loop && !NAS.stop && document.visibilityState === 'visible') setTimeout(nasLoop, 0); queueMicrotask(nasShow); return r; })(render);
lock = (prev => function(){ nasHalt(); clearTimeout(NAS.t); return prev.apply(this, arguments); })(lock);
document.addEventListener('visibilitychange', () => { if(document.visibilityState !== 'visible') nasHalt(); else if(D && !S.locked && nasOn()) setTimeout(nasLoop, 100); });
addEventListener('online', () => { if(D && !S.locked && nasOn()){ nasHalt(); setTimeout(nasLoop, 300); } });

/* ---------- Anzeige ---------- */
const nasState = () => { const s = D?.sync || {}; return NAS.stop ? ['bad', NAS.err || 'Dieses Gerät ist auf dem NAS gesperrt.'] : NAS.err ? ['warn', (s.dirty ? 'Änderungen warten auf diesem Gerät. ' : '') + NAS.err] : s.dirty ? ['', 'Wird übertragen …'] : s.at ? ['ok', 'Aktuell. Zuletzt abgeglichen: ' + new Date(s.at).toLocaleString('de-CH', { dateStyle: 'short', timeStyle: 'medium' })] : ['', 'Verbinde …']; };
function nasShow(){ try{ const e = $('#nasst'); if(e && nasOn()){ const [c, t] = nasState(); e.className = 'small nasst ' + c; e.textContent = t; }
    $('#nashint')?.remove(); if(D && !S.locked && nasOn() && S.view === 'start' && (NAS.stop || (NAS.err && D.sync?.dirty && Date.now() - new Date(D.sync.at || 0) > 600e3))) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="hint" id="nashint"><b>Noch nicht auf dem NAS gespeichert.</b> ${esc(nasState()[1])}</div>`); }catch(e){} }
function nasCard(){ const on = nasOn();
  return `<section class="card" id="nascard"><h3>Gemeinsamer Speicher (NAS)</h3>
    <p class="small muted">Handy und PC arbeiten auf demselben Stand. Auf dem NAS liegen deine Daten nur verschlüsselt, den Schlüssel haben nur deine Geräte.</p>
    ${on ? `<p class="small nasst" id="nasst" role="status"></p><p class="small muted">Adresse: ${esc(nasParse(SYNCCODE).h)}</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sm pri" data-act="nasadd">Gerät hinzufügen</button><button class="btn sm" data-act="nassync">Jetzt abgleichen</button><button class="btn sm" data-act="nasdev">Geräte ansehen</button><button class="btn sm danger" data-act="nasoff">Verbindung trennen</button></div>`
    : `<div class="row" style="gap:8px;flex-wrap:wrap">${NATIVE ? '' : '<button class="btn sm pri" data-act="nasqr">Mit QR-Code verbinden</button>'}<button class="btn sm${NATIVE ? ' pri' : ''}" data-act="nasnew">Erstes Gerät verbinden</button><button class="btn sm" data-act="nasjoin">Mit Code vom anderen Gerät verbinden</button></div>`}</section>`; }
syncCard = (prev => function(){ if(nasOn()) return nasCard() + (typeof sbConfCard === 'function' ? sbConfCard() : ''); if(ghOn()) return prev.apply(this, arguments); return nasCard() + `<details class="card"><summary class="small">Andere Wege für den Geräte-Abgleich</summary>${prev.apply(this, arguments)}</details>`; })(syncCard);
renderWelcome = (prev => function(){ prev.apply(this, arguments); $('#main .welcome')?.insertAdjacentHTML('beforeend', `<div class="card"><h3>Daten vom NAS holen</h3><p class="small muted">${NATIVE ? 'Am anderen Gerät unter Einstellungen › Daten & Sicherheit «Gerät hinzufügen» wählen und den Code hier eingeben.' : 'Den QR-Code mit dem Handy scannen und einmal ein Passwort wählen. Danach brauchst du das Handy nicht mehr.'}</p>${NATIVE ? '' : '<button class="btn pri" data-act="nasqr">Mit QR-Code verbinden</button> '}<button class="btn${NATIVE ? ' pri' : ''}" data-act="nasjoin">Mit Code verbinden</button></div>`); })(renderWelcome);

/* ---------- Verbinden ---------- */
const NAS_ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', nasNorm = s => String(s || '').toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');
const nasFmt = c => c.match(/.{1,4}/g).join('-'), nasName = () => NATIVE ? 'Handy' : pcName();
async function nasDerive(code){                                       // 4 Zeichen finden die Einladung, 16 Zeichen (80 Bit) sind geheim; das NAS sieht nur den Beweis
  const id = code.slice(0, 4), b = await crypto.subtle.importKey('raw', te.encode(code.slice(4)), 'PBKDF2', false, ['deriveBits']), u = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: te.encode('finanzen-nas-' + id), iterations: 600000, hash: 'SHA-256' }, b, 512));
  return { id, key: await crypto.subtle.importKey('raw', u.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']), beweis: [...u.slice(32)].map(x => x.toString(16).padStart(2, '0')).join('') }; }
const nasPwBad = p => p.length < 12 ? 'Mindestens 12 Zeichen.' : /^\d+$/.test(p) ? 'Bitte auch Buchstaben verwenden.' : '';
function nasNewDialog(){
  const pw = !NATIVE && (!CK || !localStorage.getItem(NAS_PC));                                         // am PC: starkes Passwort gleich hier
  if(!CK && !pw){ dialog(`<h3>Zuerst die App-Sperre</h3><p class="small">Der gemeinsame Speicher geht nur mit App-Sperre. So sind deine Daten auf jedem Gerät verschlüsselt.</p>${acts(true)}`, k => { if(k === 'ok') setTimeout(() => pinDialog('set'), 60); }); return; }
  dialog(`<h3>Erstes Gerät verbinden</h3><p class="small muted">Deine Daten auf diesem Gerät kommen verschlüsselt auf das NAS.</p>
    <label class="f">Adresse des Speichers<input id="nash" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="finanzen.name.ts.net"></label>
    <label class="f">Einrichtcode (steht im Protokoll von «finanzen-speicher»)<input id="nasc" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></label>${pw ? nasPwFields() : ''}<p class="small" id="nase" role="status"></p>${acts(true)}`,
  k => { if(k !== 'ok') return; const e = $('#nase'), no = pw && nasPwCheck(); if(no){ e.className = 'small bad'; e.textContent = no; return false; } const neuPw = pw ? val('nasp') : ''; e.className = 'small'; e.textContent = 'Verbinde …'; (async () => { try{ const h = nasHost(val('nash')), g = await nasCall({ h }, '/v1/einrichten', { m: 'POST', b: { code: nasNorm(val('nasc')), name: nasName() } });
        if(g.rev){ await nasCall({ h, t: g.zugang }, '/v1/geraete/' + g.geraet, { m: 'DELETE' }).catch(() => {}); throw new Error('Auf dem NAS liegen schon Daten. Bitte dieses Gerät mit einem Code vom anderen Gerät verbinden.'); }
        nasHalt(); NAS.stop = false; NAS.err = ''; if(neuPw) await pcOwnPw(neuPw); SYNCCODE = nasMake({ h, t: g.zugang, k: b64u(crypto.getRandomValues(new Uint8Array(32))), g: g.geraet }); D.sync = { rev: 0, dirty: true }; delete D._sb; $('#dlg').close(); await nasSync({ still: true }); render(); toastMsg(NAS.err || 'Verbunden. Deine Daten liegen jetzt verschlüsselt auf dem NAS.');
      }catch(x){ e.className = 'small bad'; e.textContent = x.message; } })(); return false; }); }
const nasPwFields = () => `<label class="f">Neues Passwort für dieses Gerät (mind. 12 Zeichen, auch Buchstaben)<input id="nasp" type="password" autocomplete="new-password"></label><label class="f">Passwort wiederholen<input id="nasq" type="password" autocomplete="new-password"></label>`;
const nasNeedPw = () => !CK || !NATIVE;                               // am PC immer: Ein nur für heute verbundener PC hat ein zufälliges Passwort, das niemand kennt
const nasPwCheck = () => nasPwBad(val('nasp')) || (val('nasp') !== val('nasq') ? 'Die beiden Passwörter sind nicht gleich.' : '');
async function nasJoinRun(h, c, p, say){
  const own = D?.tx?.length, x = await nasDerive(c), g = await nasCall({ h }, '/v1/beitreten', { m: 'POST', b: { id: x.id, beweis: x.beweis, name: nasName() } });
  const k = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(g.box.iv) }, x.key, unb64(g.box.ct))), o = { h, t: g.zugang, k, g: g.geraet }; say('Lade Daten …'); const f = await nasCall(o, '/v1/daten', {}, 90000), rem = await nasOpen(o, f);
  nasHalt(); NAS.stop = false; NAS.err = ''; if(own) sichVor?.('vor-nas');
  // Zuerst das Passwort, dann die Daten: So liegt nie etwas unverschlüsselt im Browser, auch nicht für einen Moment
  if(p){ S.noDirty = true; try{ await setPin(p); } finally { S.noDirty = false; } } D = migrate(JSON.parse(JSON.stringify(rem))); TXI = null; D._sb = { ...sbSnap(rem), rev: f.rev }; D.sync = { rev: f.rev, ep: f.ep, h: nasHash(rem), at: new Date().toISOString(), dirty: false }; SYNCCODE = nasMake(o);
  S.noDirty = true; try{ await save(); } finally { S.noDirty = false; } if(!NATIVE){ localStorage.setItem(DAY_KEY, JSON.stringify({ p: null, until: PC_FOREVER, keep: 1 })); localStorage.setItem(PC_KEEP, new Date().toISOString()); localStorage.setItem(NAS_PC, '1'); localStorage.removeItem(PCD_KEY); }
  S.locked = false; $('#dlg').close(); S.view = 'start'; calc(); render(); }
function nasJoinDialog(){
  const pw = nasNeedPw(), own = D?.tx?.length;
  dialog(`<h3>Mit dem NAS verbinden</h3><p class="small muted">Den Code zeigt dein anderes Gerät unter «Gerät hinzufügen».${own ? ' <b>Die Daten auf diesem Gerät werden durch den Stand vom NAS ersetzt.</b>' : ''}</p>
    <label class="f">Adresse des Speichers<input id="nash" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="finanzen.name.ts.net"></label>
    <label class="f">Code<input id="nasc" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"></label>
    ${pw ? nasPwFields() : ''}<p class="small" id="nase" role="status"></p>${acts(true)}`,
  k => { if(k !== 'ok') return; const e = $('#nase'), bad = t => { e.className = 'small bad'; e.textContent = t; return false; }, say = t => { e.className = 'small'; e.textContent = t; }, no = pw && nasPwCheck(); if(no) return bad(no);
    say('Verbinde …'); (async () => { try{ const h = nasHost(val('nash')), c = nasNorm(val('nasc')); if(c.length !== 20) throw new Error('Der Code hat 20 Zeichen.'); await nasJoinRun(h, c, pw ? val('nasp') : '', say); toastMsg('Verbunden. Beide Geräte sind jetzt auf demselben Stand.'); }catch(x){ bad(x.message || String(x)); } })(); return false; }); }
async function nasInviteMake(){                                       // einmalige Einladung: Das NAS bekommt nur eine Prüfsumme und einen verschlossenen Umschlag
  const o = nasParse(SYNCCODE), c = Array.from(crypto.getRandomValues(new Uint8Array(20)), b => NAS_ABC[b & 31]).join(''), x = await nasDerive(c), iv = crypto.getRandomValues(new Uint8Array(12)), ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, x.key, te.encode(o.k))), hx = [...new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode(x.beweis)))].map(v => v.toString(16).padStart(2, '0')).join('');
  await nasCall(o, '/v1/einladung', { m: 'POST', b: { id: x.id, h: hx, box: { iv: b64(iv), ct: b64(ct) } } }); return { h: o.h, c }; }
async function nasInvite(){ try{ dialog(`<h3>Gerät hinzufügen</h3>${NATIVE ? '<p class="small">Am PC die Finanzen-Seite öffnen, «Mit Handy anmelden» wählen und den QR-Code scannen.</p><button class="btn pri wide" data-act="nasscan">QR-Code am PC scannen</button><p class="small muted mt">Oder ohne Kamera:</p>' : ''}<p class="small" id="nasi">Code wird erstellt …</p><div class="acts"><button class="btn${NATIVE ? '' : ' pri'}" data-dlg="cancel">Fertig</button></div>`, () => {});
    const i = await nasInviteMake(), el = $('#nasi'); if(el) el.outerHTML = `<p class="small">Am anderen Gerät «Mit Code verbinden» wählen und eingeben:</p><p class="small muted">Adresse</p><p class="nascode">${esc(i.h)}</p><p class="small muted">Code</p><p class="nascode" id="nascd">${nasFmt(i.c)}</p><p class="small muted">Gilt 10 Minuten und nur einmal. Nicht verschicken, direkt abtippen.</p>`;
  }catch(e){ const el = $('#nasi'); if(el){ el.className = 'small bad'; el.textContent = e.message; } } }

async function nasDevices(){ dialog(`<h3>Verbundene Geräte</h3><div id="nasl" class="small">Lade …</div><div class="acts"><button class="btn pri" data-dlg="cancel">Schliessen</button></div>`, () => {});
  try{ const L = await nasCall(nasParse(SYNCCODE), '/v1/geraete'), el = $('#nasl'); if(el) el.innerHTML = `<div class="list">${L.map(g => `<div class="li"><span class="sp"><b>${esc(g.name)}</b>${g.ich ? ' (dieses Gerät)' : ''}<br><span class="muted">zuletzt ${g.seen ? new Date(g.seen).toLocaleString('de-CH', { dateStyle: 'short', timeStyle: 'short' }) : 'nie'}</span></span>${g.ich ? '' : `<button class="btn sm danger" data-act="nasrev" data-id="${esc(g.id)}">Sperren</button>`}</div>`).join('')}</div><p class="muted">Ein gesperrtes Gerät bekommt nichts Neues mehr. Was schon darauf ist, bleibt dort verschlüsselt.</p>`; }catch(e){ const el = $('#nasl'); if(el) el.textContent = e.message; } }
document.addEventListener('click', e => { const a = e.target.closest?.('[data-act^="nas"]'); if(!a) return; const k = a.dataset.act, go = f => { if($('#dlg')?.open) $('#dlg').close(); setTimeout(f, 40); };
  const H = { nasnew: () => go(nasNewDialog), nasjoin: () => go(nasJoinDialog), nasqr: () => go(webPairShow), nasscan: () => go(phonePairScan), nasadd: () => go(nasInvite), nasdev: () => go(nasDevices), nassync: () => { NAS.stop = false; nasSync(); nasShow(); },
    nasrev: async () => { if(!confirm('Dieses Gerät sperren? Es bekommt danach keine Daten mehr vom NAS.')) return; try{ await nasCall(nasParse(SYNCCODE), '/v1/geraete/' + a.dataset.id, { m: 'DELETE' }); toastMsg('Gerät gesperrt'); }catch(x){ toastMsg(x.message); } go(nasDevices); },
    nasoff: async () => { if(!confirm('Verbindung zum NAS trennen? Deine Daten bleiben auf diesem Gerät und verschlüsselt auf dem NAS.')) return; const o = nasParse(SYNCCODE); nasHalt(); clearTimeout(NAS.t); try{ await nasCall(o, '/v1/geraete/' + o.g, { m: 'DELETE' }, 6000); }catch(x){} SYNCCODE = null; localStorage.removeItem(KEY + '.sync'); localStorage.removeItem(NAS_PC); D.sync = null; delete D._sb; NAS.stop = false; NAS.err = ''; await save(); render(); } };
  if(H[k]){ e.preventDefault(); e.stopPropagation(); H[k](); } }, true);
