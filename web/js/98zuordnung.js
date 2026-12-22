/* ---------- Zuordnung Bankzeile ↔ Buchung (2.2.1) ----------
   Fehler bis 2.2.0: «gleicher Betrag, ± 3 Tage» galt auch gegenüber Buchungen, die selbst schon aus einer Bankdatei
   stammen. Montag und Dienstag je CHF 4.50 beim selben Kaffee → Dienstag wurde still weggelassen, der Kontostand war falsch.
   Regel jetzt: Eine Buchung, deren Bankzeile bekannt ist, trägt einen Ausweis t.bkd[konto] = {d: Datum, v: Betrag in
   Kontowährung, k: Prüfsumme des Textes}. Sie deckt nur noch genau diese Zeile ab, jede Zeile höchstens einmal.
   Die ± Tage bleiben für Buchungen ohne Bankzeile (von Hand, Wallet, alter Import, noch offene Kartenzahlungen).
   Alle Zeilen werden gemeinsam zugeordnet: zuerst genau, dann ungefähr. */
var ZU = { map: null, heal: false };
const zuKey = s => bkHash(bkNorm(String(s || '')));
function zuId(t, acc){
  if(t.bkd?.[acc]) return t.bkd[acc];
  if(!t.fi || t.src !== 'bank' || !t.imp || t.pend || (t.bacc || t.acc) !== acc) return null;
  const cur = fxCurOf(acc); if(cur !== 'CHF' && !(t.ocur === cur && isFinite(t.oa))) return null;
  return { d: t.d, v: cur === 'CHF' ? +t.sa : +t.oa }; }
function zuPlan(P, accOf){
  const map = new Map(), by = {}; for(const a of P.accs){ const acc = accOf[a.key]; if(acc) (by[acc] ??= []).push(...a.list); }
  const near = (p, q) => Math.abs(bkDayDiff(p, q)), eq = (a, b) => Math.abs(a - b) < 0.011, taken = new Set();
  for(const [acc, R] of Object.entries(by)){ if(!R.length) continue;
    const mine = D.tx.filter(t => !t.planned && !t.vorm && (t.bacc === acc || t.acc === acc || t.toAcc === acc || t.bkd?.[acc]));
    const K = [], O = []; for(const t of mine){ const z = zuId(t, acc); if(z) K.push({ t, z }); else O.push(t); }
    const lo = R.reduce((m, x) => x.d < m ? x.d : m, '9999'), hi = R.reduce((m, x) => x.d > m ? x.d : m, '0000'), left = new Set(R), free = new Set(K);
    const idx = new Map(); for(const k of K) (idx.get(k.z.d) || idx.set(k.z.d, []).get(k.z.d)).push(k);
    const give = (x, k) => { map.set(x, k.t); left.delete(x); free.delete(k); };
    const word = (x, t) => { const w = bxWords(x.text); return !w.length || bxWords((t.n || '') + ' ' + (t.note || '')).some(q => w.includes(q)); };
    const pass = ok => { for(const x of [...left]){ const k = (idx.get(x.d) || []).find(k => free.has(k) && eq(k.z.v, x.sa) && ok(x, k)); if(k) give(x, k); } };
    pass((x, k) => k.z.k ? k.z.k === zuKey(x.text) : bkNorm(k.t.n || '') === bkNorm(x.text.slice(0, 140)));       // 1. gleicher Tag, Betrag, Text
    pass((x, k) => x.d === lo && !x.full && !k.z.c ? !k.z.k && word(x, k.t) : true);                                                 // 2. gleicher Tag und Betrag, anderer Text (anderes Dateiformat); der erste Tag kann angeschnitten sein
    // 3. Die Bank hat das Datum verschoben: Buchung liegt im Zeitraum der Datei, steht dort aber nicht mehr an ihrem Tag
    for(const x of [...left]){ const k = [...free].filter(k => k.z.d > lo && k.z.d <= hi && eq(k.z.v, x.sa) && near(k.z.d, x.d) <= 3 && (k.z.k ? k.z.k === zuKey(x.text) : word(x, k.t))).sort((p, q) => near(p.z.d, x.d) - near(q.z.d, x.d))[0]; if(k) give(x, k); }
    // 4. Buchungen ohne Bankzeile: zuerst gleicher Tag, dann die bisherigen Regeln (± 3 Tage, ähnlicher Betrag, Kurs)
    const val = t => isTr(t) && !t.imp ? txEffect(t, acc) : fxCurOf(acc) !== 'CHF' ? NaN : (t.bacc || t.acc) === acc ? dupVal(t) : NaN, open = new Set(O.filter(t => !taken.has(t.id + '|' + acc)));
    const put = (x, t) => { map.set(x, t); left.delete(x); open.delete(t); taken.add(t.id + '|' + acc); };
    for(const max of [0, 3]) for(const x of [...left]){ const t = [...open].filter(t => eq(val(t), x.sa) && near(t.d, x.d) <= max && ggFits(t, x)).sort((p, q) => near(p.d, x.d) - near(q.d, x.d) || word(x, q) - word(x, p))[0]; if(t) put(x, t); }
    const used = new Set(); for(const { t } of K){ used.add(t.id); used.add(t.id + '|' + acc); } for(const t of O) if(!open.has(t)){ used.add(t.id); used.add(t.id + '|' + acc); }
    for(const x of [...left]){ const t = zuOld(acc, x, used); if(t && ggFits(t, x)){ used.add(t.id); put(x, t); } }
    for(const x of left) map.set(x, null); }
  return map; }
