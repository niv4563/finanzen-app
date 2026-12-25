/* ---------- Kontoübertrag: immer beide Konten (2.3.0) ----------
   Wunsch des Besitzers (22.12.2026): Eine Kreditkartenladung stand nur in der Datei des Kontos. Das Konto wurde belastet, die
   Karte aber erst mit ihrer eigenen Datei gutgeschrieben – bis dahin war ihr Kontostand falsch.
   Regel: Zu jeder Bankbuchung, die Geld auf ein anderes eigenes Konto verschiebt, gibt es dort eine Gegenbuchung.
   • Steht sie schon da (Bankdatei, Wallet, von Hand; ± 5 Tage, genau gleicher Betrag), passiert nichts.
   • Fehlt sie, legt die App sie an (t.gg = Buchung, von der sie kommt). Kommt später die Datei des anderen Kontos, deckt
     sie genau diese Zeile ab – nichts wird doppelt.
   • Enthält die Datei des anderen Kontos sie nicht, obwohl sie den Tag abdeckt, gilt die Bank: Gegenbuchung ins Archiv.
   • Geändert, gelöscht oder rückgängig gemacht: Die Gegenbuchung geht mit. Löscht der Besitzer sie selbst, bleibt sie weg.
   Zielkonto: 1. vom Besitzer gewählt, 2. IBAN des eigenen Kontos im Text, 3. Ladung Kreditkarte, 4. aus früheren
   Überträgen mit gleichem Text gelernt. Ist es unklar, fragt die App einmal und merkt es sich. Sie rät nie. */
var GG = { last: null };
const GG_DAYS = 60, ggAcc = id => D.accounts.find(a => a.id === id && !a.archived), ggHome = t => t.bacc || t.acc;
const ggKey = s => bkNorm(String(s || '')).replace(/[^a-zäöüéèà ]/g, ' ').split(' ').filter(w => w.length > 2 && !/^(vom|von|und|der|die|das|januar|februar|märz|april|mai|juni|juli|august|september|oktober|november|dezember|sender|referenz)$/.test(w)).slice(0, 6).join(' ');
const ggText = t => [t.gx, t.bt, t.n].filter(Boolean).join(' ');
const GG_LOAD = /ladung (kreditkartenkonto|kartenkonto)|online ladung/i;
const ggHint = t => isTr(t) || GG_LOAD.test(ggText(t)) || /konto(ü|ue)bertrag|\b(ü|ue)bertrag\b/i.test(ggText(t));
// Passt eine Bankzeile zur automatischen Gegenbuchung? Eine Rückerstattung über denselben Betrag ist keine Kartenladung.
function ggFits(t, x){ if(!t?.gg) return true; const o = D.tx.find(q => q.id === t.gg), txt = (x.raw || '') + ' ' + (x.text || '');
  return o && GG_LOAD.test(ggText(o)) ? GG_LOAD.test(txt) : x.tr || x.trHint || GG_LOAD.test(txt) || Math.abs(bkDayDiff(t.d, x.d)) <= 1; }
// Ist t die andere Seite von o? Kartenladung nur mit Kartenladung oder einem schon als Übertrag bezeichneten Eintrag
const ggMate = (o, t) => t.gg ? t.gg === o.id : isTr(t) || GG_LOAD.test(ggText(t)) || (!GG_LOAD.test(ggText(o)) && Math.abs(bkDayDiff(t.d, o.d)) <= 1);
function ggLearn(){                                          // Text → Gegenkonto aus vorhandenen Paaren (mind. 2×, eindeutig)
  const k = D.tx.length + '|' + (D.tx.at(-1)?.id || ''); if(GG.lk === k && GG.ltx === D.tx) return GG.lm; const n = {}, no = new Set();
  for(const t of D.tx){ if(!t.imp || t.gg || t.planned) continue; const key = ggHome(t) + '|' + ggKey(ggText(t)), v = +t.sa; if(!v) continue; if(!isTr(t)){ no.add(key); continue; }   // gleicher Text auch als Ausgabe: nicht lernen
    const g = txOfAmt(v).find(o => o !== t && !o.gg && !o.planned && ggHome(o) !== ggHome(t) && Math.abs(dupVal(o) + v) < 0.011 && Math.abs(bkDayDiff(o.d, t.d)) <= 4 && isTr(o)); if(g){ const m = n[key] ??= {}; m[ggHome(g)] = (m[ggHome(g)] || 0) + 1; } }
  const m = {}; for(const [key, c] of Object.entries(n)){ const L = Object.entries(c); if(L.length === 1 && L[0][1] >= 2 && !no.has(key)) m[key] = L[0][0]; }
  GG.lk = k; GG.ltx = D.tx; return GG.lm = m; }
