/* ---------- Eingetragener Kontostand bleibt (2.3.0) ----------
   Fehler (vom Besitzer am 22.12.2026 gemeldet): Der eingetragene Kontostand wurde «ständig überschrieben».
   Ursache: Der Wallet-Abgleich lief alle 30 Sekunden und setzte bei jedem Konto den Stand aus Wallet – auch wenn der
   Besitzer gerade seinen eigenen eingetragen hatte (wbAccountsSync, seit 1.21). Wer nichts mehr in Wallet erfasst,
   bekam so immer wieder den veralteten Wallet-Stand.
   Regel jetzt (wbBalMay in 32.js): Ein von Hand eingetragener oder aus der Bankdatei übernommener Stand gehört dem
   Besitzer. Wallet überschreibt ihn nie mehr. Zurück zu Wallet geht es nur bewusst im Kontostand-Dialog.
   Dazu hier: 1. schon überschriebene Stände wiederherstellen (aus dem Protokoll D.balLog), 2. Hinweis im Dialog. */
const ssLost = () => { const out = [], today = todayIso(); if(D.settings?.ssNo === today) return out;
  for(const a of activeAccs()){ const an = D.bal?.[a.id]; if(!an || an.src !== 'wallet') continue;
    const e = (D.balLog || []).filter(x => x.id === a.id && isFinite(x.neu) && !x.why).at(-1); if(!e || dDiff(e.d, today) > 30 || (an.at || '') <= e.at || D.settings?.ssSeen?.[a.id] === e.at) continue;
    if(typeof isL3 === 'function' && isL3(a) && !l3Vis()) continue;
    out.push({ a, e, an }); }
  return out; };
function ssRestore(L){ S.undo = { snap: JSON.stringify(D), label: 'Kontostand wiederherstellen' };
  for(const { a, e } of L){ D.bal[a.id] = { d: e.d, v: e.neu, ok: 1, at: e.at, ids: D.tx.filter(t => t.d === e.d && (t.created || '') <= e.at).map(t => t.id) }; nfMark(a.id); }
  try{ if(typeof _atC === 'object') _atC.clear(); }catch(er){} calc(); save(); }
function ssDialog(){ const L = ssLost(); if(!L.length) return;
  dialog(`<h3>Dein Kontostand wurde überschrieben</h3>
    <p class="small">Der Abgleich mit Wallet hat deinen eingetragenen Stand ersetzt. Ab dieser Version passiert das nicht mehr.</p>
    <div class="list">${L.map(({ a, e, an }, i) => `<label class="chk small" style="align-items:flex-start"><input type="checkbox" data-ss="${i}" checked><span><b>${esc(a.name)}</b>
      <em class="muted" style="display:block;font-style:normal">von dir am ${esc(dShort(e.at.slice(0, 10)))} eingetragen: <b>${esc(accCur(a))} ${chf(e.neu)}</b> (Stand per ${esc(dShort(e.d))})<br>jetzt aus Wallet: ${esc(accCur(a))} ${chf(an.v)}</em></span></label>`).join('')}</div>
    <p class="small muted">Buchungen nach deinem Eintrag werden dazugerechnet.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Wallet-Stand lassen</button><button class="btn pri" data-dlg="ok">Meinen Stand wiederherstellen</button></div>`,
  k => { const pick = L.filter((x, i) => document.querySelector(`[data-ss="${i}"]`)?.checked);
    for(const x of L) (D.settings.ssSeen ??= {})[x.a.id] = x.e.at;                               // nicht nochmals fragen
    if(k === 'ok' && pick.length){ ssRestore(pick); setTimeout(() => { render(); toastMsg(`Kontostand wiederhergestellt: ${pick.map(x => x.a.name).join(', ')}`); }, 30); } else save(); }); }
function ssStart(){
  try{ if(!D || S.locked || S.view !== 'start' || document.querySelector('#sshint') || !D.balLog?.length || (!S.abLater && abMissing().length)) return; const n = ssLost().length;
    if(n) document.querySelector('#main')?.insertAdjacentHTML('afterbegin', `<div class="hint row" id="sshint"><span class="sp"><b>Kontostand überschrieben:</b> Bei ${n === 1 ? 'einem Konto' : n + ' Konten'} hat Wallet deinen eingetragenen Stand ersetzt.</span><button class="btn sm pri" data-act="ssopen">Ansehen</button></div>`); }catch(e){ console.warn('ss', e); } }
