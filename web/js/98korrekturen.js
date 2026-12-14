/* ---------- Korrekturen aus der Rechenprüfung (1.99.3) ----------
   1. Vorgemerkte Einnahmen (z. B. Lohn mit Datum in der Zukunft) wurden als Ausgabe «(−6'200.00)» gezeigt.
      Jetzt mit «+» und als Einnahme – in «Vorgemerkt», «Bevorstehende Zahlungen» (51.js) und «Bis zum Lohn»
      (55.js: zählte den vorgemerkten Lohn als Ausgabe und schätzte zusätzlich einen Lohn).
   2. Buchungen mit gelöschter bzw. unbekannter Kategorie zeigten «undefined» als Namen
      (z. B. in der Ausgabenstruktur). Jetzt «Ohne Kategorie» bzw. «Unbekannte Kategorie». */
var pendInc = p => !!p && p.c === '_inc';
pendRow = (prev => function(p){ const h = prev.apply(this, arguments); if(!pendInc(p)) return h;
  return h.replace(/<b class="num">\(−([^)]*)\)<\/b>/, '<b class="num in">(+$1)</b>'); })(pendRow);
bkName = (prev => function(c){ const n = prev.apply(this, arguments);
  if(n != null && n !== '' && n !== 'undefined') return n; return !c || c === '_offen' ? 'Ohne Kategorie' : 'Unbekannte Kategorie'; })(bkName);
