/* ---------- Buchungsdetails (1.99.13): maximale Information pro Buchung ----------
   Jede Buchung soll sagen: WER (Empfänger/Zahler), WOFÜR (Kategorie, Bemerkung), WOHER/WOHIN (Konto).
   - Empfänger/Zahler (t.pe) wird beim Import aus dem Buchungstext abgeleitet (t.pa = 1: automatisch) und kann
     im Buchungsdialog überschrieben werden. Bemerkung (t.nt) ist ein eigenes Feld: was wurde bezahlt.
   - Reiter «Angaben ergänzen» (Kategorien & Regeln): zeigt, was pro Buchung fehlt, mit Vorschlag aus der eigenen,
     bestätigten Geschichte. Nichts verlässt das Gerät; keine Online-Suche nach Händlern.
   - Neue Buchung von Hand: der Kontostand wird sofort nachgeführt und in einer Meldung genannt. */
var bdSkip = t => !!(t.planned || t.vorm || t.c === BK_TRANSFER);
var bdGeneric = /^(TWINT|KAUF|LASTSCHRIFT|GUTSCHRIFT|BARGELDBEZUG|KONTO|PREIS|LADUNG|ZINS|AUFTRAG|E-BANKING|ZAHLUNG|BELASTUNG|DAUERAUFTRAG|OHNE TEXT|DIGITAL|GOOGLE PAY|\d)/i;
var bdClean = x => x.replace(/^(twint\s+)?(kauf\s*\/\s*(dienstleistung|online-shopping)|kauf\s+digital\s+goods)\s*(vom\s*\d{1,2}\.\d{1,2}\.\d{2,4})?\s*/i, '');
function bdDerive(t){
  if(!t.imp) return '';
  const raw = bdClean(String(t.n || t.text || '').split(' · ')[0]), k = bkMerchant(raw);
  if(!k || bdGeneric.test(k)) return '';
  return typeof niceName === 'function' ? niceName(k) : k;
}
function bdAuto(){
  let n = 0;
  for(const t of D.tx){ if(t.pe !== undefined || bdSkip(t)) continue; const p = bdDerive(t); t.pe = p; if(p){ t.pa = 1; n++; } }
  return n;
}
function bdMissing(t){
  const m = []; if(bdSkip(t)) return m;
  if(!t.pe) m.push('Empfänger/Zahler');
  if(!acOk(t.c)) m.push('Kategorie');
  if(!(t.bacc || t.acc)) m.push('Konto');
  return m;
}
// Vorschlag nur aus bestätigten Kategorien (nicht aus automatisch Zugeordnetem, das noch niemand geprüft hat)
function bdHistory(){
  const h = {};
  for(const t of D.tx){ if(bdSkip(t) || !acOk(t.c) || t.c === '_inc' || (t.ai === 2 && !t.acOk)) continue;
    const k = bkMerchant(bdClean(String(t.n || t.text || '').split(' · ')[0])); if(!k || bdGeneric.test(k)) continue;
    const o = h[k] ??= {n: 0, c: {}}; o.n++; o.c[t.c] = (o.c[t.c] || 0) + 1; }
  return h;
}
function bdSuggest(t, H){
  const k = bkMerchant(bdClean(String(t.n || t.text || '').split(' · ')[0])), o = H[k]; if(!o) return null;
  const [c, n] = Object.entries(o.c).sort((a, b) => b[1] - a[1])[0];
  return {c, n, of: o.n, safe: n >= 2 && n / o.n >= 0.8};
}
function bdStats(){
  const L = D.tx.filter(t => !bdSkip(t)), miss = {'Empfänger/Zahler': 0, 'Kategorie': 0, 'Konto': 0}; let full = 0;
  for(const t of L){ const m = bdMissing(t); if(!m.length) full++; m.forEach(x => miss[x]++); }
  return {total: L.length, full, miss};
}
function vAngaben(){
  if(bdAuto()) save();
  const st = bdStats(), H = bdHistory(), withNt = D.tx.filter(t => !bdSkip(t) && t.nt).length;
  const all = D.tx.filter(t => bdMissing(t).length || (S.bdNt && !bdSkip(t) && !t.nt)).sort((a, b) => b.d.localeCompare(a.d));
  const rows = all.slice(0, S.bdShow || 40).map(t => {
    const m = bdMissing(t), sg = !acOk(t.c) ? bdSuggest(t, H) : null, out = t.imp ? t.sa : (t.c === '_inc' ? t.a : -t.a);
    return `<div class="li" style="align-items:center;gap:10px;flex-wrap:wrap"><div class="sp" style="min-width:60%"><b>${esc(t.pe || String(t.n || t.text || 'Ohne Text').split(' · ')[0].slice(0, 48))}</b>
      <div class="small muted">${new Date(t.d).toLocaleDateString('de-CH')} · ${esc(accName(bkAcc(t)))} · <b class="num">${chf(out)}</b></div>
      <div class="small" style="color:var(--warn)">Fehlt: ${m.join(', ') || 'Bemerkung'}</div></div>
      ${sg ? `<button class="btn sm" data-act="bdone" data-id="${t.id}">${esc(bkName(sg.c))} übernehmen</button>` : ''}
      <button class="btn sm ghost" data-act="edittx" data-id="${t.id}">Ergänzen</button></div>`; }).join('');
  const safeN = D.tx.filter(t => !bdSkip(t) && !acOk(t.c) && bdSuggest(t, H)?.safe).length, noBal = D.accounts.filter(a => typeof balMissing === 'function' && balMissing(a)).length;
  const pct = st.total ? Math.round(st.full / st.total * 100) : 100;
  return head('Angaben ergänzen', 'Pro Buchung: Wer hat bezahlt oder erhalten, wofür, von welchem Konto. Fehlendes siehst du hier und ergänzt es mit einem Tipp.') + `
    <div class="stats">${kpi('Vollständig', pct + ' %', st.full + ' von ' + st.total + ' Buchungen')}${kpi('Ohne Empfänger/Zahler', String(st.miss['Empfänger/Zahler']), 'oder nicht erkennbar')}${kpi('Ohne Kategorie', String(st.miss['Kategorie']), 'bitte zuordnen')}${kpi('Mit Bemerkung', String(withNt), 'was bezahlt wurde')}</div>
    ${safeN ? `<div class="hint row mt"><span class="sp"><b>${safeN} sichere Vorschläge.</b> <span class="small">Gleicher Händler, bisher immer dieselbe, von dir bestätigte Kategorie.</span></span><button class="btn sm" data-act="bdall">Alle übernehmen</button></div>` : ''}
    ${noBal ? `<div class="hint row mt"><span class="sp"><b>${noBal} Konto${noBal > 1 ? 'en' : ''} ohne Kontostand.</b> <span class="small">Einmal den Stand aus der Bank eintragen, danach rechnet die App jede Buchung genau ein.</span></span><button class="btn sm" data-go="konten">Konten</button></div>` : ''}
    <div class="card mt"><div class="row" style="margin-bottom:6px"><h3 class="sp" style="margin:0">Das fehlt noch</h3>
      <label class="small" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-act="bdnt" ${S.bdNt ? 'checked' : ''} style="width:auto;margin:0"> auch ohne Bemerkung</label></div>
      <div class="list">${rows || '<p class="muted">Alle Buchungen sind vollständig.</p>'}</div>
      ${all.length > (S.bdShow || 40) ? `<div class="row mt"><span class="sp small muted">${all.length} offen</span><button class="btn sm" data-act="bdmore">Weitere anzeigen</button></div>` : ''}</div>`;
}
TITLES.angaben = 'Angaben ergänzen';
CUSTOM_V.angaben = vAngaben;
(() => { const h = HUBS.find(x => x.k === 'kat'); if(h && !h.tabs.some(t => t[0] === 'angaben')) h.tabs.push(['angaben', 'Angaben ergänzen']); })();