// erst nach den übrigen Schichten einfügen (die Startseite wird nach dem Zeichnen noch umgebaut)
render = (prev => function(){ const r = prev.apply(this, arguments); queueMicrotask(() => queueMicrotask(ssStart)); return r; })(render);
// Kontostand-Dialog: sagen, wem der Stand gehört
balDialog = (prev => function(id){ const r = prev.apply(this, arguments);
  try{ const an = D.bal?.[id], w = D.walletApi?.token && D.accounts.find(a => a.id === id)?.wid, box = document.querySelector('#dlgbody .acts'); if(!box || !w) return r;
    const ws = D.walletApi.balSkip?.[id];
    box.insertAdjacentHTML('beforebegin', an && an.src !== 'wallet'
      ? `<p class="small" id="ssinfo">✓ Dein eingetragener Stand gilt. Wallet überschreibt ihn nicht mehr.${isFinite(ws) ? ` <span class="muted">(Wallet zeigt ${chf(ws)}.)</span>` : ''} <button type="button" class="btn sm ghost" data-act="ssback" data-id="${esc(id)}">Wieder aus Wallet übernehmen</button></p>`
      : '<p class="small muted" id="ssinfo">Dieser Stand kommt aus Wallet. Sobald du hier einen Stand speicherst, gilt deiner – Wallet überschreibt ihn dann nicht mehr.</p>'); }catch(e){ console.warn('ss', e); }
  return r; })(balDialog);
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="ssopen"],[data-act="ssback"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation();
  if(b.dataset.act === 'ssopen') return ssDialog();
  const id = b.dataset.id, v = D.walletApi?.balSkip?.[id]; if(!isFinite(v)) return toastMsg('Wallet hat für dieses Konto noch keinen Stand geliefert.');
  S.undo = { snap: JSON.stringify(D), label: 'Stand aus Wallet' }; D.bal[id] = { d: todayIso(), v, src: 'wallet', at: new Date().toISOString() }; delete D.walletApi.balSkip[id];
  document.querySelector('#dlg')?.close(); calc(); save(); setTimeout(() => { render(); toastMsg('Stand wieder aus Wallet übernommen.'); }, 30); }, true);

/* ---------- Verbindung zu Wallet trennen (Wunsch des Besitzers, 22.12.2026) ----------
   Ein Tipp: Token löschen, kein Abgleich mehr, nichts wird mehr an Wallet gesendet. Alle aus Wallet übernommenen
   Buchungen, Konten und Kategorien bleiben. Jeder Kontostand aus Wallet wird mit seinem heutigen Wert zu deinem Stand –
   ab dann zählt jede Buchung in dieser App. */
function wlCut(){
  S.undo = { snap: JSON.stringify(D), label: 'Wallet trennen' }; const today = todayIso(); let n = 0;
  for(const a of D.accounts){ const an = D.bal?.[a.id]; if(!an || an.src !== 'wallet') continue; const v = r2(+accValRaw(a) || 0);
    D.bal[a.id] = { d: today, v, at: new Date().toISOString(), ids: D.tx.filter(t => t.d === today).map(t => t.id) }; nfMark(a.id); n++; }
  delete D.walletApi; D.settings.walletDone ??= today; D.settings.wlCutAsked = 1;
  try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){} calc(); save(); return n; }
function wlCutDialog(){
  dialog(`<h3>Verbindung zu Wallet trennen?</h3>
    <ul class="small" style="padding-left:18px"><li>Der Zugang (Token) wird gelöscht. Die App fragt Wallet nicht mehr ab und sendet nichts mehr dorthin.</li>
    <li><b>Alle Buchungen, Konten und Kategorien aus Wallet bleiben hier.</b></li><li>Die Kontostände bleiben, wie sie jetzt sind. Ab jetzt verändert sie nur noch, was du hier erfasst oder hochlädst.</li></ul>
    <p class="small muted">Dein Wallet-Konto selbst bleibt bestehen. Ein Abo kündigst du in Wallet bzw. im App-Store.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Später</button><button class="btn pri" data-dlg="ok">Jetzt trennen</button></div>`,
  k => { D.settings.wlCutAsked = 1; if(k !== 'ok'){ save(); return; } wlCut(); setTimeout(() => { render(); toastMsg('Verbindung zu Wallet getrennt. Deine Daten sind alle hier.'); }, 30); }); }
// bisheriger Link «Verbindung trennen»: gleicher Weg (vorher blieben die Kontostände an Wallet gebunden)
document.addEventListener('click', e => { if(!e.target.closest?.('[data-act="wboff"],[data-act="wlcut"]') || !D) return; e.preventDefault(); e.stopPropagation(); if($('#dlg')?.open) $('#dlg').close(); setTimeout(wlCutDialog, 30); }, true);
// einmal von selbst anbieten, solange die Verbindung besteht
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && D.walletApi?.token && !D.settings.wlCutAsked && S.view === 'start' && !wlCut.t) wlCut.t = setTimeout(() => { wlCut.t = 0; if(D?.walletApi?.token && !D.settings.wlCutAsked && !S.locked && !$('#dlg')?.open) wlCutDialog(); }, 900); }catch(e){}
  return r; })(render);
wlReadyCard = (prev => function(){ const h = prev.apply(this, arguments);
  return h && D.walletApi?.token ? h.replace('</section>', '<p class="small"><button class="btn sm pri" data-act="wlcut">Verbindung zu Wallet trennen</button> <span class="muted">Daten bleiben hier.</span></p></section>') : h; })(wlReadyCard);
