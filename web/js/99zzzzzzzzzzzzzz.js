/* =====================================================================
   1.94.0  VORAUSSCHAU – VERHALTEN ERKENNEN, KURZ- UND LANGFRISTIG SCHÄTZEN
   Berater › Vorausschau
   - Selbstkorrektur: Die tägliche Schätzung (1.39) wird an den letzten Monaten
     nachgeprüft (Rückrechnung). Lag sie bei einer Kategorie regelmässig zu tief
     oder zu hoch, wird sie automatisch angepasst (höchstens −20 % / +30 %).
   - Frühwarnung: Kategorien, die seit 3 Monaten deutlich mehr kosten als vorher,
     Ausgaben wachsen schneller als das Einkommen, Kreditkarte wächst, Ratenkäufe,
     Monat im Minus, Reserve knapp, Wohnkosten hoch.
   - Langfristig: Vermögen in 1, 3, 5 und 10 Jahren – wie die letzten 12 Monate,
     wie die letzten 3 Monate und wenn sich der Trend fortsetzt. Ohne Zins/Rendite.
   - Tipps nur aus deinen Zahlen und Richtwerten von Budgetberatung Schweiz und
     Schuldenberatung Schweiz. Keine Anlageprodukte, keine Kredite.
   Alles wird auf dem Gerät gerechnet; es geht nichts ins Internet.
   ===================================================================== */
var VS_SRC = {eigen:'aus deinen Buchungen', bbs:'Richtwert Budgetberatung Schweiz', sbs:'Erfahrung der Schuldenberatung Schweiz', regel:'bewährte Faustregel'};
var vsCache = {k:null, v:null};
var vsBhRaw = bhModel;
var vsMed = a => { const s = [...a].sort((x, y)=>x-y), n = s.length; return !n ? 0 : n%2 ? s[(n-1)/2] : (s[n/2-1]+s[n/2])/2; };
var vsAvg = (o, l) => l.length ? l.reduce((s, m)=>s+(o[m]||0), 0)/l.length : 0;
var vsMoney = v => v==null || !isFinite(v) ? '–' : (v < 0 ? '−' : '') + 'CHF ' + chf0(Math.abs(v));
var vsPct = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.round(Math.abs(v)*100) + ' %';

