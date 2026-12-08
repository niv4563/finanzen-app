/* =====================================================================
   99zz. VERSION 1.82.0 – EXCEL-BUDGET: HOCHLADEN, ALLES AUTOMATISCH ERKENNEN UND VERKNÜPFEN
   • Hochladen über den Plus-Knopf, die Budget-Seite oder am PC per Ziehen und Ablegen
     (auch .xlsm und .csv). Eine alte .xls-Datei wird mit einem klaren Hinweis abgelehnt.
   • Erkennt viele Aufbauten: Monate als Spalten oder als Zeilen, Monatsnamen mit Jahr
     («Januar 2027», «Jan 27», «2027-01», «01.2027»), echte Excel-Datumszellen, Abschnitte
     ohne Beträge als Gruppe («Fixkosten», «Sparen» …), Tabellen mit nur einem Betrag pro Monat
     oder pro Jahr, Beträge als Text («1'250.–») und negative Ausgaben.
   • Ordnet zu: gelernte Zuordnungen, bekannte Begriffe, ähnliche Kategorien, Wallet-Kategorien
     (über deren Budget-Kategorie). Lohn wird Einkommen, Nebenjob, Vermietung, Zulagen usw.
     werden Nebeneinkommen. Neue Kategorien bekommen Gruppe und Muss · Brauch · Will.
   • Verknüpft danach: Wallet-Kategorien zählen ins passende Budget, Spar-Kategorien bekommen
     ihr Konto, Kontostände werden übernommen, der Geldfluss wird abgeglichen.
   • Die Datei selbst wird nie gespeichert, nur die Beträge (verschlüsselt wie alle Daten).
   ===================================================================== */
var XL_MON3 = [/^(jan|jän)/i,/^feb/i,/^(mär|mar|mrz|maer)/i,/^apr/i,/^(mai|may)/i,/^jun/i,/^jul/i,/^aug/i,/^sep/i,/^(okt|oct)/i,/^nov/i,/^(dez|dec)/i];
var XL_STOP3 = /^(regelpr[üu]fung|kontostand anfang|kontostände|kontostaende|kontrolle)/i;
var XL_SIDE = /neben(einkommen|job|erwerb|verdienst)|vermietung|mieteinnahm|mietertrag|zulage|bonus|gratifikation|provision|\brente\b|ahv|pension(?!skasse)|alimente erhalten|unterhalt erhalten|stipendi|trinkgeld|erstattung|rückerstattung|zinsertrag|dividende/i;
var XL_LOHN = /lohn|salär|salaer|gehalt|nettoeinkommen|einkommen netto|^einkommen$|^netto/i;
var xlYm = (y, m) => y+'-'+String(m+1).padStart(2,'0');

