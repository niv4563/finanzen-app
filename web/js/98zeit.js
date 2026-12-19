/* ---------- Gleicher Tag + gleiche Uhrzeit + gleicher Betrag = dieselbe Buchung (1.99.11) ----------
   Enthält eine Datei die Uhrzeit (Revolut, Wallet-Einträge mit echter Zeit, ...), gilt: stimmen Tag, Uhrzeit
   (auf die Sekunde) und Betrag im selben Konto überein, ist es dieselbe Zahlung – sie wird nie ein zweites Mal
   übernommen, auch nicht innerhalb derselben Datei. Reine Datumsangaben ohne echte Uhrzeit (00:00, 01:00, 02:00
   oder gar keine Zeit, z. B. UBS/PostFinance) lassen die bisherigen Regeln gelten: zwei gleiche Beträge am selben
   Tag ohne Uhrzeit können zwei echte Zahlungen sein (zweimal derselbe Kaffee) und werden nicht gelöscht.
   Bereinigung: auch bereits vorhandene Doppelte mit gleicher Zeit werden unter Daten › «Doppelte Buchungen» gefunden. */
function tmOf(s){
  const m = String(s || '').match(/(?:^|[\sT])(\d{1,2}):(\d{2})(?::(\d{2}))?(?!\d)/); if(!m || +m[1] > 23 || +m[2] > 59) return '';
  const t = m[1].padStart(2, '0') + ':' + m[2] + ':' + (m[3] || '00');
  return /^0[012]:00:00$/.test(t) ? '' : t;          // Platzhalter «nur Datum»
}
var tmKey = (acc, d, tm, v) => [acc, d, tm, rp(v)].join('|');
var tmVal = t => t.imp ? +t.sa : sv(t);
function tmHave(){ const m = new Map(); for(const t of D.tx){ if(!t.tm || t.planned || t.vorm) continue; const k = tmKey(t.bacc || t.acc, t.d, t.tm, tmVal(t)); if(!m.has(k)) m.set(k, t); } return m; }

// Klassische Dateien (Wallet, andere Banken): Zeilen mit gleicher Zeit schon vorhanden oder doppelt in der Datei → weglassen
bkApply = (prev => function(results){
  try{ const have = tmHave(), seen = new Set(); let n = 0;
    for(const r of results){ if(r.err || !r.list || !r.f) continue;
      r.list = r.list.filter(x => { if(!x.tm) return true; const acc = r.f.wallet ? D.accMap['wallet:' + (x.wacc || 'Wallet')] : D.accMap[r.f.accKey]; if(!acc) return true;
        const k = tmKey(acc, x.d, x.tm, x.sa); if(have.has(k) || seen.has(k)){ n++; return false; } seen.add(k); return true; }); }
    S._tmSkip = n; }catch(e){ console.warn(e); }
  return prev.apply(this, arguments); })(bkApply);

// Sammeldatei / Kontoauszüge: Vorschau und Übernahme
fiPlan = (prev => function(P, accOf, catOf){ const X = prev.apply(this, arguments); X.tmN = 0;
  try{ const have = tmHave(), seen = new Set();
    for(const r of X.rows){ if(!r.x.tm || !r.acc) continue; const k = tmKey(r.acc, r.x.d, r.x.tm, r.x.sa), ex = have.get(k);
      if(!r.m && (ex || seen.has(k))){ r.m = ex || {id:'_tmdup', c:'_x', imp:false}; r.better = false; X.neu--; X.da++; X.tmN++;
        const s = X.perAcc[r.a.key]; if(s){ s.neu--; s.da++; } }
      seen.add(k); } }catch(e){ console.warn(e); }
  return X; })(fiPlan);
// schon vorhandene Buchungen lernen die Uhrzeit nach (damit spätere Prüfungen genauer werden)
fiApply = (prev => function(P, X, withRec){
  try{ for(const r of X.rows) if(r.m && r.m.imp && !r.m.tm && r.x.tm) r.m.tm = r.x.tm; }catch(e){ console.warn(e); }
  return prev.apply(this, arguments); })(fiApply);

// Bereinigen: gleiche Zeit + Betrag im selben Konto → Doppelte
dupFind = (prev => function(){
  const pairs = prev.apply(this, arguments), used = new Set(pairs.flatMap(p => [p.dup.id, p.keep.id])), from = S.dupAll ? '0000' : dupFrom(), by = new Map();
  for(const t of D.tx){ if(!t.tm || t.planned || t.vorm || used.has(t.id) || t.d < from) continue; const k = tmKey(t.bacc || t.acc, t.d, t.tm, tmVal(t)); (by.get(k) || by.set(k, []).get(k)).push(t); }
  for(const l of by.values()){ if(l.length < 2) continue; l.sort((a, b) => dupRank(b) - dupRank(a)); const keep = l[0];
    for(const dup of l.slice(1)) pairs.push({dup, keep, tm:true}); }
  return pairs.sort((p, q) => q.dup.d.localeCompare(p.dup.d)); })(dupFind);
