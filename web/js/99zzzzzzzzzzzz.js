/* =====================================================================
   1.92.0  BANKDATEI PRO KONTO · EXCEL WIE VON DER BANK · ABGLEICH MIT DER BANK-APP
   - «Bankdatei hochladen» fragt zuerst das Konto (Auswahlliste), dann die Datei.
   - CSV oder Excel (.xlsx) so, wie das E-Banking sie liefert: Kopfzeile, Spalten,
     Excel-Datumszahlen und Vorzeichen erkennt die App selbst (Vorzeichen anhand
     der Saldo-Spalte geprüft).
   - Was schon in der App ist – auch aus Wallet oder einer früheren Datei –, wird
     übersprungen: gleiches Konto, gleicher Betrag, höchstens 3 Tage auseinander.
   - Überträge zwischen eigenen Konten: Gegenbuchung, eigene IBAN oder Kontoname im Text.
   - Abgleich: Kontostand laut Bank-App (oder Saldo in der Datei) gegen den Stand
     in der App; bei einer Differenz zeigt die App mögliche doppelte Buchungen.
   ===================================================================== */
var bkDayDiff = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === 10 && b.length === 10 ? dDiff(b, a) : Math.round((new Date(a+'T12:00:00') - new Date(b+'T12:00:00'))/864e5);
var BK_BANKS = /postfinance|ubs|raiffeisen|z(ü|ue)rcher kantonalbank|\bzkb\b|aargauische kantonalbank|\bakb\b|migros ?bank|\bneon\b|revolut|\byuh\b|valiant|bank cler|\bbekb\b|credit suisse|swissquote|wir bank|kantonalbank/i;

