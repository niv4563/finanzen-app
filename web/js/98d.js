/* =====================================================================
   98d. NICHTS GEHT MEHR VERLOREN (1.74.0)
   Problem bisher: Ohne Geräte-Abgleich blieben Änderungen am PC nur bis 23:59 und wurden
   danach gelöscht – still. Neu:
   • PC merkt sich, was seit der Anmeldung geändert wurde, und zeigt es deutlich an.
   • «Aufs Handy übertragen»: PC zeigt QR-Code, Handy scannt, PC zeigt die Prüfzeichen des Handys,
     ein Klick – das Handy übernimmt die PC-Änderungen im Drei-Wege-Abgleich (Änderungen auf dem
     Handy seit der Anmeldung bleiben erhalten). Verschlüsselt nur für genau dieses Handy.
   • Warnung ab 22:00 und beim Schliessen des Fensters.
   • Nach Mitternacht wird nichts Ungesichertes mehr gelöscht: Der PC zeigt nur noch
     «Aufs Handy übertragen» oder «Verwerfen» (höchstens 7 Tage, dann gelöscht).
   • Geräte-Abgleich einrichten: Schritt-für-Schritt-Anleitung im Fenster.
   ===================================================================== */
var PCD_KEY = KEY + '.pcdirty', PC_PREFIX = 'fq4.';
const pcInfo = new TextEncoder().encode('finanzen-pc-zurueck-v1');
const pcExtract = t => (String(t||'').match(/fq4\.fa[A-Za-z0-9_-]{24,40}\.[A-Za-z0-9_-]{80,100}/) || [null])[0];
SYNC_SKIP.add('_pcb'); SB_SKIP.add('_pcb');
async function pcKey(priv, pubRaw, topic){
  const pub = await crypto.subtle.importKey('raw', pubRaw, {name:'ECDH', namedCurve:'P-256'}, false, []);
  const bits = await crypto.subtle.deriveBits({name:'ECDH', public:pub}, priv, 256);
  const hk = await crypto.subtle.importKey('raw', bits, 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'HKDF', hash:'SHA-256', salt:new TextEncoder().encode(topic), info:pcInfo}, hk, {name:'AES-GCM', length:256}, false, ['encrypt','decrypt']);
}
const pcDayMode = () => !NATIVE && !!localStorage.getItem(DAY_KEY);
const pcDirty = () => !!localStorage.getItem(PCD_KEY);
const pcNeedsSend = () => pcDayMode() && pcDirty() && !ghOn() && !(typeof pcSolo === 'function' && pcSolo()) && !(typeof nasOn === 'function' && nasOn());   // mit NAS ist alles schon gemeinsam gespeichert
var pcRelayMsgs = async topic => { const r = await fetch(PAIR_RELAY + topic + '/json?poll=1&since=15m', {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'});
  if(!r.ok) return []; return (await r.text()).split('\n').map(l=>{ try{ return JSON.parse(l); }catch(e){ return null; } }).filter(m=>m?.event==='message'); };

/* ---------- PC: Änderungen erkennen ---------- */
['pointerdown','keydown','input','change'].forEach(ev=>document.addEventListener(ev, ()=>{ S.uAct = Date.now(); }, {capture:true, passive:true}));
save = (prev => function(){
  try{ if(pcDayMode() && D && !S.noDirty && !S.pcRescue && S.uAct > (S.pcLoginAt||0) && Date.now() - S.uAct < 4000) localStorage.setItem(PCD_KEY, new Date().toISOString()); }catch(e){}
  return prev.apply(this, arguments); })(save);
webDataLogin = (prev => async function(){ localStorage.removeItem(PCD_KEY); await prev.apply(this, arguments); if(D){ D._pcb = sbSnap(D); S.noDirty = true; await save(); S.noDirty = false; } S.pcLoginAt = Date.now(); localStorage.removeItem(PCD_KEY); })(webDataLogin);
webGhLogin = (prev => async function(){ localStorage.removeItem(PCD_KEY); await prev.apply(this, arguments); if(D){ D._pcb = sbSnap(D); S.noDirty = true; await save(); S.noDirty = false; } S.pcLoginAt = Date.now(); localStorage.removeItem(PCD_KEY); })(webGhLogin);

/* ---------- PC: Hinweis, Warnungen ---------- */
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{
    if(S.pcRescue && D){ pcRescueRender(); return r; }
    if(!NATIVE && D && !S.locked){
      if(pcNeedsSend()) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="card pcwarn"><span class="sp"><b>Änderungen nur auf diesem PC</b><br><span class="small">Noch nicht auf dem Handy gesichert. Übertrage sie, bevor du aufhörst.</span></span><button class="btn pri" data-act="pcsend">Aufs Handy übertragen</button></div>`);
      else if(ghOn() && D.sync?.err) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="card pcwarn"><span class="sp"><b>Noch nicht gespeichert</b><br><span class="small">Der Geräte-Abgleich klappt gerade nicht (${esc(String(D.sync.err).slice(0,80))}).</span></span><button class="btn" data-act="syncnow">Nochmals versuchen</button></div>`);
    } }catch(e){}
  return r; })(render);
