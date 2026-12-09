/* =====================================================================
   99zzzzzzzz. VERSION 1.88.0 – GELDFLUSS: SAMMELBOXEN
   • Eine Sammelbox fasst mehrere Ausgaben-Kästchen und Empfänger unter einem eigenen Namen
     zusammen, z. B. «Wohnen» oder «Fixkosten». Nur zur Übersicht: Budget, Drähte und geplante
     Überträge bleiben genau gleich.
   • Statt vieler Drähte führt von jedem Konto ein einziger Draht in die Box – mit der Summe.
     Zugeklappt stehen die Posten als Liste in der Box, aufgeklappt fliesst es fiktiv durch die Box
     weiter zu den einzelnen Kästchen.
   • Die Box zeigt, was jeden Monat regelmässig rausgeht und was nur in einzelnen Monaten
     (z. B. Säule 3a im Dezember) – inklusive Daueraufträge.
   • «Sammelboxen aus Gruppen» legt mit einem Tipp für jede Ausgaben-Gruppe eine Box an.
   ===================================================================== */
var FB_W = 240;
var fbList = () => (FL().boxes ??= []);
var fbOf = nid => fbList().find(b=>b.m.includes(nid));
var fbHidden = nid => { const b = fbOf(nid); return !!b && !b.open; };
var fbOk = n => !!n && n.t==='exp';                       // Ausgaben-Kästchen und Empfänger
// Was fliesst diesen Monat in ein Kästchen?
var fbIn = (nid, P) => { const v = flIn(nid).reduce((a,e)=>a+(+P.E[e.id]||0),0); return v > 0.005 ? v : (+P.N?.[nid]?.need || 0); };
// Regelmässigkeit über die 12 Monate des Jahres
function fbStats(ym){
  const key = ym.slice(0,4)+'|'+FL().edges.length+'|'+FL().nodes.length+'|'+JSON.stringify(fbList().map(b=>b.m))+'|'+(D._rev||0)+'|'+Object.keys(D.plan||{}).length;
  if(S._fbStat?.key===key) return S._fbStat.v;
  const y = ym.slice(0,4), ms = Array.from({length:12},(_,i)=>y+'-'+String(i+1).padStart(2,'0')), Ps = ms.map(m=>{ try{ return flPlan(m); }catch(e){ return null; } });
  const out = {};
  for(const b of fbList()) for(const id of b.m){ const n = flN(id); if(!n) continue;
    const vals = Ps.map(P=>P ? r2(fbIn(id, P)) : 0), on = vals.filter(v=>v>0.5), mo = ms.filter((m,i)=>vals[i]>0.5);
    const cats = (()=>{ try{ return flExpCats(n); }catch(e){ return []; } })();
    const dauer = (D.plans||[]).some(p=>p.type!=='tr' && p.type!=='in' && !p.flow && (cats.includes(p.cat) || (p.name && bkNorm(p.name).includes(bkNorm(flName(n)).split(' ')[0]||'#'))));
    const reg = on.length>=11, same = reg && Math.max(...on) <= Math.min(...on)*1.15 + 1;
    out[id] = {reg, same, dauer, mo, avg: r2(on.reduce((a,b)=>a+b,0)/12)}; }
  S._fbStat = {key, v:out}; return out;
}
var fbMonTxt = mo => mo.length ? mo.map(m=>MS[+m.slice(5)-1]).join(', ') : '';
function fbBoxHtml(b, P, st){
  const mem = b.m.map(flN).filter(Boolean), tot = r2(mem.reduce((a,n)=>a+fbIn(n.id, P),0));
  const regSum = r2(mem.filter(n=>st[n.id]?.reg).reduce((a,n)=>a+fbIn(n.id, P),0)), unreg = mem.filter(n=>!st[n.id]?.reg);
  const yr = r2(mem.reduce((a,n)=>a+(st[n.id]?.avg||0)*12,0));
  const badge = n => { const s = st[n.id] || {}; return s.reg ? `<em class="fbreg">↻ jeden Monat${s.same?'':' · schwankt'}${s.dauer?' · Dauerauftrag':''}</em>` : `<em class="fbirr">${(s.mo||[]).length ? 'nur '+esc(fbMonTxt(s.mo)) : 'derzeit kein Betrag'}${s.dauer?' · Dauerauftrag':''}</em>`; };
  const list = mem.slice().sort((a,c)=>(+!!st[a.id]?.reg < +!!st[c.id]?.reg) - (+!!st[a.id]?.reg > +!!st[c.id]?.reg) || fbIn(c.id,P) - fbIn(a.id,P))
    .map(n=>`<button class="fbi" data-act="flnode" data-n="${n.id}"><span class="sp"><span class="fbn">${esc(flName(n))}</span>${badge(n)}</span><b>${chf0(fbIn(n.id, P))}</b></button>`).join('');
  return `<div class="fbox ${b.open?'open':''}" data-b="${b.id}" style="left:${b.x}px;top:${b.y}px;--nc:${b.c||'#7a6ff0'}">
    <span class="fpin" title="Eingang"></span>
    <div class="fbh" data-bdrag="${b.id}" title="Ziehen = verschieben"><span class="fnk">Sammelbox · ${mem.length} Posten</span><button class="fnb" data-act="flbox" data-b="${b.id}" aria-label="${esc(b.name)} bearbeiten">⋯</button></div>
    <div class="fnn">${esc(b.name)}</div>
    <div class="fnv"><b>CHF ${chf0(tot)}</b><span>im ${ymLabel(flYm())}</span></div>
    <div class="fbsum"><span>↻ regelmässig <b>CHF ${chf0(regSum)}</b> / Mt.</span>${unreg.length?`<span>einzelne Monate: ${unreg.length} Posten</span>`:''}<span>pro Jahr ca. <b>CHF ${chf0(yr)}</b></span></div>
    ${b.open ? '' : `<div class="fblist">${list}</div>`}
    <button class="fbtog" data-act="flboxtog" data-b="${b.id}">${b.open ? 'Zuklappen – Posten in der Box zeigen' : 'Aufklappen – Kästchen einzeln zeigen'}</button>
    ${b.open ? '<span class="fpin out" title="Ausgang"></span>' : ''}</div>`;
}
// Kästchen in einer zugeklappten Box nicht zeichnen
flNodeHtml = (prev => function(n){ if(fbList().length && fbHidden(n.id)) return ''; return prev.apply(this, arguments); })(flNodeHtml);
// Drähte: Einzeldrähte in die Box ersetzen durch einen Sammeldraht pro Quelle
flWires = (prev => function(P, Fx){ let h = prev(P, Fx); const B = fbList(); if(!B.length) return h;
  const F = FL(), drop = new Set(), agg = [];
  for(const b of B){ const mem = new Set(b.m), bySrc = {};
    for(const e of F.edges){ const f = flN(e.f), t = flN(e.t); if(!f || !t) continue;
      if(mem.has(e.t) && !mem.has(e.f)){ drop.add(e.id); (bySrc[e.f] ??= {f, v:0, n:0}); bySrc[e.f].v += +P.E[e.id]||0; bySrc[e.f].n++; }
      else if(mem.has(e.f) && !b.open) drop.add(e.id); }
    agg.push({b, srcs:Object.values(bySrc)}); }
  // entfernte Drähte samt ihren Ausgangspunkten
  const starts = new Set();
  h = h.split('</g>').map(ch=>{ const m = /data-e="([^"]+)"/.exec(ch); if(!m || !drop.has(m[1])) return ch;
    const d = /<path class="fwl[^"]*" d="M([\d.\-]+),([\d.\-]+)/.exec(ch); if(d) starts.add(d[1]+','+d[2]);
    const i = ch.indexOf('<g class="fw'); return i>=0 ? ch.slice(0,i) : ''; }).join('</g>').replace(/<\/g>(?=\s*<\/g>)/g,'');
  h = h.replace(/<circle class="fwdot"[^>]*cx="([\d.\-]+)" cy="([\d.\-]+)"[^>]*\/>/g, (all, x, y)=> starts.has(x+','+y) ? '' : all);
  const mx = Math.max(100, ...Object.values(P.E).map(v=>+v||0));
  for(const {b, srcs} of agg){ const bx = b.x, by = b.y + 46;
    srcs.forEach((s, i)=>{ const f = s.f, x1 = f.x + FL_W, y1 = f.y + Math.min(flHt(f)-20, 28 + 18*i), x2 = bx, y2 = by + Math.min(30, i*8);
      const k = Math.max(60, Math.min(220, Math.hypot(x2-x1, y2-y1)*0.45)), d = `M${x1},${y1} C${x1+k},${y1} ${x2-k},${y2} ${x2},${y2}`;
      const w = 1.6 + 7*Math.sqrt(s.v/mx), xm = (x1 + 3*(x1+k) + 3*(x2-k) + x2)/8, ym = (y1 + 3*y1 + 3*y2 + y2)/8;
      h += `<g class="fw fwbox" data-act="flbox" data-b="${b.id}"><path class="fwh" d="${d}"/><path class="fwl" d="${d}" style="stroke:${b.c||'#7a6ff0'};stroke-width:${w}"/><circle class="fwdot" cx="${x1}" cy="${y1}" r="4.5" style="fill:${flCol(f)}"/>
        <foreignObject x="${xm-70}" y="${ym-19}" width="140" height="38"><div class="fwt"><b>${chf0(s.v)}</b><span>${s.n} Posten · ${esc(b.name)}</span></div></foreignObject></g>`; });
    if(b.open) b.m.map(flN).filter(Boolean).forEach(t=>{ const x1 = bx + FB_W, y1 = b.y + 46, x2 = t.x, y2 = t.y + 46, k = Math.max(40, Math.abs(x2-x1)*0.45);
      h += `<g class="fw fwbox fwsub"><path class="fwl dash" d="M${x1},${y1} C${x1+k},${y1} ${x2-k},${y2} ${x2},${y2}" style="stroke:${b.c||'#7a6ff0'};stroke-width:1.4;opacity:.55"/></g>`; }); }
  return h; })(flWires);
