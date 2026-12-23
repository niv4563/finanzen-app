/* ---------- Neu starten: Wallet als Grundlage, danach Bankdateien (2.9.0) ----------
   Wunsch des Besitzers (23.12.2026): «Möchte Finanzen neu starten. Punkte aus Wallet herunterladen und in Finanzen neu einladen.»
   «Es löscht alle Daten und kann die CSV-Datei von Wallet hochladen. Dann den Kontostand eingeben. Ziel ist, Fehler zu bereinigen.»
   • Einmaliger Knopf: löscht alle Buchungen, Kontostände und das Archiv; der Wallet-Export wird vollständig übernommen, fehlende
     Kategorien werden angelegt. Konten und Kategorien bleiben als Liste. Budgets und geplante Zahlungen auf Wunsch ebenfalls löschen.
   • Der Kontostand hängt nie an alten Buchungen: Er wird für jedes Konto eingetragen oder bleibt, wie er ist.
   • Danach laufen Wallet und Finanzen eine Zeit lang nebeneinander: nvOpen vergleicht beide und zeigt jeden Unterschied.
   • In Wallet wird nie etwas gelöscht (darum hier kein markDel, das dorthin weiterreicht); eine direkte Verbindung wird vorher getrennt.
   • Zuerst eine Sicherung. Gelingt sie am Handy nicht, passiert nichts. Danach lässt sich alles rückgängig machen.
   Nachher ergänzen Bankdateien in zwei Schritten: fehlende Buchungen, dann fehlende Angaben (98texte.js). */
function nsOpen(){
  dialog(`<h3>Neustart</h3>
    <ol class="small" style="padding-left:18px"><li>In Wallet alle Einträge exportieren (CSV).</li><li>Die Datei hier wählen. <b>Alle bisherigen Buchungen und Kontostände in Finanzen werden gelöscht</b> und durch Wallet ersetzt.</li><li>Den heutigen Stand jedes Kontos eintragen.</li><li>Danach ergänzen die Bankdateien, was fehlt.</li></ol>
    <p class="small">Exportiere Wallet am besten heute, damit alles dabei ist. In Wallet selbst wird nichts verändert.</p>
    <label class="f">Wallet-Export (CSV)<input type="file" id="nsfile" multiple ${NATIVE ? '' : 'accept=".csv,.txt,.zip,text/csv"'}></label><p class="small bad" id="nserr"></p>
    ${NATIVE || !D.tx.length ? '' : '<p class="small muted">Am PC vorher eine <button type="button" class="btn sm ghost" data-act="export">Sicherungsdatei speichern</button></p>'}
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Weiter</button></div>`,
  k => { if(k !== 'ok') return; const F = [...($('#nsfile')?.files || [])], bad = t => { const e = $('#nserr'); if(e) e.textContent = t; }; if(!F.length){ bad('Bitte zuerst die Datei wählen.'); return false; }
    (async () => { let W = []; for(const f of await zipOpen(F)){ try{ W = W.concat(nwParse(await bkReadFile(f)) || []); }catch(e){} } if(!W.length){ bad('Das ist kein Wallet-Export. Erwartet wird die CSV-Datei mit den Spalten account, category, amount und date.'); return; } $('#dlg').close(); setTimeout(() => nsAsk(W), 40); })(); return false; }); }
const nsName = a => esc(a.name) + (accCur(a) !== 'CHF' ? ' (' + esc(accCur(a)) + ')' : '');
const nsCats = W => { const M = {}; for(const x of W){ if(x.tr || !x.wcat || /^(unbekannt|fehl|unknown|missing)/i.test(x.wcat)) continue; const o = M[x.wcat] ??= { n: 0, p: 0 }; o.n++; if(x.sa > 0) o.p++; }
  return Object.entries(M).filter(([k, o]) => { const m = D.walletMap?.[k.toUpperCase().slice(0, 40)] || D.walletMap?.[k]; if(m === '_skip' || m === '_inc' || D.cats.some(c => c.id === m && !c.archived) || D.cats.some(c => !c.archived && bkNorm(c.name) === bkNorm(k))) return false; return !(o.p > o.n / 2 && /einnahm|einkommen|lohn|gehalt|zins/i.test(k)); }).map(([k]) => k); };
