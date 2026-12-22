/* ---------- Kontostand: einmal fragen, danach nie mehr (2.4.0) ----------
   Fehler (vom Besitzer am 22.12.2026 gemeldet): Der eingetragene Kontostand stimmte nach dem nächsten Hochladen nicht mehr.
   Ursache: Seit 2.1.3 zählte JEDE neu hochgeladene Buchung, auch solche von vor dem Eintrag. Der Stand aus dem E-Banking
   enthält sie aber schon – sie wurden doppelt abgezogen. (Dass Buchungen vorher «nie» zählten, lag in Wirklichkeit am
   Wallet-Abgleich, der den Stand laufend auf heute setzte; siehe 98standschutz.js.)
   Regel: Ein eingetragener Stand (D.bal[id].ok) enthält alles bis zum Zeitpunkt des Eintrags. Danach zählt jede Buchung.
   Die App fragt beim Öffnen einmal nach allen Konten, für die noch kein Stand eingetragen ist, und danach nicht mehr. */
const keDay = an => { const d = new Date(an.at || NaN); return isNaN(d) ? an.d : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// Buchungen vom Stichtag selbst: enthalten, solange noch derselbe Tag ist (oder der Stand für einen früheren Tag eingetragen wurde).
// Kommt die Datei erst an einem späteren Tag, zählen neue Buchungen des Stichtags.
function keHas(an, d){ if(!an?.ok || !Array.isArray(an.ids)) return false; if(d < an.d) return true; if(d !== an.d) return false; if(keDay(an) > an.d) return true;
  if(an.full) return false;                                 // der Stand kam mit einer Bankdatei: deren Buchungen sind bekannt, jede weitere ist neu
  return keDay(an) === todayIso(); }
abMissing = function(){ return activeAccs().filter(a => { if(a.archived) return false; const an = D.bal?.[a.id]; if(an && (an.ok || an.src === 'datei')) return false;
  if(typeof isL3 === 'function' && isL3(a) && !l3Vis()) return false; return !!an || D.tx.some(t => txEffect(t, a.id)); }); };
abDialog = function(){
  const open = abMissing(), more = activeAccs().filter(a => !a.archived && !open.includes(a) && (D.bal?.[a.id] || D.tx.some(t => txEffect(t, a.id))) && !(typeof isL3 === 'function' && isL3(a) && !l3Vis())), accs = [...open, ...more];
  const row = a => { const cur = accCur(a), an = D.bal?.[a.id], hide = typeof availAccs === 'function' && !availAccs().includes(a) && !l2Vis();
    return `<div class="li keli"><div class="sp"><b>${esc(a.name)}</b><div class="small muted">${open.includes(a) ? 'App rechnet' : an?.src === 'datei' ? '✓ aus der Bankdatei' : '✓ eingetragen'}: ${hide ? '•••••' : `${esc(cur)} ${chf(accValRaw(a))}`}${hide || !open.includes(a) ? '' : ` <button type="button" class="btn sm ghost" data-keok="${esc(a.id)}">stimmt</button>`}</div></div>
      <input class="in" inputmode="decimal" id="ab_${esc(a.id)}" placeholder="${esc(cur)}" aria-label="Kontostand ${esc(a.name)} in ${esc(cur)}">${accGrp(a) === 'karte' || a.kind === 'debt' ? sgnSel(a.id, (+accValRaw(a) || -1) < 0) : ''}</div>`; };
  dialog(`<h3>Wie viel ist jetzt auf deinen Konten?</h3>
    <p class="small muted" style="margin-top:-6px">Trag ein, was dein E-Banking <b>jetzt</b> zeigt (Bargeld gezählt). <b>Nur dieses eine Mal</b> – danach rechnet die App mit jeder Buchung selbst weiter.</p>
    <div class="list">${open.map(row).join('') || '<p class="small">✓ Alle Kontostände sind eingetragen.</p>'}</div>
    ${more.length ? `<details style="margin-top:10px"${open.length ? '' : ' open'}><summary class="small">Schon eingetragene Stände korrigieren (${more.length})</summary><div class="list">${more.map(row).join('')}</div></details>` : ''}
    <details class="small" style="margin-top:8px"><summary>Der Stand ist von einem anderen Tag</summary><label class="f">Stand am Ende von<input id="abd" type="date" value="${todayIso()}" max="${todayIso()}"></label></details>
    <p class="small">Stimmen auch die Buchungen nicht? <button type="button" class="btn sm ghost" data-act="nbopen">Sauber neu aufbauen</button></p>
    <div class="acts"><button class="btn" data-dlg="cancel">Später</button><button class="btn pri" data-dlg="ok">Speichern</button></div>`,
  k => { if(k !== 'ok') return; const d = val('abd') || todayIso(), W = []; let bad = null;
    for(const a of accs){ const el = document.getElementById('ab_' + a.id); if(!el || !el.value.trim()) continue; const v = sgnVal(a.id, parseNum(el.value)); if(isNaN(v)){ el.style.borderColor = 'var(--bad)'; bad ??= el; } else W.push([a.id, v]); }
    if(bad){ bad.focus(); toastMsg('Bitte einen gültigen Betrag eintragen.'); return false; }
    if(!W.length){ toastMsg('Bitte mindestens einen Kontostand eintragen.'); return false; }
    S.undo = { snap: JSON.stringify(D), label: 'Kontostände' }; for(const [id, v] of W) ksApply(id, v, d);
    try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){} calc(); save(); const left = abMissing().length;
    setTimeout(() => { render(); toastMsg(W.length + (W.length > 1 ? ' Kontostände' : ' Kontostand') + ' übernommen.' + (left ? ` Bei ${left} ${left > 1 ? 'Konten' : 'Konto'} fehlt er noch.` : ' Die App rechnet ab jetzt selbst weiter.')); }, 50); }); };
