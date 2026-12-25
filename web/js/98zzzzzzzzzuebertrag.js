/* ---------- Übertrag passt immer beide Kontostände an (2.19.0) ----------
   Gemeldet vom Besitzer (25.12.2026): Bei Überträgen muss der Kontostand sauber angepasst werden, nach vorne und nicht rückwirkend, auch bei ausgeblendeten Konten.
   Ursachen:
   1. Fiel der Übertrag in die Tage rund um den eingetragenen Stand, galt er auf dem zweiten Konto still als «schon enthalten» (nur das erste Konto fragte nach).
      Der heutige Stand blieb stehen, dafür verschob sich der Verlauf der Vergangenheit.
   2. «Nur ausblenden» legte ein Konto still (archived); Überträge darauf wurden nicht mehr gebucht.
   3. Ein Übertrag auf die eigene Kontonummer blieb «Ohne Kategorie» und zählte als Ausgabe.
   Regel für die Gegenbuchung g zur Bankbuchung o (g.gv = 1 noch nicht entschieden, 2 = Besitzer wird gefragt):
   • Geld verliess das erste Konto erst nach dessen Stand, und der Stand des zweiten ist nicht neuer → es kam sicher später an: zählt.
   • Geld war auf dem ersten Konto schon angekommen, und der Stand des zweiten ist nicht älter → es war sicher schon weg: enthalten.
   • Sonst fragt die App wie beim ersten Konto mit zwei Beträgen (an.offen). Sie rät nie still. */
const GF = { busy: false }, GF_SPIEL = 10 * 60000;
const gfZeit = an => keDay(an || {}) > an?.d ? Date.parse(an.d + 'T23:59:00') : Date.parse(an?.at);      // für einen früheren Tag eingetragen: gilt per Ende jenes Tages
const gfZaehlt = (t, an) => t.d > an.d || (t.d === an.d && !(an.ids || []).includes(t.id)) || !!(an.late && t.id in an.late);
function gfZaehle(g, an){ an.ids = (an.ids || []).filter(i => i !== g.id); if(g.d < an.d) nfCount(an, g.bacc, [g]); }
const gfOhne = (an, id) => { if(!an.offen) return; an.offen.ids = an.offen.ids.filter(i => i !== id); if(!an.offen.ids.length) delete an.offen; };
function gfRun(){ if(!D?.tx || GF.busy || GG.busy) return 0; const L = D.tx.filter(t => t.gv && t.gg); if(!L.length) return 0; const by = new Map(D.tx.map(t => [t.id, t])); let n = 0;
  for(const g of L){ const o = by.get(g.gg), B = D.bal?.[g.bacc], A = o && D.bal?.[ggHome(o)];
    if(!B || !o || gfZaehlt(g, B) || (g.bkd && Object.keys(g.bkd).length)){ delete g.gv; if(B) gfOhne(B, g.id); n++; continue; }
    const frage = B.offen?.ids?.includes(g.id); if(g.gv === 2 && !frage){ delete g.gv; n++; continue; }               // beantwortet
    const tA = gfZeit(A), tB = gfZeit(B), oOffen = A?.offen?.ids?.includes(o.id), oZ = A && gfZaehlt(o, A);
    if(A?.ok && !oOffen && o.sa < 0 && oZ && tB <= tA + GF_SPIEL){ gfZaehle(g, B); gfOhne(B, g.id); delete g.gv; n++; continue; }
    if(A?.ok && !oOffen && o.sa > 0 && !oZ && tB >= tA - GF_SPIEL){ gfOhne(B, g.id); delete g.gv; n++; continue; }
    if(g.gv === 2) continue;
    if(B.ok && g.d >= dAdd(B.d, -KB_TAGE)){ (B.offen ??= { ids: [] }).ids.push(g.id); g.gv = 2; } else delete g.gv; n++; }
  if(n) try{ _atC.clear(); }catch(e){} return n; }