// Box, Menü und Gruppenrahmen in die Seite
vGeldfluss = (prev => function(){ let h = prev(); if(NATIVE || !FL().nodes.length) return h;
  const F = FL(), ym = flYm(), P = flPlan(ym), st = fbStats(ym);
  fbList().forEach(b=>{ b.m = b.m.filter(id=>fbOk(flN(id))); });
  F.boxes = fbList().filter(b=>b.m.length);
  const t = document.createElement('template'); t.innerHTML = h; const R = t.content, w = R.querySelector('#flw');
  if(w) w.insertAdjacentHTML('beforeend', fbList().map(b=>fbBoxHtml(b, P, st)).join(''));
  // Gruppenrahmen, deren Kästchen alle in einer zugeklappten Box liegen, ausblenden
  R.querySelectorAll('#flw .fgrp').forEach(g=>{ const mem = F.nodes.filter(n=>n.g===g.dataset.g); if(mem.length && mem.every(n=>fbHidden(n.id))) g.remove(); });
  const mp = R.querySelector('.flmenu .flmp'); if(mp) mp.insertAdjacentHTML('beforeend', `<button class="flmi" data-act="flboxnew"><b>Sammelbox</b><span>mehrere Ausgaben unter einem Namen – weniger Drähte</span></button>`);
  const more = R.querySelectorAll('.flmenu .flmp')[1]; if(more) more.insertAdjacentHTML('afterbegin', `<button class="flmi" data-act="flboxauto"><b>Sammelboxen aus Gruppen</b><span>je Ausgaben-Gruppe eine Box, zugeklappt</span></button>${fbList().length?`<button class="flmi" data-act="flboxall" data-v="${fbList().every(b=>b.open)?0:1}"><b>${fbList().every(b=>b.open)?'Alle Sammelboxen zuklappen':'Alle Sammelboxen aufklappen'}</b><span>${fbList().length} Box${fbList().length>1?'en':''}</span></button>`:''}`);
  const lb = R.querySelector('.fllegb'); if(lb) lb.insertAdjacentHTML('beforeend', `<p class="small muted" style="margin:6px 0 0">Sammelbox: fasst Ausgaben unter einem Namen zusammen – nur zur Übersicht, am Budget ändert sich nichts. ↻ = geht jeden Monat raus.</p>`);
  return t.innerHTML; })(vGeldfluss);
