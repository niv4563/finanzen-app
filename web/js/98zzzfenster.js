/* ---------- Ein Fenster zur Zeit (2.12.0) ----------
   Fehler, gefunden am 23.12.2026: War Finanzen in zwei Registerkarten offen, hielt jede ihren eigenen Stand. Speicherte die ältere,
   waren die Buchungen der anderen weg – zum Beispiel gerade hochgeladene Bankdaten. Jetzt gilt:
   • Schreiben darf nur das Fenster, das zuletzt übernommen hat (Merker FT_KEY). Die Prüfung sitzt direkt vor dem Schreiben,
     gilt also auch für ein Fenster, das der Browser schlafen gelegt hatte und das erst später wieder aufwacht.
   • Beim Wechsel speichert das andere Fenster zuerst fertig und pausiert. Das neue lädt den aktuellen Stand, ohne Passwort, solange
     die Zeit der App-Sperre nicht abgelaufen ist.
   • Schliessen, während noch gespeichert wird: Der Browser fragt nach. */
const FT_KEY = KEY + '.fenster', FT = { me: b64u(crypto.getRandomValues(new Uint8Array(9))), own: false, zu: false, ck: null, at: 0, offen: 0, warte: null, busy: false, ch: null };
const ftClaim = () => { FT.own = true; FT.zu = false; FT.ck = null; localStorage.setItem(FT_KEY, FT.me); FT.ch?.postMessage({ t: 'weg', id: FT.me }); };
function ftPause(){ if(!FT.own || FT.zu) return; FT.own = false; FT.zu = true; FT.ck = CK; FT.at = S.lastAct || Date.now(); try{ nasHalt(); clearTimeout(NAS.t); clearTimeout(BEL.t); belForget(); }catch(e){} if($('#dlg')?.open) $('#dlg').close(); CK = null; SALT = null; D = null; C = null; TXI = null; SYNCCODE = null; S.undo = null; S.locked = true; render(); }
async function ftHol(){ const o = localStorage.getItem(FT_KEY); if(FT.ch && o && o !== FT.me){ await new Promise(ok => { const t = setTimeout(ok, 700); FT.warte = () => { clearTimeout(t); ok(); }; FT.ch.postMessage({ t: 'bitte', id: FT.me }); }); FT.warte = null; } ftClaim(); }
async function ftZurueck(){ if(!FT.zu || FT.busy) return; FT.busy = true; const ck = FT.ck, at = FT.at; try{ await ftHol(); const roh = localStorage.getItem(ENC_KEY);
    if(roh && ck && Date.now() - at < lockAfterMs()){ try{ const b = JSON.parse(roh), p = await decryptObj(ck, b); CK = ck; SALT = unb64(b.salt); D = migrate(p.d); SYNCCODE = p.s || null; S.locked = false; S.lastAct = Date.now(); }catch(e){} }
    else if(!roh){ S.locked = false; load(); } render(); } finally { FT.busy = false; } }
