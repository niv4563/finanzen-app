/* ---------- Vorausschau: kommende Ausgaben erkennen, bevor du sie erfasst (1.99.10) ----------
   Die App sucht in deinen Buchungen nach Zahlungen, die sich wiederholen (gleicher Empfänger, ähnlicher Betrag,
   regelmässiger Abstand: wöchentlich, monatlich, vierteljährlich, jährlich) und sagt voraus, was in den nächsten
   30 Tagen fällig wird – samt Betrag, Datum und Sicherheit. Bereits gebuchte oder als Dauerauftrag geplante
   Zahlungen werden nicht doppelt gezählt. Es werden nur Schätzungen angezeigt; es wird nichts gebucht oder geplant.
   Alles rechnet auf dem Gerät, in Rappen. */
var VA_PER = [[7, 'wöchentlich'], [14, 'alle 2 Wochen'], [30, 'monatlich'], [91, 'vierteljährlich'], [365, 'jährlich']];
function vaDays(a, b){ return Math.round((Date.parse(b) - Date.parse(a)) / 86400000); }
function vaAdd(d, n){ const x = new Date(Date.parse(d) + n * 86400000); return x.toISOString().slice(0, 10); }
var vaMed = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
function vaFind(list, today){
  const T = today || todayIso(), since = vaAdd(T, -430), by = new Map();
  for(const t of (list || D.tx)){
    if(!t.d || t.d < since || t.d > T || t.planned || isTr(t) || acIn(t)) continue;
    const rap = rp(Math.abs(t.imp ? +t.sa : +t.a) || 0); if(rap < 500) continue;           // unter CHF 5 ignorieren
    const key = acMer(t); if(!key || key.length < 3 || /^ohne text$/.test(key)) continue;
    (by.get(key) || by.set(key, []).get(key)).push({d:t.d, v:rap, n:t.n, c:t.c}); }
  const out = [];
  for(const [key, l0] of by){
    const l = l0.sort((a, b) => a.d < b.d ? -1 : 1); if(l.length < 3) continue;
    const gaps = []; for(let i = 1; i < l.length; i++){ const g = vaDays(l[i - 1].d, l[i].d); if(g > 0) gaps.push(g); }
    if(gaps.length < 2) continue;
    const mg = vaMed(gaps), per = VA_PER.find(p => Math.abs(mg - p[0]) <= Math.max(2, p[0] * 0.2)); if(!per) continue;
    const regular = gaps.filter(g => Math.abs(g - per[0]) <= Math.max(3, per[0] * 0.25)).length / gaps.length; if(regular < 0.6) continue;
    const recent = l.slice(-6), med = vaMed(recent.map(x => x.v)), tight = recent.filter(x => Math.abs(x.v - med) <= med * 0.15 + 100).length / recent.length;
    if(per[0] >= 30 && tight < 0.5 && regular < 0.8) continue;
    const last = l[l.length - 1], next = vaAdd(last.d, per[0]);
    const sure = Math.min(0.98, 0.35 + 0.35 * regular + 0.2 * tight + Math.min(0.1, l.length * 0.015));
    out.push({key, per:per[1], days:per[0], amt:Math.round(med), last:last.d, next, n:l.length, p:sure, name:String(last.n || key).split(' · ')[0].slice(0, 40), c:last.c, fix:recent.every(x => Math.abs(x.v - med) <= med * 0.02 + 50)});
  }
  return out;
}
// fällig in den nächsten «days» Tagen; schon gebuchte (±40 % der Periode um das Datum) und geplante Dauerzahlungen nicht doppelt
function vaDue(days, list, today){
  const T = today || todayIso(), to = vaAdd(T, days || 30), res = [], plans = (D.plans || []).map(p => bkNorm((p.name || '') + ' ' + (p.match || '')));
  for(const r of vaFind(list, T)){
    let d = r.next; while(d < T && d < vaAdd(T, -Math.round(r.days * 0.5))) d = vaAdd(d, r.days);
    if(d < vaAdd(T, -Math.round(Math.min(10, r.days * 0.3)))) continue;                      // schon lange überfällig → kein Treffer
    if(d > to) continue;
    const booked = (list || D.tx).some(t => t.d > vaAdd(d, -Math.round(r.days * 0.4)) && t.d <= T && acMer(t) === r.key && t.d > r.last);
    if(booked) continue;
    const w1 = bkNorm(r.key).split(' ')[0]; if(w1.length >= 4 && plans.some(h => h && h.includes(w1))) continue;
    res.push({...r, due:d, late:d < T}); }
  // gleiche Zahlung nie doppelt anzeigen: gleicher Tag und gleicher Betrag (z. B. dieselbe Zahlung unter zwei Schreibweisen)
  const seen = new Set(); return res.filter(x => { const k = x.due + '|' + x.amt; if(seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.due < b.due ? -1 : 1);
}
function vaCard(){
  const L = vaDue(30); if(!L.length) return '';
  const sum = L.reduce((s, x) => s + x.amt, 0), shown = L.slice(0, 8);
  const row = x => `<tr><td>${esc(String(x.due.slice(8)) + '.' + x.due.slice(5, 7) + '.')}${x.late ? ' <span class="small muted">(überfällig?)</span>' : ''}</td><td>${esc(x.name)}<div class="small muted">${esc(x.per)}, bisher ${x.n}× · Sicherheit ${Math.round(x.p * 100)} %</div></td><td class="r">CHF ${chf(fromRp(x.amt))}${x.fix ? '' : ' <span class="small muted">ca.</span>'}</td></tr>`;
  return `<section class="card" id="vausschau" style="margin-bottom:14px"><b>Das kommt in den nächsten 30 Tagen auf dich zu: ca. CHF ${chf(fromRp(sum))}</b>
    <p class="small muted" style="margin:4px 0 8px">Erkannt aus deinen früheren Buchungen (wiederkehrende Zahlungen). Das sind Schätzungen – gebucht oder geplant wird nichts.</p>
    <table class="tbl" style="width:100%"><tbody>${shown.map(row).join('')}</tbody></table>${L.length > shown.length ? `<p class="small muted">… und ${L.length - shown.length} weitere</p>` : ''}</section>`;
}
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && (S.view === 'budget' || S.view === 'home' || S.view === 'start') && !$('#vausschau')){ const h = vaCard(); if(h) $('#main')?.insertAdjacentHTML('afterbegin', h); } }catch(e){ console.warn(e); }
  return r; })(render);
