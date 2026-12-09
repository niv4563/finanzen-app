/* =====================================================================
   99zzzzzz. VERSION 1.86.0 – BUDGET NACH SCHWEIZER AUFBAU, EXCEL-ZUORDNUNG FÜR ALLE
   • Fester Katalog der üblichen Budget-Positionen (wie Budgetvorlagen in der Schweiz):
     Fixkosten · Lebenshaltung · Freizeit & Wünsche · Schuldenabbau · Sparen & Vorsorge –
     jede Position mit Gruppe, Muss · Brauch · Will und vielen Schreibweisen.
   • Excel: Jede Zeile wird über den Katalog erkannt («Krankenversicherung», «KK-Prämie»,
     «Mobile», «Internet,& TV», «Unreg. Ausgaben (unbekannt)» …). Fehlt die Kategorie, wird sie
     mit sauberem Namen angelegt. Zwei Zeilen landen nie unbemerkt in derselben Kategorie.
   • Zeilen mit lauter Nullen werden als Kategorie übernommen (vorher als Abschnitt gelesen).
   • «Kontostand <Konto>» mitten in der Tabelle wird zum geplanten Kontostand.
   • Budget-Seite: «Fehlende Kategorien ergänzen» und «Excel-Vorlage herunterladen»
     (mit deinen Werten oder leer – lässt sich wieder hochladen).
   ===================================================================== */