/* ---------- Kopfzeile und Spalten auch bei anderen Banken erkennen ---------- */
function bkDetectLenient(rows){
  const isH = r => { const H = r.map(c=>bkNorm(c)); return H.some(h=>/datum|date|valuta/.test(h)) && H.some(h=>/betrag|amount|belastung|gutschrift|debit|credit|soll|haben|umsatz|einzahlung|auszahlung/.test(h)); };
  const hi = rows.findIndex(r=>r.length>=3 && isH(r)); if(hi < 0) return null;
  const H = rows[hi].map(h=>bkNorm(h)), meta = rows.slice(0, hi).map(r=>r.join(' ')).join('\n');
  const col = (...res) => { for(const re of res){ const i = H.findIndex(h=>re.test(h) && !/saldo|balance|kontostand/.test(h)); if(i >= 0) return i; } return -1; };
  const f = { hi, H,
    date: col(/^(buchungsdatum|datum|date|transaktionsdatum|abschlussdatum|started date|completed date|buchung|buchungstag)$/, /buchungs|abschluss|transaktion/, /datum|date/, /valuta/),
    text: col(/buchungstext|avisierungstext|buchungsdetails|beschreibung|description|details|mitteilung|verwendungszweck|zahlungszweck|empfaenger|empf|payee|merchant|haendler|^text$|reference|referenz|auftraggeber/),
    amount: col(/^(betrag|amount|umsatz|einzelbetrag|betrag chf|amount chf|betrag in chf|betrag \(chf\))$/, /^(betrag|amount|umsatz)/),
    credit: col(/gutschrift|credit|haben|eingang|einzahlung/), debit: col(/lastschrift|belastung|debit|soll|ausgang|auszahlung/),
    saldo: H.findIndex(h=>/saldo|balance|kontostand/.test(h)), cat:-1, acc:-1, type:-1, transfer:-1, wallet:false };
  if(f.date < 0 || (f.amount < 0 && f.credit < 0 && f.debit < 0)) return null;
  if(f.amount >= 0 && (f.credit >= 0 || f.debit >= 0)){ f.credit = -1; f.debit = -1; }
  const idm = meta.match(/(?:konto|iban|kontonummer|account)\s*:?[;\s="]*((?:ch|li)\d{2}[\d a-z]{10,})/i) || meta.match(/(?:kartenkonto|karte|kartennummer|card)\s*:?[;\s="]*([\dx* ]{8,})/i);
  f.accKey = idm ? 'id:'+idm[1].replace(/[\s"=]/g,'').toUpperCase() : 'kopf:'+bkHash(H.join('|'));
  f.isCard = /karte|card|visa|mastercard/i.test(meta); f.isSaving = /spar/i.test(meta);
  const bm = (meta + ' ' + rows.slice(-6).map(r=>r.join(' ')).join(' ')).match(BK_BANKS); f.bank = bm ? bm[0].replace(/^\w/, c=>c.toUpperCase()) : 'Bank';
  return f;
}
bkDetect = (prev => function(rows){ let f = null; try{ f = prev(rows); }catch(e){}
  if(f && f.text < 0){ const g = bkDetectLenient(rows); if(g && g.hi===f.hi) f.text = g.text; }
  return f || bkDetectLenient(rows); })(bkDetect);
// Vorzeichen prüfen: passt die Saldo-Spalte nur mit umgekehrtem Vorzeichen, wird gedreht (z. B. Kreditkarten-Auszüge)
bkRowsFrom = (prev => function(rows, f){ const L = prev(rows, f);
  try{ let ok = 0, flip = 0;
    for(let i = 1; i < L.length; i++){ const a = L[i-1], b = L[i]; if(!isFinite(a.saldo) || !isFinite(b.saldo)) continue;
      const d = r2(b.saldo - a.saldo);
      if(Math.abs(d - b.sa) < 0.011 || Math.abs(-d - a.sa) < 0.011) ok++; else if(Math.abs(d + b.sa) < 0.011 || Math.abs(-d + a.sa) < 0.011) flip++; }
    if(flip >= 2 && flip > ok*2) L.forEach(x=>{ x.sa = -x.sa; }); }catch(e){}
  return L; })(bkRowsFrom);

/* ---------- Jede Datei lesen: CSV oder Excel ---------- */
var bkSerial = n => { const d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+n)*864e5); return d.toISOString().slice(0,10); };
async function bkParseAny(file){
  const buf = await file.arrayBuffer(), u8 = new Uint8Array(buf.slice(0, 8));
  if(!buf.byteLength) throw new Error('Die Datei «' + (file.name || 'ohne Namen') + '» ist leer. Liegt sie noch in der Cloud (OneDrive, Google Drive)? Dann zuerst herunterladen und nochmals wählen.');
  if(u8[0]===0xD0 && u8[1]===0xCF) throw new Error('Alte Excel-Datei (.xls) – bitte in Excel als .xlsx oder CSV speichern oder im E-Banking als CSV herunterladen.');
  let sheets;
  if(u8[0]===0x50 && u8[1]===0x4B){ sheets = (await xlsxRead(buf)).map(s=>({name:s.name, rows:(s.rows||[]).map(r=>Array.from(r||[], c=>c==null ? '' : String(c))).filter(r=>r.some(c=>String(c).trim()))})); }
  else if((u8[0]===0xFF && u8[1]===0xFE) || (u8[0]===0xFE && u8[1]===0xFF)){ sheets = [{name:'', rows:parseCSV(new TextDecoder(u8[0]===0xFF ? 'utf-16le' : 'utf-16be').decode(buf).replace(/^\uFEFF/, ''))}]; }   // Excel «Unicode-Text»
  else { let txt = new TextDecoder('utf-8').decode(buf); if(/�/.test(txt) || /Ã[¤¶¼©]/.test(txt)) txt = new TextDecoder('windows-1252').decode(buf); sheets = [{name:'', rows:parseCSV(txt)}]; }
  for(const s of sheets){ const f = bkDetect(s.rows); if(!f) continue;
    for(const r of s.rows.slice(f.hi+1)){ const v = String(r[f.date]||'').trim(); if(/^\d{5}(\.\d+)?$/.test(v) && +v > 20000 && +v < 80000) r[f.date] = bkSerial(v); }
    const list = bkRowsFrom(s.rows, f); if(list.length) return {f, list, sheet:s.name}; }
  return {err:'Spalten nicht erkannt – bitte von Hand zuordnen.', rows:sheets[0]?.rows || []};
}

