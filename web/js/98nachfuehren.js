/* ---------- Kontostand nachführen (2.2.0) ----------
   Ziel des Besitzers (21.12.2026): alles hier eintragen statt in Wallet; der Kontostand soll auch für die letzten, schon
   hochgeladenen Buchungen stimmen.
   1. Rückwirkend: Buchungen, die vor 2.1.3 nach dem eingetragenen Stand dazukamen, haben ihn nicht verändert. Wann eine
      Buchung hochgeladen wurde, ist nicht gespeichert; die App kann darum nicht sicher wissen, ob der Stand sie enthält.
      Statt still zu raten, zeigt sie beide Ergebnisse, und der Besitzer wählt den Stand, der zum E-Banking passt.
   2. Von Hand erfasst: Eine neue Buchung mit Datum vor dem eingetragenen Stand zählt jetzt auch (vorher ohne Wirkung).
      Ausnahme: Der Stand kommt aus der Bankdatei – er enthält die Buchung schon.
   3. Der Stand merkt sich, welche früheren Buchungen dazugerechnet sind (D.bal[id].late = {Buchung: Betrag}). Wird eine
      davon geändert, gelöscht, archiviert oder durch die Bankbuchung ersetzt, geht der Stand mit. */
function nfEff(t, acc){                                   // Wirkung in der Währung des Kontos
  const e = txEffect(t, acc), cur = fxCurOf(acc); if(cur === 'CHF' || !e) return e;
  if(t.ocur === cur && (t.bacc || t.acc) === acc && isFinite(t.oa)) return +t.oa;
  const r = fxRate(cur); return r ? r2(e / r) : 0; }
function nfCount(an, acc, L){ an.late ??= {}; for(const t of L){ if(t.id in an.late) continue; const e = nfEff(t, acc); an.late[t.id] = e; an.v = r2(+an.v + e); } }
function nfUncount(an, ids){ for(const id of ids || []) if(an.late && id in an.late){ an.v = r2(+an.v - an.late[id]); delete an.late[id]; } }
function nfSync(){
  const B = Object.entries(D?.bal || {}).filter(([, an]) => an?.late && Object.keys(an.late).length); if(!B.length) return;
  const by = new Map(D.tx.map(t => [t.id, t]));
  for(const [acc, an] of B) for(const [id, old] of Object.entries(an.late)){ const t = by.get(id);
    // Betrag in Fremdwährung nur bei echter Änderung neu rechnen (Tageskurs schwankt)
    const now = t && t.d <= an.d ? (fxCurOf(acc) === 'CHF' ? nfEff(t, acc) : (txEffect(t, acc) ? old : 0)) : 0;
    if(Math.abs(now - old) >= 0.005) an.v = r2(+an.v + now - old);
    if(!t || t.d > an.d || !now) delete an.late[id]; else an.late[id] = now; } }
calc = (prev => function(){ try{ nfSync(); }catch(e){ console.warn('nf', e); } return prev.apply(this, arguments); })(calc);

/* 2. Neue Buchung von Hand mit Datum vor dem Stand */
const nfBefore = (t, an) => t.d < an.d || (t.d === an.d && !Array.isArray(an.ids));
txDialog = (prev => function(t, preset = {}, onDone){ const isNew = !t;
  return prev.call(this, t, preset, x => { onDone?.(x);
    if(!isNew || !x || x.imp || x.planned || x.vorm) return;
    for(const acc of nfAccs(x)){ const an = D.bal?.[acc]; if(an && nfHandCounts(an) && nfBefore(x, an) && txEffect(x, acc)) nfCount(an, acc, [x]); }
    const M = nfBankOf(x); setTimeout(() => M.length ? nfSame(x, M) : keAsk(x), 60); }); })(txDialog);
