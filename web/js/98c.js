/* =====================================================================
   98c. WEITERES HANDY VERBINDEN – DAUERHAFT, PER QR-CODE (1.73.0)
   • Neues Handy (frisch installiert): «Mit meinem anderen Handy verbinden» zeigt einen QR-Code
     mit einem Einmal-Schlüssel (ECDH P-256, nur im Arbeitsspeicher) und 4 Prüfzeichen.
   • Bisheriges Handy: Einstellungen › Geräte verbinden › «QR-Code am neuen Handy scannen»
     (oder mit der gewöhnlichen Kamera) → Fingerabdruck mit denselben Prüfzeichen.
   • Das bisherige Handy verschlüsselt den Zugang zum Geräte-Abgleich und deine Daten nur für
     genau dieses neue Handy (AES-256-GCM) und legt den Block kurz bei der Durchreiche ab –
     gleiches Verfahren wie beim PC, aber dauerhaft statt bis 23:59.
   • Das neue Handy legt sofort eine eigene PIN fest und öffnet danach mit dem eigenen Finger.
     Vorher wird nichts unverschlüsselt gespeichert.
   ===================================================================== */
var DEV_PREFIX = 'fq3.';
ICON.phone = svgI('<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>');
const devExtract = t => (String(t||'').match(/fq3\.fa[A-Za-z0-9_-]{24,40}\.[A-Za-z0-9_-]{80,100}/) || [null])[0];
const devInfo = new TextEncoder().encode('finanzen-handy-verbinden-v1');
async function devKey(priv, pubRaw, topic){
  const pub = await crypto.subtle.importKey('raw', pubRaw, {name:'ECDH', namedCurve:'P-256'}, false, []);
  const bits = await crypto.subtle.deriveBits({name:'ECDH', public:pub}, priv, 256);
  const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF', hash:'SHA-256', salt:new TextEncoder().encode(topic), info:devInfo}, hk, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
}
const relayGet = url => fetch(url, {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'});

/* ---------- Nichts unverschlüsselt speichern, bis die PIN steht ---------- */
save = (prev => function(){ if(S.devJoin && !CK) return SAVEQ; return prev.apply(this, arguments); })(save);
setPin = (prev => async function(pin){ const r = await prev(pin); if(S.devJoin){ S.devJoin = false; await save(); toastMsg('Fertig – dieses Handy ist verbunden'); } return r; })(setPin);

/* ---------- Neues Handy: QR-Code zeigen und warten ---------- */
async function devJoinShow(){
  try{ await bkLoadScript('vendor/qrcode.js'); }catch(e){ alert(e.message); return; }
  let stop = false, timer = null;
  const st = t => { const s = $('#qrs'); if(s) s.textContent = t; };
  const start = async () => {
    const kp = await crypto.subtle.generateKey({name:'ECDH', namedCurve:'P-256'}, false, ['deriveBits']);
    const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
    const topic = 'fa' + b64u(crypto.getRandomValues(new Uint8Array(21)));
    const q = window.qrcode(0, 'M'); q.addData(pairUrl(DEV_PREFIX + topic + '.' + b64u(pub))); q.make();
    const box = $('#pairqr'); if(!box) return; box.innerHTML = q.createSvgTag({cellSize:5, margin:4, scalable:true}); box.style.opacity = '';
    st('Warte auf dein bisheriges Handy …'); const pc = $('#paircode'); if(pc) pc.textContent = await pairCode(pub);
    const t0 = Date.now();
    const poll = async () => {
      if(stop) return;
      if(Date.now() - t0 > 5*60*1000){ st('Neuer Code …'); return start(); }
      try{
        const r = await relayGet(PAIR_RELAY + topic + '/json?poll=1&since=10m');
        if(r.ok) for(const line of (await r.text()).split('\n')){
          let m; try{ m = JSON.parse(line); }catch(e){ continue; }
          if(m.event !== 'message' || !String(m.message||'').startsWith(PAIR_REPLY)) continue;
          const [ph, iv, ct] = m.message.slice(PAIR_REPLY.length).split('.');
          let key, o;
          try{ key = await devKey(kp.privateKey, unb64u(ph), topic);
            o = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64u(iv), additionalData:new TextEncoder().encode(topic)}, key, unb64u(ct)))); }
          catch(e){ continue; }                                   // fremde oder kaputte Nachricht
          if(o.p !== 1) continue;
          stop = true; box.style.opacity = '.3'; st('Erkannt – lade deine Daten …');
          try{ await devJoinApply(o, m, key, topic); }catch(err){ st(err.message || String(err)); }
          return;
        }
      }catch(e){ st('Keine Verbindung – versuche es weiter …'); }
      timer = setTimeout(poll, 2000);
    };
    poll();
  };
  dialog(`<h3>${ICON.phone||''} Mit meinem anderen Handy verbinden</h3>
    <p class="small muted" style="margin-top:-8px">Auf deinem <b>bisherigen</b> Handy: Menü › Einstellungen › <b>Geräte verbinden</b> › «QR-Code am neuen Handy scannen» – oder einfach mit der Kamera scannen.</p>
    <div class="qrbox" id="pairqr"></div>
    <p class="small" style="text-align:center">Prüfzeichen: <b id="paircode" style="font-size:18px;letter-spacing:.15em">····</b><br><span class="muted">Dein bisheriges Handy zeigt beim Fingerabdruck dieselben Zeichen.</span></p>
    <p class="small" id="qrs">Code wird erstellt …</p>
    <p class="small muted">Danach bleiben beide Handys dauerhaft verbunden. Dieses Handy bekommt eine eigene PIN und öffnet mit deinem Finger.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button></div>`, ()=>{});
  $('#dlg').addEventListener('close', ()=>{ stop = true; clearTimeout(timer); }, {once:true});
  start().catch(e => st('Auf diesem Handy geht das Verbinden per QR-Code nicht: ' + (e.message||e)));
}
async function devJoinApply(o, m, key, topic){
  let data = null, code = null, rev = null;
  if(o.c){ try{ const g = ghParse(o.c); await ghCheckRepo(g.r, g.t); const rem = await ghRead(g, await ghKey(g.k)); if(rem.sha){ data = rem.data; rev = rem.rev; code = o.c; } }catch(e){} }
  if(!data && o.a){
    const url = String(m.attachment?.url||''); if(!url.startsWith(PAIR_RELAY + 'file/')) throw new Error('Die Daten vom anderen Handy fehlen. Bitte nochmals scannen.');
    const enc = await (await relayGet(url)).text();
    const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64u(o.aiv), additionalData:new TextEncoder().encode(topic + '.d')}, key, unb64u(enc.trim()));
    data = JSON.parse(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
    if(o.c && !code) code = o.c;                                  // Abgleich gerade nicht erreichbar: Daten vom Handy, Abgleich holt später nach
  }
  if(!data) throw new Error('Es kamen keine Daten an. Bitte nochmals scannen.');
  S.devJoin = true; D = migrate(data); SYNCCODE = code; D.sync = code ? {rev, at:new Date().toISOString(), dirty:false} : null;
  $('#dlg').open && $('#dlg').close(); S.locked = false; S.view = 'start'; render();
  if(!code) toastAct('Verbunden – ohne Geräte-Abgleich: Buchungen kommen über Wallet, Budget-Änderungen nicht.', 'OK', ()=>{}, 12000);
  setTimeout(()=>pinDialog('set'), 300);
}
// Solange die PIN fehlt: deutlicher Hinweis statt stiller unverschlüsselter Daten
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(S.devJoin && !CK && D && !S.locked) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="card" style="border:2px solid var(--acc)"><b>Noch ein Schritt: PIN festlegen</b><p class="small muted" style="margin:4px 0 8px">Erst danach werden deine Daten auf diesem Handy gespeichert – verschlüsselt. Danach öffnest du die App mit dem Finger.</p><button class="btn pri" data-act="devpin">PIN festlegen</button></div>`); }catch(e){}
  return r; })(render);
renderWelcome = (prev => function(){ prev();
  if(!NATIVE) return;
  document.querySelectorAll('#main .welcome .card').forEach(c => { if(c.querySelector('[data-act="ghjoin"]')) c.remove(); });
  $('#main .welcome h2')?.insertAdjacentHTML('afterend', `<div class="card"><h3>Schon auf einem anderen Handy?</h3><p class="small muted">Verbinde dieses Handy mit deinem bisherigen – per QR-Code, ohne Konto und ohne Code abtippen. Danach sind beide immer auf dem gleichen Stand.</p><button class="btn pri wide" data-act="devjoin" style="font-size:16px;padding:14px">Mit meinem anderen Handy verbinden</button></div>`);
})(renderWelcome);

/* ---------- Bisheriges Handy: scannen, bestätigen, senden ---------- */
async function devAuthorize(code){
  const sub = `Auf dem neuen Handy muss «${code}» stehen. Nur bestätigen, wenn das neue Handy dir gehört und gerade vor dir liegt.`;
  if(NATIVE && bioOn()){ const r = await bioPlug().unlock({data: localStorage.getItem(BIO_KEY), title: 'Neues Handy dauerhaft verbinden', subtitle: sub}); return bioDec(r.secret); }
  if(!confirm('Neues Handy dauerhaft verbinden?\n\n' + sub)) throw Object.assign(new Error('Abgebrochen.'), {code:'CANCELED'});
  return null;
}
async function devSendNow(pl){
  const [topic, pubS] = pl.slice(DEV_PREFIX.length).split('.');
  if(!pairTopicOk(topic || '') || !pubS) throw new Error('Das ist kein Code der Finanzen-App.');
  const newPub = unb64u(pubS); if(newPub.length !== 65) throw new Error('Das ist kein Code der Finanzen-App.');
  const kp = await crypto.subtle.generateKey({name:'ECDH', namedCurve:'P-256'}, false, ['deriveBits']);
  const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
  const key = await devKey(kp.privateKey, newPub, topic), iv = crypto.getRandomValues(new Uint8Array(12));
  const small = {p:1}; if(ghOn()) small.c = SYNCCODE;
  const json = JSON.stringify(D, (k,v) => (k === '_p' || k === '_xr' || k === '_xrPc') ? undefined : v);
  const gz = await new Response(new Blob([te.encode(json)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
  const aiv = crypto.getRandomValues(new Uint8Array(12));
  const attach = b64big(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv:aiv, additionalData:new TextEncoder().encode(topic + '.d')}, key, gz))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  small.a = 1; small.aiv = b64u(aiv);
  const ct = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:new TextEncoder().encode(topic)}, key, new TextEncoder().encode(JSON.stringify(small))));
  const msg = PAIR_REPLY + b64u(pub) + '.' + b64u(iv) + '.' + b64u(ct);
  const r = await fetch(PAIR_RELAY + topic + '?filename=d.txt&message=' + encodeURIComponent(msg), {method:'PUT', body: attach, credentials:'omit', referrerPolicy:'no-referrer'});
  if(!r.ok) throw new Error('Senden fehlgeschlagen (' + r.status + '). Bitte auf dem neuen Handy einen neuen Code anzeigen und nochmals scannen.');
  const s = $('#qrs'); if(s) s.innerHTML = 'Fertig – das neue Handy ist in ein paar Sekunden verbunden. Dort jetzt eine eigene PIN festlegen.' + (ghOn() ? '' : '<br><span class="muted">Ohne Geräte-Abgleich bekommt es eine Kopie: Buchungen kommen über Wallet auf beide Handys, Budget-Änderungen nicht. Für alles: Einstellungen › Daten &amp; Sicherheit › Geräte-Abgleich.</span>');
  toastMsg('Neues Handy verbunden');
}
async function devSend(pl){
  const st = t => { const s = $('#qrs'); if(s) s.textContent = t; };
  try{ st('Bitte mit dem Fingerabdruck bestätigen …'); await devAuthorize(await pairCode(unb64u(pl.split('.')[2]))); st('Verbinde …'); await devSendNow(pl); }
  catch(err){ st(err?.code === 'CANCELED' ? 'Abgebrochen – das neue Handy wurde nicht verbunden.' : (err.message || String(err))); }
}
function devDialog(t){ if($('#dlg').open) $('#dlg').close(); dialog(`<h3>${ICON.phone||''} Neues Handy verbinden</h3><p class="small" id="qrs">${esc(t||'')}</p><div class="acts"><button class="btn" data-dlg="cancel">Schliessen</button></div>`, ()=>{}); }
async function devScan(){
  if(!navigator.mediaDevices?.getUserMedia){ alert('Die Kamera ist hier nicht verfügbar.'); return; }
  try{ await bkLoadScript('vendor/jsQR.js'); }catch(e){ alert(e.message); return; }
  dialog(`<h3>${ICON.phone||''} Neues Handy verbinden</h3>
    <p class="small muted" style="margin-top:-8px">Auf dem neuen Handy die Finanzen-App öffnen, «Mit meinem anderen Handy verbinden» tippen und die Kamera auf den Code halten.</p>
    <video id="qrv" playsinline muted style="width:100%;border-radius:12px;background:#000;max-height:50vh"></video>
    <p class="small" id="qrs">Kamera wird gestartet …</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button></div>`, ()=>{});
  let stream = null, stop = false; const end = () => { stop = true; stream?.getTracks().forEach(t=>t.stop()); };
  $('#dlg').addEventListener('close', end, {once:true});
  try{ stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}, width:{ideal:1280}}, audio:false}); }
  catch(e){ $('#qrs').textContent = 'Die App darf die Kamera nicht verwenden. In den Android-Einstellungen › Apps › Finanzen › Berechtigungen die Kamera erlauben.'; return; }
  const v = $('#qrv'); v.srcObject = stream; await v.play().catch(()=>{}); $('#qrs').textContent = 'Suche QR-Code …';
  const c = document.createElement('canvas'), g = c.getContext('2d', {willReadFrequently:true});
  const tick = async () => { if(stop) return;
    if(v.videoWidth){ c.width = v.videoWidth; c.height = v.videoHeight; g.drawImage(v, 0, 0);
      const r = window.jsQR(g.getImageData(0,0,c.width,c.height).data, c.width, c.height, {inversionAttempts:'attemptBoth'});
      const p3 = devExtract(r?.data); if(p3){ end(); await devSend(p3); return; }
      const p2 = pairExtract(r?.data); if(p2){ end(); await phonePairSend(p2); return; } }
    requestAnimationFrame(tick); };
  tick();
}
// Link aus der gewöhnlichen Kamera: finanzen://verbinden?d=fq3…
var DEV_SEEN = new Set();
pairFromLink = (prev => async function(url){
  const p3 = devExtract(url ? decodeURIComponent(url) : ''); if(!p3) return prev.apply(this, arguments);
  if(DEV_SEEN.has(p3)) return; DEV_SEEN.add(p3);
  if(S.locked && NATIVE && bioOn()){                              // ein Fingerabdruck: entsperren UND verbinden
    S.bioTried = true; render(); devDialog('Bitte mit dem Fingerabdruck bestätigen …');
    try{ const pin = await devAuthorize(await pairCode(unb64u(p3.split('.')[2])));
      $('#qrs') && ($('#qrs').textContent = 'Entschlüssle …'); await unlock(pin); render(); devDialog('Verbinde …'); await devSendNow(p3); }
    catch(err){ if(!$('#dlg').open) devDialog(); $('#qrs').textContent = err?.code === 'CANCELED' ? 'Abgebrochen – das neue Handy wurde nicht verbunden.' : (err.message || String(err)); }
    return; }
  if(S.locked || !D){ S.devLater = p3; return; }
  devDialog(); await devSend(p3);
})(pairFromLink);
unlock = (prev => async function(pin){ await prev(pin); const p = S.devLater; if(p){ S.devLater = null; DEV_SEEN.delete(p); setTimeout(()=>pairFromLink(p), 600); } })(unlock);

/* ---------- Handy-Browser: Code wurde mit der gewöhnlichen Kamera geöffnet ---------- */
var DEV_HASH = !NATIVE ? devExtract(location.hash) : null;
if(DEV_HASH){
  const android = /Android/i.test(navigator.userAgent), intent = `intent://verbinden?d=${encodeURIComponent(DEV_HASH)}#Intent;scheme=finanzen;package=ch.nivaram.finanzen;end`;
  render = (prev => function(){
    $('#nav1') && ($('#nav1').innerHTML = ''); $('#nav2') && ($('#nav2').innerHTML = ''); $('#fab')?.classList.add('hide');
    $('#main').innerHTML = `<div class="welcome"><h2>Neues Handy verbinden</h2>
      ${android ? `<p class="muted">Tippe auf den Knopf. Die Finanzen-App öffnet sich und fragt nach deinem Fingerabdruck.</p>
      <a class="btn pri wide" href="${esc(intent)}" style="display:block;text-align:center;font-size:17px;padding:16px">In der Finanzen-App öffnen</a>`
      : `<p class="muted">Diesen QR-Code bitte mit dem Handy scannen, auf dem die Finanzen-App schon eingerichtet ist.</p>`}</div>`;
  })(render);
  if(android) setTimeout(()=>{ try{ location.href = intent; }catch(e){} }, 300);
}

