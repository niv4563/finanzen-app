/* 1.96 – Excel-Import: mehrere Jahresblätter, Abo-Liste, Schuldenliste – alle Positionen übernehmen */

/* ---- Zuordnung pro Blatt eindeutig (nicht über alle Jahre) ---- */
// Zwei Zeilen im selben Blatt bekommen nie still dieselbe Kategorie.
// Dieselbe (oder umbenannte) Position in verschiedenen Jahresblättern darf dieselbe Kategorie haben.
class XlUse {
  constructor(){ this.own = {}; }
  _sh(lab){ return S._xlSh?.[lab] || new Set(['?']); }
  _clash(id, lab){
    const mine = this._sh(lab);
    const others = [...(this.own[id]||[])];
    const pre = S._xlPre?.[id]; if(pre && pre!==lab) others.push(pre);
    return others.some(o => o!==lab && [...this._sh(o)].some(s=>mine.has(s)));
  }
  has(id){ return this._clash(id, S._xlCur); }
  add(id){ (this.own[id] ??= new Set()).add(S._xlCur); return this; }
}
xlDialog3 = (prev => function(plans){
  const sh = {}; for(const p of plans) for(const x of p.pos) (sh[x.lab] ??= new Set()).add(p.sheet);
  S._xlSh = sh;
  // gleichnamige Kategorie ist für genau diese Zeile reserviert
  const pre = {}; for(const lab of Object.keys(sh)){ const c = xlOwn().find(c=>bkNorm(c.name)===bkNorm(lab)); if(c && !pre[c.id]) pre[c.id] = lab; }
  S._xlPre = pre;
  return prev(plans);
})(xlDialog3);
var xlTok = s => fcTok(String(s||'')).filter(w=>w.length>=2);
// Sammelkategorie wie «Anbieter (Internet, TV & Handy)»: Eine einzelne Position daraus («Handy») bekommt eine eigene Kategorie.
function xlPartOf(lab, name){
  const m = String(name||'').match(/^(.*?)\(([^)]*)\)\s*$/); if(!m || !/[,&+\/]|\bund\b/.test(m[2])) return false;
  if(bkNorm(lab)===bkNorm(name)) return false;
  const a = xlTok(xlClean(lab)), base = xlTok(m[1]), items = xlTok(m[2]);
  return a.length>0 && a.every(w=>items.some(v=>v.slice(0,5)===w.slice(0,5))) && !a.some(w=>base.some(v=>v.slice(0,5)===w.slice(0,5)));
}
xlAuto3 = (prev => function(lab, sec){
  if(!(S._xlUsed instanceof XlUse)) S._xlUsed = new XlUse();
  S._xlCur = lab;
  let r = prev(lab, sec);
  const rc = r && !String(r).startsWith('_') ? xlOwn().find(c=>c.id===r) : null;
  if(rc && xlPartOf(lab, rc.name)){ S._xlUsed.own[rc.id]?.delete(lab); r = '_new'; }
  if(r==='_new'){
    // keine Vorlage-Kategorie vorhanden → ähnliche eigene Kategorie suchen (z. B. «Fitness» ↔ «… (Fitness)»)
    const base = lab.replace(/\s*\([^)]*\)\s*$/,''), g = xlGroup3(base, sec).g; let best = null, bs = 0;
    for(const c of xlOwn()){ if(xlPartOf(lab, c.name)) continue; let s = Math.max(xlSim(base, c.name), xlSim(lab, c.name)); if(s && c.group===g) s += 1; if(s>bs && !S._xlUsed.has(c.id)){ bs = s; best = c; } }
    if(bs>=2){ S._xlUsed.add(best.id); delete S._xlNew?.[lab]; r = best.id; }
    else {
      const N = (S._xlNew ??= {}), mine = S._xlSh?.[lab] || new Set();
      const nameOf = l => N[l]?.name || xlClean(l);
      // in einem anderen Jahresblatt schon als neue Kategorie vorgesehen (umbenannt) → dieselbe neue Kategorie
      const sameSheet = nm => Object.keys(N).some(o=>o!==lab && bkNorm(nameOf(o))===bkNorm(nm) && [...(S._xlSh?.[o]||[])].some(s=>mine.has(s)));
      let twin = null, ts = 0;
      for(const o of Object.keys(N)){ if(o===lab || [...(S._xlSh?.[o]||[])].some(s=>mine.has(s))) continue;
        const ob = o.replace(/\s*\([^)]*\)\s*$/,'');
        let s = Math.max(xlSim(base, nameOf(o)), xlSim(base, o), xlSim(lab, o), xlSim(ob, lab));
        if((N[o]?.g || xlGroup3(ob, '').g) !== (N[lab]?.g || xlGroup3(base, sec).g)) s = 0;
        if(s>ts && !sameSheet(nameOf(o))){ ts = s; twin = o; } }
      if(twin && ts>=2){ N[lab] = {...(N[twin]||xlGroup3(twin.replace(/\s*\([^)]*\)\s*$/,''), sec)), name:nameOf(twin)}; }
      else {
        // neuer Name: eigener Name der Zeile, wenn der Vorlagename nichts mit ihr gemeinsam hat
        const n = N[lab];
        if(n){ const a = xlTok(xlClean(lab)), b = xlTok(n.name);
          if(a.length && !a.some(w=>b.some(v=>v.slice(0,5)===w.slice(0,5)))) n.name = xlClean(lab); }
        else N[lab] = {...xlGroup3(base, sec), name:xlClean(lab)};
      }
    }
  }
  return r;
})(xlAuto3);

