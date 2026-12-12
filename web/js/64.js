/* =====================================================================
   66. GERÄTE-ABGLEICH OHNE VERLUSTE (Drei-Wege-Abgleich)
   Bisher galt beim Abgleich: Wer zuletzt gespeichert hat, gewinnt – für alles ausser den Buchungen.
   Das Handy speichert laufend (z. B. neue Kontostände aus Wallet) und überschrieb so Änderungen vom PC
   an Budget, geplanten Zahlungen, Kategorien usw.
   Neu merkt sich jedes Gerät den zuletzt gemeinsamen Stand («Basis»). Beim Abgleich wird pro Feld
   entschieden: nur hier geändert → das gilt; nur dort geändert → das gilt; beide geändert → das neuere.
   Gilt auch für einzelne Buchungen (z. B. Kategorie am PC geändert).
   ===================================================================== */
var SB_ARR = ['tx','wishes','goals','yearly','abos','acts'];
var SB_SKIP = new Set(['sync','walletSync','alerts','_p','_sb','del','savedAt','v','syncConf']);
SYNC_SKIP.add('_sb'); SYNC_SKIP.add('syncConf');
var sbHash = s => { let h = 5381; for(let i=0;i<s.length;i++) h = ((h<<5)+h+s.charCodeAt(i))|0; return (h>>>0).toString(36)+s.length.toString(36); };
var sbJ = x => JSON.stringify(x, (k,v)=>k==='_p'?undefined:v);
function sbSnap(d){
  const b = {}, h = {};
  for(const [k,v] of Object.entries(d)) if(!SB_SKIP.has(k) && !SB_ARR.includes(k)) b[k] = v;
  for(const k of SB_ARR){ const m = h[k] = {}; for(const x of d[k]||[]) if(x?.id!=null) m[x.id] = sbHash(sbJ(x)); }
  return {b: JSON.parse(sbJ(b)), h, at: new Date().toISOString()};
}
var sbEq = (a,b) => a===b || (a!==undefined && b!==undefined && sbJ(a)===sbJ(b));
var sbObj = x => x && typeof x==='object' && !Array.isArray(x);
var sbIdArr = a => Array.isArray(a) && a.length>0 && a.every(x=>sbObj(x) && x.id!=null);
function sbM3(b, l, r, pr, path){ path = path || [];
  if(sbEq(l,r)) return l;
  if(b!==undefined || l===undefined || r===undefined){
    if(sbEq(l,b)) return r;          // nur auf dem anderen Gerät geändert
    if(sbEq(r,b)) return l;          // nur hier geändert
  }
  if(sbObj(l) && sbObj(r)){ const o = {}, bb = sbObj(b) ? b : {};
    for(const k of new Set([...Object.keys(l), ...Object.keys(r)])){ const v = sbM3(bb[k], l[k], r[k], pr, [...path, k]); if(v!==undefined) o[k] = v; } return o; }
  if((sbIdArr(l)||!l?.length) && (sbIdArr(r)||!r?.length) && Array.isArray(l) && Array.isArray(r)){
    const bm = new Map((Array.isArray(b)?b:[]).filter(sbObj).map(x=>[x.id,x])), lm = new Map(l.map(x=>[x.id,x])), rm = new Map(r.map(x=>[x.id,x]));
    const ids = [...l.map(x=>x.id), ...r.map(x=>x.id).filter(id=>!lm.has(id))], out = [];
    for(const id of ids){ const v = sbM3(bm.get(id), lm.get(id), rm.get(id), pr, [...path, {id}]); if(v!==undefined) out.push(v); }
    return out;
  }
  sbNote(path, l, r, pr);            // beide geändert: neuerer Stand gilt vorläufig, Finanzwerte werden zur Prüfung gemeldet
  return pr ? r : l;
}
mergeData = (prev => function(local, remote){
  const out = prev(local, remote), base = local?._sb;
  if(!base?.b || !remote){
    if(out && local?.syncConf) out.syncConf = local.syncConf;
    // Erster Abgleich ohne gemeinsamen Stand (KI-016): abweichende Finanzwerte melden, statt sie still zu überschreiben.
    // Ein frisch eingerichtetes Gerät (noch keine eigenen Buchungen) übernimmt einfach den anderen Stand.
    try{ if(out && remote && local?.tx?.length && remote.tx?.length){ SB_NEW = []; sbDiff(local, remote, out, []); if(SB_NEW.length) out.syncConf = sbConfMerge(local.syncConf, SB_NEW); } }catch(e){}
    return out;
  }
  SB_NEW = [];
  try{
    const pr = (remote.savedAt||'') > (local.savedAt||'');
    for(const k of new Set([...Object.keys(local), ...Object.keys(remote)])){
      if(SB_SKIP.has(k) || SB_ARR.includes(k)) continue;
      const v = sbM3(base.b[k], local[k], remote[k], pr, [k]);
      if(v===undefined) delete out[k]; else out[k] = JSON.parse(sbJ(v));
    }
    // einzelne Buchungen, Wünsche usw.: nur dort geändert → das gilt
    for(const k of SB_ARR){ const bh = base.h?.[k] || {}, lm = new Map((local[k]||[]).map(x=>[x.id,x])), rm = new Map((remote[k]||[]).map(x=>[x.id,x]));
      out[k] = (out[k]||[]).map(x=>{ const L = lm.get(x.id), R = rm.get(x.id); if(!L || !R) return x; const hl = sbHash(sbJ(L)), hr = sbHash(sbJ(R)); if(hl===hr) return x;
        if(bh[x.id]===hl) return JSON.parse(sbJ(R)); if(bh[x.id]===hr) return JSON.parse(sbJ(L));
        sbNote([k, {id:x.id}], L, R, pr); return x; }); }
    out._sb = local._sb;
    out.syncConf = sbConfMerge(local.syncConf, SB_NEW);
    return migrate(out);
  }catch(e){ return out; }
})(mergeData);
// Nach erfolgreichem Abgleich: aktueller Stand = gemeinsame Basis
function sbAfter(){ if(D && D.sync && !D.sync.err && !D.sync.dirty && D.sync.rev && D._sb?.rev!==D.sync.rev){ D._sb = {...sbSnap(D), rev:D.sync.rev}; S.noDirty = true; save(); S.noDirty = false; } }
if(typeof ghSync==='function') ghSync = (prev => async function(...a){ const r = await prev.apply(this, a); try{ sbAfter(); }catch(e){} return r; })(ghSync);
if(typeof syncNow==='function') syncNow = (prev => async function(...a){ const r = await prev.apply(this, a); try{ sbAfter(); }catch(e){} return r; })(syncNow);

