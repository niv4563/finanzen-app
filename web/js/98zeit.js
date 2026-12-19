/* ---------- Gleicher Tag + gleiche Uhrzeit + gleicher Betrag = dieselbe Buchung (1.99.11) ----------
   Enthält eine Datei die Uhrzeit (Revolut, Wallet-Einträge mit echter Zeit, ...), gilt: stimmen Tag, Uhrzeit
   (auf die Sekunde) und Betrag im selben Konto mit einer schon vorhandenen Buchung überein, ist es dieselbe Zahlung –
   sie wird nie ein zweites Mal übernommen (in Wallet-Dateien auch nicht innerhalb der Datei). Reine Datumsangaben ohne echte Uhrzeit (00:00, 01:00, 02:00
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
function tmHave(){ const m = new Map(); for(const t of D.tx){ if(!t.tm || t.planned || t.vorm) continue; const k = tmKey(t.bacc || t.acc, t.d, t.tm, tmVal(t)); (m.get(k) || m.set(k, []).get(k)).push(t); } return m; }

/* Wichtig (1.99.12): Ein Kontoauszug listet jede Zahlung so oft, wie sie stattgefunden hat. Drei Kartenzahlungen zu CHF 1.64 in
   derselben Sekunde sind drei Zahlungen – der laufende Kontostand der Bank beweist es. Darum gilt «gleiche Zeit + Betrag =
   dieselbe Zahlung» nur gegenüber bereits vorhandenen Buchungen (jede vorhandene Buchung deckt genau EINE Zeile der Datei ab)
   und innerhalb von Wallet-Dateien (die keinen laufenden Kontostand haben). Zeilen eines Kontoauszugs werden nie untereinander verworfen. */
bkApply = (prev => function(results){
  try{ const have = tmHave(), seen = new Set(), use = new Map(); let n = 0;
    for(const r of results){ if(r.err || !r.list || !r.f) continue;
      r.list = r.list.filter(x => { if(!x.tm) return true; const acc = r.f.wallet ? D.accMap['wallet:' + (x.wacc || 'Wallet')] : D.accMap[r.f.accKey]; if(!acc) return true;
        const k = tmKey(acc, x.d, x.tm, x.sa), arr = have.get(k) || [], u = use.get(k) || 0;
        if(u < arr.length){ use.set(k, u + 1); n++; return false; }
        if(r.f.wallet){ if(seen.has(k)){ n++; return false; } seen.add(k); }
        return true; }); }
    S._tmSkip = n; }catch(e){ console.warn(e); }
  return prev.apply(this, arguments); })(bkApply);

// Sammeldatei / Kontoauszüge: Vorschau und Übernahme
fiPlan = (prev => function(P, accOf, catOf){ const X = prev.apply(this, arguments); X.tmN = 0;
  try{ const have = tmHave(), use = new Map();
    for(const r of X.rows){ if(!r.x.tm || !r.acc) continue; const k = tmKey(r.acc, r.x.d, r.x.tm, r.x.sa), arr = have.get(k) || [], u = use.get(k) || 0;
      if(r.m){ if(arr.includes(r.m)) use.set(k, u + 1); continue; }                    // schon nach den älteren Regeln zugeordnet
      if(u < arr.length){ r.m = arr[u]; r.better = false; use.set(k, u + 1); X.neu--; X.da++; X.tmN++;
        const s = X.perAcc[r.a.key]; if(s){ s.neu--; s.da++; } } } }catch(e){ console.warn(e); }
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
    for(const dup of l.slice(1)){ if(dup.src === 'bank' && keep.src === 'bank') continue;               // Zeilen eines Kontoauszugs sind echte Zahlungen
      pairs.push({dup, keep, tm:true}); } }
  return pairs.sort((p, q) => q.dup.d.localeCompare(p.dup.d)); })(dupFind);
