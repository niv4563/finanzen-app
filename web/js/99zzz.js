/* =====================================================================
   99zzz. VERSION 1.83.0 – RECHNUNGEN ZUM RICHTIGEN TAG, ABOS SICHER ERKENNEN,
          ALLES IM BUDGET, LOHNTAG MIT ÜBERSICHT UND ESSEN GESICHERT
   • Rechnungen: Fälligkeit aus dem Text («zahlbar bis», «innert 30 Tagen», «30 Tage netto»).
     Die App schlägt den besten Zahltag vor: den letzten Lohntag vor der Fälligkeit, sonst
     spätestens 2 Tage vorher (kein Wochenende). Kommende Zahlungen und «Bis zum Lohn» rechnen
     mit diesem Tag.
   • Budget statt effektiv: Rechnungen (Monat der Fälligkeit) und Abos (ab dem ersten erkannten
     Monat, auch rückwirkend) werden ins Budget ihrer Kategorie aufgenommen – nur so weit, wie das
     Budget sie nicht schon deckt. Nichts wird doppelt gezählt, nichts gebucht.
   • Abos: erkennt Anbieter auch in langen Bank-Texten (YouTube Premium, Spotify, Bumble, Netflix,
     Apple, Google …), auch bei leicht schwankenden Beträgen (Fremdwährung) und wöchentlicher
     Abrechnung. Geprüft wird über mehrere Monate; die Glocke meldet neue Abos.
   • Lohntag: Was bis zum nächsten Lohn zu zahlen ist, Geld fürs Essen fest reserviert, Vorsorge,
     und was danach frei ist. Reicht es nicht, hat Essen Vorrang – mit Vorschlägen, was warten kann.
   ===================================================================== */
var wdOf = d => new Date(d+'T12:00:00').getDay();
var noWeekend = d => { const w = wdOf(d); return w===6 ? dAdd(d,-1) : w===0 ? dAdd(d,-2) : d; };

/* ---------- Lohntage ---------- */
function paydays(until){
  const out = [], pd = nextPayday(), ls = typeof lastSalary==='function' ? lastSalary() : null;
  if(ls?.d) out.push(ls.d);
  if(pd?.d){ const day = +pd.d.slice(8); let ym = pd.d.slice(0,7), k = 0;
    while(k++<30){ const d = noWeekend(ym+'-'+String(Math.min(day, +mEnd(ym).slice(8))).padStart(2,'0')); if(d>until) break; if(!out.includes(d)) out.push(d); ym = ymAdd(ym,1); } }
  return out.sort();
}