/* ---------------------------------------------------------------------
   Konflikte bei Finanzwerten nicht still überschreiben (LifePilot KI-001)
   Haben beide Geräte seit dem letzten gemeinsamen Stand DENSELBEN Finanzwert
   geändert, gilt vorläufig der neuere Stand – die andere Version wird aber
   aufbewahrt und unter Einstellungen › Geräte-Abgleich zur Entscheidung gezeigt.
   Die Liste bleibt auf diesem Gerät (wird nicht synchronisiert).
   --------------------------------------------------------------------- */
var SB_FIN = {income:'Einkommen', plan:'Budget', ist:'Ist-Wert', accounts:'Konto', cats:'Kategorie', incSide:'Nebeneinkommen',
              tx:'Buchung', abos:'Abo', yearly:'Jährliche Zahlung', goals:'Sparziel'};
var SB_NEW = [];
var sbPathKey = p => p.map(x=>typeof x==='object' ? '#'+x.id : String(x)).join('/');
function sbNote(path, l, r, pr){
  if(!path?.length || !SB_FIN[path[0]] || l===undefined || r===undefined) return;
  SB_NEW.push({k: sbPathKey(path), path: JSON.parse(JSON.stringify(path)), mine: JSON.parse(sbJ(l)), theirs: JSON.parse(sbJ(r)),
               kept: pr ? 'theirs' : 'mine', at: new Date().toISOString()});
}
// Unterschiede zweier Stände ohne gemeinsame Basis: nur Werte, die auf BEIDEN Seiten vorhanden und verschieden sind.
function sbGet(root, path){ let o = root; for(const s of path){ if(o == null) return undefined; o = typeof s === 'object' ? (Array.isArray(o) ? o.find(x => x?.id === s.id) : undefined) : o[s]; } return o; }
function sbDiff(l, r, out, path){
  if(l === undefined || r === undefined || sbEq(l, r)) return;
  if(!path.length){ for(const k of Object.keys(SB_FIN)) sbDiff(l[k], r[k], out, [k]); return; }
  const isRec = a => Array.isArray(a) && a.every(x => x && typeof x === 'object' && x.id != null);
  if(isRec(l) && isRec(r)){ const rm = new Map(r.map(x => [x.id, x])); for(const x of l) if(rm.has(x.id)) sbDiff(x, rm.get(x.id), out, [...path, { id: x.id }]); return; }
  const obj = v => v && typeof v === 'object' && !Array.isArray(v);
  if(obj(l) && obj(r) && typeof path[path.length - 1] !== 'object'){ for(const k of Object.keys(l)) if(k in r) sbDiff(l[k], r[k], out, [...path, k]); return; }
  sbNote(path, l, r, sbEq(sbGet(out, path), r));
}
function sbConfMerge(old, add){
  const m = new Map(); for(const c of [...(old||[]), ...(add||[])]) if(c?.k) m.set(c.k, c);
  const a = [...m.values()]; return a.length ? a.slice(-50) : undefined;
}
// Wert an einem Pfad setzen (Objekt-Schlüssel oder Listeneintrag {id})
function sbSet(root, path, val){
  let o = root;
  for(let i=0;i<path.length-1;i++){ const s = path[i];
    if(typeof s==='object'){ o = (o||[]).find(x=>x?.id===s.id); } else { o[s] ??= (typeof path[i+1]==='object' ? [] : {}); o = o[s]; }
    if(o==null) return false; }
  const last = path[path.length-1];
  if(typeof last==='object'){ if(!Array.isArray(o)) return false; const i = o.findIndex(x=>x?.id===last.id);
    if(val===undefined){ if(i>=0) o.splice(i,1); } else if(i>=0) o[i] = val; else o.push(val); }
  else { if(val===undefined) delete o[last]; else o[last] = val; }
  return true;
}
function sbLabel(c){
  const p = c.path, t = SB_FIN[p[0]] || p[0];
  try{
    if(p[0]==='plan' && p.length>=3) return `${t} «${catName(p[1])}» · ${ymLabel(p[2])}`;
    if((p[0]==='income' || p[0]==='ist') && p.length>=2 && /^\d{4}-\d{2}$/.test(p[1])) return `${t} · ${ymLabel(p[1])}`;
    if(typeof p[1]==='object'){ const v = c.mine || c.theirs || {}; const n = v.name || v.n || p[1].id;
      return `${t} «${n}»${v.d ? ' · '+v.d : ''}${p.length>2 ? ' · '+p.slice(2).map(x=>typeof x==='object'?x.id:x).join(' › ') : ''}`; }
  }catch(e){}
  return `${t} · ${p.slice(1).map(x=>typeof x==='object'?x.id:x).join(' › ')}`;
}
function sbVal(v){
  if(v==null) return '–';
  if(typeof v==='number') return 'CHF '+chf(v);
  if(typeof v!=='object') return esc(String(v));
  const parts = [];
  if(v.d) parts.push(esc(v.d)); if(v.n || v.name) parts.push(esc(v.n || v.name));
  if(typeof v.a==='number') parts.push('CHF '+chf(v.a)); if(typeof v.amount==='number') parts.push('CHF '+chf(v.amount));
  if(v.c) parts.push(esc(catName(v.c)));
  return parts.length ? parts.join(' · ') : esc(JSON.stringify(v).slice(0,80));
}
function sbConfCard(){
  const L = D?.syncConf || []; if(!L.length) return '';
  return `<div class="card" id="sbconf"><h3>Abgleich: ${L.length} Wert${L.length===1?'':'e'} auf zwei Geräten verschieden geändert</h3>
    <p class="small muted">Beide Geräte haben denselben Wert geändert. Vorläufig gilt der neuere Stand. Bitte wähle, welche Version stimmt – nichts wird ohne deine Wahl verworfen.</p>
    ${L.map((c,i)=>{ const cur = c.kept==='theirs' ? c.theirs : c.mine, alt = c.kept==='theirs' ? c.mine : c.theirs;
      return `<div class="syncrow" style="padding:6px 0;border-top:1px solid var(--line,#ddd)"><b>${esc(sbLabel(c))}</b>
      <div class="small">Gilt jetzt: ${sbVal(cur)}<br>Andere Version: ${sbVal(alt)}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap;margin-top:4px"><button class="btn sm pri" data-act="sbkeep" data-i="${i}">Gilt jetzt ist richtig</button><button class="btn sm" data-act="sbtake" data-i="${i}">Andere Version übernehmen</button></div></div>`; }).join('')}
  </div>`;
}
syncCard = (prev => function(){ const h = prev.apply(this, arguments); try{ return h + sbConfCard(); }catch(e){ return h; } })(syncCard);
document.addEventListener('click', e=>{
  const a = e.target.closest('[data-act="sbkeep"],[data-act="sbtake"]'); if(!a || !D?.syncConf) return;
  e.stopPropagation(); e.preventDefault();
  const i = +a.dataset.i, c = D.syncConf[i]; if(!c) return;
  if(a.dataset.act==='sbtake'){ const alt = c.kept==='theirs' ? c.mine : c.theirs; if(!sbSet(D, c.path, JSON.parse(JSON.stringify(alt)))){ toastMsg('Wert nicht mehr vorhanden – nichts geändert'); return; } }
  D.syncConf.splice(i,1); if(!D.syncConf.length) delete D.syncConf;
  calc(); save(); render(); toastMsg(a.dataset.act==='sbtake' ? 'Andere Version übernommen' : 'Bestätigt');
}, true);
// Nach dem Abgleich auf neue Konflikte hinweisen
if(typeof ghSync==='function') ghSync = (prev => async function(...a){ const n0 = D?.syncConf?.length||0; const r = await prev.apply(this, a);
  try{ const n = D?.syncConf?.length||0; if(n > n0) toastMsg(n+' Wert'+(n===1?'':'e')+' auf zwei Geräten verschieden geändert – bitte unter Einstellungen › Geräte-Abgleich prüfen'); }catch(e){} return r; })(ghSync);
