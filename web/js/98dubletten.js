/* ---------- Doppelte Buchungen: verhindern und bereinigen ----------
   Gilt für alle Banken und alle Importwege.
   1. Schutz beim Import (Bankabgleich): Buchungen, die vielleicht schon in der App sind (gleiches Konto,
      Betrag ± 5 % bzw. Kursverhältnis bei Fremdwährung, ± 7 Tage), werden NICHT übernommen, sondern als
      «vielleicht schon vorhanden» aufgelistet – übernehmen nur per Häkchen.
      Überträge: Steht die Gegenbuchung schon in der App (anderes eigenes Konto, Gegenbetrag, ± 3 Tage,
      dort Übertrag oder ohne Kategorie), wird die neue Buchung ebenfalls Übertrag.
   2. Schutz beim bisherigen Import (Wallet und andere Formate): Buchungen, die aus einer anderen Quelle
      schon da sind (z. B. Wallet ↔ Bankdatei), werden übersprungen.
   3. Bereinigen: Daten › «Doppelte Buchungen prüfen» findet Paare (Bankimport ↔ Wallet/von Hand) und
      legt die doppelte Bankbuchung ins Archiv (D.txArchiv, nichts wird endgültig gelöscht). Kategorie
      bzw. Übertrag der Bankbuchung gehen auf die bleibende Buchung über, wenn diese keine hat.
      Mit Rückgängig. Nach jedem Import wird automatisch geprüft. */
var dupVal = t => t.imp ? +t.sa : sv(t);
var dupSrc = t => t.src === 'bank' ? 'bank' : t.src === 'wallet' ? 'wallet' : 'hand';
function dupSimilar(t, x, opt){        // t: Buchung in der App, x: {d, sa, text, tr}
  const acc = t.bacc || t.acc, A = D.accounts.find(a => a.id === acc), v = dupVal(t);
  if(!isFinite(v) || Math.sign(v) !== Math.sign(x.sa)) return false;
  const dd = Math.abs(bkDayDiff(t.d, x.d)); if(dd > (opt.days ?? 3)) return false;
  const wx = bxWords(x.text), wt = bxWords((t.n || '') + ' ' + (t.note || '')), word = wx.some(w => wt.includes(w));
  if(Math.abs(v - x.sa) < 0.011) return dd <= 3 || word;
  const fx = A && accCur(A) !== 'CHF', q = x.sa / v;
  if(fx && q >= 0.85 && q <= 1.25) return word || (x.tr && isTr(t)) || opt.loose;
  const tol = opt.loose ? Math.max(0.1, Math.abs(x.sa) * 0.05) : Math.min(3, Math.max(0.05, Math.abs(x.sa) * 0.02));
  return Math.abs(v - x.sa) <= tol && (word || (x.tr && isTr(t)) || (opt.loose && dd <= 3));
}
// ---- 1. Bankabgleich: unsichere Treffer zurückhalten, Überträge gegen vorhandene Buchungen ----
fiPlan = (prev => function(P, accOf, catOf){
  const X = prev.apply(this, arguments); X.unsure = 0;
  const used = new Set(X.rows.filter(r => r.m).map(r => r.m.id)), own = new Set(D.accounts.map(a => a.id));
  const trCat = c => !c || /^über(träge|trag)|^transfer/i.test(c) || catOf?.[c] === '_offen';
  for(const r of X.rows){ if(r.m || !r.acc) continue; const S2 = X.perAcc[r.a.key];
    // Übertrag: Gegenbuchung ist schon in der App
    const card = id => { const A = D.accounts.find(q => q.id === id); return !!A && accGrp(A) === 'karte'; };
    if(!r.x.tr && trCat(r.x.cat) && !bxShop(r.x.raw || r.x.text, card(r.acc))){
      const g = txOfAmt(r.x.sa).find(t => !t.planned && (t.bacc || t.acc) !== r.acc && own.has(t.bacc || t.acc) && Math.abs(dupVal(t) + r.x.sa) < 0.011 && Math.abs(bkDayDiff(t.d, r.x.d)) <= 3 && (isTr(t) || !t.c || t.c === '_offen') && (!t.imp || !bxShop(t.n, card(t.bacc || t.acc))));
      if(g){ r.x.tr = true; r.cat = BK_TRANSFER; r.gegen = g.bacc || g.acc; S2.tr++; }
    }
    // vielleicht schon vorhanden
    const c = txOfAcc(r.acc).find(t => !used.has(t.id) && !t.planned && !t.vorm && (t.bacc || t.acc) === r.acc && dupSimilar(t, r.x, {days:7, loose:true}));
    if(c){ used.add(c.id); r.unsure = c; r.take = false; S2.neu--; X.neu--; S2.unsure = (S2.unsure || 0) + 1; X.unsure++; }
  }
  S._fiX = X; return X; })(fiPlan);
