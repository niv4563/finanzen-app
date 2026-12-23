/* ---------- PC per QR-Code verbinden (2.8.0) ----------
   Der PC zeigt den QR-Code wie bei «Mit Handy anmelden». Ist das Handy mit dem NAS verbunden, schickt es statt der Daten nur
   Adresse und Einladung – verschlüsselt für genau diesen PC, nach Fingerabdruck und Vergleich der Prüfzeichen. Der PC fragt
   einmal nach einem eigenen Passwort und holt die Daten selbst vom NAS. Danach öffnet er ohne Handy, nur mit dem Passwort. */
pairSendNow = (prev => async function(text){
  if(!nasOn()) return prev.apply(this, arguments);
  const say = t => { const q = $('#qrs'); if(q) q.textContent = t; }; say('Einladung wird erstellt …');
  const [topic, pubS] = String(text).slice(PAIR_PREFIX.length).split('.'), web = pubS ? unb64u(pubS) : []; if(!pairTopicOk(topic || '') || web.length !== 65) throw new Error('Das ist kein Anmelde-Code der Finanzen-App.');
  const n = await nasInviteMake(), kp = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, false, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)), key = await pairKey(kp.privateKey, web, topic), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: te.encode(topic) }, key, te.encode(JSON.stringify({ u: new Date(Date.now() + 10 * 60e3).toISOString(), n })))), x = { topic, msg: PAIR_REPLY + b64u(pub) + '.' + b64u(iv) + '.' + b64u(ct), attach: '' };
  let r; try{ r = await fetch(PAIR_RELAY + topic, { method: 'POST', body: x.msg, credentials: 'omit', referrerPolicy: 'no-referrer' }); }catch(e){}
  if(!r?.ok){ xfOffer(x, 'Der Übertragungsdienst ist gerade nicht erreichbar.'); return; }
  say('Fertig. Wähle jetzt am PC dein Passwort (innert 10 Minuten).'); toastMsg('PC eingeladen');
})(pairSendNow);
function nasJoinQr(n, until){                                          // PC: Einladung ist da, nur noch das Passwort wählen
  const h = nasHost(n?.h), c = nasNorm(n?.c), own = D?.tx?.length; if(c.length !== 20 || !(new Date(until) > new Date())) throw new Error('Die Einladung ist abgelaufen. Bitte den QR-Code nochmals scannen.');
  if($('#dlg').open) $('#dlg').close();
  setTimeout(() => dialog(`<h3>Passwort für diesen PC</h3><p class="small muted">Das Handy hat diesen PC eingeladen. Mit diesem Passwort öffnest du Finanzen ab jetzt am PC, ohne Handy. Es lässt sich nicht zurücksetzen: Vergisst du es, verbindest du den PC einfach neu.${own ? ' <b>Die Daten auf diesem PC werden durch den Stand vom NAS ersetzt.</b>' : ''}</p>
    ${nasPwFields()}<p class="small" id="nase" role="status"></p>${acts(true)}`,
  k => { if(k !== 'ok') return; const e = $('#nase'), bad = t => { e.className = 'small bad'; e.textContent = t; return false; }, say = t => { e.className = 'small'; e.textContent = t; }, no = nasPwCheck(); if(no) return bad(no);
    say('Verbinde …'); (async () => { try{ await nasJoinRun(h, c, val('nasp'), say); toastMsg('Verbunden. Ab jetzt genügt am PC dein Passwort.'); }catch(x){ bad(x.s === 403 ? 'Die Einladung ist abgelaufen oder schon benutzt. Bitte neu mit dem Handy scannen.' : x.message || String(x)); } })(); return false; }), 60); }
webPairShow = (prev => async function(){ const r = await prev.apply(this, arguments); const L = [...document.querySelectorAll('#dlg p.small.muted')].find(p => /23:59/.test(p.textContent)); if(L) L.textContent = 'Mit gemeinsamem Speicher (NAS) wählst du danach einmal ein Passwort und brauchst das Handy nicht mehr. Ohne ihn bleibt der PC bis heute 23:59 verbunden.'; return r; })(webPairShow);
vPcVerbinden = (prev => function(){ const h = prev.apply(this, arguments); return nasOn() ? h.replace('Der PC bleibt bis heute 23:59 verbunden und meldet sich danach selbst ab.', 'Am PC wählst du danach einmal ein Passwort. Ab dann öffnest du Finanzen dort ohne Handy.') : h; })(vPcVerbinden);
renderLock = (prev => function(){ prev.apply(this, arguments); if(NATIVE || !localStorage.getItem(NAS_PC)) return;      // am PC mit NAS: Passwort statt PIN
  const i = $('#pin'); if(i){ i.removeAttribute('inputmode'); i.placeholder = 'Passwort'; i.style.letterSpacing = ''; i.style.fontSize = '17px'; }
  const t = $('#main .welcome > p.muted'), m = $('#pinmsg'); if(t) t.textContent = 'Mit deinem Passwort öffnen.'; if(m) m.textContent = /^PIN vergessen/.test(m.textContent.trim()) ? 'Passwort vergessen? Dann verbindest du diesen PC mit dem Handy neu.' : m.textContent.replace('Falsche PIN', 'Falsches Passwort'); })(renderLock);
render = (prev => function(){ const r = prev.apply(this, arguments); if(!NATIVE && S.locked && localStorage.getItem(NAS_PC)){ const w = $('#webqrbtn'), h = w?.querySelector('h3'), t = w?.querySelector('p'); if(h) h.textContent = 'Passwort vergessen?'; if(t) t.textContent = 'QR-Code mit dem Handy scannen und ein neues Passwort wählen. Die Daten kommen dann wieder vom NAS.'; } return r; })(render);