function vsData(){
  const key = TODAY+'|'+D.tx.length+'|'+(D.savedAt||'');
  if(vsCache.k===key) return vsCache.v;
  try{ vsBhRaw(); }catch(e){}
  const first = D.tx.reduce((m, t)=>t.d<m ? t.d : m, '9999').slice(0,7), ms = [];
  for(let ym=ymAdd(TODAY,-1); ms.length<24 && ym>=first; ym=ymAdd(ym,-1)) ms.unshift(ym);
  // Einkommen und Ausgaben nach Lohnmonat (vom Lohntag bis zum Tag davor), damit jeder Lohn in seinem Monat steht
  const per = []; for(let k=-1; per.length<24; k--){ const P = _lmPeriod(k); if(P.to < first+'-01') break; per.unshift(P); }
  const perOf = d => { for(let i=per.length-1;i>=0;i--) if(d>=per[i].from) return d<=per[i].to ? per[i].ym : null; return null; };
  const set = new Set(ms), cat = {}, daily = {}, inc = {}, out = {};
  for(const t of D.tx){ const ym = t.d.slice(0,7), pm = perOf(t.d);
    if(!isTr(t) && t.c==='_inc'){ if(pm) inc[pm] = (inc[pm]||0) + sv(t); continue; }
    const v = kSpend(t); if(!v) continue; const k = bhKey(t.c);
    if(pm){ (cat[k] ??= {})[pm] = (cat[k][pm]||0) + v; out[pm] = (out[pm]||0) + v; }
    if(!set.has(ym)) continue;
    let d = 0; try{ d = bhDaily(t); }catch(e){} if(d > 0) (daily[k] ??= {})[ym] = (daily[k][ym]||0) + d; }
  const pms = per.map(P=>P.ym);

  // ---------- Selbstkorrektur der täglichen Schätzung (Rückrechnung) ----------
  const cal = {};
  for(const [k, o] of Object.entries(daily)){
    const fm = Object.keys(o).sort()[0], r = [], err = []; let wa = 0, we = 0;
    for(let i=0;i<ms.length;i++){ const ym = ms[i]; if(ym<fm) continue; const prev = ms.slice(Math.max(0, i-12), i).filter(m=>m>=fm); if(prev.length<3) continue;
      const pv = prev.map(m=>o[m]||0), pred = 0.5*vsMed(pv) + 0.5*(pv.slice(-3).reduce((a, b)=>a+b, 0)/Math.min(3, pv.length));
      if(pred < 20) continue; const act = o[ym]||0; r.push(act/pred); err.push(Math.abs(act-pred)); wa += act; we += Math.abs(act-pred); }
    const R = r.slice(-6); if(R.length<3) continue;
    const fmed = vsMed(R), n = R.length, f = Math.min(1.3, Math.max(0.8, 1 + (fmed-1)*n/(n+3)));
    const E = err.slice(-6), A = Object.values(o).slice(-6);
    cal[k] = {k, f, n, bias:fmed-1, acc: Math.max(0, 1 - E.reduce((a, b)=>a+b, 0)/Math.max(1, A.reduce((a, b)=>a+b, 0)))};
  }

  // ---------- Kennzahlen ----------
  const L3 = pms.slice(-3), L12 = pms.slice(-12), P12 = pms.length>=24 ? pms.slice(-24,-12) : [], B = pms.slice(-9,-3);
  const inc3 = vsAvg(inc, L3), out3 = vsAvg(out, L3), inc12 = vsAvg(inc, L12), out12 = vsAvg(out, L12);
  const incP = P12.length ? vsAvg(inc, P12) : 0, outP = P12.length ? vsAvg(out, P12) : 0;
  const gi = incP > 0 ? inc12/incP - 1 : null, go = outP > 0 ? out12/outP - 1 : null;

  // ---------- Frühwarnung: Kategorien, die seit 3 Monaten deutlich mehr kosten ----------
  const trends = [];
  if(L3.length===3) for(const [k, o] of Object.entries(cat)){
    const c = D.cats.find(x=>x.id===k); if(!c || k==='_offen' || c.group==='spar') continue;
    const fm = Object.keys(o).sort()[0], b = B.filter(m=>m>=fm); if(b.length<4) continue;
    const a3 = vsAvg(o, L3), ab = vsAvg(o, b); if(ab < 30 || a3 < 0) continue;
    const hi = L3.filter(m=>(o[m]||0) > ab*1.1).length, lo = L3.filter(m=>(o[m]||0) < ab*0.9).length;
    if(a3-ab >= 50 && a3/ab >= 1.2 && hi >= 2) trends.push({k, c, a3, ab, d:a3-ab, pct:a3/ab-1, up:true, mbw:needOfCat(c)});
    else if(ab-a3 >= 50 && a3/ab <= 0.8 && lo >= 2) trends.push({k, c, a3, ab, d:a3-ab, pct:a3/ab-1, up:false, mbw:needOfCat(c)});
  }
  trends.sort((x, y)=>Math.abs(y.d)-Math.abs(x.d));

  // Kreditkarte: Schuld am Monatsende wächst?
  let kk = null;
  try{ const A = kkAccs(); if(A.length){ const ends = ms.slice(-4).map(ym=>A.reduce((s, a)=>s+Math.max(0, -(balAt(a.id, mEnd(ym)) ?? 0)), 0));
    const rising = ends.length===4 && ends[1]>ends[0]+20 && ends[2]>ends[1]+20 && ends[3]>ends[2]+20; kk = {ends, rising, now:kkTot()}; } }catch(e){}

  // Ratenkäufe / «Jetzt kaufen, später zahlen»
  const since = dAdd(todayIso(), -120), bnplRe = /klarna|powerpay|byjuno|cembra.*(rate|kredit)|heidipay|afterpay|ratenzahlung|teilzahlung|ratenkauf|später bezahlen|pay later|paylater|swissbilling|bob finance|accarda/i;
  const bnpl = [...new Set(D.tx.filter(t=>t.d>=since && !isTr(t) && bnplRe.test(t.n||'')).map(t=>(t.n||'').replace(/\s+/g,' ').trim().slice(0,40)))].slice(0,4);

  // Wohnkosten im Verhältnis zum Einkommen
  const rentCats = D.cats.filter(c=>/miete|mietzins|hypothek|nebenkosten/i.test(c.name||'') && !/unter ?miete|einnahme/i.test(c.name||''));
  const rent12 = rentCats.reduce((s, c)=>s + vsAvg(cat[c.id]||{}, L12), 0);
  const rentShare = inc12 > 0 && rent12 > 0 ? rent12/inc12 : null;

  let res = null; try{ res = reserveInfo(); }catch(e){}
  const liquid = activeAccs().filter(a=>!a.archived && (a.liquid || a.main) && accCur(a)==='CHF').reduce((s, a)=>s+accBal(a), 0) - (kk?.now||0);

  // ---------- Langfristig: Vermögen in 1–10 Jahren ----------
  const net0 = D.accounts.filter(a=>!a.archived && accCur(a)==='CHF').reduce((s, a)=>s+accBal(a), 0);
  const yrs = [0,1,2,3,4,5,6,7,8,9,10], sc = [];
  const run = sFn => { let v = net0; const pts = [v]; for(let y=1;y<=10;y++){ v += 12*sFn(y-1); pts.push(v); } return pts; };
  if(L12.length>=6) sc.push({k:'12', n:`Wie die letzten ${L12.length} Monate`, nn:`so wie bisher`, s:inc12-out12, pts:run(()=>inc12-out12), color:'#2f6fbf'});
  if(L3.length===3) sc.push({k:'3', n:'Wie die letzten 3 Monate', nn:'so wie zuletzt', s:inc3-out3, pts:run(()=>inc3-out3), color:'#d9822b'});
  if(gi!=null && go!=null){ const ci = Math.max(-0.05, Math.min(0.10, gi)), co = Math.max(-0.05, Math.min(0.10, go));
    sc.push({k:'t', n:'Wenn sich der Trend fortsetzt', s:inc12-out12, gi:ci, go:co, pts:run(y=>inc12*(1+ci)**y - out12*(1+co)**y), color:'#8a5cc2'}); }

  const v = {ms:pms, cms:ms, cat, inc, out, cal, trends, kk, bnpl, rentShare, rent12, res, liquid, net0, yrs, sc, inc3, out3, inc12, out12, gi, go, n:pms.length, plaus: inc12 > 0 && (inc12-out12)/inc12 > 0.5};
  v.signals = vsSignals(v);
  vsCache = {k:key, v}; return v;
}