CUSTOM_V.geldfluss = vGeldfluss;

/* ---------- Box anlegen / bearbeiten ---------- */
var FB_COL = ['#7a6ff0','#c4566a','#1aa39a','#d49b14','#3d7be0','#8e98a6'];
function fbDialog(bid){
  const F = FL(), b = bid ? fbList().find(x=>x.id===bid) : null;
  const cand = F.nodes.filter(fbOk).filter(n=>!fbOf(n.id) || fbOf(n.id)===b);
  const others = F.nodes.filter(fbOk).filter(n=>fbOf(n.id) && fbOf(n.id)!==b);
  const grp = n => (F.groups||[]).find(g=>g.id===n.g)?.n || 'Ohne Gruppe';
  const byG = {}; cand.forEach(n=>(byG[grp(n)] ??= []).push(n));
  const st = fbStats(flYm()), P = flPlan(flYm());
  dialog(`<h3>${b ? 'Sammelbox bearbeiten' : 'Neue Sammelbox'}</h3>
    <p class="small muted" style="margin-top:0">Fasst mehrere Ausgaben unter einem Namen zusammen. Statt vieler Drähte führt von jedem Konto ein Draht in die Box. Nur zur Übersicht – Budget und Überträge bleiben gleich.</p>
    <label class="f">Name<input id="fbn" value="${esc(b?.name||'')}" placeholder="z. B. Wohnen, Fixkosten, Abos"></label>
    <div class="f"><span>Farbe</span><div class="row" style="gap:6px">${FB_COL.map(c=>`<label style="display:inline-flex"><input type="radio" name="fbc" value="${c}" ${((b?.c)||FB_COL[0])===c?'checked':''} style="accent-color:${c}"><span style="width:18px;height:18px;border-radius:50%;background:${c};display:inline-block;margin-left:2px"></span></label>`).join('')}</div></div>
    <div class="f"><span>Was gehört dazu?</span>${Object.entries(byG).map(([g, ns])=>`<div class="small muted" style="margin:6px 0 2px"><b>${esc(g)}</b> <a class="link" data-fbg="${esc(g)}">alle</a></div>${ns.map(n=>{ const s = st[n.id];
      return `<label class="li acl small" data-g="${esc(g)}"><span class="sp">${esc(flName(n))} <span class="muted">· CHF ${chf0(fbIn(n.id, P))}${s ? (s.reg ? ' · ↻ jeden Monat' : s.mo.length ? ` · nur ${esc(fbMonTxt(s.mo))}` : ' · derzeit kein Betrag') : ''}</span></span><input type="checkbox" class="sw fbm" value="${n.id}" ${b?.m.includes(n.id)?'checked':''}></label>`; }).join('')}`).join('') || '<p class="small muted">Keine Ausgaben-Kästchen frei.</p>'}
    ${others.length?`<p class="small muted">Schon in einer anderen Box: ${esc(others.map(flName).join(', '))}</p>`:''}</div>
    <label class="li acl small"><span class="sp">Zugeklappt – Posten als Liste in der Box, Kästchen ausgeblendet</span><input type="checkbox" class="sw" id="fbz" ${b ? (b.open?'':'checked') : 'checked'}></label>
    <div class="acts" style="flex-wrap:wrap">${b?'<button class="btn danger" data-dlg="del">Box auflösen</button>':''}<button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">${b?'Speichern':'Anlegen'}</button></div>`,
  k=>{ if(k==='del'){ F.boxes = fbList().filter(x=>x!==b); save(); render(); toastMsg('Sammelbox aufgelöst – Kästchen und Drähte wieder einzeln'); return; }
    if(k!=='ok') return;
    const name = val('fbn').trim(), m = [...document.querySelectorAll('.fbm:checked')].map(x=>x.value);
    if(!name){ $('#fbn').style.borderColor = 'var(--bad)'; $('#fbn').focus(); return false; }
    if(m.length < 2){ toastMsg('Wähle mindestens zwei Posten'); return false; }
    const c = document.querySelector('input[name="fbc"]:checked')?.value || FB_COL[0], open = !$('#fbz').checked;
    if(b) Object.assign(b, {name, m, c, open});
    else { const ns = m.map(flN); fbList().push({id:'b'+uid(), name, m, c, open, x:Math.min(...ns.map(n=>n.x)), y:Math.min(...ns.map(n=>n.y))}); }
    S._fbStat = null; save(); render(); toastMsg(b ? 'Sammelbox gespeichert' : `Sammelbox «${name}» angelegt`); });
  document.querySelectorAll('#dlg [data-fbg]').forEach(a=>a.addEventListener('click', ()=>{ const boxes = [...document.querySelectorAll(`#dlg label[data-g="${CSS.escape(a.dataset.fbg)}"] .fbm`)], on = !boxes.every(x=>x.checked); boxes.forEach(x=>x.checked = on); }));
}
// je Ausgaben-Gruppe eine Box
function fbAuto(){
  const F = FL(); let n = 0;
  for(const g of F.groups||[]){ const mem = F.nodes.filter(x=>x.g===g.id && fbOk(x) && !fbOf(x.id)); if(mem.length < 3) continue;
    fbList().push({id:'b'+uid(), name:g.n, m:mem.map(x=>x.id), c:g.c || FB_COL[n % FB_COL.length], open:false, x:Math.min(...mem.map(x=>x.x)), y:Math.min(...mem.map(x=>x.y))}); n++; }
  if(!n){ const mem = F.nodes.filter(x=>fbOk(x) && !fbOf(x.id)); if(mem.length >= 3){ fbList().push({id:'b'+uid(), name:'Ausgaben', m:mem.map(x=>x.id), c:FB_COL[0], open:false, x:Math.min(...mem.map(x=>x.x)), y:Math.min(...mem.map(x=>x.y))}); n++; } }
  S._fbStat = null; save(); render(); toastMsg(n ? `${n} Sammelbox${n>1?'en':''} angelegt – antippen ⋯ zum Umbenennen` : 'Keine Gruppe mit mindestens 3 Ausgaben gefunden');
}
document.addEventListener('click', ev=>{ const a = ev.target.closest('[data-act="flbox"],[data-act="flboxtog"],[data-act="flboxnew"],[data-act="flboxauto"],[data-act="flboxall"]'); if(!a || !D) return;
  ev.stopPropagation(); ev.preventDefault(); a.closest('details.flmenu')?.removeAttribute('open');
  const act = a.dataset.act, b = fbList().find(x=>x.id===a.dataset.b);
  if(act==='flboxnew') return fbDialog(null);
  if(act==='flboxauto') return fbAuto();
  if(act==='flboxall'){ fbList().forEach(x=>x.open = a.dataset.v==='1'); save(); return render(); }
  if(!b) return;
  if(act==='flboxtog'){ b.open = !b.open; save(); return render(); }
  fbDialog(b.id); }, true);
