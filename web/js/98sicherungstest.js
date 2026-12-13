/* ---------- Sicherung prüfen (Wiederherstellungstest) ----------
   Eine Sicherung nützt nur, wenn sie sich im Notfall öffnen lässt. Die App prüft deshalb nach
   jeder Sicherung und sonst jede Woche die neueste Sicherungsdatei im Handy:
   Datei lesbar → mit dem Sicherungs-Schlüssel entschlüsselbar → Inhalt vollständig (Konten,
   Kategorien, Buchungen) → nicht älter als 14 Tage. Dabei wird NICHTS wiederhergestellt oder
   verändert; das Ergebnis steht unter Daten & Sicherheit («Sicherung geprüft …»).
   Schlägt die Prüfung fehl, erscheint ein Hinweis mit dem Grund und «Jetzt sichern». */
function bkCheckState(){ return D?.settings?.bkCheck || null; }
async function bkVerify(manual){
  if(!NATIVE || !D || S.locked) return null;
  const res = {at: new Date().toISOString(), ok: false, msg: '', file: ''};
  try{
    const FS = plug('Filesystem'); if(!FS) throw new Error('Dateizugriff nicht verfügbar');
    if(!D.archKey) throw new Error('Noch keine Sicherung vorhanden');
    const list = await monthList(); if(!list.length) throw new Error('Keine Sicherungsdatei gefunden');
    const name = list[0], where = D.snapWhere || 'DOCUMENTS'; res.file = name;
    const f = JSON.parse((await FS.readFile({path: 'Finanzen/' + name, directory: where, encoding: 'utf8'})).data);
    if(f.format !== 'finanzen-monat' || !f.iv || !f.ct) throw new Error('Datei hat ein unbekanntes Format');
    const key = await crypto.subtle.importKey('raw', unb64u(D.archKey), 'AES-GCM', false, ['decrypt']);
    const o = JSON.parse(td.decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(f.iv), additionalData: te.encode('finanzen-monat-v1')}, key, unb64(f.ct))));
    const d = o?.d; if(!d || !Array.isArray(d.accounts) || !Array.isArray(d.cats) || !Array.isArray(d.tx)) throw new Error('Inhalt unvollständig');
    if(D.tx.length > 20 && d.tx.length < D.tx.length * 0.5) throw new Error(`Sicherung enthält nur ${d.tx.length} von ${D.tx.length} Buchungen`);
    const age = dDiff(String(o.at || f.at).slice(0, 10), todayIso()); res.age = age; res.txn = d.tx.length; res.snapAt = o.at || f.at;
    res.ok = true; res.msg = age > 14 ? `lässt sich öffnen, ist aber ${age} Tage alt` : 'lässt sich öffnen und ist vollständig';
    if(age > 14) res.ok = 'alt';
  }catch(e){ res.msg = String(e?.message || e).replace(/^OperationError.*$/, 'lässt sich mit dem Schlüssel nicht entschlüsseln'); }
  D.settings.bkCheck = res; S.noDirty = true; await save(); S.noDirty = false;
  if(manual) toastMsg(res.ok === true ? 'Sicherung geprüft: lässt sich öffnen' : 'Sicherung: ' + res.msg);
  return res;
}
monthSnap = (prev => async function(){ const r = await prev.apply(this, arguments); try{ if(NATIVE && D?.archKey) setTimeout(() => bkVerify(false).then(() => render()), 800); }catch(e){} return r; })(monthSnap);
function bkCheckHtml(){
  const c = bkCheckState();
  if(!NATIVE) return `<div class="card mt"><h3>Sicherung prüfen</h3><p class="small muted">Die verschlüsselten Sicherungsdateien liegen im Handy. Die App prüft dort jede Woche, ob sich die neueste Sicherung öffnen lässt.</p></div>`;
  const st = !c ? '<span class="tag">noch nicht geprüft</span>' : c.ok === true ? '<span class="tag">✓ in Ordnung</span>' : c.ok === 'alt' ? '<span class="tag w">! veraltet</span>' : '<span class="tag b">✕ Problem</span>';
  return `<div class="card mt" id="bkcheck"><div class="row" style="gap:8px;align-items:center"><h3 class="sp" style="margin:0">Sicherung prüfen</h3>${st}</div>
    <p class="small ${c && c.ok !== true ? '' : 'muted'}" style="margin:6px 0 0">${c ? `Zuletzt geprüft am ${new Date(c.at).toLocaleDateString('de-CH')}: ${esc(c.file || 'Sicherung')} ${esc(c.msg)}${c.txn != null ? ` (${c.txn} Buchungen)` : ''}.` : 'Die App prüft, ob sich die neueste Sicherung im Notfall öffnen lässt – ohne etwas zu verändern.'}</p>
    <div class="row" style="margin-top:8px;gap:8px"><button class="btn sm" data-act="bkverify">Jetzt prüfen</button>${c && c.ok !== true ? '<button class="btn sm pri" data-act="monnow">Jetzt sichern</button>' : ''}</div></div>`;
}
vDaten2 = (prev => function(){ return prev.apply(this, arguments) + bkCheckHtml(); })(vDaten2);
document.addEventListener('click', e => { const a = e.target.closest('[data-act="bkverify"]'); if(!a || !D) return; e.stopPropagation(); bkVerify(true).then(() => render()); }, true);
// Wöchentlich von selbst prüfen (nur Android, nur wenn entsperrt)
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(NATIVE && D && !S.locked && D.archKey && !S._bkVerifying){ const c = bkCheckState(); if(!c || dDiff(c.at.slice(0, 10), todayIso()) >= 7){ S._bkVerifying = 1; setTimeout(() => bkVerify(false).finally(() => { S._bkVerifying = 0; }), 3000); } } }catch(e){}
  return r; })(render);