/* ---- Abo-Liste und Schuldenliste in der Datei erkennen ---- */
var XL_IV = /^(monatl|jährl|jaehrl|jahrl|quartal|halbjährl|halbjaehrl|wöchentl|woechentl)/i;
var xlIvOf = s => { s = String(s||'').toLowerCase();
  if(/^halbj/.test(s)) return 6; if(/^quartal/.test(s)) return 3; if(/^(jährl|jaehrl|jahrl)/.test(s)) return 12; if(/^(wöchentl|woechentl)/.test(s)) return 0.25; return 1; };
var xlTxt = v => typeof v==='string' ? v.trim() : (v && typeof v==='object' && typeof v.v==='string' ? v.v.trim() : '');
var xlVal = v => typeof v==='number' ? v : (v && typeof v==='object' && typeof v.v==='number' ? v.v : (typeof v==='string' && /^-?[\d'’ .,]+$/.test(v.trim()) ? xlNum(v) : NaN));
function xlFindAbos(sheets){
  const out = [];
  for(const sh of sheets){ const rows = sh.rows||[];
    // Kopfzeile mit «Name»/«Abo» und «Preis»/«Betrag»/«Abrechnung»
    let hr = -1, nc = -1;
    for(let i=0;i<Math.min(rows.length,15) && hr<0;i++){ const r = rows[i]||[];
      const t = r.map(xlTxt);
      const ni = t.findIndex(x=>/^(name|abo|abos|abonnement|dienst|anbieter)$/i.test(x));
      if(ni>=0 && t.some(x=>/preis|betrag|kosten|abrechnung|intervall/i.test(x))){ hr = i; nc = ni; } }
    if(hr<0 && !/abo/i.test(sh.name)) continue;
    const from = hr>=0 ? hr+1 : 0;
    for(let i=from;i<rows.length;i++){ const r = rows[i]||[];
      const ni = nc>=0 ? nc : r.findIndex(v=>xlTxt(v) && !XL_IV.test(xlTxt(v)) && isNaN(xlVal(v)));
      const name = ni>=0 ? xlTxt(r[ni]) : '';
      if(!name || XL_IV.test(name) || /^(total|summe|gesamt|name)$/i.test(name)) continue;
      const ivCell = r.find(v=>XL_IV.test(xlTxt(v)));
      if(!ivCell && hr<0) continue;
      let price = NaN; for(let j=ni+1;j<r.length;j++){ const n = xlVal(r[j]); if(isFinite(n)){ price = n; break; } }
      if(!isFinite(price)) continue;
      out.push({name, iv:xlIvOf(xlTxt(ivCell)), price:Math.abs(price), sheet:sh.name});
    }
  }
  const seen = new Set(); return out.filter(a=>{ const k = bkNorm(a.name); if(seen.has(k)) return false; seen.add(k); return true; });
}
function xlFindDebts(sheets){
  const out = [];
  for(const sh of sheets){ const rows = sh.rows||[];
    for(let i=0;i<rows.length;i++){ const r = rows[i]||[];
      const ci = r.findIndex(v=>/^(schulden|kredite|darlehen|schuldenliste|offene schulden)$/i.test(xlTxt(v)));
      if(ci<0) continue;
      // nur reine Liste: Zeile darunter hat Text + Betrag, keine Monatsköpfe in der Kopfzeile
      if(r.some(v=>xlMon && typeof xlMon==='function' && xlMon(xlTxt(v)))) continue;
      for(let k=i+1;k<rows.length;k++){ const q = rows[k]||[];
        const name = xlTxt(q[ci]) || xlTxt(q[ci-1]);
        if(!name){ if(q.every(v=>v==null||v==='')) break; continue; }
        if(/^(total|summe|gesamt)$/i.test(name)) break;
        let amt = NaN; for(let j=ci;j<q.length;j++){ const n = xlVal(q[j]); if(isFinite(n)){ amt = n; break; } }
        if(!isFinite(amt)) break;
        out.push({name, amt:Math.abs(amt), sheet:sh.name}); }
    }
  }
  return out;
}
var xlMon = typeof xlMon==='function' ? xlMon : (s => /^(jan|feb|mär|maer|mar|apr|mai|jun|jul|aug|sep|okt|nov|dez)/i.test(String(s||'').trim()));
var xlAboHave = a => (D.abos||[]).find(x=>bkNorm(x.name)===bkNorm(a.name));
var xlDebtHave = d => D.accounts.find(x=>!x.archived && (bkNorm(x.name)===bkNorm(d.name) || (x.kind==='debt' || /kredit|darlehen|leasing/i.test(x.name)) && xlSim(d.name, x.name)>=4));

xlsxPlans3 = (prev => function(sheets){
  try{ S._xlX = {abos:xlFindAbos(sheets), debts:xlFindDebts(sheets), abosOn:true, debtsOn:true}; }catch(e){ console.warn(e); S._xlX = null; }
  return prev(sheets);
})(xlsxPlans3);

/* ---- Dialog: Abos und Schulden mit anzeigen ---- */
xlDialog3 = (prev => function(plans){
  const r = prev(plans), X = S._xlX;
  try{
    if(X && (X.abos.length || X.debts.length)){
      const nA = X.abos.filter(a=>!xlAboHave(a)).length, nD = X.debts.filter(d=>!xlDebtHave(d)).length;
      const mon = a => a.price / a.iv;
      const html = `<div class="card x96" style="padding:10px 12px;margin:8px 0">
        ${X.abos.length?`<label class="li acl"><span class="sp"><b>Abos übernehmen</b><br><span class="small muted">${X.abos.length} Abo${X.abos.length===1?'':'s'} in der Datei, ${nA} neu · zusammen CHF ${chf0(X.abos.reduce((s,a)=>s+mon(a),0))} pro Monat. Abos mit Preis 0 werden pausiert übernommen.</span></span><input type="checkbox" class="sw" id="x96a" checked></label>`:''}
        ${X.debts.length?`<label class="li acl"><span class="sp"><b>Schuldenliste übernehmen</b><br><span class="small muted">${X.debts.length} Position${X.debts.length===1?'':'en'}, ${nD} neu als Schulden-Konto · Stand aus der Datei, später unter Konten & Schulden anpassbar.</span></span><input type="checkbox" class="sw" id="x96d" checked></label>`:''}
        <details><summary class="small">Liste ansehen</summary><div class="small">${X.abos.map(a=>`<div class="li"><span class="sp">${esc(a.name)}${xlAboHave(a)?' <span class="muted">· schon vorhanden</span>':''}</span><span class="num">${chf(a.price)} ${a.iv===12?'/Jahr':a.iv===3?'/Quartal':a.iv===6?'/Halbjahr':'/Mt'}</span></div>`).join('')}${X.debts.map(d=>`<div class="li"><span class="sp">${esc(d.name)} <span class="muted">· Schulden${xlDebtHave(d)?' · Konto vorhanden':''}</span></span><span class="num">${chf(d.amt)}</span></div>`).join('')}</div></details></div>`;
      const anchor = [...document.querySelectorAll('#dlg b.small')].find(b=>/automatisch verknüpfen/.test(b.textContent));
      if(anchor) anchor.insertAdjacentHTML('beforebegin', html);
      $('#x96a')?.addEventListener('change', e=>{ X.abosOn = e.target.checked; });
      $('#x96d')?.addEventListener('change', e=>{ X.debtsOn = e.target.checked; });
      const ul = document.querySelector('#dlg .card ul');
      if(ul) ul.insertAdjacentHTML('beforeend', `<li>${[X.abos.length?`Abo-Liste (${X.abos.length})`:'', X.debts.length?`Schuldenliste (${X.debts.length})`:''].filter(Boolean).join(' und ')} gefunden</li>`);
    }
  }catch(e){ console.warn(e); }
  return r;
})(xlDialog3);

/* ---- Übernehmen ---- */
function xlApplyExtras(){
  const X = S._xlX; if(!X) return [];
  const msg = [];
  if(X.abosOn && X.abos.length){
    D.abos ??= []; const acc = (D.accounts.find(x=>x.abos && !x.archived) || D.accounts.find(x=>x.main) || D.accounts[0])?.id; let n = 0, u = 0;
    for(const a of X.abos){
      const interval = a.iv>=12 ? 'J' : 'M', price = a.iv>=12 ? a.price : +(a.price / a.iv).toFixed(2);
      const ex = xlAboHave(a);
      if(ex){ if(+ex.price!==price || ex.interval!==interval){ ex.price = price; ex.interval = interval; u++; } if(price>0 && ex.active===false && ex.xl96) ex.active = true; continue; }
      D.abos.push({id:'a'+uid(), name:a.name, interval, price, acc, active:price>0, xl96:1}); n++;
    }
    if(n || u) msg.push(`Abos: ${n} neu${u?`, ${u} Preis${u===1?'':'e'} aktualisiert`:''}`);
  }
  if(X.debtsOn && X.debts.length){ let n = 0;
    for(const d of X.debts){ if(xlDebtHave(d)) continue;
      D.accounts.push({id:'k'+uid(), name:d.name, kind:'debt', rate:0, startYm:TODAY, start:-d.amt, out:0, outM:{}, abos:false, liquid:false}); n++; }
    if(n) msg.push(`Schulden: ${n} ${n===1?'Konto':'Konten'} angelegt (Stand ${ymLabel(TODAY)})`);
  }
  S._xlX = null;
  return msg;
}
// Abos aus der Liste zählen ins Budget der Excel-Zeile mit «Abos» (statt einer zusätzlichen Kategorie)
aboCatDefault = (prev => function(){ const lab = S._xlAboLab, id = lab && S._xlMapRef?.[lab]; const c = id && !String(id).startsWith('_') && ownCat(id); return c || prev(); })(aboCatDefault);
xlsxApply3 = (prev => function(sel, von, bis, map, mapping, o){
  let msg = [];
  // Alle Positionen übernehmen: auch Zeilen ohne Betrag im Zeitraum bekommen ihre Kategorie (Budget 0), sofern ihr Blatt im Zeitraum liegt
  try{ for(const m of mapping||[]){ const cur = map[m.lab]; if(cur && !String(cur).startsWith('_') && D.cats.some(c=>c.id===cur)){ (D.settings.xlMap ??= {})[m.lab] = cur; continue; } if(cur!=='_new') continue;
      const ps = (sel||[]).filter(p=>p.pos.some(x=>x.lab===m.lab) && p.months.some(ym=>ym>=von && ym<=bis)); if(!ps.length) continue;
      const has = ps.some(p=>p.pos.some(x=>x.lab===m.lab && Object.entries(x.vals).some(([ym,v])=>ym>=von && ym<=bis && v))); if(has) continue;
      const n = S._xlNew?.[m.lab], nm = (n?.name || xlClean(m.lab)).slice(0,40), ex = xlOwn().find(c=>bkNorm(c.name)===bkNorm(nm));
      if(ex){ map[m.lab] = ex.id; continue; }
      const gi = n || xlGroup3(nm, m.sec), id = 'c'+uid(); const c = {id, name:nm, group:gi.g, acc:null, keep:true, need:gi.n}; if(gi.pw) c.pw = true;
      D.cats.push(c); map[m.lab] = id; (D.settings.xlMap ??= {})[m.lab] = id; } }catch(e){ console.warn(e); }
  S._xlMapRef = map; S._xlAboLab = (mapping||[]).find(m=>/(^|[\s,(])abos?\b|abonnement/i.test(m.lab) && map[m.lab]!=='_skip')?.lab || null;
  try{ msg = xlApplyExtras(); }catch(e){ console.warn(e); }
  let r;
  try{ r = prev.apply(this, arguments); }
  finally{ const id = S._xlAboLab && map[S._xlAboLab], c = id && !String(id).startsWith('_') && ownCat(id);
    if(c){ for(const a of D.abos||[]) if(a.xl96 && !a.bcat) a.bcat = c.id;
      const tot = (D.abos||[]).filter(a=>a.active!==false && +a.price>0 && aboBudCat(a)?.id===c.id).reduce((s,a)=>s+(a.interval==='J'?a.price/12:+a.price),0);
      const from = TODAY < von ? von : TODAY, vals = {};
      for(const p of sel||[]) for(const x of p.pos) if(x.lab===S._xlAboLab) Object.assign(vals, x.vals);
      const m0 = Object.keys(vals).filter(m=>m>=from && m<=bis && +vals[m]>0).sort()[0], ex = m0 ? +vals[m0] : NaN;
      if(isFinite(ex) && tot > ex + 1) msg.push(`Abos zusammen CHF ${chf0(tot)} pro Monat – in der Excel stehen nur CHF ${chf0(ex)}. Das Budget «${c.name}» wird darum auf die echten Abo-Kosten gesetzt.`); }
    S._xlMapRef = null; S._xlAboLab = null; }
  if(msg.length){ save(); calc();
    setTimeout(()=>{ const ul = document.querySelector('#dlg ul'); if(ul && /Budget übernommen/.test($('#dlg')?.innerText||'')) ul.insertAdjacentHTML('beforeend', msg.map(t=>`<li>${esc(t)}</li>`).join('')); }, o?.flow ? 650 : 120); }
  return r;
})(xlsxApply3);
