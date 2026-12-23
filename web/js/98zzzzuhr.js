/* ---------- Uhrzeit bei Buchungen (2.14.0) ----------
   Wunsch des Besitzers (23.12.2026): «Bei Buchungen muss die Zeit auch stimmen.»
   Geprüft mit echten Dateien: nur Revolut liefert eine echte Uhrzeit. PostFinance, UBS und Karte liefern den Tag, der Wallet-Export meist nur 01:00/02:00 als Platzhalter.
   • Von Hand: die Uhrzeit ist vorgeschlagen und änderbar. Ersetzt später die Bankzeile den Eintrag, bleibt sie (fiApply).
   • Bankbuchung ohne Zeit: ergänzbar (t.tmU = selbst gesetzt). Die Zeit der Bank ist fest. Erfunden wird nie eine.
   • Am Tag des eingetragenen Kontostands entscheidet die Uhrzeit, ob die Buchung darin enthalten ist. */
var UZ = { v: '', neu: false, hand: false };
const uzBank = t => !!(t?.tm && t.imp && !t.tmU), uzTxt = t => t?.tm ? t.tm.slice(0, 5) : '';
function uzStand(t){ let e = 0; for(const id of new Set(t.imp ? [t.bacc || t.acc, t.toAcc] : nfAccs(t))){ const an = id && D.bal?.[id]; if(!an || !Array.isArray(an.ids) || t.d !== an.d || !t.tm) continue; const z = kbZeit(an); if(!z) continue;
    const drin = an.ids.includes(t.id), soll = uzTxt(t) <= z; if(an.offen){ an.offen.ids = an.offen.ids.filter(i => i !== t.id); if(!an.offen.ids.length) delete an.offen; } if(soll && !drin){ an.ids.push(t.id); e = 1; } if(!soll && drin){ an.ids = an.ids.filter(i => i !== t.id); e = 1; } } return e; }
txDialog = (prev => function(t, preset = {}, onDone){
  const neu = !t, r = prev.call(this, t, preset, x => { onDone?.(x); if(!x || x.planned || x.vorm || uzBank(x) || !UZ.da) return; const v = UZ.v, alt = uzTxt(x); if(v === alt) return;
    if(v){ x.tm = v + ':00'; if(x.imp) x.tmU = 1; } else { delete x.tm; delete x.tmU; } if(UZ.hand && uzStand(x)) setTimeout(() => toastMsg('Uhrzeit berücksichtigt, der Kontostand ist angepasst.'), 400); calc(); save(); });
  try{ UZ = { v: uzTxt(t), neu, hand: false, da: false }; const f = $('#fd'), l = f?.closest('label'); if(!l || t?.planned || t?.vorm) return r; const fest = uzBank(t); if(neu && f.value === todayIso()) UZ.v = kbJetzt(); UZ.da = true;
    l.insertAdjacentHTML('afterend', `<label class="f uzl">Uhrzeit<input id="ftm" type="time" value="${UZ.v}" ${fest ? 'disabled' : ''}>${fest ? '<span class="small muted">von der Bank</span>' : t?.imp && !t.tm ? '<span class="small muted">Die Bank liefert nur den Tag. Du kannst die Uhrzeit ergänzen.</span>' : ''}</label>`);
    $('#ftm').addEventListener('input', e => { UZ.v = e.target.value; UZ.hand = true; }); f.addEventListener('change', () => { if(!neu || UZ.hand) return; UZ.v = $('#ftm').value = f.value === todayIso() ? kbJetzt() : ''; }); }catch(e){ console.warn('uz', e); }
  return r; })(txDialog);
fiApply = (prev => function(){ const n = (D.txArchiv || []).length, r = prev.apply(this, arguments);
  try{ const A = (D.txArchiv || []).slice(n).filter(o => o.tm && o.archWhy === 'ersetzt-durch-bank'); if(A.length){ const by = new Map(D.tx.map(t => [t.id, t])); let e = 0; for(const o of A){ const t = by.get(o.dupOf); if(t && !t.tm && t.d === o.d){ t.tm = o.tm; t.tmU = 1; e = 1; } } if(e){ calc(); save(); } } }catch(e){ console.warn('uz', e); } return r; })(fiApply);
stShow = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(!D || S.locked) return r; const R = [...document.querySelectorAll('#main .wrow[data-id]:not([data-uz])')]; if(!R.length) return r; const by = new Map(D.tx.map(t => [t.id, t]));
    for(const el of R){ el.dataset.uz = 1; const t = by.get(el.dataset.id), z = uzTxt(t), m = el.querySelector('.wmid'); if(!z || !m) continue; const u = m.querySelector(':scope > span:last-of-type'); if(u && u.textContent.trim()) u.insertAdjacentHTML('beforeend', `<i class="uhr num"> · ${z} Uhr</i>`); else m.insertAdjacentHTML('beforeend', `<span class="uhr num">${z} Uhr</span>`); } }catch(e){ console.warn('uz', e); } return r; })(stShow);
