/* ---------- Drei Stufen: Verfügbar · Reserve · Gesamtvermögen (2.0.2) ----------
   Wunsch des Besitzers:
   Stufe 1 «Verfügbar»     = die Konten mit eingeschaltetem Schalter (Konten › Stände & Reserven), z. B. normales Konto,
                              Kreditkarte, Bargeld. Geld für normale Ausgaben – das sieht er immer (Menü oben, erste Kachel,
                              Kontostandtrend, Tachometer «Ausblick»).
   Stufe 2 «Reserve»       = alles ausser den Konten, die er nicht anrühren kann oder will (Art «Langfristige Konten»:
                              Säule 3a, Freizügigkeit, Pensionskasse – und Art «Investkonten»). Für langfristige Statistik,
                              wichtige Zahlen (Tachometer «Reserve») und langfristige Planung.
   Stufe 3 «Gesamtvermögen» = alles. Nur im eigenen Menü Analyse › Gesamtvermögen und nur nach dem Fingerabdruck
                              (Handy: Fingerabdruck der App-Sperre; PC: Windows Hello bzw. die Gerätesperre; sonst PIN der
                              App-Sperre). Sonst erscheinen Säule 3a und Invest nirgends mit Betrag.
   Einmal mit dem Fingerabdruck geöffnet, bleibt Stufe 3 sichtbar (auch auf den übrigen Seiten), bis das Handy gesperrt
   wird (Meldung «Bildschirm aus» vom Plugin Screen). Am PC: bis das Fenster geschlossen wird oder länger als 2 Minuten
   im Hintergrund ist (z. B. PC gesperrt). Beim Sperren der App oder Neuladen ist es ebenfalls wieder zu. */