fiPreview = (prev => function(P, accOf, catOf){ const r = prev.apply(this, arguments);
  setTimeout(() => { const X = S._fiX; if(!X?.unsure || !$('#dlg')?.open) return; const L = X.rows.filter(x => x.unsure);
    const row = (o, i) => `<label class="chk small fiun"><input type="checkbox" data-fiun="${i}"><span><b>${esc(dShort(o.x.d))} · CHF ${chf(o.x.sa)}</b> ${esc(o.x.text.slice(0, 50))}
      <em class="muted" style="display:block;font-style:normal">in der App: ${esc(dShort(o.unsure.d))} · CHF ${chf(dupVal(o.unsure))} ${esc(String(o.unsure.n || '').slice(0, 40))} (${dupSrc(o.unsure) === 'wallet' ? 'Wallet' : dupSrc(o.unsure) === 'bank' ? 'Bankdatei' : 'von Hand'})</em></span></label>`;
    $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', `<details class="fiunbox" style="margin-top:10px" open><summary><b>${X.unsure} vielleicht schon vorhanden – werden nicht übernommen</b></summary>
      <p class="small muted">Ähnliche Buchung in der App (Datum oder Betrag leicht anders). Nur abhaken, wenn es wirklich eine zweite Zahlung ist.</p>
      <div class="fiunlist">${L.map((o) => row(o, X.rows.indexOf(o))).join('')}</div></details>`);
  }, 20);
  return r; })(fiPreview);
document.addEventListener('change', e => { const i = e.target?.dataset?.fiun; if(i == null || !S._fiX) return; const r = S._fiX.rows[+i]; if(r) r.take = e.target.checked; });
fiApply = (prev => function(P, X, withRec){
  let held = 0;
  for(const r of X.rows) if(r.unsure && !r.take){ r.m = r.unsure; r.better = false; held++; }
  X.da += held;
  // Verknüpfen: diese Buchungen in der App entsprechen einer Bankzeile (gilt später nicht mehr als «doppelt»)
  for(const r of X.rows) if(r.m) r.m.bkLink = 1;
  const out = prev.apply(this, arguments);
  for(const r of X.rows) if(r.unsure && !r.take && r.m === r.unsure) r.m = null;
  return out; })(fiApply);
// ---- 2. Bisheriger Import (Wallet u. a.): aus anderer Quelle schon vorhanden → überspringen ----
bkApply = (prev => function(results){
  let skip = 0;
  try{ const used = new Set();
    for(const r of results || []){ if(r.err || !r.list) continue; const src = r.f?.wallet ? 'wallet' : 'bank';
      r.list = r.list.filter(x => { const acc = r.f?.wallet ? D.accMap?.['wallet:' + (x.wacc || 'Wallet')] : D.accMap?.[r.f?.accKey]; if(!acc) return true;
        const t = D.tx.find(t => !used.has(t.id) && !t.planned && (t.bacc || t.acc) === acc && dupSrc(t) !== src && dupSrc(t) !== 'hand' && dupSimilar(t, x, {days:3}));
        if(t){ used.add(t.id); skip++; return false; } return true; }); } }catch(e){ console.warn(e); }
  const out = prev.apply(this, arguments);
  if(skip) setTimeout(() => $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', `<p class="small"><b>${skip}</b> Buchungen waren aus einer anderen Quelle (Wallet bzw. Bankdatei) schon da und wurden nicht nochmals übernommen.</p>`), 30);
  return out; })(bkApply);
// ---- 3. Bereinigen (rückwirkend 2 Monate; ältere Buchungen bleiben unangetastet) ----
var DUP_MONTHS = 2;
var dupFrom = () => { const t = todayIso(), ym = ymAdd(t.slice(0, 7), -DUP_MONTHS); return ym + '-' + String(Math.min(+t.slice(8), +mEnd(ym).slice(8))).padStart(2, '0'); };
function dupFind(){
  const pairs = [], used = new Set(), byAcc = {}, from = dupFrom();
  for(const t of D.tx){ if(t.planned || t.vorm || t.d < dAdd(from, -3)) continue; (byAcc[t.bacc || t.acc] ??= []).push(t); }
  for(const L of Object.values(byAcc)){
    const bank = L.filter(t => dupSrc(t) === 'bank'), other = L.filter(t => dupSrc(t) !== 'bank' && !t.bkLink);
    for(const b of bank.sort((p, q) => p.d.localeCompare(q.d))){ if(used.has(b.id) || b.d < from) continue;
      const x = {d:b.d, sa:dupVal(b), text:b.n || '', tr:isTr(b)};
      const cand = other.filter(t => !used.has(t.id) && dupSimilar(t, x, {days:3})).sort((p, q) => Math.abs(dupVal(p) - x.sa) - Math.abs(dupVal(q) - x.sa) || Math.abs(bkDayDiff(p.d, x.d)) - Math.abs(bkDayDiff(q.d, x.d)))[0];
      if(cand){ used.add(cand.id); used.add(b.id); pairs.push({dup:b, keep:cand}); } } }
  return pairs.sort((p, q) => q.dup.d.localeCompare(p.dup.d));
}
function dupClean(pairs){
  const snap = JSON.stringify(D), ids = new Set(pairs.map(p => p.dup.id)), at = new Date().toISOString();
  for(const {dup, keep} of pairs){
    if(isTr(dup) && !isTr(keep)){ keep.c = BK_TRANSFER; keep.a = 0; if(dup.toAcc && !keep.toAcc) keep.toAcc = dup.toAcc; }
    else if((!keep.c || keep.c === '_offen') && dup.c && dup.c !== '_offen'){ keep.c = dup.c; keep.a = dup.c === '_inc' ? Math.abs(dupVal(keep)) : -dupVal(keep); }
    (D.txArchiv ??= []).push({...dup, archAt:at, archWhy:'doppelt', dupOf:keep.id}); markDel(dup.id); }
  D.tx = D.tx.filter(t => !ids.has(t.id));
  try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){}
  calc(); save(); S.undo = {snap, label:`${pairs.length} doppelte Buchungen ins Archiv`};
  return pairs.length;
}
function dupDialog(auto){
  const P = dupFind(); S._dupP = P;
  if(!P.length){ if(!auto) toastMsg('Keine doppelten Buchungen gefunden.'); return; }
  const src = t => dupSrc(t) === 'wallet' ? 'Wallet' : dupSrc(t) === 'bank' ? 'Bankdatei' : 'von Hand';
  dialog(`<h3>${P.length} doppelte Buchungen gefunden</h3><p class="small" style="margin-top:-6px">Geprüft: die letzten ${DUP_MONTHS} Monate (ab ${esc(dShort(dupFrom()))}). Ältere Buchungen bleiben unverändert.</p>
    <p class="small muted" style="margin-top:-6px">Diese Zahlungen stehen zweimal in der App: einmal aus der Bankdatei, einmal aus Wallet bzw. von Hand. Die Buchung aus der Bankdatei kommt ins Archiv (nicht gelöscht, mit Rückgängig). Kategorie und Übertrag bleiben erhalten.</p>
    <div class="list dupl" style="max-height:50vh;overflow:auto">${P.map((p, i) => `<label class="chk small" style="align-items:flex-start"><input type="checkbox" data-dup="${i}" checked><span><b>${esc(accName(p.dup.bacc || p.dup.acc))}${p.other ? ` <span class="muted">(gehört zu ${esc(accName(p.keep.bacc || p.keep.acc))})</span>` : ""} · ${esc(dShort(p.dup.d))} · CHF ${chf(dupVal(p.dup))}</b> ${esc(String(p.dup.n || '').slice(0, 50))}
      <em class="muted" style="display:block;font-style:normal">bleibt: ${esc(dShort(p.keep.d))} · CHF ${chf(dupVal(p.keep))} ${esc(String(p.keep.n || '').slice(0, 40))} (${src(p.keep)})</em></span></label>`).join('')}</div>
    <div class="acts"><button class="btn" data-dlg="cancel">Später</button><button class="btn pri" data-dlg="ok">Doppelte ins Archiv</button></div>`,
  k => { if(k !== 'ok') return; const sel = P.filter((p, i) => $(`#dlg [data-dup="${i}"]`)?.checked); const n = dupClean(sel); setTimeout(() => { render(); toastMsg(`${n} doppelte Buchungen ins Archiv gelegt – Rückgängig möglich.`); }, 30); });
}
// nach jedem Import automatisch prüfen (Bankabgleich und bisheriger Weg)
fiDone = (prev => function(st){ const r = prev.apply(this, arguments);
  try{ const n = dupFind().length, rest = S._bxRest || []; S._bxRest = null;
    setTimeout(() => { const a = $('#dlgbody .acts'); if(!a) return;
      if(rest.length) a.insertAdjacentHTML('beforebegin', `<p class="small">Nicht mit importiert (anderes Format, z. B. Wallet): ${rest.map(esc).join(', ')} – bitte danach separat importieren.</p>`);
      if(n) a.insertAdjacentHTML('beforebegin', `<p class="small"><b>${n} doppelte Buchungen</b> von früher gefunden. <button class="btn sm" data-act="dupcheck">Jetzt prüfen</button></p>`); }, 40); }catch(e){ console.warn(e); }
  return r; })(fiDone);
vDaten2 = (prev => function(){ let n = 0; try{ n = dupFind().length; }catch(e){}
  return prev.apply(this, arguments) + `<section class="card mt" id="dupcard"><h3>Doppelte Buchungen</h3>
    <p class="small muted">${n ? `<b>${n}</b> Zahlungen stehen zweimal in der App (Bankdatei und Wallet bzw. von Hand).` : 'Keine doppelten Buchungen gefunden.'} Geprüft werden die letzten ${DUP_MONTHS} Monate.${(D.txArchiv || []).length ? ` Im Archiv: ${(D.txArchiv || []).length}.` : ''}</p>
    ${n ? '<button class="btn pri" data-act="dupcheck">Doppelte Buchungen prüfen</button>' : ''}</section>`; })(vDaten2);
document.addEventListener('click', e => { const a = e.target.closest('[data-act="dupcheck"]'); if(!a || !D) return; e.stopPropagation(); e.preventDefault(); if($('#dlg').open) $('#dlg').close(); setTimeout(() => dupDialog(false), 30); }, true);
// ---- «Bankdatei hochladen» (ein Konto für alle gewählten Dateien) ----
// Bisher landeten alle gewählten Dateien im gewählten Konto – auch Dateien anderer Konten. Erkennbare
// Bankdateien laufen jetzt über den Bankabgleich: jede Datei ihrem eigenen Konto, mit Vorschau. Das
// gewählte Konto gilt nur als Vorschlag, wenn genau eine Datei ohne bekannte Zuordnung gewählt ist.
bkUpRun = (prev => { const f = async function(files, acc, bankBal){
  try{ const parsed = [], rest = [];
    for(const file of [...files]){ let A = null; if(!/\.xls[xm]?$/i.test(file.name)){ try{ A = bxParse(file.name, await bkReadFile(file)); }catch(e){} } if(A) parsed.push(A); else rest.push(file); }
    if(!parsed.length) return prev.apply(this, arguments);
    if(parsed.length === 1 && files.length === 1 && acc && !D.accMap?.[parsed[0].key]) (D.accMap ??= {})[parsed[0].key] = acc;
    S._bxRest = rest.map(x => x.name); S._bxP = bxBuild(parsed);
    S._bxBefore = Object.fromEntries(D.accounts.map(a => [a.id, D.bal?.[a.id] ? r2(+D.bal[a.id].v) : NaN]));
    return fiAccDialog(S._bxP);
  }catch(e){ console.warn(e); return prev.apply(this, arguments); } }; f._alt = prev; return f; })(bkUpRun);
// Konto erraten: Übereinstimmung nur mit Buchungen aus Wallet bzw. von Hand zählen (nicht mit früheren
// Bankimporten, die evtl. im falschen Konto gelandet sind). Widerspricht eine klare Übereinstimmung der
// gemerkten Zuordnung, gilt die Übereinstimmung.
fiGuessAcc = (prev => function(a){
  const m = prev.apply(this, arguments);
  try{ if(!a.list?.length) return m; const sample = a.list.slice(-80), L = D.accounts.filter(x => !x.archived);
    const sc = L.map(x => ({id:x.id, s:sample.filter(r => (accCur(x) === 'CHF' ? txOfAmt(r.sa) : txOfAcc(x.id)).some(t => (t.bacc || t.acc) === x.id && dupSrc(t) !== 'bank' && dupSimilar(t, r, {days:3}))).length})).sort((p, q) => q.s - p.s);
    const best = sc[0]; if(best && best.id !== m && best.s >= Math.max(2, Math.ceil(sample.length * 0.25)) && best.s >= 2 * (sc.find(o => o.id === m)?.s || 0) && best.s > (sc[1]?.s || 0)) return best.id;
  }catch(e){ console.warn(e); }
  return m; })(fiGuessAcc);
// Doppelte auch über Konten hinweg (frühere Importe ins falsche Konto)
dupFind = (prev => function(){
  const pairs = prev.apply(this, arguments), used = new Set(pairs.flatMap(p => [p.dup.id, p.keep.id]));
  const from = dupFrom(), bank = D.tx.filter(t => !t.planned && !t.vorm && dupSrc(t) === 'bank' && !used.has(t.id) && t.d >= from);
  const idx = {}; for(const t of D.tx){ if(t.planned || t.vorm || used.has(t.id)) continue; (idx[Math.round(Math.abs(dupVal(t)) * 100)] ??= []).push(t); }
  for(const b of bank){ if(used.has(b.id)) continue; const v = dupVal(b), x = {d:b.d, sa:v, text:b.n || '', tr:isTr(b)}, acc = b.bacc || b.acc;
    const L = (idx[Math.round(Math.abs(v) * 100)] || []).filter(t => t.id !== b.id && !used.has(t.id) && (t.bacc || t.acc) !== acc && Math.sign(dupVal(t)) === Math.sign(v) && Math.abs(bkDayDiff(t.d, b.d)) <= 3);
    // a) Bankimport ↔ Wallet/von Hand im anderen Konto: gleicher Betrag und gleicher Händler
    const trx = t => isTr(t) || BK_TRANSFER_RX.test(t.n || '') || /dauerauftrag|übertrag|uebertrag|gutschrift|einzahlung|ladung/i.test(t.n || '');
    // nur frühere Bankimporte ohne Bankabgleich (fi) können im falschen Konto liegen; Gegenstück muss aus Wallet sein
    let k = (trx(b) || b.fi ? [] : L).find(t => dupSrc(t) === 'wallet' && !trx(t) && !t.bkLink && bxWords(x.text).some(w => bxWords((t.n || '') + ' ' + (t.note || '')).includes(w)));
    // b) zweimal dieselbe Bankzeile in verschiedenen Konten: die aus dem Bankabgleich bleibt
    if(!k && !b.fi) k = L.find(t => dupSrc(t) === 'bank' && t.fi && t.d === b.d && bkNorm(t.n || '').slice(0, 40) === bkNorm(b.n || '').slice(0, 40));
    if(k){ used.add(k.id); used.add(b.id); pairs.push({dup:b, keep:k, other:true}); } }
  return pairs.sort((p, q) => q.dup.d.localeCompare(p.dup.d)); })(dupFind);
// ---- Hochladen rückgängig: ins Archiv statt löschen; fehlerhafte Mehrfach-Uploads erkennen ----
function bkUndoArch(e){
  const ids = new Set(e.tx || []), at = new Date().toISOString(); let n = 0;
  S.undo = {snap:JSON.stringify(D), label:'Hochladen rückgängig'};
  D.tx = D.tx.filter(t => { if(!ids.has(t.id)) return true; (D.txArchiv ??= []).push({...t, archAt:at, archWhy:'hochladen-rueckgaengig', upload:e.id}); markDel(t.id); n++; return false; });
  if(e.balSet && JSON.stringify(D.bal?.[e.acc]) === JSON.stringify(e.balSet)){ if(e.balPrev) D.bal[e.acc] = e.balPrev; else delete D.bal[e.acc]; }
  // Zuordnung Datei → Konto aus diesem Hochladen vergessen (beim nächsten Mal neu erkennen)
  // bei mehreren Dateien wurden alle Dateien diesem Konto zugeordnet – diese Zuordnungen verwerfen
  if((e.files || []).length > 1) for(const [k, v] of Object.entries(D.accMap || {})) if(v === e.acc && /^(id|kopf):/.test(k)) delete D.accMap[k];
  e.undone = at; try{ if(typeof _atC === 'object') _atC.clear(); }catch(er){}
  calc(); save(); return n;
}
function bkBadUploads(){
  const live = new Set(D.tx.map(t => t.id)), dups = new Set(dupFind().map(p => p.dup.id));
  return (D.bkLog || []).filter(e => { if(e.undone) return false; const L = (e.tx || []).filter(id => live.has(id)); if(!L.length) return false;
    const d = L.filter(id => dups.has(id)).length;
    return (e.files || []).length > 1 || d >= Math.max(3, L.length * 0.3); });   // mehrere Dateien in ein Konto oder viele Doppelte
}
document.addEventListener('click', ev => { const a = ev.target.closest('[data-act="bkverundo"],[data-act="bkbadundo"]'); if(!a || !D) return; ev.stopImmediatePropagation(); ev.preventDefault();
  const e = (D.bkLog || []).find(x => x.id === a.dataset.id); if(!e) return; const ids = new Set(e.tx || []), n = D.tx.filter(t => ids.has(t.id)).length, A = D.accounts.find(x => x.id === e.acc);
  if($('#dlg').open) $('#dlg').close();
  setTimeout(() => dialog(`<h3>Hochladen rückgängig machen?</h3><p class="small">${esc((e.files || []).join(', '))} vom ${new Date(e.ts).toLocaleDateString('de-CH')} für <b>${esc(A?.name || '')}</b>: ${n} Buchung${n === 1 ? '' : 'en'}, die damit dazugekommen ${n === 1 ? 'ist' : 'sind'}, kommen ins Archiv (nicht gelöscht).${e.balSet ? ' Der Kontostand von vorher wird wiederhergestellt.' : ''}</p>
    <p class="small muted">Buchungen, die schon vorher in der App waren (z. B. aus Wallet), bleiben. Danach die Dateien nochmals hochladen – jede kommt dann in ihr eigenes Konto.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Ins Archiv</button></div>`,
  k => { if(k !== 'ok') return; const m = bkUndoArch(e); setTimeout(() => { render(); toastMsg(`${m} Buchungen ins Archiv gelegt – Rückgängig möglich.`); }, 30); }), 30);
}, true);
// Daten-Karte: fehlerhafte Mehrfach-Uploads zuerst anbieten
vDaten2 = (prev => function(){ const h = prev.apply(this, arguments); let B = []; try{ B = bkBadUploads(); }catch(e){}
  if(!B.length) return h;
  const card = `<section class="card mt" id="dupbad"><h3>Hochladen prüfen</h3><p class="small">Bei diesem Hochladen kamen Buchungen ins falsche Konto oder doppelt in die App (bis 1.99.1 landeten alle gewählten Dateien im gewählten Konto, und schon Vorhandenes wurde nicht immer erkannt). Am saubersten: rückgängig machen (ins Archiv) und die Dateien nochmals hochladen.</p>
    <div class="list">${B.map(e => `<div class="li small"><span class="sp"><b>${new Date(e.ts).toLocaleString('de-CH', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'})}</b> · ${e.files.length} Dateien → ${esc(accName(e.acc))} · ${e.neu} Buchungen</span><button class="btn sm pri" data-act="bkbadundo" data-id="${e.id}">Rückgängig</button></div>`).join('')}</div></section>`;
  return h.replace('<section class="card mt" id="dupcard">', card + '<section class="card mt" id="dupcard">'); })(vDaten2);
// ---- 4. Neues Hochladen behebt alte Fehler ----
// Die Bankdatei gilt für ihr Konto und ihren Zeitraum als massgebend. Früher von der App übernommene
// Bankbuchungen (Quelle Bankdatei, nicht über den Bankabgleich), die
//   – im falschen Konto liegen (dieselbe Zeile gehört laut Datei zu einem anderen Konto) oder
//   – doppelt sind (eine Zeile der Datei, aber mehrere passende Buchungen im Konto),
// kommen beim Import ins Archiv. Buchungen aus Wallet oder von Hand werden nie angefasst. Eine Kategorie
// bzw. ein Übertrag der archivierten Buchung geht auf die bleibende über. Abwählbar, mit Rückgängig.
var healOld = t => dupSrc(t) === 'bank' && !t.fi && !t.planned && !t.vorm;
function healFind(P, accOf){
  const rows = [], heal = new Map();
  for(const a of P.accs){ const acc = accOf[a.key]; if(!acc) continue; for(const x of a.list) rows.push({acc, x}); }
  if(!rows.length) return [];
  const lo = dAdd(rows.reduce((m, r) => r.x.d < m ? r.x.d : m, '9999'), -3), hi = dAdd(rows.reduce((m, r) => r.x.d > m ? r.x.d : m, '0000'), 3);
  const inR = D.tx.filter(t => !t.planned && !t.vorm && t.d >= lo && t.d <= hi), byAcc = {};
  for(const t of inR) (byAcc[t.bacc || t.acc] ??= []).push(t);
  // gleiche Zeile: Betrag genau (bei Revolut auch ohne Gebühr), Datum ± 1 Tag (Buchungs- oder Einkaufsdatum),
  // bei gleichem Händler bis ± 4 Tage (frühere Importe nahmen teils ein anderes Datum der Datei)
  const same = (t, x) => { const v = dupVal(t); if(!(Math.abs(v - x.sa) < 0.011 || (x.gross != null && Math.abs(v - x.gross) < 0.011))) return false;
    const dd = Math.min(Math.abs(bkDayDiff(t.d, x.d)), x.d2 ? Math.abs(bkDayDiff(t.d, x.d2)) : 99), word = bxWords(x.text).some(w => bxWords(t.n || '').includes(w));
    return (dd <= 1 && (dd === 0 || word)) || (dd <= 4 && word); };
  // a) gleiche Zeile, aber anderes Konto als laut Datei
  const accsOfFile = new Set(rows.map(r => r.acc));
  for(const t of inR){ if(!healOld(t)) continue; const R = rows.filter(r => same(t, r.x)); if(!R.length) continue;
    if(!R.some(r => r.acc === (t.bacc || t.acc))) heal.set(t.id, {t, why:'konto', to:R[0].acc}); }
  // b) doppelt im richtigen Konto: jede Dateizeile bekommt höchstens eine Buchung (Wallet/von Hand zuerst)
  const rank = t => dupSrc(t) !== 'bank' ? 0 : t.fi ? 1 : 2;
  for(const acc of accsOfFile){ const L = (byAcc[acc] || []).filter(t => !heal.has(t.id)), used = new Set(), R = rows.filter(r => r.acc === acc);
    const A = D.accounts.find(a => a.id === acc), fx = A && accCur(A) !== 'CHF';
    // Fremdwährung: Wallet speichert CHF → auch Kursverhältnis (0.9–1.15) am selben/nächsten Tag zählt
    const fit = (t, x) => dupSimilar(t, x, {days:3}) || same(t, x) || (fx && dupSrc(t) === 'wallet' && Math.abs(bkDayDiff(t.d, x.d)) <= 1 && (q => q >= 0.9 && q <= 1.15)(x.sa / dupVal(t)));
    for(const r of R){ const c = L.filter(t => !used.has(t.id) && fit(t, r.x)).sort((p, q) => rank(p) - rank(q) || Math.abs(bkDayDiff(p.d, r.x.d)) - Math.abs(bkDayDiff(q.d, r.x.d)))[0]; if(c){ used.add(c.id); r.keep = c; } }
    for(const t of L){ if(used.has(t.id) || !healOld(t)) continue;
      const r = R.find(r => r.keep && same(t, r.x)); if(r) heal.set(t.id, {t, why:'doppelt', keep:r.keep}); } }
  return [...heal.values()];
}
fiPlan = (prev => function(P, accOf, catOf){
  let H = []; try{ H = healFind(P, accOf); }catch(e){ console.warn(e); }
  if(!H.length){ const X = prev.apply(this, arguments); X.heal = []; return X; }
  const ids = new Set(H.map(h => h.t.id)), all = D.tx;
  D.tx = all.filter(t => !ids.has(t.id));          // für den Abgleich so tun, als wären sie schon weg
  try{ const X = prev.apply(this, arguments); X.heal = H; X.healOn = true; S._fiX = X; return X; } finally { D.tx = all; }
})(fiPlan);
fiPreview = (prev => function(){ const r = prev.apply(this, arguments);
  setTimeout(() => { const X = S._fiX; if(!X?.heal?.length || !$('#dlg')?.open || $('#fiheal')) return;
    const nk = X.heal.filter(h => h.why === 'konto').length, nd = X.heal.length - nk;
    $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', `<details id="fiheal" style="margin-top:10px"><summary><label class="chk" style="display:inline-flex"><input type="checkbox" id="fihealon" checked><b>${X.heal.length} alte Fehler beheben</b></label>
      <span class="small muted">${nk ? `${nk} im falschen Konto` : ''}${nk && nd ? ' · ' : ''}${nd ? `${nd} doppelt` : ''} – kommen ins Archiv</span></summary>
      <p class="small muted">Frühere Bankimporte, die laut diesen Dateien im falschen Konto liegen oder doppelt sind. Buchungen aus Wallet oder von Hand bleiben immer.</p>
      <div class="list small" style="max-height:30vh;overflow:auto">${X.heal.slice(0, 200).map(h => `<div class="li"><span class="sp">${esc(dShort(h.t.d))} · ${esc(String(h.t.n || '').slice(0, 45))} <em class="muted" style="font-style:normal">(${esc(accName(h.t.bacc || h.t.acc))}${h.why === 'konto' ? ` → gehört zu ${esc(accName(h.to))}` : ' · doppelt'})</em></span><span class="num">CHF ${chf(dupVal(h.t))}</span></div>`).join('')}</div></details>`);
  }, 25); return r; })(fiPreview);
document.addEventListener('change', e => { if(e.target?.id === 'fihealon' && S._fiX) S._fiX.healOn = e.target.checked; });
fiApply = (prev => function(P, X, withRec){
  const snap = JSON.stringify(D); let n = 0;
  if(X.heal?.length && X.healOn !== false){ const at = new Date().toISOString(), ids = new Set();
    for(const h of X.heal){ const t = h.t; if(!D.tx.includes(t)) continue;
      if(h.keep){ if(isTr(t) && !isTr(h.keep)){ h.keep.c = BK_TRANSFER; h.keep.a = 0; } else if((!h.keep.c || h.keep.c === '_offen') && t.c && t.c !== '_offen' && !isTr(t)){ h.keep.c = t.c; h.keep.a = t.c === '_inc' ? Math.abs(dupVal(h.keep)) : -dupVal(h.keep); } }
      (D.txArchiv ??= []).push({...t, archAt:at, archWhy:h.why === 'konto' ? 'falsches-konto' : 'doppelt'}); markDel(t.id); ids.add(t.id); n++; }
    D.tx = D.tx.filter(t => !ids.has(t.id));
    // Kontostand: ein früheres Hochladen ins falsche Konto hat dort auch den Stand gesetzt (z. B. Privatkonto =
    // Stand eines Revolut-Kontos). Steht dieser Stand noch unverändert, den Stand von vorher wiederherstellen.
    const moved = new Set(X.heal.filter(h => h.why === 'konto').map(h => h.t.id)); S._healBal = [];
    for(const e of D.bkLog || []){ if(e.undone || !e.balSet || !(e.tx || []).some(id => moved.has(id))) continue;
      if(JSON.stringify(D.bal?.[e.acc]) !== JSON.stringify(e.balSet)) continue;
      if(e.balPrev) D.bal[e.acc] = e.balPrev; else delete D.bal[e.acc];
      e.balUndone = at; S._healBal.push(e.acc); } }
  S._healN = n;                                   // vor dem Abschluss-Dialog setzen
  const out = prev.apply(this, arguments);
  if(n && S.undo) S.undo.snap = snap;
  return out; })(fiApply);
fiDone = (prev => function(st){ const r = prev.apply(this, arguments); const n = S._healN; S._healN = 0;
  const kb = (S._healBal || []).map(id => accName(id)); S._healBal = [];
  if(n) setTimeout(() => $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', `<p class="small"><b>${n} alte Fehler behoben</b> (falsches Konto bzw. doppelt) – im Archiv, Rückgängig möglich.${kb.length ? ` Falscher Kontostand von früher zurückgesetzt: ${kb.map(esc).join(', ')} – bitte dort den Stand aus der Bank-App prüfen.` : ''}</p>`), 35);
  return r; })(fiDone);
// ---- 5. Konto-Zuordnung absichern ----
// Bis 1.99.1 wurden beim Hochladen mehrerer Dateien ALLE Dateien dem gewählten Konto zugeordnet und so
// gemerkt. Zeigen mehrere verschiedene Dateien (IBAN/Karte/Revolut-Währung) auf dasselbe Konto, ist diese
// gemerkte Zuordnung unzuverlässig: dann neu erkennen (Name, gleiche Buchungen) statt sie zu übernehmen.
fiGuessAcc = (prev => function(a){
  const m0 = D.accMap?.[a.key];
  if(m0 && Object.entries(D.accMap).some(([k, v]) => v === m0 && k !== a.key && /^(id|revolut|kopf):/.test(k))){
    const keep = D.accMap[a.key]; delete D.accMap[a.key];
    try{ return prev.apply(this, arguments) || ''; } finally { D.accMap[a.key] = keep; } }
  return prev.apply(this, arguments); })(fiGuessAcc);
// Im Dialog: zwei Dateien auf dasselbe Konto oder kein Konto gewählt → deutlich markieren
function fiAccCheck(){
  const S2 = [...document.querySelectorAll('#dlg select[id^=fia]')]; if(!S2.length) return;
  const cnt = {}; for(const s of S2) if(s.value && s.value !== '_new') cnt[s.value] = (cnt[s.value] || 0) + 1;
  let dup = 0, none = 0;
  for(const s of S2){ const d = s.value && s.value !== '_new' && cnt[s.value] > 1, n = !s.value; dup += d; none += n;
    s.style.outline = d ? '2px solid var(--bad)' : n ? '2px solid var(--warn)' : ''; }
  let note = $('#fiaccnote'); if(!note){ S2[0].closest('label,div')?.parentElement?.insertAdjacentHTML('beforebegin', '<p class="small" id="fiaccnote"></p>'); note = $('#fiaccnote'); }
  if(note) note.innerHTML = dup ? '<b class="bad">Mehrere Dateien zeigen auf dasselbe Konto.</b> Jede Datei gehört zu ihrem eigenen Konto – bitte prüfen.' : none ? '<b>Bei einer Datei ist kein Konto gewählt</b> – sie wird nicht importiert.' : '';
}
fiAccDialog = (prev => function(P){ const r = prev.apply(this, arguments);
  setTimeout(() => { if(S._bxP === P){ const h = $('#dlgbody h3'); if(h) h.textContent = `Kontoauszüge: ${P.accs.length} Konten, ${P.accs.reduce((s, a) => s + a.list.length, 0)} Buchungen`; } fiAccCheck(); }, 20);
  return r; })(fiAccDialog);
document.addEventListener('change', e => { if(e.target?.matches?.('#dlg select[id^=fia]')) fiAccCheck(); });

// ---- 6. Doppelte aus allen Quellen (1.99.6) ----
// Bisher wurden nur Paare «Bankdatei ↔ Wallet/von Hand» erkannt. Doppelt entsteht aber auch so:
//   • eine Rechnung als bezahlt markiert, ein Beleg fotografiert oder von Hand erfasst – und dieselbe Zahlung kommt
//     danach aus Wallet oder der Bankdatei (oft in einem anderen Konto, z. B. Kreditkarte),
//   • derselbe Wallet-Export bzw. dieselbe Bankdatei zweimal mit leicht anderem Text übernommen.
// Rangfolge: Bankdatei > Wallet > Rechnung/Beleg/von Hand/MenuPilot. Die Buchung mit dem höheren Rang bleibt,
// Kategorie, Notiz, Labels und Beleg der anderen gehen auf sie über.
var dupRank = t => dupSrc(t) === 'bank' ? 3 : dupSrc(t) === 'wallet' ? 2 : 1;
var dupLow = t => dupRank(t) === 1;
// Konto passt: gleiches Konto – oder ein Beleg/eine Rechnung/MenuPilot ohne bewusst gewähltes Konto (Standardkonto),
// die in Wirklichkeit z. B. mit der Kreditkarte bezahlt wurde. Bewusst gewählte Konten (z. B. Bargeld) nie quer.
var dupAccOk = (low, acc) => (low.bacc || low.acc) === acc || (!low.bacc && low.acc === mainAcc().id && ['rechnung', 'foto', 'menupilot'].includes(low.src));
function dupMergeInto(keep, dup){
  if(isTr(dup) && !isTr(keep)){ keep.c = BK_TRANSFER; keep.a = 0; }
  else if((!keep.c || keep.c === '_offen') && dup.c && dup.c !== '_offen'){ keep.c = dup.c; keep.a = dup.c === '_inc' ? Math.abs(dupVal(keep)) : dup.c === BK_TRANSFER ? 0 : -dupVal(keep); }
  if(dup.tags?.length) keep.tags = [...new Set([...(keep.tags || []), ...dup.tags])];
  if(dup.note && !keep.note) keep.note = dup.note;
  if(D.att?.[dup.id] && !D.att[keep.id]){ D.att[keep.id] = D.att[dup.id]; delete D.att[dup.id]; }
  if(dup.bill){ const b = (D.bills || []).find(x => x.id === dup.bill); if(b) b.tx = keep.id; keep.bill = dup.bill; }
  if(dup.ok) keep.ok = 1;
}
dupFind = (prev => function(){
  const pairs = prev.apply(this, arguments), used = new Set(pairs.flatMap(p => [p.dup.id, p.keep.id])), from = S.dupAll ? '0000' : dupFrom();
  const L = D.tx.filter(t => !t.planned && !t.vorm && !used.has(t.id) && t.d >= dAdd(from, -7));
  const words = t => bxWords((t.n || '') + ' ' + (t.note || ''));
  // a) eigene Einträge (Rechnung, Beleg, von Hand, MenuPilot) ↔ Wallet/Bankdatei – auch in anderem Konto
  for(const low of L.filter(dupLow)){ if(used.has(low.id) || low.d < from || isTr(low)) continue; const v = dupVal(low), wl = words(low);
    const k = txOfAmt(v).filter(t => t !== low && !used.has(t.id) && !t.planned && !dupLow(t) && !isTr(t) && Math.sign(dupVal(t)) === Math.sign(v) && Math.abs(dupVal(t) - v) < 0.011 && Math.abs(bkDayDiff(t.d, low.d)) <= 7
      && dupAccOk(low, t.bacc || t.acc) && (Math.abs(bkDayDiff(t.d, low.d)) <= 2 || wl.some(w => words(t).includes(w)) || (low.c && low.c !== '_offen' && low.c === t.c)))
      .sort((p, q) => dupRank(q) - dupRank(p) || Math.abs(bkDayDiff(p.d, low.d)) - Math.abs(bkDayDiff(q.d, low.d)))[0];
    if(k){ used.add(k.id); used.add(low.id); pairs.push({dup:low, keep:k, own:true}); } }
  // b) dieselbe Bankzeile zweimal: einmal über den früheren Import, einmal über den Bankabgleich (fi).
  //    Zwei gleiche Zeilen aus derselben Datei sind echte Zahlungen (z. B. zweimal derselbe Kaffee) – nie doppelt.
  const seen = new Map();
  for(const t of L){ if(used.has(t.id) || t.d < from || dupSrc(t) !== 'bank') continue; const key = [t.bacc || t.acc, t.d, Math.round(dupVal(t) * 100)].join('|');
    const o = (seen.get(key) || []).find(o => !used.has(o.id) && !!o.fi !== !!t.fi && bxWords(o.n || '').some(w => bxWords(t.n || '').includes(w)));
    if(o){ const keep = o.fi ? o : t, dup = keep === o ? t : o; used.add(o.id); used.add(t.id); pairs.push({dup, keep, twice:true}); } else seen.set(key, [...(seen.get(key) || []), t]); }
  return pairs.sort((p, q) => q.dup.d.localeCompare(p.dup.d)); })(dupFind);
// Bereinigen: Angaben übernehmen (zusätzlich zur bisherigen Übernahme von Kategorie/Übertrag)
dupClean = (prev => function(pairs){ for(const p of pairs) try{ dupMergeInto(p.keep, p.dup); }catch(e){ console.warn(e); } return prev.apply(this, arguments); })(dupClean);
// Dialog: Grund pro Paar und «auch ältere prüfen»
dupDialog = (prev => function(auto){ const r = prev.apply(this, arguments);
  setTimeout(() => { const P = S._dupP || []; if(!$('#dlg')?.open) return;
    document.querySelectorAll('#dlg [data-dup]').forEach(cb => { const p = P[+cb.dataset.dup]; const em = cb.closest('label')?.querySelector('em'); if(!p || !em || em.dataset.wh) return; em.dataset.wh = 1;
      em.insertAdjacentHTML('beforeend', p.tm ? ' · gleicher Tag, gleiche Uhrzeit, gleicher Betrag – dieselbe Zahlung' : p.own ? ' · eigener Eintrag (Rechnung/Beleg/von Hand) – die Bank- bzw. Wallet-Buchung bleibt' : p.twice ? ' · dieselbe Bankzeile zweimal übernommen (früherer Import und Bankabgleich)' : ''); });
    if(!S.dupAll) $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', '<p class="small"><button class="btn sm ghost" data-act="dupall">Auch ältere als 2 Monate prüfen</button></p>'); }, 20);
  return r; })(dupDialog);
document.addEventListener('click', e => { const b = e.target.closest('[data-act="dupall"]'); if(!b) return; e.preventDefault(); e.stopPropagation(); S.dupAll = true; $('#dlg').close(); setTimeout(() => dupDialog(false), 30); }, true);
// Bei «Keine doppelten» trotzdem «ältere prüfen» anbieten
vDaten2 = (prev => function(){ const h = prev.apply(this, arguments);
  return h.replace(/(<section class="card mt" id="dupcard">[\s\S]*?)(<\/section>)/, (m, a, b) => a + (S.dupAll ? '' : '<p class="small"><button class="btn sm ghost" data-act="dupall">Auch ältere als 2 Monate prüfen</button></p>') + b); })(vDaten2);

// ---- 7. Beim Hochladen: eigene Einträge ersetzen statt verdoppeln ----
// Neue Bankzeile, zu der es schon einen eigenen Eintrag gibt (Rechnung bezahlt, Beleg, von Hand – auch in einem
// anderen Konto): genau gleicher Betrag, ± 7 Tage, gleicher Händler oder ± 2 Tage. Die Bankbuchung wird übernommen,
// der eigene Eintrag kommt ins Archiv; Kategorie, Notiz, Labels und Beleg gehen über.
fiPlan = (prev => function(P, accOf, catOf){ const X = prev.apply(this, arguments); X.repl = 0;
  try{ const used = new Set(X.rows.filter(r => r.m).map(r => r.m.id).concat(X.rows.filter(r => r.unsure).map(r => r.unsure.id)));
    for(const r of X.rows){ if(r.m || r.unsure || !r.acc || r.x.tr) continue; const wx = bxWords(r.x.text);
      const t = txOfAmt(r.x.sa).find(t => !used.has(t.id) && dupLow(t) && !t.planned && !isTr(t) && Math.abs(dupVal(t) - r.x.sa) < 0.011 && Math.abs(bkDayDiff(t.d, r.x.d)) <= 7
        && dupAccOk(t, r.acc) && (wx.some(w => bxWords((t.n || '') + ' ' + (t.note || '')).includes(w)) || (['rechnung', 'foto', 'menupilot'].includes(t.src) && Math.abs(bkDayDiff(t.d, r.x.d)) <= 2)));
      if(t){ used.add(t.id); r.repl = t; if((!r.cat || r.cat === '_offen') && t.c && t.c !== '_offen') r.cat = t.c; X.repl++; } } }catch(e){ console.warn(e); }
  return X; })(fiPlan);
fiPreview = (prev => function(){ const r = prev.apply(this, arguments);
  setTimeout(() => { const X = S._fiX; if(!X?.repl || !$('#dlg')?.open || $('#firepl')) return;
    $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', `<p class="small" id="firepl"><b>${X.repl} eigene Einträge</b> (Rechnung bezahlt, Beleg, von Hand) werden durch die Bankbuchung ersetzt – nicht doppelt. Kategorie und Beleg bleiben erhalten.</p>`); }, 30);
  return r; })(fiPreview);
fiApply = (prev => function(P, X, withRec){ const snap = JSON.stringify(D); const out = prev.apply(this, arguments);
  try{ const at = new Date().toISOString(), ids = new Set(); let n = 0;
    for(const r of X.rows){ if(!r.repl || !D.tx.includes(r.repl)) continue;
      const nt = txOfAcc(r.acc).find(t => t.fi && t.d === r.x.d && Math.abs(+t.sa - r.x.sa) < 0.011 && !ids.has(t.id)); if(!nt) continue;
      dupMergeInto(nt, r.repl); (D.txArchiv ??= []).push({...r.repl, archAt:at, archWhy:'ersetzt-durch-bank', dupOf:nt.id}); markDel(r.repl.id); ids.add(r.repl.id); n++; }
    if(n){ D.tx = D.tx.filter(t => !ids.has(t.id)); if(S.undo) S.undo.snap = snap; calc(); save(); S._replN = n; } }catch(e){ console.warn(e); }
  return out; })(fiApply);
fiDone = (prev => function(st){ const r = prev.apply(this, arguments); const n = S._fiX?.repl || 0;
  if(n) setTimeout(() => $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', `<p class="small"><b>${n} eigene Einträge</b> durch die Bankbuchung ersetzt (im Archiv) – nicht doppelt.</p>`), 50);
  return r; })(fiDone);
// ---- 8. Weitere Prüfung unter Daten: Überträge ohne Gegenbuchung, ohne Kategorie (letzte 2 Monate) ----
function chkData(){
  const from = dupFrom(), L = D.tx.filter(t => !t.planned && !t.vorm && t.d >= from && t.d <= todayIso());
  const own = new Set(D.accounts.map(a => a.id));
  const trOpen = L.filter(t => isTr(t) && fxCurOf(t.bacc || t.acc) === 'CHF' && !txOfAmt(dupVal(t)).some(u => u !== t && isTr(u) && (u.bacc || u.acc) !== (t.bacc || t.acc) && own.has(u.bacc || u.acc) && Math.abs(dupVal(u) + dupVal(t)) < 0.011 && Math.abs(bkDayDiff(u.d, t.d)) <= 4));
  return {trOpen, noCat:L.filter(t => !t.c || t.c === '_offen')};
}
vDaten2 = (prev => function(){ const h = prev.apply(this, arguments);
  try{ const c = chkData(); if(!c.trOpen.length && !c.noCat.length) return h;
    const box = `<p class="small" style="margin-top:8px"><b>Weitere Hinweise (letzte 2 Monate):</b>${c.trOpen.length ? `<br>${c.trOpen.length} Überträge ohne Gegenbuchung auf einem anderen eigenen Konto – z. B. ${c.trOpen.slice(0, 3).map(t => esc(dShort(t.d) + ' CHF ' + chf(dupVal(t)))).join(', ')}. Meist fehlt der Kontoauszug des anderen Kontos.` : ''}${c.noCat.length ? `<br>${c.noCat.length} Buchungen ohne Kategorie – <a href="#" data-go="buchungen">in Buchungen zuordnen</a>.` : ''}</p>`;
    return h.replace(/(<section class="card mt" id="dupcard">[\s\S]*?)(<\/section>)/, (m, a, b) => a + box + b); }catch(e){ console.warn(e); return h; } })(vDaten2);
