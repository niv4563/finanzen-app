/* ---------- Stabilität (2.1.0) ----------
   Wunsch des Besitzers: «Meine Finanzen müssen immer stabiler werden.» Umgesetzt (Vorschlag 1, 2, 4, 6):
   1. Notgroschen-Ziel aus den echten Ausgaben: Ziel = Monate (Regeln, Standard 3) × Ø Ausgaben über alle Monate, mindestens alle Fixkosten (Grundlage: ntgBasis).
      Gilt jetzt überall gleich (Ziele & Reserve, Lohntag-Plan, Prognose); vorher rechnete «Ziele & Reserve» mit dem
      geplanten Bedarf, der Lohntag-Plan mit den echten Ausgaben.
   2. Rückstellungen: in den Buchungen erkannte Jahreskosten werden vorgeschlagen (vorhandene Erkennung autoFind().year);
      Ampel, ob das Rückstellungskonto in den nächsten 12 Monaten reicht.
   4. Lohn-Aufteilung: der Lohntag-Plan enthält jetzt auch den Monatsbetrag für die Rückstellung Jahreskosten
      (Steuern nur einmal: stehen sie schon in den Jahreskosten, entfällt der separate Steuer-Posten).
   6. Monatsabschluss: zusätzliche Schritte «Doppelte Buchungen» und «Rückstellungen gedeckt».
   Dazu die Seite Planen › Stabilität (fünf Prüfpunkte mit nächstem Schritt) und eine kurze Karte auf der Startseite.
   Prognose: «Reserve (Stufe 2) Ende» statt Nettovermögen; Werte mit Säule 3a/Invest nur nach dem Fingerabdruck. */
const stMonths = () => Math.max(1, +D.settings.notMonate || 3);
const ST = { k: '', avg: 0 };
function stAvg(){ const k = (typeof tempoFp === 'function' ? tempoFp() : D.tx.length) + '|' + todayIso();
  if(ST.k !== k){ ST.k = k; try{ ST.avg = imTempo(() => avgOut(6)); }catch(e){ ST.avg = 0; } } return ST.avg; }
const stTarget = () => { const a = stAvg(); return a > 0 ? Math.max(1000, Math.round(a * stMonths() / 100) * 100) : 0; };

/* 1. Notgroschen-Ziel überall aus den echten Ausgaben */
calc = (prev => function(){ const r = prev.apply(this, arguments);
  try{ const t = stTarget(); if(t && C){ C.reserveZielPlan = C.reserveZiel; C.reserveZiel = t; C.bedarfIst = stAvg(); } }catch(e){}
  return r; })(calc);
ntgInfo = (prev => function(){ const r = prev.apply(this, arguments);
  try{ const tgt = stTarget(); if(tgt){ r.tgt = tgt; r.gap = Math.max(0, tgt - r.cur); r.mon = r.gap > 0 ? Math.max(100, Math.ceil(r.gap / 12 / 50) * 50) : 0; r.ok = r.cur >= tgt; } }catch(e){}
  return r; })(ntgInfo);
vZiele = (prev => function(){ const h = prev.apply(this, arguments);
  try{ if(!C.bedarfIst) return h;
    return h.replace(/<div class="hint">Reserve-Ziel = [\s\S]*?<\/div>/, `<div class="hint">Reserve-Ziel = ${stMonths()} × ${nbText(ntgBasis())} = <b>CHF ${chf0(C.reserveZiel)}</b>. Empfohlen sind 3–6 Monate; die Monate stellst du unter Regeln ein.</div>`); }
  catch(e){ return h; } })(vZiele);

/* 2. Rückstellungen: Stand und Vorschläge aus den Buchungen */
function stRueck(){
  const items = D.yearly || [], ver = items.filter(x => x.mode === 'verteilt'), tot = items.reduce((a, x) => a + (+x.amount || 0), 0), perM = ver.reduce((a, x) => a + (+x.amount || 0) / 12, 0);
  let low = null; try{ const ms = Array.from({ length: 12 }, (_, i) => ymAdd(TODAY, i)).filter(m => C.m[m] && C.m[m].acc?.rueck); for(const m of ms){ const v = C.m[m].acc.rueck.end; if(low == null || v < low.v) low = { m, v }; } }catch(e){}
  let sug = []; try{ sug = autoFind().year || []; }catch(e){}
  return { items, n: items.length, tot, perM, low, short: !!(low && low.v < -0.5), sug };
}
rkCard = (prev => function(){ let h = prev.apply(this, arguments);
  try{ const R = stRueck(); if(R.sug.length) h = h.replace(/(<\/div>\s*)$/, `<div class="hint mt">In deinen Buchungen sind <b>${R.sug.length}</b> mögliche Jahreskosten erkannt (z. B. ${esc(R.sug.slice(0, 3).map(r => r.who || r.key).join(', '))}). <button class="btn sm" data-act="styear">Ansehen und übernehmen</button></div>$1`); }catch(e){}
  return h; })(rkCard);

