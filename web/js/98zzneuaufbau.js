/* ---------- Sauber neu aufbauen (2.5.0) ----------
   Wunsch des Besitzers (22.12.2026): «Kontostände, Kreditkarte stimmen alles nicht. Soll ich von vorne beginnen, dass es sauber kommt?»
   Ursachen: zwei Kreditkarten mit je eigenen Bankdaten in einem Konto der App; Doppelte und Lücken aus Wallet, Bankdateien und
   Handeinträgen; daraus rückwärts gerechnete Kontostände waren für die Vergangenheit falsch.
   Weg: Alle Bankdateien auf einmal wählen, jede Datei bekommt ihr eigenes Konto, der heutige Stand wird einmal bestätigt.
   Im Zeitraum jeder Datei gilt danach genau die Datei: jede Zeile einmal, sonst nichts. Kategorien, Notizen und Belege bleiben.
   Was die Bank nicht kennt, kommt ins Archiv (nichts wird gelöscht, Rückgängig möglich). Buchungen vor dem Zeitraum bleiben für
   die Statistik, zeigen aber keinen Kontostand mehr (D.buch[konto].from) – lieber keiner als ein falscher.
   Prinzip wie bei anderen Finanz-Apps: Anfangsstand + jede Bankzeile genau einmal = Kontostand, geprüft gegen die Bank. */
var NB = { P: null };
// Zahlentastaturen am Handy haben oft keine Minustaste → Vorzeichen als Auswahl
const sgnSel = (id, debt) => `<select data-sgn="${esc(id)}" aria-label="Schulden oder Guthaben"><option value="-" ${debt ? 'selected' : ''}>Schulden (offener Betrag)</option><option value="+" ${debt ? '' : 'selected'}>Guthaben</option></select>`;
const sgnVal = (id, v) => { const s = document.querySelector(`#dlgbody [data-sgn="${CSS.escape(id)}"]`); return !s || isNaN(v) ? v : s.value === '-' ? -Math.abs(v) : Math.abs(v); };
const nbD = d => d ? d.split('-').reverse().join('.') : '–';
function nbOpen(){
  dialog(`<h3>Sauber neu aufbauen</h3>
    <p class="small">Lade für <b>jedes Konto und jede Kreditkarte</b> die Bankdatei herunter, möglichst ab Anfang des letzten Monats. Dann alle Dateien hier auf einmal wählen.</p>
    <ul class="small" style="padding-left:18px"><li>Im Zeitraum der Datei gilt danach genau, was die Bank zeigt.</li><li>Deine Kategorien, Notizen und Belege bleiben.</li><li>Doppelte und falsche Einträge kommen ins Archiv, nichts wird gelöscht.</li><li><b>Wallet-Export (CSV) mitwählen:</b> Deine alten Einträge kommen vollständig herein.</li></ul>
    <label class="f">Bankdateien und Wallet-Export (Excel, CSV, XML oder ZIP, mehrere möglich)<input type="file" id="nbfile" multiple ${NATIVE ? '' : 'accept=".csv,.txt,.xml,.zip,.xlsx,.xlsm,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"'}></label><p class="small bad" id="nberr"></p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Weiter</button></div>`,
  k => { if(k !== 'ok') return; const F = [...($('#nbfile')?.files || [])]; if(!F.length){ $('#nberr').textContent = 'Bitte zuerst die Bankdateien wählen.'; return false; } setTimeout(() => nbRead(F), 40); }); }
/* Einträge aus Wallet mitnehmen (Wunsch des Besitzers): Export-Datei (CSV) mitwählen. Vor dem Zeitraum der Bankdateien kommt jeder
   Eintrag herein, der noch fehlt. Im Zeitraum der Bankdateien gilt die Bank: Dort gehen nur Kategorie, Notiz, Empfänger und Labels über. */
/* Wallet schreibt bei Bankabgleichen den ganzen Banktext ins Feld «payee» («KAUF/DIENSTLEISTUNG VOM …») oder die Rubrik der Bank («Freizeit // Hotel»).
   Das ist kein Empfänger: Es blockierte bisher den richtigen Namen aus der Bankdatei (2.9.0). */