// Mehrere Kreditkarten: Alle Ladungen tragen bei PostFinance dieselbe Zielnummer – die Karte steht nicht im Text. Sicher ist es nur,
// wenn die Ladung in der Datei einer Karte steht. Sonst '' = nachfragen, nie raten.
const ggCards = own => D.accounts.filter(a => !a.archived && a.id !== own && accGrp(a) === 'karte' && !isLoanAcc(a));
const ggMulti = t => t.imp && +t.sa < 0 && GG_LOAD.test(ggText(t)) && ggCards(ggHome(t)).length > 1;
const ggK = t => ggHome(t) + '|' + ggKey(ggText(t)) + (ggMulti(t) ? '|' + t.id : '');
function ggCardOf(t){ const C = new Set(ggCards(ggHome(t)).map(a => a.id)), L = txOfAmt(t.sa).filter(x => x.imp && !x.gg && C.has(ggHome(x)) && Math.abs(+x.sa + +t.sa) < 0.011 && Math.abs(bkDayDiff(x.d, t.d)) <= 5 && (isTr(x) || GG_LOAD.test(ggText(x))));
  const S2 = new Set(L.map(ggHome)); return S2.size === 1 ? [...S2][0] : ''; }
function ggTarget(t){                                        // Konto-ID, '' = unklar, null = kein Übertrag
  const own = ggHome(t), good = id => id && id !== own && D.accounts.some(a => a.id === id) ? id : '', text = ggText(t), key = ggK(t), pick = D.settings.ggMap?.[key];
  if(good(t.ggo)) return t.ggo; if(pick === '-') return null; if(good(pick)) return pick;
  if(ggMulti(t)) return ggCardOf(t);
  if(isTr(t) && good(t.toAcc)) return t.toAcc;
  const raw = bxIban(text); for(const [k, id] of Object.entries(D.accMap || {})) if(/^id:[A-Z]{2}\d{2}[A-Z0-9]{8,}$/.test(k) && raw.includes(k.slice(3)) && good(id)) return id;
  if(!ggHint(t)) return null;
  const l = good(ggLearn()[key]); if(l) return l;
  if(GG_LOAD.test(text)){ const cards = D.accounts.filter(a => !a.archived && a.id !== own && accGrp(a) === 'karte' && !isLoanAcc(a));
    if(+t.sa < 0 && cards.length === 1) return cards[0].id;
    if(+t.sa > 0){ const P = [...new Set(Object.entries(D.accMap || {}).filter(([k]) => /^id:CH\d{2}09000/.test(k)).map(([, id]) => id))].filter(good); if(P.length === 1) return P[0]; } }
  return ''; }
const ggOrigin = t => t.imp && t.src === 'bank' && !t.gg && !t.ggx && !t.pend && !t.planned && !t.vorm && Math.abs(+t.sa || 0) >= 0.01;
const ggLastBank = () => { const m = {}; for(const t of D.tx){ if(t.gg || !t.imp || t.src !== 'bank') continue; for(const [a, z] of t.bkd ? Object.entries(t.bkd) : t.fi ? [[ggHome(t), t]] : []) if(!m[a] || z.d > m[a]) m[a] = z.d; }
  for(const t of D.tx) if(!t.imp && t.bkd) for(const [a, z] of Object.entries(t.bkd)) if(!m[a] || z.d > m[a]) m[a] = z.d; return m; };
