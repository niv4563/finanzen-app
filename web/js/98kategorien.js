/* ---------- Kategorien lernen aus dem Buchungstext (1.99.8) ----------
   Die automatische Zuordnung lernte schon aus früheren Buchungen – aber über einen «Händler-Schlüssel», der bei
   Bank- und Wallet-Texten oft nur aus Allerweltswörtern bestand («Karten Nr», «Lastschrift CH», «Giro»).
   Folge: Tausende Buchungen teilten denselben Schlüssel, die Sicherheit blieb unter 75 %, nichts wurde zugeordnet.
   Neu lernt die App pro aussagekräftigem Wort (z. B. «sbb», «netflix», «parkingpay», «migros»):
   • Allerweltswörter (Karte, Zahlung, TWINT, PayPal, CH, Nummern …) zählen nicht.
   • Jedes Wort weiss, in welche Kategorie es bisher fiel und wie eindeutig (z. B. «netflix» 12× Abos = eindeutig).
   • Neuere Buchungen zählen mehr; Einnahmen und Ausgaben getrennt; deine Korrekturen lernen sofort mit.
   • Ab 75 % Sicherheit ordnet die App selbst zu (wie bisher), darunter bleibt es ein Vorschlag.
   Alles wird auf dem Gerät gerechnet; es geht nichts ins Internet. */
var KL_STOP = new Set(('giro karte karten kartennr kartennummer nummer zahlung zahlungen lastschrift gutschrift belastung einkauf kauf '
  + 'twint paypal sumup debit mastercard maestro visa card online www com net ch che chf eur usd ag gmbh sarl sa ltd inc the und der die das '
  + 'von fur fuer auf bei mit kartenbezahlung einzahlung auszahlung transfer ebanking banking dauerauftrag rechnung ref referenz betrag datum '
  + 'ladung kontoubertrag konto uebertrag ubertrag postfinance ubs revolut bank zahlungsgrund mitteilung order auftrag nr').split(' '));
function klTokens(t){
  return klWorte((t.n || '') + ' ' + (t.note || '') + ' ' + (t.text || ''));
}
const klWorte = einmal(x => {
  const s = bkNorm(x.replace(/[0-9*#/\\.:,;()\[\]_+-]+/g, ' '));
  return [...new Set(s.split(/\s+/).filter(w => w.length >= 3 && !KL_STOP.has(w) && !/^x+$/.test(w)))];
});
var klDir = t => acIn(t) ? 'i' : 'o';
var klCache = {k:null, m:null};
function klModel(list){
  const L = list || D.tx, key = list ? null : D.tx.length + '|' + (D.savedAt || '') + '|' + TODAY;
  if(key && klCache.k === key) return klCache.m;
  const now = Date.parse(todayIso()), m = {};
  // Nur von dir gesetzte oder bestätigte Kategorien lernen – eigene, unbestätigte Automatik-Zuordnungen nicht (sonst verstärkt sich ein Fehler selbst)
  for(const t of L){ if(!acOk(t.c) || isTr(t) || t.planned || (t.ai === 2 && !t.acOk)) continue; const w = 0.3 + Math.exp(-Math.max(0, now - Date.parse(t.d)) / 864e5 / 365), d = klDir(t);
    for(const tok of klTokens(t)){ const o = m[d + tok] ??= {n:0, w:0, c:{}}; o.n++; o.w += w; o.c[t.c] = (o.c[t.c] || 0) + w; } }
  if(key) klCache = {k:key, m}; return m;
}
// {c, p, src} – p hoch nur, wenn mindestens ein Wort eindeutig und oft genug zu einer Kategorie gehört
function klPredict(t, model){
  const M = model || klModel(), d = klDir(t), votes = {}, why = {};
  for(const tok of klTokens(t)){ const o = M[d + tok]; if(!o || o.n < 2) continue;
    const [c, w] = Object.entries(o.c).sort((a, b) => b[1] - a[1])[0], pur = w / o.w, sup = o.n / (o.n + 1.5), s = pur * pur * sup;
    if(pur < 0.6 || !acOk(c)) continue; votes[c] = 1 - (1 - (votes[c] || 0)) * (1 - s); (why[c] ??= []).push(`«${tok}» ${o.n}×`); }
  const R = Object.entries(votes).sort((a, b) => b[1] - a[1]); if(!R.length) return null;
  let [c, p] = R[0]; if(R[1]) p *= 1 - R[1][1] * 0.6;          // widersprechende Wörter senken die Sicherheit
  return {c, p:Math.min(0.97, p), src:`wie frühere Buchung – gelernt aus Wörtern (${why[c].slice(0, 2).join(', ')})`};
}
// In die bestehende Zuordnung einhängen: das Wort-Lernen ist eine weitere, oft die stärkste Quelle
acBest = (prev => function(t){
  let a = prev.apply(this, arguments), k = null; try{ k = klPredict(t); }catch(e){ console.warn(e); }
  // Händler-Schlüssel nur aus Allerweltswörtern («karten nr», «lastschrift ch»): diese «Erfahrung» ist wertlos
  const gen = String(acMer(t) || '').split(' ').every(w => w.length < 3 || KL_STOP.has(w) || /^\d+$/.test(w));
  if(a && gen && /frühere Buchung/.test(a.src) && !/Regel|bekannter|Korrektur/.test(a.src)) a = null;
  if(!k) return a; if(!a) return k;
  if(a.c === k.c) return {c:a.c, p:Math.min(0.98, 1 - (1 - a.p) * (1 - k.p)), src:a.src + ' · ' + k.src};
  return k.p > a.p ? {c:k.c, p:k.p * (1 - a.p * 0.5), src:k.src} : {...a, p:a.p * (1 - k.p * 0.5)};
})(acBest);
// Beim Hochladen: Bankzeilen ohne Kategorie gleich mit dem gelernten Vorschlag übernehmen (ab 75 %)
fiPlan = (prev => function(P, accOf, catOf){ const X = prev.apply(this, arguments); let n = 0;
  try{ for(const r of X.rows){ if(r.m || r.x.tr || (r.cat && r.cat !== '_offen')) continue; const b = acBest({n:r.x.text, sa:r.x.sa, imp:true, c:'_offen', d:r.x.d});
    if(b && b.p >= AC_AUTO){ r.cat = b.c; n++; } } }catch(e){ console.warn(e); }
  X.klN = n; return X; })(fiPlan);
// Budget: Ausgaben ohne Kategorie sichtbar machen – sie zählen sonst nirgends
function klOpenSum(ym){ let n = 0, v = 0; for(const t of D.tx){ if(!t.d.startsWith(ym) || t.planned || isTr(t) || (t.c && t.c !== '_offen') || acIn(t)) continue; n++; v += rp(Math.abs(t.imp ? +t.sa : +t.a) || 0); } return {n, v:fromRp(v)}; }
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'budget' && !$('#klopen')){ const ym = S.ym || TODAY, o = klOpenSum(ym);
    if(o.n) $('#main')?.insertAdjacentHTML('afterbegin', `<section class="card" id="klopen" style="margin-bottom:14px"><b>${o.n} Ausgaben ohne Kategorie im ${esc(MN[+ym.slice(5) - 1])}: CHF ${chf(o.v)}</b>
      <p class="small muted" style="margin:4px 0 8px">Sie zählen in keinem Budget. Zuordnen, damit «Effektiv ausgegeben» stimmt.</p><button class="btn sm pri" data-go="zuordnung">Jetzt zuordnen</button></section>`); } }catch(e){ console.warn(e); }
  return r; })(render);
