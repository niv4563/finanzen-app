/* ---------- Belastet heisst belastet (2.13.1) ----------
   Gemeldet am 23.12.2026: «Wie kann es sein, dass das Konto, nachdem es belastet wurde, den gleichen Kontostand zeigt?»
   Ursache: Ein eingetragener Stand galt für alle Buchungen desselben Tages als «schon enthalten», auch für spätere.
   Regel: War eine Datei desselben Kontos nach dem Eintrag schon da und die Buchung fehlte darin, ist sie neu und zählt (an.seen).
   Ohne diesen Beleg entscheidet nicht die App still, sondern der Besitzer: zwei Beträge, einer davon steht im E-Banking (an.offen). */
const KB_TAGE = 3, KB_SPIEL = 10 * 60000;
// an.seen[Kontoschlüssel] = Zeiträume [von, bis], die Dateien nach dem Eintrag wirklich abgedeckt haben. Ausserhalb beweist eine Datei nichts:
// Zuerst eine ältere, dann eine neuere Datei hochladen darf die neueren Zeilen nicht als «dazugekommen» zählen (gefunden bei der Probe mit echten Dateien).
function kbNeu(an, key, d){ const L = key && an?.seen?.[key]; return Array.isArray(L) && L.some(([lo, hi]) => d >= lo && d <= hi); }
function kbSeen(an, key, lo, hi){ const L = [...(Array.isArray(an.seen?.[key]) ? an.seen[key] : []), [lo, hi]].sort((a, b) => a[0].localeCompare(b[0])), O = []; for(const [a, b] of L){ const l = O[O.length - 1]; if(l && a <= dAdd(l[1], 1)){ if(b > l[1]) l[1] = b; } else O.push([a, b]); } (an.seen ??= {})[key] = O.slice(-12); }
// Ende des Zeitraums laut Dateikopf («Datum bis»), sonst die letzte Buchung
const kbBis = txt => { const m = String(txt || '').slice(0, 1500).match(/(?:^|[\r\n])\W*(?:Datum\s+)?bis\W{1,8}(\d{2}\.\d{2}\.\d{4}|\d{4}-\d{2}-\d{2})/i); return m ? (m[1].includes('.') ? m[1].split('.').reverse().join('-') : m[1]) : ''; };
const kbRows = (id, an) => { const S2 = new Set(an?.offen?.ids || []); return S2.size ? D.tx.filter(t => S2.has(t.id) && !(t.d === an.d && !an.ids?.includes(t.id)) && !(an.late && t.id in an.late)) : []; };
const kbSum = (id, L) => r2(L.reduce((s, t) => s + nfEff(t, id), 0));
function kbList(){ return Object.entries(D?.bal || {}).map(([id, an]) => { if(!an?.offen) return null; const a = D.accounts.find(x => x.id === id && !x.archived), L = a ? kbRows(id, an) : [], s = kbSum(id, L); return L.length && Math.abs(s) > .004 ? { id, a, an, L, s } : null; }).filter(Boolean); }
function kbCard(x){ const cur = accCur(x.a), v = +accValRaw(x.a) || 0, hide = (typeof isL3 === 'function' && isL3(x.a) && !l3Vis()) || (!availAccs().includes(x.a) && !l2Vis()), n = x.L.length;
  const z = w => hide ? '' : `${esc(cur)} ${w < 0 ? '−' : ''}${chf(Math.abs(w))}`;
  return `<div class="kbx" data-kb="${esc(x.id)}" style="margin:6px 0 0"><b>${esc(x.a.name)}: Was zeigt dein E-Banking?</b><p class="small muted" style="margin:2px 0 8px">${n} ${n === 1 ? 'Buchung' : 'Buchungen'}${hide ? '' : ` (${x.s < 0 ? '−' : '+'}${chf(Math.abs(x.s))})`} rund um den Tag, an dem du den Stand eingetragen hast.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-act="kbja" data-id="${esc(x.id)}">${z(v)} <span class="muted">schon enthalten</span></button><button type="button" class="btn sm" data-act="isacount" data-kbid="${esc(x.id)}">${z(r2(v + x.s))} <span class="muted">noch nicht enthalten</span></button><button type="button" class="btn sm ghost" data-act="kbandere" data-id="${esc(x.id)}">Anderer Betrag</button></div></div>`; }
