/* =====================================================================
   1.95.0  GELDFLUSS: RECHTSKLICK, TRENNEN, ART SELBST BESTIMMEN, SAMMELBOX FREI
   - Rechtsklick (am Handy lange drücken) auf Draht, Kästchen, Sammelbox oder Fläche
     öffnet ein Menü: Betrag & Art, Weg hervorheben, Richtung umkehren, Quelle/Ziel
     ändern, Verbindung trennen. Ein angewählter Draht lässt sich mit Entf trennen,
     Strg+Z macht den letzten Schritt rückgängig.
   - Art selbst bestimmen: bei Konten die Kontoart (Konto, Sparkonto, Haushalt, Karte,
     Invest, Vorsorge); ein Budget-Kästchen wie «Säule 3a» lässt sich als echtes Konto
     führen – danach gehen Drähte an allen vier Seiten rein und raus.
   - Nichts mehr automatisch für Sparen und Anlagen: Für Spar- und Anlage-Kategorien legt
     die App keine Konto-Kästchen mehr selbst an; fehlende Ausgaben ergänzen ist abschaltbar.
   - Sammelbox: jedes Kästchen ausser Einkommen darf hinein (auch Konten), schon ab einem
     Posten; du bestimmst immer, was drin ist – auch bei automatischen Boxen bleibt deine
     Wahl. Posten ohne Betrag lassen sich ausblenden. Zugeklappt fliesst Geld aus einer Box
     auch weiter (z. B. Sparkonto → Säule 3a), von mehreren Quellen in eine Box sowieso.
   - Mehrere Zuflüsse: «Zufluss aufteilen» legt fest, wer wie viel beiträgt.
   - Drähte meiden andere Kästchen: Ein- und Ausgangsseite werden so gewählt, dass der
     Draht nicht durch fremde Kästchen läuft (z. B. Sparkonto → Säule 3a unter dem Depot).
   - Weg hervorheben (wie Sankey in anderen Finanz-Apps) und Vorschläge für sinnvolle
     Flüsse, die noch fehlen (zuerst sparen, Kreditkarte ganz begleichen, Säule 3a monatlich).
   ===================================================================== */
var fl15Undo = null;
function fl15Snap(label){ fl15Undo = {flow:JSON.stringify(FL()), label}; }
function fl15Done(msg){ try{ flSync(); }catch(e){} S._fbStat = null; save(); render(); if(msg) toastMsg(msg + (fl15Undo ? ' – Strg+Z macht es rückgängig' : '')); }
function fl15UndoRun(){ if(!fl15Undo) return; D.flow = JSON.parse(fl15Undo.flow); const l = fl15Undo.label; fl15Undo = null; fl15Done('Rückgängig: ' + l); }
var fl15Nm = id => { const n = flN(id); return n ? flName(n) : '?'; };

