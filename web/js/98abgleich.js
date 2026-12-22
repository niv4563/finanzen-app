/* ---------- Kontostände abgleichen (1.99.13) ----------
   Warum Beträge nach dem Hochladen nicht stimmen: PostFinance-Dateien (Bewegungen, Kreditkarte) und der Wallet-Export
   enthalten KEINEN Kontostand, nur Buchungen. Die App weiss deshalb nicht, mit welchem Betrag ein Konto angefangen hat.
   Einmal den echten Stand eintragen (Bank-App oder Wallet) – danach rechnet die App jede neue Buchung genau ein.
   Hier alle Konten auf einmal, mit Hinweis oben, solange bei einem Konto der Stand fehlt. */
function abMissing(){ return activeAccs().filter(a => !a.archived && typeof balMissing === 'function' && balMissing(a)); }
var abDialog = () => {};                                   // siehe 98zzkontostand.js
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="abopen"],[data-act="ablater"]'); if(!a || !D) return; e.stopPropagation();
  if(a.dataset.act === 'ablater'){ S.abLater = true; render(); return; } abDialog();
}, true);
(prev => { render = function(){ const r = prev.apply(this, arguments);
  try{ const main = document.getElementById('main');
    if(main && D && !S.locked && ['start', 'konten', 'buchungen'].includes(S.view) && !S.abLater && !main.querySelector('#abhint')){ const m = abMissing();
      if(m.length) main.insertAdjacentHTML('afterbegin', `<div class="hint row" id="abhint" style="flex-wrap:wrap;gap:8px"><span class="sp"><b>Kontostand eintragen:</b> ${esc(m.slice(0, 3).map(x => x.name).join(', '))}${m.length > 3 ? ' und ' + (m.length - 3) + ' weitere' : ''}. <span class="small">Nur einmal nötig, danach rechnet die App selbst weiter.</span></span>
        <button class="btn sm pri" data-act="abopen">Eintragen</button><button class="btn sm ghost" data-act="ablater">Später</button></div>`); } }catch(e){ console.warn('abgleich', e); }
  return r; }; })(render);
