/* ---------- Wie Wallet, Etappe 1 und 2 (1.99.4) ----------
   Schnell erfassen und ordnen – die Funktionen, die bisher fehlten:
   • Rechner im Betragsfeld: «12.50+8.20» oder «3*4.50» wird beim Tippen ausgerechnet (Vorschau «= 20.70»).
   • Vorlagen: häufige Buchungen als Vorlage speichern; bei «Neue Buchung» oben antippen = alles ausgefüllt.
   • Duplizieren: eine Buchung als neue Buchung (heutiges Datum) übernehmen.
   • Beleg: Foto oder Bild an eine Buchung hängen (verkleinert, liegt mit den Daten verschlüsselt auf dem Gerät).
   • Bestätigen: Buchung als geprüft markieren (✓), z. B. nach dem Abgleich mit der Bank.
   • Mehrere Buchungen auf einmal: in Buchungen «Auswählen» → Kategorie, Konto, Label, Bestätigen, Archivieren.
   • Garantien: Gekauftes mit Garantiedauer erfassen (optional mit Beleg), Erinnerung 30 Tage vor Ablauf.
   Archivieren statt löschen: ausgewählte Buchungen kommen ins Archiv (D.txArchiv), Rückgängig möglich. */

// ---------- Rechner im Betragsfeld: Vorschau ----------
var wlExpr = s => /[0-9][+\-*/]|[()]/.test(String(s || '').replace(/^[-=]/, ''));
document.addEventListener('input', e => { const el = e.target; if(el?.id !== 'fa') return;
  let h = $('#facalc'); if(!h){ el.insertAdjacentHTML('afterend', '<span class="small muted" id="facalc" style="display:block;min-height:18px"></span>'); h = $('#facalc'); }
  const v = parseNum(el.value); h.textContent = wlExpr(el.value) ? (isFinite(v) && !isNaN(v) ? '= ' + chf(v) : 'Rechnung unvollständig') : ''; });