if(!NATIVE){
  try{ FT.ch = new BroadcastChannel('finanzen-fenster'); FT.ch.onmessage = async e => { const m = e.data || {}; if(m.id === FT.me) return;
    if(m.t === 'bitte' && FT.own){ let q; do{ q = SAVEQ; try{ await q; }catch(x){} } while(q !== SAVEQ); ftPause(); FT.ch.postMessage({ t: 'gut', id: FT.me, an: m.id }); }
    else if(m.t === 'gut' && m.an === FT.me) FT.warte?.(); else if(m.t === 'weg') ftPause(); }; }catch(e){}
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function(k, v){ if(this === localStorage && (k === ENC_KEY || k === KEY)){ const o = localStorage.getItem(FT_KEY); if(FT.zu) return; if(FT.own && o && o !== FT.me){ ftPause(); return; } if(!FT.own) ftClaim(); } return set.call(this, k, v); };
  unlock = (prev => async function(){ if(!FT.own || localStorage.getItem(FT_KEY) !== FT.me) await ftHol(); return prev.apply(this, arguments); })(unlock);
  dayAutoUnlock = (prev => async function(){ if(FT.zu) return; return prev.apply(this, arguments); })(dayAutoUnlock);
  renderLock = (prev => function(){ if(!FT.zu) return prev.apply(this, arguments); $('#main').innerHTML = `<div class="welcome" id="ftzu"><h2>Finanzen ist in einem anderen Fenster offen</h2><p class="muted">Damit nichts verloren geht, arbeitet immer nur ein Fenster. Deine Daten sind gespeichert.</p><button class="btn pri" data-act="fthier">Hier weiterarbeiten</button></div>`; })(renderLock);
  render = (prev => function(){ const r = prev.apply(this, arguments); if(FT.zu && !$('#ftzu')) renderLock(); return r; })(render);
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') ftZurueck(); }); addEventListener('focus', () => ftZurueck());
  document.addEventListener('click', e => { if(e.target.closest?.('[data-act="fthier"]')){ e.preventDefault(); ftZurueck(); } });
  addEventListener('beforeunload', e => { if(FT.offen > 0 && !FT.zu){ e.preventDefault(); e.returnValue = 'Es wird noch gespeichert.'; } });
  if(D && !S.locked) ftClaim();                                        // ohne App-Sperre sind die Daten schon beim Öffnen geladen
}
save = (prev => function(){ if(FT.zu) return SAVEQ; const r = prev.apply(this, arguments); FT.offen++; Promise.resolve(r).catch(() => {}).finally(() => { FT.offen--; }); return r; })(save);

/* ---------- Hochladen: schneller, und danach wird nachgeprüft ---------- */
// Bekannte Dateien (gleiches Konto wie beim letzten Mal): Kontowahl überspringen, direkt zur Vorschau
fiAccDialog = (prev => function(P){ const accOf = {}, catOf = {}, ids = new Set();
  const wahl = S.fiWahl; S.fiWahl = null;
  const klar = !S.fiFragen && !(wahl && P.accs.length === 1 && wahl !== D.accMap?.[P.accs[0].key]) && P.accs.length && P.accs.every(a => { const id = fiGuessAcc(a); if(!id || id !== D.accMap?.[a.key] || ids.has(id) || !D.accounts.some(x => x.id === id && !x.archived)) return false; ids.add(id); accOf[a.key] = id; return true; })
    && P.accs.every(a => a.list.every(x => { if(x.tr || !x.cat) return true; const v = D.settings.impCatMap?.[x.cat]; if(!v || (!v.startsWith('_') && !D.cats.some(c => c.id === v))) return false; catOf[x.cat] = v; return true; }));
  S.fiFragen = false; if(!klar) return prev.apply(this, arguments);
  fiPreview(P, accOf, catOf); $('#dlgbody .fiprev')?.insertAdjacentHTML('afterend', '<p class="small" style="margin:6px 0 0"><button type="button" class="btn sm ghost" id="fiandere">Anderes Konto wählen</button></p>');
  $('#fiandere')?.addEventListener('click', () => { S.fiFragen = true; $('#dlg').close(); setTimeout(() => fiAccDialog(P), 40); }); })(fiAccDialog);
// Das im Fenster gewählte Konto geht vor. Kennt die App die Datei schon, stellt sie das Konto gleich beim Wählen der Datei ein
bkUpRun = (prev => { const f = async function(files, acc){ S.fiWahl = files.length === 1 ? acc : null; return prev.apply(this, arguments); }; f._alt = prev._alt; return f; })(bkUpRun);
bkUpDialog = (prev => function(){ const r = prev.apply(this, arguments); let selbst = false; const start = $('#bkacc')?.value; $('#bkacc')?.addEventListener('change', e => { if(e.isTrusted) selbst = true; });
  $('#bkfile')?.addEventListener('change', async e => { const F = [...(e.target.files || [])]; if(F.length !== 1) return; if($('#bkacc')?.value !== start) selbst = true; try{ const L = await zipOpen(F), A = bxParse(L[0].name, await bkReadFile(L[0])), id = A && D.accMap?.[A.key], s = $('#bkacc'); if(id && s && !selbst && [...s.options].some(o => o.value === id)) s.value = id; }catch(x){} }); return r; })(bkUpDialog);