/* ---------- Rechnungen: Fälligkeit aus dem Text ---------- */
function dueGuess(text){
  const t = String(text||'').replace(/\s+/g,' '), D2 = '(\\d{1,2})\\.\\s?(\\d{1,2})\\.\\s?(20\\d{2}|\\d{2})';
  const iso = (d,m,y) => `${y.length===2?'20'+y:y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
  let r = t.match(new RegExp('(?:zahlbar|f[äa]llig|zahlungsfrist|zahlungstermin|spätestens|spaetestens|bitte bis|bis zum|bis am|valuta|due date|payable by|[ée]ch[ée]ance)[^0-9]{0,30}'+D2, 'i'));
  if(r) return iso(r[1], r[2], r[3]);
  const n = t.match(/(?:innert|innerhalb(?: von)?|within|binnen)\s+(\d{1,3})\s*(?:tagen|tage|days|jours)/i) || t.match(/(\d{1,3})\s*tage\s*(?:netto|rein netto)/i);
  if(n){ const id = t.match(new RegExp('(?:rechnungsdatum|datum|date|vom|ausgestellt)[^0-9]{0,20}'+D2, 'i')); const base = id ? iso(id[1], id[2], id[3]) : todayIso();
    return dAdd(base, +n[1]); }
  return null;
}
docDialog = (prev => function(b, text){ try{ if(!b.due){ const d = dueGuess(text); if(d && d >= dAdd(todayIso(), -60)) b = {...b, due:d}; } }catch(e){} return prev(b, text); })(docDialog);

/* ---------- Rechnungen: bester Zahltag ---------- */
function billPay(b){
  const today = todayIso(), due = b.due || dAdd(b.added||today, 30), latest = noWeekend(dAdd(due, -2));
  if(latest < today) return {due, latest, opt:today, late: due < today, why: due < today ? 'überfällig – so bald wie möglich' : 'jetzt bezahlen'};
  const pds = paydays(latest).filter(p=>p<=latest), p = pds.at(-1);
  if(p && p >= today) return {due, latest, opt:p, pd:true, why:'am Lohntag'};
  if(p && p < today) return {due, latest, opt:today, now:true, why:'Lohn ist schon da'};
  return {due, latest, opt:latest, why:'spätestens'};
}
billRow = (prev => function(b){ const h = prev(b); if(b.status!=='offen') return h;
  const P = billPay(b), txt = P.late ? `<span class="neg">${P.why}</span>` : P.pd ? `Zahlen am Lohntag ${dShort(P.opt)} · spätestens ${dShort(P.latest)}` : P.now ? `Lohn ist schon da – zahlen bis spätestens ${dShort(P.latest)}` : `Zahlen bis spätestens ${dShort(P.latest)}`;
  const bud = !ownCat(b.cat) ? ' · <span class="neg">ohne Kategorie nicht im Budget</span>' : billIsYearly(b) ? ' · aus der Rückstellung Jahreskosten' : ' · im Budget '+esc(ymLabel((b.due||todayIso()).slice(0,7)));
  return h.replace(/(<b>[^<]*<\/b><div class="small muted">[\s\S]*?<\/div>)/, `$1<div class="small bpay">${txt}${bud}</div>`); })(billRow);
// Kommende Zahlungen: offene Rechnungen am besten Zahltag statt am Fälligkeitstag
upcoming = (prev => function(days=35){
  const today = todayIso(), until = dAdd(today, days), l = prev(days + 45);
  for(const x of l){ if(x.go!=='rechnungen' || x.payDue || /angewiesen/i.test(x.sub||'')) continue;
    const b = (D.bills||[]).find(y=>y.status==='offen' && (y.id===x.ref || (y.creditor===x.n && Math.abs(Math.abs(y.amount)-Math.abs(x.v))<0.01))); if(!b) continue;
    const P = billPay(b); x.d = P.opt; x.sub = `Rechnung · fällig ${dShort(P.due)}`; x.payDue = P.due; x.k = 'bill'; }
  return l.filter(x=>x.d<=until).sort((a,b)=>a.d.localeCompare(b.d));
})(upcoming);

/* ---------- Abos: Anbieter in langen Bank-Texten erkennen ---------- */
var ABO_BRANDS = [[/youtube/i,'YouTube Premium'],[/spotify/i,'Spotify'],[/netflix/i,'Netflix'],[/bumble/i,'Bumble'],[/tinder/i,'Tinder'],[/hinge/i,'Hinge'],[/happn/i,'Happn'],[/parship/i,'Parship'],
  [/disney/i,'Disney+'],[/paramount/i,'Paramount+'],[/crunchyroll/i,'Crunchyroll'],[/dazn/i,'DAZN'],[/zattoo/i,'Zattoo'],[/teleboy/i,'Teleboy'],[/blue ?tv/i,'blue TV'],[/deezer/i,'Deezer'],[/tidal/i,'Tidal'],
  [/icloud/i,'iCloud'],[/apple\.com|itunes|app ?store/i,'Apple'],[/google ?(one|storage|play|\*)/i,'Google'],[/microsoft|office ?365|xbox/i,'Microsoft'],[/adobe/i,'Adobe'],[/amazon ?prime|prime ?video/i,'Amazon Prime'],[/audible/i,'Audible'],[/kindle/i,'Kindle'],
  [/openai|chatgpt/i,'ChatGPT'],[/anthropic|claude\.ai/i,'Claude'],[/playstation|psn/i,'PlayStation'],[/nintendo/i,'Nintendo'],[/patreon/i,'Patreon'],[/duolingo/i,'Duolingo'],[/headspace/i,'Headspace'],[/\bcalm\b/i,'Calm'],
  [/strava/i,'Strava'],[/komoot/i,'Komoot'],[/garmin/i,'Garmin'],[/1password/i,'1Password'],[/proton/i,'Proton'],[/nord ?vpn/i,'NordVPN'],[/surfshark/i,'Surfshark'],[/dropbox/i,'Dropbox'],[/linkedin/i,'LinkedIn'],
  [/\bnzz\b/i,'NZZ'],[/blick\+?/i,'Blick'],[/tages-?anzeiger/i,'Tages-Anzeiger'],[/uber ?one/i,'Uber One'],[/canva/i,'Canva'],[/notion/i,'Notion'],[/grammarly/i,'Grammarly']];
function aboBrand(s){ for(const [rx, n] of ABO_BRANDS) if(rx.test(s)) return n; return null; }
var ABO_PRE = /^(kauf\/?\s*(online[- ]?shopping|dienstleistung|einkauf)?|einkauf|online[- ]?kauf|zahlung|lastschrift|debit|e-?commerce|kartenzahlung)\s*(vom\s*[\d.]+)?\s*/i;
function aboText(t){ return String(t.n||t.text||'')+' '+(t.note||''); }
function aboKeyOf(t){
  const s = aboText(t), b = aboBrand(s); if(b) return 'brand:'+bkNorm(b);
  let x = s.split(' · ')[0].replace(ABO_PRE,'').replace(/karten?[- ]?nr\.?\s*[x*\d]+/ig,'').replace(/\b[x*]{2,}\d+\b/ig,'');
  return bkNorm(typeof merchant==='function' ? merchant(x) : x).replace(/\bohne text\b/,'');
}
function aboScan(){ return acCache('aboscan', ()=>{
  const today = todayIso(), since = ymAdd(TODAY,-14)+'-01', by = {};
  for(const t of D.tx){ if(t.d<since || isTr(t) || t.c==='_inc') continue; const v = kSpend(t); if(!v || v<1) continue; const k = aboKeyOf(t); if(!k || k.length<3) continue;
    (by[k] ??= []).push({d:t.d, v, c:t.c, n:aboText(t)}); }
  const out = [];
  for(const [k, l0] of Object.entries(by)){
    const l = l0.sort((a,b)=>a.d.localeCompare(b.d)), brand = k.startsWith('brand:'), txt = k+' '+l.at(-1).n;
    if(!brand && AUTO_NOT.test(txt)) continue;
    // pro Monat zusammenzählen
    const pm = {}; for(const x of l) pm[x.d.slice(0,7)] = (pm[x.d.slice(0,7)]||0) + x.v;
    let ms = Object.keys(pm).sort(); if(!ms.length) continue;
    // nur die letzte zusammenhängende Folge (Lücke höchstens 1 Monat)
    let st = ms.length-1; while(st>0 && ymDiffN(ms[st-1], ms[st]) <= 2) st--; ms = ms.slice(st);
    const lastD = l.at(-1).d; if(dDiff(lastD, today) > 45) continue;                // nicht mehr aktiv
    const need = brand ? 2 : 3; if(ms.length < need) continue;
    const gaps = ms.slice(1).map((m,i)=>ymDiffN(ms[i], m)); if(gaps.filter(g=>g===1).length / Math.max(1,gaps.length) < 0.7) continue;
    const vals = ms.slice(-3).map(m=>pm[m]), mv = med(vals), lo = Math.min(...vals), hi = Math.max(...vals);
    if(!brand){ const cn = (ownCat(l.at(-1).c)?.name || catName(l.at(-1).c) || ''), r = catRule(cn), days = l.filter(x=>x.d.slice(0,7)>=ms[0]).map(x=>+x.d.slice(8));
      if(/restaurant|essen|lebensmittel|tank|kraftstoff|benzin|verkehr|miete|kranken|steuer/i.test(cn) || (r && (r.g==='leben' || r.g==='spar' || r.g==='schulden'))) continue;
      if(hi > lo*1.08 + 1) continue;                                                   // Abos kosten jeden Monat fast gleich viel
      if(Math.max(...days) - Math.min(...days) > 8) continue;                           // und kommen um den gleichen Tag
      if(mv > 60 && !AUTO_CAT.test(cn)) continue; }
    const inRun = l.filter(x=>x.d.slice(0,7) >= ms[0]), perMonth = inRun.length / ms.length;
    const cc = {}; for(const x of inRun) if(x.c && !['_offen','_tr','_inc'].includes(x.c)) cc[x.c] = (cc[x.c]||0)+1;
    out.push({key:k, who: brand ? aboBrand(l.at(-1).n) : niceName(String(l.at(-1).n).split(' · ')[0].replace(ABO_PRE,'').slice(0,40)), cat:Object.entries(cc).sort((a,b)=>b[1]-a[1])[0]?.[0] || '_offen',
      amount:r2(mv), freq:'M', weekly: perMonth >= 3.2, n:inRun.length, months:ms.length, first:ms[0], last:lastD, known:brand, day:+lastD.slice(8), next:dAdd(lastD, perMonth>=3.2?7:30)});
  }
  return out.sort((a,b)=>b.amount-a.amount);
}); }
var ymDiffN = (a, b) => (+b.slice(0,4) - +a.slice(0,4))*12 + (+b.slice(5) - +a.slice(5));
function aboKnown(r){ const k = r.key.replace(/^brand:/,''), w = bkNorm(r.who);
  return (D.abos||[]).some(a=>a.key===r.key || aboHit(a, {key:k, who:r.who}) || bkNorm(a.name).split(' ').filter(x=>x.length>=4).some(x=>w.includes(x))); }
autoFind = (prev => function(){
  const res = prev(), no = autoNo();
  try{ for(const r of aboScan()){
    if(aboKnown(r) || no[autoKey('abo', r.key)]) continue;
    if(res.abo.some(x=>x.key===r.key || bkNorm(x.who).includes(bkNorm(r.who).split(' ')[0]) || (Math.abs(x.amount-r.amount) <= 0.5 && (x.key||'').split(' ')[0]===(r.key.replace(/^brand:/,'').split(' ')[0])))) continue;
    res.abo.push(r); res.n++; } }catch(e){ console.warn(e); }
  return res;
})(autoFind);
// Abo aus dem Vorschlag: Beginn (Monat) und Kategorie gleich mitnehmen
autoDialog = (prev => function(only){
  const before = new Set((D.abos||[]).map(a=>a.id)); const r = prev(only);
  const dlg = $('#dlg'); const fix = () => { const R = S._auto; if(!R) return;
    for(const a of (D.abos||[]).filter(a=>!before.has(a.id) && a.auto)){ const x = R.abo.find(y=>y.key===a.key); if(!x) continue;
      if(x.first) a.from = x.first; if(x.cat && x.cat!=='_offen') a.txcat = x.cat; if(x.weekly) a.note = 'wöchentlich abgerechnet'; }
    S._obSig = null; };
  dlg?.addEventListener('close', ()=>setTimeout(fix, 0), {once:true});
  return r;
})(autoDialog);
// Glocke: neue Abos melden
notices = (prev => function(){ const out = prev();
  try{ const no = autoNo(), l = aboScan().filter(r=>!aboKnown(r) && !no[autoKey('abo', r.key)]);
    if(l.length) out.push({k:'aboscan'+l.map(r=>r.key).join(','), lvl:'info', t:`${l.length} ${l.length===1?'mögliches Abo':'mögliche Abos'} erkannt`, s:l.slice(0,4).map(r=>`${r.who} CHF ${chf(r.amount)}`).join(' · ')+(l.length>4?' …':''), go:'abos'}); }catch(e){}
  return out; })(notices);

/* ---------- Budget: bekannte Abos und Rechnungen aufnehmen ---------- */
var ownCat = id => { let c = D.cats.find(x=>x.id===id && !x.deleted); if(c?.wid) c = c.bud ? D.cats.find(x=>x.id===c.bud && !x.deleted) : null; return c && !['_offen','_tr','_inc'].includes(c.id) ? c : null; };
function aboCatDefault(){
  let c = D.cats.find(x=>!x.deleted && !x.archived && !x.wid && /^(abos|abonnemente?|streaming)\b/i.test(x.name||''));
  if(!c){ c = {id:'abos', name:'Abos', group:'freizeit', acc:null, keep:true, need:'will'}; if(!D.cats.some(x=>x.id==='abos')) D.cats.push(c); else c = D.cats.find(x=>x.id==='abos'); }
  return c;
}
function aboFill(a){
  const tk = aboTok(a).slice(0,2), since = ymAdd(TODAY,-14)+'-01';
  const hits = D.tx.filter(t=>t.d>=since && !isTr(t) && kSpend(t)>0 && (a.key ? aboKeyOf(t)===a.key || acMer(t)===a.key : false || tk.some(w=>(aboKeyOf(t)+' '+acMer(t)).includes(w)))).sort((x,y)=>x.d.localeCompare(y.d));
  if(!a.from){ let ms = [...new Set(hits.map(t=>t.d.slice(0,7)))].sort(), st = ms.length-1; while(st>0 && ymDiffN(ms[st-1], ms[st])<=2) st--; a.from = ms[st] || TODAY; }
  if(a.active===false && !a.until) a.until = hits.length ? hits.at(-1).d.slice(0,7) : ymAdd(TODAY,-1);
  if(a.active!==false && a.until) delete a.until;
  if(!a.txcat){ const cc = {}; for(const t of hits){ const c = ownCat(t.c); if(c) cc[c.id] = (cc[c.id]||0)+1; } const best = Object.entries(cc).sort((x,y)=>y[1]-x[1])[0]?.[0]; if(best) a.txcat = best; }
}
function aboBudCat(a){ return ownCat(a.bcat) || (a.txcat && ownCat(a.txcat) && /abo|abonn|streaming|software|medien|zeitung|unterhaltung|app|dating|fitness|handy|internet|tv/i.test(ownCat(a.txcat).name) ? ownCat(a.txcat) : null) || aboCatDefault(); }
var billIsYearly = b => (D.yearly||[]).some(y=>{ const yn = bkNorm(y.name).split(' ').filter(w=>w.length>=4), bn = bkNorm(b.creditor); return yn.some(w=>bn.includes(w)) || (y.cat && y.cat===b.cat && Math.abs((+y.amount||0)-b.amount) <= b.amount*0.1+2); });
function obNeed(){
  const need = {}, add = (c, m, v) => { if(!c || !v) return; ((need[c] ??= {})[m] = (need[c][m]||0) + v); };
  const end = (+TODAY.slice(0,4)+1)+'-12';
  for(const a of D.abos||[]){ if(!(+a.price>0)) continue; const c = aboBudCat(a)?.id, mon = a.interval==='J' ? a.price/12 : +a.price;
    let m = a.from || TODAY; const to = a.active===false ? (a.until || ymAdd(TODAY,-1)) : end; let k = 0;
    while(m <= to && k++ < 60){ add(c, m, mon); m = ymAdd(m,1); } }
  for(const b of D.bills||[]){ if(!(b.amount>0) || b.deleted) continue; const c = ownCat(b.cat); if(!c || billIsYearly(b)) continue; add(c.id, (b.due || b.added || todayIso()).slice(0,7), b.amount); }
  return need;
}
function obSync(){
  if(!D) return 0; for(const a of D.abos||[]) aboFill(a);
  const need = obNeed(), rec = (D.obBud ??= {}); let changed = 0;
  const keys = new Set([...Object.keys(need), ...Object.keys(rec)]);
  for(const c of keys){ const ms = new Set([...Object.keys(need[c]||{}), ...Object.keys(rec[c]||{})]);
    for(const m of ms){ const prevAdd = rec[c]?.[m] || 0, cur = +(D.plan[c]?.[m]) || 0, base = r2(Math.max(0, cur - prevAdd)), nd = r2(need[c]?.[m] || 0);
      const addV = r2(Math.max(0, nd - base)), nv = r2(base + addV);
      if(Math.abs(nv - cur) >= 0.01){ (D.plan[c] ??= {}); if(nv) D.plan[c][m] = nv; else delete D.plan[c][m]; changed++; }
      if(addV) (rec[c] ??= {})[m] = addV; else if(rec[c]){ delete rec[c][m]; if(!Object.keys(rec[c]).length) delete rec[c]; } } }
  return changed;
}
var obSig = () => TODAY + JSON.stringify((D.abos||[]).map(a=>[a.id,a.price,a.interval,a.active,a.from,a.bcat,a.key])) + JSON.stringify((D.bills||[]).map(b=>[b.id,b.amount,b.due,b.cat,b.deleted])) + (D.yearly||[]).length;
render = (prev => function(){
  try{ if(D && !S.locked){ const sg = obSig(); if(sg !== S._obSig){ S._obSig = sg; const n = obSync(); if(n){ try{ calc(); }catch(e){} save(); if(S._obInit) setTimeout(()=>toastMsg('Budget ergänzt: bekannte Abos und Rechnungen sind jetzt eingeplant'), 300); } S._obInit = true; } } }catch(e){ console.warn(e); }
  return prev.apply(this, arguments);
})(render);
// Abo bearbeiten: wählen, in welches Budget es zählt
aboDialog = (prev => function(a){ prev(a); if(!a) return; const ba = $('#ba')?.closest('label'); if(!ba) return;
  const cur = aboBudCat(a)?.id;
  ba.insertAdjacentHTML('afterend', `<label class="f">Zählt ins Budget von<select id="bbc">${D.cats.filter(c=>!c.deleted && !c.archived && !c.wid && !['_offen','_tr','_inc'].includes(c.id)).map(c=>`<option value="${c.id}" ${c.id===cur?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>
    <p class="small muted" style="margin:-4px 0 8px">Im Budget ab ${ymLabel(a.from||TODAY)}${a.active===false&&a.until?` bis ${ymLabel(a.until)}`:''}.</p>`);
  $('#bbc').addEventListener('change', e=>{ a.bcat = e.target.value; }); })(aboDialog);

