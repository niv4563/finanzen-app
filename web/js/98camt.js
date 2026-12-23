/* ---------- Kontoauszug camt.053 (XML, auch als ZIP) lesen (2.6.0) ----------
   Schweizer Standard für elektronische Kontoauszüge (ISO 20022). Vorteil gegenüber CSV: Er enthält den Kontostand am Schluss,
   auch bei Banken, deren CSV-Datei keinen Saldo hat (PostFinance). Das Ergebnis hat dieselbe Form wie bei CSV-Dateien und läuft
   durch dieselbe Zuordnung – ein Konto darf also einmal per CSV und einmal per XML geladen werden, ohne dass etwas doppelt wird.
   Die Datei bleibt auf dem Gerät. */
const camtIs = s => /^\uFEFF?\s*<(\?xml|[\w:]*Document)/i.test(String(s || '').slice(0, 300)) && /camt\.05[23]|BkToCstmr(Stmt|AcctRpt)/.test(String(s).slice(0, 3000));
const camtKids = (el, n) => [...(el?.children || [])].filter(c => c.localName === n);
const camtAt = (el, path) => path.split('/').reduce((e, n) => e && camtKids(e, n)[0], el) || null;
const camtTx = (el, path) => (camtAt(el, path)?.textContent || '').replace(/\s+/g, ' ').trim();
const camtAmt = (el, sg) => { const v = +camtTx(el, 'Amt'); return isFinite(v) ? Math.round(v * 100) / 100 * (sg === 'DBIT' ? -1 : 1) : NaN; };
const camtDay = (el, n) => (camtTx(el, n + '/Dt') || camtTx(el, n + '/DtTm')).slice(0, 10);
function camtRow(n){
  const sg = camtTx(n, 'CdtDbtInd'), sts = camtTx(n, 'Sts/Cd') || camtTx(n, 'Sts'); if(sts === 'INFO') return null;
  const T = camtKids(n, 'NtryDtls').flatMap(x => camtKids(x, 'TxDtls')), t = T.length === 1 ? T[0] : null, who = sg === 'DBIT' ? 'Cdtr' : 'Dbtr';
  const nm = t ? camtTx(t, `RltdPties/${who}/Pty/Nm`) || camtTx(t, `RltdPties/${who}/Nm`) : '', msg = t ? camtKids(camtAt(t, 'RmtInf'), 'Ustrd').map(x => x.textContent.trim()).join(' ') : '';
  const L = [camtTx(n, 'AddtlNtryInf'), nm, msg, t && !msg ? camtTx(t, 'AddtlTxInf') : ''].filter(Boolean), out = []; for(const s of L) if(!out.some(o => bkNorm(o).includes(bkNorm(s)))) out.push(s);
  const text = out.join(' · ').slice(0, 300) || 'Buchung', ib = t ? ['CdtrAcct', 'DbtrAcct'].map(k => camtTx(t, `RltdPties/${k}/Id/IBAN`)).filter(Boolean).join(' ') : '';
  const oi = t ? bxIban(camtTx(t, `RltdPties/${who}Acct/Id/IBAN`)) : '', pa = t && (camtAt(t, `RltdPties/${who}/Pty/PstlAdr`) || camtAt(t, `RltdPties/${who}/PstlAdr`)), J = (...a) => a.filter(Boolean).join(' '), ad = pa ? [J(camtTx(pa, 'StrtNm'), camtTx(pa, 'BldgNb')), J(camtTx(pa, 'PstCd'), camtTx(pa, 'TwnNm')), ...camtKids(pa, 'AdrLine').map(x => x.textContent.trim())].filter(Boolean).join(', ') : '';
  return { d: camtDay(n, 'BookgDt') || camtDay(n, 'ValDt'), sa: camtAmt(n, sg), text, raw: (text + ' ' + ib).trim(), cat: '', saldo: NaN, full: 1, ...(nm ? { pe: nm } : {}), ...(oi ? { kn: oi } : {}), ...(ad ? { ad } : {}), ...(msg ? { mi: msg } : {}), ...(sts === 'PDNG' ? { pend: 1 } : {}) }; }