function ggArch(t, why){ (D.txArchiv ??= []).push({ ...t, archAt: new Date().toISOString(), archWhy: why }); markDel(t.id); D.tx = D.tx.filter(x => x !== t); }
// Gleicht alle Überträge der letzten 60 Tage ab. Rückgabe: {neu, weg, vor, offen}
function ggSync(){
  const R = { neu: [], weg: [], vor: [], offen: [] }; if(!D?.tx || !D.accounts?.length) return R;
  const today = todayIso(), from = dAdd(today, -GG_DAYS), last = ggLastBank(), byId = new Map(D.tx.map(t => [t.id, t]));
  // 1. bestehende Gegenbuchungen prüfen (bestätigte gehören der Bank und bleiben)
  for(const g of D.tx.filter(t => t.gg && !(t.bkd && Object.keys(t.bkd).length))){ const o = byId.get(g.gg);
    const why = !o ? 'ursprung-weg' : ggTarget(o) !== g.bacc || Math.abs(+g.sa + +o.sa) > 0.005 ? 'geändert' : last[g.bacc] && last[g.bacc] >= dAdd(g.d, 5) ? 'nicht-in-bankdatei' : '';
    if(why){ ggArch(g, why); if(o && why === 'geändert') delete o.ggd; R.weg.push(g); } }
  // 2. fehlende anlegen
  const O = D.tx.filter(t => ggOrigin(t) && t.d >= from && t.d <= today && fxCurOf(ggHome(t)) === 'CHF').sort((a, b) => a.d.localeCompare(b.d)), used = new Set();
  for(const o of O) if(o.c === '_offen' && GG_LOAD.test(ggText(o))){ o.c = BK_TRANSFER; o.a = 0; }     // Kartenladung ist nie eine Ausgabe
  const Q = O.map(o => ({ o, b: ggTarget(o) })).filter(q => q.b !== null);
  // Paare bilden: jede Buchung gehört höchstens zu einem Übertrag; feste Paare (t.gg) zuerst, dann das nächste Datum
  const by = new Map(Q.map(q => [q.o.id, q])), pair = (o, c, accC) => { used.add(o.id + '|' + ggHome(o)); used.add(c.id + '|' + accC); const p = by.get(o.id), q = by.get(c.id); if(p) p.has = c; if(q) q.has = o; };
  for(const g of D.tx) if(g.gg){ const o = byId.get(g.gg); if(o && D.tx.includes(o)) pair(o, g, g.bacc); }
  const W = []; for(const q of Q){ if(!q.b || q.has) continue;
    for(const t of D.tx){ if(t === q.o || t.gg || t.planned || t.vorm) continue; const dd = Math.abs(bkDayDiff(t.d, q.o.d)); if(dd <= 5 && Math.abs(txEffect(t, q.b) + +q.o.sa) < 0.011 && ggMate(q.o, t)) W.push({ q, t, dd }); } }
  W.sort((x, y) => x.dd - y.dd); for(const { q, t } of W) if(!q.has && !used.has(t.id + '|' + q.b) && !used.has(q.o.id + '|' + ggHome(q.o))) pair(q.o, t, q.b);
  for(const { o, b, has } of Q){ if(has || o.ggd) continue;
    if(!b){ if(isTr(o) && !/umtausch|umgetauscht|exchange/i.test(ggText(o)) && !O.some(x => x !== o && ggHome(x) !== ggHome(o) && Math.abs(+x.sa + +o.sa) < 0.011 && Math.abs(bkDayDiff(x.d, o.d)) <= 5) && !D.tx.some(t => !t.imp && isTr(t) && (t.acc === ggHome(o) || t.toAcc === ggHome(o)) && Math.abs(txEffect(t, ggHome(o)) - o.sa) < 0.011 && Math.abs(bkDayDiff(t.d, o.d)) <= 5)) R.offen.push(o); continue; }
    if(fxCurOf(b) !== 'CHF' || (last[b] && last[b] >= dAdd(o.d, 1))) continue;                    // Datei des anderen Kontos deckt den Tag schon ab → Bank gilt
    const an = D.bal?.[b], a = D.accounts.find(x => x.id === b); if(an ? o.d <= an.d && an.src === 'datei' : o.d.slice(0, 7) < (a.startYm || '0000-00')) continue;
    const early = an && (nfBefore({ d: o.d }, an) || keHas(an, o.d)); if(early && o.d < dAdd(an.d, -14)) continue;
    const g = { id: 'g_' + o.id, d: o.d, c: BK_TRANSFER, a: 0, sa: r2(-o.sa), n: (o.sa < 0 ? 'Übertrag von ' : 'Übertrag auf ') + accName(ggHome(o)), wc: 'Übertrag', src: 'bank', imp: true, bacc: b, acc: mainAcc().id, gg: o.id, created: new Date().toISOString() };
    if(byId.has(g.id)) continue; D.tx.push(g); o.ggd = 1; R.neu.push(g);
    if(early){ R.vor.push(g); if(!nfBefore(g, an)) an.ids.push(g.id); if(D.settings.nfOk) delete D.settings.nfOk[b]; } }                     // vor dem eingetragenen Stand: nicht still ändern, nachfragen
  if(R.neu.length || R.weg.length) try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){}
  return R; }