// ---------- Vorlagen ----------
var wlTpls = () => (D.tpl ??= []);
function wlTplFrom(t){ return {id:uid(), name:(t.n || bkName(t.c) || 'Vorlage').slice(0, 40), c:t.c || '', a:+t.a || 0, acc:t.acc || '', n:t.n || '', tags:(t.tags || []).slice(), toAcc:t.toAcc || ''}; }
function wlTplRow(){
  const L = wlTpls(); if(!L.length) return `<p class="small muted" id="wltpl" style="margin:0 0 6px">Tipp: Eine bestehende Buchung öffnen und «Als Vorlage» antippen – dann ist sie hier mit einem Tipp ausgefüllt.</p>`;
  return `<div id="wltpl" style="margin:0 0 10px"><div class="small muted" style="margin-bottom:4px">Vorlagen</div><div class="chips" style="display:flex;flex-wrap:wrap;gap:6px">${L.map(v => `<button type="button" class="chip" data-wltpl="${v.id}">${esc(v.name)}${v.a ? ` · ${chf(v.a)}` : ''}</button>`).join('')}<button type="button" class="chip" data-wltplman="1">Vorlagen verwalten</button></div></div>`;
}
// ---------- Knöpfe im Buchungsdialog ----------
txDialog = (prev => function(t, preset = {}, onDone){
  const r = prev.apply(this, arguments);
  try{ const body = $('#dlgbody'), h = body?.querySelector('h3');
    if(!t){ h?.insertAdjacentHTML('afterend', wlTplRow()); const ft = $('#ftags'); if(ft && preset?.tags?.length && !ft.value) ft.value = preset.tags.join(', '); }
    else if(D.tx.includes(t)){
      const att = D.att?.[t.id];
      body.querySelector('.acts')?.insertAdjacentHTML('beforebegin', `<div class="wlbar" style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 10px">
        <button type="button" class="chip" data-wlact="dup" data-id="${t.id}">Duplizieren</button>
        <button type="button" class="chip" data-wlact="tpl" data-id="${t.id}">Als Vorlage</button>
        <button type="button" class="chip" data-wlact="att" data-id="${t.id}">${att ? 'Beleg ansehen' : 'Beleg anhängen'}</button>
        <button type="button" class="chip ${t.ok ? 'on' : ''}" data-wlact="ok" data-id="${t.id}">${t.ok ? '✓ Bestätigt' : 'Bestätigen'}</button>
        <button type="button" class="chip" data-wlact="gar" data-id="${t.id}">Garantie erfassen</button></div>`);
    }
    const fa = $('#fa'); if(fa && !fa.placeholder.includes('+')) fa.placeholder = 'z. B. 45.50 oder 12.50+8';
  }catch(e){ console.warn(e); }
  return r; })(txDialog);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-wltpl],[data-wltplman],[data-wlact]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation();
  if(b.dataset.wltpl){ const v = wlTpls().find(x => x.id === b.dataset.wltpl); if(!v) return; $('#dlg').close();
    setTimeout(() => txDialog(null, {c:v.c, a:v.a || '', acc:v.acc || mainAcc().id, n:v.n, tags:v.tags.slice(), toAcc:v.toAcc || undefined}), 20); return; }
  if(b.dataset.wltplman){ $('#dlg').close(); setTimeout(wlTplManage, 20); return; }
  const t = D.tx.find(x => x.id === b.dataset.id); if(!t) return; const k = b.dataset.wlact;
  if(k === 'dup'){ $('#dlg').close(); setTimeout(() => txDialog(null, {c:t.c, a:t.a, acc:t.acc, n:t.n, tags:(t.tags || []).slice(), toAcc:t.toAcc, d:todayIso()}), 20); toastMsg('Kopie – Datum heute, bitte prüfen und speichern'); }
  else if(k === 'tpl'){ const v = wlTplFrom(t); wlTpls().push(v); save(); b.textContent = '✓ Vorlage gespeichert'; b.disabled = true; }
  else if(k === 'ok'){ t.ok = t.ok ? 0 : 1; if(!t.ok) delete t.ok; save(); b.classList.toggle('on', !!t.ok); b.textContent = t.ok ? '✓ Bestätigt' : 'Bestätigen'; }
  else if(k === 'att'){ if(D.att?.[t.id]) wlAttShow(t); else wlAttPick(t, () => { b.textContent = 'Beleg ansehen'; }); }
  else if(k === 'gar'){ $('#dlg').close(); setTimeout(() => wlGarDialog(null, t), 20); }
}, true);
function wlTplManage(){
  const L = wlTpls();
  dialog(`<h3>Vorlagen</h3><p class="small muted" style="margin-top:-6px">Erscheinen oben bei «Neue Buchung». Neue Vorlagen: Buchung öffnen → «Als Vorlage».</p>
    <div class="list">${L.map(v => `<div class="li"><span class="sp"><b>${esc(v.name)}</b><em class="muted" style="display:block;font-style:normal">${esc(bkName(v.c))}${v.a ? ' · CHF ' + chf(v.a) : ''}</em></span>
      <input class="in" style="max-width:180px" data-wlname="${v.id}" value="${esc(v.name)}" aria-label="Name"><button type="button" class="btn sm ghost" data-wldel="${v.id}">Entfernen</button></div>`).join('') || '<p class="small muted">Noch keine Vorlagen.</p>'}</div>
    <div class="acts"><button class="btn pri" data-dlg="ok">Fertig</button></div>`,
  k => { for(const el of document.querySelectorAll('[data-wlname]')){ const v = L.find(x => x.id === el.dataset.wlname); if(v && el.value.trim()) v.name = el.value.trim().slice(0, 40); } });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-wldel]'); if(!b) return; e.preventDefault(); D.tpl = wlTpls().filter(v => v.id !== b.dataset.wldel); b.closest('.li')?.remove(); save(); });

