/* ---------- Monatsabschluss: zwei Schritte mehr ----------
   1. «Kontostand mit Bankauszug vergleichen»: Pro Alltags-/Sparkonto den Stand laut Bank am
      Monatsende eintragen. Weicht er vom Stand in der App ab, wird die Abweichung mit Grund
      festgehalten (Korrektur-Protokoll D.korr). Kontostände und Buchungen werden dabei NICHT
      verändert – die App rechnet weiter mit den Ständen aus Wallet bzw. deinen Eingaben.
   2. «Nicht ausgegebenes Budget verteilen»: Was bei Lebenskosten und Freizeit vom Budget übrig
      blieb, kannst du bewusst dem Notgroschen oder dem Eigenheim im nächsten Monat zuteilen
      (erhöht dort das Budget, mit Rückgängig) – oder bewusst auf dem Konto lassen.
   closeSteps kommt aus einer späteren Datei → beim ersten Zeichnen umhüllt. */
function maAccs(){ return D.accounts.filter(a => !a.archived && a.kind !== 'debt' && (a.main || a.liquid || a.grp === 'sparen' || a.notgroschen || a.zweck)); }
function maRest(pm){ const m = C.m[pm]; if(!m) return 0;
  return sumRp(D.cats.filter(c => !c.archived && ['leben', 'freizeit'].includes(c.group)), c => Math.max(0, subRp(+m.plan?.[c.id] || 0, +C.ist?.[c.id]?.[pm] || 0))); }
function maTargets(){ const out = [];
  const na = D.accounts.find(a => a.notgroschen) || D.accounts.find(a => a.zweck === 'notgroschen'), nc = na && D.cats.find(c => c.acc === na.id && !c.archived);
  if(nc) out.push({k: 'ntg', n: 'Notgroschen', c: nc.id});
  const ea = D.accounts.find(a => a.zweck === 'eigenheim' && !a.archived), ec = ea && D.cats.find(c => c.acc === ea.id && !c.archived);
  if(ec) out.push({k: 'eig', n: 'Eigenheim', c: ec.id});
  return out; }