const BANKTXT = /^\s*(?:twint\b|kauf\b|kauf\/|lastschrift|gutschrift|bargeldbezug|dauerauftrag|e-?finance|auftrag\b|ladung\b|zahlung\b|belastung|preis\b|zins\b)|\/\/|karten? ?nr/i;
function nwPayee(p){ p = String(p || '').trim(); if(!p || /\/\//.test(p)) return {}; if(!BANKTXT.test(p)){ const m = p.match(/^(.{2,}?)\s+((?:CH|LI)\d{2}[A-Z0-9]{17})$/i); return m ? { pe: m[1].slice(0, 80), kn: m[2].toUpperCase() } : { pe: p.slice(0, 80) }; }
  const f = txFields({ text: p, raw: p }), o = {}; if(f.pe){ o.pe = f.pe; o.pa = 1; } for(const k of ['kn', 'ad', 'bt', 'wi', 'nt']) if(f[k]) o[k] = f[k]; if(o.nt) o.na = 1; return o; }
function nwParse(txt){ const R = parseCSV(txt), H = (R[0] || []).map(h => String(h).trim().toLowerCase()), c = n => H.indexOf(n); if(c('account') < 0 || c('category') < 0 || c('amount') < 0 || c('date') < 0) return null;
  const out = []; for(const r of R.slice(1)){ const g = n => c(n) < 0 ? '' : String(r[c(n)] ?? '').trim(), raw = csvNum(g('amount')), ref = csvNum(g('ref_currency_amount')), d = csvDate(g('date')); if(!d || !isFinite(raw) || !raw) continue;
    const sg = /ausgabe|expense/i.test(g('type')) ? -1 : /einnahme|income/i.test(g('type')) ? 1 : Math.sign(raw), cur = g('currency') || 'CHF';
    out.push({ d, tm: tmOf(g('date')), sa: r2(sg * Math.abs(isFinite(ref) && ref ? ref : raw)), oa: cur === 'CHF' ? null : r2(sg * Math.abs(raw)), cur, acc: g('account') || 'Wallet', wcat: g('category'), text: g('note'), f: nwPayee(g('payee')), tags: kTags(g('labels').replace(/\|/g, ',')), tr: /true|ja|1/i.test(g('transfer')) }); }
  return out.length ? out : null; }
function nwRun(W, map){ const st = { neu: 0, erg: 0, da: 0, nb: 0 }, idx = new Map(), used = new Set(), lo = {}, grp = {}, had = new Set(D.accounts.map(a => a.id)), delta = {};
  for(const n of new Set(W.map(x => x.acc))){ let id = map[n]; if(id === '_new'){ const f = W.find(x => x.acc === n), t = wTypeOf('', n), debt = /kredit|karte|visa|master|schuld/i.test(n); id = 'a' + uid();
      D.accounts.push({ id, name: n, kind: debt ? 'debt' : 'asset', cur: f.cur === 'CHF' ? undefined : f.cur, rate: 0, startYm: W.filter(x => x.acc === n).reduce((m, x) => x.d < m ? x.d : m, '9999').slice(0, 7), start: 0, out: 0, outM: {}, abos: false }); map[n] = id; }
    if(id) (D.accMap ??= {})['wallet:' + n] = id; }
  for(const a of D.accounts) grp[a.id] = accGrp(a) === 'karte' && !isLoanAcc(a) ? '*karte' : a.id;               // in Wallet waren beide Karten oft ein Konto
  for(const t of D.tx){ if(t.planned || t.vorm) continue; for(const a in t.bkd || {}) if(!lo[a] || t.bkd[a].d < lo[a]) lo[a] = t.bkd[a].d;
    for(const a of new Set(t.imp ? [ggHome(t)] : nfAccs(t))){ const e = txEffect(t, a); if(!e) continue; const k = grp[a] + '|' + Math.round(e * 100); (idx.get(k) || idx.set(k, []).get(k)).push(t); } }
  for(const a in D.buch || {}) lo[a] = lo[a] && lo[a] < D.buch[a].from ? lo[a] : D.buch[a].from;
  const occ = {}, add = [], rest = [], take = (x, max) => { const L = (idx.get(grp[map[x.acc]] + '|' + Math.round(x.sa * 100)) || []).filter(t => !used.has(t.id) && Math.abs(bkDayDiff(t.d, x.d)) <= max); L.sort((p, q) => Math.abs(bkDayDiff(p.d, x.d)) - Math.abs(bkDayDiff(q.d, x.d))); return L[0]; };
  const catOf = x => { if(x.tr) return BK_TRANSFER; const m = x.wcat.toUpperCase().slice(0, 40); let c = D.walletMap?.[m] || D.walletMap?.[x.wcat]; if(c === '_skip') c = ''; c ||= D.cats.find(q => !q.archived && bkNorm(q.name) === bkNorm(x.wcat))?.id; return c || (x.sa > 0 && /einnahm|einkommen|lohn|gehalt|zins/i.test(x.wcat) ? '_inc' : '_offen'); };
  const enrich = (t, x) => { let ch = 0; const c = catOf(x); if((!t.c || t.c === '_offen') && c !== '_offen'){ t.c = c; if(t.imp) t.a = c === BK_TRANSFER ? 0 : c === '_inc' ? Math.abs(t.sa) : -t.sa; ch = 1; }
    if(x.text && !t.nt && bkNorm(t.n || '') !== bkNorm(x.text)){ t.nt = x.text.slice(0, 200); ch = 1; } for(const k of ['pe', 'kn', 'ad', 'bt', 'wi', 'nt']) if(x.f[k] && !t[k]){ t[k] = x.f[k]; if(k === 'pe' && x.f.pa) t.pa = 1; if(k === 'nt') t.na = 1; ch = 1; }
    if(x.tags.length){ const n = [...new Set([...(t.tags || []), ...x.tags])]; if(n.length !== (t.tags || []).length){ t.tags = n; ch = 1; } } return ch; };
  const todo = W.filter(x => map[x.acc]);
  const left = todo.filter(x => { const t = take(x, 0); if(!t) return true; used.add(t.id); enrich(t, x) ? st.erg++ : st.da++; return false; });
  for(const x of left){ const id = map[x.acc], t = take(x, 3), old = x.d < (lo[id] || '9999'); if(t && !(old && t.src === 'wallet')){ used.add(t.id); enrich(t, x) ? st.erg++ : st.da++; continue; }
    if(!old){ st.nb++; continue; }
    const b = [id, x.d, x.sa, x.text, x.wcat].join('|'); occ[b] = (occ[b] || 0) + 1; const c = catOf(x);
    D.tx.push({ id: 'w_' + bkHash(b + '|' + occ[b]) + x.d.replace(/-/g, ''), d: x.d, c, a: c === BK_TRANSFER ? 0 : c === '_inc' ? Math.abs(x.sa) : -x.sa, sa: x.sa, n: (x.text || x.f.pe || x.wcat).slice(0, 140), wc: x.wcat.toUpperCase().slice(0, 40), src: 'wallet', imp: true, bacc: id, acc: mainAcc().id,
      ...(x.tm ? { tm: x.tm } : {}), ...x.f, ...(x.tags.length ? { tags: x.tags } : {}), ...(x.oa != null ? { oa: x.oa, ocur: x.cur } : {}) }); st.neu++; delta[id] = (delta[id] || 0) + (x.oa ?? x.sa); }
  // Ältere Einträge ändern den heutigen Kontostand nie: bei Konten ohne eingetragenen Stand den Anfangsstand ausgleichen
  for(const id in delta){ const a = ggAcc(id); if(a && had.has(id) && !D.bal?.[id]) a.start = r2((+a.start || 0) - delta[id]); }
  TXI = null; return st; }
async function nbRead(files){
  const ok = [], bad = []; let W = []; files = await zipOpen(files); for(const f of files){ let A = null, w = null; try{ const txt = await bkReadFile(f); w = nwParse(txt); A = w ? null : bxParse(f.name, txt); }catch(e){} if(w) W = W.concat(w); else if(A) ok.push(A); else bad.push(f.name + (await xlOld(f) ? ' (altes Excel-Format: in Excel als .xlsx speichern)' : '')); }
  NB.W = W.length ? W : null;
  if(!ok.length && !W.length){ dialog(`<h3>Nicht erkannt</h3><p class="small">In ${bad.map(esc).join(', ')} wurden keine Buchungen gefunden. Bitte die Excel- oder CSV-Datei so verwenden, wie das E-Banking sie liefert.</p><div class="acts"><button class="btn pri" data-dlg="ok">Gut</button></div>`, () => {}); return; }
  NB.P = ok.length ? bxBuild(ok) : { accs: [], rec: [] }; nbAsk(NB.P, bad); }
// Vorschlag je Datei: jedes Konto höchstens einmal; für die zweite Kreditkarte ein neues Konto
function nbGuess(P){ const G = P.accs.map(a => ({ a, id: D.accMap?.[a.key] && ggAcc(D.accMap[a.key]) ? D.accMap[a.key] : '', sure: true })); const used = new Set();
  for(const g of G) if(g.id){ if(used.has(g.id)) g.id = ''; else used.add(g.id); }
  for(const g of G) if(!g.id){ const id = fiGuessAcc(g.a); g.id = id && !used.has(id) && ggAcc(id) && (accGrp(ggAcc(id)) === 'karte') === (g.a.art === 'Kreditkarte') ? id : '_new'; if(g.id !== '_new') used.add(g.id); }
  return G; }
function nbAsk(P, bad){
  const W = NB.W, WN = W ? [...new Set(W.map(x => x.acc))] : [];
  const G = nbGuess(P), rest = activeAccs().filter(a => !G.some(g => g.id === a.id) && !(typeof isL3 === 'function' && isL3(a) && !l3Vis()) && (D.bal?.[a.id] || D.tx.some(t => txEffect(t, a.id))));
  dialog(`<h3>Stimmt das so?</h3>${bad?.length ? `<p class="small bad">Nicht erkannt: ${bad.map(esc).join(', ')}</p>` : ''}
    ${G.map(({ a, id }, i) => { const z = bkEndSaldo(a.list, a), card = a.art === 'Kreditkarte'; return `<fieldset class="nfacc" data-nb="${i}"><legend>${esc(a.name)}</legend>
      <p class="small muted" style="margin:0 0 6px">${a.list.length} Buchungen, ${nbD(a.list[0].d)} bis ${nbD(a.list.at(-1).d)}</p>
      <label class="f">Gehört zu<select data-nbacc>${`<option value="_new" ${id === '_new' ? 'selected' : ''}>＋ Neues Konto «${esc(a.name)}»</option>`}${D.accounts.filter(x => !x.archived).map(x => `<option value="${esc(x.id)}" ${x.id === id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
      ${z ? `<p class="small">✓ Kontostand laut Bank: <b class="num">${esc(a.cur)} ${chf(z.saldo)}</b> am ${nbD(z.d)}</p>` : `<label class="f">Kontostand jetzt laut E-Banking<input data-nbv inputmode="decimal" placeholder="CHF"></label>${card ? sgnSel('nb' + i, true) : ''}`}</fieldset>`; }).join('')}
    ${W ? `<fieldset class="nfacc"><legend>Wallet-Export</legend><p class="small" style="margin:0 0 6px"><b>${W.length} Einträge</b>, ${nbD(W.reduce((m, x) => x.d < m ? x.d : m, '9999'))} bis ${nbD(W.reduce((m, x) => x.d > m ? x.d : m, ''))}. Ältere kommen herein, im Zeitraum der Bankdateien gehen Kategorie, Notiz und Labels über.</p>
      <details class="small" ${WN.some(n => !D.accMap?.['wallet:' + n]) ? 'open' : ''}><summary>Konten zuordnen (${WN.length})</summary>${WN.map((n, i) => { const g = ggAcc(D.accMap?.['wallet:' + n]) ? D.accMap['wallet:' + n] : bkGuessAcc(n, { wallet: true }); return `<label class="f">${esc(n)}<select data-nw="${i}"><option value="">– nicht übernehmen –</option><option value="_new" ${g === '_new' ? 'selected' : ''}>＋ Neues Konto «${esc(n)}»</option>${D.accounts.filter(x => !x.archived).map(x => `<option value="${esc(x.id)}" ${x.id === g ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>`; }).join('')}</details></fieldset>` : ''}
    ${rest.length ? `<details class="small"><summary>Konten ohne Datei (${rest.length}), z. B. Bargeld</summary>${rest.map(a => `<label class="f">${esc(a.name)}<input data-nbrest="${esc(a.id)}" inputmode="decimal" placeholder="Stand jetzt, leer = unverändert"></label>`).join('')}</details>` : ''}
    <p class="small bad" id="nberr"></p><div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Neu aufbauen</button></div>`,
  k => { if(k !== 'ok') return; const err = (t, el) => { $('#nberr').textContent = t; el?.focus(); return false; }, V = [], seen = new Set();
    for(const f of document.querySelectorAll('#dlgbody [data-nb]')){ const a = P.accs[+f.dataset.nb], id = f.querySelector('[data-nbacc]').value, inp = f.querySelector('[data-nbv]'), v = inp ? sgnVal('nb' + f.dataset.nb, parseNum(inp.value)) : null;
      if(id !== '_new' && seen.has(id)) return err(`Zwei Dateien zeigen auf «${accName(id)}». Jede Karte und jedes Konto braucht ein eigenes.`, f.querySelector('select')); seen.add(id);
      if(inp && (!inp.value.trim() || isNaN(v))) return err(`Bitte bei «${a.name}» den Kontostand eintragen.`, inp); V.push({ a, id, v }); }
    const R = []; for(const i of document.querySelectorAll('#dlgbody [data-nbrest]')){ if(!i.value.trim()) continue; const v = parseNum(i.value); if(isNaN(v)) return err('Bitte einen gültigen Betrag eintragen.', i); R.push([i.dataset.nbrest, v]); }
    const map = {}; document.querySelectorAll('#dlgbody [data-nw]').forEach(s => { map[WN[+s.dataset.nw]] = s.value; });
    setTimeout(() => grobAsk('Neu aufbauen', 'Im Zeitraum der Bankdateien gilt danach nur noch, was die Bank zeigt.', () => nbDone(nbRun(P, V, R, W && { W, map }))), 40); }); }