// ---------- Beleg an Buchung ----------
function wlImg(file, cb){
  const rd = new FileReader(); rd.onload = () => { const img = new Image(); img.onload = () => {
    const k = Math.min(1, 1400 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); let q = .7, u = c.toDataURL('image/jpeg', q); while(u.length > 350000 && q > .3){ q -= .1; u = c.toDataURL('image/jpeg', q); } cb(u); };
    img.onerror = () => toastMsg('Bild konnte nicht gelesen werden'); img.src = rd.result; }; rd.readAsDataURL(file);
}
function wlAttPick(t, done){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.setAttribute('capture', 'environment');
  inp.onchange = () => { const f = inp.files?.[0]; if(!f) return; wlImg(f, u => { (D.att ??= {})[t.id] = u; save(); toastMsg('Beleg angehängt'); done?.(); }); }; inp.click();
}
function wlAttShow(t){
  const u = D.att?.[t.id]; if(!u) return;
  dialog(`<h3>Beleg</h3><p class="small muted" style="margin-top:-6px">${esc(dShort(t.d))} · ${esc(t.n || bkName(t.c))} · CHF ${chf(t.a)}</p><img src="${u}" alt="Beleg" style="max-width:100%;border-radius:10px;border:1px solid var(--line)">
    <div class="acts"><button class="btn danger" data-dlg="del">Beleg entfernen</button><span class="sp"></span><button class="btn pri" data-dlg="cancel">Schliessen</button></div>`,
  k => { if(k === 'del'){ (D.txArchiv ??= []); D.attArchiv = Object.assign(D.attArchiv || {}, {[t.id]:u}); delete D.att[t.id]; } });
}

// ---------- Mehrere Buchungen auf einmal ----------
S.wlSel = null;
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'buchungen'){
    const bp = document.querySelector('#main .bfilt') || document.querySelector('#main .bper');
    if(bp && !$('#wlselbtn')) bp.insertAdjacentHTML('afterend', `<button type="button" class="btn sm ghost" id="wlselbtn" data-act="wlsel" style="margin:6px 0">${S.wlSel ? 'Auswahl beenden' : 'Auswählen (mehrere bearbeiten)'}</button>`);
    // Häkchen, Beleg und Auswahl in den Zeilen
    for(const row of document.querySelectorAll('#main [data-act="edittx"][data-id], #main [data-act="mapcats"][data-id]')){
      const t = D.tx.find(x => x.id === row.dataset.id); if(!t) continue; const mid = row.querySelector('.wmid b, .txt');
      if(mid && !row.querySelector('.wlmark')) mid.insertAdjacentHTML('beforeend', `<span class="wlmark small" style="margin-left:6px;color:var(--ok)">${t.ok ? '✓' : ''}${D.att?.[t.id] ? ' 📎' : ''}</span>`);
      row.classList.toggle('wlsel-on', !!S.wlSel?.has(t.id)); if(S.wlSel && !row.querySelector('.wlchk')) row.insertAdjacentHTML('afterbegin', `<input type="checkbox" class="wlchk" tabindex="-1" ${S.wlSel.has(t.id) ? 'checked' : ''} aria-label="Auswählen" style="margin-right:8px;width:20px;height:20px">`); }
    wlSelBar(); } else $('#wlselbar')?.remove(); }catch(e){ console.warn(e); }
  return r; })(render);