function camtParse(name, txt){
  const doc = new DOMParser().parseFromString(String(txt).replace(/^\uFEFF/, ''), 'application/xml'); if(doc.getElementsByTagName('parsererror').length) return null;
  const by = new Map();
  for(const s of [...doc.getElementsByTagNameNS('*', 'Stmt'), ...doc.getElementsByTagNameNS('*', 'Rpt')]){
    const iban = bxIban(camtTx(s, 'Acct/Id/IBAN') || camtTx(s, 'Acct/Id/Othr/Id')); if(!iban) continue;
    const bal = c => { const b = camtKids(s, 'Bal').find(b => camtTx(b, 'Tp/CdOrPrtry/Cd') === c); return b && { d: camtDay(b, 'Dt') || camtTx(b, 'Dt').slice(0, 10), v: camtAmt(b, camtTx(b, 'CdtDbtInd')) }; };
    let L = camtKids(s, 'Ntry').map(camtRow).filter(x => x && isFinite(x.sa) && x.sa); const bad = L.length; L = L.filter(x => zuDay(x.d)); ZU.bad = (ZU.bad || 0) + bad - L.length;
    if(L.length > 1 && L[0].d > L.at(-1).d) L.reverse(); L.sort((p, q) => p.d.localeCompare(q.d));
    const op = bal('OPBD') || bal('PRCD'), cl = bal('CLBD'), B = L.filter(x => !x.pend);
    // Anfangsstand + Zeilen = Schlussstand: dann ist der Auszug vollständig, und jede Zeile bekommt ihren Kontostand
    if(op && cl && isFinite(op.v) && Math.round(op.v * 100) + B.reduce((a, x) => a + Math.round(x.sa * 100), 0) === Math.round(cl.v * 100)){ let c = Math.round(op.v * 100); for(const x of B){ c += Math.round(x.sa * 100); x.saldo = c / 100; } }
    const cur = camtTx(s, 'Acct/Ccy') || camtKids(s, 'Bal')[0]?.getElementsByTagNameNS('*', 'Amt')[0]?.getAttribute('Ccy') || 'CHF';
    (by.get(iban) || by.set(iban, []).get(iban)).push({ L, cl, cur, at: cl?.d || L.at(-1)?.d || '' }); }
  const R = []; for(const [iban, S] of by){ S.sort((a, b) => a.at.localeCompare(b.at)); const list = S.flatMap(x => x.L).sort((p, q) => p.d.localeCompare(q.d)); if(!list.length) continue;
    const pf = /^CH\d\d09000/.test(iban), end = S.filter(x => x.cl && isFinite(x.cl.v)).at(-1)?.cl;
    R.push({ key: 'id:' + iban, iban, name: (pf ? 'PostFinance Konto …' + iban.slice(-4) : 'Konto …' + iban.slice(-5)), cur: S[0].cur, art: 'Konto', bank: pf ? 'PostFinance' : 'Bank', file: name, list, endSaldo: end ? end.v : NaN, endDate: end?.d || '' }); }
  if(!R.length) return null; if(R.length > 1) R[0].more = R.slice(1); return R[0]; }
bxParse = (prev => function(name, text){ return camtIs(text) ? camtParse(name, text) : prev.apply(this, arguments); })(bxParse);
bxBuild = (prev => function(R){ return prev.call(this, R.flatMap(a => [a, ...(a.more || [])])); })(bxBuild);
/* ZIP auspacken: Banken liefern Kontoauszüge oft als ZIP. Nur CSV-, TXT- und XML-Dateien darin werden gelesen. */
async function zipOpen(files){
  const out = []; for(const f of [...files]){ if(!/\.zip$/i.test(f.name)){ out.push(f); continue; }
    try{ const u = new Uint8Array(await f.arrayBuffer()), v = new DataView(u.buffer); let e = u.length - 22; while(e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if(e < 0) throw new Error('kein ZIP');
      let p = v.getUint32(e + 16, true), n = 0; for(let i = v.getUint16(e + 10, true); i > 0 && v.getUint32(p, true) === 0x02014b50; i--){
        const m = v.getUint16(p + 10, true), cs = v.getUint32(p + 20, true), us = v.getUint32(p + 24, true), nl = v.getUint16(p + 28, true), h = v.getUint32(p + 42, true), nm = new TextDecoder().decode(u.subarray(p + 46, p + 46 + nl)); p += 46 + nl + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
        if(!/\.(csv|txt|xml)$/i.test(nm) || us > 5e7 || ++n > 400) continue;
        const o = h + 30 + v.getUint16(h + 26, true) + v.getUint16(h + 28, true), raw = u.subarray(o, o + cs);
        const dat = m === 0 ? raw : new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); out.push(new File([dat], nm.split('/').pop())); }
    }catch(err){ console.warn('zip', err); out.push(f); } }
  return out; }