function bdApply(t, c){ t.c = c; t.ai = 2; t.acSrc = 'bd'; }
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="bdone"],[data-act="bdall"],[data-act="bdmore"],[data-act="bdnt"]'); if(!a || !D) return;
  e.stopPropagation(); const k = a.dataset.act;
  if(k === 'bdnt'){ S.bdNt = a.checked; render(); return; }
  if(k === 'bdmore'){ S.bdShow = (S.bdShow || 40) + 60; render(); return; }
  const H = bdHistory(); let n = 0;
  if(k === 'bdone'){ const t = D.tx.find(x => x.id === a.dataset.id), s = t && bdSuggest(t, H); if(s){ bdApply(t, s.c); n = 1; } }
  else for(const t of D.tx){ if(bdSkip(t) || acOk(t.c)) continue; const s = bdSuggest(t, H); if(s?.safe){ bdApply(t, s.c); n++; } }
  if(n){ calc(); save(); toastMsg(n + (n > 1 ? ' Buchungen ergänzt.' : ' Buchung ergänzt.')); } render();
}, true);

// Buchungsdialog: Empfänger/Zahler und Bemerkung; neue Buchung nennt den neuen Kontostand
txDialog = (prev => function(t, preset = {}, onDone){
  const isNew = !t;
  const r = prev(t, preset, x => {
    try{ if(x){ const pe = document.getElementById('bdpe'), nt = document.getElementById('bdnt');
      if(pe){ const v = pe.value.trim().slice(0, 80); if(v !== (x.pe || '')){ x.pe = v; delete x.pa; } else if(x.pe === undefined) x.pe = v; }
      if(nt){ const v = nt.value.trim().slice(0, 200); if(v !== (x.nt || '')) delete x.na; if(v) x.nt = v; else delete x.nt; }
      for(const [k, id, len] of [['kn', 'bdkn', 40], ['ad', 'bdad', 120], ['bt', 'bdbt', 300], ['wi', 'bdwi', 500]]){ const el = document.getElementById(id); if(el){ const v = el.value.trim().slice(0, len); if(v) x[k] = v; else delete x[k]; } }
      if(isNew){ const a = D.accounts.find(q => q.id === (x.bacc || x.acc));
        if(a) setTimeout(() => { try{ toastMsg('Kontostand «' + a.name + '»: CHF ' + chf(accValRaw(a))); }catch(_){} }, 50); } } }catch(err){ console.error(err); }
    onDone?.(x); });
  try{ const fn = document.getElementById('fn')?.closest('label'); if(fn && !document.getElementById('bdpe')){
    const names = {}; for(const q of D.tx) if(q.pe) names[q.pe] = (names[q.pe] || 0) + 1;
    const top = Object.entries(names).sort((a, b) => b[1] - a[1]).slice(0, 40).map(q => `<option value="${esc(q[0])}">`).join('');
    fn.insertAdjacentHTML('beforebegin', `<label class="f">Empfänger / Zahler<input id="bdpe" list="bdpel" value="${esc(t?.pe || preset?.pe || '')}" placeholder="z. B. Migros, Arbeitgeber"><datalist id="bdpel">${top}</datalist></label>`);
    fn.insertAdjacentHTML('afterend', `<label class="f">Bemerkung (was wurde bezahlt?)<input id="bdnt" value="${esc(t?.nt || '')}" placeholder="optional, z. B. Geschenk für Anna"></label>
      <details ${t && (t.kn || t.ad || t.bt || t.wi) ? 'open' : ''} style="margin:0 0 10px"><summary class="small"><b>Angaben der Bank</b> <span class="muted">Kontonummer, Adresse, Buchungstext, weitere Information</span></summary>
      <label class="f">Kontonummer / IBAN der Gegenseite<input id="bdkn" value="${esc(t?.kn || '')}"></label>
      <label class="f">Adresse<input id="bdad" value="${esc(t?.ad || '')}"></label>
      <label class="f">Buchungstext<input id="bdbt" value="${esc(t?.bt || '')}"></label>
      <label class="f">Weitere Information<textarea id="bdwi" rows="2">${esc(t?.wi || '')}</textarea></label></details>`); } }catch(err){ console.warn(err); }
  return r; })(txDialog);

// Zeile in der Buchungsliste: Empfänger und Bemerkung zeigen, wenn sie nicht schon im Text stehen
bkTxRow = (prev => function(t){
  const h = prev.apply(this, arguments);
  try{ const bits = []; if(t.pe && !String(t.n || '').toLowerCase().includes(t.pe.toLowerCase())) bits.push(esc(t.pe)); if(t.nt && !(t.na && bkNorm(t.n || '').includes(bkNorm(t.nt)))) bits.push('✎ ' + esc(t.nt));
    if(bits.length) return h.replace(/(class="small muted">)/, '$1' + bits.join(' · ') + ' · '); }catch(e){}
  return h; })(bkTxRow);

// nach jedem Import fehlenden Empfänger/Zahler ergänzen
var bdAfter = prev => function(){ const r = prev.apply(this, arguments), fin = v => { try{ if(bdAuto()) save(); }catch(e){} return v; };
  return r && typeof r.then === 'function' ? r.then(fin) : fin(r); };
if(typeof bkApply === 'function') bkApply = bdAfter(bkApply);
if(typeof fiApply === 'function') fiApply = bdAfter(fiApply);