// Box am Kopf verschieben (ohne die Fläche mitzuziehen)
var fbDrag = null;
document.addEventListener('pointerdown', ev=>{ if(S.view!=='geldfluss' || ev.button!==0) return; const box = ev.target.closest?.('#flw .fbox'); if(!box) return;
  ev.stopPropagation(); if(ev.target.closest('button,a,input') || !flCanEdit()) return;
  const hd = ev.target.closest('[data-bdrag]'); if(!hd) return; const b = fbList().find(x=>x.id===box.dataset.b); if(!b) return;
  const p = flWorld(ev); fbDrag = {b, el:box, dx:p.x-b.x, dy:p.y-b.y, moved:false, P:flPlan(flYm())}; fbDrag.Fx = flEff(flYm(), fbDrag.P);
  $('#flc')?.setPointerCapture?.(ev.pointerId); ev.preventDefault(); }, true);
document.addEventListener('pointermove', ev=>{ if(!fbDrag) return; const p = flWorld(ev);
  fbDrag.b.x = Math.round(p.x - fbDrag.dx); fbDrag.b.y = Math.round(p.y - fbDrag.dy); fbDrag.moved = true;
  fbDrag.el.style.left = fbDrag.b.x+'px'; fbDrag.el.style.top = fbDrag.b.y+'px'; const svg = $('#flw svg.fls'); if(svg) svg.innerHTML = flWires(fbDrag.P, fbDrag.Fx); }, true);