const L3_GRPS = ['vorsorge', 'invest'];
const isL3 = a => { try{ return L3_GRPS.includes(accGrp(a)); }catch(e){ return false; } };
const availAccs = () => activeAccs().filter(a => !a.archived && inStats(a) && !isL3(a));
const reserveAccs = () => activeAccs().filter(a => !a.archived && !isL3(a));
const allAccs3 = () => activeAccs().filter(a => !a.archived);
// Wert in CHF unabhängig vom Statistik-Schalter (accVal liefert 0 für ausgeschaltete Konten)
const chfVal = a => { try{ const r = fxRate(accCur(a)); return r == null ? 0 : (+accValRaw(a) || 0) * r; }catch(e){ return 0; } };
const sumVal = L => L.reduce((s, a) => s + chfVal(a), 0);
const availSum = () => sumVal(availAccs()), reserveSum = () => sumVal(reserveAccs());
const reEsc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/* ---------- Schutz für Stufe 3 ---------- */
const L3 = { open: false, at: 0, busy: false, asked: false, hidAt: 0, msg: '' };
// Reserve (Stufe 2) vorne verdeckt, damit sie nicht zu spontanen Käufen verleitet (Wunsch 21.12.2026); öffnet mit dem Fingerabdruck bis zur Bildschirmsperre
const L2 = { open: false };
const l2Vis = () => L2.open || L3.open;
const L3_PC_MS = 2 * 60000, WA_KEY = KEY + '.l3wa';
const l3Open = () => L3.open, l3Vis = l3Open;
function l3Close(){ L3.open = false; L2.open = false; L3.at = 0; L3.asked = false; L3.msg = ''; }
function l3Show(){ L3.open = true; L3.at = Date.now(); L3.msg = ''; render(); }
// Handy gesperrt o. Ä.: verdecken, aber nicht sofort wieder nach dem Fingerabdruck fragen
function l3Hide(m){ const was = L3.open || L2.open; L3.open = false; L2.open = false; L3.at = 0; L3.asked = S.view === 'gesamt'; L3.msg = m; if(was && D && !S.locked) render(); }
const l3Bio = () => NATIVE && typeof bioOn === 'function' && bioOn();
async function l3WaAvail(){ try{ return !NATIVE && !!window.PublicKeyCredential && !!navigator.credentials && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); }catch(e){ return false; } }
// PC: Windows Hello / Gerätesperre über WebAuthn. Nur auf diesem Gerät, kein Server, nichts wird gesendet.
async function l3WaCheck(){
  const rnd = n => crypto.getRandomValues(new Uint8Array(n)), uv = ad => !!(new Uint8Array(ad)[32] & 0x04);
  const id = localStorage.getItem(WA_KEY);
  if(!id){
    const c = await navigator.credentials.create({ publicKey: { rp: { name: 'Finanzen' }, user: { id: rnd(16), name: 'Finanzen', displayName: 'Finanzen' }, challenge: rnd(32),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], timeout: 60000, attestation: 'none',
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' } } });
    localStorage.setItem(WA_KEY, b64(c.rawId)); return true; }
  const a = await navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: unb64(id) }], userVerification: 'required', timeout: 60000 } });
  return uv(a.response.authenticatorData);
}
const l3How = () => NATIVE ? 'Fingerabdruck' : 'Fingerabdruck mit Windows Hello';
// 'ok' | 'cancel' | 'fail' | 'none' (kein Fingerabdruck eingerichtet)
async function l3Gate(title){
  if(l3Bio()){
    try{ await bioPlug().unlock({ data: localStorage.getItem(BIO_KEY), title: title || 'Gesamtvermögen', subtitle: 'Mit Fingerabdruck anzeigen' }); return 'ok'; }   // Rückgabe wird verworfen
    catch(e){ if(e?.code === 'INVALIDATED' || e?.code === 'NOT_ENROLLED'){ localStorage.removeItem(BIO_KEY); return 'none'; } return e?.code === 'CANCELED' ? 'cancel' : 'fail'; } }
  if(await l3WaAvail()){
    try{ return await l3WaCheck() ? 'ok' : 'fail'; }
    catch(e){ if(e?.name === 'InvalidStateError' || e?.name === 'NotFoundError') localStorage.removeItem(WA_KEY); return e?.name === 'NotAllowedError' ? 'cancel' : 'fail'; } }
  return 'none';
}
async function l3Try(){
  if(L3.busy || !D) return; L3.busy = true; L3.asked = true; L3.msg = '';
  let r; try{ r = await l3Gate(); }catch(e){ r = 'fail'; } finally{ L3.busy = false; }
  if(S.view !== 'gesamt') return;
  if(r === 'ok') return l3Show();
  if(r === 'none' && CK) return l3Pin();
  L3.msg = r === 'cancel' ? 'Abgebrochen.' : r === 'fail' ? 'Nicht erkannt. Bitte nochmals versuchen.' : 'none'; render();
}
// Ohne Fingerabdruck auf diesem Gerät, aber mit App-Sperre: PIN der App-Sperre
function l3Pin(onOk, title){
  dialog(`<h3>${esc(title || 'Gesamtvermögen')} anzeigen</h3><p class="small muted">Auf diesem Gerät ist kein Fingerabdruck eingerichtet. Gib die PIN der App-Sperre ein.</p>
    <label class="f">PIN<input id="l3p" type="password" inputmode="numeric" autocomplete="current-password"></label><p class="small neg" id="l3err"></p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Anzeigen</button></div>`, k => {
    if(k !== 'ok') return; const pin = $('#l3p').value;
    (async () => { if(pin && await verifyPin(pin)){ $('#dlg').close(); (onOk || l3Show)(); } else { const e = $('#l3err'); if(e) e.textContent = 'Die PIN ist falsch.'; } })();
    return false; });
}
// Seite verlassen: offen bleibt es; nur die automatische Abfrage beim nächsten Öffnen der Seite zurücksetzen
render = (prev => function(){ if(D && S.view !== 'gesamt' && (L3.asked || L3.msg)){ L3.asked = false; L3.msg = ''; } return prev.apply(this, arguments); })(render);
// Handy gesperrt (Bildschirm aus) → verdecken. Die Meldung kommt vom Plugin «Screen»; beim Zurückkehren wird zusätzlich nachgefragt.
const l3Locked = 'Verdeckt, weil das Handy gesperrt wurde.';
if(NATIVE) try{ plug('Screen')?.addListener?.('screenOff', () => l3Hide(l3Locked)); }catch(e){}
document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'hidden'){ L3.hidAt = Date.now(); return; }
  const away = L3.hidAt ? Date.now() - L3.hidAt : 0; L3.hidAt = 0; if(!(L3.open || L2.open) || L3.busy) return;
  if(NATIVE){ try{ plug('Screen')?.lastScreenOff?.().then(r => { if(r && +r.at > L3.at) l3Hide(l3Locked); }).catch(() => {}); }catch(e){} }
  else if(away > L3_PC_MS) l3Hide('Verdeckt, weil das Fenster länger im Hintergrund war.'); });