// Regeln der Nachbarmodule: Gegenbuchungen sind keine alten Fehler und keine Doppelten
healOld = (prev => t => !t.gg && prev(t))(healOld);
dupFind = (prev => function(){ return prev.apply(this, arguments).filter(p => !p.dup.gg || p.keep.id !== p.dup.gg); })(dupFind);
// Beim Hochladen: Text für die IBAN-Erkennung merken, Text der Bank auf die Gegenbuchung übernehmen, dann abgleichen
fiApply = (prev => function(P, X){
  const have = new Set(D.tx.map(t => t.id)), row = X.rows.filter(r => r.acc && !r.m && (!r.unsure || r.take)), snap = JSON.stringify(D);
  for(const r of X.rows) if(r.m?.gg && !(r.m.bkd && r.m.bkd[r.acc]) && r.x.text) r.m.n = r.x.text.slice(0, 140);
  // Während des Hochladens speichern die inneren Schritte mehrmals; abgeglichen wird erst, wenn alle Zeilen ihren Ausweis haben
  GG.busy = true; let out; try{ out = prev.apply(this, arguments); } finally { GG.busy = false; }
  try{ const neu = D.tx.filter(t => !have.has(t.id) && t.fi && t.src === 'bank'); let i = 0;
    for(const r of row){ const t = neu[i++]; if(!t || t.bacc !== r.acc) break; const raw = String(r.x.raw || ''); if(raw && !String(t.n).includes(raw) && /[A-Z]{2}\d{2}[\s\d]{10}/.test(raw)) t.gx = raw.slice(0, 300); if(r.gegen && ggAcc(r.gegen) && isTr(t) && !t.toAcc) t.toAcc = r.gegen; }
    GG.last = ggSync(); GG.offen = GG.last.offen.length; if(GG.last.neu.length || GG.last.weg.length){ calc(); save(); if(S.undo) S.undo.snap = snap; } }catch(e){ console.warn('gg', e); }
  return out; })(fiApply);
function ggAskHtml(L){                                       // unklare Überträge: einmal fragen, merken
  const by = {}; for(const o of L) (by[ggK(o)] ??= []).push(o);
  return Object.entries(by).slice(0, 8).map(([k, q]) => { const o = q.at(-1); return `<div class="li small ggask"><span class="sp"><b>${esc(accName(ggHome(o)))}</b> ${esc(dShort(o.d))} · CHF ${chf(o.sa)}<em class="muted" style="display:block;font-style:normal">${esc(String(o.n || '').slice(0, 60))}${q.length > 1 ? ` · ${q.length}×` : ''}</em></span>
    <select data-ggmap="${esc(k)}" aria-label="Anderes Konto"><option value="">Welches Konto?</option>${activeAccs().filter(a => a.id !== ggHome(o)).map(a => `<option value="${a.id}">${esc(a.name)}</option>`).join('')}<option value="-">Kein eigenes Konto</option></select></div>`; }).join(''); }
function ggInfo(R){
  const name = g => `${esc(accName(g.bacc))}: ${g.sa >= 0 ? '+' : '−'}${chf(Math.abs(g.sa))} vom ${esc(dShort(g.d))}`, neu = R.neu.filter(g => !R.vor.includes(g));
  return (neu.length ? `<p class="small" id="ggneu"><b>${neu.length} Übertr${neu.length === 1 ? 'ag' : 'äge'} auch auf dem anderen Konto gebucht:</b><br>${neu.slice(0, 6).map(name).join('<br>')}${neu.length > 6 ? '<br>…' : ''}</p>` : '')
    + (R.vor.length ? `<p class="small" id="ggvor"><b>Zählt noch nicht:</b> ${R.vor.map(name).join(', ')}. Dein eingetragener Kontostand ist neuer als der Übertrag und enthält ihn vermutlich schon.<br><button class="btn sm" data-act="ggcount" style="margin-top:6px">Fehlt im Kontostand – dazurechnen</button></p>` : '')
    + (R.offen.length ? `<div id="ggoffen"><h4 style="margin:10px 0 4px">Auf welches Konto ging der Übertrag?</h4><p class="small muted">Einmal wählen – die App merkt es sich.</p><div class="list">${ggAskHtml(R.offen)}</div></div>` : ''); }