fiApply = (prev => function(P, X){ const ft = S.auto ? +S.auFileT || 0 : 0, r = prev.apply(this, arguments);
  try{ let w = 0; const inc = ISA.inc || [];
    for(const x of inc){ const an = D.bal?.[x.acc]; if(!an?.ok) continue; if(ft && ft <= Date.parse(an.at) + KB_SPIEL) continue;   // Datei älter als der Stand: alles darin ist schon enthalten
      const nah = D.tx.filter(t => x.ids.includes(t.id) && t.d >= dAdd(an.d, -KB_TAGE)); if(!nah.length || Math.abs(kbSum(x.acc, nah)) < .005) continue;
      an.offen = { ids: [...new Set([...kbRows(x.acc, an).map(t => t.id), ...nah.map(t => t.id)])] }; const S2 = new Set(nah.map(t => t.id)); x.ids = x.ids.filter(i => !S2.has(i)); x.n = x.ids.length; x.sum = kbSum(x.acc, D.tx.filter(t => x.ids.includes(t.id))); w = 1; }
    ISA.inc = inc.filter(x => x.n);
    if(ft && !X.unsure) for(const a of P.accs){ const id = X.perAcc[a.key]?.acc, an = id && D.bal?.[id]; if(!an?.ok || !a.list.length || !(ft >= Date.parse(an.at) - KB_SPIEL)) continue; const T = a.list.map(q => q.d).sort(), hd = [new Date(ft)].map(n => `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`)[0], b = S.auBis?.[a.key] || ''; let hi = T[T.length - 1]; if(b > hi) hi = b < hd ? b : hd; kbSeen(an, a.key, T[0], hi < T[T.length - 1] ? T[T.length - 1] : hi); w = 1; }
    if(w){ calc(); save(); } }catch(e){ console.warn('kb', e); }
  return r; })(fiApply);
