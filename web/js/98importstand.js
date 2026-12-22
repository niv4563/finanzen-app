/* ---------- Kontostand beim Hochladen (2.0.1) ----------
   Manche Bankdateien enthalten keinen Kontostand (PostFinance Konto und Kreditkarte, Wallet-Export).
   Daraus kann keine App den echten Stand kennen. Neu fragt die Import-Vorschau für jedes solche Konto:
   «Stand heute laut E-Banking (freiwillig)». Wird er eingetragen, setzt die App ihn nach dem Import als
   Bezugspunkt (wie «Kontostand anpassen»: Anfangsstand wird um die Differenz korrigiert, Buchungen bleiben).
   Ab dann rechnet jede weitere Datei genau weiter – das Konto ist ein Abbild des Bankkontos. */
var IS = { want: null };
fiPreview = (prev => function(P, accOf, catOf){ const r = prev.apply(this, arguments);
  try{ const need = [];
    for(const a of P.accs || []){ const acc = accOf?.[a.key]; if(!acc || acc === '_new' || need.some(x => x.acc === acc)) continue;
      if(typeof bkEndSaldo === 'function' && bkEndSaldo(a.list, a)) continue;                       // Datei bringt eigenen Stand mit
      const A = D.accounts.find(x => x.id === acc); if(!A) continue; const an = D.bal?.[acc]; if(an?.ok) continue;      // einmal eingetragen genügt (2.4.0)
      need.push({ acc, name: A.name, cur: accCur(A), last: an ? `zuletzt ${chf(an.v)} per ${an.d.split('-').reverse().join('.')}` : 'noch kein Stand eingetragen' }); }
    if(need.length){ const box = $('#dlg .fiprev'); const h = `<div class="card" id="isbox" style="margin:10px 0 0;padding:10px 12px"><b>Kontostand heute – nur dieses eine Mal</b>
      <p class="small muted" style="margin:2px 0 8px">Diese Datei enthält keinen Kontostand. Trag den Stand ein, den dein E-Banking heute zeigt – danach rechnet die App selbst weiter und fragt nicht mehr.</p>
      ${need.map(x => `<label class="f">${esc(x.name)} <span class="small muted">(${esc(x.last)})</span><input inputmode="decimal" data-isacc="${esc(x.acc)}" placeholder="${esc(x.cur)} …"></label>`).join('')}</div>`;
      if(box) box.insertAdjacentHTML('afterend', h); } }catch(e){ console.warn('is', e); }
  return r; })(fiPreview);
document.addEventListener('click', e => { const ok = e.target.closest('#dlg [data-dlg="ok"]'); if(!ok || !$('#isbox')) return;
  const w = {}; let bad = false; document.querySelectorAll('#isbox [data-isacc]').forEach(i => { const t = i.value.trim(); if(!t) return; const v = parseNum(t); if(isNaN(v)){ bad = true; i.focus(); } else w[i.dataset.isacc] = v; });
  if(bad){ e.stopPropagation(); e.preventDefault(); toastMsg('Bitte einen gültigen Betrag eintragen oder das Feld leer lassen.'); return; }
  IS.want = Object.keys(w).length ? w : null; }, true);
fiApply = (prev => function(){ const r = prev.apply(this, arguments);
  try{ const w = IS.want; IS.want = null;
    if(w && typeof ksApply === 'function'){ const msg = [];
      for(const [acc, v] of Object.entries(w)){ const x = ksApply(acc, v, todayIso()); if(x) x.anchor.full = 1; if(x) msg.push(`${x.a.name}: ${chf(v)}${x.diff ? ` (Anfangsstand ${x.diff > 0 ? '+' : '−'}${chf(Math.abs(x.diff))})` : ''}`); }
      calc(); save(); render(); if(msg.length) setTimeout(() => toastMsg('Kontostand übernommen – ' + msg.join(' · ')), 400); } }catch(e){ console.warn('is', e); }
  return r; })(fiApply);

/* 2.1.3: Rückmeldung direkt nach der Dateiauswahl im Dialog «Bankdatei hochladen».
   Auf dem Handy blieb es bisher still, wenn die gewählte Datei nicht ankam oder nicht gelesen werden konnte. */
document.addEventListener('change', async ev => {
  const inp = ev.target; if(!inp || inp.id !== 'bkfile') return;
  const show = (t, bad) => { let h = $('#bkhint'); if(!h){ inp.closest('label')?.insertAdjacentHTML('afterend', '<p class="small" id="bkhint" style="margin:-4px 0 8px"></p>'); h = $('#bkhint'); }
    if(h){ h.textContent = t; h.classList.toggle('neg', !!bad); } };
  const fl = [...(inp.files || [])];
  if(!fl.length){ show('Es ist keine Datei angekommen. Bitte nochmals «Datei» antippen und die CSV-Datei auswählen (z. B. im Ordner «Downloads»).', true); return; }
  try{ await bkParseAny(fl[0]); }
  catch(e){ show('Die Datei «' + (fl[0].name || 'ohne Namen') + '» lässt sich nicht lesen: ' + (e.message || e), true); }
}, true);