function wlSelBar(){
  let bar = $('#wlselbar'); if(!S.wlSel){ bar?.remove(); return; }
  const n = S.wlSel.size, html = `<b>${n} ausgewählt</b><button class="btn sm" data-wlbulk="cat">Kategorie</button><button class="btn sm" data-wlbulk="acc">Konto</button><button class="btn sm" data-wlbulk="tag">Label</button><button class="btn sm" data-wlbulk="ok">Bestätigen</button><button class="btn sm" data-wlbulk="arch">Archivieren</button><button class="btn sm ghost" data-wlbulk="all">Alle sichtbaren</button><button class="btn sm ghost" data-act="wlsel">Fertig</button>`;
  if(!bar){ document.body.insertAdjacentHTML('beforeend', `<div id="wlselbar" role="toolbar" aria-label="Auswahl bearbeiten"></div>`); bar = $('#wlselbar'); }
  bar.innerHTML = html; bar.querySelectorAll('[data-wlbulk]').forEach(x => { if(x.dataset.wlbulk !== 'all') x.disabled = !n; });
}
// auf window (Capture): läuft vor allen anderen Klick-Behandlungen, damit ein Klick im Auswahlmodus nur auswählt
window.addEventListener('click', e => {
  const s = e.target.closest('[data-act="wlsel"]'); if(s){ e.preventDefault(); e.stopPropagation(); S.wlSel = S.wlSel ? null : new Set(); $('#wlselbtn')?.remove(); render(); return; }
  if(!S.wlSel) return;
  const row = e.target.closest('#main [data-act="edittx"][data-id], #main [data-act="mapcats"][data-id]');
  if(row){ e.preventDefault(); e.stopPropagation(); const id = row.dataset.id; S.wlSel.has(id) ? S.wlSel.delete(id) : S.wlSel.add(id);
    row.classList.toggle('wlsel-on', S.wlSel.has(id)); const c = row.querySelector('.wlchk'); if(c) c.checked = S.wlSel.has(id); wlSelBar(); return; }
  const b = e.target.closest('[data-wlbulk]'); if(!b) return; e.preventDefault(); e.stopPropagation(); wlBulk(b.dataset.wlbulk);
}, true);
function wlBulk(k){
  const L = D.tx.filter(t => S.wlSel.has(t.id)), done = msg => { calc(); save(); S.wlSel = new Set(); render(); toastMsg(msg + ' – Rückgängig möglich'); };
  if(k === 'all'){ document.querySelectorAll('#main [data-act="edittx"][data-id], #main [data-act="mapcats"][data-id]').forEach(r => S.wlSel.add(r.dataset.id)); render(); return; }
  if(!L.length) return; const snap = JSON.stringify(D);
  if(k === 'ok'){ L.forEach(t => t.ok = 1); S.undo = {snap, label:'Bestätigen'}; return done(`${L.length} bestätigt`); }
  if(k === 'arch'){ const at = new Date().toISOString(), ids = new Set(L.map(t => t.id)); for(const t of L){ (D.txArchiv ??= []).push({...t, archAt:at, archWhy:'von-hand'}); markDel(t.id); }
    D.tx = D.tx.filter(t => !ids.has(t.id)); S.undo = {snap, label:'Archivieren'}; return done(`${L.length} ins Archiv`); }
  const field = k === 'cat' ? `<label class="f">Kategorie<select id="wlbv">${catOptions('')}</select></label>`
    : k === 'acc' ? `<label class="f">Konto<select id="wlbv">${activeAccs().map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}</select></label>`
    : `<label class="f">Label hinzufügen<input id="wlbv" placeholder="z. B. ferien-2026"></label>`;
  dialog(`<h3>${L.length} Buchungen ändern</h3>${field}<div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Übernehmen</button></div>`, x => {
    if(x !== 'ok') return; const v = val('wlbv').trim(); if(!v) return false; S.undo = {snap, label:'Mehrere ändern'};
    for(const t of L){ if(k === 'cat'){ const tr = v === BK_TRANSFER; t.c = v; if(t.imp){ t.a = v === '_inc' ? Math.abs(+t.sa) : tr ? 0 : -(+t.sa); } }
      else if(k === 'acc'){ if(t.imp) t.bacc = v; else t.acc = v; }
      else { const g = kTags(v); t.tags = [...new Set([...(t.tags || []), ...g])]; } }
    setTimeout(() => done(`${L.length} geändert`), 10); });
}

