/* =====================================================================
   1.97.3 – BUDGET GENAU WIE DIE EXCEL-TABELLE
   Ursachen:
   (1) Eine früher gelernte Zuordnung wurde blind wiederverwendet, auch wenn sie nicht
       mehr passt (z. B. eine Zeile landet in einer Kategorie mit ganz anderem Namen).
       → Gelernte Zuordnung wird geprüft; passt der Name gar nicht, sucht die App neu.
   (2) Nach dem Import glich «Geldfluss abgleichen» feste Überträge aufs Sparen ab und
       legte dafür eine zusätzliche Kategorie «Übertrag …» an – obwohl die Excel-Zeile
       (z. B. Säule 3a) schon dieselbe Einzahlung enthält. Folge: doppelt gezählt.
       → Der Draht nimmt die vorhandene Spar-Kategorie des Kontos; bestehende Doppel
         werden archiviert (nicht gelöscht).
   (3) «Andere Kategorien auf 0» liess einen Topf stehen, der nicht in der Excel ist.
   (4) Die Jahrestabelle zeigte Kategorienamen statt der Zeilen der Excel und lange
       Namen liefen über die Zahlen.
       → Pro Jahr Reihenfolge, Bereich und Name wie im Blatt; Text bricht um;
         Rappen werden gezeigt, wo die Excel sie hat.
   (5) Spätere Änderungen am Budget waren nicht mehr von der Excel zu unterscheiden.
       → Der Stand nach dem Import wird gemerkt; Abweichungen sind markiert und lassen
         sich mit einem Tipp zurücksetzen.
   ===================================================================== */

/* ---------- (1) Gelernte Zuordnung prüfen ---------- */
var xlBase = lab => String(lab||'').replace(/\s*\([^)]*\)\s*$/,'');
function xlNameFits(lab, c){
  if(!c) return false; const b = xlBase(lab);
  if(xlSim(b, c.name) >= 2 || xlSim(lab, c.name) >= 2 || bkNorm(lab)===bkNorm(c.name)) return true;
  if((XL_MAP||[]).some(([rx, id])=>id===c.id && rx.test(b))) return true;
  const i = xlRuleIdx(b); return i >= 0 && i === xlRuleIdx(c.name);
}
xlAuto3 = (prev => function(lab, sec){
  const r = prev(lab, sec);
  try{
    const M = D.settings?.xlMap, c = r && !String(r).startsWith('_') ? D.cats.find(x=>x.id===r) : null;
    if(c && M && M[lab]===r && !xlNameFits(lab, c)){
      const keep = M[lab]; delete M[lab]; S._xlUsed?.own?.[r]?.delete(lab);
      let r2; try{ r2 = prev(lab, sec); } finally { M[lab] = keep; }
      const c2 = r2 && !String(r2).startsWith('_') ? D.cats.find(x=>x.id===r2) : null;
      if(r2 && r2!==r && (r2==='_new' || xlNameFits(lab, c2))) return r2;
      if(r2 && r2!==r) S._xlUsed?.own?.[r2]?.delete(lab);
      S._xlCur = lab; S._xlUsed?.add?.(r);
    }
  }catch(e){ console.warn(e); }
  return r;
})(xlAuto3);