/* ---------- Sammelbox: alles ausser Einkommen, eigene Wahl bleibt ---------- */
fbOk = n => !!n && n.t!=='inc';
var fbOkAuto = n => !!n && n.t==='exp';
fbaSync = function(){
  const F = FL(); if(F.boxAuto === false || !F.nodes.length) return false;
  const by = F.boxBy || 'sec', before = JSON.stringify(fbList()), ids = new Set(F.nodes.map(n=>n.id));
  if(F.boxByOld && F.boxByOld!==by) F.boxes = fbList().filter(b=>!b.auto); F.boxByOld = by;
  F.boxEx = (F.boxEx||[]).filter(id=>ids.has(id));
  fbList().forEach(b=>{ if(b.auto) b.add = (b.add||[]).filter(id=>ids.has(id)); });
  const ex = new Set(F.boxEx), pinned = new Set([...fbList().filter(b=>!b.auto).flatMap(b=>b.m), ...fbList().filter(b=>b.auto).flatMap(b=>b.add||[])]), want = {};
  for(const n of F.nodes){ if(!fbOkAuto(n) || pinned.has(n.id) || ex.has(n.id)) continue; const k = fbaKey(n, by); if(!k) continue; (want[k[0]] ??= {n:k[1], c:k[2], m:[]}).m.push(n.id); }
  F.boxes = fbList().filter(b=>!b.auto || (b.add||[]).length || (want[b.ak]?.m.length||0) >= 2);
  for(const b of fbList().filter(x=>x.auto)){ const w = want[b.ak]; b.m = [...new Set([...(w && (w.m.length>=2 || (b.add||[]).length) ? w.m : []), ...(b.add||[])])];
    if(w){ if(b.name===b.an) b.name = w.n; b.an = w.n; } b.mm = JSON.stringify(b.m); }
  for(const [k, w] of Object.entries(want)){ if(w.m.length < 2 || fbList().some(x=>x.auto && x.ak===k)) continue; const mem = w.m.map(flN);
    fbList().push({id:'b'+uid(), auto:1, ak:k, name:w.n, an:w.n, c:w.c, m:w.m, mm:JSON.stringify(w.m), open:false, x:Math.min(...mem.map(x=>x.x)), y:Math.min(...mem.map(x=>x.y))}); }
  F.boxes = fbList().filter(b=>b.m.length);
  const changed = JSON.stringify(F.boxes)!==before; if(changed) S._fbStat = null; return changed;
};
// Kästchen in eine Box legen bzw. herausnehmen (auch bei automatischen Boxen bleibt das so)
function fl15SetBox(nid, bid){
  const F = FL(); F.boxEx ??= [];
  for(const b of fbList()){ if(b.id===bid) continue; if(b.m.includes(nid)){ b.m = b.m.filter(x=>x!==nid); if(b.auto){ b.add = (b.add||[]).filter(x=>x!==nid); if(!F.boxEx.includes(nid)) F.boxEx.push(nid); } } }
  if(bid){ const b = fbList().find(x=>x.id===bid); if(b){ if(!b.m.includes(nid)) b.m.push(nid); if(b.auto){ b.add ??= []; if(!b.add.includes(nid)) b.add.push(nid); } F.boxEx = F.boxEx.filter(x=>x!==nid); } }
  F.boxes = fbList().filter(b=>b.m.length);
}
fbDialog = function(bid){
  const F = FL(), b = bid ? fbList().find(x=>x.id===bid) : null, st = fbStats(flYm()), P = flPlan(flYm());
  const cand = F.nodes.filter(fbOk), grp = n => n.t==='acc' || n.t==='pot' ? 'Konten & Töpfe' : (F.groups||[]).find(g=>g.id===n.g)?.n || 'Ohne Gruppe';
  const byG = {}; cand.forEach(n=>(byG[grp(n)] ??= []).push(n));
  dialog(`<h3>${b ? 'Sammelbox bearbeiten' : 'Neue Sammelbox'}</h3>
    <p class="small muted" style="margin-top:0">Fasst Kästchen unter einem Namen zusammen – Ausgaben, Empfänger, aber auch Konten und Töpfe. Von jeder Quelle führt ein Draht in die Box, aus der Box fliesst es weiter. Nur zur Übersicht: Budget und Überträge bleiben gleich.${b?.auto ? ' Diese Box hält die App automatisch aktuell; was du hier an- oder abwählst, bleibt so.' : ''}</p>
    <label class="f">Name<input id="fbn" value="${esc(b?.name||'')}" placeholder="z. B. Wohnen, Fixkosten, Sparen & Vorsorge"></label>
    <div class="f"><span>Farbe</span><div class="row" style="gap:6px">${FB_COL.map(c=>`<label style="display:inline-flex"><input type="radio" name="fbc" value="${c}" ${((b?.c)||FB_COL[0])===c?'checked':''} style="accent-color:${c}"><span style="width:18px;height:18px;border-radius:50%;background:${c};display:inline-block"></span></label>`).join('')}</div></div>
    <div class="f"><span>Was gehört dazu?</span>${Object.entries(byG).map(([g, ns])=>`<div class="small muted" style="margin:6px 0 2px"><b>${esc(g)}</b> <a class="link" data-fbg="${esc(g)}">alle</a></div>${ns.map(n=>{ const s = st[n.id], o = fbOf(n.id), other = o && o!==b;
      return `<label class="li acl small" data-g="${esc(g)}"><span class="sp">${esc(flName(n))} <span class="muted">· CHF ${chf0(fbIn(n.id, P))}${s ? (s.reg ? ' · ↻ jeden Monat' : s.mo.length ? ` · nur ${esc(fbMonTxt(s.mo))}` : '') : ''}${other ? ` · jetzt in «${esc(o.name)}» – wird verschoben` : ''}</span></span><input type="checkbox" class="fbm" value="${n.id}" ${o===b && b ? 'checked' : ''}></label>`; }).join('')}`).join('')}</div>
    <label class="li acl small"><span class="sp">Zugeklappt – Posten als Liste in der Box, Kästchen ausgeblendet</span><input type="checkbox" class="sw" id="fbz" ${b ? (b.open?'':'checked') : 'checked'}></label>
    <label class="li acl small"><span class="sp">Posten ohne Betrag im gezeigten Monat in der Liste ausblenden</span><input type="checkbox" class="sw" id="fbhz" ${b?.hz?'checked':''}></label>
    <div class="acts" style="flex-wrap:wrap">${b?'<button class="btn danger" data-dlg="del">Box auflösen</button>':''}<button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">${b?'Speichern':'Anlegen'}</button></div>`,
  k=>{ if(k==='del'){ F.boxEx = [...new Set([...(F.boxEx||[]), ...(b.auto ? b.m : [])])]; F.boxes = fbList().filter(x=>x!==b); save(); render(); toastMsg('Sammelbox aufgelöst – Kästchen und Drähte wieder einzeln'); return; }
    if(k!=='ok') return;
    const name = val('fbn').trim(), m = [...document.querySelectorAll('.fbm:checked')].map(x=>x.value);
    if(!name){ $('#fbn').style.borderColor = 'var(--bad)'; $('#fbn').focus(); return false; }
    if(!m.length){ toastMsg('Wähle mindestens einen Posten'); return false; }
    const c = document.querySelector('input[name="fbc"]:checked')?.value || FB_COL[0], open = !$('#fbz').checked, hz = $('#fbhz').checked;
    let box = b;
    if(!box){ const ns = m.map(flN); box = {id:'b'+uid(), name, m:[], c, open, hz, x:Math.min(...ns.map(n=>n.x)), y:Math.min(...ns.map(n=>n.y))}; fbList().push(box); }
    const old = [...box.m]; Object.assign(box, {name, c, open, hz});
    old.filter(id=>!m.includes(id)).forEach(id=>fl15SetBox(id, null));
    m.forEach(id=>fl15SetBox(id, box.id));
    if(!fbList().includes(box) && box.m.length) fbList().push(box);
    S._fbStat = null; save(); render(); toastMsg(b ? 'Sammelbox gespeichert' : `Sammelbox «${name}» angelegt`); });
  document.querySelectorAll('#dlg [data-fbg]').forEach(a=>a.addEventListener('click', ()=>{ const xs = [...document.querySelectorAll(`#dlg label[data-g="${CSS.escape(a.dataset.fbg)}"] .fbm`)], on = !xs.every(x=>x.checked); xs.forEach(x=>x.checked = on); }));
};
// Posten ohne Betrag ausblenden
fbBoxHtml = (prev => function(b, P, st){ if(!b.hz) return prev(b, P, st);
  const all = b.m, show = all.filter(id=>fbIn(id, P) > 0.5); if(show.length===all.length || !show.length) return prev(b, P, st);
  b.m = show; let h; try{ h = prev(b, P, st); } finally { b.m = all; }
  return h.replace(/Sammelbox · \d+ Posten/, `Sammelbox · ${all.length} Posten (${all.length-show.length} ohne Betrag)`); })(fbBoxHtml);

/* ---------- Für Sparen und Anlagen keine Konto-Kästchen mehr automatisch ---------- */
fbaFill = function(ym){
  const F = FL(); if(!F.nodes.length || F.fillAuto === false) return 0; F.autoAdded ??= [];
  const main = flpAccNode(flpMain() || mainAcc()?.id) || F.nodes.find(n=>n.t==='acc'); if(!main) return 0;
  const miss = flCoverage(ym).miss.filter(m=>m.k==='cat' && !F.autoAdded.includes(m.c)); let n = 0;
  for(const m of miss){ const c = D.cats.find(x=>x.id===m.c); if(!c) continue;
    const s = bdSec(c);
    if(c.group==='spar' || s==='spar'){
      // nur an ein Konto-Kästchen hängen, das es schon gibt – nie selbst eines anlegen
      const acc = bfSparAcc(c, flpMain() || mainAcc()?.id), t = acc && flpAccNode(acc); if(!t) continue;
      F.autoAdded.push(c.id); let e = F.edges.find(z=>z.f===main.id && z.t===t.id);
      if(!e){ e = {id:'e'+uid(), since:TODAY, f:main.id, t:t.id, mode:'kat', cats:[]}; F.edges.push(e); }
      if(e.mode==='kat'){ e.cats ??= []; if(!e.cats.includes(c.id)) e.cats.push(c.id); n++; } continue; }
    F.autoAdded.push(c.id);
    const g = (F.groups||[]).find(x=>x.k===s || x.id==='g'+s), peers = F.nodes.filter(x=>g && x.g===g.id);
    const y = peers.length ? Math.max(...peers.map(x=>x.y + flHt(x))) + 20 : main.y + 200 + n*160, x = peers.length ? peers[peers.length-1].x : main.x + 660;
    const node = {id:'n'+uid(), t:'exp', ref:'c:'+c.id, x, y, pl:1, ...(g ? {g:g.id, gm:1} : {})}; F.nodes.push(node);
    F.edges.push({id:'e'+uid(), since:TODAY, f:main.id, t:node.id, mode:'deckt'}); n++; }
  return n;
};
// Schalter im Fenster «Sammelboxen automatisch»
document.addEventListener('click', ev=>{ if(!ev.target.closest('[data-act="fbaset"]') || !D) return;
  setTimeout(()=>{ const ac = document.querySelector('#dlg[open] .acts'); if(!ac || $('#fl15fill')) return; const F = FL();
    ac.insertAdjacentHTML('beforebegin', `<label class="li acl"><span class="sp"><b>Fehlende Budget-Posten selbst ergänzen</b><br><span class="small muted">Ausgaben aus dem Budget, die im Geldfluss fehlen, kommen von selbst als Kästchen dazu. Für Sparen und Anlagen legt die App nie selbst ein Kästchen an – das bestimmst du.</span></span><input type="checkbox" class="sw" id="fl15fill" ${F.fillAuto!==false?'checked':''}></label>`);
    $('#fl15fill').addEventListener('change', e=>{ F.fillAuto = e.target.checked; save(); }); }, 0); }, true);