const nsFrisch = () => !D.tx.length && !Object.keys(D.bal || {}).length && ggAcc('pf')?.name === 'Privatkonto';
function nsAsk(W){
  const N = [...new Set(W.map(x => x.acc))], lo = W.reduce((m, x) => x.d < m ? x.d : m, '9999'), hi = W.reduce((m, x) => x.d > m ? x.d : m, ''), cnt = n => W.reduce((s, x) => s + (x.acc === n), 0), neuC = nsCats(W), spaeter = D.tx.filter(t => !t.planned && t.d > hi && t.d <= todayIso()).length;
  const seen = {}; for(const n of N) if(ggAcc(D.accMap?.['wallet:' + n])) seen[n] = D.accMap['wallet:' + n]; const g0 = Object.fromEntries(N.map(n => [n, seen[n] || bkGuessAcc(n, { wallet: true })])), frisch = nsFrisch();
  // Ganz neu begonnen: Das Konto mit den höchsten Einnahmen wird dein Hauptkonto (statt eines leeren «Privatkontos» daneben)
  if(frisch && !Object.values(g0).includes('pf')){ const ein = n => W.reduce((s, x) => s + (x.acc === n && !x.tr && x.sa > 0 && (x.cur || 'CHF') === 'CHF' ? x.sa : 0), 0), h = N.filter(n => !/kredit|karte|visa|master|schuld/i.test(n)).sort((a, b) => ein(b) - ein(a))[0]; if(h && ein(h) > 0) g0[h] = 'pf'; }
  const rest = D.accounts.filter(a => !a.archived && !Object.values(g0).includes(a.id)), stand = (k, debt) => `<label class="f">Kontostand jetzt laut Bank<input data-nsv="${esc(k)}" inputmode="decimal" placeholder="leer = bleibt wie bisher"></label>${debt ? sgnSel(k, true) : ''}`, isD = a => accGrp(a) === 'karte' || a.kind === 'debt';
  dialog(`<h3>Neustart: Stimmt das so?</h3><p class="small"><b>${W.length} Einträge</b> aus Wallet, ${nbD(lo)} bis ${nbD(hi)}. ${D.tx.length ? `Sie ersetzen <b>alle ${D.tx.filter(t => !t.planned).length} Buchungen</b> in Finanzen.` : ''}</p>
    ${spaeter ? `<p class="small bad" id="nslate"><b>Achtung:</b> ${spaeter} Buchungen in Finanzen sind neuer als der Export. Sie gehen verloren. Besser zuerst Wallet heute neu exportieren.</p>` : ''}
    ${N.map((n, i) => { const g = g0[n], a = ggAcc(g); return `<fieldset class="nfacc" data-ns="${i}"><legend>${esc(n)} <span class="muted small">${cnt(n)} Einträge</span></legend>
      <label class="f">Gehört zu<select data-nsacc><option value="">– nicht übernehmen –</option><option value="_new" ${g === '_new' || !a ? 'selected' : ''}>＋ Neues Konto «${esc(n)}»</option>${D.accounts.filter(x => !x.archived).map(x => `<option value="${esc(x.id)}" ${x.id === g ? 'selected' : ''}>${nsName(x)}</option>`).join('')}</select></label>
      ${stand('ns' + i, a ? isD(a) : /kredit|karte|visa|master|schuld/i.test(n))}</fieldset>`; }).join('')}
    ${rest.length ? `<details class="small"><summary>Konten, die nicht in Wallet sind (${rest.length})</summary><p class="muted">Sie bleiben, aber ohne alte Buchungen.</p>${rest.map(a => `<fieldset class="nfacc" data-nsr="${esc(a.id)}"><legend>${nsName(a)}</legend>${stand('nr' + a.id, isD(a))}</fieldset>`).join('')}</details>` : ''}
    ${neuC.length ? chk('nscat', true, `${neuC.length} Kategorien aus Wallet neu anlegen: ${esc(neuC.slice(0, 6).join(', '))}${neuC.length > 6 ? ' …' : ''}`) : ''}
    ${chk('nswipe', false, 'Auch Budgets, geplante Zahlungen und Ziele löschen')}
    ${chk('nskeep', false, 'Kategorien, Notizen und Belege aus Finanzen mitnehmen, wo dieselbe Buchung wieder vorkommt')}
    ${D.walletApi?.token ? '<p class="small"><b>Die direkte Verbindung zu Wallet wird getrennt.</b> Sonst kämen dieselben Einträge doppelt herein.</p>' : ''}
    ${chk('nsok', !D.tx.length, 'Ich weiss, dass alle bisherigen Buchungen in Finanzen gelöscht werden.')}
    <p class="small bad" id="nserr" role="status"></p><div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn ${D.tx.length ? 'danger' : 'pri'}" data-dlg="ok">${D.tx.length ? 'Löschen und neu starten' : 'Übernehmen'}</button></div>`,
  k => { if(k !== 'ok') return; const map = {}, bal = [], err = (t, el) => { $('#nserr').textContent = t; el?.focus(); return false; }, lies = i => { if(!i?.value.trim()) return null; return sgnVal(i.dataset.nsv, parseNum(i.value)); };
    for(const f of document.querySelectorAll('#dlgbody [data-ns]')){ const n = N[+f.dataset.ns], id = f.querySelector('[data-nsacc]').value, i = f.querySelector('[data-nsv]'), v = id ? lies(i) : null; map[n] = id; if(v == null) continue; if(isNaN(v)) return err('Bitte einen gültigen Betrag eintragen.', i);
      if(id !== '_new' && bal.some(b => b.id === id)) return err(`«${accName(id)}» ist zweimal gewählt. Bitte den Kontostand nur einmal eintragen.`, i); bal.push({ n, id, v }); }
    for(const f of document.querySelectorAll('#dlgbody [data-nsr]')){ const i = f.querySelector('[data-nsv]'), v = lies(i); if(v == null) continue; if(isNaN(v)) return err('Bitte einen gültigen Betrag eintragen.', i); if(!bal.some(b => b.id === f.dataset.nsr)) bal.push({ id: f.dataset.nsr, v }); }
    if(!Object.values(map).some(Boolean)) return err('Bitte mindestens ein Konto wählen.'); if(!$('#nsok').checked) return err('Bitte zuerst bestätigen, dass alles gelöscht wird.', $('#nsok'));
    const o = { keep: $('#nskeep').checked, wipe: $('#nswipe').checked, cats: $('#nscat')?.checked ? neuC : [] };
    setTimeout(() => (D.tx.length ? grobAsk : (a, b, f) => f())('Neustart', 'Alle Buchungen und Kontostände in Finanzen werden gelöscht und durch den Wallet-Export ersetzt.', async () => {
      try{ if(NATIVE) await snapWrite('vor-neustart'); else if(D.tx.length) await pcsRun('vor-neustart', true); }catch(e){ console.warn('ns', e); toastMsg('Die Sicherung ist nicht gelungen. Es wurde nichts verändert.'); return; } nsDone(nsRun(W, map, bal, o)); }), 40); }); }