const nfAccs = x => [...new Set([x.acc, x.toAcc].filter(Boolean))], nfHandCounts = an => an.src !== 'datei' && an.src !== 'wallet';
// Steht die von Hand erfasste Zahlung schon in einer Bankdatei? Gleiches Konto, gleicher Betrag, ± 3 Tage.
// Zwei gleiche Zahlungen sind möglich, darum entscheidet der Besitzer. (Umgekehrt – zuerst von Hand, dann die
// Bankdatei – erkennt der Bankabgleich die Zeile als «schon da».)
function nfBankOf(x){ const M = [];
  for(const acc of nfAccs(x)){ const e = txEffect(x, acc); if(!e) continue;
    const t = D.tx.filter(t => t !== x && t.imp && t.src === 'bank' && (t.bacc || t.acc) === acc && Math.abs((+t.sa || 0) - e) < 0.011 && Math.abs(bkDayDiff(t.d, x.d)) <= 3 && !t.hand)
      .sort((p, q) => Math.abs(bkDayDiff(p.d, x.d)) - Math.abs(bkDayDiff(q.d, x.d)))[0];
    if(t) M.push({ acc, t }); }
  return M; }
function nfSame(x, M){ if($('#dlg')?.open || !D.tx.includes(x)) return; const { t, acc } = M[0];
  dialog(`<h3>Ist das dieselbe Zahlung?</h3><p class="small">In der Bankdatei von <b>${esc(accName(acc))}</b> steht am ${esc(dShort(t.d))} schon CHF ${chf(Math.abs(t.sa))}: «${esc(String(t.n || 'ohne Text').slice(0, 60))}».</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Nein, zwei Zahlungen</button><button class="btn pri" data-dlg="ok">Ja, nur einmal zählen</button></div>`,
  k => { if(k !== 'ok') return; S.undo = { snap: JSON.stringify(D), label: 'Doppelte Zahlung' }; nfMerge(x, M); calc(); save(); setTimeout(() => { render(); toastMsg('Zahlung zählt nur einmal.'); }, 30); }); }
function nfMerge(x, M){ const at = new Date().toISOString();
  const arch = (o, keep) => { (D.txArchiv ??= []).push({ ...o, archAt: at, archWhy: 'doppelt', dupOf: keep.id }); markDel(o.id); D.tx = D.tx.filter(q => q !== o); };
  for(const acc of nfAccs(x)) nfUncount(D.bal?.[acc] || {}, [x.id]);
  if(!isTr(x)){ dupMergeInto(M[0].t, x); if(x.nt && !M[0].t.nt) M[0].t.nt = x.nt; return arch(x, M[0].t); }        // Ausgabe/Einnahme: Bankbuchung bleibt
  // Übertrag: der eigene Eintrag bleibt (er kennt beide Konten), die Bankzeile kommt ins Archiv. Datum und Text der Bank
  // gehen über. Auf dem Bankkonto zählt er genau dann, wenn die Bankzeile dort gezählt hat.
  x.d = M[0].t.d; if(!x.n) x.n = M[0].t.n;
  for(const { t, acc } of M){ const z = zuId(t, acc); if(z) (x.bkd ??= {})[acc] = z.k ? z : { ...z, k: zuKey(t.n) }; }
  for(const acc of nfAccs(x)){ const an = D.bal?.[acc], m = M.find(q => q.acc === acc); if(!an) continue;
    const was = m ? !!(an.late && m.t.id in an.late) : nfHandCounts(an);
    if(m && Array.isArray(an.ids) && an.ids.includes(m.t.id)) an.ids.push(x.id);
    if(nfBefore(x, an) && was){ if(m) nfUncount(an, [m.t.id]); nfCount(an, acc, [x]); } }
  for(const { t } of M) arch(t, x); }

/* 1. Rückwirkend */
const nfKey = an => String(an.at || '') + '|' + an.d;
const nfMark = acc => { const an = D.bal?.[acc]; if(an) (D.settings.nfOk ??= {})[acc] = nfKey(an); };
function nfCand(a){
  const an = D.bal?.[a.id]; if(!an || an.src === 'datei' || an.ok) return [];
  const lo = dAdd(an.d, -60), ids = new Set(an.ids || []);
  return D.tx.filter(t => t.d >= lo && nfBefore(t, an) && !ids.has(t.id) && !(an.late && t.id in an.late) && !t.pend && txEffect(t, a.id)
    && (t.imp ? t.src === 'bank' && (t.bacc || t.acc) === a.id : an.src !== 'wallet' && an.at && t.created && t.created > an.at)); }