/* ---------- Hochladen: Konto wählen, Datei wählen, Stand der Bank (freiwillig) ---------- */
function bkUpDialog(pre){
  const accs = activeAccs(), sel = pre || D.settings.bkAcc || mainAcc()?.id;
  dialog(`<h3>Bankdatei hochladen</h3>
    <p class="small muted" style="margin-top:-6px">Datei so, wie das E-Banking sie liefert – CSV oder Excel (.xlsx). Die App erkennt die Spalten selbst, überspringt, was schon da ist (auch aus Wallet), und erkennt Überträge zwischen deinen Konten.</p>
    <label class="f">Konto<select id="bkacc">${accs.map(a=>`<option value="${a.id}" ${a.id===sel?'selected':''}>${esc(a.name)}</option>`).join('')}</select></label>
    <label class="f">Datei (CSV, XML, ZIP oder Excel)<input type="file" id="bkfile" multiple ${NATIVE ? '' : 'accept=".csv,.txt,.xml,.zip,.xlsx,.xlsm,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"'}></label>
    <label class="f">Kontostand heute laut Bank-App <span class="muted">(freiwillig)</span><input id="bkbal" inputmode="decimal" placeholder="z. B. 2'345.10 – Kreditkarte: offener Betrag mit Minus"></label>
    <p class="small muted">Mit dem Kontostand aus der Bank-App prüft die App am Schluss, ob alles übereinstimmt. Steht der Saldo in der Datei, nimmt sie ihn von dort.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Hochladen</button></div>`,
  k=>{ if(k!=='ok') return; const files = [...($('#bkfile')?.files || [])]; if(!files.length){ toastMsg('Bitte zuerst eine Datei wählen'); return false; }
    const acc = val('bkacc'), b = val('bkbal').trim(), bv = b ? parseNum(b) : NaN; D.settings.bkAcc = acc;
    setTimeout(()=>bkUpRun(files, acc, bv), 40); });
  // Datei gewählt: Konto anhand der IBAN in der Datei vorwählen
  $('#bkfile')?.addEventListener('change', async ev=>{ const fl = ev.target.files?.[0]; if(!fl) return;
    try{ const r = await bkParseAny(fl), hint = $('#bkhint') || (ev.target.closest('label').insertAdjacentHTML('afterend', '<p class="small" id="bkhint" style="margin:-4px 0 8px"></p>'), $('#bkhint'));
      if(!r.f){ hint.textContent = 'Spalten nicht automatisch erkannt – du kannst sie nach dem Hochladen zuordnen.'; return; }
      const known = !r.f.wallet && D.accMap[r.f.accKey], a = known && D.accounts.find(x=>x.id===known);
      if(a && $('#bkacc').value === sel){ $('#bkacc').value = a.id; }      // bewusst gewähltes Konto bleibt (2.12.0)
      hint.textContent = `Erkannt: ${r.list.length} Buchungen vom ${r.list.map(x=>x.d).sort()[0].split('-').reverse().join('.')} bis ${r.list.map(x=>x.d).sort().at(-1).split('-').reverse().join('.')}${r.f.bank!=='Bank'?' · '+r.f.bank:''}${a?` · gehört laut Datei zu «${a.name}»`:''}.`; }catch(e){} });
}
async function bkUpRun(files, acc, bankBal){
  const results = [];
  for(const file of files){ try{ const r = await bkParseAny(file); results.push({file:file.name, ...r}); }catch(e){ results.push({file:file.name, err:e.message || String(e)}); } }
  const clash = results.find(r=>r.f && !r.f.wallet && r.f.accKey.startsWith('id:') && D.accMap[r.f.accKey] && D.accMap[r.f.accKey]!==acc && D.accounts.some(a=>a.id===D.accMap[r.f.accKey]));
  if(clash && !bkUpRun.ok){ const was = D.accounts.find(a=>a.id===D.accMap[clash.f.accKey]), now = D.accounts.find(a=>a.id===acc);
    dialog(`<h3>Richtiges Konto?</h3><p class="small">«${esc(clash.file)}» gehört laut IBAN in der Datei zu <b>${esc(was.name)}</b>. Gewählt ist <b>${esc(now?.name||'')}</b>.</p>
      <div class="acts"><button class="btn" data-dlg="now">In ${esc(now?.name||'')}</button><button class="btn pri" data-dlg="was">In ${esc(was.name)}</button></div>`,
    k=>{ const to = k==='was' ? was.id : acc; bkUpRun.ok = true; setTimeout(()=>{ bkUpRun(files, to, bankBal).finally(()=>{ bkUpRun.ok = false; }); }, 40); });
    return; }
  for(const r of results){ if(!r.f) continue;
    if(r.f.wallet){ const ns = [...new Set(r.list.map(x=>x.wacc || 'Wallet'))]; if(ns.length===1) D.accMap['wallet:'+ns[0]] = acc; }
    else D.accMap[r.f.accKey] = acc; }
  S._bkUp = {acc, bank:bankBal, files:results.map(r=>r.file)};
  bkApply(results);
}
document.addEventListener('click', ev=>{ const a = ev.target.closest('[data-act="bkimport"]'); if(!a || !D) return; ev.stopPropagation(); ev.preventDefault(); bkUpDialog(a.dataset.acc); }, true);