window.addEventListener('beforeunload', e=>{ if(pcNeedsSend() && D){ e.preventDefault(); e.returnValue = 'Deine Änderungen sind noch nicht auf dem Handy.'; return e.returnValue; } });
if(!NATIVE) setInterval(()=>{ try{
  if(!pcNeedsSend() || !D || S.locked) return; const n = new Date(), k = n.toISOString().slice(0,10);
  if(n.getHours() >= 22 && S.pcWarned !== k){ S.pcWarned = k; toastAct('Deine PC-Änderungen sind noch nicht auf dem Handy.', 'Jetzt übertragen', ()=>pcSendShow(), 20000); }
}catch(e){} }, 60000);

/* ---------- PC: nach Mitternacht nichts Ungesichertes löschen ---------- */
dayEndNow = (prev => function(){
  if(NATIVE || S.pcRescue) return;
  const raw = localStorage.getItem(DAY_KEY); if(!raw) return prev();
  let o = null; try{ o = JSON.parse(raw); }catch(e){}
  if(o?.until && new Date(o.until) > new Date()) return prev();
  const at = localStorage.getItem(PCD_KEY);
  if(at && o?.p && Date.now() - new Date(at) < 7*864e5 && localStorage.getItem(ENC_KEY)){
    S.pcRescue = true; (async()=>{ try{ if(!CK) await unlock(o.p); render(); }catch(e){ S.pcRescue = false; localStorage.removeItem(PCD_KEY); prev(); } })(); return;
  }
  localStorage.removeItem(PCD_KEY); return prev();
})(dayEndNow);
function pcRescueRender(){
  $('#nav1') && ($('#nav1').innerHTML = ''); $('#nav2') && ($('#nav2').innerHTML = ''); $('#fab')?.classList.add('hide');
  const at = localStorage.getItem(PCD_KEY);
  $('#main').innerHTML = `<div class="welcome"><h2>Deine PC-Änderungen sind noch da</h2>
    <p class="muted">Du hast am ${at ? dShort(at.slice(0,10)) : 'PC'} Änderungen gemacht, die noch nicht auf dem Handy sind. Damit nichts verloren geht, sind sie hier noch verschlüsselt gespeichert.</p>
    <div class="card"><button class="btn pri wide" data-act="pcsend" style="font-size:17px;padding:16px">Aufs Handy übertragen</button>
    <p class="small muted" style="margin:10px 0 0">Danach wird die Kopie auf diesem PC gelöscht. Ohne Übertragen wird sie nach 7 Tagen gelöscht.</p></div>
    <p><a class="link small" data-act="pcdiscard">Änderungen verwerfen und abmelden</a></p></div>`;
}
lock = (prev => function(){ prev(); if(S.pcRescue){ setTimeout(()=>{ S.pcRescue = false; dayEndNow(); }, 100); } })(lock);
function pcWipe(){ localStorage.removeItem(PCD_KEY); S.pcRescue = false; const o = localStorage.getItem(DAY_KEY); if(o){ try{ const j = JSON.parse(o); j.until = new Date(0).toISOString(); localStorage.setItem(DAY_KEY, JSON.stringify(j)); }catch(e){} } dayEndNow(); }