/* 4. Lohn-Aufteilung: Rückstellung Jahreskosten dazu */
const stRueckAcc = () => D.accounts.find(a => a.id === 'rueck' && !a.archived) || D.accounts.find(a => !a.archived && /rückstell|ruckstell/i.test(a.name || ''));
ltItems = (prev => function(){ let L = prev.apply(this, arguments);
  try{ const R = stRueck(), acc = stRueckAcc(); if(R.perM > 0 && acc && !L.some(x => x.k === 'rueck')){
      if((D.yearly || []).some(y => /steuer/i.test(y.name || ''))) L = L.filter(x => x.k !== 'tax');   // Steuern nicht doppelt
      const it = { k: 'rueck', l: 'Rückstellung Jahreskosten', v: Math.ceil(R.perM / 10) * 10, to: acc.id, why: `${R.n} Posten · CHF ${chf0(R.tot)} pro Jahr` };
      const i = L.findIndex(x => x.k === 'ntg'); i >= 0 ? L.splice(i + 1, 0, it) : L.unshift(it); } }catch(e){ console.warn(e); }
  return L; })(ltItems);
function stLohn(){ try{ const s = lastSalary(); if(!s) return null; const it = ltItems(), done = PL().ltDone?.[s.d] || {}; return { s, n: it.length, done: it.filter(x => done[x.k]).length }; }catch(e){ return null; } }

/* 6. Monatsabschluss: zwei Schritte mehr (closeSteps steht in einer späteren Datei → beim ersten Zeichnen umhüllen) */
function stDup(){ try{ return dupFind().length; }catch(e){ return 0; } }
let stCloseWrapped = false;
render = (prev => function(){
  if(!stCloseWrapped && typeof closeSteps === 'function'){ stCloseWrapped = true; const o = closeSteps;
    closeSteps = function(pm){ const L = o.apply(this, arguments);
      try{ const n = stDup(), R = stRueck();
        L.push({ k: 'dup', t: 'Doppelte Buchungen', ok: !n, d: n ? `${n} Zahlung${n > 1 ? 'en stehen' : ' steht'} zweimal in der App` : 'Keine doppelten Buchungen gefunden', btn: n ? '<button class="btn sm" data-act="stdup">Prüfen</button>' : '' });
        if(R.n) L.push({ k: 'rueck', t: 'Rückstellungen gedeckt', ok: !R.short, d: R.short ? `Das Rückstellungskonto reicht im ${ymLabel(R.low.m)} nicht (CHF ${chf0(R.low.v)})` : 'Das Rückstellungskonto reicht die nächsten 12 Monate', btn: R.short ? '<button class="btn sm" data-go="stabil" data-dlg="cancel">Ansehen</button>' : '' }); }catch(e){ console.warn(e); }
      return L; }; }
  return prev.apply(this, arguments); })(render);

