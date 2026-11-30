/* =====================================================================
   98e. GERÄTE-ABGLEICH MIT GOOGLE-ANMELDUNG (FIREBASE) – ENDE-ZU-ENDE VERSCHLÜSSELT (1.75.0)
   • Statt GitHub-Repository und Zugangsschlüssel: einmal «Mit Google anmelden».
   • Ablage in DEINEM eigenen Firebase-Projekt (Firestore, kostenloser Spark-Tarif).
   • Google sieht nur einen unlesbaren Block: Inhalt gzip + AES-256-GCM mit einem zufälligen
     Schlüssel, der nur auf deinen Geräten liegt (wie bisher). Die Google-Anmeldung öffnet nur
     den Speicherplatz – lesen kann man damit nichts.
   • Ohne Google-Bibliothek: nur die offiziellen REST-Schnittstellen (Identity Toolkit,
     Secure Token, Firestore). Kein fremder Code in der App.
   • Zugriffsregeln: Nur der angemeldete Google-Benutzer darf sein eigenes Fach lesen/schreiben.
   • Weitere Geräte: wie bisher per QR-Code (Geräte verbinden) – ohne erneute Anmeldung.
   ===================================================================== */
var FB_PREFIX = 'fb1.', FB_REDIR = 'https://niv4563.github.io/finanzen-app/', FB_CFG = KEY + '.fbsetup', FB_CHUNK = 900000;
var fbIs = c => typeof c==='string' && c.startsWith(FB_PREFIX);
ghOn = () => typeof SYNCCODE==='string' && (SYNCCODE.startsWith(GH_PREFIX) || SYNCCODE.startsWith(FB_PREFIX));
var fbOn = () => fbIs(SYNCCODE);
ghParse = (prev => function(code){
  const s = String(code||'').trim().replace(/\s+/g,'');
  if(!s.startsWith(FB_PREFIX)) return prev(code);
  let o; try{ o = JSON.parse(new TextDecoder().decode(unb64u(s.slice(FB_PREFIX.length)))); }catch(e){ throw new Error('Der Verbindungscode ist unvollständig.'); }
  if(!/^[a-z0-9-]{4,40}$/.test(o.p||'') || !/^[\w-]{20,60}$/.test(o.a||'') || !o.rt || !/^[\w-]{6,64}$/.test(o.u||'') || !o.k) throw new Error('Der Verbindungscode ist unvollständig.');
  return {...o, fb:true};
})(ghParse);
var fbMake = o => FB_PREFIX + b64u(new TextEncoder().encode(JSON.stringify({p:o.p, a:o.a, rt:o.rt, u:o.u, k:o.k, e:o.e||''})));
ghCheckRepo = (prev => async function(r, t){ if(r===undefined && t===undefined) return {private:true, permissions:{push:true}}; return prev(r, t); })(ghCheckRepo);

