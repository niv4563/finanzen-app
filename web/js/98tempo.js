/* ---------- Flüssig: weniger doppelte Rechenarbeit (2.0.1) ----------
   Gemessen mit mehreren tausend Buchungen: die Startseite brauchte über 0.8 s pro Aufbau – und sie wird nach jedem Tippen
   neu aufgebaut. Ursachen:
   1. Die Datumsfunktionen (Tage zählen, Tage addieren) liefen zehntausende Male pro Aufbau über Date.parse.
      → Neu mit Zwischenspeicher pro Datum; gleiche Ergebnisse.
   2. Vorausschau, kommende Zahlungen, Lohn-Rechnung und «Im Griff» rechneten bei jedem Aufbau alles neu, auch wenn
      sich die Daten nicht geändert hatten.
      → Neu werden die Ergebnisse gemerkt und nur neu gerechnet, wenn sich Buchungen, Konten, Stände, Pläne,
        Rechnungen oder das Datum ändern (Fingerabdruck über die Daten, nicht nur über «gespeichert»).
   Es ändert sich keine Zahl, nur die Geschwindigkeit. */
var TEMPO = { fp: null, fpAt: 0, inRender: false, memo: new Map(), wrapped: false, hits: 0, miss: 0 };
// 1) Datum: Tagesnummer pro Text merken
(function(){
  const DN = new Map(), ISO = new Map();
  const dn = s => { let v = DN.get(s); if(v === undefined){ v = Math.round(Date.parse(s + 'T00:00:00Z') / 864e5); if(DN.size > 20000) DN.clear(); DN.set(s, v); } return v; };
  const iso = n => { let s = ISO.get(n); if(s === undefined){ s = isFinite(n) ? new Date(n * 864e5).toISOString().slice(0, 10) : 'Invalid Date'; if(ISO.size > 20000) ISO.clear(); ISO.set(n, s); } return s; };
  const ok = s => typeof s === 'string' && s.length === 10;
  const oldAdd = dAdd, oldDiff = dDiff;
  dAdd = (s, n) => ok(s) && Number.isInteger(n) ? iso(dn(s) + n) : oldAdd(s, n);
  dDiff = (a, b) => ok(a) && ok(b) ? dn(b) - dn(a) : oldDiff(a, b);
  if(typeof vaAdd === 'function'){ const o = vaAdd; vaAdd = function(d, n){ return ok(d) && Number.isInteger(n) ? iso(dn(d) + n) : o(d, n); }; }
  if(typeof vaDays === 'function'){ const o = vaDays; vaDays = function(a, b){ return ok(a) && ok(b) ? dn(b) - dn(a) : o(a, b); }; }
  const SH = new Map(), oldShort = dShort; dShort = s => { let v = SH.get(s); if(v === undefined){ v = oldShort(s); if(SH.size > 5000) SH.clear(); SH.set(s, v); } return v; };
})();
// 2) Fingerabdruck der Daten: ändert sich bei jeder echten Änderung
function tempoFp(){
  if((TEMPO.inRender || TEMPO.nach) && TEMPO.fp) return TEMPO.fp;
  let h = 7; const L = D?.tx || [];
  for(let i = 0; i < L.length; i++){ const t = L[i];
    h = (h * 31 + ((+t.sa || 0) * 100 | 0)) | 0; h = (h * 31 + ((+t.a || 0) * 100 | 0)) | 0;
    const d = t.d || ''; h = (h * 31 + (d.charCodeAt(9) | 0) + (d.charCodeAt(6) | 0) * 7 + (d.charCodeAt(3) | 0) * 13) | 0;
    h = (h * 31 + (t.c ? t.c.length * 3 + t.c.charCodeAt(0) : 0) + (t.acc ? t.acc.length : 0) + (t.bacc ? t.bacc.length * 5 : 0) + (t.toAcc ? t.toAcc.length * 11 : 0) + (t.planned ? 17 : 0) + (t.tm ? t.tm.charCodeAt(4) : 0)) | 0; }
  const small = JSON.stringify([D?.bal, (D?.accounts || []).map(a => [a.id, a.start, a.startYm, a.cur, a.kind, a.grp, a.archived, a.nostats, a.main, a.liquid]), D?.plans, D?.bills, D?.plan, D?.income, D?.settings, D?.statsPref, D?.ist, D?.goals, D?.abos, D?.accMap ? Object.keys(D.accMap).length : 0]);
  let k = 0; for(let i = 0; i < small.length; i++) k = (k * 31 + small.charCodeAt(i)) | 0;
  const fp = (TEMPO.v || 0) + ':' + L.length + ':' + h + ':' + k + ':' + todayIso();
  if(TEMPO.inRender || TEMPO.nach) TEMPO.fp = fp; return fp; }
