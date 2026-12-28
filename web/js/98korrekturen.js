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

/* ---------- Kontostand: Buchungen werden eingerechnet (1.99.7) ----------
   Die Rechenprüfung zeigte drei Fehler, wegen denen übernommene Buchungen den Kontostand nicht veränderten:
   1. Konto OHNE bekannten Stand (z. B. PostFinance – deren Dateien haben keinen Saldo): angezeigt wurde ein aus dem
      Budget-Plan hochgerechneter Wert, nicht die Summe der Buchungen. Jetzt: Startwert des Kontos + alle Buchungen.
   2. Stand aus Wallet (Wallet-Verbindung): Buchungen aus Bankdateien danach wurden übersprungen. Jetzt eingerechnet.
   3. Fremdwährungskonto (z. B. Revolut EUR): Buchungen nach dem Stand wurden nie eingerechnet. Jetzt in Kontowährung
      (Originalbetrag bzw. zum Kurs umgerechnet).
   Zusätzlich: von Hand erfasste Buchungen nach dem Stichtag zählen auch bei einem Stand aus der Bankdatei. */
// Wirkung einer Buchung auf ein Konto (in CHF): Einnahme +, Ausgabe −, Übertrag − beim Absender / + beim Empfänger
function txEffect(t, accId){
  if(t.planned || t.vorm) return 0;
  if(t.imp) return (t.bacc || t.acc) === accId ? (+t.sa || 0) : 0;
  if(isTr(t)){ const v = Math.abs(+t.ta || +t.a || 0); return (t.acc === accId ? -v : 0) + (t.toAcc === accId ? v : 0); }
  return t.acc === accId ? (t.c === '_inc' ? Math.abs(+t.a || 0) : -Math.abs(+t.a || 0)) : 0;
}
bankBalance = (prev => function(accId){
  const an = D.bal?.[accId]; if(!an) return prev.apply(this, arguments);
  const b = prev.apply(this, arguments); if(!b) return b; let v = b.v, n = 0;
  const heute = todayIso(); for(const t of txKonto(accId)){ if(t.d <= an.d || t.d > heute) continue;
    if(an.src === 'wallet'){ if(t.imp && t.src === 'bank' && (t.bacc || t.acc) === accId){ v += +t.sa || 0; n++; } }      // 2.
    else if(!t.imp && !t.wpush && !t.planned){ const e = txEffect(t, accId); if(e){ v += e; n++; } } }                    // von Hand
  return {...b, v:r2(v), since:(b.since || 0) + n};
})(bankBalance);
accValRaw = (prev => function(a){
  const an = D.bal?.[a.id], cur = accCur(a);
  if(an && cur !== 'CHF'){                                                                                            // 3.
    const rate = fxRate(cur); let v = +an.v || 0;
    const heute = todayIso(); for(const t of txKonto(a.id)){ if(t.d <= an.d || t.d > heute || (t.bacc || t.acc) !== a.id && t.toAcc !== a.id) continue;
      if(an.src === 'wallet' && !(t.imp && t.src === 'bank')) continue;
      if(t.ocur === cur && (t.bacc || t.acc) === a.id) v += +t.oa || 0; else { const e = txEffect(t, a.id); if(e && rate) v += e / rate; } }
    return r2(v); }
  if(an) return prev.apply(this, arguments);
  // 1. ohne bekannten Stand: Startwert + alle Buchungen ab Startmonat bis heute
  const from = (a.startYm || '0000-00') + '-01', today = todayIso(); let v = +a.start || 0, any = false;
  for(const t of txKonto(a.id)){ if(t.d < from || t.d > today) continue; const e = txEffect(t, a.id); if(e){ v += e; any = true; } }
  return any ? r2(v) : prev.apply(this, arguments);
})(accValRaw);
// Konto ohne bekannten Stand: deutlich markieren – die Summe der Buchungen ist erst richtig, wenn einmal ein
// Stand (Stichtag) eingetragen ist, denn PostFinance-Dateien und der Wallet-Export enthalten keinen Kontostand.
var balMissing = a => !D.bal?.[a.id] && txKonto(a.id).some(t => txEffect(t, a.id));
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked) for(const el of document.querySelectorAll('#main [data-act="baledit"][data-id]')){ const a = D.accounts.find(x => x.id === el.dataset.id);
    if(!a || !balMissing(a) || el.querySelector('.balmiss')) continue;
    el.insertAdjacentHTML('beforeend', '<span class="balmiss small" style="display:block;font-weight:600;opacity:.95" title="Einmal den Stand aus der Bank-App eintragen – danach rechnet die App jede Buchung genau ein.">⚠ Stand eintragen</span>'); } }catch(e){ console.warn(e); }
  return r; })(render);