/* ---------- Schon Vorhandenes überspringen, Überträge erkennen, Kontostand abgleichen ---------- */
bkApply = (prev => function(results, opt){
  const U = S._bkUp; S._bkUp = null;
  if(!U || !D?.tx) return prev(results, opt);
  const before = new Set(D.tx.map(t=>t.id)), used = new Set(); let pre = 0;
  for(const r of results||[]){ if(!r?.f || !Array.isArray(r.list)) continue;
    r.list = r.list.filter(x=>{ const acc = r.f.wallet ? D.accMap['wallet:'+(x.wacc||'Wallet')] : D.accMap[r.f.accKey]; if(!acc) return true;
      const m = D.tx.find(t=>t.imp && t.bacc===acc && !used.has(t.id) && Math.abs((+t.sa||0) - x.sa) < 0.011 && Math.abs(bkDayDiff(t.d, x.d)) <= 3);
      if(m){ used.add(m.id); pre++; return false; } return true; }); }
  const balBefore = JSON.stringify(D.bal?.[U.acc]||null);
  const R = prev(results, opt);
  try{
    // Überträge: eigene IBAN oder Kontoname im Buchungstext
    const ibans = Object.entries(D.accMap||{}).filter(([k])=>k.startsWith('id:CH') || k.startsWith('id:LI')).map(([k, v])=>[k.slice(3), v]);
    const names = D.accounts.filter(a=>/konto|karte|3a|depot|sparen/i.test(a.name) && bkNorm(a.name).length >= 6).map(a=>[bkNorm(a.name), a.id]);
    let tr = 0;
    for(const t of D.tx){ if(before.has(t.id) || !t.imp || t.c===BK_TRANSFER) continue; const raw = String(t.n||'').replace(/\s/g,'').toUpperCase(), nn = bkNorm(t.n);
      if(ibans.some(([ib, a])=>a!==t.bacc && raw.includes(ib)) || names.some(([nm, a])=>a!==t.bacc && nn.includes(nm))){ t.c = BK_TRANSFER; t.a = 0; tr++; } }
    // Abgleich mit der Bank
    const acc = U.acc, A = D.accounts.find(a=>a.id===acc), today = todayIso(), app = balAt(acc, today);
    let bank = U.bank, src = 'app', diff = NaN, dups = [];
    if(isFinite(bank)){ diff = r2(bank - (app ?? 0)); D.bal[acc] = ksAnchor(acc, today, r2(bank)); src = 'eingabe'; }
    else if(D.bal?.[acc] && JSON.stringify(D.bal[acc])!==balBefore){ src = 'datei'; }
    else if(D.bal?.[acc]){ src = 'bisher'; }
    // mögliche Doppelte im gewählten Konto (gleicher Betrag, höchstens 3 Tage auseinander, verschiedene Herkunft)
    const L = D.tx.filter(t=>t.imp && t.bacc===acc && t.d >= dAdd(today, -120)).sort((a,b)=>a.d.localeCompare(b.d));
    for(let i = 0; i < L.length; i++) for(let j = i+1; j < L.length && bkDayDiff(L[j].d, L[i].d) <= 3; j++){ const a = L[i], b = L[j];
      if(Math.abs(a.sa - b.sa) < 0.011 && (a.src!==b.src || !!a.wid!==!!b.wid)) dups.push([a, b]); }
    save(); calc();
    const fmt = v => (v < 0 ? '−' : '') + 'CHF ' + chf(Math.abs(v));
    const box = `<div class="card bkrec ${isFinite(diff) && Math.abs(diff) > 0.01 ? 'warn' : 'ok'}" style="margin:10px 0">
      <b>Abgleich ${esc(A?.name||'')}</b>
      ${src==='eingabe' ? (Math.abs(diff) <= 0.01 ? `<p class="small" style="margin:4px 0 0">✓ Stimmt überein: Bank-App und Finanzen-App zeigen ${fmt(bank)}.</p>`
          : `<p class="small" style="margin:4px 0 0">Bank-App ${fmt(bank)} · Finanzen-App vorher ${fmt(app ?? 0)} · Differenz <b>${fmt(diff)}</b>.<br>Der Stand der Bank gilt ab heute – beide zeigen jetzt ${fmt(bank)}.${dups.length ? ' Prüfe unten, ob eine Buchung doppelt ist.' : ' Meist fehlen Buchungen vor dem ersten Datum der Datei.'}</p>`)
        : src==='datei' ? `<p class="small" style="margin:4px 0 0">✓ Saldo aus der Datei übernommen: ${fmt(D.bal[acc].v)} per ${D.bal[acc].d.split('-').reverse().join('.')}. Heute in der App: ${fmt(balAt(acc, today) ?? 0)}.</p>`
        : src==='bisher' ? `<p class="small" style="margin:4px 0 0">Stand in der App heute: ${fmt(balAt(acc, today) ?? 0)} (zuletzt abgeglichen am ${D.bal[acc].d.split('-').reverse().join('.')}). Weicht er von der Bank-App ab, beim nächsten Hochladen den Kontostand eintragen.</p>`
        : `<p class="small" style="margin:4px 0 0">Die Datei enthält keinen Saldo. Trag beim nächsten Mal den Kontostand aus der Bank-App ein – dann gleicht die App genau ab.</p>`}
      ${dups.length ? `<p class="small" style="margin:8px 0 2px"><b>Vielleicht doppelt (${dups.length})</b> – gleicher Betrag, höchstens 3 Tage auseinander:</p>
        <div class="list">${dups.slice(0,6).map(([a, b])=>`<div class="li small"><span class="sp">${a.d.split('-').reverse().join('.')} · ${esc(String(a.n||'').slice(0,40))}<br><span class="muted">${b.d.split('-').reverse().join('.')} · ${esc(String(b.n||'').slice(0,40))}</span></span><b class="num">${fmt(a.sa)}</b><button class="btn sm" data-act="bkdupdel" data-id="${b.id}">Eine entfernen</button></div>`).join('')}</div>` : ''}
      ${pre ? `<p class="small" style="margin:8px 0 0">✓ ${pre} Buchung${pre===1?' war':'en waren'} schon in der App (z. B. aus Wallet) – übersprungen.</p>` : ''}
      ${tr ? `<p class="small" style="margin:4px 0 0">✓ ${tr} weitere Überträge zwischen deinen Konten erkannt (eigene IBAN oder Kontoname im Text).</p>` : ''}</div>`;
    const ac = document.querySelector('#dlg[open] #dlgbody .acts'); if(ac) ac.insertAdjacentHTML('beforebegin', box);
    const kp = [...document.querySelectorAll('#dlg[open] #dlgbody .stats > *')].find(e=>/Schon vorhanden/.test(e.textContent)); if(kp && pre) kp.innerHTML = kp.innerHTML.replace(/>(\s*)(\d+)(\s*)</, (m, a, n, c)=>'>'+a+(+n + pre)+c+'<');
    render();
  }catch(e){ console.warn(e); }
  return R; })(bkApply);
document.addEventListener('click', ev=>{ const a = ev.target.closest('[data-act="bkdupdel"]'); if(!a || !D) return; ev.stopPropagation(); ev.preventDefault();
  const t = D.tx.find(x=>x.id===a.dataset.id); if(!t) return; S.undo = {snap:JSON.stringify(D), label:'Doppelte Buchung entfernt'};
  D.tx = D.tx.filter(x=>x!==t); markDel(t.id); save(); calc(); render();
  a.closest('.li')?.remove(); toastMsg('Doppelte Buchung entfernt – «Rückgängig» stellt sie wieder her'); }, true);

/* ---------- Plus-Menü und Konten: Hinweis auf Excel ---------- */
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ document.querySelectorAll('[data-act="bkimport"] span, [data-act="bkimport"] small').forEach(el=>{ if(/CSV von PostFinance oder Wallet/.test(el.textContent)) el.textContent = 'pro Konto · CSV oder Excel aus dem E-Banking'; }); }catch(e){}
  return r; })(render);