/* ---------- Warnzeichen und Tipps ---------- */
function vsSignals(v){
  const S2 = [], add = (lvl, k, t, s, tip, src, go) => S2.push({lvl, k, t, s, tip, src, go});
  const s3 = v.inc3 - v.out3, s12 = v.inc12 - v.out12;
  if(v.n >= 3 && s3 < -50){
    const m = v.liquid > 0 ? Math.floor(v.liquid / -s3) : 0;
    add('bad', 'minus', `Die letzten 3 Monate im Minus: ${vsMoney(s3)} pro Monat`, m > 0 ? `Geht es so weiter, reicht das Geld auf deinen Zahlungskonten noch etwa ${m} Monat${m===1?'':'e'}.` : 'Das Geld auf deinen Zahlungskonten reicht dafür nicht mehr.',
      'Zuerst bei «Will» kürzen (Restaurant, Einkaufen, Freizeit), nicht bei Krankenkasse, Versicherungen oder Steuern. Setze für die grösste «Will»-Kategorie eine Wochengrenze.', 'eigen', 'budget'); }
  if(v.gi!=null && v.go!=null && v.go > 0.05 && v.go - v.gi > 0.03)
    add('warn', 'creep', `Deine Ausgaben wachsen schneller als dein Einkommen`, `Ausgaben ${vsPct(v.go)} gegenüber dem Vorjahr, Einkommen ${vsPct(v.gi)}.`,
      'Wenn der Lohn steigt: mindestens die Hälfte der Erhöhung gleich per Dauerauftrag aufs Sparkonto. So wächst der Lebensstil nicht unbemerkt mit.', 'regel', 'analyse');
  for(const t of v.trends.filter(x=>x.up).slice(0,3)){
    const y = t.d*12, need = t.mbw==='muss';
    add(need ? 'info' : 'warn', 'tr'+t.k, `${catName(t.k)}: seit 3 Monaten ${vsPct(t.pct)}`, `Im Schnitt ${vsMoney(t.a3)} statt ${vsMoney(t.ab)} pro Monat – aufs Jahr gerechnet ${vsMoney(y)} mehr.`,
      need ? 'Fixe Kosten gestiegen? Prüfe Vertrag oder Rechnung (z. B. neue Prämie, Nebenkostenabrechnung) und passe das Budget bewusst an.'
           : `Leg für ${catName(t.k)} eine Grenze von ${vsMoney(Math.round(t.ab*1.05/10)*10)} pro Monat fest (bisheriger Schnitt) und schau einmal pro Woche nach.`, 'eigen', 'budget'); }
  if(v.kk?.rising) add('bad', 'kk', 'Kreditkarte wächst seit 3 Monaten', `Offen am Monatsende: ${v.kk.ends.map(vsMoney).join(' → ')}.`,
    'Bis zum Lohn mit Debitkarte oder TWINT zahlen und die Karte jeden Monat ganz begleichen. Kreditkartenzins ist meist über 10 % pro Jahr.', 'sbs', 'konten');
  if(v.bnpl.length) add('warn', 'bnpl', 'Ratenkauf oder «später bezahlen» erkannt', v.bnpl.join(' · '),
    '«Später bezahlen» ist ein Kredit: Bei Verspätung kommen Gebühren und Zinsen dazu. Neue Käufe lieber erst, wenn das Geld da ist – oder über den Gönn-Topf ansparen.', 'sbs', 'buchungen');
  if(v.res && v.res.bed > 1){
    if(v.res.mon < 1) add('bad', 'res', `Reserve unter einem Monat (${vsMoney(v.res.amt)})`, `Ziel: ${v.res.goal} Monatsausgaben, also etwa ${vsMoney(v.res.target)}.`,
      'Die meisten Schulden entstehen nicht durch Leichtsinn, sondern durch Krankheit, Trennung oder Jobverlust. Ein Notgroschen ist der beste Schutz – lege jeden Monat einen festen Betrag zur Seite, auch wenn er klein ist.', 'sbs', 'konten');
    else if(v.res.mon < v.res.goal) add('info', 'res', `Reserve: ${v.res.mon.toFixed(1).replace('.',',')} von ${v.res.goal} Monaten`, `Noch ${vsMoney(v.res.target - v.res.amt)} bis zum Ziel.`,
      'Einen Teil des Monatsüberschusses automatisch auf die Reserve – bis das Ziel erreicht ist.', 'regel', 'konten'); }
  if(v.rentShare!=null){
    if(v.rentShare > 1/3) add('warn', 'rent', `Wohnkosten: ${Math.round(v.rentShare*100)} % deines Einkommens`, `${vsMoney(v.rent12)} pro Monat.`,
      'Empfohlen sind höchstens ein Drittel des Nettoeinkommens, ideal ein Viertel. Das ist kein Grund zur Panik, aber bei anderen Ausgaben bleibt weniger Spielraum – plane dort bewusst knapper.', 'bbs', 'budget');
    else if(v.rentShare > 0.25) add('info', 'rent', `Wohnkosten: ${Math.round(v.rentShare*100)} % deines Einkommens`, 'Im Rahmen (höchstens ein Drittel).', 'Ideal wäre ein Viertel – bei einem Umzug lohnt es sich, darauf zu achten.', 'bbs', 'budget'); }
  for(const t of v.trends.filter(x=>!x.up && x.mbw!=='muss').slice(0,2))
    add('good', 'dn'+t.k, `${catName(t.k)}: seit 3 Monaten ${vsPct(t.pct)}`, `${vsMoney(-t.d)} pro Monat weniger als vorher.`, 'Gut gemacht. Lass das Gesparte nicht einfach auf dem Konto liegen: als Dauerauftrag auf Reserve oder Sparziel überweisen.', 'eigen', 'budget');
  if(v.n >= 6 && s12 > 0 && s3 >= 0 && !S2.some(x=>x.lvl==='bad'))
    add('good', 'plus', `Im Schnitt ${vsMoney(s12)} pro Monat übrig`, 'Du gibst weniger aus, als du verdienst.', 'Plane einen festen Teil davon fürs Sparen und einen kleinen Teil bewusst für Spass ein – so bleibt es durchhaltbar.', 'regel', 'goennen');
  const ord = {bad:0, warn:1, info:2, good:3}; return S2.sort((a, b)=>ord[a.lvl]-ord[b.lvl]);
}