// Vorschlag: die zuletzt angefügte Datei (Buchungen werden hinten angefügt, innerhalb einer Datei nach Datum geordnet).
// Überschneidet sich ihr Zeitraum mit einer älteren Datei, zählt nur, was mit der letzten dazukam.
function nfLast(L){
  const B = L.filter(t => t.imp); if(!B.length) return L;
  let i = B.length - 1, dir = 0;
  while(i > 0){ const c = Math.sign(B[i].d.localeCompare(B[i - 1].d)); if(c && dir && c !== dir) break; if(c) dir = c; i--; }
  return [...B.slice(i), ...L.filter(t => !t.imp)]; }
const nfFrom = L => nfLast(L).reduce((m, t) => t.d < m ? t.d : m, '9999');
// Datum unverändert → letzte Datei; vom Besitzer geändert → alles ab diesem Tag
const nfPick = (L, from) => from === nfFrom(L) ? nfLast(L) : L.filter(t => t.d >= from);
function nfOpen(all){ return activeAccs().filter(a => !a.archived && !(typeof isL3 === 'function' && isL3(a) && !l3Vis()) && (all || D.settings.nfOk?.[a.id] !== nfKey(D.bal?.[a.id] || {}))).map(a => ({ a, L: nfCand(a) })).filter(x => x.L.length); }
function nfDialog(){
  const O = nfOpen(false); if(!O.length) return dialog('<h3>Kontostände prüfen</h3><p class="small">Alles geprüft. Neue Buchungen verändern den Kontostand automatisch.</p><div class="acts"><button class="btn pri" data-dlg="ok">Gut</button></div>', () => {});
  const now = {}, pick = {};
  dialog(`<h3>Welcher Stand stimmt?</h3>
    <p class="small muted" style="margin-top:-6px">Vergleiche mit deinem E-Banking. Bis Version 2.1.2 haben hochgeladene Buchungen vor dem eingetragenen Stand den Kontostand nicht verändert. Ob dein Stand sie schon enthielt, siehst nur du.</p>
    ${O.map(({ a, L }) => { now[a.id] = r2(+accValRaw(a) || 0); const cur = accCur(a), an = D.bal[a.id];
      return `<fieldset class="nfacc" data-nf="${esc(a.id)}"><legend>${esc(a.name)}</legend>
        <label class="nfopt"><input type="radio" name="nf_${esc(a.id)}" value="add"><span class="sp">Mit den letzten Buchungen<em class="small muted" data-nfinfo></em></span><b class="num" data-nfnew></b></label>
        <label class="nfopt"><input type="radio" name="nf_${esc(a.id)}" value="ok"><span class="sp">Wie bisher<em class="small muted">Stand vom ${esc(dShort(an.d))} enthielt sie schon</em></span><b class="num">${esc(cur)} ${chf(now[a.id])}</b></label>
        <label class="nfopt"><input type="radio" name="nf_${esc(a.id)}" value="own"><span class="sp">Anderer Stand heute</span><input class="in" inputmode="decimal" data-nfown placeholder="${esc(cur)}" aria-label="Stand heute ${esc(a.name)}"></label>
        <label class="small muted nffrom">Letzte Buchungen ab <input type="date" data-nffrom value="${nfFrom(L)}" max="${esc(an.d)}"></label></fieldset>`; }).join('')}
    <div class="acts"><button class="btn" data-dlg="cancel">Später</button><button class="btn pri" data-dlg="ok">Übernehmen</button></div>`,
  k => { if(k !== 'ok') return;
    for(const { a } of O){ const f = document.querySelector(`[data-nf="${CSS.escape(a.id)}"]`), m = f.querySelector('input[type=radio]:checked')?.value; if(!m) continue;
      const own = parseNum(f.querySelector('[data-nfown]').value); if(m === 'own' && (isNaN(own) || !f.querySelector('[data-nfown]').value.trim())){ f.querySelector('[data-nfown]').style.borderColor = 'var(--bad)'; return false; }
      pick[a.id] = { m, own, from: f.querySelector('[data-nffrom]').value }; }
    if(!Object.keys(pick).length){ toastMsg('Bitte bei mindestens einem Konto den richtigen Stand antippen.'); return false; }
    S.undo = { snap: JSON.stringify(D), label: 'Kontostände' }; const msg = [];
    for(const { a, L } of O){ const p = pick[a.id]; if(!p) continue; const vor = now[a.id];
      if(p.m === 'add'){ nfCount(D.bal[a.id], a.id, nfPick(L, p.from)); (D.balLog ||= []).push({ id: a.id, d: D.bal[a.id].d, at: new Date().toISOString(), alt: vor, neu: r2(+accValRaw(a)), diff: r2(+accValRaw(a) - vor), why: 'rueckwirkend' }); }
      else if(p.m === 'own') ksApply(a.id, p.own, todayIso());
      nfMark(a.id); if(p.m !== 'ok') msg.push(a.name); }
    try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){}
    calc(); save(); setTimeout(() => { render(); toastMsg(msg.length ? 'Kontostand angepasst: ' + msg.join(', ') : 'Kontostände bestätigt.'); }, 30); });
  const upd = f => { const x = O.find(o => o.a.id === f.dataset.nf), from = f.querySelector('[data-nffrom]').value, L = nfPick(x.L, from), s = r2(L.reduce((q, t) => q + nfEff(t, x.a.id), 0));
    f.querySelector('[data-nfinfo]').textContent = `${L.length} Buchung${L.length === 1 ? '' : 'en'}, ${s >= 0 ? '+' : '−'}${chf(Math.abs(s))}`; f.querySelector('[data-nfnew]').textContent = `${accCur(x.a)} ${chf(r2(now[x.a.id] + s))}`; };
  document.querySelectorAll('#dlgbody [data-nf]').forEach(f => { upd(f); f.querySelector('[data-nffrom]').addEventListener('change', () => upd(f));
    f.querySelector('[data-nfown]').addEventListener('focus', () => { f.querySelector('[value=own]').checked = true; }); }); }