// Betrag aus Zahl oder Text («1'250.–», «1 250,50», «-80», «CHF 50»)
function xlNum(v){
  if(typeof v==='number') return isFinite(v) ? v : NaN;
  if(typeof v!=='string') return NaN;
  let s = v.replace(/chf|fr\.|sfr\.?|[\s'’`]/gi,'').replace(/[.,]?[–—-]+$/,'');
  if(!s || !/\d/.test(s)) return NaN;
  const neg = /^[-−–(]/.test(s) || /\)$/.test(s); s = s.replace(/^[-−–(+]|\)$/g,'');
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g,'').replace(',','.');
  else if(/^\d+,\d{1,2}$/.test(s)) s = s.replace(',','.');
  else if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) s = s.replace(/,/g,'');
  if(!/^\d+(\.\d+)?$/.test(s)) return NaN;
  return neg ? -(+s) : +s;
}
// Monatszelle → {m, y|null}
function xlMonCell(v){
  if(typeof v==='number'){ if(v>30000 && v<60000){ const d = new Date(Date.UTC(1899,11,30) + Math.round(v)*864e5); return {m:d.getUTCMonth(), y:d.getUTCFullYear(), ser:1}; } return null; }
  if(typeof v!=='string') return null; const s = v.trim().replace(/\s+/g,' '); if(!s || s.length>24) return null;
  let r = s.match(/^(20\d{2})[-\/.](\d{1,2})$/); if(r && +r[2]>=1 && +r[2]<=12) return {m:+r[2]-1, y:+r[1]};
  r = s.match(/^(\d{1,2})[.\/-](20\d{2})$/); if(r && +r[1]>=1 && +r[1]<=12) return {m:+r[1]-1, y:+r[2]};
  const m = XL_MON3.findIndex(rx=>rx.test(s)); if(m<0) return null;
  if(!/^[a-zäöü]+\.?(\s|$|[-'’\/]|\d)/i.test(s)) return null;
  const w = s.match(/^[a-zäöü]+/i)[0]; if(w.length>3 && !/^(januar|jänner|janvier|january|februar|february|märz|maerz|marz|march|april|mai|juni|june|juli|july|august|september|oktober|october|november|dezember|december)$/i.test(w)) return null;
  const y4 = s.match(/(20\d{2})/), y2 = s.match(/[\s'’\/-](\d{2})$/);
  return {m, y: y4 ? +y4[1] : y2 ? 2000 + +y2[1] : null};
}
// Kopfzeile mit Monaten suchen → [{i, m, y}]
function xlHeader(rows){
  for(let ri=0; ri<Math.min(rows.length, 80); ri++){ const r = rows[ri]; if(!r) continue;
    const cols = []; r.forEach((v,i)=>{ const x = xlMonCell(v); if(x) cols.push({i, ...x}); });
    if(cols.length<4) continue;
    // Datumszellen nur, wenn sie wirklich Monat für Monat aufsteigen
    if(cols.some(c=>c.ser)){ let run = 1, best = 1; for(let k=1;k<cols.length;k++){ const a = cols[k-1], b = cols[k]; const d = (b.y*12+b.m)-(a.y*12+a.m); run = d===1 ? run+1 : 1; best = Math.max(best, run); } if(best<4) continue; }
    // gleicher Monat doppelt (z. B. Plan und Ist) → nur die erste Spalte
    const seen = new Set(), out = []; for(const c of cols){ const k = (c.y||'')+'-'+c.m; if(seen.has(k)) continue; seen.add(k); out.push(c); }
    if(out.length>=4) return {ri, cols:out};
  }
  return null;
}
function xlSheetYear(sh, ri, H){
  const nums = []; const txt = (sh.name||'')+' '+sh.rows.slice(0, ri+1).flat().map(v=>{ if(typeof v==='number' && v>=2000 && v<2100 && Number.isInteger(v)) nums.push(v); return typeof v==='string' ? v : ''; }).join(' ');
  const m = txt.match(/20\d{2}/g); if(m) return +m.at(-1); if(nums.length) return nums.at(-1); return null;
}
// eine Tabelle (Monate als Spalten) lesen
function xlTable(sh, rows){
  const H = xlHeader(rows); if(!H) return null;
  let year = xlSheetYear({name:sh.name, rows}, H.ri), guessed = false;
  const cols = H.cols.slice().sort((a,b)=>a.i-b.i);
  if(!cols.some(c=>c.y)){ if(!year){ year = +TODAY.slice(0,4); guessed = true; } }
  // Jahr weitergeben: fehlt es, gilt das der Spalte davor (nach Dezember +1)
  let cy = cols.find(c=>c.y)?.y ?? year; const firstY = cols.findIndex(c=>c.y);
  if(firstY>0){ let y = cols[firstY].y; for(let k=firstY-1;k>=0;k--){ if(cols[k].m > cols[k+1].m) y--; cols[k].y = y; } }
  for(let k=0;k<cols.length;k++){ if(cols[k].y){ cy = cols[k].y; continue; } if(k>0 && cols[k].m < cols[k-1].m) cy++; cols[k].y = cy; }
  const first = Math.min(...cols.map(c=>c.i)), pos = []; let sec = '';
  for(const r of rows.slice(H.ri+1)){ if(!r) continue;
    const pre = r.slice(0, first).map(v=>typeof v==='string' ? v.trim() : '').filter(v=>v && isNaN(xlNum(v)));
    if(pre.some(x=>XL_STOP3.test(x) || XL_STOP.test(x))) break;
    if(xlHeader([r])) break;                              // nächste Tabelle beginnt
    const lab = pre.at(-1); if(!lab) continue;
    const vals = {}; let any = false;
    for(const c of cols){ const n = xlNum(r[c.i]); if(isFinite(n) && Math.abs(n)>=0.005){ vals[xlYm(c.y, c.m)] = r2(Math.abs(n)); any = true; } }
    if(pre.length>=2) sec = pre.at(-2);
    if(!any){ if(pre.length===1 && lab.length<=40 && !XL_SKIP.test(lab)) sec = lab; continue; }
    pos.push({lab, sec, vals});
  }
  if(!pos.length) return null;
  return {sheet:sh.name, year:String(cols[0].y), pos, months:[...new Set(cols.map(c=>xlYm(c.y,c.m)))].sort(), guessed};
}
// Tabelle mit nur einem Betrag (pro Monat oder pro Jahr)
function xlFlat(sh){
  const rows = sh.rows;
  for(let ri=0; ri<Math.min(rows.length, 40); ri++){ const r = rows[ri]; if(!r) continue;
    const ai = r.findIndex(v=>typeof v==='string' && /^(betrag|budget|monatlich|pro monat|monat|chf ?\/ ?monat|chf pro monat|jährlich|jaehrlich|pro jahr|jahr|chf ?\/ ?jahr|chf pro jahr)$/i.test(v.trim()));
    if(ai<1) continue; const yearly = /jahr|jährl|jaehrl/i.test(r[ai]);
    const pos = []; let sec = '';
    for(const x of rows.slice(ri+1)){ if(!x) continue;
      const pre = x.slice(0, ai).map(v=>typeof v==='string' ? v.trim() : '').filter(v=>v && isNaN(xlNum(v)));
      if(pre.some(v=>XL_STOP3.test(v))) break;
      const lab = pre.at(-1); if(!lab) continue; const n = xlNum(x[ai]);
      if(pre.length>=2) sec = pre.at(-2);
      if(!isFinite(n) || Math.abs(n)<0.005){ if(pre.length===1 && lab.length<=40 && !XL_SKIP.test(lab)) sec = lab; continue; }
      pos.push({lab, sec, amt: r2(Math.abs(n) / (yearly ? 12 : 1))});
    }
    if(pos.length<3) continue;
    const y = +TODAY.slice(0,4), months = []; for(let k=0;k<24;k++) months.push(xlYm(y + Math.floor(k/12), k%12));
    return {sheet:sh.name, year:String(y), flat:true, yearly, months, pos:pos.map(p=>({lab:p.lab, sec:p.sec, vals:Object.fromEntries(months.map(m=>[m, p.amt]))}))};
  }
  return null;
}
function xlTranspose(rows){ const n = Math.max(0, ...rows.map(r=>r ? r.length : 0)), out = []; for(let c=0;c<n;c++) out.push(rows.map(r=>r ? r[c] : undefined)); return out; }
function xlsxPlans3(sheets){
  const out = [];
  for(const sh of sheets){
    let p = xlTable(sh, sh.rows);
    if(!p){ const t = xlTranspose(sh.rows); if(xlHeader(t)) p = xlTable(sh, t); }
    if(!p) p = xlFlat(sh);
    if(!p) continue;
    // gleicher Name in verschiedenen Abschnitten (z. B. «Diverses») → mit Abschnitt unterscheiden
    const cnt = {}; for(const x of p.pos) cnt[x.lab] = (cnt[x.lab]||new Set()).add(x.sec);
    for(const x of p.pos) if(cnt[x.lab].size>1 && x.sec) x.lab = `${x.lab} (${x.sec})`;
    out.push(p);
  }
  return out;
}
// CSV → Zeilen
function xlCsvRows(text){
  text = String(text||'').replace(/^﻿/,''); const head = text.split(/\r?\n/).slice(0,10).join('\n');
  const sep = [';','\t',','].map(s=>[s, head.split(s).length]).sort((a,b)=>b[1]-a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for(let i=0;i<text.length;i++){ const ch = text[i];
    if(q){ if(ch==='"'){ if(text[i+1]==='"'){ cur += '"'; i++; } else q = false; } else cur += ch; continue; }
    if(ch==='"'){ q = true; continue; }
    if(ch===sep){ row.push(cur); cur = ''; continue; }
    if(ch==='\n' || ch==='\r'){ if(ch==='\r' && text[i+1]==='\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; continue; }
    cur += ch; }
  if(cur || row.length){ row.push(cur); rows.push(row); }
  return rows.map(r=>r.map(v=>{ const s = v.trim(); if(!s) return undefined; const n = xlNum(s); return isFinite(n) && !/[a-zäöü]/i.test(s.replace(/chf|fr\./gi,'')) ? n : s; }));
}
var xlCsvIsBudget = text => { const rows = xlCsvRows(String(text).slice(0, 20000)); return !!(xlHeader(rows) || xlHeader(xlTranspose(rows))); };

// ---- Zuordnung ----
function xlGroup3(lab, sec){
  const r = catRule(lab) || catRule(trCat(lab)), s = String(sec||'');
  let g = null, pw = false;
  if(/fix/i.test(s)) g = 'fix';
  else if(/rückzahl|ruckzahl|schuld|kredit|abzahl|abbau/i.test(s)) g = 'schulden';
  else if(/spar|anlag|vorsorge|invest|rücklag|rucklag/i.test(s)) g = 'spar';
  else if(/grundbed|lebenshalt|bedarf|haushalt|alltag/i.test(s)) g = 'leben';
  else if(/wünsch|wunsch|anschaff/i.test(s)){ g = 'freizeit'; pw = true; }
  else if(/freizeit|hobby|ferien|ausgang/i.test(s)) g = 'freizeit';
  if(g && r && (g==='freizeit' || g==='leben') && r.g!=='fix') { g = r.g; pw = pw || r.pw; }
  if(!g) { if(r){ g = r.g; pw = r.pw; } else g = xlGroup(lab, s); }
  if(g==='wunsch'){ g = 'freizeit'; pw = true; }
  const n = r && r.g===g ? r.n : g==='fix' || g==='schulden' ? 'muss' : g==='leben' || g==='spar' ? 'brauch' : 'will';
  return {g, pw: g==='freizeit' && pw, n};
}
// gleiche Bedeutung (gleiche Regel), z. B. Wallet «Groceries» und Budget «Lebensmittel»
var xlRuleIdx = s => CAT_RULES.findIndex(([rx])=>rx.test(String(s||'')) || rx.test(trCat(String(s||''))));
var xlOwn = () => D.cats.filter(c=>!c.deleted && !c.wid && !['_inc','_offen','_tr'].includes(c.id));
function xlSim(a, b){ const XW = ['ausgaben','diverse','andere','aktivitaten','unreg','sonstige','weitere','total','budget'];
  const ta = fcTok(a).filter(w=>!XW.includes(w)), tb = fcTok(b).filter(w=>!XW.includes(w)); let s = 0;
  for(const w of ta) if(tb.some(v=>v===w || (v.length>=5 && w.length>=5 && v.slice(0,5)===w.slice(0,5)) || (Math.min(v.length,w.length)>=4 && (v.startsWith(w) || w.startsWith(v))))) s += 2; return s; }
function xlAuto3(lab, sec){
  const base = lab.replace(/\s*\([^)]*\)\s*$/,'');
  if(XL_SKIP.test(base) || XL_SKIP2.test(base) || /^(einnahmen|ausgaben|einkommen)\s*(total|gesamt)?$/i.test(base) && !XL_LOHN.test(base)) return '_skip';
  const learned = D.settings?.xlMap?.[lab]; if(learned && (['_skip','_inc','_side'].includes(learned) || D.cats.some(c=>c.id===learned && !c.deleted))) return learned;
  if(XL_SIDE.test(base) || (/einnahmen|einkommen|eingänge|eingaenge/i.test(sec||'') && !XL_LOHN.test(base))) return '_side';
  if(XL_LOHN.test(base)) return '_inc';
  for(const [rx,id] of XL_MAP) if(rx.test(base) && id!=='_inc' && D.cats.some(c=>c.id===id && !c.deleted)) return id;
  const g = xlGroup3(base, sec).g; let best = null, bs = 0;
  for(const c of xlOwn()){ let s = xlSim(base, c.name); if(s && c.group===g) s += 1; if(s>bs){ bs = s; best = c; } }
  if(bs>=2) return best.id;
  // Wallet-Kategorie mit eigenem Budget → dieses Budget
  for(const w of D.cats.filter(c=>c.wid && !c.deleted && c.bud)){ if(xlSim(base, trCat(w.name))>=2 && D.cats.some(c=>c.id===w.bud && !c.deleted)) return w.bud; }
  return '_new';
}

// ---- Dialog ----
xlsxPlanImport = async function(file){
  const nm = String(file?.name||'').toLowerCase();
  if(/\.(xls|ods|numbers)$/.test(nm)){ alert('Dieses Dateiformat kann die App nicht lesen. Bitte in Excel «Speichern unter» › «Excel-Arbeitsmappe (.xlsx)» wählen und die neue Datei hochladen.'); return; }
  let sheets;
  try{
    if(/\.(csv|txt)$/.test(nm) || /csv|text\/plain/.test(file?.type||'')){ sheets = [{name:file.name.replace(/\.[^.]+$/,''), rows:xlCsvRows(await file.text())}]; S._xlSheets = sheets; }
    else sheets = await xlsxRead(await file.arrayBuffer());
  }catch(e){ alert(/Keine Excel/.test(e?.message||'') ? 'Das ist keine Excel-Datei im Format .xlsx. Bitte in Excel «Speichern unter» › «Excel-Arbeitsmappe (.xlsx)» wählen.' : 'Die Datei konnte nicht gelesen werden: '+(e.message||e)); return; }
  const plans = xlsxPlans3(sheets);
  if(!plans.length){ alert('In dieser Datei wurde keine Budgettabelle gefunden. Die App braucht eine Spalte (oder Zeile) mit Monaten – z. B. Jan, Feb, März … – oder eine Spalte «pro Monat» bzw. «pro Jahr» neben den Positionen.'); return; }
  xlDialog3(plans);
};
function xlDialog3(plans){
  const allM = [...new Set(plans.flatMap(p=>p.months))].sort(), first = allM[0], last = allM.at(-1);
  const fut = last >= TODAY, vonDef = fut ? (first > TODAY ? first : TODAY) : first, bisDef = last;
  const rows = []; for(const p of plans) for(const x of p.pos) if(!rows.some(y=>y.lab===x.lab)) rows.push({lab:x.lab, sec:x.sec});
  const sumIn = (lab, von, bis) => plans.reduce((s,p)=>s+p.pos.filter(x=>x.lab===lab).reduce((t,x)=>t+Object.entries(x.vals).reduce((a,[m,v])=>a+(m>=von&&m<=bis?v:0),0),0),0);
  const mapping = rows.map(r=>({...r, id:xlAuto3(r.lab, r.sec), gi:xlGroup3(r.lab.replace(/\s*\([^)]*\)\s*$/,''), r.sec)}));
  const cnt = k => mapping.filter(m=>m.id===k).length;
  const nNew = cnt('_new'), nSkip = cnt('_skip'), nInc = cnt('_inc'), nSide = cnt('_side'), nOk = mapping.length - nNew - nSkip - nInc - nSide;
  const gTxt = gi => `${gLabel(gi.g, gi.pw)} · ${({muss:'Muss',brauch:'Brauch',will:'Will'})[gi.n]||''}`;
  const opt = (m, i) => `<select id="xa${i}"><option value="_skip" ${m.id==='_skip'?'selected':''}>– nicht übernehmen –</option><option value="_new" ${m.id==='_new'?'selected':''}>Neue Kategorie (${esc(gTxt(m.gi))})</option><option value="_side" ${m.id==='_side'?'selected':''}>Nebeneinkommen</option>${catOptions(['_skip','_new','_side'].includes(m.id)?'':m.id).replace('>Einkommen<','>Einkommen (Lohn)<')}</select>`;
  const hasWal = D.cats.some(c=>c.wid && !c.deleted), hasFlow = !!D.flow?.nodes?.length, bal = typeof xlBalPlans==='function' && xlBalPlans().length;
  const flat = plans.some(p=>p.flat), guessed = plans.some(p=>p.guessed);
  const recog = [
    `${plans.length} Tabelle${plans.length===1?'':'n'} mit ${allM.length} Monaten (${ymLabel(first)} – ${ymLabel(last)})`,
    nInc||nSide ? `Einkommen: ${nInc?'Lohn':''}${nInc&&nSide?' und ':''}${nSide?nSide+' Nebeneinkommen':''}` : '',
    `${nOk} Zeile${nOk===1?'':'n'} zu bestehenden Kategorien, ${nNew} neue Kategorie${nNew===1?'':'n'} mit Gruppe und Muss · Brauch · Will`,
    nSkip ? `${nSkip} Summen- und Kontrollzeile${nSkip===1?'':'n'} ausgelassen` : '',
    bal ? 'Geplante Kontostände gefunden' : '',
    flat ? `Nur ein Betrag pro Position: gilt für jeden Monat${plans.some(p=>p.yearly)?' (Jahresbeträge ÷ 12)':''}` : '',
    guessed ? `Kein Jahr in der Datei gefunden – angenommen: ${TODAY.slice(0,4)}. Von und Bis bei Bedarf anpassen.` : ''
  ].filter(Boolean);
  dialog(`<h3>Budget aus Excel übernehmen</h3>
    <div class="card" style="padding:10px 12px;margin:0 0 8px"><b>Das hat die App erkannt</b><ul class="small" style="margin:6px 0 0;padding-left:18px">${recog.map(t=>`<li>${esc(t)}</li>`).join('')}</ul></div>
    ${plans.length>1 ? plans.map((p,i)=>`<label class="li acl"><span class="sp"><b>${esc(p.sheet)}</b> · ${ymShort(p.months[0])} ${p.months[0].slice(0,4)} – ${ymShort(p.months.at(-1))} ${p.months.at(-1).slice(0,4)} · ${p.pos.length} Zeilen</span><input type="checkbox" class="sw xsh3" data-i="${i}" checked></label>`).join('') : `<input type="checkbox" class="xsh3" data-i="0" checked hidden>`}
    <div class="grid g2" style="gap:0 12px"><label class="f">Von<input type="month" id="xvon" value="${vonDef}" min="${first}" max="${last}"></label><label class="f">Bis<input type="month" id="xbis" value="${bisDef}" min="${first}" max="${last}"></label></div>
    <div class="chips" style="padding:0;margin:-2px 0 6px">${fut?`<button type="button" class="chip" data-act="xrange" data-v="${first>TODAY?first:TODAY}|${last}">Ab jetzt</button>`:''}${first<TODAY?`<button type="button" class="chip" data-act="xrange" data-v="${first}|${ymAdd(TODAY,-1)<last?ymAdd(TODAY,-1):last}">Nur Vergangenheit</button>`:''}<button type="button" class="chip" data-act="xrange" data-v="${first}|${last}">Ganze Datei</button></div>
    <p class="small muted" style="margin-top:-4px">Monate vor «Von» und nach «Bis» bleiben, wie sie sind.</p>
    <details class="card" style="padding:10px 12px;margin:8px 0"><summary><b>Zuordnung ansehen oder ändern</b></summary>
      ${mapping.map((m,i)=>`<label class="f"><span><b style="color:var(--ink)">${esc(m.lab)}</b>${m.sec?` <span class="muted">· ${esc(m.sec)}</span>`:''} · CHF ${chf0(sumIn(m.lab, vonDef, bisDef))}</span>${opt(m,i)}</label>`).join('')}</details>
    <b class="small">Danach automatisch verknüpfen</b>
    ${hasWal?chk('xwl',true,'Wallet-Kategorien dem passenden Budget zuordnen (nur wo noch keines gewählt ist)'):''}
    ${chk('xacc',true,'Spar-Kategorien mit dem passenden Konto verbinden (Sparkonto, Säule 3a, Depot)')}
    ${bal?chk('xbal',true,'Geplante Kontostände übernehmen (Kontotrend in die Zukunft)'):''}
    ${hasFlow?chk('xflow',true,'Geldfluss gleich abgleichen'):''}
    ${chk('xzero3',true,'Andere Kategorien im gewählten Zeitraum auf 0 setzen (die Datei gilt als vollständig)')}${acts(true)}`,
  ()=>{
    const sel = [...document.querySelectorAll('.xsh3:checked')].map(x=>plans[+x.dataset.i]); let von = val('xvon'), bis = val('xbis');
    if(!sel.length || !/^\d{4}-\d{2}$/.test(von) || !/^\d{4}-\d{2}$/.test(bis)) return false;
    if(von>bis) [von,bis] = [bis,von];
    const map = {}; mapping.forEach((m,i)=>{ map[m.lab] = $('#xa'+i)?.value || m.id; });
    const o = {zero:!!$('#xzero3')?.checked, wl:!!$('#xwl')?.checked, acc:!!$('#xacc')?.checked, bal:!!$('#xbal')?.checked, flow:!!$('#xflow')?.checked};
    setTimeout(()=>xlsxApply3(sel, von, bis, map, mapping, o), 30);
  });
}

// ---- Übernehmen und verknüpfen ----
function xlsxApply3(sel, von, bis, map, mapping, o){
  const snap = JSON.stringify(D); D.settings.xlMap ??= {}; D.incSide ??= [];
  const inRange = lab => sel.some(p=>p.pos.some(x=>x.lab===lab && Object.entries(x.vals).some(([m,v])=>m>=von && m<=bis && v)));
  const created = [], R = {wal:[], acc:[]};
  for(const m of mapping){ let id = map[m.lab];
    if(!id || id==='_skip'){ D.settings.xlMap[m.lab] = '_skip'; continue; }
    if(!inRange(m.lab)){ continue; }
    let w = D.cats.find(c=>c.id===id && c.wid);
    if(w){ if(w.bud && D.cats.some(c=>c.id===w.bud && !c.deleted)) id = w.bud; else id = '_new'; }
    if(id==='_new'){ const nm = m.lab.replace(/[,…\s]+$/,'').slice(0,40), ex = xlOwn().find(c=>bkNorm(c.name)===bkNorm(nm));
      if(ex) id = ex.id; else { const gi = m.gi || xlGroup3(nm, m.sec); id = 'c'+uid(); const c = {id, name:nm, group:gi.g, acc:null, keep:true, need:gi.n}; if(gi.pw) c.pw = true; D.cats.push(c); created.push(c); }
      if(w && !w.bud){ w.bud = id; R.wal.push(w.name); } }
    map[m.lab] = id; D.settings.xlMap[m.lab] = id; }
  // Beträge
  const months = new Set(), sums = {}, lohn = {}, side = {};
  for(const p of sel){ for(const m of p.months) if(m>=von && m<=bis) months.add(m);
    for(const x of p.pos){ const id = map[x.lab]; if(!id || id==='_skip') continue;
      for(const [m,v] of Object.entries(x.vals)){ if(m<von || m>bis) continue; months.add(m);
        if(id==='_inc') lohn[m] = (lohn[m]||0) + v;
        else if(id==='_side'){ (side[x.lab] ??= {}); side[x.lab][m] = (side[x.lab][m]||0) + v; }
        else { (sums[id] ??= {}); sums[id][m] = (sums[id][m]||0) + v; } } } }
  const hasLohn = Object.keys(lohn).length>0, lohnBefore = {}; for(const m of months) lohnBefore[m] = lohnOf(m);
  for(const lab in side){ const nm = lab.replace(/\s*\([^)]*\)\s*$/,'').slice(0,40); let s = D.incSide.find(x=>bkNorm(x.name)===bkNorm(nm));
    if(!s){ s = {id:'is'+uid(), name:nm, plan:{}}; D.incSide.push(s); } s.plan ??= {};
    for(const m of months){ const v = side[lab][m]||0; if(v) s.plan[m] = r2(v); else delete s.plan[m]; } }
  if(hasLohn || Object.keys(side).length) for(const m of months){ const l = hasLohn ? (lohn[m]||0) : lohnBefore[m]; const t = r2(l + isSum(m)); if(t) D.income[m] = t; else delete D.income[m]; }
  const touched = new Set();
  for(const id in sums){ touched.add(id); const c = D.cats.find(c=>c.id===id); if(c) c.archived = false; (D.plan[id] ??= {});
    for(const m of months){ const v = sums[id][m]||0; if(v) D.plan[id][m] = r2(v); else delete D.plan[id][m]; } }
  if(o.zero) for(const c of D.cats){ if(touched.has(c.id) || c.id==='rueck' || c.id==='leute' || !D.plan[c.id]) continue; for(const m of months) delete D.plan[c.id][m]; }
  // Wallet-Kategorien ins passende Budget
  if(o.wl){ const own = [...touched].map(id=>D.cats.find(c=>c.id===id)).filter(c=>c && !c.wid);
    for(const w of D.cats.filter(c=>c.wid && !c.deleted && !c.archived && !(c.bud && D.cats.some(x=>x.id===c.bud && !x.deleted)))){
      let best = null, bs = 0; for(const c of own){ const s = Math.max(xlSim(trCat(w.name), c.name), xlSim(w.name, c.name)); if(s>bs){ bs = s; best = c; } }
      if(!best){ const wi = xlRuleIdx(w.name); if(wi>=0 && !['freizeit'].includes(CAT_RULES[wi][1])){ const same = own.filter(c=>xlRuleIdx(c.name)===wi); if(same.length===1){ best = same[0]; bs = 2; } } }
      if(best && bs>=2){ w.bud = best.id; R.wal.push(w.name); } } }
  // Spar-Kategorien → Konto
  if(o.acc){ const accs = D.accounts.filter(a=>!a.archived);
    for(const id of touched){ const c = D.cats.find(x=>x.id===id); if(!c || c.group!=='spar' || (c.acc && accs.some(a=>a.id===c.acc))) continue;
      const is3 = /3a|s[äa]ule|vorsorge/i.test(c.name), inv = /invest|etf|aktie|fonds|depot|krypto/i.test(c.name);
      const a = (is3 ? accs.find(a=>accGrp(a)==='vorsorge' && /3a|s[äa]ule/i.test(a.name)) || accs.find(a=>accGrp(a)==='vorsorge') : inv ? accs.find(a=>accGrp(a)==='invest') : null)
        || (!is3 && !inv ? accs.filter(a=>accGrp(a)==='sparen' && spAccOk(a)).sort((a,b)=>accRate(b)-accRate(a))[0] : null);
      if(a){ c.acc = a.id; R.acc.push(`${c.name} → ${a.name}`); } } }
  try{ bkRenameSwc(); }catch(e){}
  if(o.bal){ try{ xlBalApply(von, bis); }catch(e){} }
  try{ calc(); }catch(e){}
  S.undo = {snap, label:`Budget ${ymLabel(von)} – ${ymLabel(bis)} aus Excel`};
  S.view = 'budget'; S.ym = von <= TODAY && bis >= TODAY ? TODAY : von; S.year = S.ym.slice(0,4);
  save(); render();
  if(o.flow && D.flow?.nodes?.length){ try{ syncFix(); }catch(e){} }
  const nSide = Object.keys(side).length, lines = [
    `${months.size} Monate (${ymLabel(von)} – ${ymLabel(bis)}), ${touched.size} Kategorien${created.length?`, davon ${created.length} neu`:''}`,
    hasLohn || nSide ? `Einkommen: ${hasLohn?'Lohn':''}${hasLohn&&nSide?' und ':''}${nSide?nSide+' Nebeneinkommen':''}` : '',
    created.length ? `Neu eingeordnet: ${created.slice(0,6).map(c=>`${c.name} (${gLabel(c.group, c.pw)})`).join(', ')}${created.length>6?' …':''}` : '',
    R.wal.length ? `${R.wal.length} Wallet-Kategorie${R.wal.length===1?'':'n'} zählen jetzt ins passende Budget: ${R.wal.slice(0,5).map(trCat).join(', ')}${R.wal.length>5?' …':''}` : '',
    R.acc.length ? `Konto verbunden: ${R.acc.join(', ')}` : '',
    o.bal ? 'Geplante Kontostände übernommen' : '',
    o.flow && D.flow?.nodes?.length ? 'Geldfluss abgeglichen' : ''
  ].filter(Boolean);
  setTimeout(()=>dialog(`<h3>Budget übernommen</h3><ul class="small" style="padding-left:18px">${lines.map(t=>`<li>${esc(t)}</li>`).join('')}</ul>
    <p class="small muted">Deine Zuordnung ist gespeichert – beim nächsten Hochladen wird sie gleich verwendet. «Rückgängig» oben auf der Seite stellt den Stand vorher wieder her.</p>
    <div class="acts"><button class="btn pri" data-dlg="cancel">Verstanden</button></div>`), o.flow ? 400 : 60);
}

// ---- Hochladen: Dateiauswahl, Plus-Knopf, Ziehen und Ablegen ----
bkPick = (prev => function(accept, multiple, capture){
  if(/spreadsheetml|\.xlsx/.test(accept||'')) accept = '.xlsx,.xlsm,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel.sheet.macroEnabled.12,text/csv';
  return prev(accept, multiple, capture);
})(bkPick);
fabSheet = (prev => function(){
  prev();
  const b = document.querySelector('#dlg [data-sheet="bkimport"]'); if(!b || document.querySelector('#dlg [data-sheet="xlsxplan2"]')) return;
  b.insertAdjacentHTML('afterend', `<button class="sheetbtn" data-sheet="xlsxplan2"><span class="wic" style="background:var(--acc)">${ci('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8l8 8M16 8l-8 8"/>')}</span><span class="sp"><b>Budget aus Excel hochladen</b><span>Planung als .xlsx oder .csv – wird automatisch zugeordnet</span></span></button>`);
})(fabSheet);
if(!NATIVE){
  const okDrop = () => D && !S.locked && !$('#dlg')?.open;
  document.addEventListener('dragover', e=>{ if(okDrop() && [...(e.dataTransfer?.types||[])].includes('Files')){ e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  document.addEventListener('drop', async e=>{ const f = e.dataTransfer?.files?.[0]; if(!f || !okDrop()) return; e.preventDefault();
    const nm = f.name.toLowerCase();
    if(/\.(xlsx|xlsm|xls|ods|numbers)$/.test(nm)) return xlsxPlanImport(f);
    if(/\.(csv|txt)$/.test(nm)){ const t = await f.text(); if(xlCsvIsBudget(t)) return xlsxPlanImport(f); if(typeof bkImportFiles==='function') return bkImportFiles([...e.dataTransfer.files]); }
  });
}
// Hinweis auf der Budget-Seite
vBudgetW = (prev => function(){ return prev().replace('<p class="small muted">Deine Excel-Planung einlesen – z. B. ab November für dieses und nächstes Jahr.</p>',
  `<p class="small muted">Deine Planung als .xlsx oder .csv hochladen${NATIVE?'':' – oder die Datei hierher ziehen'}. Die App erkennt Monate, Einkommen und Kategorien selbst und verknüpft sie mit Wallet, Konten und Geldfluss.</p>`); })(vBudgetW);

/* =====================================================================
   1.82.0 – BERATER › FRAG DIE APP: «KANN ICH … AUSGEBEN?»
   Beispiele: «Kann ich heute 200 Franken für eine Dummheit ausgeben?»,
   «Liegen am Samstag 120 Fr. fürs Abendessen drin?», «Kann ich im März CHF 900 für Ferien ausgeben?»
   Geprüft wird (nur auf dem Gerät): Gönn-Topf, Budget der passenden Kategorie, was im Monat
   voraussichtlich übrig bleibt, Geld auf den Zahlungskonten bis zum nächsten Lohn,
   offene Kreditkarte und Reserve. Antwort: Ja · Ja, aber · Besser nicht · Nein – mit Begründung
   und wann es drinliegt.
   ===================================================================== */
var K_WD = ['sonntag','montag','dienstag','mittwoch','donnerstag','freitag','samstag'];
function kWhen(q){
  const s = ' '+bkNorm(q).replace(/\bmaerz\b/g,'marz')+' ', t = todayIso(), wd = new Date(t+'T12:00:00').getDay();
  let r;
  if(/ ubermorgen /.test(s)) return {d:dAdd(t,2), l:'übermorgen'};
  if(/ morgen /.test(s)) return {d:dAdd(t,1), l:'morgen'};
  if((r = q.match(/\b(\d{1,2})\.\s?(\d{1,2})\.(?:\s?((?:20)?\d{2})\b)?/))){ const dd = +r[1], mm = +r[2]; if(dd>=1 && dd<=31 && mm>=1 && mm<=12){
    let y = r[3] ? (r[3].length===2 ? 2000 + +r[3] : +r[3]) : +t.slice(0,4); let d = y+'-'+String(mm).padStart(2,'0')+'-'+String(dd).padStart(2,'0'); if(!r[3] && d<t) d = (y+1)+d.slice(4); return {d, l:'am '+dShort(d)}; } }
  if((r = s.match(/ in (\d+) (tag|tagen|woche|wochen|monat|monaten) /))){ const n = +r[1], u = r[2][0]; const d = u==='t' ? dAdd(t,n) : u==='w' ? dAdd(t,7*n) : ymAdd(TODAY,n)+'-01'; return {d, l:`in ${n} ${r[2]}`}; }
  if(/ (wochenende|weekend) /.test(s)){ const k = (6 - wd + 7) % 7; return {d:dAdd(t,k), l:k===0?'heute (Samstag)':'am Wochenende'}; }
  for(let i=0;i<7;i++) if(s.includes(' '+K_WD[i]+' ') || s.includes(' am '+K_WD[i].slice(0,2)+' ')){ const k = (i - wd + 7) % 7; return {d:dAdd(t,k), l:k===0?'heute':'am '+K_WD[i][0].toUpperCase()+K_WD[i].slice(1)}; }
  if(/ (nachste|nachsten|kommende|kommenden) woche /.test(s)){ const k = ((1 - wd + 7) % 7) || 7; return {d:dAdd(t,k), l:'nächste Woche'}; }
  if(/ (ende monat|ende des monats|monatsende|ende diesen monats) /.test(s)) return {d:mEnd(TODAY), l:'Ende Monat'};
  if(/ (nachste|nachsten|nachster|kommenden|kommender) monat /.test(s)){ const ym = ymAdd(TODAY,1); return {d:ym+'-01', l:'im '+ymLabel(ym), mon:1}; }
  const mi = K_MON.findIndex(m=>s.includes(' '+m+' ') || s.includes(' im '+m.slice(0,3)+' '));
  if(mi>=0){ const yr = s.match(/ (20\d\d) /)?.[1]; let ym = (yr || TODAY.slice(0,4))+'-'+String(mi+1).padStart(2,'0'); if(!yr && ym<TODAY) ym = ymAdd(ym,12);
    return ym===TODAY ? {d:t, l:'diesen Monat'} : {d:ym+'-01', l:'im '+ymLabel(ym), mon:1}; }
  return {d:t, l:'heute'};
}
function kSpendParse(q){
  const s = ' '+bkNorm(q)+' ';
  if(!/ (kann|konnte|darf|durfte|liegt|liegen|reicht|leisten|ausgeben|kaufen|gonnen|drin) /.test(s)) return null;
  const am = q.match(/(\d[\d'’ ]{0,9}(?:[.,]\d{1,2})?)\s*(?:fr\b\.?|franken|chf|\.[-–]|stutz|stei)/i) || q.match(/(?:chf|fr\.?)\s*(\d[\d'’ ]{0,9}(?:[.,]\d{1,2})?)/i);
  if(!am) return null; const a = xlNum(am[1].replace(/\s+$/,'')); if(!isFinite(a) || a<=0) return null;
  const pm = s.match(/ (?:fur|furs|fuer) (?:ein |eine |einen |einem |den |die |das |mein |meine |etwas )?([a-z0-9 ]{2,40}?) (?:ausgeben|kaufen|zahlen|bezahlen|gonnen|leisten|drin|liegen|liegt|$)/);
  let purpose = pm ? pm[1].trim().replace(/\b(heute|morgen|am|im|diese|dieses|diesen)\b.*$/,'').trim() : '';
  if(purpose){ const raw = q.match(new RegExp('(' + purpose.split(' ').map(w=>w.replace(/[^a-z0-9]/g,'').split('').map(ch=>/[aou]/.test(ch)?'['+ch+({a:'ä',o:'ö',u:'ü'})[ch]+ch.toUpperCase()+({a:'Ä',o:'Ö',u:'Ü'})[ch]+']':'['+ch+ch.toUpperCase()+']').join('')).join('\\s+') + ')')); if(raw) purpose = raw[1]; }
  return {a:r2(Math.abs(a)), purpose, when:kWhen(q)};
}
function kFree(ym){ const m = C.m[ym]; if(!m) return null; const inc = m.incB ?? m.incPlan ?? D.income[ym] ?? 0; return r2(inc - D.cats.reduce((t,c)=>t+(m.plan?.[c.id]||0),0)); }
function kSpendAnswer(q){
  const P = kSpendParse(q); if(!P) return null;
  const {a, purpose, when} = P, ym = when.d.slice(0,7), cur = ym===TODAY, today = todayIso();
  // Kategorie aus dem Zweck
  let cat = null; const pn = bkNorm(purpose);
  if(pn){ let best = 0; for(const c of D.cats.filter(c=>!c.deleted && !c.archived && c.id!=='_inc')){ const n = bkNorm(trCat(c.name)); if(n.length>=3 && (pn.includes(n) || n.includes(pn)) && n.length>best){ cat = c; best = n.length; } }
  }
  if(cat?.wid && cat.bud) cat = D.cats.find(c=>c.id===cat.bud) || cat;
  const will = !cat || cat.group==='freizeit';
  const why = [], warn = []; let src = null, left = null;
  // 1. Gönn-Topf
  const g = typeof goennStand==='function' ? goennStand() : null;
  const mIdx = m => +m.slice(0,4)*12 + +m.slice(5);
  let gAv = null; if(g){
    if(g.started) gAv = r2(Math.max(0, g.avail) + Math.max(0, mIdx(ym) - mIdx(TODAY)) * (g.amt||0));
    else if(ym >= g.from) gAv = r2((mIdx(ym) - mIdx(g.from) + 1) * (g.amt||0));
    if(gAv!=null) why.push(`Gönn-Topf ${cur?'jetzt':when.l}: ${cur?'':'voraussichtlich '}<b>CHF ${chf0(gAv)}</b>`); }
  if(will && gAv!=null && a<=gAv){ src = 'goenn'; left = r2(gAv - a); }
  // 2. Budget der Kategorie
  let cRest = null; if(cat && C.m[ym]){ const pl = C.m[ym].plan?.[cat.id]||0, is = Math.max(0, C.ist[cat.id]?.[ym]||0); cRest = r2(pl - (ym<=TODAY ? is : 0));
    if(pl>0) why.push(`Budget «${esc(cat.name)}» ${ymLabel(ym)}: noch <b>CHF ${chf0(Math.max(0,cRest))}</b> von ${chf0(pl)}`); }
  if(!src && cRest!=null && a<=cRest){ src = 'cat'; left = r2(cRest - a); }
  // 3. Was im Monat übrig bleibt
  let mFree = null;
  if(cur){ const f = kForecastMonth(); if(f.hasHist) mFree = r2(f.inc - f.est); else mFree = kFree(ym); }
  else mFree = kFree(ym);
  if(mFree!=null) why.push(`${cur?'Bleibt Ende Monat voraussichtlich übrig':'Im '+ymLabel(ym)+' noch nicht verteilt'}: <b class="${mFree<0?'neg':''}">CHF ${chf0(mFree)}</b>`);
  if(!src && mFree!=null && a<=mFree) src = 'free';
  // 4. Geld auf den Zahlungskonten bis zum Lohn (nur bis zum nächsten Lohn sinnvoll)
  let liq = null; const pd = nextPayday();
  if(!when.mon && (!pd || when.d < pd.d)){
    const liquid = activeAccs().filter(x=>!x.archived && (x.liquid||x.main) && !x.notgroschen && x.wtype!=='spar').reduce((t,x)=>t+accVal(x),0);
    const until = pd ? pd.d : mEnd(TODAY), days = Math.max(1, dDiff(today, until));
    const due = upcoming(days+1).filter(x=>x.v>0 && x.d<until).reduce((t,x)=>t+x.v,0);
    let daily = 0; try{ const f = kForecastMonth(); if(f.hasHist){ const dl = Math.max(1, dDiff(today, mEnd(TODAY))+1); daily = Math.max(0, f.est - f.spent - due) / dl; } }catch(e){}
    liq = r2(liquid - due - daily*days);
    why.push(`Zahlungskonten bis zum Lohn${pd?` am ${dShort(pd.d)}`:''}: CHF ${chf0(liquid)} − geplante Zahlungen ${chf0(due)} − Alltag ca. ${chf0(daily*days)} = <b class="${liq<0?'neg':''}">CHF ${chf0(liq)}</b>`);
  }
  // 5. Warnzeichen
  const kk = typeof kkTot==='function' ? kkTot() : 0; if(kk>0.5) warn.push(`Auf der Kreditkarte sind noch <b>CHF ${chf0(kk)}</b> offen – dort kostet jeder Franken rund 12 % Zins.`);
  if(C.reserveZiel>0){ const na = D.accounts.find(x=>x.notgroschen); const res = na ? accVal(na) : null; if(res!=null && res < C.reserveZiel*0.5) warn.push(`Die Reserve ist erst bei ${pct(Math.max(0,res)/C.reserveZiel)} vom Ziel.`); }
  // Urteil
  const tight = liq!=null && liq - a < 0, close = liq!=null && !tight && liq - a < Math.max(100, a*0.5);
  let v, cls;
  if(tight){ v = 'Nein'; cls = 'neg'; }
  else if(src==='goenn' || src==='cat'){ v = close ? 'Ja, aber knapp' : 'Ja'; cls = close ? 'warn' : 'in'; }
  else if(src==='free'){ v = 'Ja, aber nicht eingeplant'; cls = 'warn'; }
  else { v = 'Besser nicht'; cls = 'neg'; }
  const zweck = cat ? ` für ${esc(cat.name)}` : purpose ? ` für «${esc(purpose)}»` : '';
  let head = `<b class="${cls==='in'?'in':cls==='neg'?'neg':''}">${v}.</b> `;
  if(v==='Nein') head += `CHF ${chf0(a)}${zweck} ${when.l} würde dein Zahlungskonto vor dem nächsten Lohn ins Minus bringen.`;
  else if(src==='goenn') head += `CHF ${chf0(a)}${zweck} ${when.l} passen in deinen Gönn-Topf – dafür ist er da. Danach bleiben CHF ${chf0(left)}.`;
  else if(src==='cat') head += `CHF ${chf0(a)}${zweck} ${when.l} passen ins Budget. Danach bleiben dort CHF ${chf0(left)}.`;
  else if(src==='free') head += `CHF ${chf0(a)}${zweck} ${when.l} gehen, aber sie fehlen dann beim Sparen bzw. bei dem, was Ende Monat übrig bleibt (danach CHF ${chf0(mFree - a)}).`;
  else head += `CHF ${chf0(a)}${zweck} ${when.l} sind weder im Budget noch im Gönn-Topf – das Geld käme aus Reserve oder Sparen.`;
  if(close && v!=='Nein') head += ` Auf den Zahlungskonten bleibt bis zum Lohn nur wenig Luft.`;
  if(!cat && purpose && v!=='Nein') head += ` <span class="muted">«${esc(purpose)}» passt zu keiner Kategorie – gezählt als spontane Ausgabe.</span>`;
  // Wann es drinliegt
  let alt = '';
  if(v==='Besser nicht' || v==='Nein'){
    if(g?.amt>0 && will){ const miss = a - Math.max(0, gAv ?? g.avail); if(miss>0){ const n = Math.ceil(miss / g.amt), ym2 = ymAdd(cur?TODAY:ym, n); alt = `Aus dem Gönn-Topf liegt es ab <b>${ymLabel(ym2)}</b> drin, wenn du bis dahin nichts daraus brauchst.`; } }
    if(!alt){ for(let k=1;k<=12;k++){ const m2 = ymAdd(ym,k), f2 = kFree(m2); if(f2!=null && f2>=a){ alt = `Im <b>${ymLabel(m2)}</b> sind laut Budget CHF ${chf0(f2)} noch nicht verteilt – dann liegt es drin.`; break; } } }
    if(!alt && !g) alt = 'Tipp: Mit einem Gönn-Topf (Gönnen › Gönn-Topf) legst du jeden Monat einen festen Betrag für solche Wünsche zur Seite – ohne schlechtes Gewissen.';
  }
  const ans = `${head}${alt?`<br><span class="small">${alt}</span>`:''}
    <details class="small" style="margin-top:6px"><summary>So gerechnet</summary><ul style="margin:4px 0 0;padding-left:18px">${why.map(x=>`<li>${x}</li>`).join('')}${warn.map(x=>`<li>${x}</li>`).join('')}</ul></details>`;
  return {ans, L:[]};
}
kAsk = (prev => function(q){ try{ const r = kSpendAnswer(q); if(r) return r; }catch(e){ console.warn(e); } return prev(q); })(kAsk);
cardKiAsk = (prev => function(){ return prev()
  .replace('<div class="kex">', `<div class="kex"><button data-kiq="Kann ich heute 200 Franken für eine Dummheit ausgeben?">Kann ich heute 200 Franken für eine Dummheit ausgeben?</button><button data-kiq="Liegen am Samstag 120 Fr. fürs Restaurant drin?">Liegen am Samstag 120 Fr. fürs Restaurant drin?</button>`)
  .replace('placeholder="z. B. Wie viel für Restaurant im Oktober?"', 'placeholder="z. B. Kann ich heute 200 Fr. ausgeben?"'); })(cardKiAsk);