function nbRun(P, V, rest, wal){
  const snap = JSON.stringify(D), today = todayIso(), accOf = {}, catOf = {}, res = []; let arch = 0; const at = new Date().toISOString();
  const keepBal = Object.entries(D.accMap || {});
  for(const x of V){ if(x.id === '_new'){ const card = x.a.art === 'Kreditkarte'; x.id = 'a' + uid();
      D.accounts.push({ id: x.id, name: x.a.name, kind: card ? 'debt' : 'asset', grp: card ? 'karte' : /spar/i.test(x.a.art) ? 'sparen' : 'alltag', cur: x.a.cur, rate: 0, startYm: x.a.list[0].d.slice(0, 7), start: 0, out: 0, outM: {}, abos: false, liquid: !card }); }
    for(const [k, id] of keepBal) if(id === x.id && k !== x.a.key && (/^id:/.test(k) && x.a.art === 'Kreditkarte')) delete D.accMap[k];      // früher falsch zugeordnete Karte
    accOf[x.a.key] = x.id; (D.accMap ??= {})[x.a.key] = x.id; D.accMap['name:' + bkNorm(x.a.name)] = x.id; if(D.bal) delete D.bal[x.id]; }
  for(const a of P.accs) for(const x of a.list) if(x.cat && !(x.cat in catOf)) catOf[x.cat] = fiGuessCat(x.cat) || '_offen';
  const X = fiPlan(P, accOf, catOf), used = new Set(), have = new Set(D.tx.map(t => t.id));
  for(const r of X.rows){ if(r.unsure){ if((!r.cat || r.cat === '_offen') && r.unsure.c && !isTr(r.unsure)) r.cat = r.unsure.c; r.unsure = null; }
    const t = r.m; if(!t) continue; used.add(t.id + '|' + r.acc);
    if(isTr(t) && !t.imp){ t.d = r.x.d; continue; }                                                    // eigener Übertrag kennt beide Konten: bleibt
    const inc = t.c === '_inc'; Object.assign(t, { imp: true, src: 'bank', fi: 1, d: r.x.d, sa: r.x.sa, bacc: r.acc, acc: mainAcc().id }); if(r.x.tm) t.tm = r.x.tm; if(r.x.pend) t.pend = 1; else delete t.pend;
    if(r.x.tr && !isTr(t)) t.c = BK_TRANSFER; if(inc && t.sa < 0) t.c = '_offen'; if(!t.n) t.n = r.x.text.slice(0, 140);
    t.a = isTr(t) ? 0 : t.c === '_inc' ? Math.abs(t.sa) : -t.sa; if(fxCurOf(r.acc) !== 'CHF' && !r.x.ocur){ t.oa = r.x.sa; t.ocur = fxCurOf(r.acc); const k = fxRate(t.ocur) || 1; t.sa = r2(r.x.sa * k); t.a = isTr(t) ? 0 : t.c === '_inc' ? Math.abs(t.sa) : -t.sa; } }
  // Im Zeitraum der Datei (nach dem ersten, evtl. angeschnittenen Tag) gilt nur, was in der Datei steht
  const drop = new Set(); for(const { a, id } of V){ const lo = a.list[0].d, hi = a.list.at(-1).d;
    for(const t of D.tx){ if(t.planned || t.vorm || t.d <= lo || t.d > hi || used.has(t.id + '|' + id)) continue; const mine = t.imp ? ggHome(t) === id : t.acc === id || (isTr(t) && t.toAcc === id); if(!mine) continue;
      if(t.gg && t.d === hi) continue; if([...used].some(u => u.startsWith(t.id + '|'))) continue; drop.add(t.id); } }
  for(const t of D.tx) if(drop.has(t.id)){ (D.txArchiv ??= []).push({ ...t, archAt: at, archWhy: 'neuaufbau' }); markDel(t.id); arch++; }
  D.tx = D.tx.filter(t => !drop.has(t.id)); TXI = null;
  const fd = fiDone; fiDone = () => {}; IS.want = null; try{ if(P.accs.length) fiApply(P, X, false); } finally { fiDone = fd; }
  for(const { a, id, v } of V){ if(v != null){ const r = ksApply(id, v, today); if(r) r.anchor.full = 1; } const lo = a.list[0].d;
    // Der erste Tag kann angeschnitten sein (Bank liefert z. B. nur 50 Zeilen). Steht dort noch etwas anderes, beginnt der Kontostand erst am Tag danach
    const cut = D.tx.some(t => t.d === lo && !t.bkd?.[id] && Math.abs(txEffect(t, id)) > 0.004); (D.buch ??= {})[id] = { from: cut ? dAdd(lo, 1) : lo, at }; }
  const wst = wal ? nwRun(wal.W, wal.map) : null;
  for(const [id, v] of rest || []) ksApply(id, v, today);
  GG.sig = null; const G = ggSync(); GG.offen = G.offen.length; try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){} TXI = null; calc(); save(); S.undo = { snap, label: 'Neuaufbau' };
  // Prüfung: jede Zeile der Datei genau einmal in der App, Summe gleich, Kontostand gleich
  const M = stMap(V.map(x => x.id)), mEnd0 = dAdd(today.slice(0, 8) + '01', -1);
  for(const { a, id, v } of V){ const lo = a.list[0].d, hi = a.list.at(-1).d, L = D.tx.filter(t => !t.pend && (!t.gg || t.bkd?.[id]) && t.d >= lo && t.d <= hi && Math.abs(nfEff(t, id)) > 0.004 && (t.bkd?.[id] || t.d > lo)), F = a.list.filter(x => !x.pend);
    const sum = L.reduce((s, t) => s + Math.round(nfEff(t, id) * 100), 0), soll = F.reduce((s, x) => s + Math.round((x.oa ?? x.sa) * 100), 0), z = bkEndSaldo(a.list, a), now = r2(+accValRaw(ggAcc(id)) || 0);
    const S0 = D.tx.filter(t => t.bkd?.[id]?.s != null && t.d >= D.buch[id].from), good = S0.filter(t => M.get(t.id + '|' + id)?.ok).length;
    const end = lo <= mEnd0 ? r2(now - D.tx.filter(t => t.d > mEnd0 && t.d <= today).reduce((s, t) => s + nfEff(t, id), 0)) : null;
    res.push({ id, cur: a.cur, n: F.length, got: L.length, sum, soll, now, want: v ?? z?.saldo, end, s: S0.length, good, ok: L.length === F.length && sum === soll && (v == null || Math.abs(now - v) < 0.005) }); }
  return { res, arch, offen: G.offen, mEnd0, wst }; }