/* Prüfpunkte und Seite «Stabilität» */
function stChecks(){
  const out = [], avg = stAvg(), res = typeof reserveSum === 'function' ? reserveSum() : 0, mo = avg > 0 ? res / avg : 0, tgt = stMonths();
  out.push({ k: 'res', t: 'Reserve für Notfälle', ok: avg > 0 && mo >= tgt, v: avg > 0 ? `${mo.toFixed(1).replace('.', ',')} von ${tgt} Monaten` : 'noch zu wenig Buchungen',
    d: avg > 0 ? (mo >= tgt ? `Deine Reserve (Stufe 2, CHF ${chf0(res)}) deckt ${mo.toFixed(1).replace('.', ',')} Monate deiner echten Ausgaben (Ø CHF ${chf0(avg)} über alle Monate gerechnet, mindestens alle Fixkosten). Ziel: ${tgt} Monate.` : `Es fehlen CHF ${chf0(Math.max(0, tgt * avg - res))} bis ${tgt} Monate deiner echten Ausgaben (Ø CHF ${chf0(avg)} pro Monat).`) : 'Sobald ein paar Monate Buchungen da sind, rechnet die App das Ziel aus.',
    btn: '<button class="btn sm" data-go="ziele">Ziele & Reserve</button>' });
  const R = stRueck();
  out.push({ k: 'rueck', t: 'Rückstellungen für Jahreskosten', ok: R.n > 0 && !R.short && !R.sug.length, v: R.n ? `${R.n} Posten · CHF ${chf0(R.perM)} pro Monat` : 'keine erfasst',
    d: !R.n ? 'Steuern, Versicherungen, Serafe & Co. kommen einmal im Jahr. Erfasse sie, dann legt die App jeden Monat den passenden Betrag zurück.' : R.short ? `Das Rückstellungskonto reicht im ${ymLabel(R.low.m)} nicht (tiefster Stand CHF ${chf0(R.low.v)}).` : R.sug.length ? `${R.sug.length} weitere mögliche Jahreskosten in deinen Buchungen erkannt.` : 'Das Rückstellungskonto reicht die nächsten 12 Monate.',
    btn: R.sug.length ? '<button class="btn sm" data-act="styear">Erkannte übernehmen</button>' : '<button class="btn sm" data-go="plan">Jahreskosten</button>' });
  const L = stLohn();
  out.push({ k: 'lohn', t: 'Lohn verteilt', ok: !!L && L.n > 0 && L.done >= L.n, v: L ? `${L.done} von ${L.n} erledigt` : 'noch kein Lohn erkannt',
    d: L ? `Lohn vom ${dShort(L.s.d)}: zuerst Notgroschen, Rückstellungen, Steuern und Vorsorge, dann ist der Rest frei.` : 'Sobald ein Lohn eingeht, zeigt die App, wie du ihn verteilst.',
    btn: '<button class="btn sm" data-go="budget">Lohntag-Plan</button>' });
  const pm = ymAdd(TODAY, -1), closed = !!D.settings.mClose?.[pm], hasTx = D.tx.some(t => t.d.startsWith(pm));
  out.push({ k: 'abschluss', t: `Monatsabschluss ${ymLabel(pm)}`, ok: closed || !hasTx, v: closed ? 'erledigt' : hasTx ? 'offen' : 'keine Buchungen',
    d: closed ? `Abgeschlossen am ${dShort(D.settings.mClose[pm])}.` : 'Zwei Minuten: Kontostände mit der Bank vergleichen, Buchungen zuordnen, doppelte Einträge entfernen.',
    btn: closed ? '' : `<button class="btn sm" data-act="mclose" data-ym="${pm}">Jetzt abschliessen</button>` });
  let neg = null; try{ neg = scenarioMetrics().neg; }catch(e){}
  out.push({ k: 'minus', t: 'Kein Konto im Minus', ok: !neg, v: neg ? `ab ${ymLabel(neg)}` : 'nächste 12 Monate', d: neg ? `Laut Plan rutscht ab ${ymLabel(neg)} ein Konto ins Minus.` : 'Laut Plan bleibt jedes Konto im Plus.',
    btn: neg ? '<button class="btn sm" data-go="prognose">Prognose</button>' : '' });
  return out;
}
function stNext(L){ return L.find(x => !x.ok); }
function vStabil(){
  const L = stChecks(), ok = L.filter(x => x.ok).length, nx = stNext(L);
  return `<div class="card stbig"><div class="row"><div class="sp"><span class="small muted">Stabilität</span><b class="num big">${ok} von ${L.length}</b></div>
      <span class="stpill ${ok === L.length ? 'ok' : ok >= 3 ? 'mid' : 'low'}">${ok === L.length ? 'stabil' : ok >= 3 ? 'auf gutem Weg' : 'ausbauen'}</span></div>
    <div class="bar" style="height:10px;margin-top:8px"><i style="width:${ok / L.length * 100}%;background:var(--ok)"></i></div>
    <p class="small muted" style="margin:8px 0 0">${nx ? `Nächster Schritt: <b>${esc(nx.t)}</b>` : 'Alle fünf Punkte erfüllt. So bleibt es stabil: jeden Monat abschliessen und den Lohn gleich verteilen.'}</p></div>
    <div class="card">${L.map(x => `<div class="strow ${x.ok ? 'ok' : 'todo'}"><span class="stmark" aria-hidden="true">${x.ok ? '✓' : '!'}</span>
      <span class="sp"><b>${esc(x.t)}</b> <span class="small muted">· ${esc(x.v)}</span><br><span class="small">${x.d}</span></span>${x.ok ? '' : x.btn}</div>`).join('')}</div>`;
}
CUSTOM_V.stabil = vStabil; TITLES.stabil = 'Stabilität';
// Startseite: eine kurze Zeile mit dem nächsten Schritt
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'start'){ const main = $('#main'); if(main && !main.querySelector('.stmini')){
      const L = stChecks(), ok = L.filter(x => x.ok).length, nx = stNext(L), el = document.createElement('button');
      el.type = 'button'; el.className = 'stmini card mt'; el.dataset.go = 'stabil';
      el.innerHTML = `<span class="stpill ${ok === L.length ? 'ok' : ok >= 3 ? 'mid' : 'low'}">${ok}/${L.length}</span><span class="sp"><b>Stabilität</b><br><span class="small muted">${nx ? 'Nächster Schritt: ' + esc(nx.t) : 'Alles erfüllt'}</span></span><span class="chev"></span>`;
      // nach «Mein Überblick» (Handy) bzw. nach der ersten Karte (PC); Reihenfolge oben bleibt: Reiter, Kacheln, «Im Griff», Schnellknöpfe
      const hd = main.querySelector('.hdash'), top = hd ? [...main.children].find(c => c.contains(hd)) : null;
      if(top) top.after(el); else { const ig = main.querySelector(':scope > .igshort') || main.querySelector(':scope > .card'); ig ? ig.after(el) : main.appendChild(el); } } } }catch(e){ console.warn(e); }
  return r; })(render);
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="styear"],[data-act="stdup"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation();
  $('#dlg')?.open && $('#dlg').close();
  setTimeout(() => b.dataset.act === 'styear' ? autoDialog(['year']) : dupDialog(), 60); }, true);

