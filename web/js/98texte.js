/* ---------- Texte aus Bankdateien übernehmen (1.99.13) ----------
   Jede Buchung kann vier Texte tragen: Empfänger/Zahler (pe), Kontonummer der Gegenseite (kn), Buchungstext (bt) und
   weitere Information (wi). Beim Hochladen einer Bankdatei werden sie für neue Buchungen gespeichert und bei schon
   vorhandenen Buchungen (auch aus Wallet) NUR ergänzt, wenn sie dort noch fehlen. Von dir eingegebene Texte werden nie
   überschrieben; ein automatisch erkannter Empfänger darf durch einen genaueren aus der Datei ersetzt werden.
   Die Betragsspalte bleibt der Betrag der Buchung. Alles bleibt auf dem Gerät. */
var ttClean = s => String(s || '').replace(/\s+/g, ' ').trim();
var ttIban = /\b[A-Z]{2}\d{2}(?:\s?[A-Z0-9]{4}){2,7}(?:\s?[A-Z0-9]{1,3})?\b/;
var ttSplit = /\s(?=(?:Mitteilungen?|Referenz(?:nummer)?|Zahlungsgrund|Karten?\s?Nr|Kartennummer|Verwendungszweck)\b\s*:?)/i;
function txFields(x){
  const parts = Array.isArray(x.parts) ? x.parts.map(ttClean).filter(Boolean) : null, raw = ttClean(x.raw || x.text);
  let bt, wi;
  if(parts && parts.length){ bt = parts[0]; wi = parts.slice(1).join(' · '); }
  else { const i = raw.search(ttSplit); if(i > 3){ bt = raw.slice(0, i); wi = raw.slice(i).trim(); } else { bt = raw; wi = ''; } }
  if(x.art && wi.indexOf(x.art) < 0 && !parts) wi = wi || ttClean(x.art);
  const all = ttClean([raw, parts ? parts.join(' ') : ''].join(' '));
  let pe = (all.match(/(?:Auftraggeber(?:in)?|Zahlungsempfänger(?:in)?|Empfänger(?:in)?|Begünstigte[rn]?|Absender(?:in)?|Zahlungspflichtige[rn]?)\s*:?\s*([^;:]{3,70}?)(?=\s+(?:Mitteilungen?|Referenz|IBAN|Konto|Zahlungsgrund|Verwendungszweck|[A-Z]{2}\d{2}\s?\d)|;|\s·\s|$)/i) || [])[1] || '';
  pe = ttClean(pe);
  if(!pe){ const t = {imp: 1, n: bt}; pe = bdDerive(t); }
  const ib = (all.match(ttIban) || [])[0], kto = (all.match(/\b\d{2}-\d{3,7}-\d\b/) || [])[0];
  const kn = ib ? ib.replace(/\s/g, '').toUpperCase() : (kto || '');
  return {pe: pe.slice(0, 80), kn: kn.slice(0, 40), bt: bt.slice(0, 300), wi: wi.slice(0, 500)};
}
// Fehlendes ergänzen, Vorhandenes (von Hand Eingegebenes) nie überschreiben. Rückgabe: Anzahl gesetzter Felder.
function txTake(t, f){
  let n = 0;
  if(f.pe && (!t.pe || (t.pa && t.pe !== f.pe))){ t.pe = f.pe; t.pa = 1; n++; }
  for(const k of ['kn', 'bt', 'wi']) if(f[k] && !t[k]){ t[k] = f[k]; n++; }
  return n;
}
var ttMissing = (t, f) => !!((f.pe && (!t.pe || (t.pa && t.pe !== f.pe))) || ['kn', 'bt', 'wi'].some(k => f[k] && !t[k]));
fiPlan = (prev => function(){
  const X = prev.apply(this, arguments); X.texte = 0;
  try{ for(const r of X.rows){ r.tf = txFields(r.x); if(r.m && ttMissing(r.m, r.tf)) X.texte++; } }catch(e){ console.warn('texte', e); }
  return X; })(fiPlan);
fiApply = (prev => function(P, X){
  const had = new Set(D.tx.map(t => t.id)), on = S.ttOn !== false; S.ttOn = undefined; let n = 0, m = 0;
  const r = prev.apply(this, arguments);
  try{ const fresh = D.tx.filter(t => !had.has(t.id) && !t.bt);
    for(const row of X.rows){ const f = row.tf || txFields(row.x);
      if(row.m && D.tx.includes(row.m)){ if(on){ const k = txTake(row.m, f); if(k){ n += k; m++; } } continue; }
      const i = fresh.findIndex(t => t.d === row.x.d && t.bacc === row.acc && Math.abs((+t.sa || 0) - row.x.sa) < .005);
      if(i >= 0){ const t = fresh.splice(i, 1)[0]; if(on) txTake(t, f); else if(f.bt) t.bt = f.bt; } }
    if(n) calc(); save();
    if(n) setTimeout(() => { try{ toastMsg(m + (m > 1 ? ' bestehende Buchungen' : ' bestehende Buchung') + ' mit fehlenden Texten ergänzt.'); }catch(_){} }, 80); }catch(e){ console.warn('texte', e); }
  return r; })(fiApply);
// Vorschau: Wahlmöglichkeit
fiPreview = (prev => function(P, accOf, catOf){
  const r = prev.apply(this, arguments);
  try{ const X = fiPlan(P, accOf, catOf), acts = document.querySelector('#dlgbody .acts');
    if(acts && !document.getElementById('fit')) acts.insertAdjacentHTML('beforebegin', `<label class="chk" style="margin-top:10px;align-items:flex-start"><input type="checkbox" id="fit" checked><span><b>Fehlende Texte ergänzen</b> – Empfänger/Zahler, Kontonummer, Buchungstext und weitere Information aus der Datei.${X.texte ? ` Bei <b>${X.texte}</b> bestehenden Buchungen fehlt etwas davon.` : ' Bestehende Buchungen haben schon alles.'} Eigene Texte werden nie überschrieben.</span></label>`); }catch(e){ console.warn('texte', e); }
  return r; })(fiPreview);
document.addEventListener('click', e => { const b = e.target.closest('#dlg [data-dlg="ok"]'), c = document.getElementById('fit'); if(b && c) S.ttOn = c.checked; }, true);