// Nach dem Übernehmen den Speicher zurücklesen: Erst wenn jede neue Buchung wirklich darin steht, heisst es «gespeichert»
async function fiPruef(vor){ if(!D) return null; const neu = D.tx.filter(t => !vor.has(t.id)).map(t => t.id), n = D.tx.length; let q; do{ q = SAVEQ; await q; } while(q !== SAVEQ);
  const b = isLockedStore() ? (CK ? (await decryptObj(CK, JSON.parse(localStorage.getItem(ENC_KEY)))).d : null) : JSON.parse(localStorage.getItem(KEY)); if(!b) return null; const da = new Set(b.tx.map(t => t.id)), fehlt = neu.filter(id => !da.has(id)).length; return { neu: neu.length, n: b.tx.length, ok: !fehlt && b.tx.length === n, fehlt }; }
fiApply = (prev => function(){ S.fiVor = new Set(D.tx.map(t => t.id)); return prev.apply(this, arguments); })(fiApply);
fiDone = (prev => function(){ const r = prev.apply(this, arguments), vor = S.fiVor; S.fiVor = null; if(!vor || S._inNb) return r;
  const zeig = (c, h) => { let e = $('#fipruef'); if(!e){ $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', '<p class="small" id="fipruef" role="status"></p>'); e = $('#fipruef'); } if(e){ e.className = 'small ' + c; e.innerHTML = h; } };
  setTimeout(() => { zeig('muted', 'Wird gespeichert und nachgeprüft …'); save(); fiPruef(vor).then(async x => { if(!x) return; if(!x.ok) return zeig('bad', `<b>Achtung: ${x.fehlt || 'Einige'} Buchungen sind nicht gespeichert.</b> Bitte dieses Fenster offen lassen und nochmals hochladen.`);
      const da = `<b>✓ Gespeichert und nachgeprüft.</b> ${x.n} Buchungen auf diesem ${NATIVE ? 'Handy' : 'PC'}.`; if(!nasOn()) return zeig('', da + ' Noch nicht mit dem Server verbunden, darum erscheinen sie nicht auf dem anderen Gerät.');
      zeig('', da + ' Wird auf den Server übertragen …'); for(let i = 0; i < 60 && $('#fipruef'); i++){ if(D && !D.sync?.dirty && !NAS.busy && !NAS.err) return zeig('', da + ' <b>✓ Auf dem Server.</b>'); await new Promise(z => setTimeout(z, 500)); }
      zeig('bad', da + ' Der Server ist gerade nicht erreichbar, die Übertragung folgt von selbst.'); }).catch(e => zeig('bad', 'Nachprüfen nicht möglich: ' + esc(e.message || e))); }, 60);
  return r; })(fiDone);
// Dateien irgendwo auf die Seite ziehen: Kontoauszüge direkt zur Vorschau (Budget-Excel weiterhin an den bisherigen Weg)
if(!NATIVE) addEventListener('drop', async e => { const F = [...(e.dataTransfer?.files || [])]; if(!F.length || !D || S.locked || $('#dlg')?.open || !F.every(f => /\.(csv|txt|xml|zip)$/i.test(f.name))) return; e.preventDefault(); e.stopImmediatePropagation(); if(F.length === 1 && /\.(csv|txt)$/i.test(F[0].name) && xlCsvIsBudget(await F[0].text())) return xlsxPlanImport(F[0]); { let id = D.settings.bkAcc || mainAcc()?.id; try{ if(F.length === 1){ const A = bxParse(F[0].name, await bkReadFile(F[0])); id = (A && D.accMap?.[A.key]) || id; if(A && !D.accMap?.[A.key]){ S.fiFragen = true; } } }catch(x){} bkUpRun(F, id, NaN); } }, true);
