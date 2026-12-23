/* ---------- 1.99.0: SAMMELDATEI «FINANZEN-IMPORT» – ALLE KONTEN IN EINEM SCHRITT ----------
   Eine Excel-Datei mit einem Blatt pro Konto (Kopf «Finanzen-Import: Konto», IBAN bzw. Kartenkonto)
   und einem Blatt «Regelmässig». Beim Hochladen:
   1. Konten werden über IBAN/Kartenkonto bzw. Namen erkannt (sonst einmal fragen, auch «neues Konto»).
   2. Kategorien aus der Datei werden den App-Kategorien zugeordnet (Vorschlag, wird gemerkt).
   3. Vorschau: was neu ist, was schon in der App ist (gleiches Konto, gleicher Betrag, ± 3 Tage),
      was verbessert wird (bisher «ohne Kategorie» oder nicht als Übertrag erkannt).
   4. Überträge zwischen eigenen Konten sind in der Datei gepaart (Spalte Übertrag/Gegenkonto).
   5. Regelmässige Zahlungen werden zu geplanten Zahlungen – die App zeigt dann, was im Monat
      schon abgebucht ist und was noch kommt. Alles mit Rückgängig. */
var FI_FREQ = {monatlich:'M', 'vierteljährlich':'Q', 'halbjährlich':'H', 'jährlich':'J', 'wöchentlich':'W'};
var fiStr = v => v == null ? '' : String(v).trim();
function fiIsFile(sheets){ return sheets.some(s => fiStr(s.rows?.[0]?.[0]) === 'Finanzen-Import:'); }
function fiParse(sheets){
  const R = {accs:[], rec:[]};
  for(const s of sheets){ const rows = s.rows || [], kind = fiStr(rows[0]?.[1]); if(fiStr(rows[0]?.[0]) !== 'Finanzen-Import:') continue;
    const meta = {}; let hi = -1;
    for(let i = 1; i < rows.length; i++){ const a = fiStr(rows[i]?.[0]); if(!a) continue; if(/^(datum|name)$/i.test(a)){ hi = i; break; } meta[a.replace(/:$/, '').toLowerCase()] = fiStr(rows[i]?.[1]); }
    if(hi < 0) continue; const H = rows[hi].map(x => bkNorm(fiStr(x))), col = n => H.indexOf(bkNorm(n)), body = rows.slice(hi + 1).filter(r => r && r.some(x => fiStr(x)));
    if(kind === 'Regelmässig'){
      for(const r of body){ const g = n => fiStr(r[col(n)]); if(!g('Name')) continue;
        R.rec.push({name:g('Name'), tr:/übertrag/i.test(g('Art')), von:g('Von Konto'), nach:g('Nach Konto'), amount:Math.abs(csvNum(r[col('Betrag')]) || 0),
          freq:FI_FREQ[g('Rhythmus').toLowerCase()] || 'M', day:+g('Tag') || null, cat:g('Kategorie'), match:g('Erkennen an'), last:csvDate(g('Zuletzt')), next:csvDate(g('Nächstes Mal')), stat:g(rows[hi].map(fiStr).find(h => /^stand/i.test(h)) || 'x')}); }
      continue; }
    const name = meta.kontoname || s.name, idSrc = meta.iban || meta.kartenkonto || '';
    const key = idSrc ? 'id:' + idSrc.replace(/[\s"=]/g, '').toUpperCase() : 'name:' + bkNorm(name);
    const list = [];
    for(const r of body){ const g = n => r[col(n)], d = csvDate(fiStr(g('Datum'))), sa = typeof g('Betrag') === 'number' ? g('Betrag') : csvNum(g('Betrag'));
      if(!d || !isFinite(sa) || Math.abs(sa) < 0.004) continue;
      const sal = g('Saldo'); list.push({d, sa:r2(sa), text:fiStr(g('Text')), cat:fiStr(g('Kategorie')), tr:/^(ja|x|1|true)$/i.test(fiStr(g('Übertrag'))), gegen:fiStr(g('Gegenkonto')),
        saldo:sal === '' || sal == null ? NaN : (typeof sal === 'number' ? sal : csvNum(sal)), txn:fiStr(g('Transaktions-Nr')), pend:/ausstehend/i.test(fiStr(g('Status'))), hint:fiStr(g('Hinweis'))}); }
    R.accs.push({sheet:s.name, name, key, cur:(meta['währung'] || 'CHF').toUpperCase(), art:meta.kontoart || '', list}); }
  return R;
}
// Konto: gemerkte Zuordnung › gleicher Name › ähnlicher Name
function fiGuessAcc(a){
  const m = D.accMap?.[a.key] || D.accMap?.['name:' + bkNorm(a.name)]; if(m && D.accounts.some(x => x.id === m)) return m;
  const n = bkNorm(a.name), L = D.accounts.filter(x => !x.archived);
  const same = L.find(x => bkNorm(x.name) === n); if(same) return same.id;
  const words = n.split(' ').filter(w => w.length > 3);
  const best = L.map(x => ({x, s:words.filter(w => bkNorm(x.name).includes(w)).length + (accCur(x) === a.cur ? .5 : 0) + (/visa|karte/i.test(a.name) && accGrp(x) === 'karte' ? 1 : 0) + (/spar/i.test(a.name) && accGrp(x) === 'sparen' ? 1 : 0)}))
    .filter(o => o.s >= 1.5).sort((p, q) => q.s - p.s)[0];
  return best ? best.x.id : '';
}
function fiGuessCat(name){
  if(!name || /^übertrag$/i.test(name)) return '';
  const mp = D.settings.impCatMap?.[name]; if(mp && (mp === '_offen' || D.cats.some(c => c.id === mp))) return mp;
  if(/^(einnahmen|zinsen|rückzahlung von freunden)$/i.test(name) && /zins|einnahmen/i.test(name)) return '_inc';
  const n = bkNorm(name), L = D.cats.filter(c => !c.archived && !c.wid);
  const eq = L.find(c => bkNorm(c.name) === n); if(eq) return eq.id;
  const words = n.split(' ').filter(w => w.length > 3 && !/^(und|take|away)$/.test(w));
  const inc = L.find(c => { const cn = bkNorm(c.name); return words.some(w => cn.includes(w)) || (cn.length > 3 && n.includes(cn)); }); if(inc) return inc.id;
  const rev = L.find(c => bkNorm(c.name).split(' ').some(w => w.length > 3 && n.includes(w))); if(rev) return rev.id;
  return '';
}
// schon in der App? gleiches Konto, gleicher Betrag, höchstens 3 Tage auseinander
function fiMatch(acc, x, used){
  return D.tx.find(t => !used.has(t.id) && !t.planned && !t.vorm && (t.bacc || t.acc) === acc && Math.abs((t.imp ? +t.sa : sv(t)) - x.sa) < 0.011 && Math.abs(bkDayDiff(t.d, x.d)) <= 3);
}
function fiPlan(P, accOf, catOf){
  const used = new Set(), out = {rows:[], neu:0, da:0, besser:0, perAcc:{}, rec:[]};
  for(const a of P.accs){ const acc = accOf[a.key]; const S2 = out.perAcc[a.key] = {name:a.name, acc, neu:0, da:0, besser:0, tr:0};
    if(!acc) continue;
    for(const x of a.list){ const m = fiMatch(acc, x, used); if(m) used.add(m.id);
      const gegen = x.gegen ? accOf[(P.accs.find(b => b.name === x.gegen) || {}).key] || fiGuessAcc({name:x.gegen, key:'name:' + bkNorm(x.gegen), cur:a.cur}) : '';
      const cat = x.tr ? BK_TRANSFER : (catOf[x.cat] || '');
      const better = m && m.imp && ((x.tr && !isTr(m)) || (!x.tr && cat && cat !== '_offen' && (!m.c || m.c === '_offen')));
      out.rows.push({a, acc, x, m, gegen, cat, better}); if(x.tr) S2.tr++;
      if(m){ if(better){ S2.besser++; out.besser++; } else { S2.da++; out.da++; } } else { S2.neu++; out.neu++; } } }
  for(const r of P.rec){ const von = accOf[(P.accs.find(b => b.name === r.von) || {}).key] || fiGuessAcc({name:r.von, key:'name:' + bkNorm(r.von), cur:'CHF'}), nach = r.nach ? (accOf[(P.accs.find(b => b.name === r.nach) || {}).key] || fiGuessAcc({name:r.nach, key:'name:' + bkNorm(r.nach), cur:'CHF'})) : '';
    const words = String(r.match || '').split(',').map(bkNorm).filter(Boolean);
    const exist = (D.plans || []).find(p => !p.off && (p.acc === von || !p.acc) && Math.abs(Math.abs(+p.amount || 0) - r.amount) <= r.amount * 0.15 + 0.5
      && (words.some(w => bkNorm(p.match || '').includes(w) || bkNorm(p.name || '').includes(w)) || bkNorm(p.name || '') === bkNorm(r.name)));
    out.rec.push({r, von, nach, exist}); }
  return out;
}
function fiAccDialog(P){
  const accOpts = sel => `<option value="">– bitte Konto wählen –</option><option value="_nein">Nicht importieren</option><option value="_new">＋ Neues Konto anlegen</option>${D.accounts.filter(a => !a.archived).map(a => `<option value="${a.id}" ${a.id === sel ? 'selected' : ''}>${esc(a.name)}${accCur(a) !== 'CHF' ? ' (' + esc(accCur(a)) + ')' : ''}</option>`).join('')}`;
  const cats = [...new Set(P.accs.flatMap(a => a.list.filter(x => !x.tr && x.cat).map(x => x.cat)))].sort((a, b) => a.localeCompare(b, 'de'));
  const catOpts = sel => `<option value="_offen">Ohne Kategorie (später zuordnen)</option><option value="_inc" ${sel === '_inc' ? 'selected' : ''}>Einkommen</option>${D.cats.filter(c => !c.archived && !c.wid).sort((a, b) => a.name.localeCompare(b.name, 'de')).map(c => `<option value="${c.id}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}`;
  const n = P.accs.reduce((s, a) => s + a.list.length, 0);
  dialog(`<h3>Sammeldatei: ${P.accs.length} Konten, ${n} Buchungen</h3>
    <p class="small muted" style="margin-top:-6px">Einmal zuordnen – die App merkt es sich fürs nächste Mal.</p>
    <h4 style="margin:10px 0 4px">Konten</h4>
    ${P.accs.map((a, i) => { const g = fiGuessAcc(a); return `<label class="f">${esc(a.name)} <span class="small muted">· ${a.list.length} Buchungen${a.cur !== 'CHF' ? ' · ' + esc(a.cur) : ''}${a.art ? ' · ' + esc(a.art) : ''}</span><select id="fia${i}">${accOpts(g || (D.accounts.length ? '' : '_new'))}</select></label>`; }).join('')}
    <details ${cats.some(c => !fiGuessCat(c)) ? 'open' : ''}><summary><b>Kategorien</b> <span class="small muted">· ${cats.length} aus der Datei</span></summary>
    <div class="ficats">${cats.map((c, i) => `<label class="f">${esc(c)} <span class="small muted">· ${P.accs.reduce((s, a) => s + a.list.filter(x => !x.tr && x.cat === c).length, 0)}×</span><select id="fic${i}">${catOpts(fiGuessCat(c) || '_offen')}</select></label>`).join('')}</div></details>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Weiter zur Vorschau</button></div>`,
  k => { if(k !== 'ok') return;
    if(P.accs.some((a, i) => !val('fia' + i))){ toastMsg('Bitte bei jeder Datei ein Konto wählen'); try{ fiAccCheck(); }catch(e){} return false; }      // früher wurde sie still übersprungen
    const accOf = {}, catOf = {};
    P.accs.forEach((a, i) => { let v = val('fia' + i); if(v === '_nein') v = '';
      if(v === '_new'){ const grp = /kredit|karte|visa/i.test(a.art + a.name) ? 'karte' : /spar/i.test(a.art + a.name) ? 'sparen' : a.cur !== 'CHF' ? 'alltag' : 'alltag';
        const id = 'a' + uid(), st = a.list.map(x => x.d).sort()[0]?.slice(0, 7) || TODAY;
        D.accounts.push({id, name:a.name, kind:grp === 'karte' ? 'debt' : 'asset', grp, cur:a.cur, rate:0, startYm:st, start:0, out:0, outM:{}, abos:false, liquid:grp !== 'karte'}); v = id; }
      if(v){ accOf[a.key] = v; (D.accMap ??= {})[a.key] = v; D.accMap['name:' + bkNorm(a.name)] = v; } });
    cats.forEach((c, i) => { const v = val('fic' + i); catOf[c] = v; (D.settings.impCatMap ??= {})[c] = v; });
    setTimeout(() => fiPreview(P, accOf, catOf), 40); });
}
function fiPreview(P, accOf, catOf){
  const X = fiPlan(P, accOf, catOf), newRec = X.rec.filter(r => !r.exist && r.von);
  dialog(`<h3>Vorschau</h3>
    <div class="fiprev">${Object.values(X.perAcc).map(s => `<div class="firow"><b>${esc(s.name)}</b>${s.acc ? `<span class="small">${s.neu} neu · ${s.da} schon da${s.besser ? ` · ${s.besser} verbessert` : ''}${s.tr ? ` · ${s.tr} Überträge` : ''}</span><span class="small muted">→ ${esc(accName(s.acc))}</span>` : '<span class="small muted">wird nicht importiert</span>'}</div>`).join('')}</div>
    <p class="small" style="margin:8px 0 0"><b>${X.neu} neue Buchungen</b> werden übernommen. <b>${X.da}</b> sind schon in der App und werden übersprungen${X.besser ? `, <b>${X.besser}</b> bestehende bekommen die Kategorie bzw. werden als Übertrag erkannt` : ''}.</p>
    ${X.rec.length ? `<label class="chk" style="margin-top:10px;align-items:flex-start"><input type="checkbox" id="fir" ${newRec.length ? 'checked' : ''}><span><b>Regelmässige Zahlungen übernehmen</b> – ${newRec.length} neu, ${X.rec.length - newRec.length} schon geplant<br><span class="small muted">Daueraufträge, Abos und Jahresrechnungen werden geplante Zahlungen. Dann zeigt die App unter «Kommende Zahlungen» und «Bis zum Lohn», was diesen Monat schon abgebucht ist und was noch kommt.</span></span></label>` : ''}
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Importieren</button></div>`,
  k => { if(k !== 'ok') return; const withRec = !!$('#fir')?.checked; setTimeout(() => X.neu >= 100 && typeof grobAsk === 'function' ? grobAsk(`${X.neu} neue Buchungen`, 'So viele Buchungen auf einmal verändern deine Zahlen stark.', () => fiApply(P, X, withRec)) : fiApply(P, X, withRec), 40); });
}
function fiApply(P, X, withRec){
  const snap = JSON.stringify(D), have = new Set(D.tx.map(t => t.id)), occ = {}, st = {neu:0, da:X.da, besser:0, plans:0}, added = [];
  for(const r of X.rows){ const {x, acc} = r;
    if(r.m){ if(r.better){ const t = r.m;
        if(x.tr){ t.c = BK_TRANSFER; t.a = 0; if(x.sa < 0 && r.gegen) t.toAcc = r.gegen; } else { t.c = r.cat; t.a = r.cat === '_inc' ? Math.abs(t.imp ? t.sa : t.a) : -(t.imp ? t.sa : -t.a); }
        st.besser++; }
      continue; }
    const base = [acc, x.d, x.sa.toFixed(2), bkNorm(x.text).slice(0, 60)].join('|'); occ[base] = (occ[base] || 0) + 1;
    let id = 'b_' + bkHash(base + '|' + occ[base]); while(have.has(id)) id = 'b_' + bkHash(id + 'x');
    const c = x.tr ? BK_TRANSFER : (r.cat || (x.sa > 0 && /zins/i.test(x.text) ? '_inc' : '_offen'));
    const t = {id, d:x.d, c, a:c === BK_TRANSFER ? 0 : c === '_inc' ? x.sa : -x.sa, sa:x.sa, n:x.text.slice(0, 140), wc:bkMerchant(x.text), src:'bank', imp:true, bacc:acc, acc:mainAcc().id, fi:1, ...(x.tm ? {tm:x.tm} : {})};
    if(x.tr && x.sa < 0 && r.gegen && r.gegen !== acc) t.toAcc = r.gegen;
    if(x.pend) t.pend = 1;
    D.tx.push(t); have.add(id); added.push(t); st.neu++; }
  // Kontostand aus der Datei (letzter Saldo pro Konto)
  for(const a of P.accs){ const acc = X.perAcc[a.key]?.acc; if(!acc) continue; const z = bkEndSaldo(a.list, a);
    if(z){ const cur = D.bal?.[acc]; if(!cur || !cur.d || cur.d <= z.d) (D.bal ??= {})[acc] = {d:z.d, v:r2(z.saldo), src:'datei', ids:D.tx.filter(t => t.d === z.d).map(t => t.id)}; } }
  if(withRec) for(const o of X.rec){ if(o.exist || !o.von) continue; const r = o.r;
    (D.plans ??= []).push({id:'p' + uid(), type:r.tr ? 'tr' : 'out', name:r.name, amount:r.amount, freq:r.freq, start:r.last || r.next || todayIso(), day:r.day || +(r.last || todayIso()).slice(8),
      acc:o.von, ...(r.tr && o.nach ? {to:o.nach, cat:BK_TRANSFER} : {cat:(D.settings.impCatMap?.[r.cat] && D.settings.impCatMap[r.cat] !== '_offen') ? D.settings.impCatMap[r.cat] : ''}), match:r.match || '', fi:1});
    st.plans++; }
  try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){}
  calc(); save(); S.undo = {snap, label:`Sammeldatei: ${st.neu} Buchungen${st.plans ? `, ${st.plans} geplante Zahlungen` : ''}`};
  fiDone(st);
}
function fiDone(st){
  const until = dAdd(todayIso(), 35), open = (typeof planOcc === 'function' ? planOcc(dAdd(todayIso(), -6), until) : []).filter(x => x.d.slice(0, 7) === TODAY).slice(0, 12);
  const paid = (D.plans || []).filter(p => !p.off && typeof planDates === 'function' && planDates(p, TODAY + '-01', mEnd(TODAY)).some(d => planPaid(p, d)));
  dialog(`<h3>Import fertig</h3>
    <ul class="small" style="padding-left:18px;margin:0">
      <li><b>${st.neu}</b> neue Buchungen übernommen</li><li><b>${st.da}</b> waren schon da und wurden übersprungen</li>
      ${st.besser ? `<li><b>${st.besser}</b> bestehende Buchungen verbessert (Kategorie oder Übertrag)</li>` : ''}${st.plans ? `<li><b>${st.plans}</b> regelmässige Zahlungen geplant</li>` : ''}</ul>
    ${paid.length || open.length ? `<h4 style="margin:12px 0 4px">${ymLabel(TODAY)}</h4>
      ${paid.length ? `<p class="small" style="margin:0 0 4px"><b>Schon abgebucht:</b> ${paid.map(p => esc(p.name)).join(', ')}</p>` : ''}
      ${open.length ? `<p class="small" style="margin:0"><b>Kommt noch:</b> ${open.map(x => `${esc(x.n)} ${dShort(x.d)} CHF ${chf0(Math.abs(x.v))}`).join(' · ')}</p>` : ''}` : ''}
    <div class="acts"><button class="btn" data-dlg="undo">Rückgängig</button><button class="btn pri" data-dlg="ok">Fertig</button></div>`,
  k => { if(k === 'undo' && S.undo){ D = migrate(JSON.parse(S.undo.snap)); S.undo = null; calc(); save(); toastMsg('Import rückgängig gemacht'); } render(); });
}
async function fiReadFiles(files){
  for(const f of files){ const buf = await f.arrayBuffer(), u8 = new Uint8Array(buf.slice(0, 4)); if(!(u8[0] === 0x50 && u8[1] === 0x4B)) continue;
    let sheets; try{ sheets = await xlsxRead(buf); }catch(e){ continue; }
    sheets = sheets.map(s => ({name:s.name, rows:(s.rows || []).map(r => Array.from(r || [], c => c == null ? '' : c))}));
    if(fiIsFile(sheets)) return fiParse(sheets); }
  return null;
}
// «Bankdatei hochladen»: Sammeldatei erkennen und alle Konten auf einmal übernehmen
bkUpRun = (prev => async function(files, acc, bankBal){
  let P = null; try{ P = await fiReadFiles(files); }catch(e){ console.warn(e); }
  if(P && P.accs.length) return fiAccDialog(P);
  return prev.apply(this, arguments); })(bkUpRun);
bkUpDialog = (prev => function(){ const r = prev.apply(this, arguments);
  try{ const p = document.querySelector('#dlgbody p.small.muted'); if(p && !/Sammeldatei/.test(p.textContent)) p.insertAdjacentHTML('beforeend', ' Auch eine Sammeldatei «Finanzen-Import» mit mehreren Konten – das Konto wird dann pro Blatt erkannt.');
    $('#bkfile')?.addEventListener('change', async ev => { const P = await fiReadFiles([...(ev.target.files || [])]).catch(() => null); if(!P) return;
      setTimeout(() => { const h = $('#bkhint'); const t = `Sammeldatei: ${P.accs.length} Konten (${P.accs.map(a => a.name).join(', ')}), ${P.accs.reduce((s, a) => s + a.list.length, 0)} Buchungen, ${P.rec.length} regelmässige Zahlungen. Das Konto oben wird nicht gebraucht.`;
        if(h) h.textContent = t; else ev.target.closest('label')?.insertAdjacentHTML('afterend', `<p class="small" id="bkhint">${esc(t)}</p>`); }, 150); }); }catch(e){}
  return r; })(bkUpDialog);