if(typeof lock === 'function') lock = (prev => function(){ l3Close(); return prev.apply(this, arguments); })(lock);
async function l2Try(){
  if(L3.busy || !D) return; L3.busy = true; let r; try{ r = await l3Gate('Reserve'); }catch(e){ r = 'fail'; } finally{ L3.busy = false; }
  const open = () => { L2.open = true; L3.at = L3.at || Date.now(); render(); };
  if(r === 'ok') return open();
  if(r === 'none' && CK) return l3Pin(open, 'Reserve');
  toastMsg(r === 'cancel' ? 'Abgebrochen.' : r === 'fail' ? 'Nicht erkannt. Bitte nochmals versuchen.' : NATIVE ? 'Richte zuerst «Mit Fingerabdruck entsperren» ein (Einstellungen › Daten & Sicherheit).' : 'Für die Reserve braucht es Windows Hello oder eine App-Sperre (Einstellungen › Daten & Sicherheit).'); }
document.addEventListener('click', e => { const r = e.target.closest?.('[data-act="l2open"]'); if(!r) return; e.preventDefault(); e.stopPropagation(); l2Try(); }, true);
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="l3open"],[data-act="l3close"],[data-act="l3pinset"],[data-act="l3bal"]'); if(!b) return;
  e.preventDefault(); e.stopPropagation();
  if(b.dataset.act === 'l3open') l3Try();
  else if(b.dataset.act === 'l3bal'){ if(l3Open()) balDialog(b.dataset.id); }
  else if(b.dataset.act === 'l3close'){ l3Hide(''); L3.asked = true; render(); }
  else if(typeof pinDialog === 'function') pinDialog('set'); }, true);