var zuOld = fiMatch;
fiMatch = function(acc, x, used){ return ZU.map?.has(x) ? ZU.map.get(x) : zuOld.call(this, acc, x, used); };
// «Vielleicht schon vorhanden» nur noch gegenüber Buchungen ohne bekannte Bankzeile
dupSimilar = (prev => function(t, x){ if(!ggFits(t, x)) return false; if(ZU.map && !ZU.heal && zuId(t, t.bacc || t.acc)) return false; return prev.apply(this, arguments); })(dupSimilar);
healFind = (prev => function(){ ZU.heal = true; try{ return prev.apply(this, arguments); } finally { ZU.heal = false; } })(healFind);
// Ein eigener Eintrag mit bekannter Bankzeile wird nie durch eine andere Bankzeile ersetzt
dupLow = (prev => t => !(t.bkd && Object.keys(t.bkd).length) && prev(t))(dupLow);
fiPlan = (prev => function(P, accOf){ try{ ZU.map = zuPlan(P, accOf); }catch(e){ ZU.map = null; console.warn('zu', e); }
  try{ return prev.apply(this, arguments); } finally { ZU.map = null; } })(fiPlan);
// Beim Übernehmen: Ausweis an neue und an erkannte Buchungen schreiben
fiApply = (prev => function(P, X){
  // Reihenfolge in der Datei (i, grösser = später) und Saldo der Bank nach der Zeile (s), für den Kontostand pro Buchung
  const seq = new Map(); for(const a of P.accs) a.list.forEach((x, i) => seq.set(x, i));
  const have = new Set(D.tx.map(t => t.id)), row = X.rows.filter(r => r.acc).map(r => ({ r, z: { d: r.x.d, v: r.x.sa, k: zuKey(r.x.text), i: seq.get(r.x) || 0, ...(isFinite(r.x.saldo) ? { s: r.x.saldo } : {}), ...(r.x.full ? { c: 1 } : {}) }, m: r.m || (r.unsure && !r.take ? r.unsure : null) }));
  const mark = () => { const neu = D.tx.filter(t => !have.has(t.id) && t.fi && t.src === 'bank'); let i = 0;
    for(const { r, z, m } of row){ let t = m; if(!t){ t = neu[i++]; if(!t || t.d !== z.d || t.bacc !== r.acc) break; } else if(!D.tx.includes(t)) continue;
      if(r.x.pend) continue; delete t.pend; (t.bkd ??= {})[r.acc] = z; } };
  const out = prev.apply(this, arguments); try{ mark(); save(); }catch(e){ console.warn('zu', e); } return out; })(fiApply);
// Zeilen mit unmöglichem Datum (31.02., 99.99.9999) oder ohne lesbaren Betrag nie übernehmen – und es sagen
const zuDay = d => { if(!/^(19[89]\d|20\d\d)-\d\d-\d\d$/.test(d || '')) return false; const x = new Date(d + 'T12:00:00Z'); return !isNaN(x) && x.toISOString().slice(0, 10) === d; };
bkRowsFrom = (prev => function(){ const L = prev.apply(this, arguments), ok = L.filter(x => zuDay(x.d) && isFinite(x.sa)); ZU.bad = L.length - ok.length; return ok; })(bkRowsFrom);
fiPreview = (prev => function(){ const r = prev.apply(this, arguments), n = ZU.bad; ZU.bad = 0;
  if(n) setTimeout(() => $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', `<p class="small bad"><b>${n} Zeile${n === 1 ? '' : 'n'} nicht lesbar</b> (Datum oder Betrag ungültig) – nicht übernommen. Bitte in der Datei prüfen.</p>`), 35);
  return r; })(fiPreview);
csvDate = (prev => function(){ const d = prev.apply(this, arguments); return d && /^\d{4}-\d\d-\d\d$/.test(d) && !zuDay(d) ? '' : d; })(csvDate);