// Neuer Stand von Hand oder beim Hochladen eingetragen: der ist geprüft, danach nicht nochmals fragen
ksApply = (prev => function(id){ const r = prev.apply(this, arguments); if(r) nfMark(id); return r; })(ksApply);
ksAnchor = (prev => function(id){ const r = prev.apply(this, arguments); try{ (D.settings.nfOk ??= {})[id] = nfKey(r); }catch(e){} return r; })(ksAnchor);

/* Startseite: «Bankdatei hochladen» und, solange offen, der Hinweis zum Prüfen (ohne Beträge) */
function nfStart(){
  try{ const main = $('#main'); if(!main || !D || S.locked || S.view !== 'start' || (S.stab || 'konten') !== 'konten' || !D.accounts.length) return;
    if(!main.querySelector('.nfbar')){ const el = document.createElement('div'); el.className = 'nfbar'; el.innerHTML = '<button type="button" class="btn pri" data-act="bkimport">Bankdatei hochladen</button><button type="button" class="btn" data-act="addtx">Buchung erfassen</button>';
      const tl = main.querySelector(':scope > .htiles'), tb = main.querySelector(':scope > .stabs') || main.querySelector(':scope > .hubtabs');
      tl ? tl.appendChild(el) : tb ? tb.after(el) : main.prepend(el); }
    const n = main.querySelector('#nfhint') || (!S.abLater && abMissing().length) ? 0 : nfOpen(false).length;
    if(n) main.insertAdjacentHTML('afterbegin', `<div class="hint row" id="nfhint"><span class="sp"><b>Kontostand prüfen:</b> Bei ${n === 1 ? 'einem Konto' : n + ' Konten'} sind frühere Buchungen evtl. noch nicht eingerechnet.</span><button class="btn sm pri" data-act="nfopen">Prüfen</button></div>`);
  }catch(e){ console.warn('nf', e); } }