/* ---------- Seite «Gesamtvermögen» (Stufe 3) ---------- */
function l3Trend(from, to){
  const days = []; for(let d = from; d <= to; d = dAdd(d, 1)) days.push(d);
  const G = kvDaily(allAccs3(), from, to), R = kvDaily(reserveAccs(), from, to), A = kvDaily(availAccs(), from, to), get = M => days.map(d => M.get(d) ?? null);
  const vG = get(G), vR = get(R), vA = get(A), lab = d => ymLabel(d.slice(0, 7)).slice(0, 3);
  return { days, vG, vR, vA, chart: kvChart({ labels: days.map(lab), lines: [{ name: 'Gesamtvermögen', v: vG }, { name: 'Reserve', cls: 'pm', v: vR }, { name: 'Verfügbar', cls: 'py', v: vA }], keys: [],
    tips: days.map((d, i) => dShort(d) + ' · Gesamt ' + chf0(vG[i] ?? 0) + ' · Reserve ' + chf0(vR[i] ?? 0) + ' · Verfügbar ' + chf0(vA[i] ?? 0)), aria: 'Verlauf Gesamtvermögen, Reserve und Verfügbar' }) };
}
function vGesamt(){
  if(!l3Open()){
    if(!L3.asked && !L3.busy && !L3.msg) setTimeout(() => { if(S.view === 'gesamt' && !l3Open() && !L3.asked) l3Try(); }, 80);
    const none = L3.msg === 'none';
    return `<div class="card l3lock"><h3>Gesamtvermögen</h3>
      <p class="muted">Hier siehst du alles, auch Säule 3a und Invest. Diese Konten erscheinen erst nach deinem ${esc(l3How())} und bleiben dann sichtbar, bis du ${NATIVE ? 'das Handy sperrst' : 'das Fenster schliesst'}.</p>
      ${none ? `<div class="hint">${NATIVE ? 'Auf diesem Handy ist der Fingerabdruck für die App noch nicht eingerichtet. Richte zuerst die App-Sperre ein und danach «Mit Fingerabdruck entsperren» (Einstellungen › Daten & Sicherheit).' : 'Dieses Gerät hat keine Anmeldung mit Windows Hello. Richte in Windows eine Anmeldung mit Fingerabdruck oder PIN ein, oder eine App-Sperre unter Einstellungen › Daten & Sicherheit.'}</div>
        ${!CK ? '<button class="btn pri" data-act="l3pinset">App-Sperre einrichten</button>' : ''}`
      : `<button class="btn pri" data-act="l3open">${NATIVE ? 'Mit Fingerabdruck öffnen' : 'Mit Windows Hello öffnen'}</button>${L3.msg ? `<p class="small muted" style="margin:8px 0 0">${esc(L3.msg)}</p>` : ''}`}</div>`;
  }
  const accs = allAccs3(), tot = sumVal(accs), res = reserveSum(), av = availSum(), bound = tot - res, to = todayIso();
  const t = l3Trend(dAdd(to, -364), to), first = t.vG.find(v => v != null) ?? tot, dG = tot - first;
  const lv = (n, l, v, sub) => `<div class="l3lv"><span class="l3n">${n}</span><span class="sp"><b>${l}</b><br><span class="small muted">${sub}</span></span><b class="num">${v < 0 ? '−' : ''}${chf(Math.abs(v))}</b></div>`;
  const av1 = availAccs(), grp = [['Stufe 1 · Verfügbar', av1], ['Stufe 2 · Übrige Reserve', reserveAccs().filter(a => !av1.includes(a))], ['Stufe 3 · Gebunden', accs.filter(isL3)]];
  return `<div class="card kvhead"><div><span class="small muted">Gesamtvermögen heute (alles, in CHF)</span><b class="num big">${tot < 0 ? '−' : ''}${chf(Math.abs(tot))}</b></div>
      <button class="btn sm" data-act="l3close">Jetzt verdecken</button></div>
    <div class="card"><h3>Die drei Stufen</h3>
      ${lv('1', 'Verfügbar', av, 'Normale Ausgaben: Konten mit eingeschaltetem Schalter')}
      ${lv('2', 'Reserve', res, 'Alles ausser Säule 3a und Invest – für Statistik und Planung')}
      ${lv('3', 'Gesamtvermögen', tot, 'Alles, davon gebunden (Säule 3a, Invest) ' + (bound < 0 ? '−' : '') + chf0(Math.abs(bound)))}</div>
    <div class="card"><h3>Verlauf 12 Monate</h3><span class="small muted">Stand Tag für Tag</span>
      <div class="kvstat"><div><span class="small muted">Gesamt vor 1 Jahr</span><b class="num">${chf0(first)}</b></div><div><span class="small muted">Gesamt heute</span><b class="num">${chf0(tot)}</b></div>
        <div><span class="small muted">Veränderung</span><b class="num ${dG >= 0 ? 'pos' : 'neg'}">${dG >= 0 ? '+' : '−'}${chf0(Math.abs(dG))}</b></div></div>${t.chart}</div>
    <div class="card"><h3>Alle Konten</h3>${grp.filter(g => g[1].length).map(([n, L]) => `<h4>${n}</h4>${L.map(a => `<div class="row l3acc"><span class="sp">${esc(a.name)}</span><b class="num">${accCur(a) !== 'CHF' ? '<small>' + esc(accCur(a)) + '</small> ' : ''}${signChf(+accValRaw(a) || 0)}</b>${isL3(a) ? `<button class="btn sm" data-act="l3bal" data-id="${esc(a.id)}">Stand eintragen</button>` : ''}</div>`).join('')}`).join('')}</div>
    <p class="small muted">Offen, bis du ${NATIVE ? 'das Handy sperrst' : 'das Fenster schliesst oder es länger als 2 Minuten im Hintergrund ist'}. So lange siehst du Säule 3a und Invest auch auf den übrigen Seiten. Welche Konten gebunden sind, legst du mit der Art des Kontos fest («Langfristige Konten», «Investkonten»).</p>`;
}
CUSTOM_V.gesamt = vGesamt; TITLES.gesamt = 'Gesamtvermögen';

