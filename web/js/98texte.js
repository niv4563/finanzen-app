/* ---------- Texte aus Bankdateien übernehmen (1.99.13) ----------
   Jede Buchung kann tragen: Empfänger/Zahler (pe), Kontonummer der Gegenseite (kn), Adresse (ad), Buchungstext (bt),
   weitere Information (wi) und Bemerkung (nt; na = 1: aus der Mitteilung der Bank, 2.9.0). Beim Hochladen einer Bankdatei werden sie für neue Buchungen gespeichert und bei schon
   vorhandenen Buchungen (auch aus Wallet) NUR ergänzt, wenn sie dort noch fehlen. Von dir eingegebene Texte werden nie
   überschrieben; ein automatisch erkannter Empfänger darf durch einen genaueren aus der Datei ersetzt werden.
   Die Betragsspalte bleibt der Betrag der Buchung. Alles bleibt auf dem Gerät. */
var ttClean = s => String(s || '').replace(/\s+/g, ' ').trim();
var ttIban = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,3})?\b/;
var ttSplit = /\s(?=(?:Mitteilungen?|Referenz(?:nummer)?|Zahlungsgrund|Karten?\s?Nr|Kartennummer|Verwendungszweck)\b\s*:?)/i;
/* Name und Adresse der Gegenseite. UBS trennt mit Strichpunkt («Name;Strasse 1; 8000 Ort; CH»), PostFinance schreibt alles
   hintereinander («LASTSCHRIFT CH… NAME STRASSE 1 8000 ORT SENDER REFERENZ: …»), camt.053 liefert eigene Felder. */
