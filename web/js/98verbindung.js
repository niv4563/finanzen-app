/* ---------- PC ↔ Handy: Verbindung auch ohne Übertragungsdienst (1.99.9) ----------
   Bisher lief «Mit Handy anmelden» nur über den freien Dienst ntfy.sh. Von manchen Netzen aus nimmt dieser
   Dienst keine Daten mehr an – im Browser erscheint dann nur «Failed to fetch» und nichts geht.
   Neu:
   • Das Handy versucht es zuerst wie bisher über den Dienst. Klappt das nicht (oder sind die Daten grösser
     als der Dienst erlaubt), erstellt es eine Übertragungsdatei – verschlüsselt nur für genau diesen PC
     (derselbe Schlüssel wie beim QR-Code) – und öffnet «Teilen» (Quick Share, E-Mail, Google Drive …).
   • Am PC im Fenster «Mit Handy anmelden»: «Datei vom Handy öffnen». Ohne den geheimen Schlüssel dieses
     Fensters lässt sich die Datei nicht öffnen; das Fenster muss bis dahin offen bleiben.
   • Verständliche Meldungen statt «Failed to fetch».
   Kein neuer Dienst, keine Kosten, nichts unverschlüsselt. */
var XF_HEAD = 'FINANZEN-UEBERTRAGUNG-1', XF_BACK = 'FINANZEN-ZUM-HANDY-1', XF_MAX_RELAY = 1900000;
try{ ['_xr', '_xrPc'].forEach(k => { if(typeof SYNC_SKIP !== 'undefined') SYNC_SKIP.add(k); if(typeof SB_SKIP !== 'undefined') SB_SKIP.add(k); }); }catch(e){}   // ntfy.sh nimmt anonym höchstens 2 MB pro Anhang
function netText(e){ const m = String(e?.message || e || '');
  if(/Failed to fetch|NetworkError|Load failed|ERR_|network/i.test(m)) return 'Der Übertragungsdienst ist von diesem Netz aus nicht erreichbar.';
  return m; }

// Beim Zusammenführen (Abgleich, Datei vom PC) bleiben die lokalen Rückweg-Schlüssel erhalten
mergeData = (prev => function(local, remote){ const out = prev.apply(this, arguments);
  if(local?._xr) out._xr = local._xr; else delete out._xr; if(local?._xrPc) out._xrPc = local._xrPc; else delete out._xrPc; return out; })(mergeData);