/* Prognose: Stufe 2 statt Nettovermögen; Säule 3a/Invest nur nach dem Fingerabdruck */
const stL3 = () => typeof isL3 === 'function' && D.accounts.some(a => !a.archived && isL3(a)) && !(typeof l3Vis === 'function' && l3Vis());
scenarioMetrics = (prev => function(){ const r = prev.apply(this, arguments);
  try{ const m = C.m[r.last]; r.res2 = typeof reserveAccs === 'function' ? reserveAccs().reduce((s, a) => s + (m.acc[a.id]?.end || 0), 0) : r.netto; }catch(e){}
  return r; })(scenarioMetrics);
let stLastRun = null;
runScenario = (prev => function(){ const r = prev.apply(this, arguments); stLastRun = r; return r; })(runScenario);
scenarioHtml = (prev => function(){ let h = prev.apply(this, arguments);
  try{ const R = stLastRun; if(!R || R.base.res2 == null) return h;
    const d = (a, b) => Math.round(a) === Math.round(b) ? '' : `<span class="${b > a ? 'pos' : 'neg'}">${b > a ? '+' : ''}${chf0(b - a)}</span>`;
    const row = `<tr><td>Reserve (Stufe 2) Ende ${ymShortY(R.res.last)}</td><td class="num">${chf0(R.base.res2)}</td><td class="num"><b>${chf0(R.res.res2)}</b></td><td class="num">${d(R.base.res2, R.res.res2)}</td></tr>`;
    h = stL3() ? h.replace(/<tr><td>Nettovermögen Ende[\s\S]*?<\/tr>/, row) : h.replace(/(<tr><td>Nettovermögen Ende[\s\S]*?<\/tr>)/, '$1' + row); }catch(e){ console.warn(e); }
  return h; })(scenarioHtml);
ltHtml = (prev => function(){ if(stL3()) return '<div class="hint">Die Langfrist-Prognose rechnet mit Säule 3a und Invest. Öffne dafür zuerst <a class="link" data-go="gesamt">Analyse › Gesamtvermögen</a> mit dem Fingerabdruck.</div>';
  return prev.apply(this, arguments); })(ltHtml);
// Nettovermögen enthält Säule 3a und Invest → in Übersicht und Kontenverlauf ohne diese, solange verdeckt
function stNoL3(fn, self, args){ if(!stL3() || !C?.m) return fn.apply(self, args);
  const ids = new Set(D.accounts.filter(a => isL3(a)).map(a => a.id)), keep = {};
  for(const [k, m] of Object.entries(C.m)){ keep[k] = m.netto; m.netto = D.accounts.filter(a => !ids.has(a.id)).reduce((s, a) => s + (m.acc?.[a.id]?.end || 0), 0); }
  try{ return fn.apply(self, args); } finally{ for(const [k, v] of Object.entries(keep)) if(C.m[k]) C.m[k].netto = v; } }
if(typeof vHome === 'function') vHome = (prev => function(){ return stNoL3(prev, this, arguments); })(vHome);
if(typeof lineChart === 'function') lineChart = (prev => function(){ return stNoL3(prev, this, arguments); })(lineChart);
