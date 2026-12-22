/* Schlussstand einer Datei: neuester Tag; bei mehreren Buchungen am selben Tag die zeitlich letzte.
   Bisher wurde bei gleichem Datum die Zeile genommen, die in der Datei zuletzt steht – bei Dateien mit der neuesten
   Buchung zuoberst (UBS, PostFinance) war das die ÄLTESTE des Tages. */
// Zeilen zeitlich ordnen, älteste zuerst – auch innerhalb des Tages. Dateien mit der neuesten Zeile zuoberst werden zuerst
// umgedreht; bisher wurde nur nach Datum sortiert, und die Buchungen desselben Tages blieben verkehrt gereiht.
function bkChrono(list){
  const n = list.length; if(n < 2) return list; const a = list[0].d, b = list[n - 1].d; let desc = a > b;
  if(a === b){ let up = 0, down = 0; for(let i = 1; i < n; i++){ const p = list[i - 1], q = list[i]; if(!isFinite(p.saldo) || !isFinite(q.saldo)) continue;
      if(Math.abs(p.saldo + q.sa - q.saldo) < 0.005) up++; if(Math.abs(q.saldo + p.sa - p.saldo) < 0.005) down++; }
    desc = up === down ? !list.every(x => x.tm) : down > up; }
  return (desc ? list.reverse() : list).sort((x, y) => x.d.localeCompare(y.d)); }
function bkEndSaldo(list, a){
  if(a && isFinite(a.endSaldo) && a.endDate) return { d: a.endDate, saldo: a.endSaldo };          // «Schlusssaldo» im Dateikopf
  const L = (list || []).filter(x => isFinite(x.saldo) && !x.pend); if(!L.length) return null;
  const dmax = L.reduce((m, x) => x.d > m ? x.d : m, ''), S = L.filter(x => x.d === dmax);
  if(S.length === 1) return { d: dmax, saldo: S[0].saldo };
  const after = (i, j) => Math.abs(S[i].saldo + (+S[j].sa || 0) - S[j].saldo) < 0.005;              // Zeile j folgt auf Zeile i
  const end = S.filter((x, i) => !S.some((y, j) => j !== i && after(i, j)));
  if(end.length === 1) return { d: dmax, saldo: end[0].saldo };
  const tms = S.filter(x => x.tm); if(tms.length === S.length) return { d: dmax, saldo: S.slice().sort((p, q) => p.tm < q.tm ? -1 : 1).at(-1).saldo };
  const desc = list[0].d >= list[list.length - 1].d;                                                   // Reihenfolge der Datei
  return { d: dmax, saldo: (desc ? S[0] : S[S.length - 1]).saldo };
}
/* ---------- Bankdateien abgleichen: mehrere Kontoauszüge auf einmal, mit «schon vorhanden»-Erkennung ----------
   Die Kontoauszüge der Banken (UBS, PostFinance Konto, PostFinance Kreditkarte, Revolut und andere
   CSV-Dateien mit Datum/Betrag) werden wie die Sammeldatei behandelt:
   1. Jede Datei wird einem Konto zugeordnet (IBAN, Kartenkonto bzw. Revolut + Währung; wird gemerkt).
   2. Vorschau pro Konto: neu · schon in der App (gleiches Konto, gleicher Betrag, ± 3 Tage – auch aus
      Wallet oder von Hand) · verbessert (bisher ohne Kategorie bzw. nicht als Übertrag erkannt).
   3. Überträge zwischen eigenen Konten werden erkannt: IBAN des anderen Kontos im Text, Kategorie
      «Überträge», Ladung Kreditkarte, Revolut-Einzahlung von der Karte. Hat die Bank eine andere
      Kategorie vergeben (z. B. Miete), bleibt diese auf ihrer Seite – nur die Gegenseite wird Übertrag.
   4. Kontostand: letzter Saldo aus der Datei (UBS, Revolut). Ohne Saldo (PostFinance) bleibt der Stand
      aus Wallet bzw. von Hand.
   5. Regelmässige Zahlungen (Daueraufträge, gleiche Zahlung in mind. 3 Monaten) werden als geplante
      Zahlungen vorgeschlagen – Grundlage für die Zahlungskontrolle (98zahlkontrolle.js).
   Revolut: Gebühren werden mit abgezogen, stornierte Zahlungen nicht übernommen, ausstehende markiert.
   Wallet-Exporte und unbekannte Formate laufen wie bisher. Die Dateien bleiben auf dem Gerät. */