function nbDone(R){
  S._ggVor = null; const all = R.res.every(r => r.ok);
  dialog(`<h3>${all ? '✓ Sauber aufgebaut' : 'Aufgebaut – bitte prüfen'}</h3>
    <div class="list">${R.res.map(r => `<div class="li small nbres"><div class="sp"><b>${esc(accName(r.id))}</b><br><span class="${r.ok ? 'pos' : 'bad'}">${r.ok ? '✓' : '✗'} ${r.got} von ${r.n} Bankzeilen</span>${r.s ? `<br><span class="muted">${r.good} von ${r.s} Saldi gleich wie bei der Bank</span>` : ''}</div>
      <div class="num" style="text-align:right">${esc(r.cur)} <b>${chf(r.now)}</b>${r.end != null ? `<br><span class="muted">Ende ${esc(ymLabel(R.mEnd0.slice(0, 7)))}: ${chf(r.end)}</span>` : ''}</div></div>`).join('')}</div>
    ${R.wst ? `<p class="small" id="nwres"><b>Aus Wallet:</b> ${R.wst.neu} ältere Einträge übernommen, ${R.wst.erg} Buchungen ergänzt (Kategorie, Notiz, Labels), ${R.wst.da} waren schon vollständig da.${R.wst.nb ? ` ${R.wst.nb} nicht übernommen, weil die Bank sie in diesem Zeitraum nicht kennt.` : ''}</p>` : ''}
    <p class="small muted">${R.res.length ? 'Vergleiche den Stand vom letzten Monatsende mit deinem E-Banking. Stimmt er, sind alle Buchungen seither richtig.' : 'Die Kontostände sind unverändert.'}${R.arch ? ` ${R.arch} Einträge, die die Bank nicht kennt, liegen im Archiv.` : ''}</p>
    ${R.offen.length ? `<div id="ggoffen"><h4 style="margin:10px 0 4px">Auf welches Konto ging der Übertrag?</h4><div class="list">${ggAskHtml(R.offen)}</div></div>` : ''}
    ${all && R.res.some(r => r.end != null) ? chk('nbzu', false, `Ich habe verglichen: Ende ${esc(ymLabel(R.mEnd0.slice(0, 7)))} stimmt bei allen Konten. Danach meldet die App jede Änderung in diesem Monat.`) : ''}
    <div class="acts"><button class="btn" data-dlg="undo">Rückgängig</button><button class="btn pri" data-dlg="ok">Fertig</button></div>`,
  k => { if(k !== 'undo' && $('#nbzu')?.checked){ const ym = R.mEnd0.slice(0, 7); for(const r of R.res) if(r.ok && r.end != null) zgSet(r.id, ym, r.end); (D.settings.mKonto ??= {})[ym] = { at: todayIso(), n: R.res.length, off: 0 }; } if(k === 'undo' && S.undo?.label === 'Neuaufbau'){ D = JSON.parse(S.undo.snap); S.undo = null; TXI = null; calc(); save(); toastMsg('Alles wie vorher.'); } D.settings.nbSeen = 1; setTimeout(() => { calc(); save(); render(); }, 30); }); }
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="nbopen"],[data-act="nblater"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation();
  if(b.dataset.act === 'nblater'){ D.settings.nbSeen = 1; save(); $('#nbhint')?.remove(); return; } if($('#dlg')?.open) $('#dlg').close(); setTimeout(nbOpen, 30); }, true);