document.addEventListener('click', e => { const b = e.target.closest?.('[data-keok]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation();
  const a = D.accounts.find(x => x.id === b.dataset.keok), el = document.getElementById('ab_' + b.dataset.keok); if(a && el){ const v = +accValRaw(a) || 0, s = document.querySelector(`#dlgbody [data-sgn="${CSS.escape(a.id)}"]`); el.value = chf(s ? Math.abs(v) : v); if(s) s.value = v < 0 ? '-' : '+'; } }, true);
// Beim Öffnen der App von selbst fragen – einmal pro Start, nur solange etwas fehlt
var KE = { asked: false, t: 0 };
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && !KE.asked && !KE.t && D.accounts.length){ KE.t = setTimeout(function go(){ KE.t = 0; if(KE.asked || !D || S.locked) return;
      if($('#dlg')?.open || (D.walletApi?.token && !D.settings.wlCutAsked)){ KE.t = setTimeout(go, 1500); return; }        // zuerst die Frage «Wallet trennen»
      KE.asked = true; if(S.view === 'start' && !S.abLater && abMissing().length) abDialog(); }, 700); } }catch(e){ console.warn('ke', e); }
  return r; })(render);
// Beim Hochladen nicht mehr nach dem Stand fragen, wenn er eingetragen ist
bkUpDialog = (prev => function(){ const r = prev.apply(this, arguments);
  try{ const upd = () => { const ok = !!D.bal?.[$('#bkacc')?.value]?.ok, l = $('#bkbal')?.closest('label'); if(!l) return; l.style.display = ok ? 'none' : ''; if(ok) $('#bkbal').value = '';
      const p = l.nextElementSibling; if(p?.matches('p')) p.style.display = ok ? 'none' : ''; };
    $('#bkacc')?.addEventListener('change', upd); $('#bkfile')?.addEventListener('change', () => setTimeout(upd, 400)); upd(); }catch(e){ console.warn('ke', e); }
  return r; })(bkUpDialog);
// «Nicht enthalten – doch einrechnen» im Abschluss
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="isacount"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation();
  const x = (S._isaInc || []).find(q => q.acc === b.dataset.acc), an = x && D.bal?.[x.acc]; if(!an) return; const L = D.tx.filter(t => x.ids.includes(t.id)), ids = new Set(x.ids);
  an.ids = (an.ids || []).filter(i => !ids.has(i)); nfCount(an, x.acc, L.filter(t => t.d < an.d)); S._isaInc = S._isaInc.filter(q => q !== x); calc(); save();
  b.closest('p').innerHTML = `<span class="pos">Eingerechnet ✓ Kontostand ${esc(accName(x.acc))}: ${chf(accValRaw(D.accounts.find(a => a.id === x.acc)))}</span>`; }, true);
// Von Hand mit Datum vor dem eingetragenen Stand: nur der Besitzer weiss, ob sie schon abgezogen war
function keAsk(x){ if($('#dlg')?.open || !D.tx.includes(x)) return; const A = nfAccs(x).filter(id => { const an = D.bal?.[id]; return an?.ok && an.late && x.id in an.late; }); if(!A.length) return; const an = D.bal[A[0]];
  dialog(`<h3>War diese Zahlung schon abgezogen?</h3><p class="small">Sie ist vom ${esc(dShort(x.d))}. Den Kontostand von <b>${esc(A.map(accName).join(' und '))}</b> hast du erst am ${esc(dShort(an.d))} eingetragen.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Nein, jetzt einrechnen</button><button class="btn pri" data-dlg="ok">Ja, war schon enthalten</button></div>`,
  k => { if(k !== 'ok') return; for(const id of A) nfUncount(D.bal[id], [x.id]); calc(); save(); setTimeout(() => { render(); toastMsg('Kontostand bleibt unverändert.'); }, 30); }); }