// ---------- Garantien ----------
var wlGar = () => (D.gar ??= []);
var wlGarEnd = g => { const d = new Date(g.kauf + 'T12:00:00'); d.setMonth(d.getMonth() + (+g.monate || 0)); return d.toISOString().slice(0, 10); };
function wlGarDialog(g, t){
  const isNew = !g; g = g || {id:uid(), name:t?.n || '', kauf:t?.d || todayIso(), preis:t ? Math.abs(+t.a || +t.sa || 0) : '', monate:24, haendler:'', txId:t?.id || ''};
  dialog(`<h3>${isNew ? 'Garantie erfassen' : 'Garantie'}</h3>
    <label class="f">Gegenstand<input id="gn" value="${esc(g.name)}" placeholder="z. B. Waschmaschine"></label>
    <label class="f">Kaufdatum<input id="gk" type="date" value="${g.kauf}"></label>
    <label class="f">Garantie (Monate)<input id="gm" inputmode="numeric" value="${g.monate}"></label>
    <label class="f">Preis CHF<input id="gp" inputmode="decimal" value="${g.preis === '' ? '' : chf(g.preis)}"></label>
    <label class="f">Händler<input id="gh" value="${esc(g.haendler || '')}" placeholder="optional"></label>
    ${g.txId && D.att?.[g.txId] ? '<p class="small">Beleg: an der Buchung angehängt ✓</p>' : g.txId ? '<p class="small muted">Tipp: Den Kaufbeleg an der Buchung anhängen («Beleg anhängen»).</p>' : ''}
    <div class="acts">${isNew ? '' : '<button class="btn danger" data-dlg="del">Entfernen</button><span class="sp"></span>'}<button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Speichern</button></div>`,
  k => { if(k === 'del'){ D.gar = wlGar().filter(x => x !== g); (D.garArchiv ??= []).push(g); return; }
    const name = val('gn').trim(), m = parseInt(val('gm'), 10); if(!name || !val('gk') || !(m > 0)){ toastMsg('Gegenstand, Kaufdatum und Monate angeben'); return false; }
    Object.assign(g, {name, kauf:val('gk'), monate:m, preis:parseNum(val('gp')) || 0, haendler:val('gh').trim()}); if(isNew) wlGar().push(g); });
}
function wlGarCard(){
  const L = wlGar().slice().sort((a, b) => wlGarEnd(a).localeCompare(wlGarEnd(b))), today = todayIso();
  return `<section class="card mt" id="garcard"><div style="display:flex;align-items:center;gap:8px"><h3 class="sp" style="margin:0">Garantien</h3><button class="btn sm" data-act="garnew">Garantie erfassen</button></div>
    <p class="small muted">Erinnerung 30 Tage vor Ablauf. Beleg am besten an der Kauf-Buchung anhängen.</p>
    <div class="list">${L.map(g => { const end = wlGarEnd(g), left = dDiff(today, end); return `<div class="li" data-act="garopen" data-id="${g.id}" style="cursor:pointer"><span class="sp"><b>${esc(g.name)}</b>
      <em class="muted" style="display:block;font-style:normal">gekauft ${esc(dShort(g.kauf))}${g.haendler ? ' · ' + esc(g.haendler) : ''}${g.txId && D.att?.[g.txId] ? ' · 📎' : ''}</em></span>
      <span class="num ${left < 0 ? 'muted' : left <= 30 ? 'bad' : ''}">${left < 0 ? 'abgelaufen' : 'bis ' + dShort(end)}</span></div>`; }).join('') || '<p class="small muted">Noch keine Garantien.</p>'}</div></section>`;
}
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && (S.view === 'kaufen' || S.view === 'wuensche') && !$('#garcard')) $('#main')?.insertAdjacentHTML('beforeend', wlGarCard()); }catch(e){ console.warn(e); }
  return r; })(render);
document.addEventListener('click', e => { const a = e.target.closest('[data-act="garnew"],[data-act="garopen"]'); if(!a || !D) return; e.preventDefault(); e.stopPropagation();
  if(a.dataset.act === 'garnew') wlGarDialog(null); else { const g = wlGar().find(x => x.id === a.dataset.id); if(g) wlGarDialog(g); } }, true);
