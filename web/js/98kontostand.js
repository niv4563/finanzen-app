/* ---------- Kontostand anpassen (2.00) ----------
   Bisher zeigte der Dialog «Kontostand» den zuletzt eingetragenen Stand, nicht den Stand, den die App heute rechnet.
   Neu:
   – Der Dialog zeigt «Die App rechnet heute: CHF …» und schlägt diesen Wert vor.
   – Du trägst den richtigen Stand ein (Datum wählbar). Die App
       1. setzt den Stand als Bezugspunkt (wie bisher; neue Buchungen danach werden genau ein- bzw. abgezogen) und
       2. passt den Anfangsstand des Kontos um die Differenz an, damit auch «Startwert + alle Buchungen» stimmt
          (Verlauf, Monatsabschlüsse und Konten ohne Bezugspunkt rechnen damit gleich).
   – Jede Anpassung wird mit altem und neuem Wert gespeichert (D.balLog), damit sie nachvollziehbar bleibt.
   – Fehler behoben: Ein Stand galt bisher für den ganzen Tag. Wer heute den Stand eintrug und danach am selben Tag
     noch etwas buchte, dem zog die App diese Buchung nicht ab. Jetzt merkt sich der Stand, welche Buchungen des Tages
     schon enthalten sind (D.bal[id].ids); spätere Buchungen desselben Tages zählen dazu.
   Es werden keine Buchungen verändert oder gelöscht. */
var KS = { id: null };
function ksCalcAt(a, d){                                  // was die App am Tag d für das Konto rechnet (ohne neue Angabe)
  const today = todayIso(); if(d >= today) return +accValRaw(a) || 0;
  try{ const M = kvDaily([a], d, d); const v = M.get(d); if(v != null) return v / (kvRate(a) || 1); }catch(e){}
  return +accValRaw(a) || 0; }
function ksAnchor(id, d, v){ return { d, v, ok: 1, at: new Date().toISOString(), ids: D.tx.filter(t => t.d === d).map(t => t.id) }; }
// Buchungen am Stichtag, die beim Eintragen noch nicht da waren, zählen dazu (äusserste Schicht, beim ersten Zeichnen gesetzt)
function ksWrapBank(prev){ return function(accId){ const b = prev.apply(this, arguments), an = D?.bal?.[accId];
  if(!b || !an || !Array.isArray(an.ids) || an.src === 'wallet' || an.d > todayIso()) return b; const known = new Set(an.ids); let v = b.v, n = 0;
  for(const t of txKonto(accId)){ if(t.d !== an.d || known.has(t.id)) continue;
    if(t.imp){ if((t.bacc || t.acc) === accId){ v += +t.sa || 0; n++; } }
    else if(!t.wpush && !t.planned){ const e = txEffect(t, accId); if(e){ v += e; n++; } } }
  return n ? { ...b, v: r2(v), since: (b.since || 0) + n } : b; }; }
render = (prev => function(){ if(!KS.wrapped && typeof bankBalance === 'function'){ KS.wrapped = true; bankBalance = ksWrapBank(bankBalance); } return prev.apply(this, arguments); })(render);
function ksApply(id, v, d){
  const a = D.accounts.find(x => x.id === id); if(!a || !isFinite(v)) return null;
  const before = ksCalcAt(a, d), diff = Math.round((v - before) * 100) / 100, startAlt = +a.start || 0;
  (D.bal ??= {})[id] = ksAnchor(id, d, v);                         // Bezugspunkt: gilt genau, Buchungen danach zählen dazu
  if(diff) a.start = Math.round((startAlt + diff) * 100) / 100;
  (D.balLog ||= []).push({ id, d, at: new Date().toISOString(), alt: Math.round(before * 100) / 100, neu: v, diff, startAlt, startNeu: +a.start || 0 });
  if(D.balLog.length > 200) D.balLog.splice(0, D.balLog.length - 200);
  return { a, before, diff, startAlt, anchor: D.bal[id] }; }
balDialog = (prev => function(id){ KS.id = id; prev.apply(this, arguments);
  try{ const a = D.accounts.find(x => x.id === id); if(!a) return; const now = +accValRaw(a) || 0, cur = accCur(a), inp = $('#bv2'); if(!inp) return;
    inp.value = chf(now); inp.setAttribute('data-ks', '1');
    const h = $('#dlgbody h3'); if(h) h.textContent = a.name + ' – Kontostand anpassen';
    const note = $('#dlgbody p.small.muted'); if(note) note.innerHTML = `Die App rechnet heute: <b>${cur} ${chf(now)}</b>. Stimmt das nicht, trag den Stand ein, den deine Bank zeigt (Schulden mit Minus). Der Anfangsstand des Kontos wird um die Differenz angepasst, Buchungen bleiben unverändert.`;
    inp.closest('label')?.insertAdjacentHTML('afterend', '<p class="small" id="ksdiff" style="margin:-4px 0 8px"></p>');
    const upd = () => { const v = parseNum(inp.value), d = $('#bd2')?.value || todayIso(), base = ksCalcAt(a, d), x = $('#ksdiff'); if(!x) return;
      x.innerHTML = isNaN(v) || inp.value.trim() === '' ? '' : Math.abs(v - base) < 0.005 ? '<span class="muted">Keine Änderung.</span>' : `Differenz <b class="${v - base >= 0 ? 'pos' : 'neg'}">${v - base >= 0 ? '+' : '−'}${chf(Math.abs(v - base))}</b> – so viel wird der Anfangsstand angepasst.`; };
    inp.addEventListener('input', upd); $('#bd2')?.addEventListener('change', upd); upd();
  }catch(e){ console.warn('ks', e); } })(balDialog);
// Speichern abfangen: eigene Rechnung vor der bisherigen (die danach denselben Bezugspunkt setzt)
document.addEventListener('click', e => { const ok = e.target.closest('#dlg [data-dlg="ok"]'); if(!ok || !D || !KS.id || !$('#bv2[data-ks]')) return;
  const raw = $('#bv2').value, v = parseNum(raw), d = $('#bd2')?.value || todayIso(); if(isNaN(v) || raw.trim() === '') return;
  const id = KS.id, r = ksApply(id, v, d); KS.id = null;
  if(r) setTimeout(() => { try{ D.bal[id] = r.anchor; calc(); save(); render(); }catch(err){}
    toastMsg(r.diff ? `${r.a.name}: Stand ${chf(v)} (vorher ${chf(r.before)}). Anfangsstand um ${r.diff > 0 ? '+' : '−'}${chf(Math.abs(r.diff))} angepasst.` : `${r.a.name}: Stand bestätigt, keine Änderung.`); }, 30);
}, true);