function nsRun(W, map, bal, o = {}){
  if(nsFrisch()){ const n = Object.keys(map).find(n => map[n] === 'pf'); if(n) ggAcc('pf').name = n.slice(0, 60); }
  const snap = JSON.stringify(D), today = todayIso(), hi = W.reduce((m, x) => map[x.acc] && x.d > m ? x.d : m, ''); if(D.walletApi) wlCut();
  const isCard = a => accGrp(a) === 'karte' && !isLoanAcc(a), vor = {}; for(const a of D.accounts) if(D.bal?.[a.id] || +a.start || D.tx.some(t => txEffect(t, a.id))) vor[a.id] = r2(+accValRaw(a) || 0);
  const old = D.tx.filter(t => !t.planned), rest = D.tx.filter(t => t.planned);
  if(o.wipe){ const N = blank(), K = new Set(['settings', 'cats', 'accounts', 'walletMap', 'accMap', 'rules', 'archKey', 'snapYm', 'snapAt', 'snapWhere', 'backupAt', 'att', 'attArchiv', 'pcs', 'pcRevoke', 'sync', '_sb', '_xr', '_xrPc', 'v', 'tx']); for(const k of Object.keys(D)) if(!K.has(k)) delete D[k]; for(const k in N) if(!K.has(k)) D[k] = N[k]; }
  D.tx = o.wipe ? [] : rest; TXI = null; D.bal = {}; D.buch = {}; D.zu = {}; D.balLog = []; D.txArchiv = []; D.syncConf = []; for(const a of D.accounts) a.start = 0;
  for(const n of o.cats || []) D.cats.push({ id: 'c' + uid(), name: n.slice(0, 60), group: 'leben', acc: null });
  const nA = new Set(D.accounts.map(a => a.id)), have = new Set(D.tx.map(t => t.id)), st = nwRun(W, map); for(const b of bal) if(b.id === '_new') b.id = map[b.n];
  const neu = D.tx.filter(t => !have.has(t.id)), ids = new Set(neu.map(t => t.id)); D.del = (D.del || []).filter(i => !ids.has(i));     // dieselbe Kennung war früher gelöscht: gilt wieder
  // Auf Wunsch eigene Angaben mitnehmen: gleiche Kontogruppe, gleicher Betrag, höchstens ein Tag Unterschied, jede Buchung einmal
  let mit = 0; if(o.keep){ const grp = id => ggAcc(id) && isCard(ggAcc(id)) ? '*karte' : id, idx = new Map(), used = new Set(), done = new Set();
    for(const t of old) for(const a of new Set(t.imp ? [ggHome(t)] : nfAccs(t))){ const e = txEffect(t, a); if(!e) continue; const k = grp(a) + '|' + Math.round(e * 100); (idx.get(k) || idx.set(k, []).get(k)).push(t); }
    for(const max of [0, 1]) for(const t of neu){ if(done.has(t.id)) continue; const x = (idx.get(grp(t.bacc) + '|' + Math.round(txEffect(t, t.bacc) * 100)) || []).find(q => !used.has(q.id) && Math.abs(bkDayDiff(q.d, t.d)) <= max); if(!x) continue; used.add(x.id); done.add(t.id); let ch = 0;
      if(t.c === '_offen' && x.c && x.c !== '_offen' && !isTr(x)){ t.c = x.c; t.a = x.c === '_inc' ? Math.abs(t.sa) : -t.sa; if(x.acOk) t.acOk = x.acOk; ch = 1; }
      if(x.nt && !t.nt){ t.nt = x.nt; if(x.na) t.na = 1; ch = 1; } if(x.pe && !x.pa && !BANKTXT.test(x.pe) && (!t.pe || t.pa)){ t.pe = x.pe; delete t.pa; ch = 1; } for(const f of ['kn', 'ad', 'bt', 'wi', 'rcpt']) if(x[f] && !t[f]){ t[f] = x[f]; ch = 1; }
      if(x.tags?.length){ const g = [...new Set([...(t.tags || []), ...x.tags])]; if(g.length !== (t.tags || []).length){ t.tags = g; ch = 1; } }
      if(D.att?.[x.id] && x.id !== t.id){ D.att[t.id] = D.att[x.id]; delete D.att[x.id]; ch = 1; } if(ch) mit++; } }
  // Belege ohne passende Buchung gehen ins Belege-Archiv
  const da = new Set(D.tx.map(t => t.id)); for(const id of Object.keys(D.att || {})) if(!da.has(id)){ (D.attArchiv ??= {})[id] = D.att[id]; delete D.att[id]; }
  const val = {}; for(const b of bal) val[b.id] = b.v; for(const a of D.accounts){ if(a.id in val) ksApply(a.id, val[a.id], today); else if(nA.has(a.id) && a.id in vor) ksApply(a.id, vor[a.id], today); }
  GG.sig = null; const G = ggSync(); GG.offen = G.offen.length; try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){} TXI = null; Object.assign(D.settings, { nbSeen: 1, nsAt: new Date().toISOString(), nsEp: new Date().toISOString(), nsHi: hi }); if(pcDayMode()) localStorage.setItem(PCD_KEY, new Date().toISOString()); calc(); save(); S.undo = { snap, label: 'Neustart' };
  // Prüfung: jeder Eintrag des Exports genau einmal, Summe auf den Rappen, Kontostand wie eingetragen
  const soll = W.filter(x => map[x.acc]), rp = L => L.reduce((s, x) => s + Math.round(x.sa * 100), 0);
  return { n: neu.length, soll: soll.length, ok: neu.length === soll.length && rp(neu) === rp(soll) && Object.entries(val).every(([id, v]) => Math.abs(accValRaw(ggAcc(id)) - v) < 0.005), alt: old.length, mit, cats: (o.cats || []).length, set: D.accounts.filter(a => !a.archived && (a.id in vor || Object.values(map).includes(a.id))).map(a => a.id) }; }