/* ---------- Lohntag: was zu zahlen ist, Essen gesichert, was frei ist ---------- */
var FOOD_RX = /lebensmittel|groceries|supermarkt|nahrung|ern[äa]hrung|essen(?! gehen)|^food/i;
function foodCats(){ const own = D.cats.filter(c=>!c.deleted && !c.wid && FOOD_RX.test(c.name||'') && !/restaurant|ausw[äa]rts|gehen/i.test(c.name||'')).map(c=>c.id);
  const set = new Set(own); for(const c of D.cats) if(c.wid && (own.includes(c.bud) || (!c.bud && FOOD_RX.test(trCat(c.name||''))))) set.add(c.id); return {own, set}; }
function foodReserve(from, until){
  const F = foodCats(), days = Math.max(1, dDiff(from, until)), ym = from.slice(0,7), dim = +mEnd(ym).slice(8);
  const bud = F.own.reduce((s,id)=>s+(C.m[ym]?.plan?.[id]||0),0), budDay = bud/dim;
  const since = dAdd(from, -90), spent = D.tx.filter(t=>t.d>=since && t.d<from && F.set.has(t.c)).reduce((s,t)=>s+kSpend(t),0), histDay = spent/90;
  const perDay = Math.max(budDay, histDay);
  return {v:r2(perDay*days), perDay:r2(perDay), days, src: perDay===0 ? 'none' : budDay>=histDay ? 'budget' : 'hist', bud};
}
function payCycle(){
  const today = todayIso(), pd = nextPayday(), ls = typeof lastSalary==='function' ? lastSalary() : null, until = pd ? pd.d : mEnd(TODAY), days = Math.max(1, dDiff(today, until));
  const pay = upcoming(days+1).filter(x=>x.v>0 && x.d < until && !(x.c && foodCats().set.has(x.c)));
  const liquid = r2(activeAccs().filter(a=>!a.archived && (a.liquid||a.main) && !a.notgroschen && a.wtype!=='spar').reduce((s,a)=>s+accVal(a),0));
  const food = foodReserve(today, until), it = typeof ltItems==='function' ? ltItems() : [], done = ls ? ((PL().ltDone ??= {})[ls.d] || {}) : {};
  const itOpen = it.filter(x=>!done[x.k] && x.k!=='goenn');
  const sumPay = r2(pay.reduce((s,x)=>s+x.v,0)), sumIt = r2(itOpen.reduce((s,x)=>s+x.v,0));
  const free = r2(liquid - sumPay - food.v - sumIt);
  // was warten kann: Rechnungen mit Fälligkeit nach dem nächsten Lohn
  const canWait = pay.filter(x=>x.k==='bill' && x.payDue && x.payDue >= until);
  return {today, pd, ls, until, days, pay, sumPay, liquid, food, it, itOpen, done, sumIt, free, canWait, recent: ls && dDiff(ls.d, today) <= 4};
}
ltCard = function(onStart){
  const P = payCycle(); if(!P.pd && !P.ls) return ''; if(onStart && !P.recent) return '';
  const row = (l, sub, v, cls='') => `<div class="ltrow"><span class="sp"><b>${l}</b>${sub?`<em>${sub}</em>`:''}</span><b class="num ${cls}">CHF ${chf0(v)}</b></div>`;
  const foodTxt = P.food.src==='none' ? 'Noch kein Budget für Lebensmittel – bitte unter Budget festlegen' : `ca. CHF ${chf0(P.food.perDay)} pro Tag · ${P.food.days} Tage bis ${dShort(P.until)}${P.food.src==='hist'?' · nach deinen Einkäufen der letzten 3 Monate':' · nach deinem Budget'}`;
  let h = `<div class="card mt ltcard"><div class="row"><h3 class="sp" style="margin:0">${P.recent?'Lohn ist da – das ist bis zum nächsten Lohn zu tun':'Bis zum nächsten Lohn'}</h3><span class="small muted">${P.ls?`Lohn ${dShort(P.ls.d)} · CHF ${chf0(P.ls.v)}`:''}${P.pd?` · nächster ${dShort(P.pd.d)}`:''}</span></div>
    <p class="small muted" style="margin:4px 0 8px">Auf deinen Zahlungskonten: <b>CHF ${chf0(P.liquid)}</b>. Zuerst Rechnungen und Essen, dann Vorsorge – der Rest ist frei.</p>
    <h4 class="small" style="margin:8px 0 4px">1. Bezahlen bis ${dShort(P.until)}</h4>
    ${P.pay.length ? P.pay.map(x=>row(esc(x.n), `${dShort(x.d)}${x.sub?' · '+esc(x.sub):''}`, x.v)).join('') : '<p class="small muted" style="margin:0">Nichts Bekanntes – keine Rechnungen, Daueraufträge oder Abos bis dahin.</p>'}
    ${P.pay.length>1?row('Zusammen', '', P.sumPay):''}
    <h4 class="small" style="margin:10px 0 4px">2. Essen gesichert</h4>
    ${row('Für Lebensmittel reserviert', foodTxt, P.food.v, 'in')}`;
  if(P.it.length){ h += `<h4 class="small" style="margin:10px 0 4px">3. Vorsorgen</h4>` + P.it.map(x=>`<label class="ltrow"><input type="checkbox" data-act="ltdone" data-d="${P.ls?.d||''}" data-k="${x.k}" ${P.done[x.k]?'checked':''}><span class="sp"><b>${x.l}</b><em>${esc(x.why)}${x.to?' → '+esc(accName(x.to)):''}</em></span><b class="num">CHF ${chf0(x.v)}</b></label>`).join(''); }
  h += `<div class="ltrow ltrest"><span class="sp"><b>Frei für Alltag, Freizeit und Spontanes</b><em>nach Rechnungen, Essen${P.itOpen.length?' und Vorsorge':''}</em></span><b class="num ${P.free<0?'neg':'in'}">CHF ${chf0(P.free)}</b></div>`;
  if(P.free < 0){
    const tips = [];
    if(P.canWait.length) tips.push(`Diese Rechnungen können bis nach dem Lohn warten: ${P.canWait.map(x=>`${esc(x.n)} (fällig ${dShort(x.payDue)})`).join(', ')}.`);
    if(P.sumIt > 0) tips.push(`Vorsorge diesen Monat kleiner machen oder auslassen (CHF ${chf0(P.sumIt)}) – Essen hat Vorrang.`);
    tips.push(`Fehlt danach noch Geld: Dafür ist der Notgroschen da. Hol nur so viel, wie fürs Essen fehlt.`);
    h += `<div class="hint" style="margin-top:8px;display:block"><b>Essen hat Vorrang.</b> Es fehlen CHF ${chf0(-P.free)}.<ul class="small" style="margin:4px 0 0;padding-left:18px">${tips.map(t=>`<li>${t}</li>`).join('')}</ul></div>`;
  }
  h += `<div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap">${P.it.some(x=>x.to)?'<button class="btn sm" data-act="ltplans">Vorsorge als Daueraufträge anlegen</button>':''}${S.view!=='rechnungen'?'<button class="btn sm ghost" data-go="rechnungen">Rechnungen</button>':''}${onStart?'<button class="btn sm ghost" data-go="plan">Mein Plan</button>':''}</div></div>`;
  return h;
};
// «Bis zum Lohn»: Essen zuerst, Tippen zeigt die ganze Übersicht
cardPayday = function(){
  const P = payCycle(); if(!P.pd) return '';
  const after = r2(P.liquid - P.sumPay - P.food.v), perDay = after / Math.max(1, P.days);
  return `<div class="xcard payday" data-act="lohnplan" style="cursor:pointer"><div class="ah"><div><h3>Bis zum Lohn</h3><span class="small muted">noch ${P.days} Tag${P.days>1?'e':''} · nächster Lohn ${dShort(P.pd.d)}${P.pd.src==='auto'?' (geschätzt)':''}</span></div><span class="small muted">›</span></div>
    <div class="pdrow"><div><span class="small muted">frei pro Tag</span><b class="num ${perDay<0?'out':''}">CHF ${signChf(perDay)}</b></div>
      <div class="r"><span class="small muted">Konten ${chf0(P.liquid)} − Zahlungen ${chf0(P.sumPay)} − Essen ${chf0(P.food.v)}</span><b class="num ${after<0?'out':''}">CHF ${signChf(after)}</b></div></div>
    ${after<0?'<p class="small neg" style="margin:6px 0 0">Es wird knapp – tippen: was warten kann, damit Essen gesichert ist.</p>':`<p class="small muted" style="margin:6px 0 0">Essen bis zum Lohn ist gesichert (CHF ${chf0(P.food.v)}).</p>`}</div>`;
};
document.addEventListener('click', e=>{ const a = e.target.closest('[data-act="lohnplan"]'); if(!a || !D) return; e.stopPropagation();
  dialog(ltCard(false).replace('<div class="card mt ltcard">','<div class="ltcard">') + '<div class="acts"><button class="btn pri" data-dlg="cancel">Verstanden</button></div>'); }, true);
// Kommende Zahlungen: oben die Übersicht bis zum nächsten Lohn
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && ['kommend','plaene','rechnungen'].includes(S.view) && !$('#main .ltcard')){ const h = ltCard(false); if(h){ const m = $('#main'), anchor = m.querySelector('.stats') || m.querySelector('.card'); anchor ? anchor.insertAdjacentHTML('beforebegin', h) : m.insertAdjacentHTML('afterbegin', h); } } }catch(e){}
  return r; })(render);