/* ---------- Stufe 1 und 2 an den übrigen Stellen ---------- */
// Menü oben: «Verfügbar»
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ const el = D && $('#nav1 .dhead .small'); if(el) el.textContent = 'Verfügbar CHF ' + chf0(availSum()); }catch(e){}
  return r; })(render);
// Tachometer «Reserve»: Stufe 2 geteilt durch die Ausgaben eines Monats
hdDash = (prev => function(){ const h = prev.apply(this, arguments);
  try{ const to = todayIso(), cur = hdFlow(dAdd(to, -29), to), months = reserveSum() / Math.max(1, cur.aus);
    return h.replace(/<div class="hgauge big"><svg[^>]*aria-label="Reserve:[\s\S]*?<\/div>/, l2Vis() ? hdGauge(months / 3, 'Reserve', months.toFixed(1).replace('.', ',') + ' Mt.', 'so lange reicht die Reserve (ohne Säule 3a, Invest)', true) : hdGauge(0, 'Reserve', '•••', 'verdeckt – Reserve-Kachel antippen', true)); }catch(e){ return h; } })(hdDash);
// Kacheln vorne: gebundene Konten (Stufe 3) erscheinen nicht
hdTiles = (prev => function(){ let h = prev.apply(this, arguments);
  try{ if(!l3Vis()) for(const a of allAccs3().filter(isL3))
      h = h.replace(new RegExp('<button type="button" class="ht[^"]*" data-act="(?:kvopen|baledit)" data-id="' + reEsc(a.id) + '"[^>]*>[\\s\\S]*?</button>', 'g'), '');
    if(!l2Vis()){   // Reserve und Konten, die nur zur Reserve gehören (Sparkonto usw.): Betrag verdeckt, Antippen fragt nach dem Fingerabdruck
      const ids = ['res', ...reserveAccs().filter(a => !availAccs().includes(a)).map(a => a.id)];
      for(const id of ids) h = h.replace(new RegExp('(<button type="button" class="ht[^"]*)(" data-act=")(?:kvopen|baledit)(" data-id="' + reEsc(id) + '"[^>]*>[\\s\\S]*?<b class="num">)[\\s\\S]*?(</b>[\\s\\S]*?)(?:<span class="m">[^<]*</span>)?(</button>)'),
        '$1 hid$2l2open$3•••••$4<span class="m">Fingerabdruck</span>$5'); } }catch(e){ console.warn(e); }
  return h; })(hdTiles);
// Vermögenskarte (Statistik › Vermögen): Stufe 1 und 2, gebundene Konten nur im Menü «Gesamtvermögen»
cardWealth = (prev => function(){ let h = prev.apply(this, arguments);
  try{ if(!l3Vis()) for(const a of allAccs3().filter(isL3)) h = h.replace(new RegExp('<tr class="[^"]*"><td>' + reEsc(esc(a.name)) + '</td>[\\s\\S]*?</tr>'), '');
    const debt = activeAccs().filter(a => !a.archived && a.kind === 'debt' && !isL3(a)).reduce((s, a) => s + Math.max(0, -chfVal(a)), 0);
    h = h.replace(/<div class="wkpi">[\s\S]*?<\/div><\/div>(?=\s*<div class="tw">)/, `<div class="wkpi"><div><span>Verfügbar</span><b class="num">${signChf(availSum())}</b></div><div><span>Reserve (ohne Säule 3a, Invest)</span><b class="num">${signChf(reserveSum())}</b></div><div><span>Schulden</span><b class="num out">${debt ? '−' : ''}${chf(debt)}</b></div>${l3Vis() ? `<div><span>Gesamtvermögen (alles)</span><b class="num">${signChf(sumVal(allAccs3()))}</b></div>` : ''}</div>`)
      .replace('Alle Konten, Fremdwährungen zum Tageskurs umgerechnet', l3Vis() ? 'Alle Konten, Fremdwährungen zum Tageskurs umgerechnet' : 'Fremdwährungen zum Tageskurs umgerechnet. Säule 3a und Invest: Analyse › Gesamtvermögen')
      .replace('Grau = zählt wie bei Wallet nicht im Saldo.', 'Grau = zählt nicht zu «Verfügbar». Die Reserve zählt alle Konten hier.'); }catch(e){ console.warn(e); }
  return h; })(cardWealth);
// Verlauf Stufe 1 und 2 über einen Zeitraum (Tagesstände wie im Kontoverlauf)
function smTrend(from, to, title){
  const days = []; for(let d = from; d <= to; d = dAdd(d, 1)) days.push(d);
  const A = kvDaily(availAccs(), from, to), R = kvDaily(reserveAccs(), from, to);
  const vA = days.map(d => A.get(d) ?? null), vR = days.map(d => R.get(d) ?? null), lab = days.length > 70 ? (d => ymLabel(d.slice(0, 7)).slice(0, 3)) : dShort;
  const lastA = [...vA].reverse().find(v => v != null) ?? 0, lastR = [...vR].reverse().find(v => v != null) ?? 0, firstR = vR.find(v => v != null) ?? 0;
  return `<div class="xcard xw smtrend"><div class="ah"><div><h3>${esc(title)}</h3><span class="small muted">Stand Tag für Tag · ${dShort(from)} bis ${dShort(to < todayIso() ? to : todayIso())}</span></div></div>
    <div class="kvstat"><div><span class="small muted">Verfügbar heute</span><b class="num">${chf0(lastA)}</b></div><div><span class="small muted">Reserve heute</span><b class="num">${chf0(lastR)}</b></div>
      <div><span class="small muted">Reserve im Zeitraum</span><b class="num ${lastR - firstR >= 0 ? 'pos' : 'neg'}">${lastR - firstR >= 0 ? '+' : '−'}${chf0(Math.abs(lastR - firstR))}</b></div></div>
    ${kvChart({ labels: days.map(lab), lines: [{ name: 'Reserve (ohne Säule 3a, Invest)', v: vR }, { name: 'Verfügbar', cls: 'pm', v: vA }], keys: [],
      tips: days.map((d, i) => dShort(d) + (vR[i] != null ? ' · Reserve ' + chf0(vR[i]) : '') + (vA[i] != null ? ' · Verfügbar ' + chf0(vA[i]) : '')), aria: 'Verlauf Verfügbar und Reserve' })}
    <p class="small muted">Verfügbar: ${availAccs().map(a => esc(a.name)).join(', ') || 'keine Konten eingeschaltet'}. Reserve: alle Konten ausser Säule 3a und Invest. Ändern unter Konten › Stände & Reserven.</p></div>`;
}
// Kontostandtrend leer (kein Stand eingetragen)? Dann denselben Verlauf aus den Buchungen zeigen
cardBalance = (prev => function(a, xw){ const h = prev.apply(this, arguments);
  try{ if(/Trag bei deinen Konten den heutigen Stand ein/.test(h)) return smTrend(a.from, a.to, 'Kontostandtrend'); }catch(e){ console.warn(e); }
  return h.replace('Summe der Konten in der Statistik:', 'Verfügbar (Konten, die zählen):'); })(cardBalance);
// Statistik › Vermögen: langfristiger Verlauf (12 Monate) von Reserve und Verfügbar
vStatistik = (prev => function(){ let h = prev.apply(this, arguments);
  try{ if(S.atab2 === 'verm'){ const to = todayIso(); h = h.replace(/(<div class="xcard xw" id="wealth">)/, smTrend(dAdd(to, -364), to, 'Reserve und Verfügbar – 12 Monate') + '$1'); } }catch(e){ console.warn(e); }
  return h; })(vStatistik);
// Konten › Stände & Reserven: Schalter erklären, gebundene Konten ohne Betrag
cardAccCount = (prev => function(){ let h = prev.apply(this, arguments);
  try{ if(!l3Vis()) for(const a of allAccs3().filter(isL3))
      h = h.replace(new RegExp('(<span class="small muted">)[^<]*(</span></span>\\s*<input type="checkbox" class="sw" data-acc="' + reEsc(a.id) + '")'), '$1Betrag nur unter Analyse › Gesamtvermögen$2'); }catch(e){}
  return h; })(cardAccCount);
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && S.view === 'konten') document.querySelectorAll('#main p.small.muted').forEach(p => { if(p.textContent.startsWith('Schalter = zählt im Saldo'))
      p.innerHTML = 'Schalter = zählt zu <b>«Verfügbar»</b> (Stufe 1: Geld für normale Ausgaben, z. B. Bargeld, normales Konto, Kreditkarte). Die <b>Reserve</b> (Stufe 2) zählt alle Konten ausser «Langfristige Konten» und «Investkonten». Diese siehst du nur unter Analyse › Gesamtvermögen. Die Art änderst du beim Konto unter «Name, Farbe & Symbol ändern».'; }); }catch(e){}
  return r; })(render);