function nsDone(R){
  dialog(`<h3>${R.ok ? '✓ Neu gestartet' : 'Neu gestartet – bitte prüfen'}</h3>
    <p class="small" id="nsres"><b>${R.n}</b> von ${R.soll} Einträgen aus Wallet sind drin.${R.alt ? ` ${R.alt} bisherige Buchungen wurden gelöscht.` : ''}${R.cats ? ` ${R.cats} Kategorien sind neu.` : ''}${R.mit ? ` Bei ${R.mit} kamen deine Kategorien, Notizen oder Belege aus Finanzen mit.` : ''}</p>
    <div class="list">${R.set.map(ggAcc).filter(Boolean).map(a => `<div class="li small"><span class="sp">${nsName(a)}</span><b class="num">${typeof availAccs === 'function' && !availAccs().includes(a) && !l2Vis() ? '•••••' : chf(accValRaw(a))}</b></div>`).join('')}</div>
    <p class="small"><b>Weiter mit den Bankdateien:</b> Zuerst kommen fehlende Buchungen herein, danach fehlende Angaben wie Empfänger, Kontonummer, Adresse und Bemerkung.</p>${pcNeedsSend() ? '<p class="small" id="nssend"><b>Dein Handy hat noch den alten Stand.</b> Danach auf der Startseite «Aufs Handy übertragen» wählen. Der Neustart ersetzt dort alles.</p>' : ''}
    <div class="acts"><button class="btn" data-dlg="undo">Rückgängig</button><button class="btn" data-dlg="ok">Später</button><button class="btn pri" data-dlg="bank">Bankdatei hochladen</button></div>`,
  k => { if(k === 'undo' && S.undo?.label === 'Neustart'){ D = JSON.parse(S.undo.snap); D.settings.nsEp = new Date().toISOString(); S.undo = null; TXI = null; GG.sig = null; try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){} calc(); save(); toastMsg('Alles wie vorher.'); } setTimeout(() => { render(); if(k === 'bank') bkUpDialog(); }, 40); }); }
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="nsopen"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation(); if($('#dlg')?.open) $('#dlg').close(); setTimeout(nsOpen, 30); }, true);
/* Zwei Geräte: Nach einem Neustart (oder dessen Rücknahme) gilt der neue Stand als Ganzes. Zusammenführen würde die gelöschten
   Buchungen vom anderen Gerät wieder hereinholen. Nur Angaben, die zum Gerät gehören, bleiben. */