/* ---------- PC: aufs Handy übertragen ---------- */
async function pcSendShow(){
  try{ await bkLoadScript('vendor/qrcode.js'); }catch(e){ alert(e.message); return; }
  let stop = false, timer = null;
  const st = t => { const s = $('#qrs'); if(s) s.innerHTML = t; };
  const start = async () => {
    const kp = await crypto.subtle.generateKey({name:'ECDH', namedCurve:'P-256'}, false, ['deriveBits']);
    const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
    const topic = 'fa' + b64u(crypto.getRandomValues(new Uint8Array(21)));
    const q = window.qrcode(0, 'M'); q.addData(pairUrl(PC_PREFIX + topic + '.' + b64u(pub))); q.make();
    const box = $('#pairqr'); if(!box) return; box.innerHTML = q.createSvgTag({cellSize:5, margin:4, scalable:true}); box.style.opacity = '';
    st('Warte auf das Handy …'); const t0 = Date.now();
    const poll = async () => {
      if(stop) return;
      if(Date.now() - t0 > 5*60*1000){ st('Neuer Code …'); return start(); }
      try{
        for(const m of await pcRelayMsgs(topic)){
          const s = String(m.message||''); if(!s.startsWith('fq4a.')) continue;
          const phPub = unb64u(s.slice(5)); if(phPub.length !== 65) continue;
          stop = true; box.style.opacity = '.3'; const code = await pairCode(phPub);
          st(`Das Handy meldet sich mit den Prüfzeichen <b style="font-size:18px;letter-spacing:.15em">${code}</b>.<br>Stehen auf deinem Handy dieselben Zeichen?<div class="row" style="gap:8px;margin-top:8px"><button class="btn pri" type="button" id="pcok">Ja – senden</button><button class="btn" type="button" id="pcno">Nein</button></div>`);
          $('#pcno').onclick = () => { st('Abgebrochen – nichts gesendet.'); };
          $('#pcok').onclick = async () => {
            try{ st('Sende verschlüsselt …');
              const key = await pcKey(kp.privateKey, phPub, topic), iv = crypto.getRandomValues(new Uint8Array(12));
              const body = JSON.stringify({d: JSON.parse(JSON.stringify(D, (k,v) => (k === '_p' || k === '_xr' || k === '_xrPc') ? undefined : v)), b: D._pcb || null});
              const gz = await new Response(new Blob([te.encode(body)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer();
              const ct = b64big(new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv, additionalData:new TextEncoder().encode(topic + '.d')}, key, gz))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
              const r = await fetch(PAIR_RELAY + topic + '?filename=d.txt&message=' + encodeURIComponent('fq4d.' + b64u(iv)), {method:'PUT', body: ct, credentials:'omit', referrerPolicy:'no-referrer'});
              if(!r.ok) throw new Error('Senden fehlgeschlagen (' + r.status + ').');
              st('Gesendet – warte auf die Bestätigung des Handys …');
              const t1 = Date.now();
              const ack = async () => {
                if(Date.now() - t1 > 3*60*1000){ st('Keine Bestätigung vom Handy. Bitte nochmals versuchen.'); return; }
                const ok = (await pcRelayMsgs(topic).catch(()=>[])).some(m => String(m.message||'') === 'fq4k.' + code);
                if(!ok){ timer = setTimeout(ack, 2000); return; }
                D._pcb = sbSnap(D); localStorage.removeItem(PCD_KEY); S.noDirty = true; await save(); S.noDirty = false;
                st('<b>Fertig – deine Änderungen sind auf dem Handy.</b>'); toastMsg('Aufs Handy übertragen');
                if(S.pcRescue) setTimeout(()=>{ $('#dlg').open && $('#dlg').close(); pcWipe(); }, 1500); else setTimeout(()=>{ $('#dlg').open && $('#dlg').close(); render(); }, 1500);
              };
              ack();
            }catch(err){ st(esc(err.message || String(err))); }
          };
          return;
        }
      }catch(e){ st('Keine Verbindung – versuche es weiter …'); }
      timer = setTimeout(poll, 2000);
    };
    poll();
  };
  dialog(`<h3>Aufs Handy übertragen</h3>
    <p class="small muted" style="margin-top:-8px">Auf dem Handy: Menü › Einstellungen › <b>Geräte verbinden</b> › «QR-Code scannen» – oder mit der Kamera scannen. Das Handy übernimmt deine Änderungen vom PC; was du in der Zwischenzeit auf dem Handy geändert hast, bleibt.</p>
    <div class="qrbox" id="pairqr"></div><p class="small" id="qrs">Code wird erstellt …</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Schliessen</button></div>`, ()=>{});
  $('#dlg').addEventListener('close', ()=>{ stop = true; clearTimeout(timer); }, {once:true});
  start().catch(e => st('Geht auf diesem PC nicht: ' + esc(e.message||String(e))));
}

/* ---------- Handy: Änderungen vom PC empfangen ---------- */
async function pcReceive(pl){
  const st = t => { const s = $('#qrs'); if(s) s.innerHTML = t; };
  try{
    const [topic, pubS] = pl.slice(PC_PREFIX.length).split('.'); const pcPub = unb64u(pubS);
    if(!pairTopicOk(topic||'') || pcPub.length !== 65) throw new Error('Das ist kein Code der Finanzen-App.');
    const kp = await crypto.subtle.generateKey({name:'ECDH', namedCurve:'P-256'}, false, ['deriveBits']);
    const pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)), code = await pairCode(pub);
    st('Bitte mit dem Fingerabdruck bestätigen …');
    const sub = `Am PC erscheint gleich «${code}». Nur bestätigen, wenn du gerade selbst «Aufs Handy übertragen» geöffnet hast.`;
    if(NATIVE && bioOn()) await bioPlug().unlock({data: localStorage.getItem(BIO_KEY), title: 'Änderungen vom PC übernehmen', subtitle: sub});
    else if(!confirm('Änderungen vom PC übernehmen?\n\n' + sub)) throw Object.assign(new Error('Abgebrochen.'), {code:'CANCELED'});
    const r0 = await fetch(PAIR_RELAY + topic, {method:'POST', body: 'fq4a.' + b64u(pub), credentials:'omit', referrerPolicy:'no-referrer'});
    if(!r0.ok) throw new Error('Keine Verbindung (' + r0.status + ').');
    st(`Am PC stehen jetzt die Prüfzeichen <b style="font-size:18px;letter-spacing:.15em">${code}</b>. Dort «Ja – senden» klicken …`);
    const key = await pcKey(kp.privateKey, pcPub, topic), t0 = Date.now();
    while(Date.now() - t0 < 5*60*1000){
      if(!$('#dlg').open) return;
      const m = (await pcRelayMsgs(topic).catch(()=>[])).find(x => String(x.message||'').startsWith('fq4d.'));
      if(m){
        const url = String(m.attachment?.url||''); if(!url.startsWith(PAIR_RELAY + 'file/')) throw new Error('Die Daten vom PC fehlen. Bitte nochmals versuchen.');
        st('Übernehme …');
        const enc = await (await fetch(url, {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'})).text();
        const raw = await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64u(String(m.message).slice(5)), additionalData:new TextEncoder().encode(topic + '.d')}, key, unb64u(enc.trim()));
        const o = JSON.parse(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
        pcMergeIn(o);
        await fetch(PAIR_RELAY + topic, {method:'POST', body: 'fq4k.' + code, credentials:'omit', referrerPolicy:'no-referrer'}).catch(()=>{});
        st('<b>Fertig – die Änderungen vom PC sind übernommen.</b>'); toastMsg('Änderungen vom PC übernommen');
        setTimeout(()=>{ $('#dlg').open && $('#dlg').close(); }, 1800); return;
      }
      await new Promise(r=>setTimeout(r, 2000));
    }
    st('Der PC hat nichts gesendet. Bitte nochmals versuchen.');
  }catch(err){ st(err?.code==='CANCELED' ? 'Abgebrochen – nichts übernommen.' : esc(err.message || String(err))); }
}
function pcMergeIn(o){
  if(!o?.d) throw new Error('Keine Daten erhalten.');
  const remote = migrate(o.d); delete remote._pcb;
  const keep = D._sb;
  if(o.b?.b) D._sb = o.b;                                         // gemeinsamer Stand = was der PC bei der Anmeldung bekam
  const out = mergeData(D, remote);
  out._sb = keep; if(!keep) delete out._sb; delete out._pcb;
  D = out; calc(); save(); render();
}
// Scannen: vorhandener Scanner (Geräte verbinden) erkennt auch den PC-Code
devScan = (prev => async function(){
  await prev.apply(this, arguments);
  // jsQR ist jetzt geladen: Ergebnis zusätzlich auf den PC-Code prüfen
  if(!window.jsQR || window.jsQR._pc) return; const j = window.jsQR;
  window.jsQR = Object.assign(function(...a){ const r = j(...a); const p4 = pcExtract(r?.data);
    if(p4 && !S.pcSeen?.has(p4)){ (S.pcSeen ??= new Set()).add(p4); setTimeout(()=>{ document.querySelector('#qrv')?.srcObject?.getTracks().forEach(t=>t.stop()); pcScanDialog(); pcReceive(p4); }, 0); return null; }
    return r; }, {_pc:1});
})(devScan);
function pcScanDialog(){ if($('#dlg').open) $('#dlg').close(); dialog(`<h3>Änderungen vom PC übernehmen</h3><p class="small" id="qrs"></p><div class="acts"><button class="btn" data-dlg="cancel">Schliessen</button></div>`, ()=>{}); }
pairFromLink = (prev => async function(url){
  const p4 = pcExtract(url ? decodeURIComponent(url) : ''); if(!p4) return prev.apply(this, arguments);
  if((S.pcSeen ??= new Set()).has(p4)) return; S.pcSeen.add(p4);
  if(S.locked){ S.pcLater = p4; if(NATIVE && bioOn()) { S.bioTried = false; render(); } return; }
  pcScanDialog(); await pcReceive(p4);
})(pairFromLink);
unlock = (prev => async function(pin){ await prev(pin); const p = S.pcLater; if(p && NATIVE){ S.pcLater = null; S.pcSeen?.delete(p); setTimeout(()=>pairFromLink(p), 600); } })(unlock);
// Handy-Browser (Kamera): Code im Link → App öffnen
var PC_HASH = !NATIVE ? pcExtract(location.hash) : null;
if(PC_HASH){
  const android = /Android/i.test(navigator.userAgent), intent = `intent://verbinden?d=${encodeURIComponent(PC_HASH)}#Intent;scheme=finanzen;package=ch.nivaram.finanzen;end`;
  render = (prev => function(){
    $('#nav1') && ($('#nav1').innerHTML = ''); $('#nav2') && ($('#nav2').innerHTML = ''); $('#fab')?.classList.add('hide');
    $('#main').innerHTML = `<div class="welcome"><h2>Änderungen vom PC übernehmen</h2>${android ? `<a class="btn pri wide" href="${esc(intent)}" style="display:block;text-align:center;font-size:17px;padding:16px">In der Finanzen-App öffnen</a>` : `<p class="muted">Diesen QR-Code mit dem Handy scannen, auf dem die Finanzen-App eingerichtet ist.</p>`}</div>`;
  })(render);
  if(android) setTimeout(()=>{ try{ location.href = intent; }catch(e){} }, 300);
}
vPcVerbinden = (prev => function(){ return prev().replace('QR-Code am neuen Handy scannen', 'QR-Code scannen (neues Handy oder PC)')
  .replace('<h3>Weiteres Handy verbinden</h3>', '<h3>Weiteres Handy verbinden · Änderungen vom PC holen</h3>')
  .replace('</ol>', '</ol><p class="small muted" style="margin:-6px 0 12px">Der gleiche Knopf holt auch Änderungen vom PC: Am PC «Aufs Handy übertragen» klicken und den Code scannen.</p>'); })(vPcVerbinden);

/* ---------- Geräte-Abgleich: Anleitung im Fenster ---------- */
ghSetupDialog = (prev => function(){ prev();
  $('#dlg h3')?.insertAdjacentHTML('afterend', `<details class="ghguide" open><summary class="small"><b>So richtest du es ein (einmal, ca. 10 Minuten)</b></summary>
    <ol class="small" style="padding-left:18px;line-height:1.6;margin:6px 0">
      <li><a href="https://github.com/new" target="_blank" rel="noopener noreferrer">github.com/new</a> öffnen: Name <b>finanzen-daten</b>, <b>Private</b> wählen, nichts weiter ankreuzen, «Create repository».</li>
      <li><a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Neuen Zugangsschlüssel erstellen</a> (fine-grained): Name z. B. «Finanzen-App», Ablauf 1 Jahr.<br>
        <b>Repository access:</b> «Only select repositories» › <b>finanzen-daten</b> – sonst keines.<br>
        <b>Permissions › Repository › Contents:</b> «Read and write». Alles andere so lassen.</li>
      <li>«Generate token», den Schlüssel kopieren und unten einfügen. Nirgends sonst ablegen oder verschicken.</li>
    </ol>
    <p class="small muted" style="margin:0 0 8px">Deine Daten liegen dort nur verschlüsselt. Den Schlüssel zum Entschlüsseln haben nur deine Geräte – auch GitHub kann nichts lesen.</p></details>`);
})(ghSetupDialog);
// Verbindungscode nicht mehr als Text zeigen – weitere Geräte per QR-Code
ghShowCode = function(first){ if(!first) return;
  dialog(`<h3>Geräte-Abgleich aktiv</h3><p class="small">Ab jetzt wird jede Änderung verschlüsselt gesichert – nichts geht mehr verloren. Weitere Handys und den PC verbindest du unter Einstellungen › <b>Geräte verbinden</b>.</p><div class="acts"><button class="btn pri" data-dlg="ok">OK</button></div>`, ()=>{}); };

window.addEventListener('click', e=>{ const a = e.target.closest?.('[data-act="pcsend"],[data-act="pcdiscard"]'); if(!a) return; e.stopPropagation(); e.preventDefault();
  if(a.dataset.act === 'pcsend') pcSendShow();
  else if(confirm('Änderungen auf diesem PC wirklich verwerfen? Sie sind dann weg.')) pcWipe(); }, true);