ggSync = (prev => function(){ const today = todayIso(), from = dAdd(today, -GG_DAYS);
  for(const t of D?.tx || []) if(t.c === '_offen' && !t.ggNein && t.d >= from && t.d <= today && ggOrigin(t) && ggTarget(t)){ t.c = BK_TRANSFER; t.a = 0; }      // eigenes Konto erkannt: Übertrag, keine Ausgabe
  const R = prev.apply(this, arguments); for(const g of R.vor) g.gv = 1; return R; })(ggSync);
fiApply = (prev => function(){ GF.busy = true; let r; try{ r = prev.apply(this, arguments); } finally { GF.busy = false; }
  try{ if(gfRun()){ calc(); save(); } if(GG.last) GG.last.vor = GG.last.vor.filter(g => { const an = D.bal?.[g.bacc]; return an && !gfZaehlt(g, an) && !g.gv; }); }catch(e){ console.warn('gf', e); } return r; })(fiApply);
save = (prev => function(){ try{ if(!S.locked && gfRun()) calc(); }catch(e){ console.warn('gf', e); } return prev.apply(this, arguments); })(save);
render = (prev => function(){ try{ if(D && !S.locked && gfRun()){ calc(); save(); } }catch(e){ console.warn('gf', e); } return prev.apply(this, arguments); })(render);
// Einmal nachholen: Gegenbuchungen der letzten Tage, die vor 2.19.0 still als enthalten galten
function gfAlt(){ if(D.settings.gfAlt) return; D.settings.gfAlt = 1; for(const g of D.tx) if(g.gg && !g.gv && !(g.bkd && Object.keys(g.bkd).length)){ const B = D.bal?.[g.bacc]; if(B?.ok && !gfZaehlt(g, B) && g.d >= dAdd(B.d, -KB_TAGE)) g.gv = 1; } }
render = (prev => function(){ try{ if(D && !S.locked && D.tx.length) gfAlt(); }catch(e){ console.warn('gf', e); } return prev.apply(this, arguments); })(render);

/* ---------- Stillgelegte Konten: sichtbar machen, dass es sie gibt, und wieder führen ---------- */
render = (prev => function(){ const r = prev.apply(this, arguments), los = () => { if(!D || S.locked || S.view !== 'konten' || S.showOld || $('#gfstill') || !$('#kksum')) return; const L = D.accounts.filter(a => a.archived && !a.deleted); if(!L.length) return;
    $('#kksum').insertAdjacentHTML('afterend', `<details class="card" id="gfstill"><summary><b>Stillgelegte Konten (${L.length})</b></summary><p class="small muted">Sie zählen nirgends mit. «Wieder führen» holt ein Konto zurück, ohne Kachel auf der Startseite.</p>${L.map(a => `<div class="li"><span class="sp">${esc(a.name)}</span><button type="button" class="btn sm" data-act="gfauf" data-id="${esc(a.id)}">Wieder führen</button></div>`).join('')}</details>`); };
  try{ if(S.view === 'konten'){ setTimeout(los, 0); setTimeout(los, 90); } }catch(e){} return r; })(render);
addEventListener('click', e => { const b = e.target.closest?.('[data-act="gfauf"]'); if(!b || !D || S.locked) return; e.preventDefault(); e.stopImmediatePropagation(); const a = D.accounts.find(x => x.id === b.dataset.id); if(!a) return; delete a.archived; a.vornAus = true; GG.sig = null; calc(); save(); render(); toastMsg(`«${a.name}» wird wieder geführt.`); }, true);
// Kachel aus, Betrag aber noch in «Verfügbar»: darauf hinweisen
addEventListener('change', e => { if(!['kdvorn', 'kdav'].includes(e.target.id)) return; const v = $('#kdvorn'), k = $('#kdav'); $('#gfhin')?.remove(); if(v && k && !v.checked && k.checked) v.closest('label').insertAdjacentHTML('afterend', '<p class="small muted" id="gfhin">Der Betrag steckt weiterhin in «Verfügbar». Schalte auch das aus, wenn du ihn nicht zum Ausgeben sehen willst.</p>'); });