// 2.14.1: Viele Karten hängen sich direkt nach dem Aufbau ein und fragten jedes Mal alle Buchungen ab. In dieser kurzen Phase gilt ein Fingerabdruck,
// bis der nächste Ablauf beginnt oder Daten gerechnet/gespeichert werden.
function tempoNach(){ queueMicrotask(() => { if(TEMPO.inRender) return; TEMPO.nach = true; TEMPO.fp = null; const c = new MessageChannel(); c.port1.onmessage = () => { TEMPO.nach = false; if(!TEMPO.inRender) TEMPO.fp = null; c.port1.close(); }; c.port2.postMessage(0); }); }
// 2.27.0: Buchungen pro Konto. Während eines Ablaufs ohne Änderung einmal sortiert statt für jedes Konto alle Buchungen zu lesen.
var TXK = { fp: null, L: null, m: null };
function txKonto(id){ if(!(TEMPO.inRender || TEMPO.nach)) return D.tx; const fp = tempoFp(); if(TXK.fp !== fp || TXK.L !== D.tx || TXK.n !== D.tx.length){ const m = new Map(); for(const t of D.tx) for(const k of t.bacc === t.acc ? (t.toAcc && t.toAcc !== t.acc ? [t.acc, t.toAcc] : [t.acc]) : new Set([t.bacc, t.acc, t.toAcc])) if(k){ const a = m.get(k); if(a) a.push(t); else m.set(k, [t]); } TXK = { fp, L: D.tx, n: D.tx.length, m }; } return TXK.m.get(id) || []; }
// Auswertung ausserhalb des Zeichnens (Glocke, Prüfungen): gleicher Merkspeicher. fn darf keine Daten ändern.
function imTempo(fn){ if(!D || TEMPO.inRender || TEMPO.nach) return fn(); TEMPO.nach = true; TEMPO.fp = null; try{ return fn(); } finally { TEMPO.nach = false; TEMPO.fp = null; } }
const tempoEnde = () => { TEMPO.nach = false; if(!TEMPO.inRender) TEMPO.fp = null; };
calc = (prev => function(){ tempoEnde(); return prev.apply(this, arguments); })(calc);
save = (prev => function(){ TEMPO.v = (TEMPO.v || 0) + 1; tempoEnde(); return prev.apply(this, arguments); })(save);
function tempoMemo(name, keyOf){
  const fn = globalThis[name]; if(typeof fn !== 'function' || fn.__tempo) return;
  const w = function(){ if(!D) return fn.apply(this, arguments); const ak = keyOf ? keyOf(arguments) : JSON.stringify([...arguments]); if(ak === null) return fn.apply(this, arguments);
    const key = name + '|' + ak, fp = tempoFp(), hit = TEMPO.memo.get(key);
    if(hit && hit.fp === fp){ TEMPO.hits++; return Array.isArray(hit.v) ? hit.v.slice() : hit.v; }
    TEMPO.miss++; const v = fn.apply(this, arguments); if(TEMPO.memo.size > 400) TEMPO.memo.clear(); TEMPO.memo.set(key, { fp, v }); return Array.isArray(v) ? v.slice() : v; };
  w.__tempo = true; globalThis[name] = w; }
function tempoWrap(){
  if(TEMPO.wrapped) return; TEMPO.wrapped = true;
  const noList = a => (a.length > 1 && a[1] != null && typeof a[1] === 'object') ? null : JSON.stringify([...a]);   // nur Aufrufe ohne eigene Liste merken
  tempoMemo('vaFind', a => a[0] ? null : JSON.stringify([a[1] || '']));
  tempoMemo('vaDue', noList);
  tempoMemo('upcoming'); tempoMemo('payCycle'); tempoMemo('vaCard');
  for(const n of ['igTempo', 'igMinus', 'igSaved', 'igDaily', 'igFix', 'igAbos', 'kForecastMonth', 'abMissing']) tempoMemo(n);
  // 2.14.1: Auswertungen über alle Buchungen. Jedes Speichern macht sie ungültig (TEMPO.v im Fingerabdruck).
  for(const n of ['stChecks', 'taxInfo', 'ltItems', 'coachState', 'kTips']) tempoMemo(n);
  tempoMemo('autoFind'); const af = autoFind; autoFind = function(){ const R = af.apply(this, arguments); return R && typeof R === 'object' ? Object.fromEntries(Object.entries(R).map(([k, v]) => [k, Array.isArray(v) ? v.slice() : v])) : R; };
  // Kontostände: pro Konto merken (werden pro Aufbau sehr oft abgefragt)
  tempoMemo('bankBalance', a => typeof a[0] === 'string' ? a[0] : null);
  tempoMemo('balAt', a => typeof a[0] === 'string' && typeof a[1] === 'string' ? a[0] + '@' + a[1] : null);
}
// Erst nach dem ersten Aufbau einhängen: dann sind auch die Schichten, die sich beim ersten Aufbau setzen
// (Kontostand am Stichtag, schnelle Tagesrechnung), schon da und werden mitgemerkt. Danach äusserste Schicht um render.
render = (prev => function(){ const first = !TEMPO.wrapped; const r = prev.apply(this, arguments);
  if(first){ try{ tempoWrap();   // 2.27.0: schon auf dem Sperrbildschirm, damit der erste Aufbau nach dem Entsperren davon profitiert

      render = (p2 => function(){ const outer = !TEMPO.inRender; if(outer){ TEMPO.inRender = true; TEMPO.nach = false; TEMPO.fp = null; tempoNach(); }
        try{ return p2.apply(this, arguments); } finally { if(outer){ TEMPO.inRender = false; TEMPO.fp = null; } } })(render);
    }catch(e){ console.warn('tempo', e); } }
  return r; })(render);