/* ---------- Tägliche Schätzung korrigiert sich selbst ---------- */
bhModel = (prev => function(){ const M = prev(); if(!M || M.__vs) return M;
  try{ const C2 = vsData().cal; for(const [c, m] of Object.entries(M)){ const x = C2[c]; if(x && Math.abs(x.f-1) >= 0.05){ m.raw = m.month; m.level *= x.f; m.month *= x.f; m.calF = x.f; } } }catch(e){ console.warn(e); }
  try{ Object.defineProperty(M, '__vs', {value:1}); }catch(e){} return M; })(bhModel);

/* ---------- Ansicht ---------- */
function vVorschau(){
  const v = vsData();
  if(v.n < 3) return `<div class="wcard"><h3>Vorausschau</h3><p class="small">Für eine Vorausschau braucht die App mindestens 3 abgeschlossene Monate mit Buchungen. Sobald sie da sind, siehst du hier Warnzeichen, eine Hochrechnung über 10 Jahre und Tipps aus deinem Verhalten.</p></div>`;
  const s3 = v.inc3 - v.out3, s12 = v.inc12 - v.out12, sig = v.signals;
  const lv = {bad:'Achtung', warn:'Beobachten', info:'Hinweis', good:'Gut'};
  const sigHtml = sig.length ? sig.filter(x=>x.lvl!=='good').map(x=>`<div class="vsig ${x.lvl}"><span class="vsl">${lv[x.lvl]}</span><div class="sp"><b>${esc(x.t)}</b><br><span class="small">${esc(x.s)}</span></div></div>`).join('') : '';
  // Hochrechnung
  const tab = v.sc.length ? `<div class="vstw"><table class="vst"><thead><tr><th></th><th>pro Monat</th>${[1,3,5,10].map(y=>`<th>in ${y} Jahr${y===1?'':'en'}</th>`).join('')}</tr></thead><tbody>${v.sc.map(s=>`<tr><td><i class="kdot" style="background:${s.color}"></i>${esc(s.n)}</td><td class="${s.s<0?'neg':''}">${vsMoney(s.s)}</td>${[1,3,5,10].map(y=>`<td class="${s.pts[y]<0?'neg':''}">${vsMoney(s.pts[y])}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '';
  const tr = v.sc.find(s=>s.k==='t');
  const nz = v.net0 < 0 ? v.sc.filter(s=>s.k!=='t').map(s=>{ const y = s.pts.findIndex(p=>p>=0); return y>0 ? `${s.nn}: in etwa ${y} Jahr${y===1?'':'en'}` : null; }).filter(Boolean) : [];
  const calL = Object.values(v.cal).filter(x=>Math.abs(x.f-1) >= 0.05).sort((a, b)=>Math.abs(b.f-1)-Math.abs(a.f-1)).slice(0,6);
  const accAll = Object.values(v.cal); const acc = accAll.length ? accAll.reduce((s, x)=>s+x.acc, 0)/accAll.length : null;
  const tips = sig.filter(x=>x.tip);
  return `<div class="wcard vs"><h3>Kurz gesagt</h3>
    <div class="vskpi"><div><span class="small muted">Letzte 3 Monate</span><b class="${s3<0?'neg':'pos'}">${vsMoney(s3)}</b><span class="small muted">pro Monat übrig</span></div>
    <div><span class="small muted">Letzte ${Math.min(12, v.n)} Monate</span><b class="${s12<0?'neg':'pos'}">${vsMoney(s12)}</b><span class="small muted">pro Monat übrig</span></div>
    <div><span class="small muted">Vermögen heute</span><b class="${v.net0<0?'neg':''}">${vsMoney(v.net0)}</b><span class="small muted">alle Konten, minus Schulden</span></div></div>
    <p class="small muted" style="margin:8px 0 0">Was in den nächsten Tagen bis Monatsende voraussichtlich noch dazukommt, steht unter Analyse › Ausblick – mit derselben, jetzt selbstkorrigierenden Schätzung.</p></div>
  <div class="wcard vs"><h3>Frühwarnung</h3>${sigHtml || '<p class="small">Keine Warnzeichen: Deine Ausgaben sind stabil, und nichts deutet darauf hin, dass du ins Minus rutschst.</p>'}
    <p class="small muted" style="margin:8px 0 0">Verglichen werden die letzten 3 Monate mit den 6 Monaten davor. Gemeldet wird erst ab +20 % und mindestens CHF 50 pro Monat, und nur wenn es in 2 von 3 Monaten so war – ein einzelner grosser Einkauf löst nichts aus.</p></div>
  <div class="wcard vs"><h3>Langfristig: dein Vermögen in 1 bis 10 Jahren</h3>
    ${v.sc.length ? chart({h:230, labels:v.yrs.map(y=>y ? y+' J' : 'heute'), tips:v.yrs.map(y=>y ? 'in '+y+' Jahr'+(y===1?'':'en') : 'heute'), series:v.sc.map(s=>({kind:'line', name:s.n, color:s.color, values:s.pts.map(Math.round)})), label:'Hochrechnung Vermögen'}) : ''}
    ${tab}
    ${tr ? `<p class="small">Trend: Deine Ausgaben wuchsen zuletzt ${vsPct(tr.go)} pro Jahr, dein Einkommen ${vsPct(tr.gi)}. ${tr.go > tr.gi ? 'Setzt sich das fort, bleibt jedes Jahr etwas weniger übrig.' : 'Setzt sich das fort, bleibt jedes Jahr etwas mehr übrig.'}</p>` : `<p class="small muted">Für die Trendlinie braucht es 24 Monate Buchungen.</p>`}
    ${v.plaus ? `<p class="small"><b>Prüfen:</b> Mehr als die Hälfte des Einkommens bleibt laut Buchungen übrig. Das ist ungewöhnlich viel – fehlen vielleicht Buchungen eines Kontos (z. B. Miete oder Krankenkasse von einem Konto, das nicht in der App ist)? Dann ist die Hochrechnung zu optimistisch.</p>` : ''}
    ${nz.length ? `<p class="small">Vermögen wieder über null – ${nz.join('; ')}.</p>` : ''}
    <p class="small muted" style="margin:4px 0 0">Bewusst vorsichtig gerechnet: ohne Zins, ohne Rendite und ohne Lohnerhöhung (ausser in der Trendlinie). Grosse Ereignisse wie Umzug, Auto oder Familie sind nicht drin – dafür gibt es unter Analyse «Was wäre wenn».</p></div>
  <div class="wcard vs"><h3>Tipps für dich</h3>${tips.length ? tips.map(x=>`<div class="vstip ${x.lvl}"><b>${esc(x.t)}</b><p class="small" style="margin:3px 0">${esc(x.tip)}</p><span class="small muted">Grundlage: ${VS_SRC[x.src]}${x.src!=='eigen' ? ' und deine Buchungen' : ''}</span>${x.go ? ` · <a class="small" data-go="${x.go}">ansehen</a>` : ''}</div>`).join('') : '<p class="small">Gerade gibt es nichts Dringendes.</p>'}
    <p class="small muted" style="margin:10px 0 0">Die App gibt nur Tipps zu Budget, Sparen und Schulden. Sie empfiehlt keine Anlageprodukte, keine Kredite und keine bestimmten Anbieter. Wenn Schulden über den Kopf wachsen: Die Schuldenberatung Schweiz (schulden.ch) und die Budgetberatung Schweiz (budgetberatung.ch) beraten kostenlos oder günstig.</p></div>
  <div class="wcard vs"><h3>So genau schätzt die App</h3>
    ${acc!=null ? `<p class="small">Treffsicherheit der täglichen Schätzung in den letzten Monaten: <b>etwa ${Math.round(acc*100)} %</b> (über ${accAll.length} Kategorien nachgerechnet).</p>` : '<p class="small">Noch zu wenig Monate zum Nachrechnen.</p>'}
    ${calL.length ? `<p class="small" style="margin-bottom:4px">Automatisch angepasst, weil die Schätzung dort regelmässig daneben lag:</p><div class="list">${calL.map(x=>`<div class="li"><span class="sp">${esc(catName(x.k))}<br><span class="small muted">lag ${Math.abs(Math.round(x.bias*100))} % zu ${x.bias>0?'tief':'hoch'} (${x.n} Monate nachgerechnet)</span></span><b>${x.f>1?'+':'−'}${Math.round(Math.abs(x.f-1)*100)} %</b></div>`).join('')}</div>` : acc!=null ? '<p class="small muted">Keine Anpassung nötig – die Schätzung trifft bei allen Kategorien gut.</p>' : ''}
    <p class="small muted" style="margin:6px 0 0">Jeden Monat prüft die App von selbst, wie gut ihre Schätzung war, und korrigiert sie – höchstens −20 % oder +30 %, damit ein Ausreisser nichts verzerrt.</p></div>`;
}

(() => {
  TITLES.vorschau = 'Vorausschau';
  const h = HUBS.find(x=>x.k==='rat'); if(h && !h.tabs.some(t=>t[0]==='vorschau')) h.tabs.splice(1, 0, ['vorschau', 'Vorausschau']);
})();
CUSTOM_V.vorschau = vVorschau;

/* ---------- Glocke: wichtige Warnzeichen ---------- */
notices = (prev => function(){ const out = prev();
  try{ const v = vsData(); for(const x of v.signals.filter(s=>s.lvl==='bad' || s.lvl==='warn').slice(0,3))
    out.push({k:'vs'+TODAY+x.k, lvl:x.lvl, t:x.t, s:x.s, go:'vorschau', seen:!!D.flags?.seen?.['vs'+TODAY+x.k]}); }catch(e){}
  return out; })(notices);
render = (prev => function(){ prev.apply(this, arguments); try{ if(S.view==='vorschau' && D && !S.locked) drawCharts(); }catch(e){ console.error(e); } })(render);