fiDone = (prev => function(){ const r = prev.apply(this, arguments);
  setTimeout(() => { try{ const R = GG.last; GG.last = null; if(!R || !$('#dlg')?.open || $('#ggneu,#ggvor,#ggoffen')) return; S._ggVor = R.vor.map(g => g.id); const h = ggInfo(R); if(h) $('#dlgbody .acts')?.insertAdjacentHTML('beforebegin', h); }catch(e){ console.warn('gg', e); } }, 95);
  return r; })(fiDone);
document.addEventListener('change', e => { const k = e.target?.dataset?.ggmap; if(!k || !D || !e.target.value) return;
  (D.settings.ggMap ??= {})[k] = e.target.value; const R = ggSync(); calc(); save();
  const li = e.target.closest('.ggask'); li?.insertAdjacentHTML('beforeend', `<span class="small pos">${e.target.value === '-' ? 'gemerkt' : R.neu.length ? 'gebucht ✓' : 'gemerkt ✓'}</span>`); e.target.disabled = true;
  if(R.vor.length){ S._ggVor = [...(S._ggVor || []), ...R.vor.map(g => g.id)]; if(!$('#ggvor')) li?.closest('.list')?.insertAdjacentHTML('afterend', ggInfo({ neu: [], vor: R.vor, offen: [] })); } });
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="ggcount"],[data-act="ggask"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation();
  if(b.dataset.act === 'ggask'){ const L = ggSync().offen; return dialog(`<h3>Überträge zuordnen</h3><p class="small muted">Einmal wählen – die App bucht ab dann beide Konten.</p><div class="list">${ggAskHtml(L) || '<p class="small">Alles zugeordnet.</p>'}</div><div class="acts"><button class="btn pri" data-dlg="ok">Fertig</button></div>`, () => { setTimeout(render, 30); }); }
  for(const id of S._ggVor || []){ const g = D.tx.find(t => t.id === id), an = g && D.bal?.[g.bacc]; if(!an) continue; if(nfBefore(g, an)) nfCount(an, g.bacc, [g]); else an.ids = (an.ids || []).filter(i => i !== id); nfMark(g.bacc); }
  S._ggVor = null; calc(); save(); b.closest('p').innerHTML = '<span class="pos">Dazugerechnet ✓</span>'; }, true);
// Bei jeder Änderung (Kategorie, Löschen, Rückgängig, Laden): Gegenseite nachführen
const ggSig = () => { const f = dAdd(todayIso(), -GG_DAYS); let s = D.accounts.length + '|' + todayIso(); for(const t of D.tx) if(t.imp && t.src === 'bank' && (t.d >= f || t.gg)) s += t.id + t.sa + (isTr(t) ? 'T' : '') + (t.toAcc || '') + (t.bkd ? 1 : 0) + ';'; return bkHash(s); };
function ggTick(quiet){ if(!D || S.locked || GG.busy) return; const s = ggSig(); if(GG.sig === s && GG.d === D) return;
  GG.busy = true; try{ const R = ggSync(); GG.offen = R.offen.length; if(R.neu.length || R.weg.length){ calc(); if(!quiet) save();
      const n = R.neu.filter(g => !R.vor.includes(g)).length; if(n) toastMsg(`${n} Übertr${n === 1 ? 'ag' : 'äge'} auch auf dem anderen Konto gebucht.`); }
    GG.sig = ggSig(); GG.d = D; }catch(e){ console.warn('gg', e); } finally{ GG.busy = false; } }
save = (prev => function(){ ggTick(true); return prev.apply(this, arguments); })(save);
render = (prev => function(){ ggTick(); const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'buchungen' && GG.offen && !$('#ghint')) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="hint row" id="ghint"><span class="sp"><b>${GG.offen} Übertr${GG.offen === 1 ? 'ag' : 'äge'} ohne zweites Konto.</b> Einmal zuordnen, dann bucht die App beide Seiten.</span><button class="btn sm pri" data-act="ggask">Zuordnen</button></div>`); }catch(e){}
  return r; })(render);
