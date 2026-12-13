/* ---------- Geldfluss: Wie das Geld nach einer Ausgabe weiterfliesst ----------
   Bisher waren Ausgaben-Kästchen immer das Ende («Ausgaben sind immer das Ende»).
   Neu darf von einem Ausgaben-Kästchen ein Draht zu weiteren Ausgaben-Kästchen gehen – z. B.
   Miete → Hypothek und Miete → Nebenkosten. Das Ziel kann eine Kategorie aus «Planen» oder ein
   eigenes Kästchen sein; der Betrag folgt dem Budget des Ziels («Deckt das Budget») oder ist fest.
   • Nur Anzeige: Ein Weiterfluss an ein Kästchen ohne eigenes Budget (z. B. eigenes Kästchen oder
     Kategorie mit Budget 0) zählt im Total «in Ausgaben» nicht nochmals – das Geld ist schon beim
     ersten Kästchen ausgegeben. Hat das Ziel ein eigenes Budget in «Planen», zählt es wie das Budget.
     Budget und Planen ändern sich dadurch nicht.
   • Neuer Weiterfluss-Draht: «Deckt das Budget», wenn das Ziel ein Budget hat, sonst fester Betrag
     (Betrag im Draht-Fenster eintragen).
   • Das Kästchen zeigt «fliesst weiter CHF … · bleibt CHF …» bzw. «… mehr weiter als rein».
   • Keine Schleifen; Einkommen und Konten sind als Ziel eines Weiterflusses nicht möglich. */
var flIsWf = e => { const f = flN(e.f), t = flN(e.t); return !!(f && t && f.t === 'exp' && t.t === 'exp'); };
flCanLink = (prev => function(a, b){
  const A = flN(a), B = flN(b);
  if(!A || !B || A.t !== 'exp') return prev.apply(this, arguments);
  if(a === b) return 'Ein Kästchen kann nicht mit sich selbst verbunden werden.';
  if(B.t !== 'exp') return 'Von einer Ausgabe fliesst Geld nur an weitere Ausgaben weiter.';
  if(FL().edges.some(e => e.f === a && e.t === b)) return 'Diese Verbindung gibt es schon.';
  const seen = new Set(), st = [b]; while(st.length){ const x = st.pop(); if(x === a) return 'Das ergäbe einen Kreis – Geld würde im Kreis fliessen.'; if(seen.has(x)) continue; seen.add(x); flOut(x).forEach(e => st.push(e.t)); }
  return '';
})(flCanLink);
// Total «in Ausgaben»: Weiterfluss nicht doppelt zählen
flSum = (prev => function(ym, P){ const r = prev.apply(this, arguments);
  r.toExp -= FL().edges.filter(e => flIsWf(e) && (P.N[e.t]?.need || 0) < 0.5).reduce((a, e) => a + (P.E[e.id] || 0), 0); return r; })(flSum);
// Neuer Weiterfluss-Draht: Ziel ohne Budget → fester Betrag statt «Deckt das Budget» (sonst stünde 0)
flSync = (prev => function(){ try{ const ym = flYm();
  for(const e of FL().edges) if(flIsWf(e) && !e.wf){ e.wf = 1; const t = flN(e.t); if(e.mode === 'deckt' && flBud(flExpCats(t), ym) < 0.5 && !(+e.a)){ e.mode = 'fix'; e.a = 0; } } }catch(err){ console.warn(err); }
  return prev.apply(this, arguments); })(flSync);
// Ausgaben-Kästchen: Ausgang zum Weiterziehen und Angabe, was weiterfliesst
flNodeHtml = (prev => function(n, P){ let h = prev.apply(this, arguments);
  if(n.t !== 'exp') return h;
  const outs = flOut(n.id), v = P.N[n.id] || {in: 0, out: 0, need: 0};
  const wfIn = flIn(n.id).filter(flIsWf);
  if(wfIn.length && (v.need || 0) < 0.5){ const amt = wfIn.reduce((a, e) => a + (P.E[e.id] || 0), 0), from = [...new Set(wfIn.map(e => flName(flN(e.f))))].join(', ');
    h = h.replace(/<div class="fnv"><b>CHF [^<]*<\/b><span>Budget[^<]*<\/span><\/div>/, `<div class="fnv"><b>CHF ${chf0(amt)}</b><span>fliesst von ${esc(from)} weiter</span></div>`); }
  if(outs.length){ const got = Math.max(v.need || 0, v.in || 0), d = got - v.out;
    const line = `<div class="fnv2 fwf">↳ fliesst weiter CHF ${chf0(v.out)}${d > 1 ? ` · bleibt CHF ${chf0(d)}` : d < -1 ? ` · <span class="neg">CHF ${chf0(-d)} mehr weiter als rein</span>` : ''}</div>`;
    const i = h.lastIndexOf('</div>'); h = h.slice(0, i) + line + h.slice(i); }
  if(!h.includes('data-pin="out"')){ const i = h.lastIndexOf('</div>'); h = h.slice(0, i) + `<span class="fpin out" data-pin="out" title="${flCanEdit() ? 'Ziehen, um zu zeigen, wohin das Geld weiterfliesst' : 'Ausgang'}"></span>` + h.slice(i); }
  return h; })(flNodeHtml);
// Sammelbox: Weiterfluss innerhalb derselben Box nicht doppelt zusammenzählen (fbIn kommt aus einer späteren Datei → beim ersten Zeichnen umhüllen)
render = (prev => function(){
  try{ if(typeof fbIn === 'function' && !fbIn._wf){ const o = fbIn;
    fbIn = (nid, P) => { const n = flN(nid), wf = flIn(nid).filter(flIsWf);
      if(n && wf.length && (+P.N?.[nid]?.need || 0) < 0.5 && typeof fbList === 'function'){ const box = fbList().find(b => b.m.includes(nid));
        if(box && wf.every(e => box.m.includes(e.f))) return 0; }
      return o(nid, P); };
    fbIn._wf = 1; } }catch(e){ console.warn(e); }
  return prev.apply(this, arguments); })(render);