/* ---------- Art selbst bestimmen ---------- */
var fl15GrpName = k => (ACC_GRP.find(g=>g[0]===k)||[])[1] || k;
function fl15KindDialog(nid){
  const n = flN(nid); if(!n) return;
  if(n.t==='acc'){ const a = D.accounts.find(x=>x.id===n.ref); if(!a) return; const cur = accGrp(a);
    dialog(`<h3>Was ist «${esc(a.name)}»?</h3><p class="small muted" style="margin-top:-6px">Bestimmt Farbe, Symbol und wie die App das Konto zählt – überall in der App, nicht nur im Geldfluss.</p>
      ${ACC_GRP.map(([k, l])=>`<label class="li acl"><input type="radio" name="fl15g" value="${k}" ${k===cur?'checked':''}><span class="sp"><b>${esc(l)}</b><br><span class="small muted">${esc((typeof ACC_GRP_INFO!=='undefined' && ACC_GRP_INFO[k])||'')}</span></span></label>`).join('')}
      <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Übernehmen</button></div>`,
    k=>{ if(k!=='ok') return; const g = document.querySelector('input[name="fl15g"]:checked')?.value; if(g){ a.grp = g; a.grpOwn = 1; } calc(); toastMsg(`${a.name}: ${fl15GrpName(g)}`); });
    return; }
  if(n.t==='exp' && String(n.ref).startsWith('c:')){
    const accs = D.accounts.filter(a=>!a.archived), guess = accs.find(a=>bkNorm(a.name).includes(bkNorm(flName(n)).split(' ').slice(-1)[0]||'#')) || accs.find(a=>/3a|säule/i.test(flName(n)) && /3a|säule/i.test(a.name));
    dialog(`<h3>«${esc(flName(n))}» als Konto führen?</h3>
      <p class="small">Ist das in Wirklichkeit ein Konto – z. B. Säule 3a, Depot oder Sparkonto –, dann führe es hier als Konto. Danach gehen Drähte an allen vier Seiten hinein und hinaus, und es kann selbst Geld weitergeben.</p>
      <p class="small muted">Das Budget bleibt gleich: Der Draht hinein zählt weiter den Betrag der Budget-Kategorie «${esc(catName(n.ref.slice(2)))}».</p>
      <label class="f">Welches Konto?<select id="fl15acc">${accs.map(a=>`<option value="${a.id}" ${a===guess?'selected':''}>${esc(a.name)} · ${esc(fl15GrpName(accGrp(a)))}</option>`).join('')}</select></label>
      <label class="f">Art des Kontos<select id="fl15ag">${ACC_GRP.map(([k, l])=>`<option value="${k}">${esc(l)}</option>`).join('')}</select></label>
      <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Als Konto führen</button></div>`,
    k=>{ if(k!=='ok') return; const a = D.accounts.find(x=>x.id===val('fl15acc')); if(!a) return; fl15Snap('als Konto geführt'); a.grp = val('fl15ag'); a.grpOwn = 1; fl15ToAcc(n.id, a.id); fl15Done(`«${flName(n)}» ist jetzt ein Konto-Kästchen`); });
    const syncG = () => { const a = D.accounts.find(x=>x.id===val('fl15acc')); if(a) $('#fl15ag').value = accGrp(a); };
    $('#fl15acc')?.addEventListener('change', syncG); syncG(); return; }
  toastMsg('Bei diesem Kästchen gibt es keine andere Art');
}
function fl15ToAcc(nid, accId){
  const F = FL(), n = flN(nid), cats = flExpCats(n).filter(c=>typeof c==='string' && !c.startsWith('abo:')), ex = flpAccNode(accId);
  const toKat = e => { if(e.mode==='deckt' || e.mode==='rest'){ e.mode = 'kat'; e.cats = [...new Set([...(e.cats||[]), ...cats])]; } delete e.ts; };
  if(ex && ex.id!==n.id){ F.edges.forEach(e=>{ if(e.t===n.id){ e.t = ex.id; toKat(e); } if(e.f===n.id){ e.f = ex.id; delete e.fs; } });
    F.edges = F.edges.filter(e=>e.f!==e.t); fl15SetBox(n.id, null); F.nodes = F.nodes.filter(x=>x.id!==n.id); }
  else { F.edges.forEach(e=>{ if(e.t===n.id) toKat(e); }); Object.assign(n, {t:'acc', ref:accId}); delete n.name; delete n.pl; }
  F.autoAdded ??= []; cats.forEach(c=>{ if(!F.autoAdded.includes(c)) F.autoAdded.push(c); });
}
// im Kästchen-Fenster: Art direkt ändern
flNodeDialog = (prev => function(nid){ const r = prev.apply(this, arguments);
  try{ const n = flN(nid); if(n && flCanEdit() && (n.t==='acc' || (n.t==='exp' && String(n.ref).startsWith('c:')))){ const sub = $('#dlgbody h3')?.nextElementSibling;
      const t = n.t==='acc' ? `Art: <b>${esc(fl15GrpName(accGrp(D.accounts.find(a=>a.id===n.ref)||{})))}</b> · <a class="link" data-act="fl15kind" data-n="${n.id}">ändern ›</a>` : `Eigentlich ein Konto (z. B. Säule 3a, Depot)? <a class="link" data-act="fl15kind" data-n="${n.id}">Als Konto führen ›</a>`;
      sub?.insertAdjacentHTML('afterend', `<p class="small">${t}</p>`); } }catch(e){}
  return r; })(flNodeDialog);
