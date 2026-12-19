/* ---------- Kontostände abgleichen (1.99.13) ----------
   Warum Beträge nach dem Hochladen nicht stimmen: PostFinance-Dateien (Bewegungen, Kreditkarte) und der Wallet-Export
   enthalten KEINEN Kontostand, nur Buchungen. Die App weiss deshalb nicht, mit welchem Betrag ein Konto angefangen hat.
   Einmal den echten Stand eintragen (Bank-App oder Wallet) – danach rechnet die App jede neue Buchung genau ein.
   Hier alle Konten auf einmal, mit Hinweis oben, solange bei einem Konto der Stand fehlt. */
function abMissing(){ return activeAccs().filter(a => !a.archived && typeof balMissing === 'function' && balMissing(a)); }
function abDialog(){
  const accs = activeAccs().filter(a => !a.archived && D.tx.some(t => txEffect(t, a.id)) || D.bal?.[a.id]);
  const rows = accs.map(a => { const cur = accCur(a), b = bankBalance(a.id), n = D.tx.filter(t => txEffect(t, a.id)).length,
      last = D.tx.filter(t => txEffect(t, a.id)).reduce((m, t) => t.d > m ? t.d : m, '');
    return `<div class="li" style="flex-wrap:wrap;gap:6px 10px;align-items:center"><div class="sp" style="min-width:55%"><b>${esc(a.name)}</b>
      <div class="small muted">${b ? 'Stand ' + dShort(b.d) + ' eingetragen' : '<span style="color:var(--warn)">Stand fehlt</span>'} · App rechnet: ${cur} ${chf(accValRaw(a))}${last ? ' · letzte Buchung ' + dShort(last) : ''} · ${n} Buchungen</div></div>
      <input class="in" style="max-width:150px" inputmode="decimal" id="ab_${a.id}" placeholder="${cur} Stand" aria-label="Stand ${esc(a.name)} in ${cur}"></div>`; }).join('');
  dialog(`<h3>Kontostände abgleichen</h3>
    <p class="small muted" style="margin-top:-6px">Bank- und Wallet-Dateien enthalten keinen Kontostand, nur Buchungen. Trag hier den Stand ein, den deine Bank-App oder Wallet <b>jetzt</b> zeigt (Schulden mit Minus). Danach rechnet die App jede neue Buchung genau ein. Leere Felder bleiben unverändert.</p>
    <label class="f">Stand per<input id="abd" type="date" value="${todayIso()}"></label><div class="list">${rows || '<p class="muted">Noch keine Konten mit Buchungen.</p>'}</div>${acts(true)}`,
  () => { const d = val('abd') || todayIso(); let n = 0;
    for(const a of accs){ const el = document.getElementById('ab_' + a.id); if(!el || !el.value.trim()) continue; const v = parseNum(el.value); if(isNaN(v)) { el.style.borderColor = 'var(--bad)'; return false; } }
    for(const a of accs){ const el = document.getElementById('ab_' + a.id); if(!el || !el.value.trim()) continue; D.bal[a.id] = typeof ksAnchor === 'function' ? ksAnchor(a.id, d, parseNum(el.value)) : {d, v: parseNum(el.value)}; n++; }
    if(n){ calc(); setTimeout(() => toastMsg(n + (n > 1 ? ' Kontostände übernommen.' : ' Kontostand übernommen.') + ' Neue Buchungen werden ab jetzt genau eingerechnet.'), 50); } });
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="abopen"],[data-act="ablater"]'); if(!a || !D) return; e.stopPropagation();
  if(a.dataset.act === 'ablater'){ S.abLater = true; render(); return; } abDialog();
}, true);
(prev => { render = function(){ const r = prev.apply(this, arguments);
  try{ const main = document.getElementById('main');
    if(main && D && !S.locked && ['start', 'konten', 'buchungen'].includes(S.view) && !S.abLater && !main.querySelector('#abhint')){ const m = abMissing();
      if(m.length) main.insertAdjacentHTML('afterbegin', `<div class="hint row" id="abhint" style="flex-wrap:wrap;gap:8px"><span class="sp"><b>${m.length} ${m.length > 1 ? 'Konten' : 'Konto'} ohne Kontostand:</b> ${esc(m.slice(0, 3).map(x => x.name).join(', '))}${m.length > 3 ? ' …' : ''}. <span class="small">Die Dateien enthalten nur Buchungen, keinen Stand – darum weicht die Summe von Bank und Wallet ab. Einmal den Stand eintragen, dann stimmt es.</span></span>
        <button class="btn sm pri" data-act="abopen">Jetzt abgleichen</button><button class="btn sm ghost" data-act="ablater">Später</button></div>`); } }catch(e){ console.warn('abgleich', e); }
  return r; }; })(render);