/* ---------- Handy: senden – Dienst, sonst Datei ---------- */
async function xfBuild(text){
  const [topic, pubS] = text.slice(PAIR_PREFIX.length).split('.');
  if(!pairTopicOk(topic || '') || !pubS) throw new Error('Das ist kein Anmelde-Code der Finanzen-App.');
  const webPub = unb64u(pubS); if(webPub.length !== 65) throw new Error('Das ist kein Anmelde-Code der Finanzen-App.');
  const kp = await crypto.subtle.generateKey({name:'ECDH', namedCurve:'P-256'}, false, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const key = await pairKey(kp.privateKey, webPub, topic), iv = crypto.getRandomValues(new Uint8Array(12));
  const small = {u: dayEnd(), a:1}; if(typeof ghOn === 'function' && ghOn() && SYNCCODE) small.c = SYNCCODE;
  // Rückweg: geheimer Schlüssel, mit dem der PC seine Änderungen später als Datei ans Handy schicken kann (nur auf diesem Handy gespeichert, verschlüsselt mit den übrigen Daten)
  const R = b64u(crypto.getRandomValues(new Uint8Array(32))), now = Date.now();
  D._xr = [...(D._xr || []).filter(x => now - x.at < 8 * 864e5), {r:R, at:now}].slice(-6); small.r = R;
  try{ S.noDirty = true; await save(); }finally{ S.noDirty = false; }
  const json = JSON.stringify(D, (k, v) => (k === '_p' || k === '_xr') ? undefined : v);
  const gz = await new Response(new Blob([te.encode(json)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  const aiv = crypto.getRandomValues(new Uint8Array(12)); small.aiv = b64u(aiv);
  const attach = b64big(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv:aiv, additionalData:te.encode(topic + '.d')}, key, gz))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:te.encode(topic)}, key, te.encode(JSON.stringify(small))));
  return {topic, msg: PAIR_REPLY + b64u(pub) + '.' + b64u(iv) + '.' + b64u(ct), attach};
}
async function xfRelay(x){
  if(x.attach.length > XF_MAX_RELAY) throw new Error('Deine Daten sind grösser, als der Übertragungsdienst erlaubt.');
  let r; try{ r = await fetch(PAIR_RELAY + x.topic + '?filename=d.txt&message=' + encodeURIComponent(x.msg), {method:'PUT', body:x.attach, credentials:'omit', referrerPolicy:'no-referrer'}); }
  catch(e){ throw new Error(netText(e)); }
  if(!r.ok) throw new Error(r.status === 413 ? 'Deine Daten sind grösser, als der Übertragungsdienst erlaubt.' : r.status === 429 ? 'Der Übertragungsdienst lässt gerade keine weiteren Sendungen zu.' : 'Der Übertragungsdienst hat abgelehnt (Fehler ' + r.status + ').');
}
var xfFileText = x => XF_HEAD + '\n' + JSON.stringify({t:x.topic, m:x.msg, a:x.attach});
async function xfShare(x){
  const name = 'Finanzen-zum-PC.txt', txt = xfFileText(x);
  if(typeof NATIVE !== 'undefined' && NATIVE && typeof nativeSave === 'function') return nativeSave(name, txt);
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], {type:'text/plain'})); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
}
function xfOffer(x, why){
  const q = $('#qrs'); if(!q) return;
  q.innerHTML = `<b>${esc(why)}</b><br>So geht es trotzdem: Übertragungsdatei an den PC schicken (z. B. Quick Share, E-Mail an dich selbst oder Google Drive)
    und am PC im offenen Fenster «Mit Handy anmelden» auf <b>«Datei vom Handy öffnen»</b> klicken. Die Datei lässt sich nur an diesem PC öffnen.
    <br><button class="btn pri wide" data-act="xfshare" style="margin-top:10px">Übertragungsdatei senden</button>`;
  S.xfLast = x;
}
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="xfshare"]'); if(!b || !S.xfLast) return; e.preventDefault(); e.stopPropagation();
  xfShare(S.xfLast).then(() => { const q = $('#qrs'); if(q) q.insertAdjacentHTML('beforeend', '<p class="small muted" style="margin-top:8px">Am PC jetzt «Datei vom Handy öffnen» wählen. Das Fenster dort muss noch offen sein.</p>'); }).catch(err => alert(netText(err))); }, true);
pairSendNow = async function(text){
  const s = () => $('#qrs'); const x = await xfBuild(text);
  try{ await xfRelay(x); }
  catch(err){ xfOffer(x, err.message || String(err)); return; }
  if(s()) s().innerHTML = 'Fertig – der PC ist in ein paar Sekunden verbunden (bis heute 23:59).<br><span class="small muted">Klappt es am PC nicht? </span><a class="link small" data-act="xfshare">Stattdessen als Datei senden</a>';
  S.xfLast = x; toastMsg('PC verbunden bis 23:59');
};