flEdgeDialog = (prev => function(eid){ const r = prev.apply(this, arguments);
  try{ const e = flE(eid); document.querySelectorAll('#dlgbody .acts [data-dlg="del"]').forEach(b=>{ b.textContent = 'Verbindung trennen'; });
    const ins = e ? flIn(e.t) : []; if(ins.length >= 2){ const P = flPlan(flYm()), ac = document.querySelector('#dlgbody .acts');
      ac?.insertAdjacentHTML('beforebegin', `<p class="small">«${esc(fl15Nm(e.t))}» bekommt Geld von ${ins.length} Quellen: ${ins.map(x=>`${esc(fl15Nm(x.f))} <b>${chf0(P.E[x.id]||0)}</b>`).join(' · ')}. <a class="link" data-act="fl15split" data-n="${e.t}">Aufteilen ›</a></p>`); } }catch(x){}
  return r; })(flEdgeDialog);

/* ---------- Zufluss aufteilen ---------- */
function fl15SplitDialog(nid){
  const t = flN(nid), ins = flIn(nid); if(!t || ins.length < 2) return;
  const P = flPlan(flYm()), tot = ins.reduce((a,e)=>a+(P.E[e.id]||0),0), need = t.t==='exp' || flOut(nid).length, pct = e => tot ? Math.round((P.E[e.id]||0)/tot*100) : Math.round(100/ins.length);
  dialog(`<h3>Wer zahlt wie viel in «${esc(flName(t))}»?</h3>
    <p class="small muted" style="margin-top:-6px">${need ? `Lege fest, welcher Anteil von wo kommt. Gerechnet wird vom Bedarf (${ymLabel(flYm())}: CHF ${chf0(t.t==='exp' ? flBud(flExpCats(t), flYm()) : P.N[nid]?.out||0)}) – ändert sich das Budget, passen sich die Beträge an.` : 'Lege pro Quelle einen festen Betrag pro Monat fest.'}</p>
    ${ins.map(e=>`<label class="flbr"><span>${esc(fl15Nm(e.f))}</span><input data-sp="${e.id}" inputmode="decimal" value="${need ? pct(e) : chf(P.E[e.id]||0)}"><span class="small">${need ? '%' : 'CHF'}</span></label>`).join('')}
    <p class="small" id="fl15sum"></p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Übernehmen</button></div>`,
  k=>{ if(k!=='ok') return; const v = {}; let s = 0; document.querySelectorAll('[data-sp]').forEach(i=>{ const x = parseNum(i.value); v[i.dataset.sp] = isNaN(x) ? 0 : x; s += v[i.dataset.sp]; });
    if(need && s > 100.5){ $('#fl15sum').innerHTML = '<span class="neg">Zusammen mehr als 100 %.</span>'; return false; }
    fl15Snap('Zufluss aufgeteilt');
    ins.forEach(e=>{ delete e.m; if(need){ Object.assign(e, {mode:'pct', of:'need', pct:v[e.id]}); } else { Object.assign(e, {mode:'fix', a:v[e.id]}); } });
    fl15Done('Aufteilung gespeichert'); });
  const upd = () => { let s = 0; document.querySelectorAll('[data-sp]').forEach(i=>{ const x = parseNum(i.value); s += isNaN(x) ? 0 : x; }); const el = $('#fl15sum'); if(el) el.innerHTML = need ? `Zusammen <b>${Math.round(s)} %</b>${Math.round(s)!==100?' – bei weniger als 100 % bleibt der Rest offen':''}` : `Zusammen <b>CHF ${chf0(s)}</b> pro Monat`; };
  document.querySelectorAll('[data-sp]').forEach(i=>i.addEventListener('input', upd)); upd();
}

/* ---------- Verbindungen trennen, umkehren, umhängen ---------- */
function fl15Cut(ids){ const set = new Set(ids); if(!set.size) return; fl15Snap(set.size===1 ? 'Verbindung getrennt' : `${set.size} Verbindungen getrennt`);
  FL().edges = FL().edges.filter(e=>!set.has(e.id)); S._flSel = null; fl15Done(set.size===1 ? 'Verbindung getrennt' : `${set.size} Verbindungen getrennt`); }
var fl15CanFlow = (f, t) => !!f && !!t && f.id!==t.id && f.t!=='exp' && t.t!=='inc';
function fl15Reverse(eid){ const e = flE(eid), f = flN(e?.f), t = flN(e?.t); if(!e || !fl15CanFlow(t, f)) return toastMsg('Umkehren geht hier nicht – Einkommen gibt nur, Ausgaben nehmen nur');
  const v = flPlan(flYm()).E[e.id] || 0; fl15Snap('Richtung umgekehrt'); [e.f, e.t] = [e.t, e.f]; [e.fs, e.ts] = [e.ts, e.fs]; if(!e.fs) delete e.fs; if(!e.ts) delete e.ts;
  if(e.mode==='deckt' || e.mode==='rest' || e.mode==='kat'){ e.mode = 'fix'; e.a = r2(v); delete e.cats; } fl15Done('Richtung umgekehrt – Betrag fest CHF ' + chf0(v)); }