/* ---------- (2) Keine doppelten «Übertrag …»-Kategorien ---------- */
function sparCatFor(acc){
  if(!acc) return null;
  const own = D.cats.filter(c=>!c.archived && !c.deleted && !c.wid && c.group==='spar' && !/^Übertrag /.test(c.name||''));
  const g = accGrp(acc);
  return own.find(c=>c.acc===acc.id)
    || (g==='vorsorge' ? own.find(c=>/3a|s[äa]ule|vorsorge/i.test(c.name)) : null)
    || (g==='invest' ? own.find(c=>/invest|etf|aktie|fonds|depot|krypto/i.test(c.name)) : null) || null;
}
function dedupTransfers(){
  let n = 0; const F = D.flow;
  for(const c of D.cats){
    if(c.archived || c.deleted || c.group!=='spar' || !/^Übertrag /.test(c.name||'')) continue;
    const acc = D.accounts.find(a=>`Übertrag ${a.name}`===c.name); const o = sparCatFor(acc); if(!o) continue;
    c.archived = true; c.dupOf = o.id; n++;
    for(const e of F?.edges||[]) if(Array.isArray(e.cats) && e.cats.includes(c.id)){ e.cats = [...new Set(e.cats.map(x=>x===c.id ? o.id : x))]; }
  }
  return n;
}
syncFix = (prev => function(){
  try{
    const F = FL(), R = syncCheck(syncYm()), main = flpMain();
    for(const x of R.list){
      if(x.k==='fix') for(const id of x.edges){ const e = flE(id); if(!e) continue; const o = sparCatFor(flAccOf(flN(e.t)));
        if(o){ e.mode = 'kat'; e.cats = [o.id]; delete e.a; delete e.m; delete e.pct; } }
      if(x.k==='spar') for(const cid of x.cats){ const cat = D.cats.find(y=>y.id===cid), acc = D.accounts.find(a=>a.id===cat?.acc && !a.archived); if(!acc) continue;
        const t = flpAccNode(acc.id), mn = flpAccNode(main); const e = t && mn && F.edges.find(y=>y.f===mn.id && y.t===t.id);
        if(e && e.mode!=='kat'){ e.mode = 'kat'; e.cats = [cid]; delete e.a; delete e.m; delete e.pct; } }
    }
  }catch(e){ console.warn(e); }
  const r = prev.apply(this, arguments);
  try{ if(dedupTransfers()){ calc(); save(); } }catch(e){}
  return r;
})(syncFix);
calc = (prev => function(){ try{ if(D && !D.flags?.kern1973){ dedupTransfers(); D.flags = {...(D.flags||{}), kern1973:true}; } }catch(e){} return prev(); })(calc);

/* ---------- (3)+(5) Import: Excel gilt für den Zeitraum, Stand merken ---------- */
xlsxApply3 = (prev => function(sel, von, bis, map, mapping, o){
  const r = prev.apply(this, arguments);
  try{
    const months = new Set(); for(const p of sel||[]) for(const m of p.months) if(m>=von && m<=bis) months.add(m);
    const isCat = id => id && !String(id).startsWith('_') && D.cats.some(c=>c.id===id);
    const used = new Set(); for(const p of sel||[]) for(const x of p.pos) if(isCat(map[x.lab]) && Object.entries(x.vals).some(([m,v])=>m>=von && m<=bis && v)) used.add(map[x.lab]);
    if(o?.zero) for(const c of D.cats){ if(used.has(c.id) || c.id==='rueck' || !D.plan[c.id]) continue; for(const m of months) delete D.plan[c.id][m]; }
    // Reihenfolge, Bereich und Name pro Jahr – und den Stand nach dem Import
    const Y = (D.settings.xlRowsY ??= {}), L = (D.settings.xlLast ??= {});
    for(const p of sel||[]){ const yr = String(p.year || p.months[0]?.slice(0,4) || ''); if(!yr || !p.months.some(m=>months.has(m))) continue;
      const rows = []; for(const x of p.pos){ const id = map[x.lab]; if(!isCat(id) || rows.some(y=>y.c===id)) continue;
        rows.push({c:id, lab:x.lab, sec:bdSecOf(x.sec)}); }
      if(rows.length) Y[yr] = rows; }
    for(const id of used) for(const m of months){ (L[id] ??= {})[m] = r2(+(D.plan[id]?.[m]) || 0); }
    for(const c of D.cats) if(!used.has(c.id) && L[c.id]) for(const m of months) delete L[c.id][m];
    D.settings.xlLastAt = todayIso();
    try{ dedupTransfers(); }catch(e){}
    calc(); save(); render();
  }catch(e){ console.warn(e); }
  return r;
})(xlsxApply3);