// Übrige Stellen mit Kontobeträgen (Startkacheln am PC, Kontoangaben): gebundene Konten ausblenden bzw. ohne Betrag
const l3Ids = () => new Set(allAccs3().filter(isL3).map(a => a.id));
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view !== 'gesamt' && !l3Vis()){ const ids = l3Ids(); if(ids.size) document.querySelectorAll('#main [data-id]').forEach(el => { if(!ids.has(el.dataset.id)) return;
      if(el.matches('.htile, .wtile, .acard, .ht, .arow')) el.remove();
      else if(el.matches('.adrow')) el.querySelectorAll(':scope > b.num').forEach(b => { b.textContent = '•••'; b.title = 'Betrag nur unter Analyse › Gesamtvermögen'; }); }); } }catch(e){ console.warn(e); }
  return r; })(render);
// Seite «Konten & Schulden»: gebundene Konten (und ihr Anteil am Nettovermögen) nur unter Analyse › Gesamtvermögen
vKonten = (prev => function(){ const ids = l3Ids(); if(!ids.size || l3Vis()) return prev.apply(this, arguments);
  const all = D.accounts; D.accounts = all.filter(a => !ids.has(a.id));
  try{ return prev.apply(this, arguments).replace('<tr class="tot"><td>Nettovermögen</td>', '<tr class="tot"><td>Summe ohne Säule 3a, Invest</td>')
    + `<p class="small muted mt">Säule 3a und Invest siehst du unter <a class="link" data-go="gesamt">Analyse › Gesamtvermögen</a>. Dort trägst du auch ihren Stand ein.</p>`; }
  finally{ D.accounts = all; } })(vKonten);
// PC-Startseite (Kontenliste): Konten, die nur zur Reserve gehören, ohne Betrag, solange die Reserve verdeckt ist
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'start' && !l2Vis()){ const ids = new Set(reserveAccs().filter(a => !availAccs().includes(a)).map(a => a.id));
      document.querySelectorAll('#main .arow[data-id], #main .htile[data-id], #main .wtile[data-id], #main .acard[data-id]').forEach(el => { if(!ids.has(el.dataset.id)) return;
        el.querySelectorAll('.num, b.num').forEach(n => { n.textContent = '•••••'; }); if(el.dataset.act) el.dataset.act = 'l2open'; el.title = 'Reserve verdeckt – mit Fingerabdruck zeigen'; }); } }catch(e){ console.warn(e); }
  return r; })(render);