notifyItems = (prev => function(){ const r = prev.apply(this, arguments);
  try{ const now = Date.now(), det = !!D.settings.notifyDetail; let i = 0;
    for(const g of wlGar()){ const end = wlGarEnd(g); for(const [d, txt] of [[dAdd(end, -30), 'läuft in 30 Tagen ab'], [end, 'läuft heute ab']]){
      const at = new Date(d + 'T09:00:00').getTime(); if(at > now + 60000 && i < 20) r.push({id:2000 + i++, at, title:det ? 'Garantie' : 'Finanzen', text:det ? `${g.name}: Garantie ${txt}` : 'Eine Garantie läuft bald ab.'}); } }
  }catch(e){ console.warn(e); } return r; })(notifyItems);

// ---------- Ohne Wallet arbeiten (Etappe 4) ----------
// Pro Konto: letzter Kontoauszug, letzte Buchung, Kontostand von der Bank. Grün = aktuell (≤ 35 Tage).
// Erinnerung am 1. jedes Monats um 18:00: Kontoauszüge hochladen.
function wlReady(){
  const today = todayIso(), last = {}, lastBank = {};
  for(const t of D.tx){ const a = t.bacc || t.acc; if(!a) continue; if(!last[a] || t.d > last[a]) last[a] = t.d; if(t.src === 'bank' && (!lastBank[a] || t.d > lastBank[a])) lastBank[a] = t.d; }
  return activeAccs().filter(a => !a.archived && (last[a.id] || D.bal?.[a.id])).map(a => { const b = D.bal?.[a.id], lb = lastBank[a.id];
    const ok = !!lb && dDiff(lb, today) <= 35 && !!b && dDiff(b.d || '2000-01-01', today) <= 35;
    return {a, last:last[a.id], lastBank:lb, bal:b, ok}; });
}
function wlReadyCard(){
  const R = wlReady(); if(!R.length) return ''; const all = R.every(r => r.ok), wal = D.tx.some(t => t.src === 'wallet' && dDiff(t.d, todayIso()) <= 35);
  return `<section class="card mt" id="wlready"><h3>Ohne Wallet arbeiten</h3>
    <p class="small ${all ? '' : 'muted'}">${all ? '<b>Alle Konten sind mit Kontoauszügen aktuell.</b>' + (wal ? ' Wallet wird aber noch benutzt (Buchungen der letzten 35 Tage).' : ' Wallet wird nicht mehr gebraucht.') : 'Für jedes Konto regelmässig den Kontoauszug hochladen (Daten › Bankdatei hochladen). Grün = aktuell (höchstens 35 Tage alt).'}</p>
    <div class="list">${R.map(r => `<div class="li small"><span class="sp"><b>${esc(r.a.name)}</b><em class="muted" style="display:block;font-style:normal">${r.lastBank ? 'letzter Kontoauszug bis ' + esc(dShort(r.lastBank)) : 'noch kein Kontoauszug'}${r.bal ? ' · Stand ' + esc(dShort(r.bal.d || '')) : ' · kein Stand von der Bank'}</em></span>
      <span class="num" style="color:${r.ok ? 'var(--ok)' : 'var(--warn)'}">${r.ok ? '✓ aktuell' : 'nachführen'}</span></div>`).join('')}</div></section>`;
}
vDaten2 = (prev => function(){ const h = prev.apply(this, arguments); try{ return h + wlReadyCard(); }catch(e){ console.warn(e); return h; } })(vDaten2);
notifyItems = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D.settings.bkRemind !== false && wlReady().length){ const n = new Date(); const d = new Date(n.getFullYear(), n.getMonth() + (n.getDate() > 1 || n.getHours() >= 18 ? 1 : 0), 1, 18, 0);
    r.push({id:2100, at:d.getTime(), title:'Kontoauszüge hochladen', text:'Neuer Monat – lade die Kontoauszüge hoch, damit alle Konten aktuell sind.'}); } }catch(e){ console.warn(e); }
  return r; })(notifyItems);