/* ---------- (4) Jahrestabelle wie die Excel ---------- */
var bdFmt = v => Math.abs(v) < 0.005 ? '–' : (Math.abs(v - Math.round(v)) > 0.004 ? chf(v) : chf0(v));
var bdXlDiff = (cid, ym) => { const L = D.settings?.xlLast?.[cid]; if(!L || !(ym in L)) return null; const now = +(D.plan?.[cid]?.[ym]) || 0; return Math.abs(now - L[ym]) > 0.5 ? L[ym] : null; };
bdXlHtml = function(year){
  const ms = Array.from({length:12}, (_,i)=>`${year}-${String(i+1).padStart(2,'0')}`), NN = ms.map(bdNums);
  const XR = D.settings?.xlRowsY?.[year] || null, xrAll = new Set((D.settings?.xlRows||[]).map(r=>r.c)), xlOn = !!XR || xrAll.size > 0;
  const inXl = id => XR ? XR.some(r=>r.c===id) : xrAll.has(id);
  const cats = new Map(); NN.forEach(N=>N.rows.forEach(r=>{ if(!cats.has(r.c.id)) cats.set(r.c.id, {c:r.c, s:r.s}); }));
  if(XR) for(const x of XR){ const c = D.cats.find(y=>y.id===x.c && !y.deleted); if(!c) continue; const s = x.sec || bdSec(c); cats.set(c.id, {c, s, lab:x.lab}); }
  const pos = {}; (XR || D.settings?.xlRows || []).forEach((r, i)=>{ if(!(r.c in pos)) pos[r.c] = i; });
  const sort = (a, b) => (a.c.id in pos ? pos[a.c.id] : 1e4 + D.cats.indexOf(a.c)) - (b.c.id in pos ? pos[b.c.id] : 1e4 + D.cats.indexOf(b.c));
  const val = (N, id) => N.rows.find(x=>x.c.id===id)?.v || 0;
  const secSum = (N, k) => [...cats.values()].filter(x=>x.s===k).reduce((a,x)=>a+val(N, x.c.id), 0);
  const aus = N => BD_SEC.reduce((a,s)=>a+secSum(N, s.k), 0);
  const cell = (v, cls='', attr='') => `<td class="num ${cls}" ${attr}>${bdFmt(v)}</td>`;
  const tot = f => cell(NN.reduce((a,N)=>a+f(N),0), 'tot');
  const row = (lab, f, cls='') => `<tr class="${cls}"><th>${lab}</th>${NN.map(N=>cell(f(N), f(N) < -0.5 ? 'neg' : '')).join('')}${tot(f)}</tr>`;
  let nDiff = 0;
  const body = BD_SEC.map(s=>{ const rs = [...cats.values()].filter(x=>x.s===s.k).sort(sort); if(!rs.length) return '';
    return `<tr class="bdsec" style="--sc:${s.c}"><th>${s.n}</th>${NN.map(N=>cell(secSum(N, s.k))).join('')}${tot(N=>secSum(N, s.k))}</tr>` +
      rs.map(({c, lab})=>{ const name = lab ? xlClean(lab) : c.name, other = lab && bkNorm(xlClean(lab))!==bkNorm(c.name);
        return `<tr><th><span class="bdcn">${esc(name)}</span>${other ? `<span class="bdsub">Kategorie: ${esc(c.name)}</span>` : ''}${xlOn && !inXl(c.id) ? '<span class="bdnx">nicht in der Excel-Tabelle</span>' : ''}</th>${ms.map((m, i)=>{ const r = NN[i].rows.find(x=>x.c.id===c.id), v = r ? r.v : 0, add = r ? r.add : 0, xd = bdXlDiff(c.id, m);
          if(xd!=null) nDiff++;
          const t = xd!=null ? `In der Excel: CHF ${bdFmt(xd)} – seither geändert` : add > 0.5 ? `davon CHF ${chf0(add)} aus Jahreskosten, Rechnungen oder Abos` : 'Antippen zum Ändern';
          return cell(v, (add > 0.5 ? 'plus ' : '') + (xd!=null ? 'xdiff' : ''), `data-act="budedit" data-c="${c.id}" data-ym="${m}" title="${esc(t)}"`); }).join('')}${tot(N=>val(N, c.id))}</tr>`; }).join(''); }).join('');
  const inc = N => N.inc, rest = N => N.inc - aus(N);
  return `<details class="card bdxl" id="bdxl" ${S.bdxlClosed ? '' : 'open'}><summary><h3>Budget ${year} – Aufbau wie deine Excel-Tabelle</h3></summary>
    <p class="small muted" style="margin:0 0 6px">${XR ? `Zeilen, Namen und Bereiche wie im Blatt ${year} deiner Excel${D.settings.xlLastAt ? ` (übernommen am ${fmtD(D.settings.xlLastAt)})` : ''}.` : 'Dieselben Zahlen wie oben, in der Reihenfolge deiner Tabelle.'} <span class="bdplus">Grün markiert</span> = enthält Jahreskosten, Rechnungen oder Abos. Antippen ändert den Betrag.${xlOn ? '' : ' Nach dem nächsten Excel-Import stehen die Zeilen genau wie in deiner Datei.'}</p>
    ${nDiff ? `<div class="hint row bdxlhint"><span class="sp"><b>${nDiff} Betr${nDiff===1?'ag weicht':'äge weichen'} von deiner Excel ab</b> (orange umrandet) – seit dem Import geändert.</span><button class="btn sm" data-act="bdxlreset" data-y="${year}">Wie in der Excel</button></div>` : ''}
    <div class="ytable bdxlt"><table><thead><tr><th></th>${ms.map(m=>`<th class="num">${MS[+m.slice(5)-1]}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>
      <tr class="bdsec" style="--sc:#5b6b82"><th>Übergeordnet</th>${ms.map(()=>'<td></td>').join('')}<td></td></tr>
      ${row('Restbetrag (nicht zugewiesen)', rest, 'bdrest')}${row('Einkommen (netto)', inc)}${row('Ausgaben', aus)}
      ${body}</tbody></table></div></details>`;
};
var fmtD = d => { try{ return new Date(d+'T12:00:00').toLocaleDateString('de-CH'); }catch(e){ return d; } };
document.addEventListener('click', e=>{ const b = e.target.closest?.('[data-act="bdxlreset"]'); if(!b || !D) return; e.stopPropagation();
  const L = D.settings?.xlLast || {}, y = b.dataset.y, snap = JSON.stringify(D); let n = 0;
  for(const id in L) for(const m in L[id]){ if(!m.startsWith(y)) continue; const now = +(D.plan?.[id]?.[m]) || 0; if(Math.abs(now - L[id][m]) <= 0.5) continue;
    (D.plan[id] ??= {}); if(L[id][m]) D.plan[id][m] = L[id][m]; else delete D.plan[id][m]; n++; }
  S.undo = {snap, label:`Budget ${y} wie in der Excel`}; calc(); save(); render(); toastMsg(`${n} Betr${n===1?'ag':'äge'} wie in der Excel`); }, true);

/* ---------- 1.97.4: Zwei Zeilen nie in dieselbe Kategorie ----------
   Ursache: Eine gelernte Zuordnung legte «Internet & TV» in die Kategorie «Mobile» – beide gehören
   zur selben Gruppe (Telefon & Internet), darum galt sie als passend. Folge: Mobile hatte beide Beträge,
   Internet & TV fehlte. Jetzt: Gehört eine Kategorie schon einer anderen Zeile desselben Blatts (oder trägt
   sie genau deren Namen), sucht die App für diese Zeile neu. */
xlDialog3 = (prev => function(plans){ S._xlTaken = {}; return prev(plans); })(xlDialog3);
xlAuto3 = (prev => function(lab, sec){
  let r = prev(lab, sec);
  try{
    const T = (S._xlTaken ??= {}), mine = S._xlSh?.[lab] || new Set(['?']);
    const clash = id => { if(!id || String(id).startsWith('_')) return false;
      const pre = S._xlPre?.[id]; if(pre && pre!==lab) return true;
      return (T[id]||[]).some(o=>o!==lab && [...(S._xlSh?.[o]||['?'])].some(s=>mine.has(s))); };
    if(clash(r)){
      const M = D.settings?.xlMap || {}, keep = M[lab]; delete M[lab]; S._xlUsed?.own?.[r]?.delete(lab);
      let r2; try{ r2 = prev(lab, sec); } finally { if(keep!==undefined) M[lab] = keep; }
      r = (r2 && !clash(r2) && (String(r2).startsWith('_') || xlNameFits(lab, D.cats.find(c=>c.id===r2)))) ? r2 : '_new';
    }
    if(r && !String(r).startsWith('_')) (T[r] ??= []).push(lab);
  }catch(e){ console.warn(e); }
  return r;
})(xlAuto3);

/* ---------- 1.97.4: «Internet & TV» und «Mobile» immer als eigene Budget-Zeilen ---------- */
var TEL_NET = /internet|\btv\b|fernseh/i, TEL_MOB = /mobile|handy|natel|mobilfunk/i;
var telCombined = c => TEL_NET.test(c.name||'') && TEL_MOB.test(c.name||'');
function ensureTelco(){
  const own = D.cats.filter(c=>!c.deleted && !c.wid && c.group!=='inc'), vis = own.filter(c=>!c.archived), pin = new Set(D.settings.bdPin || []); let ch = false;
  const pick = (rx, name) => {
    let c = vis.find(x=>rx.test(x.name||'') && !telCombined(x));
    if(!c){ c = own.find(x=>x.archived && rx.test(x.name||'') && !telCombined(x)); if(c){ c.archived = false; delete c.paidOff; ch = true; } }
    if(!c){ c = {id:'c'+uid(), name, group:'fix', acc:null, keep:true, need:'muss'}; D.cats.push(c); ch = true; }
    if(!c.xsec){ c.xsec = 'fix'; ch = true; }
    if(!pin.has(c.id)){ pin.add(c.id); ch = true; }
  };
  pick(/internet|\btv\b|fernseh|internet und tv/i, 'Internet & TV'); pick(TEL_MOB, 'Mobile');
  D.settings.bdPin = [...pin]; return ch;
}
calc = (prev => function(){ try{ if(D && !D.flags?.tel1974){ ensureTelco(); D.flags = {...(D.flags||{}), tel1974:true}; } }catch(e){} return prev(); })(calc);
// Angeheftete Zeilen stehen in der Jahrestabelle auch ohne Betrag (antippen = Betrag eintragen)
bdNums = (prev => function(ym){ const R = prev(ym);
  try{ const y = String(ym).slice(0,4), XR = D.settings?.xlRowsY?.[y] || [];
    const other = (c, rx) => D.cats.some(o=>o.id!==c.id && !o.archived && !o.deleted && !o.wid && rx.test(o.name||'') && !telCombined(o) &&
      (XR.some(r=>r.c===o.id) || Object.entries(D.plan?.[o.id]||{}).some(([m,v])=>m.startsWith(y) && +v)));
    for(const id of D.settings?.bdPin||[]){ if(R.rows.some(r=>r.c.id===id)) continue; const c = D.cats.find(x=>x.id===id && !x.archived && !x.deleted); if(!c) continue;
      const rx = TEL_MOB.test(c.name||'') ? TEL_MOB : TEL_NET; if(other(c, rx)) continue; R.rows.push({c, v:0, s:bdSec(c), add:0}); } }catch(e){}
  return R; })(bdNums);
