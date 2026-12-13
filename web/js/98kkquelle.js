/* ---------- Kreditkarten-Abzahlung: nur noch eine Quelle ----------
   Bisher gab es zwei Beträge: die «Rückzahlung Kreditkarte» im Budget und einen eigenen
   Abzahlbetrag in «Mein Plan» (oft ein Vorschlag wie CHF 100). Je nach Seite stand etwas anderes.
   • Ist im Budget für diesen Monat eine Rückzahlung eingetragen (auch 0), gilt dieser Betrag –
     in Mein Plan, im Finanz-Coach, im Kreditkarten-Wächter und im Geldfluss.
   • Änderst du den Abzahlbetrag in Mein Plan, im Geldfluss oder im Assistenten, wird er ab diesem
     Monat ins Budget übernommen (nur die Kategorie «Rückzahlung Kreditkarte», frühere Monate bleiben).
   • Beim ersten Start nach dem Update wird nichts überschrieben: der bisherige Betrag gilt als bekannt. */
function kkCat(){ return D.cats.find(c => c.id === 'rkk' && !c.archived) || null; }
kkAmt = (prev => function(){
  try{ const c = kkCat(), r = c && D.plan?.[c.id]; if(r && r[TODAY] != null && r[TODAY] !== '') return +r[TODAY] || 0; }catch(e){}
  return prev.apply(this, arguments); })(kkAmt);
function kkMirror(){
  const c = kkCat(); if(!c || !D.settings) return false;
  const v = +PL().kkAmt || 0;
  if(!('kkMirror' in D.settings)){ D.settings.kkMirror = v; return false; }   // erster Start: nur merken, nichts ändern
  if(Math.abs(v - (+D.settings.kkMirror || 0)) < 0.005) return false;
  D.settings.kkMirror = v; if(!(v > 0)) return false;
  const p = (D.plan[c.id] ??= {}); for(const m of C.months) if(m >= TODAY) p[m] = v;
  return true;
}
save = (prev => function(){ try{ if(D && kkMirror()) calc(); }catch(e){ console.warn(e); } return prev.apply(this, arguments); })(save);