function fl15Rewire(eid, end){
  const e = flE(eid); if(!e) return; const keep = end==='f' ? flN(e.t) : flN(e.f);
  const opts = FL().nodes.filter(n=>n.id!==keep.id && (end==='f' ? fl15CanFlow(n, keep) : fl15CanFlow(keep, n)));
  dialog(`<h3>${end==='f' ? 'Woher kommt das Geld?' : 'Wohin fliesst das Geld?'}</h3>
    <p class="small muted" style="margin-top:-6px">${end==='f' ? `Neue Quelle für den Draht nach «${esc(flName(keep))}»` : `Neues Ziel für den Draht von «${esc(flName(keep))}»`} – Betrag und Art bleiben.</p>
    <label class="f">${end==='f' ? 'Quelle' : 'Ziel'}<select id="fl15rw">${opts.map(n=>`<option value="${n.id}" ${n.id===e[end]?'selected':''}>${esc(flName(n))} · ${esc(flKind(n))}</option>`).join('')}</select></label>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Umhängen</button></div>`,
  k=>{ if(k!=='ok') return; const id = val('fl15rw'); if(!id || id===e[end]) return; fl15Snap(end==='f' ? 'Quelle geändert' : 'Ziel geändert'); e[end] = id; delete e[end==='f' ? 'fs' : 'ts']; fl15Done(end==='f' ? 'Quelle geändert' : 'Ziel geändert'); });
}
function fl15CutDialog(ids, title){
  const es = ids.map(flE).filter(Boolean); if(!es.length) return; if(es.length===1) return fl15Cut([es[0].id]); const P = flPlan(flYm());
  dialog(`<h3>${esc(title || 'Verbindungen trennen')}</h3>
    ${es.map(e=>`<label class="li acl small"><span class="sp">${esc(fl15Nm(e.f))} → ${esc(fl15Nm(e.t))} <span class="muted">· CHF ${chf0(P.E[e.id]||0)}</span></span><input type="checkbox" class="fl15c" value="${e.id}" checked></label>`).join('')}
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn danger" data-dlg="ok">Trennen</button></div>`,
  k=>{ if(k!=='ok') return; const sel = [...document.querySelectorAll('.fl15c:checked')].map(x=>x.value); setTimeout(()=>fl15Cut(sel), 0); });
}
function fl15BoxDialog(nid){
  const n = flN(nid), cur = fbOf(nid), B = fbList();
  dialog(`<h3>«${esc(flName(n))}» in eine Sammelbox</h3>
    ${B.map(b=>`<label class="li acl"><input type="radio" name="fl15b" value="${b.id}" ${b===cur?'checked':''}><span class="sp">${esc(b.name)} <span class="small muted">· ${b.m.length} Posten</span></span></label>`).join('')}
    <label class="li acl"><input type="radio" name="fl15b" value="" ${!cur?'checked':''}><span class="sp">in keiner Box</span></label>
    <div class="acts"><button class="btn" data-dlg="new">Neue Sammelbox …</button><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Übernehmen</button></div>`,
  k=>{ if(k==='new'){ setTimeout(()=>{ fbDialog(null); const c = document.querySelector(`.fbm[value="${nid}"]`); if(c) c.checked = true; }, 0); return; }
    if(k!=='ok') return; const bid = document.querySelector('input[name="fl15b"]:checked')?.value || null; fl15SetBox(nid, bid); S._fbStat = null; toastMsg(bid ? `In «${fbList().find(b=>b.id===bid)?.name}»` : 'Aus der Sammelbox genommen'); });
}

/* ---------- Weg hervorheben ---------- */
function fl15Path(start){
  const E = new Set(), N = new Set(), F = FL(), up = [], down = [];
  if(start.e){ const e = flE(start.e); if(!e) return {E, N}; E.add(e.id); N.add(e.f); N.add(e.t); up.push(e.f); down.push(e.t); }
  if(start.n){ N.add(start.n); up.push(start.n); down.push(start.n); }
  while(up.length){ const id = up.pop(); for(const e of F.edges) if(e.t===id && !E.has(e.id)){ E.add(e.id); if(!N.has(e.f)){ N.add(e.f); up.push(e.f); } } }
  while(down.length){ const id = down.pop(); for(const e of F.edges) if(e.f===id && !E.has(e.id)){ E.add(e.id); if(!N.has(e.t)){ N.add(e.t); down.push(e.t); } } }
  return {E, N};
}
function fl15ApplyHi(){
  const w = $('#flw'); if(!w) return; const H = S.flHi; w.classList.toggle('flhl', !!H); $('#fl15hic')?.remove();
  if(!H) return; const {E, N} = fl15Path(H);
  w.querySelectorAll('.fw').forEach(g=>{ const e = g.dataset.e, xe = (g.dataset.xe||'').split(',').filter(Boolean), b = g.dataset.b ? fbList().find(x=>x.id===g.dataset.b) : null;
    g.classList.toggle('hi', (e && E.has(e)) || xe.some(x=>E.has(x)) || (!!b && b.m.some(id=>N.has(id)))); });
  w.querySelectorAll('.fnode').forEach(el=>el.classList.toggle('hi', N.has(el.dataset.n)));
  w.querySelectorAll('.fbox').forEach(el=>{ const b = fbList().find(x=>x.id===el.dataset.b); el.classList.toggle('hi', !!b && b.m.some(id=>N.has(id))); });
  const what = H.e ? `${fl15Nm(flE(H.e)?.f)} → ${fl15Nm(flE(H.e)?.t)}` : fl15Nm(H.n);
  $('#flc')?.insertAdjacentHTML('beforeend', `<div class="fl15hic" id="fl15hic">Weg: <b>${esc(what)}</b> · woher das Geld kommt und wohin es geht <button class="btn sm ghost" data-act="fl15hioff">Aufheben</button></div>`);
}
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(S.view==='geldfluss' && D && !S.locked && !NATIVE){ if(S._flSel && !flE(S._flSel)) S._flSel = null;
      document.querySelectorAll(`#flw .fw[data-e="${S._flSel}"]`).forEach(g=>g.classList.add('sel')); fl15ApplyHi(); } }catch(e){ console.warn(e); }
  return r; })(render);