document.addEventListener('pointerup', ()=>{ if(!fbDrag) return; const d = fbDrag; fbDrag = null; if(d.moved) save(); }, true);
// Budget-Kategorien, die im Geldfluss fehlen, gut sichtbar (z. B. Internet & TV nach einem Excel-Import)
vGeldfluss = (prev => function(){ let h = prev(); if(NATIVE || !FL().nodes.length) return h;
  try{ const seen = new Set(), miss = [TODAY, flYm()].flatMap(ym=>flCoverage(ym).miss).filter(m=>m.k==='cat' && !seen.has(m.c) && seen.add(m.c));
    if(miss.length){ const t = miss.slice(0,6).map(m=>`<b>${esc(m.t)}</b>${m.v?` CHF ${chf0(m.v)}`:''}`).join(' · ');
      const card = `<div class="card flmiss" style="border-left:4px solid var(--warn);padding:10px 14px"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span class="sp small">Im Budget, aber nicht im Geldfluss: ${t}${miss.length>6?` · und ${miss.length-6} weitere`:''}</span><button class="btn sm pri" data-act="flcov">Ergänzen</button></div></div>`;
      const i = h.indexOf('<div class="flc" id="flc">'); h = i>0 ? h.slice(0,i) + card + h.slice(i) : card + h; } }catch(e){ console.warn(e); }
  return h; })(vGeldfluss);
CUSTOM_V.geldfluss = vGeldfluss;

// Boxen nicht übereinander: in derselben Spalte nach unten schieben
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(S.view==='geldfluss' && !NATIVE && fbList().length && !fbDrag){ const els = [...document.querySelectorAll('#flw .fbox')]; let ch = false;
      const R = els.map(el=>({el, b:fbList().find(x=>x.id===el.dataset.b), h:el.offsetHeight})).filter(x=>x.b).sort((a,c)=>a.b.y - c.b.y);
      for(let i=0;i<R.length;i++) for(let j=0;j<i;j++){ const A = R[j], B = R[i];
        if(Math.abs(A.b.x - B.b.x) < FB_W && B.b.y < A.b.y + A.h + 20){ B.b.y = A.b.y + A.h + 24; B.el.style.top = B.b.y+'px'; ch = true; } }
      if(ch){ save(); const svg = $('#flw svg.fls'), P = flPlan(flYm()); if(svg) svg.innerHTML = flWires(P, flEff(flYm(), P)); } } }catch(e){ console.warn(e); }
  return r; })(render);
