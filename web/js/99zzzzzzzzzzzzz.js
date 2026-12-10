/* =====================================================================
   1.93.0  VERLAUF DER HOCHGELADENEN BANKDATEIEN – PRO KONTO
   Jedes Hochladen wird festgehalten: wann, welche Datei, Zeitraum, wie viel neu,
   übersprungen und Überträge, Kontostand Bank / App. Pro Konto sichtbar unter
   Import & Ordnung › Bankdateien, mit Lücken zwischen den Dateien und
   «Rückgängig» für ein einzelnes Hochladen.
   ===================================================================== */
var bkLog = () => (D.bkLog ??= []);
var bkFmtD = d => d ? d.split('-').reverse().join('.') : '–';
bkApply = (prev => function(results, opt){
  const U = S._bkUp ? {...S._bkUp} : null;
  if(!U || !D?.tx) return prev(results, opt);
  const before = new Set(D.tx.map(t=>t.id)), balPrev = D.bal?.[U.acc] ? {...D.bal[U.acc]} : null, appPrev = balAt(U.acc, todayIso());
  const rows = (results||[]).filter(r=>r.f && Array.isArray(r.list)), all = rows.flatMap(r=>r.list), ds = all.map(x=>x.d).sort();
  const R = prev(results, opt);
  try{
    const added = D.tx.filter(t=>!before.has(t.id) && t.imp);
    const e = {id:'u'+uid(), ts:new Date().toISOString(), acc:U.acc, files:(results||[]).map(r=>r.file).filter(Boolean),
      bank:rows[0]?.f?.bank || '', from:ds[0] || '', to:ds.at(-1) || '', rows:all.length, neu:added.length, skip:Math.max(0, all.length - added.length),
      tr:added.filter(t=>t.c===BK_TRANSFER).length, err:(results||[]).filter(r=>r.err).map(r=>r.file+': '+r.err).slice(0,3),
      bankBal:isFinite(U.bank) ? r2(U.bank) : null, appBefore:appPrev, appAfter:balAt(U.acc, todayIso()), balPrev, balSet:JSON.stringify(D.bal?.[U.acc]||null)!==JSON.stringify(balPrev) ? D.bal[U.acc] : null,
      tx:added.map(t=>t.id).slice(0, 3000)};
    bkLog().unshift(e); if(bkLog().length > 300) D.bkLog = bkLog().slice(0, 300);
    save();
    const ac = document.querySelector('#dlg[open] #dlgbody .acts'); if(ac) ac.insertAdjacentHTML('afterbegin', '<button class="btn" data-go="import">Verlauf ansehen</button>');
  }catch(err){ console.warn(err); }
  return R; })(bkApply);