var ttEnd = /\s*(?:(?:SENDER\s+)?REFERENZ(?:EN|NUMMER)?\b|MITTEILUNG(?:EN)?\b|ZAHLUNGSGRUND\b|KOSTEN:|TRANSAKTIONS-NR).*$/i;
function ttAdr(x, parts, raw){
  if(x.ad) return {pe: ttClean(x.pe), ad: ttClean(x.ad), sicher: !!x.pe};
  if(parts?.length){ const S = parts[0].split(';').map(ttClean).filter(Boolean), i = S.findIndex((s, k) => k && /^(?:[A-Z]{1,2}-)?\d{4,5}\s+\p{L}/u.test(s)); if(i > 0) return {pe: S[0], ad: S.slice(1).filter(s => !/^CH$/i.test(s)).join(', '), sicher: true}; }
  const m = raw.match(/^(?:LASTSCHRIFT|GUTSCHRIFT|DAUERAUFTRAG|E-?FINANCE|ZAHLUNG)\b.*?\b(?:CH|LI)\d{2}[A-Z0-9]{17}\s+(?:ABSENDER(?:IN)?:?\s+)?(.+)$/i); if(!m) return {pe: '', ad: ''};
  const s = m[1].replace(ttEnd, '').trim(), q = s.match(/^(.+?)\s+((?:(?:(?:alte|neue|obere|untere|lange|am|im|an|auf|in|zur|zum|der|dem|den|rue|via|route|avenue|chemin|place|de|du|des|la|le)\s+)*[\p{L}.'’-]{3,}\s+\d{1,4}\s?[a-z]?\s+)?(?:CH-)?[1-9]\d{3}\s+\p{L}[\p{L}.'’-]*(?:\s+\p{L}[\p{L}.'’-]*){0,2})$/iu);
  return q ? {pe: ttClean(q[1]), ad: ttClean(q[2]).replace(/\s+((?:CH-)?[1-9]\d{3}\s+\p{L}.*)$/u, ', $1').replace(/^,\s*/, ''), sicher: true} : {pe: '', ad: ''}; }
// Mitteilung oder Zahlungsgrund: wird zur Bemerkung, wenn du keine eigene geschrieben hast. Reine Nummern sagen nichts.
function ttNote(x, parts, raw){
  const all = parts ? parts.join('; ') : raw, m = x.mi ? ttClean(x.mi) : ttClean((all.match(/(?:Zahlungsgrund|Mitteilung(?:en)?|Verwendungszweck)\s*:\s*(.+?)(?=\s*;|\s+(?:SENDER\s+)?REFERENZ(?:EN|NUMMER)?\b|\s+(?:Kosten|Transaktions-Nr|Konto-Nr)|$)/i) || [])[1]);
  return /\p{L}{3}/u.test(m) && !/^(?:rechnung|referenz|scor|qrr|non|notprovided)?[\s\d.:/-]*$/i.test(m) ? m.slice(0, 200) : ''; }
function txFields(x){
  const parts = Array.isArray(x.parts) ? x.parts.map(ttClean).filter(Boolean) : null, raw = ttClean(x.raw || x.text);
  let bt, wi;
  if(parts && parts.length){ bt = parts[0]; wi = parts.slice(1).join(' · '); }
  else { const i = raw.search(ttSplit); if(i > 3){ bt = raw.slice(0, i); wi = raw.slice(i).trim(); } else { bt = raw; wi = ''; } }
  if(x.art && wi.indexOf(x.art) < 0 && !parts) wi = wi || ttClean(x.art);
  const all = ttClean([raw, parts ? parts.join(' ') : ''].join(' '));
  let pe = (all.match(/(?:Auftraggeber(?:in)?|Zahlungsempfänger(?:in)?|Empfänger(?:in)?|Begünstigte[rn]?|Absender(?:in)?|Zahlungspflichtige[rn]?)\s*:?\s*([^;:]{3,70}?)(?=\s+(?:Mitteilungen?|Referenz|IBAN|Konto|Zahlungsgrund|Verwendungszweck|[A-Z]{2}\d{2}\s?\d)|;|\s·\s|$)/i) || [])[1] || '';
  pe = ttClean(pe); const A = ttAdr(x, parts, raw); if(A.pe && (!pe || A.sicher)) pe = A.pe;
  if(!pe){ const t = {imp: 1, n: bt}; pe = bdDerive(t); }
  const ib = (all.match(ttIban) || [])[0], kto = (all.match(/\b\d{2}-\d{3,7}-\d\b/) || [])[0];
  const kn = x.kn ? x.kn : ib ? ib.replace(/\s/g, '').toUpperCase() : (kto || '');
  return {pe: pe.slice(0, 80), kn: kn.slice(0, 40), bt: bt.slice(0, 300), wi: wi.slice(0, 500), ad: A.ad.slice(0, 120), nt: ttNote(x, parts, raw)};
}
// Fehlendes ergänzen, Vorhandenes (von Hand Eingegebenes) nie überschreiben. Rückgabe: Anzahl gesetzter Felder.
var ttNtNeu = (t, f) => !!f.nt && !t.nt;
// Was fehlt an der Buchung und steht in der Datei?
var ttLack = (t, f) => [f.pe && (!t.pe || (t.pa && t.pe !== f.pe)) ? 'pe' : '', ...['kn', 'ad', 'bt', 'wi'].map(k => f[k] && !t[k] ? k : ''), ttNtNeu(t, f) ? 'nt' : ''].filter(Boolean);
var TT_NAME = {pe: 'Empfänger/Zahler', kn: 'Kontonummer', ad: 'Adresse', nt: 'Bemerkung', bt: 'Buchungstext', wi: 'weitere Information'};
var ttList = by => ['pe', 'kn', 'ad', 'nt', 'bt', 'wi'].filter(k => by[k]).map(k => `${TT_NAME[k]} <b>${by[k]}</b>`).join(' · ');
function txTake(t, f, note){
  let n = 0;
  if(f.pe && (!t.pe || (t.pa && t.pe !== f.pe))){ t.pe = f.pe; t.pa = 1; n++; }
  for(const k of ['kn', 'ad', 'bt', 'wi']) if(f[k] && !t[k]){ t[k] = f[k]; n++; }
  if(note !== false && ttNtNeu(t, f)){ t.nt = f.nt; t.na = 1; n++; }
  return n;
}
var ttMissing = (t, f) => ttLack(t, f).length > 0;
fiPlan = (prev => function(){
  const X = prev.apply(this, arguments); X.texte = 0; X.lack = {};
  try{ for(const r of X.rows){ r.tf = txFields(r.x); if(!r.m) continue; const L = ttLack(r.m, r.tf); if(L.length) X.texte++; for(const k of L) X.lack[k] = (X.lack[k] || 0) + 1; } }catch(e){ console.warn('texte', e); }
  return X; })(fiPlan);
fiApply = (prev => function(P, X){
  const had = new Set(D.tx.map(t => t.id)), on = S.ttOn !== false, note = S.ntOn !== false, by = {}; S.ttOn = S.ntOn = undefined; let n = 0, m = 0;
  const r = prev.apply(this, arguments);
  try{ const fresh = D.tx.filter(t => !had.has(t.id) && !t.bt);
    for(const row of X.rows){ const f = row.tf || txFields(row.x);
      if(row.m && D.tx.includes(row.m)){ if(on){ const L = ttLack(row.m, f).filter(k => note || k !== 'nt'), k = txTake(row.m, f, note); if(k){ n += k; m++; for(const q of L) by[q] = (by[q] || 0) + 1; } } continue; }
      const i = fresh.findIndex(t => t.d === row.x.d && t.bacc === row.acc && Math.abs((+t.sa || 0) - row.x.sa) < .005);
      if(i >= 0){ const t = fresh.splice(i, 1)[0]; if(on) txTake(t, f, note); else if(f.bt) t.bt = f.bt; } }
    if(n) calc(); save();
    const neu = D.tx.filter(t => !had.has(t.id) && t.src === 'bank');
    setTimeout(() => { try{ ttSteps(neu, m, by, on); }catch(e){ console.warn('texte', e); } }, 0); }catch(e){ console.warn('texte', e); }
  return r; })(fiApply);
// Abschluss: die zwei Schritte klar getrennt
function ttSteps(neu, m, by, on){
  const box = $('#dlgbody'), ul = box?.querySelector('ul'); if(!$('#dlg')?.open || !/^Import fertig/.test(box?.querySelector('h3')?.textContent || '') || $('#ttst')) return;
  const sum = neu.reduce((s, t) => s + Math.round((+t.sa || 0) * 100), 0) / 100;
  ul?.insertAdjacentHTML('beforebegin', `<div id="ttst" class="list" style="margin-bottom:8px"><div class="li small"><span class="sp"><b>1. Fehlende Buchungen</b><br><span class="muted">${neu.length ? `${neu.length} ergänzt, zusammen CHF ${chf(sum)}` : 'Keine. Alle Beträge waren schon da.'}</span></span></div>
    <div class="li small"><span class="sp"><b>2. Fehlende Angaben</b><br><span class="muted">${!on ? 'Nicht gewählt.' : m ? `Bei ${m} bestehenden Buchung${m > 1 ? 'en' : ''} ergänzt: ${ttList(by)}` : 'Keine. Bestehende Buchungen hatten schon alles, was in der Datei steht.'}</span></span></div></div>`); }
// Vorschau: Wahlmöglichkeit
fiPreview = (prev => function(P, accOf, catOf){
  const r = prev.apply(this, arguments);
  try{ const X = fiPlan(P, accOf, catOf), acts = document.querySelector('#dlgbody .acts');
    if(acts && !document.getElementById('fit')) acts.insertAdjacentHTML('beforebegin', `<div id="ttpv"><p class="small" style="margin:10px 0 2px"><b>1. Schritt: fehlende Buchungen.</b> ${X.neu ? `${X.neu} kommen dazu.` : 'Keine, alle Beträge sind schon da.'}</p><p class="small" style="margin:6px 0 2px"><b>2. Schritt: fehlende Angaben.</b></p></div>
      <label class="chk" style="align-items:flex-start"><input type="checkbox" id="fit" checked><span><b>Fehlende Texte ergänzen</b> – Empfänger/Zahler, Kontonummer, Adresse, Buchungstext und weitere Information.${X.texte ? ` Bei <b>${X.texte}</b> bestehenden Buchungen fehlt etwas davon: ${ttList(X.lack)}.` : ' Bestehende Buchungen haben schon alles.'} Eigene Texte werden nie überschrieben.</span></label>
      <label class="chk" style="align-items:flex-start"><input type="checkbox" id="fin" checked><span><b>Bemerkungen der Bank übernehmen</b> – Mitteilung oder Zahlungsgrund, nur wo du keine eigene Bemerkung hast.</span></label>`); }catch(e){ console.warn('texte', e); }
  return r; })(fiPreview);
document.addEventListener('click', e => { const b = e.target.closest('#dlg [data-dlg="ok"]'), c = document.getElementById('fit'), n = document.getElementById('fin'); if(b && c) S.ttOn = c.checked; if(b && n) S.ntOn = n.checked; }, true);