var BUD_STD = [
  // [Schlüssel, Name, Gruppe, Muss/Brauch/Will, Erkennung, {core: in der Vorlage vorgewählt, pw: Persönliche Wünsche, own: eigener Name aus Excel}]
  ['einkommen_x', '', '', '', /^$/],
  ['miete','Miete / Hypothek','fix','muss',/miete|mietzins|wohnkosten|hypothek|wohnung\b/i,{core:1}],
  ['nebenkosten','Nebenkosten & Energie','fix','muss',/nebenkosten|energie|\bstrom|heizung|\bgas\b|wasser|elektri/i,{core:1}],
  ['steuern','Steuern','fix','muss',/steuer/i,{core:1}],
  ['kk','Krankenkasse','fix','muss',/kranken|grundversicherung|zusatzversicherung|\bkvg\b|kk.?pr[äa]mie|pr[äa]mie/i,{core:1}],
  ['serafe','Serafe (Radio & TV)','fix','muss',/serafe|billag|radio.?(und|&).?tv.?geb/i],
  ['vers','Versicherungen','fix','muss',/versicherung|haftpflicht|hausrat|rechtsschutz|lebensversich/i,{core:1}],
  ['internet','Internet & TV','fix','muss',/internet|\btv\b|fernseh|wlan|festnetz|swisscom|sunrise|\bsalt\b|quickline|init7/i,{core:1}],
  ['mobile','Handy-Abo','fix','muss',/mobile|handy|natel|smartphone|mobilfunk|telefon/i,{core:1}],
  ['oev','Arbeitsweg & ÖV','fix','muss',/arbeitsweg|pendel|\b[öo]\s?v\b|öffentlich|halbtax|\bga\b|generalabo|\bsbb\b|\bbus\b|\btram\b|\bzug\b|velokeller|tarifverbund|libero|zvv/i,{core:1}],
  ['kinder','Kinder & Betreuung','fix','muss',/\bkind|krippe|\bkita\b|betreuung|alimente|unterhaltsbeitr/i],
  ['bank','Bank- & Kontogebühren','fix','muss',/bankgeb|bankspesen|kontof[üu]hr|kontogeb|kartengeb|jahresgeb|\bspesen\b/i],
  ['invest','Investieren (Wertschriften)','spar','brauch',/invest|wertschrift|\betf|aktie|fonds|depot|krypto|bitcoin/i],
  ['pk','Einkauf Pensionskasse','spar','brauch',/pensionskasse|pk.?einkauf|2\.\s?s[äa]ule|\bbvg\b/i],
  ['s3a','Säule 3a','spar','brauch',/s[äa]ule\s?3a|saeule|\b3a\b|vorsorge|3\.\s?s[äa]ule/i,{core:1}],
  ['reserve','Sparen (Reserve)','spar','brauch',/notgroschen|reserve|notfall|^sparen\s*$|^sparen\s*\(|sparkonto|r[üu]cklage|^sparen allgemein/i,{core:1}],
  ['sparziel','Sparziel','spar','brauch',/^sparen\s+[^(\s]|sparziel|eigenheim|wohneigentum|^sparen f[üu]r/i,{own:1}],
  ['abos','Abos & Streaming','freizeit','will',/\babos?\b|abonnement|streaming|netflix|spotify|youtube|disney|zeitung|zeitschrift|apps?\b/i,{core:1}],
  ['kkab','Kreditkarte abzahlen','schulden','muss',/kreditkarte|karte begleichen|kk.?schuld|altschuld/i],
  ['kredit','Kredit & Leasing','schulden','muss',/kredit|leasing|darlehen|\braten\b|abzahlung|r[üu]ckzahlung|klarna|powerpay|bobfinance|schulden/i],
  ['lebensmittel','Lebensmittel','leben','brauch',/lebensmittel|nahrung|grocer|wocheneinkauf|grundnahrung/i,{core:1}],
  ['haushalt','Haushalt & Drogerie','leben','brauch',/haushalt|drogerie|putzmittel|reinigung|waschmittel/i,{core:1}],
  ['koerper','Coiffeur & Körperpflege','leben','brauch',/coiffeur|coiffure|friseur|fris[öo]r|k[öo]rperpflege|kosmetik|hygiene|pers[öo]nliches/i,{core:1}],
  ['kleidung','Kleidung & Schuhe','leben','brauch',/kleid|schuh|\bmode\b|textil/i,{core:1}],
  ['gesundheit','Gesundheitskosten','leben','brauch',/gesundheit|\barzt|zahnarzt|apotheke|medikament|franchise|selbstbehalt|brille|optiker|kontaktlinse|therapie|physio/i,{core:1}],
  ['auto','Auto & Fahrzeug','leben','brauch',/\bauto\b|fahrzeug|benzin|diesel|tanken|parkplatz|parkier|garage|motorrad|roller|\bvelo(?!keller)|e-?bike|vignette|strassenverkehr/i],
  ['bildung','Weiterbildung','leben','brauch',/weiterbildung|bildung|\bkurs|schulgeld|studium|\bcas\b|\bmas\b|lehrgang|lernmaterial/i],
  ['tiere','Haustiere','leben','brauch',/haustier|\btiere?\b|\bhund|\bkatze|tierarzt|futter/i],
  ['fitness','Fitness & Sport','freizeit','will',/fitness|\bgym\b|\bsport|verein|movemi|training|clubbeitr|mitgliedsch/i],
  ['restaurant','Restaurant & Ausgang','freizeit','will',/restaurant|ausgang|essen gehen|ausw[äa]rts|take.?away|\bbar\b|caf[ée]|kantine|mittagessen/i,{core:1}],
  ['freizeit','Freizeit & Hobbys','freizeit','will',/freizeit|hobby|hobbies|kultur|kino|konzert|ausflug|unter leuten|aktivit[äa]t|unterhaltung/i,{core:1}],
  ['ferien','Ferien & Reisen','freizeit','will',/ferien|urlaub|reise/i,{core:1}],
  ['geschenke','Geschenke & Anlässe','freizeit','will',/geschenk|anl[äa]ss|spende|weihnacht|geburtstag/i,{pw:1}],
  ['wuensche','Wünsche & Anschaffungen','freizeit','will',/w[üu]nsch|anschaff|elektronik|m[öo]bel|shopping/i,{pw:1}],
  ['unregb','Unregelmässige Ausgaben (bekannt)','freizeit','brauch',null],
  ['puffer','Unvorhergesehenes (Puffer)','freizeit','brauch',/unbekannt|unvorhergesehen|puffer|^divers|^sonstig|^verschiedenes|unregelm|unreg\b/i,{core:1}],
].filter(x=>x[0]!=='einkommen_x');
var budStdTest = (e, s) => e[0]==='unregb' ? /unreg|einmalig|jahreskost/i.test(s) && /bekannt|einmalig|jahreskost/i.test(s) && !/unbekannt/i.test(s) : e[4].test(s);
function budStdOf(lab){ const s = String(lab||'').replace(/\s+/g,' ').trim(); if(!s) return null;
  for(const e of BUD_STD) if(budStdTest(e, s)) return e;
  const t = trCat(s); if(t && t!==s) for(const e of BUD_STD) if(budStdTest(e, t)) return e;
  return null; }
var budStdKey = c => c.std || budStdOf(c.name)?.[0] || null;
var budStdGet = k => BUD_STD.find(e=>e[0]===k);
// eigene Kategorie zum Katalog-Eintrag (nicht archiviert zuerst, sonst die ähnlichste)
function budStdCat(k, lab){ const c = xlOwn().filter(c=>budStdKey(c)===k); if(!c.length) return null;
  c.sort((a,b)=>(!!a.archived - !!b.archived) || (xlSim(lab||'', b.name) - xlSim(lab||'', a.name))); return c[0]; }
var xlClean = s => String(s||'').replace(/\s*,\s*&\s*/g,' & ').replace(/\s*\(\s*\+\s*/g,' (+').replace(/[\s,;:·…\.]+$/,'').replace(/\s+/g,' ').trim().slice(0,40);
// Gruppe und Muss · Brauch · Will: Katalog, Abschnitt der Tabelle hat Vorrang bei der Gruppe
function budStdGroup(e, sec){
  let g = e[2], n = e[3]; const s = String(sec||'');
  const sg = /fix/i.test(s) ? 'fix' : /r[üu]ckzahl|schuld|abzahl|abbau/i.test(s) ? 'schulden' : /spar|anlag|vorsorge|invest/i.test(s) ? 'spar' : null;
  if(sg && sg!==g && !(sg==='fix' && e[2]==='schulden')){ g = sg; n = sg==='fix' ? (e[3]==='muss' ? 'muss' : 'brauch') : sg==='schulden' ? 'muss' : 'brauch'; }
  return {g, n, pw: g==='freizeit' && !!e[5]?.pw};
}

/* ---- Tabelle lesen: Nullzeilen und Kontostände in der Tabelle ---- */
xlTable = function(sh, rows){
  const H = xlHeader(rows); if(!H) return null;
  let year = xlSheetYear({name:sh.name, rows}, H.ri), guessed = false;
  const cols = H.cols.slice().sort((a,b)=>a.i-b.i);
  if(!cols.some(c=>c.y)){ if(!year){ year = +TODAY.slice(0,4); guessed = true; } }
  let cy = cols.find(c=>c.y)?.y ?? year; const firstY = cols.findIndex(c=>c.y);
  if(firstY>0){ let y = cols[firstY].y; for(let k=firstY-1;k>=0;k--){ if(cols[k].m > cols[k+1].m) y--; cols[k].y = y; } }
  for(let k=0;k<cols.length;k++){ if(cols[k].y){ cy = cols[k].y; continue; } if(k>0 && cols[k].m < cols[k-1].m) cy++; cols[k].y = cy; }
  const first = Math.min(...cols.map(c=>c.i)), pos = [], bal = []; let sec = '';
  for(const r of rows.slice(H.ri+1)){ if(!r) continue;
    const pre = r.slice(0, first).map(v=>typeof v==='string' ? v.trim() : '').filter(v=>v && isNaN(xlNum(v)));
    if(pre.some(x=>XL_STOP3.test(x) || XL_STOP.test(x))) break;
    if(xlHeader([r])) break;
    const lab = pre.at(-1); if(!lab) continue;
    const vals = {}, sv = {}; let any = false, num = 0;
    for(const c of cols){ const n = xlNum(r[c.i]); if(isFinite(n)){ num++; sv[xlYm(c.y, c.m)] = r2(n); if(Math.abs(n)>=0.005){ vals[xlYm(c.y, c.m)] = r2(Math.abs(n)); any = true; } } }
    if(pre.length>=2) sec = pre.at(-2);
    // «Kontostand PostFinance» in der Tabelle → geplanter Kontostand (nicht «Kontostand Anfang/Ende Monat»)
    if(/^kontostand\b/i.test(lab) && !/anfang|ende|total|gesamt/i.test(lab)){ if(any) bal.push({lab:lab.replace(/^kontostand\s*/i,'').trim() || lab, vals:sv}); continue; }
    if(!any){
      // Zeile mit Zahlen, aber überall 0 → Position mit Budget 0 (kein Abschnitt)
      if(num >= Math.min(3, cols.length) && !XL_SKIP.test(lab)){ pos.push({lab, sec, vals:{}, zero:true}); continue; }
      if(pre.length===1 && lab.length<=40 && !XL_SKIP.test(lab)) sec = lab; continue; }
    pos.push({lab, sec, vals});
  }
  if(!pos.length) return null;
  return {sheet:sh.name, year:String(cols[0].y), pos, bal, months:[...new Set(cols.map(c=>xlYm(c.y,c.m)))].sort(), guessed};
};
xlsxPlans3 = (prev => function(sheets){ const out = prev(sheets); S._xlInBal = out.flatMap(p=>p.bal||[]); return out; })(xlsxPlans3);
xlBalPlans = (prev => function(){ const out = prev(), have = new Set(out.map(x=>x.lab));
  for(const b of S._xlInBal||[]) if(!have.has(b.lab)) out.push(b); return out; })(xlBalPlans);

/* ---- Zuordnung ---- */
xlGroup3 = (prev => function(lab, sec){ const e = budStdOf(lab); if(e && !XL_LOHN.test(lab)) return budStdGroup(e, sec); return prev(lab, sec); })(xlGroup3);
xlAuto3 = (prev => function(lab, sec){
  const base = lab.replace(/\s*\([^)]*\)\s*$/,''), U = (S._xlUsed ??= new Set()), N = (S._xlNew ??= {});
  const take = id => { if(U.has(id)) return null; U.add(id); return id; };
  const learned = D.settings?.xlMap?.[lab];
  if(learned && (['_skip','_inc','_side'].includes(learned) || D.cats.some(c=>c.id===learned && !c.deleted))){ if(!['_skip','_inc','_side'].includes(learned)) U.add(learned); return learned; }
  const r = prev(lab, sec); if(['_skip','_inc','_side'].includes(r)) return r;
  // 1. gleicher Name
  const same = xlOwn().find(c=>bkNorm(c.name)===bkNorm(lab) || bkNorm(c.name)===bkNorm(base)); if(same){ const t = take(same.id); if(t) return t; }
  // 2. Katalog (ganze Zeile, mit Klammer – «(bekannt)» / «(unbekannt)» zählt)
  const e = budStdOf(lab);
  if(e){ const c = budStdCat(e[0], lab);
    if(c && !(e[5]?.own && bkNorm(c.name)!==bkNorm(xlClean(lab)))){ const t = take(c.id); if(t) return t; }
    const gi = budStdGroup(e, sec); let name = e[5]?.own ? xlClean(lab) : e[1];
    if(Object.values(N).some(n=>n.name===name)) name = xlClean(lab);          // zweite Zeile derselben Art → eigener Name
    N[lab] = {k:e[0], name, ...gi}; return '_new'; }
  // 3. bisherige Logik – aber nie zwei Zeilen still in dieselbe Kategorie
  if(r!=='_new'){ const t = take(r); if(t) return t; }
  return '_new';
})(xlAuto3);
xlDialog3 = (prev => function(plans){
  S._xlUsed = new Set(); S._xlNew = {};
  const r = prev(plans);
  try{ document.querySelectorAll('#dlg select[id^="xa"]').forEach(s=>{ const lab = s.closest('label')?.querySelector('b')?.textContent; const n = S._xlNew[lab]; const o = s.querySelector('option[value="_new"]');
      if(o) o.textContent = n ? `Neu: ${n.name} (${gLabel(n.g, n.pw)} · ${({muss:'Muss',brauch:'Brauch',will:'Will'})[n.n]})` : `Neu: ${xlClean(lab)} (${o.textContent.replace(/^Neue Kategorie \(|\)$/g,'')})`; });
    const ul = document.querySelector('#dlg .card ul'), nN = Object.keys(S._xlNew).length;
    if(ul && nN) ul.insertAdjacentHTML('beforeend', `<li>Nach Schweizer Budget-Aufbau erkannt – neu angelegt werden: ${esc(Object.values(S._xlNew).slice(0,8).map(n=>n.name).join(', '))}${nN>8?' …':''}</li>`);
  }catch(e){}
  return r;
})(xlDialog3);
xlsxApply3 = (prev => function(sel, von, bis, map, mapping, o){
  const snap = JSON.stringify(D), made = [];
  try{
    for(const m of mapping){ const id = map[m.lab]; if(!id || id==='_skip' || id==='_inc' || id==='_side') continue;
      const zero = sel.some(p=>p.pos.some(x=>x.lab===m.lab && x.zero));
      if(id==='_new'){ const n = S._xlNew?.[m.lab];
        const nm = n ? n.name : xlClean(m.lab), gi = n || m.gi || xlGroup3(m.lab, m.sec);
        let c = xlOwn().find(c=>bkNorm(c.name)===bkNorm(nm));
        if(!c){ c = {id:'c'+uid(), name:nm, group:gi.g, acc:null, keep:true, need:gi.n}; if(gi.pw) c.pw = true; if(n?.k) c.std = n.k; D.cats.push(c); made.push(c); }
        else c.archived = false;
        map[m.lab] = c.id; D.settings.xlMap ??= {}; D.settings.xlMap[m.lab] = c.id; }
      else { const c = D.cats.find(x=>x.id===id); const e = budStdOf(m.lab); if(c && e && !c.std && budStdKey(c)===e[0]) c.std = e[0]; if(c && zero) c.archived = false; }
    }
  }catch(e){ console.warn(e); }
  const r = prev(sel, von, bis, map, mapping, o);
  if(S.undo) S.undo.snap = snap;
  if(made.length){ save(); setTimeout(()=>{ const ul = document.querySelector('#dlg ul'); if(ul && /Budget übernommen/.test($('#dlg').innerText)) ul.insertAdjacentHTML('beforeend', `<li>Neue Kategorien: ${esc(made.map(c=>`${c.name} (${gLabel(c.group, c.pw)})`).join(', '))}</li>`); }, o.flow ? 500 : 150); }
  return r;
})(xlsxApply3);

/* ---- Fehlende Kategorien nach Schweizer Muster ergänzen ---- */
function budStdDialog(){
  const order = ['fix','leben','freizeit','schulden','spar'], list = BUD_STD.filter(e=>!e[5]?.own);
  const body = order.map(g=>{ const es = list.filter(e=>e[2]===g); if(!es.length) return '';
    return `<div class="card" style="padding:8px 12px;margin:6px 0"><b>${esc(GROUPS[g].n)}</b>${es.map(e=>{ const c = budStdCat(e[0]);
      return c && !c.archived ? `<div class="li small"><span class="sp">✓ ${esc(c.name)}</span><span class="muted">vorhanden</span></div>`
        : `<label class="li acl small"><span class="sp">${esc(e[1])} <span class="muted">· ${({muss:'Muss',brauch:'Brauch',will:'Will'})[e[3]]}${c?' · ausgeblendet':''}</span></span><input type="checkbox" class="sw bstd" data-k="${e[0]}" ${e[5]?.core?'checked':''}></label>`; }).join('')}</div>`; }).join('');
  dialog(`<h3>Kategorien nach Schweizer Muster</h3>
    <p class="small muted" style="margin-top:0">Die üblichen Positionen eines Schweizer Budgets – Fixkosten, Lebenshaltung, Freizeit, Schulden, Sparen. Was du schon hast, ist abgehakt. Neue Kategorien starten mit Budget 0; Werte trägst du unter Planen ein oder lädst sie aus Excel.</p>${body}${acts(true)}`,
  ()=>{ let n = 0;
    document.querySelectorAll('.bstd:checked').forEach(x=>{ const e = budStdGet(x.dataset.k), ex = budStdCat(e[0]);
      if(ex){ ex.archived = false; n++; return; }
      const gi = budStdGroup(e, ''), c = {id:'c'+uid(), name:e[1], group:gi.g, acc:null, keep:true, need:gi.n, std:e[0]}; if(gi.pw) c.pw = true; D.cats.push(c); n++; });
    if(n){ save(); calc(); render(); setTimeout(()=>toastMsg(`${n} Kategorie${n===1?'':'n'} ergänzt`), 50); } });
}

/* ---- Excel-Vorlage (.xlsx) schreiben ---- */
var CRC_T = (()=>{ const t = new Uint32Array(256); for(let n=0;n<256;n++){ let c = n; for(let k=0;k<8;k++) c = c&1 ? 0xEDB88320 ^ (c>>>1) : c>>>1; t[n] = c>>>0; } return t; })();
var crc32 = u => { let c = 0xFFFFFFFF; for(let i=0;i<u.length;i++) c = CRC_T[(c ^ u[i]) & 255] ^ (c>>>8); return (c ^ 0xFFFFFFFF)>>>0; };
function zipStore(files){ // [{name, text}] → Uint8Array (ohne Kompression)
  const te = new TextEncoder(), parts = [], cent = []; let off = 0;
  for(const f of files){ const nm = te.encode(f.name), d = te.encode(f.text), crc = crc32(d), h = new DataView(new ArrayBuffer(30));
    h.setUint32(0,0x04034b50,true); h.setUint16(4,20,true); h.setUint16(6,0x0800,true); h.setUint16(8,0,true); h.setUint32(14,crc,true); h.setUint32(18,d.length,true); h.setUint32(22,d.length,true); h.setUint16(26,nm.length,true);
    parts.push(new Uint8Array(h.buffer), nm, d);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0,0x02014b50,true); c.setUint16(4,20,true); c.setUint16(6,20,true); c.setUint16(8,0x0800,true); c.setUint32(16,crc,true); c.setUint32(20,d.length,true); c.setUint32(24,d.length,true); c.setUint16(28,nm.length,true); c.setUint32(42,off,true);
    cent.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + d.length; }
  const cs = cent.reduce((a,x)=>a+x.length,0), e = new DataView(new ArrayBuffer(22)); e.setUint32(0,0x06054b50,true); e.setUint16(8,files.length,true); e.setUint16(10,files.length,true); e.setUint32(12,cs,true); e.setUint32(16,off,true);
  const all = [...parts, ...cent, new Uint8Array(e.buffer)], out = new Uint8Array(all.reduce((a,x)=>a+x.length,0)); let p = 0; for(const x of all){ out.set(x, p); p += x.length; } return out;
}
var xmlEsc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
var xlCol = i => { let s = ''; i++; while(i){ const m = (i-1)%26; s = String.fromCharCode(65+m) + s; i = Math.floor((i-1)/26); } return s; };
function xlsxBuild(sheets){ // [{name, rows:[[{v,s}|string|number]], widths}]
  const sx = sheets.map((sh,si)=>{ const rows = sh.rows.map((r,ri)=>`<row r="${ri+1}">${r.map((c,ci)=>{ if(c==null || c==='') return ''; const o = typeof c==='object' ? c : {v:c}; const ref = xlCol(ci)+(ri+1), st = o.s ? ` s="${o.s}"` : '';
      if(o.f) return `<c r="${ref}"${st}><f>${xmlEsc(o.f)}</f><v>${o.v ?? 0}</v></c>`;
      return typeof o.v==='number' ? `<c r="${ref}"${st}><v>${o.v}</v></c>` : `<c r="${ref}" t="inlineStr"${st}><is><t>${xmlEsc(o.v)}</t></is></c>`; }).join('')}</row>`).join('');
    return {name:`xl/worksheets/sheet${si+1}.xml`, text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane xSplit="2" ySplit="1" topLeftCell="C2" activePane="bottomRight" state="frozen"/></sheetView></sheetViews><cols>${(sh.widths||[]).map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData></worksheet>`}; });
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((s,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" applyNumberFormat="1"/><xf numFmtId="164" fontId="1" fillId="0" borderId="0" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`;
  return zipStore([{name:'[Content_Types].xml', text:ct},
    {name:'_rels/.rels', text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`},
    {name:'xl/workbook.xml', text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${xmlEsc(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`},
    {name:'xl/_rels/workbook.xml.rels', text:`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`},
    {name:'xl/styles.xml', text:styles}, ...sx]);
}
var MON_DE = ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
function budXlsxSheet(year, withVals){
  const ms = MON_DE.map((_,i)=>year+'-'+String(i+1).padStart(2,'0')), C0 = 2, rows = [], tot = [];
  const num = v => ({v: r2(+v||0), s:2});
  const line = (sec, lab, f, bold) => { const vals = ms.map(m=>withVals ? r2(+f(m)||0) : 0), ri = rows.length+1;
    rows.push([sec ? {v:sec, s:1} : '', bold ? {v:lab, s:1} : lab, ...vals.map(v=>bold ? {v, s:3} : num(v)), {f:`SUM(${xlCol(C0)}${ri}:${xlCol(C0+11)}${ri})`, v:r2(vals.reduce((a,b)=>a+b,0)), s:3}]); return vals; };
  rows.push([{v:'Bereich', s:1}, {v:'Position', s:1}, ...MON_DE.map(m=>({v:m, s:1})), {v:'Summe', s:1}]);
  const inc = []; inc.push(line('Einkommen', 'Lohn (netto)', m=>lohnOf(m)));
  for(const s of (D.incSide||[])) inc.push(line('', s.name, m=>s.plan?.[m]));
  const own = D.cats.filter(c=>!c.deleted && !c.archived && !c.wid && !['_inc','_offen','_tr','rueck'].includes(c.id));
  for(const g of ['fix','leben','freizeit','schulden','spar']){
    const mine = own.filter(c=>c.group===g);
    let cs = mine.map(c=>({n:c.name, f:m=>D.plan[c.id]?.[m]}));
    // leere Vorlage: dazu die üblichen Positionen, die noch fehlen
    if(!withVals) for(const e of BUD_STD) if(e[5]?.core && budStdGroup(e,'').g===g && !own.some(c=>budStdKey(c)===e[0])) cs.push({n:e[1], f:()=>0});
    if(!cs.length) continue;
    cs.forEach((c,i)=>tot.push(line(i ? '' : GROUPS[g].n, c.n, c.f)));
  }
  rows.push([]);
  const sumE = ms.map((_,k)=>inc.reduce((a,v)=>a+v[k],0)), sumA = ms.map((_,k)=>tot.reduce((a,v)=>a+v[k],0));
  const ri = rows.length+1; rows.push(['', {v:'Ausgaben total', s:1}, ...sumA.map(v=>({v:r2(v), s:3}))]);
  rows.push(['', {v:'Differenz (Einkommen − Ausgaben)', s:1}, ...sumE.map((v,k)=>({v:r2(v - sumA[k]), s:3}))]);
  return {name:`Budget ${year}`, rows, widths:[22, 34, ...MON_DE.map(()=>11), 12]};
}
async function budXlsxDownload(withVals){
  const y = +(S.year || TODAY.slice(0,4)), u8 = xlsxBuild([budXlsxSheet(y, withVals), budXlsxSheet(y+1, withVals)]);
  const name = withVals ? `Budget_${y}-${y+1}.xlsx` : `Budget_Vorlage_${y}-${y+1}.xlsx`;
  if(NATIVE){ try{ const FS = plug('Filesystem'), SH = plug('Share'); const r = await FS.writeFile({path:name, data:b64big(u8), directory:'CACHE'});
      await SH.share({title:name, files:[r.uri], dialogTitle:'Excel-Datei speichern oder teilen'}).catch(e=>{ if(!/cancel/i.test(e?.message||'')) throw e; });
      setTimeout(()=>FS.deleteFile({path:name, directory:'CACHE'}).catch(()=>{}), 120000); }
    catch(e){ alert('Speichern nicht möglich: '+(e?.message||e)); } return; }
  const url = URL.createObjectURL(new Blob([u8], {type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url), 2000);
}
function budXlsxDialog(){
  dialog(`<h3>Excel-Vorlage herunterladen</h3>
    <p class="small muted" style="margin-top:0">Gleicher Aufbau, den die App beim Hochladen erkennt: Monate als Spalten, Abschnitte Einkommen · Fixkosten · Lebenshaltung · Freizeit & Wünsche · Schuldenabbau · Sparen & Vorsorge. Je ein Blatt für dieses und nächstes Jahr. Ausfüllen und wieder hochladen.</p>
    <div class="acts" style="flex-wrap:wrap"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn" data-dlg="leer">Leere Vorlage</button><button class="btn pri" data-dlg="ok">Mit meinen Werten</button></div>`,
  k=>{ if(k==='ok' || k==='leer') setTimeout(()=>budXlsxDownload(k==='ok'), 30); });
}
document.addEventListener('click', e=>{ const a = e.target.closest('[data-act="budstd"],[data-act="budxlsx"]'); if(!a || !D) return; e.stopPropagation();
  if(a.dataset.act==='budstd') budStdDialog(); else budXlsxDialog(); }, true);
vBudgetW = (prev => function(){ return prev().replace('<button class="btn" data-act="xlsxplan2">Excel-Datei wählen</button>',
  `<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn" data-act="xlsxplan2">Excel-Datei wählen</button><button class="btn ghost" data-act="budxlsx">Excel-Vorlage herunterladen</button><button class="btn ghost" data-act="budstd">Fehlende Kategorien ergänzen</button></div>`); })(vBudgetW);