/* ---------- Verlauf pro Konto ---------- */
function bkHistHtml(){
  const L = bkLog(); if(!L.length) return `<div class="wcard" id="bkhist"><h3>Verlauf der hochgeladenen Dateien</h3><p class="small muted">Noch nichts hochgeladen. Ab dem nächsten Hochladen siehst du hier pro Konto jede Datei mit Zeitraum, neuen und übersprungenen Buchungen und dem Abgleich mit der Bank.</p></div>`;
  const accs = [...new Set(L.map(e=>e.acc))].map(id=>D.accounts.find(a=>a.id===id)).filter(Boolean);
  const fmt = v => v==null || !isFinite(v) ? '–' : (v < 0 ? '−' : '') + 'CHF ' + chf(Math.abs(v));
  const card = a => {
    const E = L.filter(e=>e.acc===a.id), live = e => e.tx.filter(id=>D.tx.some(t=>t.id===id)).length;
    // Abdeckung und Lücken zwischen den Dateien
    const rg = E.filter(e=>e.from && e.to).map(e=>[e.from, e.to]).sort((x, y)=>x[0].localeCompare(y[0])), gaps = []; let cov = null;
    for(const [f, t] of rg){ if(!cov){ cov = [f, t]; continue; } if(bkDayDiff(f, cov[1]) > 1) gaps.push([dAdd(cov[1], 1), dAdd(f, -1)]); if(t > cov[1]) cov[1] = t; }
    const now = balAt(a.id, todayIso()), lastB = E.find(e=>e.bankBal!=null);
    return `<details class="bkacc" ${S.bkHistOpen===a.id?'open':''} data-acc="${a.id}"><summary><span class="sp"><b>${esc(a.name)}</b><br><span class="small muted">${E.length} Hochladen · ${cov ? `${bkFmtD(cov[0])} bis ${bkFmtD(cov[1])}` : 'ohne Zeitraum'} · Stand in der App ${fmt(now)}</span></span>${gaps.length ? `<span class="pill warn">${gaps.length} Lücke${gaps.length===1?'':'n'}</span>` : '<span class="pill ok">lückenlos</span>'}</summary>
      ${gaps.length ? `<p class="small" style="margin:6px 0">Für diese Zeit fehlt eine Datei – lade sie nach, damit der Kontostand stimmt: ${gaps.slice(0,4).map(([f, t])=>`<b>${bkFmtD(f)}–${bkFmtD(t)}</b>`).join(', ')}.</p>` : ''}
      ${lastB ? `<p class="small muted" style="margin:6px 0">Zuletzt mit der Bank-App abgeglichen am ${new Date(lastB.ts).toLocaleDateString('de-CH')}: Bank ${fmt(lastB.bankBal)}${lastB.appBefore!=null ? `, App vorher ${fmt(lastB.appBefore)}` : ''}.</p>` : ''}
      <div class="list">${E.map((e, i)=>{ const n = live(e), v = E.length - i;
        return `<div class="li bkver"><span class="bkvn">V${v}</span><span class="sp"><b>${new Date(e.ts).toLocaleString('de-CH', {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'})}</b> · ${esc(e.files.join(', ') || 'Datei')}${e.bank && e.bank!=='Bank' ? ' · '+esc(e.bank) : ''}<br>
          <span class="small">${e.from ? `${bkFmtD(e.from)}–${bkFmtD(e.to)} · ` : ''}${e.rows} Zeilen · <b>${e.neu} neu</b> · ${e.skip} schon da${e.tr ? ` · ${e.tr} Überträge` : ''}${e.bankBal!=null ? ` · Bank ${fmt(e.bankBal)}${e.appBefore==null ? ' übernommen' : Math.abs(e.appBefore - e.bankBal) > 0.01 ? ` (App vorher ${fmt(e.appBefore)})` : ' ✓'}` : ''}${e.err?.length ? ` · <span class="neg">${esc(e.err[0])}</span>` : ''}${e.undone ? ' · <i>rückgängig gemacht</i>' : n < e.neu ? ` · noch ${n} davon in der App` : ''}</span></span>
          ${!e.undone && n ? `<button class="btn sm ghost" data-act="bkverundo" data-id="${e.id}">Rückgängig</button>` : ''}</div>`; }).join('')}</div></details>`; };
  return `<div class="wcard" id="bkhist"><h3>Verlauf der hochgeladenen Dateien</h3><p class="small muted" style="margin-top:-4px">Pro Konto jede hochgeladene Datei als Version – neueste zuoberst. So siehst du, welche Zeit abgedeckt ist und wo noch eine Datei fehlt.</p>${accs.map(card).join('')}</div>`;
}
vImport = (prev => function(){ const h = prev(); const i = h.indexOf('<div class="wcard"><h3>Wallet'); return i > 0 ? h.slice(0, i) + bkHistHtml() + h.slice(i) : h + bkHistHtml(); })(vImport);
document.addEventListener('toggle', ev=>{ const d = ev.target; if(d?.classList?.contains('bkacc')) S.bkHistOpen = d.open ? d.dataset.acc : (S.bkHistOpen===d.dataset.acc ? null : S.bkHistOpen); }, true);
document.addEventListener('click', ev=>{ const a = ev.target.closest('[data-act="bkverundo"]'); if(!a || !D) return; ev.stopPropagation(); ev.preventDefault();
  const e = bkLog().find(x=>x.id===a.dataset.id); if(!e) return; const ids = new Set(e.tx), n = D.tx.filter(t=>ids.has(t.id)).length, A = D.accounts.find(x=>x.id===e.acc);
  dialog(`<h3>Hochladen rückgängig machen?</h3><p class="small">${esc(e.files.join(', '))} vom ${new Date(e.ts).toLocaleDateString('de-CH')} für <b>${esc(A?.name||'')}</b>: ${n} Buchung${n===1?'':'en'}, die damit dazugekommen ${n===1?'ist':'sind'}, werden wieder entfernt.${e.balSet ? ' Der Kontostand von vorher wird wiederhergestellt.' : ''}</p>
    <p class="small muted">Buchungen, die schon vorher in der App waren (z. B. aus Wallet), bleiben.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn danger" data-dlg="ok">Entfernen</button></div>`,
  k=>{ if(k!=='ok') return; S.undo = {snap:JSON.stringify(D), label:'Hochladen rückgängig'};
    D.tx = D.tx.filter(t=>{ if(ids.has(t.id)){ markDel(t.id); return false; } return true; });
    if(e.balSet && JSON.stringify(D.bal?.[e.acc])===JSON.stringify(e.balSet)){ if(e.balPrev) D.bal[e.acc] = e.balPrev; else delete D.bal[e.acc]; }
    e.undone = new Date().toISOString(); calc(); toastMsg(`${n} Buchungen entfernt`); });
}, true);