/* ---------- Einstellungen: «Geräte verbinden» ---------- */
TITLES.pcverbinden = 'Geräte verbinden';
vPcVerbinden = (prev => function(){ return `<div class="card"><h3>Weiteres Handy verbinden</h3>
    <ol class="small" style="padding-left:18px;margin:6px 0 14px;line-height:1.7">
      <li>Auf dem neuen Handy die Finanzen-App installieren und öffnen.</li>
      <li>Dort <b>«Mit meinem anderen Handy verbinden»</b> tippen – ein QR-Code erscheint.</li>
      <li>Hier unten tippen, die Kamera auf den Code halten und mit dem Finger bestätigen.</li>
    </ol>
    <button class="btn pri wide" data-act="devscan" style="font-size:17px;padding:16px">QR-Code am neuen Handy scannen</button>
    <p class="small muted" style="margin-top:12px">Beide Handys bleiben dauerhaft verbunden. Jedes hat seine eigene PIN und öffnet mit deinem Finger. ${ghOn() ? 'Änderungen sind innert Sekunden auf beiden.' : '<b>Tipp:</b> Mit dem Geräte-Abgleich (Daten &amp; Sicherheit) sind auch Budget-Änderungen auf beiden Handys gleich – sonst nur die Buchungen aus Wallet.'}</p></div>` + prev(); })(vPcVerbinden);
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ document.querySelectorAll('[data-go="pcverbinden"]').forEach(a=>{ const w = document.createTreeWalker(a, NodeFilter.SHOW_TEXT); let n; while((n = w.nextNode())) if(n.nodeValue.includes('PC verbinden')) n.nodeValue = n.nodeValue.replace('PC verbinden', 'Geräte verbinden'); }); }catch(e){}
  return r; })(render);
window.addEventListener('click', e=>{ const a = e.target.closest?.('[data-act="devscan"],[data-act="devjoin"],[data-act="devpin"]'); if(!a) return;
  e.stopPropagation(); e.preventDefault(); const k = a.dataset.act;
  if(k==='devscan') devScan(); else if(k==='devjoin') devJoinShow(); else pinDialog('set'); }, true);