mergeData = (prev => function(local, remote){ const a = local?.settings?.nsEp || '', b = remote?.settings?.nsEp || ''; if(a === b) return prev.apply(this, arguments);
  const out = JSON.parse(JSON.stringify(a > b ? local : remote)); for(const k of ['sync', '_sb', '_pcb', '_xr', '_xrPc', 'archKey', 'snapYm', 'snapAt', 'snapWhere']){ if(local[k] !== undefined) out[k] = local[k]; else if(k[0] === '_' || k === 'sync') delete out[k]; } out.syncConf = []; TXI = null; return migrate(out); })(mergeData);
// Einmaliger Knopf: Daten und Startseite. Nach dem Neustart tritt der Vergleich mit Wallet an seine Stelle.
vDaten2 = (prev => function(){ const at = D.settings.nsAt; return (at ? `<section class="card" id="nscard"><h3>Vergleich mit Wallet</h3><p class="small">Neustart am ${nbD(at.slice(0, 10))}. Solange du beides führst: Wallet neu exportieren und hier vergleichen. Die App zeigt jeden Unterschied und ändert nichts.</p><button class="btn pri" data-act="nvopen">Wallet-Export vergleichen</button><details class="small" style="margin-top:8px"><summary>Neustart nochmals</summary><button class="btn sm danger" data-act="nsopen" style="margin-top:6px">Neustart</button></details></section>`
  : `<section class="card" id="nscard"><h3>Neustart</h3><p class="small">Einmal sauber von vorne: Alle Buchungen in Finanzen werden gelöscht, der Wallet-Export kommt vollständig herein, danach trägst du die Kontostände ein.</p><button class="btn danger" data-act="nsopen">Neustart</button></section>`) + prev.apply(this, arguments); })(vDaten2);