/* ---------- Rechtsklick-Menü ---------- */
function fl15Menu(ev, items, title){
  fl15MenuClose(); const m = document.createElement('div'); m.className = 'flctx'; m.id = 'flctx'; m.setAttribute('role', 'menu');
  m.innerHTML = (title ? `<div class="flctxh">${esc(title)}</div>` : '') + items.filter(Boolean).map((it, i)=> it==='-' ? '<hr>' : `<button role="menuitem" data-i="${i}" class="${it.danger?'danger':''}" ${it.off?'disabled':''}>${esc(it.t)}${it.k?`<kbd>${esc(it.k)}</kbd>`:''}</button>`).join('');
  document.body.appendChild(m);
  const W = innerWidth, H = innerHeight, r = m.getBoundingClientRect();
  m.style.left = Math.max(6, Math.min(ev.clientX, W - r.width - 6)) + 'px'; m.style.top = Math.max(6, Math.min(ev.clientY, H - r.height - 6)) + 'px';
  const list = items.filter(Boolean);
  m.addEventListener('click', e=>{ const b = e.target.closest('button[data-i]'); if(!b) return; e.stopPropagation(); const it = list[+b.dataset.i]; fl15MenuClose(); try{ it.run?.(); }catch(x){ console.error(x); } });
  m.querySelector('button:not([disabled])')?.focus();
}
function fl15MenuClose(){ $('#flctx')?.remove(); }
document.addEventListener('pointerdown', ev=>{ if(!ev.target.closest?.('#flctx')) fl15MenuClose(); }, true);
addEventListener('scroll', fl15MenuClose, true);
document.addEventListener('contextmenu', ev=>{
  if(S.view!=='geldfluss' || !D || NATIVE) return; const c = ev.target.closest?.('#flc'); if(!c) return;
  ev.preventDefault(); ev.stopPropagation(); const ed = flCanEdit();
  const g = ev.target.closest('.fw'), node = ev.target.closest('.fnode'), box = ev.target.closest('.fbox');
  if(g && g.dataset.e){ const e = flE(g.dataset.e); if(!e) return; S._flSel = e.id; document.querySelectorAll('#flw .fw.sel').forEach(x=>x.classList.remove('sel')); g.classList.add('sel');
    const f = flN(e.f), t = flN(e.t), P = flPlan(flYm());
    return fl15Menu(ev, [
      {t:'Betrag, Art und Seiten …', run:()=>flEdgeDialog(e.id)},
      {t:'Weg hervorheben', run:()=>{ S.flHi = {e:e.id}; fl15ApplyHi(); }},
      ed && '-',
      ed && {t:'Richtung umkehren', off:!fl15CanFlow(t, f), run:()=>fl15Reverse(e.id)},
      ed && {t:'Quelle ändern …', run:()=>fl15Rewire(e.id, 'f')},
      ed && {t:'Ziel ändern …', run:()=>fl15Rewire(e.id, 't')},
      ed && flIn(e.t).length >= 2 && {t:'Zufluss aufteilen …', run:()=>fl15SplitDialog(e.t)},
      ed && '-',
      ed && {t:'Verbindung trennen', k:'Entf', danger:1, run:()=>fl15Cut([e.id])},
    ], `${fl15Nm(e.f)} → ${fl15Nm(e.t)} · CHF ${chf0(P.E[e.id]||0)}`); }
  if(g && (g.dataset.xe || g.dataset.b)){ const ids = g.dataset.xe ? g.dataset.xe.split(',') : (()=>{ const b = fbList().find(x=>x.id===g.dataset.b); if(!b) return []; const mem = new Set(b.m);
      return FL().edges.filter(e=>mem.has(e.t) && !mem.has(e.f)).map(e=>e.id); })();
    const b = fbList().find(x=>x.id===(g.dataset.xb || g.dataset.b));
    return fl15Menu(ev, [
      {t:`Einzelne Verbindungen zeigen (${ids.length})`, run:()=>{ if(b){ b.open = true; save(); render(); } }},
      {t:'Weg hervorheben', off:!ids.length, run:()=>{ S.flHi = {e:ids[0]}; fl15ApplyHi(); }},
      ed && '-',
      ed && {t:'Verbindungen trennen …', danger:1, off:!ids.length, run:()=>fl15CutDialog(ids, 'Welche Verbindungen trennen?')},
    ], b ? `Sammeldraht · ${b.name}` : 'Sammeldraht'); }
  if(node){ const n = flN(node.dataset.n); if(!n) return; const all = FL().edges.filter(e=>e.f===n.id || e.t===n.id), bx = fbOf(n.id);
    return fl15Menu(ev, [
      {t:'Bearbeiten …', run:()=>flNodeDialog(n.id)},
      ed && (n.t==='acc' || (n.t==='exp' && String(n.ref).startsWith('c:'))) && {t: n.t==='acc' ? 'Kontoart festlegen …' : 'Als Konto führen …', run:()=>fl15KindDialog(n.id)},
      {t:'Weg hervorheben', run:()=>{ S.flHi = {n:n.id}; fl15ApplyHi(); }},
      ed && '-',
      ed && flIn(n.id).length >= 2 && {t:'Zufluss aufteilen …', run:()=>fl15SplitDialog(n.id)},
      ed && n.t!=='inc' && {t: bx ? `Sammelbox: ${bx.name} …` : 'In eine Sammelbox …', run:()=>fl15BoxDialog(n.id)},
      ed && bx && {t:'Aus der Sammelbox nehmen', run:()=>{ fl15SetBox(n.id, null); S._fbStat = null; save(); render(); }},
      ed && {t:`Verbindungen trennen … (${all.length})`, off:!all.length, danger:1, run:()=>fl15CutDialog(all.map(e=>e.id), `Verbindungen von «${flName(n)}» trennen`)},
    ], `${flName(n)} · ${flKind(n)}`); }
  if(box){ const b = fbList().find(x=>x.id===box.dataset.b); if(!b) return;
    return fl15Menu(ev, [
      {t:'Bearbeiten – was gehört dazu …', run:()=>fbDialog(b.id)},
      {t: b.open ? 'Zuklappen' : 'Aufklappen', run:()=>{ b.open = !b.open; save(); render(); }},
      {t:'Weg hervorheben', run:()=>{ S.flHi = {n:b.m[0]}; fl15ApplyHi(); }},
      ed && '-',
      ed && {t:'Box auflösen', danger:1, run:()=>{ const F = FL(); if(b.auto) F.boxEx = [...new Set([...(F.boxEx||[]), ...b.m])]; F.boxes = fbList().filter(x=>x!==b); save(); render(); toastMsg('Sammelbox aufgelöst'); }},
    ], `Sammelbox · ${b.name}`); }
  fl15Menu(ev, [
    ed && {t:'Kästchen hinzufügen …', run:()=>flAddDialog()},
    ed && {t:'Neue Sammelbox …', run:()=>fbDialog(null)},
    {t:'Einpassen', run:()=>flFit()},
    S.flHi && {t:'Hervorhebung aufheben', run:()=>{ S.flHi = null; fl15ApplyHi(); }},
    fl15Undo && {t:`Rückgängig: ${fl15Undo.label}`, k:'Strg+Z', run:fl15UndoRun},
  ], 'Geldfluss');
}, true);
document.addEventListener('click', ev=>{ const a = ev.target.closest('[data-act="fl15kind"],[data-act="fl15split"],[data-act="fl15hioff"]'); if(!a || !D) return; ev.stopPropagation(); ev.preventDefault();
  if(a.dataset.act==='fl15hioff'){ S.flHi = null; return fl15ApplyHi(); }
  const fn = a.dataset.act==='fl15kind' ? fl15KindDialog : fl15SplitDialog; $('#dlg')?.open && $('#dlg').close(); setTimeout(()=>fn(a.dataset.n), 0); }, true);