vDaten2 = (prev => function(){ return `<section class="card" id="nbcard"><h3>Sauber neu aufbauen</h3><p class="small">Kontostände oder Kreditkarten stimmen nicht? Alle Bankdateien auf einmal wählen – danach gilt genau, was die Bank zeigt.</p><button class="btn pri" data-act="nbopen">Neu aufbauen</button></section>` + prev.apply(this, arguments); })(vDaten2);
function nbHint(){ try{ if(D && !S.locked && S.view === 'start' && !D.settings.nbSeen && !$('#nbhint') && D.tx.length > 200) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="hint row" id="nbhint" style="flex-wrap:wrap;gap:8px"><span class="sp"><b>Kontostände stimmen nicht?</b> Einmal aus den Bankdateien sauber neu aufbauen.</span><button class="btn sm pri" data-act="nbopen">Neu aufbauen</button><button class="btn sm ghost" data-act="nblater">Nicht nötig</button></div>`); }catch(e){ console.warn('nb', e); } }
render = (prev => function(){ const r = prev.apply(this, arguments); queueMicrotask(() => queueMicrotask(nbHint)); return r; })(render);
// Normales Hochladen: eine zweite Kreditkarte bekommt ein eigenes Konto vorgeschlagen, nicht das der ersten
fiAccDialog = (prev => function(P){ const r = prev.apply(this, arguments);
  try{ const M = Object.entries(D.accMap || {}); P.accs.forEach((a, i) => { const s = document.getElementById('fia' + i); if(!s || a.art !== 'Kreditkarte' || D.accMap?.[a.key]) return;
    if(M.some(([k, id]) => id === s.value && /^id:\d+-\d{4}$/.test(k) && k !== a.key) || P.accs.some((b, j) => j < i && b.art === 'Kreditkarte' && document.getElementById('fia' + j)?.value === s.value)) s.value = '_new'; }); }catch(e){ console.warn('nb', e); }
  return r; })(fiAccDialog);