// Schneller Zugriff auf die Buchungen eines Kontos bzw. eines Betrags (bei 7000+ Buchungen spürbar schneller).
// Index wird neu gebaut, sobald sich die Buchungen ändern (Anzahl oder letzte Buchung).
var TXI = null;
function txIdx(){ const k = D.tx.length + '|' + (D.tx[D.tx.length - 1]?.id || '') + '|' + (D.tx[0]?.id || '');
  if(TXI && TXI.k === k && TXI.tx === D.tx) return TXI;
  const byAcc = {}, byAmt = {};
  for(const t of D.tx){ (byAcc[t.bacc || t.acc] ??= []).push(t); const v = t.imp ? +t.sa : sv(t); if(isFinite(v)) (byAmt[Math.round(Math.abs(v) * 100)] ??= []).push(t); }
  return TXI = {k, tx:D.tx, byAcc, byAmt}; }
var txOfAcc = acc => txIdx().byAcc[acc] || [];
var txOfAmt = v => txIdx().byAmt[Math.round(Math.abs(+v) * 100)] || [];
var bxN = s => bkNorm(String(s || ''));
var bxIban = s => String(s || '').replace(/[\s"=]/g, '').toUpperCase();
function bxMeta(rows, hi){ const m = {}; for(const r of rows.slice(0, hi)){ const k = String(r[0] || '').replace(/[:\s]+$/, '').trim(); if(k) m[bxN(k)] = String(r[1] ?? '').replace(/^="?|"$/g, '').trim(); } return m; }
// Kartennummer aus dem Kopf der Datei, egal in welcher Spalte und Schreibweise; nie die Nummer des Kartenkontos
function bxCard(head, meta){
  for(const r of head){ const i = r.findIndex(c => /^\s*(karte|karten-?\s?(nummer|nr\.?)|card( number)?)\s*:?\s*$/i.test(String(c))); if(i < 0) continue; const v = r.slice(i + 1).join(' '), m = v.match(/(?:[\dXx*•#]{4}[\s-]?){3}(\d{4})(?!\d)/); if(m) return m[1]; if(v.trim()) return v; }
  for(const r of head) for(const c of r){ const m = String(c).match(/(?:[Xx*•#]{4}[\s-]?){2,3}(\d{4})(?!\d)/) || String(c).match(/\d{4}[\s-]?(?:\d{2}[Xx*•#]{2}|[Xx*•#]{4})[\s-]?[Xx*•#]{4}[\s-]?(\d{4})(?!\d)/); if(m) return m[1]; }
  return String(meta.karte || ''); }
function bxParse(name, text){
  const rows = parseCSV(text); if(!rows.length) return null;
  const hi = rows.findIndex(r => r.length >= 4 && r.some(c => /^(datum|buchungsdatum|abschlussdatum|datum des beginns|rechnungsperiode)$/i.test(String(c).trim())));
  if(hi < 0) return null;
  const H = rows[hi].map(h => bxN(h)), col = (...n) => { for(const x of n){ const i = H.indexOf(bxN(x)); if(i >= 0) return i; } return -1; }, meta = bxMeta(rows, hi), body = rows.slice(hi + 1);
  const num = v => { const x = csvNum(v); return isFinite(x) ? x : 0; }, list = [];
  const push = o => { if(!o.d || Math.abs(o.sa) < 0.004) return; o.sa = r2(o.sa); o.text = String(o.text || '').replace(/\s+/g, ' ').trim(); list.push(o); };
  let A;
  if(col('beschreibung1') >= 0){            // UBS
    const iban = bxIban(meta.iban || meta.kontonummer); A = {key:'id:' + iban, iban, name:'UBS Konto …' + iban.slice(-5), cur:meta['bewertet in'] || 'CHF', art:'Konto', bank:'UBS'};
    const cB = col('belastung'), cG = col('gutschrift'), cS = col('saldo'), cD = col('buchungsdatum', 'abschlussdatum'), d1 = col('beschreibung1'), d2 = col('beschreibung2'), d3 = col('beschreibung3');
    for(const r of body){ const t3 = String(r[d3] || ''), grund = (t3.match(/Zahlungsgrund:\s*([^;]+)/) || [])[1] || '';
      push({d:csvDate(r[cD]), sa:Math.abs(num(r[cG])) - Math.abs(num(r[cB])), saldo:cS >= 0 && String(r[cS]).trim() ? csvNum(r[cS]) : NaN,
        text:[String(r[d1] || '').split(';')[0], String(r[d2] || '').split(';')[0], grund].filter(Boolean).join(' · '), raw:r.join(' '), parts:[r[d1], r[d2], r[d3]], cat:''}); }
    const ss = csvNum(meta.schlusssaldo); A.endSaldo = isFinite(ss) ? ss : NaN; A.endDate = csvDate(meta.bis);
  } else if(col('avisierungstext') >= 0){  // PostFinance Konto
    const iban = bxIban(meta.konto); A = {key:'id:' + iban, iban, name:'PostFinance Konto …' + iban.slice(-4), cur:meta.wahrung || meta['währung'] || 'CHF', art:'Konto', bank:'PostFinance'};
    const cD = col('datum'), cT = col('avisierungstext'), cG = col('gutschrift in chf', 'gutschrift'), cL = col('lastschrift in chf', 'lastschrift'), cK = col('kategorie');
    for(const r of body) push({d:csvDate(r[cD]), sa:Math.abs(num(r[cG])) - Math.abs(num(r[cL])), text:r[cT], raw:r[cT], cat:String(r[cK] || '').trim(), saldo:NaN});
  } else if(col('buchungsdetails') >= 0){  // PostFinance Kreditkarte
    const kk = String(meta.kartenkonto || '').replace(/\D/g, ''), karte = bxCard(rows.slice(0, hi), meta), last4 = /^\d{4}$/.test(karte) ? karte : (karte.match(/(\d{4})\s*\S*\s*(?:PostFinance|Visa|Master|Card)/i) || karte.match(/(\d{4})(?!.*\d{4})/) || [])[1] || '';
    A = {key:'id:' + kk + (last4 ? '-' + last4 : ''), name:'Kreditkarte …' + (last4 || kk.slice(-4)), cur:'CHF', art:'Kreditkarte', bank:'PostFinance', last4, ...(last4 ? {} : {noCard:1})};
    const cE = col('einkaufsdatum'), cB = col('buchungsdatum'), cT = col('buchungsdetails'), cG = col('gutschrift in chf'), cL = col('lastschrift in chf'), cK = col('kategorie');
    for(const r of body) push({d:csvDate(r[cE]) || csvDate(r[cB]), d2:csvDate(r[cB]), sa:Math.abs(num(r[cG])) - Math.abs(num(r[cL])), text:r[cT], raw:r[cT], cat:String(r[cK] || '').trim(), saldo:NaN});
  } else if(col('datum des beginns') >= 0 && col('status') >= 0){  // Revolut
    const cA = col('art'), cS = col('datum des abschlusses'), cBg = col('datum des beginns'), cT = col('beschreibung'), cBt = col('betrag'), cF = col('gebuhr', 'gebühr'), cW = col('wahrung', 'währung'), cSt = col('status'), cK = col('kontostand');
    const cur = (body.find(r => r[cW]) || [])[cW] || 'CHF';
    A = {key:'revolut:' + cur.toUpperCase(), name:'Revolut ' + cur.toUpperCase(), cur:cur.toUpperCase(), art:'Konto', bank:'Revolut'};
    for(const r of body){ const st = String(r[cSt] || '').toUpperCase(); if(/STORNIERT|REVERTED|DECLINED/.test(st)) continue;
      const art = String(r[cA] || ''), desc = String(r[cT] || '');
      push({d:csvDate(r[cS]) || csvDate(r[cBg]), tm:tmOf(r[cS]) || tmOf(r[cBg]), d2:csvDate(r[cBg]), gross:num(r[cBt]), sa:num(r[cBt]) - Math.abs(num(r[cF])), text:art + ': ' + desc, raw:desc, cat:'', saldo:String(r[cK] || '').trim() ? csvNum(r[cK]) : NaN, pend:/AUSSTEHEND|PENDING/.test(st) ? 1 : 0,
        rtr:/^umtausch$/i.test(art) || /^einzahlung von \*\d{4}/i.test(desc) || /anlagekonto|balance migration|digital assets/i.test(desc), card4:(desc.match(/^einzahlung von \*(\d{4})/i) || [])[1] || ''}); }
  } else {                                   // andere Bank: allgemeine Erkennung
    const f = bkDetect(rows); if(!f || f.wallet) return null;
    A = {key:f.accKey, name:(f.bank !== 'Bank' ? f.bank + ' ' : '') + (f.isCard ? 'Kreditkarte' : 'Konto') + ' (' + name.replace(/\.[^.]+$/, '').slice(0, 24) + ')', cur:'CHF', art:f.isCard ? 'Kreditkarte' : f.isSaving ? 'Sparkonto' : 'Konto', bank:f.bank};
    for(const x of bkRowsFrom(rows, f)) push({d:x.d, tm:x.tm, sa:x.sa, text:x.text, raw:x.text, cat:x.wcat || '', saldo:x.saldo});
  }
  const good = list.filter(x => zuDay(x.d) && isFinite(x.sa)); ZU.bad = (ZU.bad || 0) + list.length - good.length;   // unmögliches Datum: nie übernehmen
  if(!good.length) return null;
  A.file = name; A.list = bkChrono(good); return A;
}
// Überträge zwischen den hochgeladenen Konten erkennen und paaren
function bxTransfers(P){
  const all = P.accs.flatMap(a => a.list.map(x => ({a, x})));
  const trCat = c => /^über(träge|trag)|^transfer/i.test(c || '');
  for(const {a, x} of all){
    if(trCat(x.cat)) x.tr = true;
    if(x.rtr) x.tr = true;
    if(/ladung kreditkartenkonto|online ladung kartenkonto|kontoübertrag|kontouebertrag|\buebertrag\b|\bübertrag\b/i.test(x.raw || x.text)) x.trHint = true;
    // IBAN eines anderen hochgeladenen Kontos im Text → Gegenkonto
    const raw = bxIban(x.raw || '');
    const o = P.accs.find(b => b !== a && b.iban && raw.includes(b.iban)); if(o){ x.gegenAcc = o; x.trHint = true; }
    if(x.card4){ const k = P.accs.find(b => b.last4 === x.card4); if(k) x.gegenAcc = k; }
    if(/ladung kreditkartenkonto/i.test(x.raw || '')){ const k = P.accs.find(b => b.art === 'Kreditkarte'); if(k) x.gegenAcc = k; }
  }
  const used = new Set();
  for(const e of all){ const {a, x} = e; if(used.has(e)) continue; const hint = x.tr || x.trHint;
    // ohne Hinweis: genau gleicher Betrag mit umgekehrtem Vorzeichen auf einem anderen eigenen Konto, ± 1 Tag,
    // und mindestens eine Seite ohne Kategorie der Bank (z. B. Dauerauftrag aufs Sparkonto)
    const cand = all.find(f => f !== e && !used.has(f) && f.a !== a && (!x.gegenAcc || f.a === x.gegenAcc) && Math.abs(f.x.sa + x.sa) < 0.011
      && (hint ? Math.abs(bkDayDiff(f.x.d, x.d)) <= 4 : (f.x.tr || f.x.trHint) ? Math.abs(bkDayDiff(f.x.d, x.d)) <= 4 : Math.abs(bkDayDiff(f.x.d, x.d)) <= 1 && Math.abs(x.sa) >= 20 && (!x.cat || !f.x.cat) && !bxShop(x.raw || x.text, a.art === 'Kreditkarte') && !bxShop(f.x.raw || f.x.text, f.a.art === 'Kreditkarte')));
    if(!cand) continue; used.add(e); used.add(cand);
    // Übertrag wird nur die Seite ohne eigene Bank-Kategorie (eine Kategorie wie «Miete» bleibt bestehen)
    for(const [p, q] of [[e, cand], [cand, e]]) if(!p.x.cat || trCat(p.x.cat) || p.x.rtr){ p.x.tr = true; p.x.gegen = q.a.name; }
  }
  // Revolut-Umtausch und Einzahlungen ohne Gegenbuchung bleiben Übertrag; Gegenkonto, wenn bekannt
  for(const {x} of all) if(x.tr && !x.gegen && x.gegenAcc) x.gegen = x.gegenAcc.name;
}
// Regelmässige Zahlungen (mind. 3 verschiedene Monate, letzte höchstens 45 Tage her)
function bxRecurring(P){
  const rec = [];
  for(const a of P.accs){ const G = {};
    for(const x of a.list){ if(x.sa >= 0 || x.pend) continue; const m = bkMerchant(x.text) || bxN(x.text).slice(0, 30); if(!m) continue;
      const k = m + '|' + Math.round(Math.abs(x.sa) / 5) * 5; (G[k] ??= []).push(x); }
    for(const L of Object.values(G)){ const months = new Set(L.map(x => x.d.slice(0, 7))); if(months.size < 3) continue;
      const last = L.at(-1); if(bkDayDiff(last.d, todayIso()) > 45) continue;
      const recent = L.filter(x => bkDayDiff(x.d, todayIso()) <= 200); if(new Set(recent.map(x => x.d.slice(0, 7))).size < 3) continue;
      const days = recent.map(x => +x.d.slice(8)).sort((p, q) => p - q), day = days[Math.floor(days.length / 2)];
      const nm = (bkMerchant(last.text) || last.text).replace(/\s+/g, ' ').slice(0, 40);
      rec.push({name:nm.charAt(0).toUpperCase() + nm.slice(1).toLowerCase(), tr:!!last.tr, von:a.name, nach:last.tr ? (last.gegen || '') : '', amount:Math.abs(last.sa), freq:'M', day, cat:last.tr ? '' : (last.cat || ''),
        match:(bkMerchant(last.text) || '').split(' ').filter(w => w.length > 3).slice(0, 2).join(','), last:last.d, next:null, stat:''}); } }
  return rec;
}
// Kauf, Gebühr oder Rückerstattung – nie ein Übertrag, auch wenn auf einem anderen Konto zufällig derselbe Betrag steht.
// Auf der Kreditkarte ist nur eine Ladung bzw. Einzahlung ein Übertrag, alles andere sind Käufe.
var bxShop = (text, card) => card ? !/ladung|einzahlung|(ü|ue)bertrag|ihre zahlung|rückzahlung|lsv|zahlung.{0,12}(dank|erhalten)/i.test(text || '') : /(^|[^a-zäöü])(kauf|einkauf|dienstleistung|bargeldbezug|bancomat|postomat|gebühr|gebuehr|zins|twint)/i.test(text || '');
// Mehrere Dateien desselben Kontos: überschneiden sie sich, zählt jede Bankzeile nur einmal. Bis 2.4.0 wurden die Listen
// einfach aneinandergehängt – zwei Dateien mit gemeinsamem Zeitraum in einem Hochladen ergaben alles doppelt.
function bxJoin(ex, A){
  const key = x => [x.d, x.tm || '', Math.round(x.sa * 100), bkNorm(x.text)].join('|'), day = L => { const m = new Map(); for(const x of L) (m.get(x.d) || m.set(x.d, []).get(x.d)).push(x); return m; };
  const P = day(ex.list), Q = day(A.list), out = [];
  for(const d of [...new Set([...P.keys(), ...Q.keys()])].sort()){ let [p, q] = [P.get(d) || [], Q.get(d) || []]; if(q.length > p.length) [p, q] = [q, p];
    const n = new Map(); for(const x of p) n.set(key(x), (n.get(key(x)) || 0) + 1);
    out.push(...p); for(const x of q){ const c = n.get(key(x)) || 0; if(c) n.set(key(x), c - 1); else out.push(x); } }
  ex.list = out; ex.file += ', ' + A.file; if(A.endDate && (!ex.endDate || A.endDate > ex.endDate)){ ex.endDate = A.endDate; ex.endSaldo = A.endSaldo; } }
function bxBuild(results){
  const P = {accs:[], rec:[]};
  for(const A of results){ if(A.noCard && P.accs.some(b => b.key === A.key)){ const n = P.accs.filter(b => b.noCard).length + 1; A.key += '#' + n; A.name += ' (' + n + ')'; }   // ohne Kartennummer nie zwei Dateien zusammenlegen
    const ex = P.accs.find(b => b.key === A.key); if(ex) bxJoin(ex, A); else P.accs.push(A); }
  bxTransfers(P);
  for(const a of P.accs) for(const x of a.list){ if(x.tr) x.cat = ''; }
  P.rec = bxRecurring(P);
  return P;
}
bkImportFiles = (prev => { const f = async function(files){
  try{
    const parsed = [], rest = [];
    for(const file of [...files]){ const txt = await bkReadFile(file), A = bxParse(file.name, txt); if(A) parsed.push(A); else rest.push(file); }
    if(!parsed.length) return prev.apply(this, arguments);
    S._bxRest = rest.map(x => x.name);   // z. B. Wallet-Export: danach separat importieren
    const P = bxBuild(parsed);
    S._bxBefore = Object.fromEntries(D.accounts.map(a => [a.id, D.bal?.[a.id] ? r2(+D.bal[a.id].v) : NaN])); S._bxP = P;
    return fiAccDialog(P);
  }catch(e){ console.warn(e); return prev.apply(this, arguments); }
}; f._alt = prev; return f; })(bkImportFiles);   // _alt: bisheriger Weg (nur für Tests und Vergleich)
// Nach dem Import: Kontostände laut Datei neben den Stand in der App vor dem Import
fiDone = (prev => function(st){ const r = prev.apply(this, arguments);
  try{ const P = S._bxP, B = S._bxBefore; S._bxP = null; if(!P || !B) return r;
    const rows = P.accs.map(a => { const acc = D.accMap?.[a.key], A = acc && D.accounts.find(x => x.id === acc); if(!A) return '';
      const L = a.list.filter(x => isFinite(x.saldo) && !x.pend), z = bkEndSaldo(a.list, a), fileV = z ? z.saldo : a.endSaldo, cur = accCur(A) || a.cur || 'CHF', before = B[acc],
        now = D.bal?.[acc] ? r2(+D.bal[acc].v) : NaN;
      return `<div class="li small" style="gap:8px"><span class="sp"><b>${esc(A.name)}</b><em class="muted" style="display:block;font-style:normal">${isFinite(fileV) ? `laut Datei ${esc(a.cur)} ${chf(fileV)}${z ? ' (' + dShort(z.d) + ')' : ''}` : 'Datei ohne Kontostand – Stand aus Wallet bzw. von Hand'}</em></span>
        <span class="num">${isFinite(now) ? `${isFinite(before) && Math.abs(before - now) >= 0.01 ? `vorher ${chf(before)} → ` : ''}${esc(cur)} ${chf(now)}` : '<span class="muted">kein Stand</span>'}</span></div>`; }).join('');
    if(rows) setTimeout(() => { const b = $('#dlgbody .acts'); if(b && $('#dlg')?.open) b.insertAdjacentHTML('beforebegin', `<h4 style="margin:10px 0 4px">Kontostände</h4><div class="list">${rows}</div>`); }, 30);
  }catch(e){ console.warn(e); }
  return r; })(fiDone);
// Konto erraten: zuerst gemerkte Zuordnung, sonst das Konto, in dem schon die meisten dieser Buchungen
// liegen (gleicher Betrag, ± 3 Tage – z. B. aus Wallet), sonst passender Kontostand, sonst Name.
fiGuessAcc = (prev => function(a){
  const m = D.accMap?.[a.key]; if(m && D.accounts.some(x => x.id === m)) return m;
  try{ if(a.list?.length){ const L = D.accounts.filter(x => !x.archived), sample = a.list.slice(-60);
      const score = L.map(x => ({x, s:sample.filter(r => txOfAmt(r.sa).some(t => (t.bacc || t.acc) === x.id && Math.abs((t.imp ? +t.sa : sv(t)) - r.sa) < 0.011 && Math.abs(bkDayDiff(t.d, r.d)) <= 3)).length})).sort((p, q) => q.s - p.s);
      if(score[0] && score[0].s >= Math.min(5, Math.ceil(sample.length * 0.3)) && score[0].s > (score[1]?.s || 0)) return score[0].x.id;
      const z = a.list.filter(r => isFinite(r.saldo)).at(-1);
      if(z){ const hit = L.filter(x => D.bal?.[x.id] && Math.abs(+D.bal[x.id].v - z.saldo) < 0.011); if(hit.length === 1) return hit[0].id; } } }catch(e){ console.warn(e); }
  return prev.apply(this, arguments); })(fiGuessAcc);
// Unscharfer Abgleich, wenn kein genauer Treffer: gleiches Konto, ± 3 Tage, Betrag ± 2 % (max. CHF 3) und
// gleicher Händler bzw. beide Seiten Übertrag – z. B. Wallet bucht die Revolut-Aufladung inkl. Gebühr oder
// rechnet Fremdwährung zu einem anderen Kurs um.
var bxWords = s => bkNorm(String(s || '')).split(' ').filter(w => w.length > 3 && !/^(kartenbezahlung|giro|zahlung|einzahlung|belastung|transfer|umtausch)$/.test(w));
fiMatch = (prev => function(acc, x, used){
  // genauer Treffer: bei mehreren den mit dem nächsten Datum
  const ex = txOfAcc(acc).filter(t => !used.has(t.id) && !t.planned && !t.vorm && (t.bacc || t.acc) === acc && Math.abs((t.imp ? +t.sa : sv(t)) - x.sa) < 0.011 && Math.abs(bkDayDiff(t.d, x.d)) <= 3)
    .sort((p, q) => Math.abs(bkDayDiff(p.d, x.d)) - Math.abs(bkDayDiff(q.d, x.d)))[0];
  if(ex) return ex;
  const m = prev.apply(this, arguments); if(m) return m;
  const tol = Math.min(3, Math.max(0.05, Math.abs(x.sa) * 0.02)), wx = bxWords(x.text);
  return txOfAcc(acc).find(t => !used.has(t.id) && !t.planned && !t.vorm && (t.bacc || t.acc) === acc && Math.sign(t.imp ? +t.sa : sv(t)) === Math.sign(x.sa)
    && Math.abs((t.imp ? +t.sa : sv(t)) - x.sa) <= tol && Math.abs(bkDayDiff(t.d, x.d)) <= 3
    && ((x.tr && isTr(t)) || (wx.length && bxWords((t.n || '') + ' ' + (t.note || '')).some(w => wx.includes(w))))) || null;
})(fiMatch);
// Fremdwährungskonto: Wallet speichert dort CHF-Beträge, die Bank die Kontowährung. Dann gilt ein Treffer
// bei passendem Kursverhältnis (0.85–1.25), ± 2 Tage und gleichem Händler bzw. Übertrag auf beiden Seiten.
fiMatch = (prev => function(acc, x, used){
  const m = prev.apply(this, arguments); if(m) return m;
  const A = D.accounts.find(a => a.id === acc); if(!A || accCur(A) === 'CHF') return null;
  const wx = bxWords(x.text);
  return txOfAcc(acc).find(t => { if(used.has(t.id) || t.planned || t.vorm || (t.bacc || t.acc) !== acc || t.src !== 'wallet') return false;
    const v = t.imp ? +t.sa : sv(t), q = x.sa / v; if(!(q >= 0.85 && q <= 1.25) || Math.abs(bkDayDiff(t.d, x.d)) > 2) return false;
    return (x.tr && isTr(t)) || (wx.length && bxWords((t.n || '') + ' ' + (t.note || '')).some(w => wx.includes(w))); }) || null;
})(fiMatch);