fiDone = (prev => function(){ const r = prev.apply(this, arguments); setTimeout(() => { try{ const L = kbList(), acts = $('#dlgbody .acts'); if(L.length && acts && $('#dlg')?.open && !$('#dlgbody .kbx')) acts.insertAdjacentHTML('beforebegin', `<div class="card" style="margin:10px 0 0;padding:10px 12px">${L.map(kbCard).join('')}</div>`); }catch(e){ console.warn('kb', e); } }, 100); return r; })(fiDone);
// Vor 2.13.1 still als enthalten gezählt: einmal nachfragen, nur bei frischen Ständen
function kbAlt(){ if(D.settings.kbAlt) return; D.settings.kbAlt = 1; for(const [id, an] of Object.entries(D.bal || {})){ if(!an?.ok || an.offen || an.full || an.seen || !Array.isArray(an.ids) || keDay(an) !== an.d || an.d < dAdd(todayIso(), -KB_TAGE)) continue;
    const S2 = new Set(an.ids), L = D.tx.filter(t => t.fi && t.imp && !t.gg && t.d === an.d && (t.bacc || t.acc) === id && S2.has(t.id)); if(L.length) an.offen = { ids: L.map(t => t.id) }; } save(); }
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && D.tx.length){ kbAlt(); if(['start', 'konten', 'buchungen'].includes(S.view) && !$('#kboffen')){ const L = kbList(); if(L.length) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="hint" id="kboffen" role="status">${L.map(kbCard).join('')}</div>`); } } }catch(e){ console.warn('kb', e); }
  return r; })(render);
addEventListener('click', e => { const b = e.target.closest?.('[data-act="kbja"],[data-act="isacount"][data-kbid],[data-act="kbandere"]'); if(!b || !D || S.locked) return; e.preventDefault(); e.stopImmediatePropagation();
  const id = b.dataset.kbid || b.dataset.id, x = kbList().find(q => q.id === id); if(!x) return;
  if(b.dataset.act === 'kbandere'){ if($('#dlg')?.open) $('#dlg').close(); setTimeout(() => balDialog(id), 60); return; }
  if(b.dataset.act === 'isacount'){ const S2 = new Set(x.L.map(t => t.id)); x.an.ids = (x.an.ids || []).filter(i => !S2.has(i)); nfCount(x.an, id, x.L.filter(t => t.d < x.an.d)); }
  delete x.an.offen; try{ if(typeof _atC === 'object') _atC.clear(); }catch(q){} calc(); save(); const box = b.closest('.kbx'), im = !!b.closest('#dlg'); if(im && box) box.innerHTML = '<p class="small pos" style="margin:0">Kontostand stimmt ✓</p>'; render(); if(!im) toastMsg('Kontostand stimmt ✓'); }, true);
/* ---------- Kontostand mit Datum und Uhrzeit ----------
   Wunsch des Besitzers (23.12.2026). an.z = Uhrzeit des Stands, an.at = derselbe Zeitpunkt. Buchungen mit Uhrzeit liegen genau davor oder danach;
   ohne Uhrzeit (PostFinance, Karte) am selben Tag: gelten als enthalten, bis der Besitzer im Hinweis #kboffen entscheidet. 23:59 = Ende des Tages. */
const KB = { z: null };
function kbJetzt(){ const n = new Date(); return String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); }
function kbZeit(an){ if(an.z) return an.z; const n = new Date(an.at || NaN); return isNaN(n) || keDay(an) !== an.d ? '' : String(n.getHours()).padStart(2, '0') + ':' + String(n.getMinutes()).padStart(2, '0'); }
const kbTag = (id, d) => D.tx.filter(t => t.d === d && !t.planned && !t.vorm && nfEff(t, id)), kbNach = (id, d, z) => z ? kbTag(id, d).filter(t => t.tm && t.tm.slice(0, 5) > z) : [];
const kbFeldZ = () => KB.z ?? ($('#dlg')?.open ? $('#dlgbody [data-ksz]')?.value : '') ?? '';
ksCalcAt = (prev => function(a, d){ return r2(prev.apply(this, arguments) - kbSum(a.id, kbNach(a.id, d, kbFeldZ()))); })(ksCalcAt);
ksApply = (prev => function(id, v, d, z){ const alt = KB.z; if(z !== undefined) KB.z = z; try{ const zz = kbFeldZ(), r = prev.call(this, id, v, d); if(!r || !/^\d\d:\d\d$/.test(zz)) return r;
    const an = r.anchor, jetzt = kbJetzt(), nach = new Set(kbNach(id, d, zz).map(t => t.id)); an.ids = an.ids.filter(i => !nach.has(i)); an.z = zz; if(d !== todayIso() || zz < jetzt) an.at = new Date(d + 'T' + zz + ':00').toISOString();
    const eben = d === todayIso() && Math.abs(new Date(d + 'T' + zz) - Date.now()) < 5 * 60000, offen = eben || zz === '23:59' ? [] : kbTag(id, d).filter(t => !t.tm); if(offen.length) an.offen = { ids: offen.map(t => t.id) }; return r; } finally { KB.z = alt; } })(ksApply);
balDialog = (prev => function(id){ const r = prev.apply(this, arguments); try{ const f = $('#bd2'), an = D.bal?.[id]; if(f && !$('#bz2')){ f.max = todayIso(); f.setAttribute('data-ksd', ''); f.closest('label').insertAdjacentHTML('afterend', `<label class="f">Uhrzeit<input id="bz2" type="time" data-ksz value="${kbJetzt()}"></label>${an?.ok ? `<p class="small muted" id="bzalt">Zuletzt eingetragen: Stand vom ${esc(nbD(an.d))}${kbZeit(an) ? ', ' + kbZeit(an) + ' Uhr' : ''}</p>` : ''}`); } }catch(e){ console.warn('kb', e); } return r; })(balDialog);
document.addEventListener('change', e => { const f = e.target; if(f.matches?.('#dlgbody [data-ksd]')){ const z = $('#dlgbody [data-ksz]'); if(z) z.value = f.value && f.value < todayIso() ? '23:59' : kbJetzt(); } if(f.matches?.('#dlgbody [data-ksd],#dlgbody [data-ksz]')) $('#bv2')?.dispatchEvent(new Event('input', { bubbles: true })); });
addEventListener('click', e => { if(!e.target.closest?.('#dlg [data-dlg="ok"]')) return; const z = $('#dlgbody [data-ksz]'), d = $('#dlgbody [data-ksd]'); if(!z) return;
  if((d?.value || todayIso()) + 'T' + (z.value || '00:00') > todayIso() + 'T' + kbJetzt()){ e.preventDefault(); e.stopImmediatePropagation(); z.focus(); toastMsg('Datum und Uhrzeit liegen in der Zukunft.'); return; }
  KB.z = z.value; setTimeout(() => { KB.z = null; }, 0); }, true);