render = (prev => function(){ const r = prev.apply(this, arguments); queueMicrotask(() => { try{ if(D && !S.locked && S.view === 'start' && !D.settings.nsAt && !D.settings.nsHide && !$('#nshint') && D.tx.length > 50) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="hint row" id="nshint" style="flex-wrap:wrap;gap:8px"><span class="sp"><b>Neustart mit Wallet:</b> alles löschen, Wallet-Export einlesen, Kontostände eintragen.</span><button class="btn sm danger" data-act="nsopen">Neustart</button><button class="btn sm ghost" data-act="nshide">Ausblenden</button></div>`); }catch(e){ console.warn('ns', e); } }); return r; })(render);

/* ---------- Vergleich mit Wallet: zeigt Unterschiede, ändert nichts ---------- */
function nvRun(W){
  const isCard = a => accGrp(a) === 'karte' && !isLoanAcc(a), grp = id => ggAcc(id) && isCard(ggAcc(id)) ? '*karte' : id, map = n => { const id = D.accMap?.['wallet:' + n]; return ggAcc(id) ? id : ''; };
  const hi = W.reduce((m, x) => x.d > m ? x.d : m, ''), lo0 = W.reduce((m, x) => x.d < m ? x.d : m, '9999'), ohne = [...new Set(W.filter(x => !map(x.acc)).map(x => x.acc))], V = W.filter(x => map(x.acc)), G = new Set(V.map(x => grp(map(x.acc))));
  const teile = new Map(); for(const t of D.tx) if(t.sp) (teile.get(t.sp) || teile.set(t.sp, []).get(t.sp)).push(t);
  const F = []; for(const t of D.tx){ if(t.planned || t.vorm || t.sp || t.d < lo0 || t.d > hi) continue; for(const a of new Set([...(t.imp ? [ggHome(t)] : nfAccs(t)), ...(t.bkd ? Object.keys(t.bkd) : [])])){ if(!G.has(grp(a))) continue; const fx = accCur(ggAcc(a)) !== 'CHF', e = r2([t, ...(teile.get(t.id) || [])].reduce((s, q) => s + (fx ? nfEff(q, a) : txEffect(q, a)), 0)); if(Math.abs(e) > 0.004) F.push({ t, a, d: t.d, v: e }); } }
  const key = (g, v) => g + '|' + Math.round(v * 100), idx = new Map(), used = new Set(); for(const f of F){ const k = key(grp(f.a), f.v); (idx.get(k) || idx.set(k, []).get(k)).push(f); }
  let L = V.map(x => ({ x, a: map(x.acc), d: x.d, v: accCur(ggAcc(map(x.acc))) !== 'CHF' ? x.oa ?? x.sa : x.sa })), gleich = 0;
  for(const max of [0, 1, 3]) L = L.filter(w => { const f = (idx.get(key(grp(w.a), w.v)) || []).filter(f => !used.has(f) && Math.abs(bkDayDiff(f.d, w.d)) <= max).sort((p, q) => (q.t.src === 'wallet') - (p.t.src === 'wallet'))[0]; if(!f) return true; used.add(f); gleich++; return false; });
  let R = F.filter(f => !used.has(f)); const anders = [];
  L = L.filter(w => { const c = R.filter(f => grp(f.a) === grp(w.a) && f.d === w.d && Math.sign(f.v) === Math.sign(w.v)); if(c.length !== 1 || L.filter(q => q !== w && grp(q.a) === grp(w.a) && q.d === w.d && Math.sign(q.v) === Math.sign(w.v)).length) return true; anders.push({ w, f: c[0] }); R = R.filter(f => f !== c[0]); return false; });
  const s = (p, q) => q.d.localeCompare(p.d); return { gleich, nurW: L.sort(s), nurF: R.sort(s), anders, ohne, lo: lo0, hi }; }
function nvShow(R){
  const z = (d, n, a, v, act = '') => `<div class="li small"><span class="sp"><b>${esc(String(n || 'Ohne Text').slice(0, 60))}</b><br><span class="muted">${nbD(d)} · ${esc(accName(a))}</span></span><span style="text-align:right"><b class="num">${chf(v)}</b>${act}</span></div>`, mehr = L => L.length > 60 ? `<p class="small muted">und ${L.length - 60} weitere</p>` : '';
  NV.L = R.nurW; const n = R.nurW.length + R.nurF.length + R.anders.length;
  dialog(`<h3>${n ? n + (n > 1 ? ' Unterschiede' : ' Unterschied') : '✓ Kein Unterschied'}</h3><p class="small" id="nvres"><b>${R.gleich} Buchungen</b> sind in Wallet und Finanzen gleich (${nbD(R.lo)} bis ${nbD(R.hi)}).${R.ohne.length ? ` Nicht verglichen: ${esc(R.ohne.join(', '))}.` : ''}</p>
    ${R.anders.length ? `<h4 style="margin:10px 0 4px">Gleicher Tag, anderer Betrag (${R.anders.length})</h4><div class="list">${R.anders.slice(0, 60).map(o => z(o.w.d, o.w.x.text || o.f.t.n, o.w.a, o.f.v, `<br><span class="muted">Wallet ${chf(o.w.v)}</span>`)).join('')}</div>${mehr(R.anders)}` : ''}
    ${R.nurW.length ? `<h4 style="margin:10px 0 4px">Nur in Wallet (${R.nurW.length})</h4><p class="small muted" style="margin:0">Fehlt in Finanzen, zum Beispiel weil die Bankdatei noch nicht hochgeladen ist.</p><div class="list">${R.nurW.slice(0, 60).map(w => z(w.d, w.x.text || w.x.f?.pe || w.x.wcat, w.a, w.v)).join('')}</div>${mehr(R.nurW)}` : ''}
    ${R.nurF.length ? `<h4 style="margin:10px 0 4px">Nur in Finanzen (${R.nurF.length})</h4><p class="small muted" style="margin:0">Fehlt in Wallet oder steht in Finanzen doppelt. ✓ heisst: Die Bank hat sie bestätigt.</p><div class="list">${R.nurF.slice(0, 60).map(f => z(f.d, (f.t.bkd?.[f.a] ? '✓ ' : '') + (f.t.pe || f.t.n || ''), f.a, f.v, `<br><button class="btn sm ghost" data-act="edittx" data-id="${esc(f.t.id)}">Öffnen</button>`)).join('')}</div>${mehr(R.nurF)}` : ''}
    <p class="small muted">Es wurde nichts verändert.</p><div class="acts"><button class="btn pri" data-dlg="ok">Schliessen</button></div>`, () => {}); }
var NV = { L: null };
function nvOpen(){
  dialog(`<h3>Vergleich mit Wallet</h3><p class="small">Wallet neu exportieren (CSV) und die Datei hier wählen. Verglichen werden Datum, Konto und Betrag jeder Buchung.</p><label class="f">Wallet-Export (CSV)<input type="file" id="nvfile" multiple ${NATIVE ? '' : 'accept=".csv,.txt,.zip,text/csv"'}></label><p class="small bad" id="nverr" role="status"></p><div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Vergleichen</button></div>`,
  k => { if(k !== 'ok') return; const F = [...($('#nvfile')?.files || [])]; if(!F.length){ $('#nverr').textContent = 'Bitte zuerst die Datei wählen.'; return false; }
    (async () => { let W = []; for(const f of await zipOpen(F)){ try{ W = W.concat(nwParse(await bkReadFile(f)) || []); }catch(e){} } if(!W.length){ $('#nverr').textContent = 'Das ist kein Wallet-Export.'; return; } const R = nvRun(W); $('#dlg').close(); setTimeout(() => nvShow(R), 40); })(); return false; }); }
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="nvopen"],[data-act="nshide"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation(); if(b.dataset.act === 'nshide'){ D.settings.nsHide = 1; save(); $('#nshint')?.remove(); return; } if($('#dlg')?.open) $('#dlg').close(); setTimeout(nvOpen, 30); }, true);
// Lücke zwischen dem letzten bekannten Eintrag und dem Anfang einer Bankdatei: vorher sagen, nicht erst wenn Buchungen fehlen
fiPreview = (prev => function(P, accOf, catOf){ const r = prev.apply(this, arguments);
  try{ const G = P.accs.map(a => { const id = accOf[a.key]; if(!id || !a.list.length) return null; const lo = a.list[0].d, last = D.tx.reduce((m, t) => !t.planned && t.d <= todayIso() && t.d < lo && t.d > m && txEffect(t, id) ? t.d : m, ''), in0 = D.tx.some(t => t.d >= lo && !t.planned && txEffect(t, id)); return last && !in0 && Math.abs(bkDayDiff(last, lo)) > 4 ? { a, last, lo } : null; }).filter(Boolean);
    if(G.length) document.querySelector('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', `<p class="small bad" id="nslueck"><b>Mögliche Lücke.</b> ${G.map(g => `${esc(g.a.name)}: letzte Buchung ${nbD(g.last)}, die Datei beginnt am ${nbD(g.lo)}`).join('; ')}. Lade die Datei besser mit früherem Anfang herunter.</p>`); }catch(e){ console.warn('ns', e); }
  return r; })(fiPreview);