/* ---------- Anmeldung erneuern (Secure Token) ---------- */
var FB_TOK = {};
async function fbToken(o){
  const c = FB_TOK[o.u]; if(c && c.exp > Date.now() + 60000) return c.t;
  let r; try{ r = await fetch('https://securetoken.googleapis.com/v1/token?key=' + encodeURIComponent(o.a), {method:'POST', cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer',
      headers:{'Content-Type':'application/x-www-form-urlencoded'}, body:'grant_type=refresh_token&refresh_token=' + encodeURIComponent(o.rt)}); }
  catch(e){ throw new Error('Keine Verbindung zu Google. Ist das Gerät online?'); }
  const j = await r.json().catch(()=>({}));
  if(!r.ok){ const m = j?.error?.message || ''; throw new Error(/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(m) ? 'Die Google-Anmeldung gilt nicht mehr. Bitte den Geräte-Abgleich neu mit Google einrichten.' : 'Google-Anmeldung fehlgeschlagen (' + (m || r.status) + ').'); }
  if(j.user_id && j.user_id !== o.u) throw new Error('Falsches Google-Konto.');
  FB_TOK[o.u] = {t:j.id_token, exp: Date.now() + (+j.expires_in||3600)*1000};
  return j.id_token;
}
var fbBase = o => `projects/${o.p}/databases/(default)/documents`;
var fbDoc = o => `${fbBase(o)}/vaults/${o.u}`;
async function fbFetch(o, url, opt={}){
  const t = await fbToken(o); let r;
  try{ r = await fetch('https://firestore.googleapis.com/v1/' + url, {...opt, cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', headers:{Authorization:'Bearer ' + t, 'Content-Type':'application/json', ...(opt.headers||{})}}); }
  catch(e){ throw new Error('Keine Verbindung zu Google. Ist das Gerät online?'); }
  if(r.status===401){ delete FB_TOK[o.u]; throw new Error('Google lehnt die Anmeldung ab. Bitte nochmals versuchen.'); }
  if(r.status===403) throw new Error('Kein Zugriff auf den Speicher. Sind die Firestore-Regeln wie in der Anleitung gesetzt?');
  return r;
}

/* ---------- Lesen und Schreiben (Firestore) ---------- */
var FB_N = 0;
async function fbRead(o, key){
  for(let a=0; a<3; a++){
    const r = await fbFetch(o, fbDoc(o));
    if(r.status===404) return {sha:null, rev:0};
    if(!r.ok) throw new Error('Google antwortet mit Fehler ' + r.status + '.');
    const d = await r.json(), f = d.fields || {}, rev = +(f.rev?.integerValue||0), n = +(f.n?.integerValue||0), iv = f.iv?.stringValue || '';
    FB_N = n;
    if(!key) return {sha:d.updateTime, rev, at:f.at?.stringValue, data:null, file:{rev}};
    const names = Array.from({length:n}, (_,i)=>`${fbDoc(o)}/parts/p${i}`);
    const g = await fbFetch(o, fbBase(o) + ':batchGet', {method:'POST', body:JSON.stringify({documents:names})});
    if(!g.ok) throw new Error('Daten konnten nicht geladen werden (Fehler ' + g.status + ').');
    const by = {}; for(const x of await g.json()) if(x.found) by[x.found.name] = x.found.fields;
    if(names.some(nm => +(by[nm]?.rev?.integerValue||-1) !== rev)) continue;          // gerade überschrieben → nochmals lesen
    const ct = names.map(nm => by[nm].c.stringValue).join('');
    return {sha:d.updateTime, rev, at:f.at?.stringValue, data: await ghOpen(key, {iv, ct}), file:{rev}};
  }
  throw new Error('Die Daten wurden gerade geändert. Bitte gleich nochmals versuchen.');
}
async function fbWrite(o, key, sha, rev, obj){
  const s = await ghSeal(key, obj), parts = [];
  for(let i=0; i<s.ct.length; i+=FB_CHUNK) parts.push(s.ct.slice(i, i+FB_CHUNK));
  const at = new Date().toISOString(), str = v => ({stringValue:String(v)}), int = v => ({integerValue:String(v)});
  const writes = [{update:{name:fbDoc(o), fields:{rev:int(rev), n:int(parts.length), iv:str(s.iv), at:str(at), v:int(1)}}, currentDocument: sha ? {updateTime:sha} : {exists:false}}];
  parts.forEach((c,i) => writes.push({update:{name:`${fbDoc(o)}/parts/p${i}`, fields:{rev:int(rev), c:str(c)}}}));
  for(let i=parts.length; i<FB_N; i++) writes.push({delete:`${fbDoc(o)}/parts/p${i}`});
  const r = await fbFetch(o, fbBase(o) + ':commit', {method:'POST', body:JSON.stringify({writes})});
  if(r.status===409 || r.status===400){ const j = await r.json().catch(()=>({})); if(/FAILED_PRECONDITION|ALREADY_EXISTS|ABORTED/.test(j?.error?.status||'') || r.status===409) return null; throw new Error('Speichern bei Google fehlgeschlagen (' + (j?.error?.message||r.status) + ').'); }
  if(!r.ok) throw new Error('Speichern bei Google fehlgeschlagen (Fehler ' + r.status + ').');
  FB_N = parts.length; const j = await r.json(); return j.writeResults?.[0]?.updateTime || true;
}
ghRead = (prev => function(o, key){ return o?.fb ? fbRead(o, key) : prev(o, key); })(ghRead);
ghWrite = (prev => function(o, key, sha, rev, obj){ return o?.fb ? fbWrite(o, key, sha, rev, obj) : prev(o, key, sha, rev, obj); })(ghWrite);
// Live-Abfrage alle paar Sekunden: nur die Versionsnummer lesen (ein kleiner Lesevorgang)
ghReq = (prev => async function(o, path, opt={}){
  if(!o?.fb) return prev(o, path, opt);
  if(S.fbLiveAt && Date.now() - S.fbLiveAt < 9000) return new Response(null, {status:304});   // höchstens alle 10 s
  S.fbLiveAt = Date.now();
  const r = await fbFetch(o, fbDoc(o) + '?mask.fieldPaths=rev');
  if(r.status===404) return new Response(null, {status:304});
  const rev = +((await r.json()).fields?.rev?.integerValue||0), et = 'fb' + rev;
  if((opt.headers||{})['If-None-Match'] === et) return new Response(null, {status:304});
  return new Response('{}', {status:200, headers:{ETag:et}});
})(ghReq);
secToken = (prev => async function(){ if(fbOn()){ SEC.tok = {ok:true, fb:true}; return; } return prev.apply(this, arguments); })(secToken);

/* ---------- Einrichten: Anleitung + Google-Anmeldung ---------- */
function fbCfgGet(){ try{ return JSON.parse(localStorage.getItem(FB_CFG)||'null'); }catch(e){ return null; } }
function fbSetupDialog(){
  const c = fbCfgGet() || {};
  dialog(`<h3>Geräte-Abgleich mit Google</h3>
    <p class="small muted" style="margin-top:-8px">Deine Daten liegen verschlüsselt in deinem eigenen, kostenlosen Firebase-Projekt. Den Schlüssel haben nur deine Geräte – Google sieht nur unlesbare Daten.</p>
    <details class="ghguide nodeutsch"><summary class="small"><b>Einmal einrichten (ca. 15 Minuten)</b></summary>
    <ol class="small" style="padding-left:18px;line-height:1.6;margin:6px 0">
      <li><a href="https://console.firebase.google.com/" target="_blank" rel="noopener noreferrer">console.firebase.google.com</a> › «Projekt erstellen», Name z. B. <b>finanzen-sync</b>. Google Analytics <b>aus</b>. Tarif: Spark (kostenlos, ohne Kreditkarte).</li>
      <li><b>Build › Authentication</b> › «Get started» › Sign-in method › <b>Google</b> aktivieren. Unter «Web SDK configuration» die <b>Web client ID</b> kopieren (unten einfügen).</li>
      <li>Authentication › Settings › <b>Authorized domains</b>: <code>niv4563.github.io</code> hinzufügen.</li>
      <li><b>Build › Firestore Database</b> › «Create database», Standort <b>europe-west6 (Zürich)</b>, «production mode». Dann bei <b>Rules</b> alles ersetzen durch:<pre class="fbrules">rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /vaults/{uid} {
      allow read, write: if request.auth != null &amp;&amp; request.auth.uid == uid;
      match /parts/{p} {
        allow read, write: if request.auth != null &amp;&amp; request.auth.uid == uid;
      }
    }
    match /{document=**} { allow read, write: if false; }
  }
}</pre>«Publish».</li>
      <li>Projekteinstellungen (Zahnrad) › Allgemein › «Meine Apps» › <b>Web-App</b> hinzufügen (Name egal, kein Hosting). Dort stehen <b>projectId</b> und <b>apiKey</b> (unten einfügen).</li>
      <li><a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer">Google Cloud › APIs &amp; Services › Credentials</a> (gleiches Projekt) › «Web client (auto created by Google Service)» › bei <b>Authorized redirect URIs</b> eintragen: <code>${FB_REDIR}</code> – Speichern.</li>
    </ol>
    <p class="small muted" style="margin:0 0 8px">Diese drei Angaben sind keine Passwörter – sie sagen der App nur, wo dein Speicher liegt. Zugriff hat nur, wer sich mit deinem Google-Konto anmeldet, und lesen kann man die Daten nur mit dem Schlüssel auf deinen Geräten.</p></details>
    <label class="f nodeutsch">Projekt-ID (projectId)<input id="fbp" value="${esc(c.p||'')}" autocomplete="off" spellcheck="false" placeholder="finanzen-sync-1a2b3"></label>
    <label class="f nodeutsch">Web-API-Schlüssel (apiKey)<input id="fba" value="${esc(c.a||'')}" autocomplete="off" spellcheck="false" placeholder="AIza…"></label>
    <label class="f nodeutsch">Web client ID<input id="fbc" value="${esc(c.c||'')}" autocomplete="off" spellcheck="false" placeholder="…apps.googleusercontent.com"></label>
    <p class="small neg" id="fberr"></p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Mit Google anmelden</button></div>`,
  ()=>{ const p = val('fbp').trim(), a = val('fba').trim(), cid = val('fbc').trim(), e = $('#fberr');
    if(!/^[a-z0-9-]{4,40}$/.test(p)) { e.textContent = 'Die Projekt-ID besteht aus Kleinbuchstaben, Ziffern und Bindestrichen.'; return false; }
    if(!/^AIza[\w-]{30,50}$/.test(a)) { e.textContent = 'Der Web-API-Schlüssel beginnt mit «AIza».'; return false; }
    if(!/^[\w-]+\.apps\.googleusercontent\.com$/.test(cid)) { e.textContent = 'Die Web client ID endet auf «.apps.googleusercontent.com».'; return false; }
    fbStart({p, a, c:cid}); });
}
function fbStart(cfg){
  const rnd = () => b64u(crypto.getRandomValues(new Uint8Array(24)));
  const st = (NATIVE ? 'n.' : 'w.') + rnd(), nonce = rnd();
  localStorage.setItem(FB_CFG, JSON.stringify({...cfg, st, nonce, t: Date.now()}));
  const url = 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({client_id:cfg.c, redirect_uri:FB_REDIR, response_type:'id_token', scope:'openid email', nonce, state:st, prompt:'select_account'}).toString();
  toastMsg('Google-Anmeldung wird geöffnet …');
  setTimeout(()=>{ location.href = url; }, 300);                  // Handy: öffnet sich im Browser, danach zurück in die App
}
var fbJwt = t => { try{ return JSON.parse(new TextDecoder().decode(unb64u(t.split('.')[1]))); }catch(e){ return null; } };
async function fbFinish(frag){
  const q = new URLSearchParams(frag.replace(/^#/, '')), idt = q.get('id_token'), st = q.get('state'), err = q.get('error');
  const c = fbCfgGet();
  if(err) throw new Error('Google-Anmeldung abgebrochen (' + err + ').');
  if(!c || !idt || !st || st !== c.st) throw new Error('Diese Anmeldung wurde nicht auf diesem Gerät gestartet. Bitte nochmals «Mit Google anmelden».');
  if(Date.now() - c.t > 15*60*1000) throw new Error('Die Anmeldung hat zu lange gedauert. Bitte nochmals versuchen.');
  const j = fbJwt(idt); if(!j || j.nonce !== c.nonce || j.aud !== c.c) throw new Error('Die Antwort von Google passt nicht zu dieser Anmeldung.');
  if(!D) throw new Error('Bitte zuerst die App entsperren.');
  let r; try{ r = await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=' + encodeURIComponent(c.a), {method:'POST', cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({postBody:'id_token=' + encodeURIComponent(idt) + '&providerId=google.com', requestUri:FB_REDIR, returnSecureToken:true, returnIdpCredential:false})}); }
  catch(e){ throw new Error('Keine Verbindung zu Google.'); }
  const a = await r.json().catch(()=>({}));
  if(!r.ok || !a.refreshToken || !a.localId) throw new Error('Firebase lehnt die Anmeldung ab (' + (a?.error?.message || r.status) + '). Ist Google bei Authentication aktiviert und die Domain eingetragen?');
  localStorage.setItem(FB_CFG, JSON.stringify({p:c.p, a:c.a, c:c.c}));          // Einmal-Werte (state, nonce) weg
  const o = {p:c.p, a:c.a, rt:a.refreshToken, u:a.localId, e:a.email||'', fb:true};
  FB_TOK[o.u] = {t:a.idToken, exp: Date.now() + (+a.expiresIn||3600)*1000};
  const ex = await fbRead(o, null);
  if(ex.sha) throw new Error('In diesem Google-Speicher liegen schon Daten. Verbinde dieses Gerät stattdessen per QR-Code unter «Geräte verbinden» mit einem Gerät, das schon abgleicht.');
  o.k = b64u(crypto.getRandomValues(new Uint8Array(32)));
  SYNCCODE = fbMake(o); D.sync = {rev:0, dirty:true};
  await ghSync({manual:true}); await save(); render(); ghShowCode(true);
  toastMsg('Geräte-Abgleich mit Google aktiv');
}
function fbFinishUi(frag){
  if($('#dlg').open) $('#dlg').close();
  dialog(`<h3>Geräte-Abgleich mit Google</h3><p class="small" id="fbs">Richte ein …</p><div class="acts"><button class="btn" data-dlg="cancel">Schliessen</button></div>`, ()=>{});
  fbFinish(frag).catch(e => { const s = $('#fbs'); if(s){ s.textContent = e.message || String(e); s.className = 'small neg'; } });
}
// Rückkehr von Google
var FB_HASH = (/[#&]id_token=|[#&]error=/.test(location.hash) && /[#&]state=[nw]\./.test(location.hash)) ? location.hash : null;
if(FB_HASH){ try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){} }
if(FB_HASH && !NATIVE){
  const st = new URLSearchParams(FB_HASH.slice(1)).get('state') || '';
  if(st.startsWith('n.')){                                        // Anmeldung kam vom Handy: zurück in die App
    const android = /Android/i.test(navigator.userAgent), intent = `intent://verbinden?d=${encodeURIComponent('fo1.' + b64u(new TextEncoder().encode(FB_HASH)))}#Intent;scheme=finanzen;package=ch.nivaram.finanzen;end`;
    render = (prev => function(){
      $('#nav1') && ($('#nav1').innerHTML = ''); $('#nav2') && ($('#nav2').innerHTML = ''); $('#fab')?.classList.add('hide');
      $('#main').innerHTML = `<div class="welcome"><h2>Google-Anmeldung fertig</h2>${android ? `<p class="muted">Tippe auf den Knopf, um zur Finanzen-App zurückzukehren.</p><a class="btn pri wide" href="${esc(intent)}" style="display:block;text-align:center;font-size:17px;padding:16px">Zurück zur Finanzen-App</a>` : '<p class="muted">Bitte auf dem Handy fortfahren.</p>'}</div>`;
    })(render);
    if(android) setTimeout(()=>{ try{ location.href = intent; }catch(e){} }, 300);
  } else {                                                        // PC: nach dem Entsperren fertig einrichten
    S.fbLater = FB_HASH;
    const go = () => { if(S.fbLater && D && !S.locked){ const f = S.fbLater; S.fbLater = null; fbFinishUi(f); return true; } return false; };
    let n = 0; const iv = setInterval(()=>{ if(go() || ++n > 60) clearInterval(iv); }, 500);
  }
}
// Handy: Link finanzen://verbinden?d=fo1.…
pairFromLink = (prev => async function(url){
  const m = String(url ? decodeURIComponent(url) : '').match(/fo1\.([A-Za-z0-9_-]{20,})/); if(!m) return prev.apply(this, arguments);
  let frag = ''; try{ frag = new TextDecoder().decode(unb64u(m[1])); }catch(e){ return; }
  if(S.fbSeen === frag) return; S.fbSeen = frag;
  if(S.locked || !D){ S.fbLater = frag; return; }
  fbFinishUi(frag);
})(pairFromLink);
unlock = (prev => async function(pin){ await prev(pin); const f = S.fbLater; if(f && NATIVE){ S.fbLater = null; setTimeout(()=>fbFinishUi(f), 700); } })(unlock);

/* ---------- Auswahl beim Einrichten ---------- */
ghSetupDialog = (prev => function(){
  dialog(`<h3>Geräte-Abgleich einrichten</h3>
    <p class="small muted" style="margin-top:-8px">Jede Änderung wird verschlüsselt gesichert und ist auf allen deinen Geräten gleich. Den Schlüssel haben nur deine Geräte.</p>
    <button class="btn pri wide" type="button" data-act="fbsetup" style="margin-bottom:8px">Mit Google anmelden (empfohlen)</button>
    <p class="small muted" style="margin:0 0 12px">Eigenes kostenloses Firebase-Projekt, Speicher in Zürich, Anmeldung mit deinem Google-Konto.</p>
    <button class="btn wide" type="button" data-act="ghsetup2">Mit GitHub (private Ablage und Zugangsschlüssel)</button>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button></div>`, ()=>{});
  S.ghSetupPrev = prev;
})(ghSetupDialog);
window.addEventListener('click', e=>{ const a = e.target.closest?.('[data-act="fbsetup"],[data-act="ghsetup2"]'); if(!a) return; e.stopPropagation(); e.preventDefault();
  if($('#dlg').open) $('#dlg').close();
  if(a.dataset.act === 'fbsetup') fbSetupDialog(); else S.ghSetupPrev?.(); }, true);
// Anzeige: welcher Speicher
syncCard = (prev => function(){ let h = prev(); if(fbOn()){ try{ const o = ghParse(SYNCCODE); h = h.replace(/<h3>([^<]*)/, `<h3>$1`).replace('</h3>', `</h3><p class="small muted" style="margin:-4px 0 8px">Speicher: Google Firebase (${esc(o.p)}) · angemeldet als ${esc(o.e||'Google-Konto')} · Ende-zu-Ende verschlüsselt</p>`); }catch(e){} } return h; })(syncCard);