render = (prev => function(){ const r = prev.apply(this, arguments); queueMicrotask(() => queueMicrotask(nfStart)); return r; })(render);
document.addEventListener('click', e => { if(!e.target.closest?.('[data-act="nfopen"]') || !D) return; e.preventDefault(); e.stopPropagation(); nfDialog(); }, true);

/* Umstieg von Wallet: Wann ist ein Konto bereit? (Daten › Ohne Wallet arbeiten)
   Bisher brauchte jedes Konto einen Kontoauszug. Bargeld hat keinen und Säule 3a selten einen – die Liste wurde nie
   vollständig grün. Jetzt: Bargeld = Stand gezählt (höchstens 35 Tage alt), Vorsorge/Anlage = Stand höchstens 1 Jahr alt.
   Dazu: Ist noch offen, ob Buchungen im Stand fehlen, ist das Konto nicht bereit. */
const nfCash = a => /bargeld|\bbar\b|portemonnaie|geldbeutel/i.test(a.name || '');
wlReady = (prev => function(){ const open = new Set(nfOpen(true).filter(x => D.settings.nfOk?.[x.a.id] !== nfKey(D.bal[x.a.id])).map(x => x.a.id)), today = todayIso();
  return prev.apply(this, arguments).map(r => { const age = r.bal?.d ? dDiff(r.bal.d, today) : 9999; let { ok } = r, need = '';
    if(nfCash(r.a)){ ok = age <= 35; need = ok ? '' : 'Bargeld zählen und Stand eintragen'; }
    else if(typeof isL3 === 'function' && isL3(r.a)){ ok = age <= 366; need = ok ? '' : 'Stand vom letzten Auszug eintragen'; }
    else if(!ok) need = !r.lastBank || dDiff(r.lastBank, today) > 35 ? 'Bankdatei hochladen' : 'Kontostand aus dem E-Banking eintragen';
    if(open.has(r.a.id)){ ok = false; need = 'Kontostand prüfen (Startseite › Prüfen)'; }
    return { ...r, ok, need }; }); })(wlReady);
wlReadyCard = (prev => function(){ let h = prev.apply(this, arguments); if(!h) return h;
  try{ const R = wlReady(), n = R.filter(r => r.ok).length;
    h = h.replace(/(<h3>Ohne Wallet arbeiten<\/h3>)/, `$1<p class="small"><b>${n} von ${R.length} Konten bereit.</b></p>`);
    let i = 0; h = h.replace(/nachführen<\/span>/g, 'offen</span>').replace(/<\/em><\/span>/g, m => { const r = R[i++]; return r?.need ? `<br><b>Nächster Schritt:</b> ${esc(r.need)}</em></span>` : m; }); }catch(e){ console.warn('nf', e); }
  return h; })(wlReadyCard);
// Bankdatei nach einem Übertrag von Hand (z. B. Bargeldbezug): Die Zeile ist schon da. Bisher fand der Abgleich eigene
// Überträge nicht (ihr Betrag steht in «ta») – das Bankkonto wurde zweimal belastet. Gilt für beide Konten des Übertrags.
fiMatch = (prev => function(acc, x, used){ const m = prev.apply(this, arguments); if(m || fxCurOf(acc) !== 'CHF') return m;
  // Ein eigener Übertrag darf je einmal pro Konto passen (beide Bankdateien im selben Hochladen)
  const h = D.tx.filter(t => !t.imp && !t.planned && !t.vorm && isTr(t) && (t.acc === acc || t.toAcc === acc) && !used.has(t.id + '|' + acc)
    && Math.abs(txEffect(t, acc) - x.sa) < 0.011 && Math.abs(bkDayDiff(t.d, x.d)) <= 3).sort((p, q) => Math.abs(bkDayDiff(p.d, x.d)) - Math.abs(bkDayDiff(q.d, x.d)))[0];
  if(h) used.add(h.id + '|' + acc); return h || null; })(fiMatch);
