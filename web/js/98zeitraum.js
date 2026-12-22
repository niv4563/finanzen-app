/* ---------- Tagesgenau und frei wählbarer Zeitraum (1.99.15) ----------
   1. Alle Konten zählen in Statistik und Kontostandtrend – ausser du hast ein Konto selbst ausgeschlossen.
      Bisher wurden Konten, die in Wallet «nicht in Statistik» waren, still weggelassen (dann blieb z. B. nur Bargeld
      und Kreditkarte übrig und die Linie war flach). Deine eigene Wahl pro Konto (D.statsPref) gilt weiterhin.
   2. Kontostandtrend immer Tag für Tag (bis rund 3 Jahre), nicht Wochen- oder Monatswerte.
      Damit das bei vielen Buchungen schnell bleibt, rechnet balAt während des Zeichnens aus einer Tagesliste.
      balAt wird erst beim ersten Zeichnen umhüllt, weil eine spätere Datei (99z…) balAt neu festlegt.
   3. Zeitraum: zusätzlich ein bestimmter Monat und ein bestimmtes Jahr (Woche/Monat/Jahr und «Von … bis …» gab es schon). */
var ZR = { on: false, daily: false, inst: false, m: new Map() };

/* (1) Statistik: Konten ohne eigene Wahl zählen mit */
statsPrefApply = (prev => function(){ prev.apply(this, arguments);
  if(!D || D.settings?.statsAll === false) return; const P = D.statsPref || {};
  for(const a of D.accounts) if(!(a.id in P) && a.nostats) delete a.nostats; })(statsPrefApply);

/* (2) Tagesstand schnell: Tagesänderungen je Konto einmal sammeln, dann pro Tag nachschlagen (gleiches Ergebnis wie balAt) */
function zrWrapBalAt(prev){ return function(acc, d){
  if(!ZR.on || !D || typeof balNow !== 'function') return prev.apply(this, arguments);   // beim Start ist balNow (99er-Schicht) evtl. noch nicht da
  const an = D.bal?.[acc], sig = D.tx.length + '|' + (an ? an.d + ':' + an.v + ':' + (an.src || '') : '-') + '|' + todayIso();
  let e = ZR.m.get(acc);
  if(!e || e.sig !== sig){ const now = balNow(acc);
    if(now == null) e = { sig, none: true };
    else { const src = balSrc(acc), today = todayIso(), by = new Map();
      for(const t of D.tx){ if(!t.d || t.d > today) continue; const x = txDelta(t, acc, src); if(x) by.set(t.d, (by.get(t.d) || 0) + x); }
      const days = [...by.keys()].sort(), suf = new Array(days.length + 1).fill(0);
      for(let i = days.length - 1; i >= 0; i--) suf[i] = suf[i + 1] + by.get(days[i]);
      e = { sig, now, today, days, suf }; }
    ZR.m.set(acc, e); }
  if(e.none) return null; if(d >= e.today) return e.now;
  let lo = 0, hi = e.days.length; while(lo < hi){ const mid = (lo + hi) >> 1; if(e.days[mid] > d) hi = mid; else lo = mid + 1; }
  return r2(e.now - e.suf[lo]);
}; }
render = (prev => function(){ if(!ZR.inst){ ZR.inst = true; balAt = zrWrapBalAt(balAt); } ZR.on = true; ZR.m.clear(); try{ if(D && !S.locked) statsPrefApply(); }catch(e){}
  try{ return prev.apply(this, arguments); } finally { ZR.on = false; ZR.m.clear(); } })(render);

// Kontostandtrend: jeder Tag ein Punkt (bis 1100 Tage), darüber Wochen mit dem genauen Stand am letzten Tag
buckets = (prev => function(from, to){
  if(!ZR.daily) return prev.apply(this, arguments);
  const n = dDiff(from, to) + 1; if(n > 1100) return prev.apply(this, arguments);
  const out = []; for(let d = from; d <= to; d = dAdd(d, 1)) out.push({ k: d, from: d, to: d, l: dShort(d), L: new Date(d + 'T12:00').toLocaleDateString('de-CH', { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }) });
  return { g: 'd', list: out, idx: d => { const i = dDiff(from, d); return i >= 0 && i < out.length ? i : -1; } };
})(buckets);
cardBalance = (prev => function(){ ZR.daily = true; try{ return prev.apply(this, arguments); } finally { ZR.daily = false; } })(cardBalance);

/* (3) Zeitraum wählen: Woche, Monat, Jahr – auch einen bestimmten Monat oder ein bestimmtes Jahr */
function zrYears(){ const ty = +todayIso().slice(0, 4), ys = new Set([ty]); for(const t of D.tx) if(t.d) ys.add(+t.d.slice(0, 4)); return [...ys].filter(y => y <= ty + 1).sort((a, b) => b - a); }
function zrPick(a){ const ym = a.from.slice(0, 7), y = +a.from.slice(0, 4);
  return `<div class="zrpick"><div class="pscust"><label>Bestimmter Monat<input type="month" id="zrmon" value="${ym}" max="${todayIso().slice(0, 7)}"></label>
    <label>Bestimmtes Jahr<select id="zryear">${zrYears().map(x => `<option value="${x}" ${x === y && a.p === 'y' ? 'selected' : ''}>${x}</option>`).join('')}${a.p !== 'y' ? '<option value="" selected>–</option>' : ''}</select></label></div></div>`; }
perSheet = (prev => function(){ const h = prev.apply(this, arguments);
  try{ return h.replace('<div class="pscust">', zrPick(apGet()) + '<div class="pscust">'); }catch(e){ console.warn(e); return h; } })(perSheet);
document.addEventListener('change', e => { if(!D) return;
  if(e.target.id === 'zrmon' && /^\d{4}-\d{2}$/.test(e.target.value)){ e.stopPropagation(); S.ap = perRange('m', e.target.value + '-15'); render(); }
  else if(e.target.id === 'zryear' && /^\d{4}$/.test(e.target.value)){ e.stopPropagation(); S.ap = perRange('y', e.target.value + '-06-30'); render(); } }, true);