function maKorrDone(pm){ const k = D.settings.mKonto?.[pm]; return !!k; }
function maKontoDialog(pm){
  const end = mEnd(pm), A = maAccs();
  dialog(`<h3>Kontostand mit Bankauszug vergleichen</h3><p class="small muted">Stand laut Bank am ${dShort(end)} eintragen. Weicht er ab, hältst du den Grund fest. Kontostände und Buchungen bleiben unverändert.</p>
    ${A.map(a => { const v = r2(balAt(a.id, end)); return `<div class="li" style="gap:8px;align-items:center;flex-wrap:wrap"><span class="sp"><b>${esc(a.name)}</b><em class="small muted" style="display:block;font-style:normal">in der App: CHF ${chf(v)}</em></span>
      <input class="in" style="max-width:9em" inputmode="decimal" data-makonto="${a.id}" data-app="${v}" placeholder="${chf(v)}" aria-label="Stand laut Bank ${esc(a.name)}"></div>`; }).join('')}
    <label class="small" style="display:block;margin-top:8px">Grund bei Abweichung<input class="in" id="makgrund" placeholder="z. B. Bankgebühr, Zins, Buchung fehlt in Wallet"></label>
    <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Übernehmen</button></div>`, () => {
    const grund = ($('#makgrund')?.value || '').trim(), rows = [];
    for(const i of document.querySelectorAll('[data-makonto]')){ const s = i.value.trim(); if(!s) continue; const v = parseNum(s); if(isNaN(v)){ toastMsg('Bitte nur Beträge eintragen.'); return false; }
      const app = +i.dataset.app, diff = r2(v - app); rows.push({acc: i.dataset.makonto, bank: v, app, diff}); }
    const off = rows.filter(r => Math.abs(r.diff) >= 0.5);
    if(off.length && !grund){ toastMsg('Bitte den Grund für die Abweichung angeben.'); return false; }
    (D.korr ??= []); for(const r of off) D.korr.push({id: uid(), ym: pm, acc: r.acc, bank: r.bank, app: r.app, diff: r.diff, grund, at: new Date().toISOString()});
    (D.settings.mKonto ??= {})[pm] = {at: todayIso(), n: rows.length, off: off.length};
    save(); toastMsg(off.length ? `${off.length} Abweichung${off.length > 1 ? 'en' : ''} mit Grund festgehalten` : 'Kontostände stimmen'); setTimeout(() => closeDialog(pm), 60);
  });
}
function maRestDialog(pm){
  const rest = maRest(pm), nm = ymAdd(pm, 1), T = maTargets();
  dialog(`<h3>Nicht ausgegebenes Budget ${ymLabel(pm)}</h3><p>Bei Lebenskosten und Freizeit sind <b>CHF ${chf0(rest)}</b> vom Budget übrig geblieben.</p>
    <p class="small muted">Wohin damit? Zuteilen erhöht das Budget der gewählten Spar-Kategorie im ${ymLabel(nm)} um diesen Betrag (Rückgängig möglich).</p>
    <div class="acts" style="flex-wrap:wrap">${T.map(t => `<button class="btn pri" data-marest="${t.k}" data-ym="${pm}">${esc(t.n)}</button>`).join('')}<button class="btn" data-marest="keep" data-ym="${pm}">Auf dem Konto lassen</button><button class="btn ghost" data-dlg="cancel">Später</button></div>`, () => {});
}
document.addEventListener('click', e => { const a = e.target.closest('[data-marest],[data-act="makonto"],[data-act="marest"]'); if(!a || !D) return; e.stopPropagation(); e.preventDefault();
  const pm = a.dataset.ym;
  if(a.dataset.act === 'makonto'){ $('#dlg')?.close(); setTimeout(() => maKontoDialog(pm), 60); return; }
  if(a.dataset.act === 'marest'){ $('#dlg')?.close(); setTimeout(() => maRestDialog(pm), 60); return; }
  const k = a.dataset.marest, rest = maRest(pm), nm = ymAdd(pm, 1), t = maTargets().find(x => x.k === k), snap = JSON.stringify(D);
  if(t && rest > 0){ const p = (D.plan[t.c] ??= {}); p[nm] = fromRp(rp(+p[nm] || 0) + rp(rest)); }
  (D.settings.mRest ??= {})[pm] = {to: k, v: rest, at: todayIso()};
  calc(); save(); if(t) S.undo = {snap, label: `CHF ${chf0(rest)} dem ${t.n} zugeteilt`};
  $('#dlg')?.close(); toastMsg(t ? `CHF ${chf0(rest)} im ${ymLabel(nm)} dem ${t.n} zugeteilt` : 'Bleibt auf dem Konto'); setTimeout(() => closeDialog(pm), 60);
}, true);
render = (prev => function(){
  try{ if(typeof closeSteps === 'function' && !closeSteps._ma){ const o = closeSteps;
    closeSteps = function(pm){ const L = o.apply(this, arguments);
      try{ const kd = D.settings.mKonto?.[pm], rest = maRest(pm), rd = D.settings.mRest?.[pm];
        L.splice(Math.max(0, L.length - 1), 0,
          {k: 'konto', t: 'Kontostand mit Bankauszug vergleichen', ok: !!kd, d: kd ? (kd.off ? `${kd.off} Abweichung${kd.off > 1 ? 'en' : ''} mit Grund festgehalten` : 'Kontostände stimmen mit der Bank überein') : 'Stand laut Bank am Monatsende eintragen', btn: `<button class="btn sm${kd ? ' ghost' : ''}" data-act="makonto" data-ym="${pm}">${kd ? 'Nochmals' : 'Vergleichen'}</button>`},
          {k: 'rest', t: 'Nicht ausgegebenes Budget verteilen', ok: rest < 1 || !!rd, d: rest < 1 ? 'Kein Budget übrig' : rd ? `CHF ${chf0(rd.v)} – ${rd.to === 'keep' ? 'auf dem Konto gelassen' : (maTargets().find(x => x.k === rd.to)?.n || 'zugeteilt')}` : `CHF ${chf0(rest)} übrig bei Lebenskosten und Freizeit`, btn: rest >= 1 && !rd ? `<button class="btn sm" data-act="marest" data-ym="${pm}">Verteilen</button>` : ''}); }catch(e){ console.warn(e); }
      return L; };
    closeSteps._ma = 1; } }catch(e){ console.warn(e); }
  return prev.apply(this, arguments); })(render);
