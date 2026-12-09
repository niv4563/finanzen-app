/* =====================================================================
   1.90.0  GELDFLUSS: DRÄHTE AN ALLEN VIER SEITEN
   Jeder Draht geht an der Seite raus, die zum Ziel zeigt, und an der Seite rein,
   die zur Quelle zeigt – oben, rechts, unten oder links. Regel: Eine Seite eines
   Kästchens ist entweder Eingang oder Ausgang, nie beides. Beim Verbinden gilt die
   Seite, an deren Punkt man zieht, und die Seite des Ziels, nahe der man loslässt.
   ===================================================================== */
var FLS = {t:[0,-1], r:[1,0], b:[0,1], l:[-1,0]}, FLS_N = {t:'oben', r:'rechts', b:'unten', l:'links'};
var flRectN = n => ({id:n.id, x:n.x, y:n.y, w:FL_W, h:flHt(n)});
var flRectB = b => ({id:'box:'+b.id, x:b.x, y:b.y, w:FB_W, h:S.flH['box:'+b.id] || 190});
// Wie gut zeigt jede Seite von a zu b? (waagrecht bevorzugt: Spalten-Anordnung)
function flFace(a, b){
  const gx = b.x > a.x+a.w ? b.x-(a.x+a.w) : a.x > b.x+b.w ? -(a.x-(b.x+b.w)) : 0;
  const gy = b.y > a.y+a.h ? b.y-(a.y+a.h) : a.y > b.y+b.h ? -(a.y-(b.y+b.h)) : 0;
  let x = gx, y = gy*0.3;
  if(!x && !y){ x = (b.x+b.w/2)-(a.x+a.w/2); y = (b.y+b.h/2)-(a.y+a.h/2); }
  const L = Math.hypot(x, y) || 1; return {t:-y/L, r:x/L, b:y/L, l:-x/L};
}
var flBest = o => Object.keys(o).reduce((a, k)=> o[k] > o[a] ? k : a, 't');
// W: [{f:rect, t:rect, fs?, ts?}] → setzt w.so / w.si (Seiten) und w.p1 / w.p2 (Punkte)
function flSidePlan(W){
  const role = {}, R = id => role[id] ??= {}, V = {}, Vt = id => V[id] ??= {t:{i:0,o:0}, r:{i:0,o:0}, b:{i:0,o:0}, l:{i:0,o:0}}, hasO = {}, hasI = {};
  W.forEach(w=>{ w.so = w.si = null; w.sf = flFace(w.f, w.t); w.st = flFace(w.t, w.f); hasO[w.f.id] = 1; hasI[w.t.id] = 1; });
  // 1. selbst festgelegte Seiten zuerst
  W.forEach(w=>{ if(w.fs && FLS[w.fs] && R(w.f.id)[w.fs]!=='in'){ R(w.f.id)[w.fs] = 'out'; w.so = w.fs; }
    if(w.ts && FLS[w.ts] && R(w.t.id)[w.ts]!=='out'){ R(w.t.id)[w.ts] = 'in'; w.si = w.ts; } });
  // 2. Stimmen: welche Seite will jeder Draht?
  W.forEach(w=>{ if(!w.so) Vt(w.f.id)[flBest(w.sf)].o++; if(!w.si) Vt(w.t.id)[flBest(w.st)].i++; });
  for(const id in V){ const r = R(id);
    for(const s in FLS){ if(r[s]) continue; const v = V[id][s]; if(v.o > v.i) r[s] = 'out'; else if(v.i > v.o) r[s] = 'in'; }
    const sides = Object.keys(FLS);
    if(hasO[id] && sides.every(s=>r[s]==='in')){ const s = sides.reduce((a,k)=>V[id][k].i < V[id][a].i ? k : a, 't'); r[s] = null; }
    if(hasI[id] && sides.every(s=>r[s]==='out')){ const s = sides.reduce((a,k)=>V[id][k].o < V[id][a].o ? k : a, 't'); r[s] = null; } }
  // 3. jeder Draht nimmt das beste erlaubte Seitenpaar
  W.slice().sort((a,b)=>(!!b.fs + !!b.ts) - (!!a.fs + !!a.ts)).forEach(w=>{
    const rf = R(w.f.id), rt = R(w.t.id); let best = null;
    for(const so of (w.so ? [w.so] : Object.keys(FLS))){ if(rf[so]==='in') continue;
      for(const si of (w.si ? [w.si] : Object.keys(FLS))){ if(rt[si]==='out') continue;
        const c = (1 - w.sf[so]) + (1 - w.st[si]); if(!best || c < best.c) best = {so, si, c}; } }
    if(!best) best = {so: w.so || flBest(w.sf), si: w.si || flBest(w.st)};
    w.so = best.so; w.si = best.si; if(!rf[w.so]) rf[w.so] = 'out'; if(!rt[w.si]) rt[w.si] = 'in'; });
  // 4. Punkte auf jeder Seite verteilen, nach Lage des anderen Endes sortiert
  const slots = {};
  W.forEach(w=>{ (slots[w.f.id+w.so] ??= {r:w.f, s:w.so, a:[]}).a.push({w, end:'p1', o:w.t}); (slots[w.t.id+w.si] ??= {r:w.t, s:w.si, a:[]}).a.push({w, end:'p2', o:w.f}); });
  for(const g of Object.values(slots)){ const {r, s, a} = g, hz = s==='t' || s==='b';
    a.sort((p, q)=> hz ? (p.o.x+p.o.w/2) - (q.o.x+q.o.w/2) : (p.o.y+p.o.h/2) - (q.o.y+q.o.h/2));
    a.forEach((x, i)=>{ const k = (i+1)/(a.length+1);
      x.w[x.end] = hz ? {x: r.x + 22 + (r.w-44)*k, y: s==='t' ? r.y : r.y + r.h} : {x: s==='l' ? r.x : r.x + r.w, y: r.y + 20 + Math.max(8, r.h-36)*k}; }); }
  return W;
}
function flCurve(w){
  const {p1, p2} = w, n1 = FLS[w.so], n2 = FLS[w.si], k = Math.max(40, Math.min(220, Math.hypot(p2.x-p1.x, p2.y-p1.y)*0.45));
  const c1 = [p1.x + n1[0]*k, p1.y + n1[1]*k], c2 = [p2.x + n2[0]*k, p2.y + n2[1]*k];
  return {d:`M${p1.x},${p1.y} C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2.x},${p2.y}`, mx:(p1.x + 3*c1[0] + 3*c2[0] + p2.x)/8, my:(p1.y + 3*c1[1] + 3*c2[1] + p2.y)/8};
}
// Alle gezeichneten Drähte neu führen (normale Drähte, Sammeldrähte in Boxen, Box → Posten)
flWires = (prev => function(P, Fx){ let h = prev(P, Fx);
  try{
    const parts = h.split('</g>'), W = [], boxes = {}, NS = FL().nodes.filter(n=>!fbHidden(n.id)); fbList().forEach(b=>boxes[b.id] = b);
    const near = (x, y, side) => NS.find(n=>{ const r = flRectN(n); return side==='r' ? Math.abs(r.x+r.w-x)<1 && y>=r.y-1 && y<=r.y+r.h+1 : Math.abs(r.x-x)<1 && y>=r.y-1 && y<=r.y+r.h+1; });
    parts.forEach((ch, i)=>{ const tag = /<g class="fw[^>]*>/.exec(ch); if(!tag) return; const g = tag[0], at = k => (new RegExp(`data-${k}="([^"]+)"`).exec(g)||[])[1];
      const eid = at('e'), bid = at('b') || (/fwsub/.test(g) ? fbList().find(b=>{ const m = /d="M([\d.\-]+),([\d.\-]+)/.exec(ch); return m && Math.abs(+m[1]-(b.x+FB_W))<1 && Math.abs(+m[2]-(b.y+46))<1; })?.id : null);
      const dm = /d="M([\d.\-]+),([\d.\-]+) C[^"]* ([\d.\-]+),([\d.\-]+)"/.exec(ch);
      const fid = bid && !/fwsub/.test(g) && dm ? near(+dm[1], +dm[2], 'r')?.id : null, tid = bid && /fwsub/.test(g) && dm ? near(+dm[3], +dm[4], 'l')?.id : null;
      if(eid){ const e = flE(eid), f = e && flN(e.f), t = e && flN(e.t); if(f && t) W.push({i, f:flRectN(f), t:flRectN(t), fs:e.fs, ts:e.ts, col:flCol(f)}); }
      else if(bid && fid && boxes[bid]){ const f = flN(fid); if(f) W.push({i, f:flRectN(f), t:flRectB(boxes[bid]), col:flCol(f)}); }
      else if(bid && tid && boxes[bid]){ const t = flN(tid); if(t) W.push({i, f:flRectB(boxes[bid]), t:flRectN(t), sub:1}); } });
    for(let i=0;i<parts.length;i++) parts[i] = parts[i].replace(/<circle class="fwdot[^>]*\/>/g, '');
    flSidePlan(W.filter(w=>w.f.id!==w.t.id));
    const dots = [];
    W.forEach(w=>{ if(!w.p1 || !w.p2) return; const c = flCurve(w);
      parts[w.i] = parts[w.i].replace(/ d="[^"]*"/g, ` d="${c.d}"`).replace(/<foreignObject x="[^"]*" y="[^"]*"/, `<foreignObject x="${c.mx-70}" y="${c.my-19}"`);
      if(!w.sub){ dots.push(`<circle class="fwdot" cx="${w.p1.x}" cy="${w.p1.y}" r="4.5" style="fill:${w.col}"/>`, `<circle class="fwdot fwin" cx="${w.p2.x}" cy="${w.p2.y}" r="4.5" style="stroke:${w.col}"/>`); } });
    h = parts.join('</g>') + dots.join('');
  }catch(e){}
  return h; })(flWires);

/* ---------- Verbinden: an einem der vier Punkte ziehen, nahe einer Seite loslassen ---------- */
flNodeHtml = (prev => function(n){ let h = prev.apply(this, arguments); if(!h || n.t==='exp') return h;
  return h.replace('<span class="fpin out" data-pin="out"', ['t','b','l'].map(s=>`<span class="fpin out fps-${s}" data-pin="out" data-side="${s}" title="Ziehen, um zu verbinden – Draht beginnt ${FLS_N[s]}"></span>`).join('') + '<span class="fpin out fps-r" data-pin="out" data-side="r"'); })(flNodeHtml);
document.addEventListener('pointerdown', ev=>{ if(typeof flDrag==='undefined' || flDrag?.k!=='link') return;
  const pin = ev.target.closest?.('[data-pin="out"][data-side]'), n = flN(flDrag.from); if(!pin || !n) return;
  const s = pin.dataset.side, r = flRectN(n); flDrag.fs = s;
  flDrag.x1 = s==='l' ? r.x : s==='r' ? r.x + r.w : r.x + r.w/2; flDrag.y1 = s==='t' ? r.y : s==='b' ? r.y + r.h : r.y + r.h/2; });
document.addEventListener('pointerup', ev=>{ if(typeof flDrag==='undefined' || flDrag?.k!=='link' || !$('#flc')) return;
  const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.fnode'), t = el && flN(el.dataset.n); if(!t) return;
  const p = flWorld(ev), r = flRectN(t), d = {t:Math.abs(p.y-r.y), b:Math.abs(r.y+r.h-p.y), l:Math.abs(p.x-r.x), r:Math.abs(r.x+r.w-p.x)};
  S._flNew = {f:flDrag.from, t:t.id, fs:flDrag.fs || null, ts:Object.keys(d).reduce((a,k)=>d[k] < d[a] ? k : a, 't'), n:FL().edges.length}; }, true);
flSync = (prev => function(){ const x = S._flNew;
  if(x){ S._flNew = null; const e = FL().edges.length > x.n ? FL().edges[FL().edges.length-1] : null;
    if(e && e.f===x.f && e.t===x.t){ if(x.fs) e.fs = x.fs; if(x.ts) e.ts = x.ts; } }
  return prev.apply(this, arguments); })(flSync);

/* ---------- Draht-Fenster: Seiten selbst wählen ---------- */
flEdgeDialog = (prev => function(eid){ prev.apply(this, arguments); const e = flE(eid); if(!e || !flCanEdit()) return;
  const ac = document.querySelector('#dlgbody .acts'); if(!ac) return;
  const opt = v => `<option value="">automatisch</option>${Object.keys(FLS).map(s=>`<option value="${s}" ${v===s?'selected':''}>${FLS_N[s]}</option>`).join('')}`;
  ac.insertAdjacentHTML('beforebegin', `<div class="row flsides" style="gap:8px;flex-wrap:wrap"><label class="f sp">Geht raus bei ${esc(flName(flN(e.f)))}<select id="flfs">${opt(e.fs)}</select></label><label class="f sp">Geht rein bei ${esc(flName(flN(e.t)))}<select id="flts">${opt(e.ts)}</select></label></div>
    <p class="small muted" style="margin:-4px 0 8px">Eine Seite eines Kästchens ist entweder Eingang oder Ausgang. Ist die gewählte Seite schon andersherum belegt, nimmt der Draht die nächste passende Seite.</p>`);
  const d = $('#dlg'), old = d.onclick;
  d.onclick = ev => { if(ev.target.closest('[data-dlg="ok"]')){ const fs = $('#flfs')?.value, ts = $('#flts')?.value;
      if(fs) e.fs = fs; else delete e.fs; if(ts) e.ts = ts; else delete e.ts; }
    return old.call(d, ev); };
})(flEdgeDialog);

/* ---------- Hilfe, Höhe der Sammelboxen ---------- */
vGeldfluss = (prev => function(){ return prev().replace('vom Punkt rechts zum Punkt links eines anderen Kästchens ziehen = verbinden', 'Kästchen berühren und an einem der vier Punkte zum Ziel ziehen = verbinden (nahe der Seite loslassen, wo der Draht hinein soll)'); })(vGeldfluss);
CUSTOM_V.geldfluss = vGeldfluss;
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(S.view==='geldfluss' && !NATIVE){ let ch = false;
      document.querySelectorAll('#flw .fbox[data-b]').forEach(el=>{ const k = 'box:'+el.dataset.b, h = el.offsetHeight; if(h && Math.abs((S.flH[k]||0) - h) > 1){ S.flH[k] = h; ch = true; } });
      if(ch){ const svg = $('#flw svg.fls'), ym = flYm(), P = flPlan(ym), Fx = flEff(ym, P); if(svg) svg.innerHTML = flWires(P, Fx); } } }catch(e){}
  return r; })(render);