/* ---------- PC: QR-Code zeigen, auf Dienst ODER Datei warten ---------- */
async function xfOpen(kps, topic, msg, attText){
  const kp = kps.get(topic); if(!kp) throw new Error('Diese Datei gehört zu einem anderen Anmelde-Fenster. Bitte am Handy den Code in diesem Fenster neu scannen.');
  if(!String(msg || '').startsWith(PAIR_REPLY)) throw new Error('Das ist keine Übertragungsdatei der Finanzen-App.');
  const [ph, iv, ct] = msg.slice(PAIR_REPLY.length).split('.');
  const key = await pairKey(kp.privateKey, unb64u(ph), topic);
  let o; try{ o = JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64u(iv), additionalData:te.encode(topic)}, key, unb64u(ct)))); }
  catch(e){ throw new Error('Die Datei lässt sich nicht öffnen (falscher PC oder beschädigt).'); }
  if(!o.u) throw new Error('Die Datei ist unvollständig.');
  if(o.n){ nasJoinQr(o.n, o.u); return; }                             // Handy ist mit dem NAS verbunden: nur Einladung, keine Daten (98nas.js)
  const keepR = async () => { if(o.r && D){ D._xrPc = o.r; S.noDirty = true; try{ await save(); }finally{ S.noDirty = false; } } };
  if(o.c){ try{ await webGhLogin(o.c, o.u); await keepR(); return; }catch(err){ if(!o.a) throw err; } }
  const enc = typeof attText === 'function' ? await attText() : attText; if(!enc) throw new Error('Die Daten vom Handy fehlen. Bitte nochmals senden.');
  let data; try{ const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64u(o.aiv), additionalData:te.encode(topic + '.d')}, key, unb64u(String(enc).trim()));
    data = JSON.parse(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); }
  catch(e){ throw new Error('Die Daten vom Handy sind beschädigt oder unvollständig. Bitte nochmals senden.'); }
  await webDataLogin(data, o.u); await keepR();
}
webPairShow = async function(){
  try{ await bkLoadScript('vendor/qrcode.js'); }catch(e){ alert('Der QR-Code kann nicht erstellt werden: ' + netText(e)); return; }
  let stop = false, timer = null, fails = 0; const kps = new Map(), bad = new Set();          // alle Schlüssel dieses Fensters (Datei kann auch zu einem älteren Code gehören)
  const st = t => { const q = $('#qrs'); if(q) q.textContent = t; };
  const start = async () => {
    const kp = await crypto.subtle.generateKey({name:'ECDH', namedCurve:'P-256'}, false, ['deriveBits']);
    const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
    const topic = 'fa' + b64u(crypto.getRandomValues(new Uint8Array(21))); kps.set(topic, kp);
    const q = window.qrcode(0, 'M'); q.addData(pairUrl(PAIR_PREFIX + topic + '.' + b64u(pub))); q.make();
    const box = $('#pairqr'); if(!box) return; box.innerHTML = q.createSvgTag({cellSize:5, margin:4, scalable:true});
    st('Warte auf das Handy …'); const pc = $('#paircode'); if(pc) pc.textContent = await pairCode(pub);
    const t0 = Date.now();
    const poll = async () => {
      if(stop) return;
      if(Date.now() - t0 > 5 * 60 * 1000){ st('Neuer Code …'); return start(); }
      try{
        const r = await fetch(PAIR_RELAY + topic + '/json?poll=1&since=10m', {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'}); fails = 0;
        if(r.ok) for(const line of (await r.text()).split('\n')){
          let m; try{ m = JSON.parse(line); }catch(e){ continue; }
          if(m.event !== 'message' || !String(m.message || '').startsWith(PAIR_REPLY) || bad.has(m.id)) continue;
          try{
            st('Erkannt – lade deine Daten …'); stop = true; box.style.opacity = '.3';
            await xfOpen(kps, topic, m.message, async () => { const url = String(m.attachment?.url || ''); if(!url.startsWith(PAIR_RELAY + 'file/')) return null;
              try{ return await (await fetch(url, {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'})).text(); }catch(e){ throw new Error(netText(e)); } });
            return;
          }catch(err){ bad.add(m.id); stop = false; box.style.opacity = ''; st((err.message || String(err)) + ' – oder «Datei vom Handy öffnen».'); timer = setTimeout(poll, 2000); return; }
        }
      }catch(e){ if(++fails >= 2) st('Der Übertragungsdienst ist gerade nicht erreichbar. Du kannst trotzdem verbinden: am Handy scannen, dann «Übertragungsdatei senden» und hier «Datei vom Handy öffnen».'); }
      timer = setTimeout(poll, 2000);
    };
    poll();
  };
  dialog(`<h3>Mit Handy anmelden</h3>
    <p class="small muted" style="margin-top:-8px">In der Finanzen-App auf dem Handy: Menü → «PC verbinden» und die Kamera auf diesen Code halten (oder mit der gewöhnlichen Kamera scannen).</p>
    <div class="qrbox" id="pairqr"></div>
    <p class="small" style="text-align:center">Prüfzeichen: <b id="paircode" style="font-size:18px;letter-spacing:.15em">····</b><br><span class="muted">Das Handy zeigt beim Fingerabdruck dieselben Zeichen.</span></p>
    <p class="small" id="qrs" role="status">Code wird erstellt …</p>
    <div class="card" style="margin:10px 0;padding:12px 14px"><b class="small">Übertragungsdatei vom Handy?</b>
      <p class="small muted" style="margin:4px 0 8px">Falls das Handy meldet, dass der Dienst nicht erreichbar ist: Datei hier öffnen. Dieses Fenster bis dahin offen lassen.</p>
      <label class="btn" style="display:inline-block;cursor:pointer">Datei vom Handy öffnen<input type="file" id="xffile" accept=".txt,text/plain" style="display:none"></label></div>
    <p class="small muted">Danach bleibt dieser PC bis heute 23:59 verbunden.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button></div>`, () => {});
  $('#dlg').addEventListener('close', () => { stop = true; clearTimeout(timer); }, {once:true});
  $('#xffile')?.addEventListener('change', async ev => { const f = ev.target.files?.[0]; if(!f) return;
    try{ st('Öffne die Datei …'); const txt = await f.text(); const i = txt.indexOf('\n');
      if(txt.slice(0, i).trim() !== XF_HEAD) throw new Error('Das ist keine Übertragungsdatei der Finanzen-App.');
      const j = JSON.parse(txt.slice(i + 1)); stop = true; await xfOpen(kps, j.t, j.m, j.a); }
    catch(err){ const msg = err.message || String(err); stop = false; ev.target.value = ''; clearTimeout(timer); st(msg);
      start().then(() => st(msg + ' Es wird weiter auf das Handy gewartet.')).catch(() => {}); } });
  start().catch(e => st('Auf diesem PC geht die Anmeldung per QR-Code nicht: ' + netText(e)));
};

/* ---------- Rückweg: PC-Änderungen als Datei ans Handy ---------- */
var xfKeyOf = async r => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', te.encode('finanzen-zum-handy-v1|' + r)), 'AES-GCM', false, ['encrypt', 'decrypt']);
var xfIdOf = async r => b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode('id|' + r))).slice(0, 9));
async function xfBackFile(){
  if(!D?._xrPc) throw new Error('Für diesen PC fehlt der Rückweg-Schlüssel. Bitte am PC einmal neu «Mit Handy anmelden» (Version 1.99.9 oder neuer auf dem Handy).');
  const body = JSON.stringify({d: JSON.parse(JSON.stringify(D, (k, v) => (k === '_p' || k === '_xrPc' || k === '_xr') ? undefined : v)), b: D._pcb || null, ts: Date.now()});
  const gz = await new Response(new Blob([te.encode(body)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  const iv = crypto.getRandomValues(new Uint8Array(12)), key = await xfKeyOf(D._xrPc);
  const c = b64big(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:te.encode(XF_BACK)}, key, gz)));
  return XF_BACK + '\n' + JSON.stringify({i: await xfIdOf(D._xrPc), iv: b64u(iv), c});
}
async function xfBackOpen(txt){
  const i = txt.indexOf('\n'); if(txt.slice(0, i).trim() !== XF_BACK) throw new Error('Das ist keine Datei vom PC der Finanzen-App.');
  const j = JSON.parse(txt.slice(i + 1)); let hit = null;
  for(const x of (D._xr || [])) if(await xfIdOf(x.r) === j.i){ hit = x; break; }
  if(!hit) throw new Error('Diese Datei stammt von einem PC, der nicht mit diesem Handy angemeldet wurde (oder die Anmeldung ist älter als 8 Tage).');
  let o; try{ const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64u(j.iv), additionalData:te.encode(XF_BACK)}, await xfKeyOf(hit.r), unb64(j.c));
    o = JSON.parse(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); }
  catch(e){ throw new Error('Die Datei lässt sich nicht öffnen (beschädigt).'); }
  if(o?.d){ delete o.d._xrPc; delete o.d._xr; }
  const last = +localStorage.getItem(KEY + '.xrts.' + hit.r.slice(0, 8)) || 0;
  if(o.ts && o.ts <= last) throw new Error('Diese Datei wurde schon übernommen.');
  pcMergeIn(o); if(o.ts) localStorage.setItem(KEY + '.xrts.' + hit.r.slice(0, 8), String(o.ts));
}
// PC: im Fenster «Aufs Handy übertragen» zusätzlich «Als Datei ans Handy»
if(typeof pcSendShow === 'function') pcSendShow = (prev => async function(){ const r = await prev.apply(this, arguments);
  const acts = $('#dlg .acts'); if(acts && !$('#xfback')) acts.insertAdjacentHTML('beforebegin', `<div class="card" id="xfback" style="margin:10px 0;padding:12px 14px"><b class="small">Klappt es mit dem QR-Code nicht?</b>
    <p class="small muted" style="margin:4px 0 8px">Datei speichern, ans Handy schicken (Quick Share, E-Mail, Google Drive) und dort unter «PC verbinden» › «Datei vom PC öffnen» übernehmen.</p>
    <button class="btn" type="button" data-act="xfbackdl">Als Datei ans Handy</button></div>`);
  return r; })(pcSendShow);
document.addEventListener('click', async e => {
  const a = e.target.closest?.('[data-act="xfbackdl"],[data-act="xfbackok"]'); if(!a) return; e.preventDefault(); e.stopPropagation();
  if(a.dataset.act === 'xfbackok'){ D._pcb = sbSnap(D); localStorage.removeItem(PCD_KEY); S.noDirty = true; try{ await save(); }finally{ S.noDirty = false; } toastMsg('Als übertragen markiert'); $('#dlg').open && $('#dlg').close(); render(); return; }
  try{ const txt = await xfBackFile(); const el = document.createElement('a'); el.href = URL.createObjectURL(new Blob([txt], {type:'text/plain'})); el.download = 'Finanzen-zum-Handy.txt'; document.body.appendChild(el); el.click(); setTimeout(() => { URL.revokeObjectURL(el.href); el.remove(); }, 2000);
    const box = $('#xfback'); if(box) box.innerHTML = `<b class="small">Datei gespeichert: «Finanzen-zum-Handy.txt»</b><p class="small muted" style="margin:4px 0 8px">Ans Handy schicken und dort öffnen. Erst wenn das Handy sie übernommen hat, sind deine Änderungen gesichert.</p><button class="btn pri" type="button" data-act="xfbackok">Handy hat übernommen</button>`; }
  catch(err){ alert(err.message || String(err)); } }, true);
// Handy: «Datei vom PC öffnen» unter «PC verbinden»
if(typeof vPcVerbinden === 'function') vPcVerbinden = (prev => function(){ return prev.apply(this, arguments) + `<div class="card mt"><h3>Datei vom PC übernehmen</h3>
  <p class="small muted">Wenn der QR-Code nicht klappt: am PC «Aufs Handy übertragen» › «Als Datei ans Handy», die Datei hierher schicken und öffnen. Änderungen auf dem Handy bleiben erhalten.</p>
  <label class="btn" style="display:inline-block;cursor:pointer">Datei vom PC öffnen<input type="file" id="xfbackfile" style="display:none"></label><p class="small" id="xfbackst" role="status"></p></div>`; })(vPcVerbinden);
document.addEventListener('change', async e => { if(e.target?.id !== 'xfbackfile') return; const f = e.target.files?.[0]; if(!f) return; const st = $('#xfbackst');
  try{ if(st) st.textContent = 'Übernehme …'; await xfBackOpen(await f.text()); toastMsg('Änderungen vom PC übernommen'); const s2 = $('#xfbackst'); if(s2) s2.textContent = 'Fertig – die Änderungen vom PC sind übernommen.'; }
  catch(err){ const s2 = $('#xfbackst'); if(s2) s2.textContent = err.message || String(err); else alert(err.message || String(err)); } e.target.value = ''; }, true);

/* ---------- Alter Server-Modus: auf GitHub Pages und im Test gibt es keinen eigenen Server (sonst Fehler 404 bei jedem Start) ---------- */
if(typeof detectServer === 'function') detectServer = (prev => async function(){ if(/github\.io$|^127\.0\.0\.1$|^localhost$/.test(location.hostname)){ S.server = null; return; } return prev.apply(this, arguments); })(detectServer);

/* ---------- überall: keine rohen englischen Netzwerk-Fehler ---------- */
(() => { const RX = /(TypeError: )?(Failed to fetch|NetworkError when attempting to fetch resource\.?|Load failed)/g, DE = 'keine Verbindung zum Internet-Dienst (Netz prüfen oder später nochmals versuchen)';
  const fix = s => String(s).replace(RX, DE);
  const a0 = window.alert; window.alert = m => a0.call(window, fix(m));
  if(typeof toastMsg === 'function') toastMsg = (prev => function(m, ...r){ return prev.call(this, fix(m), ...r); })(toastMsg);
  try{ new MutationObserver(ms => { for(const m of ms) for(const n of (m.type === 'characterData' ? [m.target] : m.addedNodes)){
      if(n.nodeType === 3){ if(RX.test(n.textContent)){ RX.lastIndex = 0; n.textContent = fix(n.textContent); } RX.lastIndex = 0; }
      else if(n.nodeType === 1 && RX.test(n.textContent || '')){ RX.lastIndex = 0; const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT); let t; while((t = w.nextNode())) if(/Failed to fetch|NetworkError|Load failed/.test(t.textContent)) t.textContent = fix(t.textContent); } RX.lastIndex = 0; } })
    .observe(document.body, {childList:true, subtree:true, characterData:true}); }catch(e){}
})();
