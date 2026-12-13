/* ---------- Geld genau rechnen: Summen in ganzen Rappen (KI-003, Etappe 1/2) ----------
   Beträge werden für Summen in ganze Rappen umgerechnet, ganzzahlig addiert und erst am Schluss
   wieder in Franken zurückgegeben. So entstehen keine Rundungsfehler wie 0.1 + 0.2 = 0.30000000000000004.
   Kaufmännisch symmetrisch gerundet: 0.005 → 0.01, −0.005 → −0.01.
   Verwendet von den neuen Bausteinen (Budget-Übersicht, Boxplot, Kennzahlen, Monatsabschluss,
   Budget-Mitteilungen, Geldfluss-Weiterfluss). Gespeichert wird weiterhin in Franken (Etappe 3
   – Speicherformat – braucht deine Freigabe, weil gespeicherte Daten umgewandelt werden). */
var rp = x => { const v = +x; if(!isFinite(v)) return 0; return Math.sign(v) * Math.round(Math.abs(v) * 100 + 1e-7); };
var fromRp = c => (+c || 0) / 100;
var sumRp = (arr, f) => fromRp((arr || []).reduce((s, x) => s + rp(f ? f(x) : x), 0));
var subRp = (a, b) => fromRp(rp(a) - rp(b));