// Angewählten Draht mit Entf trennen, Strg+Z rückgängig, Esc hebt auf
document.addEventListener('keydown', ev=>{ if(S.view!=='geldfluss' || !D || NATIVE || $('#dlg')?.open || ev.target.closest?.('input,textarea,select')) return;
  if(ev.key==='Escape'){ fl15MenuClose(); if(S.flHi || S._flSel){ S.flHi = null; S._flSel = null; document.querySelectorAll('#flw .fw.sel').forEach(x=>x.classList.remove('sel')); fl15ApplyHi(); } return; }
  if((ev.key==='Delete' || ev.key==='Backspace') && S._flSel && flCanEdit()){ ev.preventDefault(); fl15MenuClose(); fl15Cut([S._flSel]); return; }
  if((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase()==='z' && fl15Undo){ ev.preventDefault(); fl15UndoRun(); } });
// Klick auf die leere Fläche hebt die Auswahl auf
document.addEventListener('pointerdown', ev=>{ if(S.view!=='geldfluss' || ev.button!==0 || !S._flSel) return; if(ev.target.closest?.('.fw,#flctx,#dlg')) return;
  if(ev.target.closest?.('#flc')){ S._flSel = null; document.querySelectorAll('#flw .fw.sel').forEach(x=>x.classList.remove('sel')); } }, true);

/* ---------- Drähte: andere Kästchen meiden, Sammelbox gibt weiter ---------- */
var fl15X = null;
function fl15Obstacles(){ const R = FL().nodes.filter(n=>!fbHidden(n.id)).map(flRectN); fbList().forEach(b=>R.push(flRectB(b))); return R; }
var fl15Mid = (r, s) => s==='t' ? {x:r.x+r.w/2, y:r.y} : s==='b' ? {x:r.x+r.w/2, y:r.y+r.h} : s==='l' ? {x:r.x, y:r.y+r.h/2} : {x:r.x+r.w, y:r.y+r.h/2};
function fl15Pen(w, so, si, OB){
  const p1 = fl15Mid(w.f, so), p2 = fl15Mid(w.t, si), n1 = FLS[so], n2 = FLS[si], k = Math.max(40, Math.min(220, Math.hypot(p2.x-p1.x, p2.y-p1.y)*0.45));
  const c1 = [p1.x + n1[0]*k, p1.y + n1[1]*k], c2 = [p2.x + n2[0]*k, p2.y + n2[1]*k]; let pen = 0;
  for(let i=1;i<12;i++){ const t = i/12, u = 1-t, x = u*u*u*p1.x + 3*u*u*t*c1[0] + 3*u*t*t*c2[0] + t*t*t*p2.x, y = u*u*u*p1.y + 3*u*u*t*c1[1] + 3*u*t*t*c2[1] + t*t*t*p2.y;
    for(const r of OB){ const own = r.id===w.f.id || r.id===w.t.id, m = own ? -6 : 8;
      if(x > r.x-m && x < r.x+r.w+m && y > r.y-m && y < r.y+r.h+m){ pen += own ? 0.6 : 1; break; } } }
  return pen;
}
flSidePlan = function(W0){
  const X = fl15X || [], W = W0.concat(X), OB = fl15Obstacles();
  const role = {}, R = id => role[id] ??= {}, V = {}, Vt = id => V[id] ??= {t:{i:0,o:0}, r:{i:0,o:0}, b:{i:0,o:0}, l:{i:0,o:0}}, hasO = {}, hasI = {};
  W.forEach(w=>{ w.so = w.si = null; w.sf = flFace(w.f, w.t); w.st = flFace(w.t, w.f); hasO[w.f.id] = 1; hasI[w.t.id] = 1; });
  W.forEach(w=>{ if(w.fs && FLS[w.fs] && R(w.f.id)[w.fs]!=='in'){ R(w.f.id)[w.fs] = 'out'; w.so = w.fs; }
    if(w.ts && FLS[w.ts] && R(w.t.id)[w.ts]!=='out'){ R(w.t.id)[w.ts] = 'in'; w.si = w.ts; } });
  // beste Seiten unter Berücksichtigung von Hindernissen
  const pref = w => { let best = null; for(const so of Object.keys(FLS)) for(const si of Object.keys(FLS)){ const c = (1 - w.sf[so]) + (1 - w.st[si]) + 0.7*fl15Pen(w, so, si, OB); if(!best || c < best.c) best = {so, si, c}; } return best; };
  W.forEach(w=>{ w.pb = pref(w); if(!w.so) Vt(w.f.id)[w.pb.so].o++; if(!w.si) Vt(w.t.id)[w.pb.si].i++; });
  for(const id in V){ const r = R(id);
    for(const s in FLS){ if(r[s]) continue; const v = V[id][s]; if(v.o > v.i) r[s] = 'out'; else if(v.i > v.o) r[s] = 'in'; }
    const sides = Object.keys(FLS);
    if(hasO[id] && sides.every(s=>r[s]==='in')){ const s = sides.reduce((a,k)=>V[id][k].i < V[id][a].i ? k : a, 't'); r[s] = null; }
    if(hasI[id] && sides.every(s=>r[s]==='out')){ const s = sides.reduce((a,k)=>V[id][k].o < V[id][a].o ? k : a, 't'); r[s] = null; } }
  W.slice().sort((a,b)=>(!!b.fs + !!b.ts) - (!!a.fs + !!a.ts)).forEach(w=>{
    const rf = R(w.f.id), rt = R(w.t.id); let best = null;
    for(const so of (w.so ? [w.so] : Object.keys(FLS))){ if(rf[so]==='in') continue;
      for(const si of (w.si ? [w.si] : Object.keys(FLS))){ if(rt[si]==='out') continue;
        const c = (1 - w.sf[so]) + (1 - w.st[si]) + 0.7*fl15Pen(w, so, si, OB); if(!best || c < best.c) best = {so, si, c}; } }
    if(!best) best = {so: w.so || w.pb.so, si: w.si || w.pb.si};
    w.so = best.so; w.si = best.si; if(!rf[w.so]) rf[w.so] = 'out'; if(!rt[w.si]) rt[w.si] = 'in'; });
  const slots = {};
  W.forEach(w=>{ (slots[w.f.id+w.so] ??= {r:w.f, s:w.so, a:[]}).a.push({w, end:'p1', o:w.t}); (slots[w.t.id+w.si] ??= {r:w.t, s:w.si, a:[]}).a.push({w, end:'p2', o:w.f}); });
  for(const g of Object.values(slots)){ const {r, s, a} = g, hz = s==='t' || s==='b';
    a.sort((p, q)=> hz ? (p.o.x+p.o.w/2) - (q.o.x+q.o.w/2) : (p.o.y+p.o.h/2) - (q.o.y+q.o.h/2));
    a.forEach((x, i)=>{ const k = (i+1)/(a.length+1);
      x.w[x.end] = hz ? {x: r.x + 22 + (r.w-44)*k, y: s==='t' ? r.y : r.y + r.h} : {x: s==='l' ? r.x : r.x + r.w, y: r.y + 20 + Math.max(8, r.h-36)*k}; }); }
  return W0;
};
flWires = (prev => function(P, Fx){
  const F = FL(), keep = F.edges, agg = {};
  if(!fbList().some(b=>!b.open)) return prev(P, Fx);
  // Drähte aus einer zugeklappten Box hinaus: einer pro Ziel, aus der Box
  F.edges = keep.filter(e=>{ const f = flN(e.f), t = flN(e.t); if(!f || !t || !fbHidden(f.id)) return true; const bf = fbOf(f.id); if(fbOf(t.id)===bf) return true;
    const tb = fbHidden(t.id) ? fbOf(t.id) : null, key = bf.id+'>'+(tb ? 'b'+tb.id : t.id);
    const a = agg[key] ??= {bf, t, tb, v:0, es:[]}; a.v += +P.E[e.id]||0; a.es.push(e.id); return false; });
  const X = Object.values(agg).map(a=>({f:flRectB(a.bf), t:a.tb ? flRectB(a.tb) : flRectN(a.t), a}));
  fl15X = X; let h;
  try{ h = prev(P, Fx); } finally { F.edges = keep; fl15X = null; }
  if(!X.length) return h;
  const mx = Math.max(100, ...Object.values(P.E).map(v=>+v||0));
  for(const x of X){ if(!x.p1 || !x.p2) continue; const c = flCurve(x), a = x.a, w = 1.6 + 7*Math.sqrt(a.v/mx), col = a.bf.c || '#7a6ff0';
    h += `<g class="fw fwbox fwout" data-xb="${a.bf.id}" data-xe="${a.es.join(',')}" data-act="flbox" data-b="${a.bf.id}"><path class="fwh" d="${c.d}"/><path class="fwl" d="${c.d}" style="stroke:${col};stroke-width:${w}"/>
      <circle class="fwdot" cx="${x.p1.x}" cy="${x.p1.y}" r="4.5" style="fill:${col}"/><circle class="fwdot fwin" cx="${x.p2.x}" cy="${x.p2.y}" r="4.5" style="stroke:${col}"/>
      <foreignObject x="${c.mx-70}" y="${c.my-19}" width="140" height="38"><div class="fwt"><b>${chf0(a.v)}</b><span>aus ${esc(a.bf.name)} → ${esc(a.tb ? a.tb.name : flName(a.t))}</span></div></foreignObject></g>`; }
  return h; })(flWires);

/* ---------- Vorschläge: sinnvolle Flüsse, die noch fehlen ---------- */
function fl15Sug(){
  const F = FL(), out = [], off = F.sugOff || {}, ym = flYm(), main = flpAccNode(flpMain() || mainAcc()?.id); if(!main) return out;
  const inc = F.nodes.filter(n=>n.t==='inc').reduce((a,n)=>a+flIncomeOf(n, ym),0), accOf = g => D.accounts.filter(a=>!a.archived && accGrp(a)===g);
  const hasEdge = (f, accId) => F.edges.some(e=>e.f===f.id && flN(e.t)?.t==='acc' && flN(e.t).ref===accId);
  const sp = accOf('sparen')[0];
  if(sp && inc > 0 && !off.first && !F.edges.some(e=>e.f===main.id && ['sparen','vorsorge','invest'].includes(accGrp(D.accounts.find(a=>a.id===flN(e.t)?.ref)||{}))))
    out.push({k:'first', t:`Zuerst sparen: am Lohntag fest aufs ${sp.name}`, s:`Was am Anfang des Monats weggeht, wird nicht ausgegeben. Vorschlag: CHF ${chf0(Math.round(inc*0.1/10)*10)} (10 % vom Einkommen) – danach frei änderbar.`, run:()=>({f:main, acc:sp.id, mode:'fix', a:Math.round(inc*0.1/10)*10})});
  for(const kk of accOf('karte').filter(a=>!isLoanAcc(a))){ const n = flpAccNode(kk.id); if(!n || off['kk'+kk.id] || flIn(n.id).length || !flOut(n.id).length) continue;
    out.push({k:'kk'+kk.id, t:`${kk.name} jeden Monat ganz begleichen`, s:'Die Karte zahlt Ausgaben, aber kein Draht füllt sie wieder auf. Mit «deckt» überweist das Hauptkonto genau, was über die Karte ging – so entsteht kein Zins.', run:()=>({f:main, acc:kk.id, mode:'deckt'})}); }
  try{ const p3 = p3aInfo(); const a3 = p3.accs[0]; if(a3 && !off.p3a && !mu3aJahr() && !F.edges.some(e=>flN(e.t)?.ref===a3.id)){ const m = Math.floor(P3A_MAX/12/10)*10;
    out.push({k:'p3a', t:`${a3.name}: jeden Monat statt einmal im Dezember`, s:`Monatlich CHF ${chf0(m)} ergibt fast das Jahresmaximum von CHF ${chf0(P3A_MAX)}, ohne dass im Dezember ein grosser Betrag fehlt.`, run:()=>({f:main, acc:a3.id, mode:'fix', a:m})}); } }catch(e){}
  return out;
}
vGeldfluss = (prev => function(){ let h = prev(); if(NATIVE || !FL().nodes.length || !flCanEdit()) return h;
  try{ const L = fl15Sug(); if(L.length){ S._fl15Sug = L;
      const card = `<div class="card fl15sug"><b class="small">Sinnvolle Flüsse, die noch fehlen</b>${L.map((x, i)=>`<div class="fl15sr"><span class="sp small"><b>${esc(x.t)}</b><br><span class="muted">${esc(x.s)}</span></span><button class="btn sm pri" data-act="fl15sug" data-i="${i}">Anlegen</button><button class="btn sm ghost" data-act="fl15sugoff" data-i="${i}">Nein danke</button></div>`).join('')}</div>`;
      const i = h.indexOf('<div class="flc" id="flc">'); h = i>0 ? h.slice(0,i) + card + h.slice(i) : h + card; } }catch(e){ console.warn(e); }
  return h; })(vGeldfluss);
CUSTOM_V.geldfluss = vGeldfluss;
document.addEventListener('click', ev=>{ const a = ev.target.closest('[data-act="fl15sug"],[data-act="fl15sugoff"]'); if(!a || !D) return; ev.stopPropagation(); ev.preventDefault();
  const x = (S._fl15Sug||[])[+a.dataset.i]; if(!x) return; const F = FL();
  if(a.dataset.act==='fl15sugoff'){ (F.sugOff ??= {})[x.k] = 1; save(); return render(); }
  const r = x.run(); fl15Snap('Fluss angelegt'); const t = flpEnsureAcc(r.acc, r.f.x + 330, r.f.y + 200);
  F.edges.push({id:'e'+uid(), since:TODAY, f:r.f.id, t:t.id, mode:r.mode, ...(r.mode==='fix' ? {a:r.a} : {})}); fl15Done(`Angelegt: ${flName(r.f)} → ${flName(t)}`); }, true);

/* ---------- Hilfezeile ---------- */
vGeldfluss = (prev => function(){ const h = prev(); if(NATIVE) return h;
  return h.replace(/(Draht antippen = Betrag)/, '$1 · Rechtsklick (am Handy lange drücken) = Menü mit Trennen, Umkehren, Umhängen, Weg hervorheben'); })(vGeldfluss);
CUSTOM_V.geldfluss = vGeldfluss;
