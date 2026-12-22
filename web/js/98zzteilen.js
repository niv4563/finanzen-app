/* ---------- Aufgeteilte Buchungen: Kontostand und Kategorien immer richtig (2.6.0) ----------
   Eine Buchung auf mehrere Kategorien aufteilen (z. B. Lebensmittel und Haushalt) gab es schon. Beim Prüfen gefunden:
   • Bei Bankbuchungen zählte die Hauptkategorie weiter den ganzen Betrag, die Teile kamen dazu (Ausgaben doppelt).
   • Die Teile trugen den Ausweis der Bankzeile (t.bkd) – eine zweite gleiche Bankzeile galt dann als «schon da».
   • War die Buchung schon im eingetragenen Kontostand enthalten, verschob das Aufteilen den Kontostand.
   • Neues Hochladen und Neuaufbau kannten die Teile nicht.
   Jetzt: Für jedes Hochladen werden die Teile kurz zusammengelegt und danach gleich wieder aufgeteilt. Die Summe bleibt immer der
   Betrag der Bank. */
var SP = { t: null };
const spEach = (p, f) => { for(const [acc, an] of Object.entries(D.bal || {})) if(an) f(an, acc); };
function spJoin(p){                                                  // Teile zurück in die Hauptbuchung, gibt die Teile als Rezept zurück
  const K = D.tx.filter(x => x.sp === p.id); delete p.spl; if(!K.length) return [];
  const tot = r2(Math.abs(sv(p)) + K.reduce((s, k) => s + Math.abs(sv(k)), 0)), L = K.map(k => ({ id: k.id, c: k.c, a: Math.abs(sv(k)), tags: k.tags, nt: k.nt, n: k.n }));
  if(isFinite(p.oa) && p.ocur) p.oa = r2(+p.oa + K.reduce((s, k) => s + (+k.oa || 0), 0));
  if(p.imp){ p.sa = -tot; p.a = tot; } else p.a = tot;
  spEach(p, an => { if(an.late && p.id in an.late) for(const k of K) if(k.id in an.late){ an.late[p.id] = r2(an.late[p.id] + an.late[k.id]); delete an.late[k.id]; }
    if(Array.isArray(an.ids)) an.ids = an.ids.filter(i => !K.some(k => k.id === i)); });
  const S0 = new Set(K); D.tx = D.tx.filter(x => !S0.has(x)); TXI = null; return L; }
function spSplit(p, L){
  const tot = r2(Math.abs(sv(p))), sum = r2(L.reduce((s, r) => s + r.a, 0)); if(!L.length || isTr(p) || p.c === '_inc' || !(sv(p) < 0) || sum >= tot - 0.004) return false;
  const oa = p.ocur && isFinite(p.oa) ? +p.oa : null, K = [];
  L.forEach((r, i) => { const a = r2(r.a), k = { ...p, id: r.id || p.id + '_s' + (i + 1) + uid().slice(0, 3), c: r.c, sp: p.id }; for(const x of ['spl', 'rcpt', 'bkd', 'gg', 'ggd', 'ggo', 'ggx', 'wpush', 'wpush2', 'wpushErr', 'lpRef']) delete k[x];
    if(r.tags) k.tags = r.tags; if(r.nt) k.nt = r.nt; if(r.n) k.n = r.n; if(oa != null) k.oa = r2(oa * a / tot); if(p.imp) k.sa = -a; k.a = a; K.push(k); });
  const rest = r2(tot - sum); if(p.imp) p.sa = -rest; p.a = rest; if(oa != null) p.oa = r2(oa - K.reduce((s, k) => s + k.oa, 0));
  p.spl = 1; D.tx.push(...K); TXI = null;
  spEach(p, (an, acc) => { if(an.late && p.id in an.late){ an.late[p.id] = nfEff(p, acc); for(const k of K) an.late[k.id] = nfEff(k, acc); }
    if(Array.isArray(an.ids) && an.ids.includes(p.id)) an.ids.push(...K.map(k => k.id)); });
  return true; }
// Während fn ist jede Buchung ganz; danach wieder aufgeteilt. Ersetzt die Bank einen Eintrag von Hand, gehen die Teile mit.
function spWhole(fn){
  const P = D.tx.filter(t => t.spl); if(!P.length) return fn();
  const snap = JSON.stringify(D), u0 = S.undo, R = P.map(p => ({ id: p.id, L: spJoin(p) }));
  try{ return fn(); } finally {
    for(const { id, L } of R){ let p = D.tx.find(t => t.id === id); if(!p){ const o = (D.txArchiv || []).findLast(q => q.id === id && q.dupOf); p = o && D.tx.find(t => t.id === o.dupOf); }
      if(!L.length) continue; if(!p || !spSplit(p, L)) for(const r of L) markDel(r.id); }
    if(S.undo && S.undo !== u0 && S.undo.snap) S.undo.snap = snap; TXI = null; } }
fiPlan = (prev => function(...a){ return spWhole(() => prev.apply(this, a)); })(fiPlan);
fiApply = (prev => function(...a){ return spWhole(() => prev.apply(this, a)); })(fiApply);
nbRun = (prev => function(...a){ return spWhole(() => prev.apply(this, a)); })(nbRun);
dupSimilar = (prev => function(t){ return t.sp ? false : prev.apply(this, arguments); })(dupSimilar);
// Bestehende Aufteilungen einmal berichtigen
calc = (prev => function(){ try{ if(D?.tx && !D.flags?.teil26){ (D.flags ??= {}).teil26 = true; for(const p of D.tx.filter(t => t.spl && t.imp)){ const L = spJoin(p); if(L.length) spSplit(p, L); } } }catch(e){ console.warn('sp', e); } return prev.apply(this, arguments); })(calc);
// Löschen einer aufgeteilten Buchung löscht auch ihre Teile
txDialog = (prev => function(t){ SP.t = t || null; return prev.apply(this, arguments); })(txDialog);
window.addEventListener('click', e => { if(!e.target.closest?.('#dlg [data-dlg="del"]') || !$('#fa') || !SP.t?.spl) return; for(const r of spJoin(SP.t)) markDel(r.id); }, true);
