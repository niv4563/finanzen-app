/* ---------- Geprüfte Monate (2.6.0) ----------
   Stimmt der Kontostand am Monatsende mit der Bank überein, gilt der Monat für dieses Konto als geprüft: D.zu[konto][monat] =
   {at, v: Stand laut Bank, n: Anzahl Buchungen, sum: Summe in Rappen, days: {Tag: Rappen}}. Ändert danach irgendetwas eine Buchung
   in diesem Monat – von Hand, beim Hochladen, durch Wallet oder durch einen Programmfehler –, merkt es die App sofort, sagt welcher
   Tag betroffen ist und bietet «Rückgängig» an. Kategorie, Notiz und Labels bleiben frei änderbar: Sie ändern den Stand nicht. */
var ZG = { sig: null, bad: [], ok: null };
function zgPrint(want){                                              // want: Set «konto|monat» → Fingerabdruck
  const out = {}; for(const k of want) out[k] = { n: 0, sum: 0, days: {} }; const accs = new Set([...want].map(k => k.split('|')[0])), yms = new Set([...want].map(k => k.split('|')[1]));
  for(const t of D.tx){ if(!t.d || t.planned || t.vorm || t.pend || !yms.has(t.d.slice(0, 7))) continue;
    for(const a of new Set([t.bacc || t.acc, t.imp ? null : t.toAcc])){ if(!a || !accs.has(a)) continue; const o = out[a + '|' + t.d.slice(0, 7)]; if(!o) continue;
      // Fremdwährung ohne Originalbetrag schwankt mit dem Kurs: nur zählen
      const cur = fxCurOf(a), e = cur === 'CHF' || (t.ocur === cur && isFinite(t.oa)) ? Math.round(nfEff(t, a) * 100) : txEffect(t, a) ? null : 0; if(e === 0) continue;
      if(!t.sp) o.n++; if(e == null) continue; o.sum += e; const d = t.d.slice(8); o.days[d] = (o.days[d] || 0) + e; } }
  return out; }
function zgSet(acc, ym, v){ (D.zu ??= {}); (D.zu[acc] ??= {})[ym] = { at: new Date().toISOString(), v, ...zgPrint(new Set([acc + '|' + ym]))[acc + '|' + ym] }; ZG.sig = null; }
function zgDrop(acc, ym){ if(D.zu?.[acc]){ delete D.zu[acc][ym]; if(!Object.keys(D.zu[acc]).length) delete D.zu[acc]; } ZG.sig = null; }
function zgCheck(){
  if(!D?.zu) return []; const want = new Set(); for(const a in D.zu) if(ggAcc(a)) for(const ym in D.zu[a]) want.add(a + '|' + ym); if(!want.size) return [];
  const now = zgPrint(want), bad = []; for(const k of want){ const [acc, ym] = k.split('|'), z = D.zu[acc][ym], p = now[k]; const days = [...new Set([...Object.keys(z.days || {}), ...Object.keys(p.days)])].filter(d => (z.days?.[d] || 0) !== (p.days[d] || 0)).sort();
    if(p.n !== z.n || p.sum !== z.sum || days.length) bad.push({ acc, ym, dn: p.n - z.n, diff: (p.sum - z.sum) / 100, days }); }
  return bad; }
const zgKey = L => L.map(b => [b.acc, b.ym, b.dn, b.diff, b.days].join('|')).join(';');
const zgText = b => `${accName(b.acc)}, ${ymLabel(b.ym)}: ${Math.abs(b.diff) >= 0.005 ? `${b.diff > 0 ? '+' : '−'}${chf(Math.abs(b.diff))}` : 'gleiche Summe'}${b.dn ? `, ${Math.abs(b.dn)} Buchung${Math.abs(b.dn) === 1 ? '' : 'en'} ${b.dn > 0 ? 'mehr' : 'weniger'}` : ''}${b.days.length ? ` (am ${b.days.map(d => +d + '.').slice(0, 5).join(', ')}${b.days.length > 5 ? ' …' : ''})` : ''}`;
function zgDialog(){ const L = zgCheck(); if(!L.length) return; const u = S.undo && S.undo !== ZG.ok ? S.undo : null;      // nur anbieten, was nach der letzten sauberen Prüfung geschah
  dialog(`<h3>Geprüfter Monat geändert</h3><p class="small">Dieser Monat stimmte mit der Bank überein. Seither hat sich etwas geändert:</p>
    <div class="list">${L.map(b => `<div class="li small">${esc(zgText(b))}</div>`).join('')}</div>
    <p class="small muted">Gewollt? Dann «So übernehmen». Sonst ${u ? 'rückgängig machen' : 'die betroffenen Buchungen an diesen Tagen ansehen und berichtigen'}.</p>
    <div class="acts">${u ? `<button class="btn" data-dlg="undo">${esc(u.label || 'Änderung')} rückgängig</button>` : '<button class="btn" data-dlg="cancel">Später</button>'}<button class="btn pri" data-dlg="ok">So übernehmen</button></div>`,
  k => { if(k === 'undo' && u && S.undo === u){ D = JSON.parse(S.undo.snap); S.undo = null; TXI = null; toastMsg('Alles wie vorher.'); } else if(k === 'ok') for(const b of L) zgSet(b.acc, b.ym, r2(D.zu[b.acc][b.ym].v + b.diff)); ZG.sig = null; setTimeout(() => { calc(); save(); render(); }, 30); }); }
function zgHint(){ try{ if(!D || S.locked || !D.zu) return; const sig = D.tx.length + '|' + (D.savedAt || '') + '|' + (ZG.sig === null ? 'neu' : ''); if(ZG.sig !== sig || !ZG.sig){ ZG.bad = zgCheck(); ZG.sig = D.tx.length + '|' + (D.savedAt || '') + '|'; }
    if(!ZG.bad.length) ZG.ok = S.undo; $('#zghint')?.remove(); if(ZG.bad.length) $('#main')?.insertAdjacentHTML('afterbegin', `<div class="hint row" id="zghint" style="flex-wrap:wrap;gap:8px"><span class="sp"><b>Geprüfter Monat geändert:</b> ${esc(zgText(ZG.bad[0]))}${ZG.bad.length > 1 ? ` und ${ZG.bad.length - 1} weitere` : ''}</span><button class="btn sm pri" data-act="zgopen">Ansehen</button></div>`); }catch(e){ console.warn('zg', e); } }
render = (prev => function(){ const r = prev.apply(this, arguments); queueMicrotask(zgHint); return r; })(render);
document.addEventListener('click', e => { if(!D || !e.target.closest?.('[data-act="zgopen"]')) return; e.preventDefault(); e.stopPropagation(); if($('#dlg')?.open) $('#dlg').close(); setTimeout(zgDialog, 30); }, true);
// Buchung von Hand geändert, gelöscht oder neu erfasst: gleich nachfragen, mit «Rückgängig»
window.addEventListener('click', e => { if(!e.target.closest?.('#dlg [data-dlg="ok"],#dlg [data-dlg="del"]') || !$('#fa') || !D?.zu) return;
  const snap = JSON.stringify(D), old = zgKey(zgCheck()); setTimeout(() => { if(!D) return; const L = zgCheck(); if(!L.length || zgKey(L) === old) return; S.undo = { snap, label: 'Buchung' };
    // Kommt noch eine andere Frage («War diese Zahlung schon abgezogen?»), zuerst diese beantworten lassen
    const g = $('#dlg'); if(g?.open) g.addEventListener('close', () => setTimeout(() => { if(!g.open) zgDialog(); }, 200), { once: true }); else zgDialog(); }, 160); }, true);

/* Vor jedem Hochladen und vor dem Neuaufbau: verschlüsselte Sicherung des bisherigen Stands (nur Handy) */
const sichVor = why => { try{ if(NATIVE && D && !S.locked) snapWrite(why).catch(e => console.warn('sich', e)); }catch(e){ console.warn('sich', e); } };
fiApply = (prev => function(){ if(!S._inNb) sichVor('vor-hochladen'); return prev.apply(this, arguments); })(fiApply);
nbRun = (prev => function(){ sichVor('vor-neuaufbau'); S._inNb = 1; try{ return prev.apply(this, arguments); } finally { S._inNb = 0; } })(nbRun);
// ZIP-Dateien der Bank zuerst auspacken
bkUpRun = (prev => { const f = async function(files, ...a){ return prev.call(this, await zipOpen(files), ...a); }; f._alt = prev._alt; return f; })(bkUpRun);
bkImportFiles = (prev => { const f = async function(files, ...a){ return prev.call(this, await zipOpen(files), ...a); }; f._alt = prev._alt; return f; })(bkImportFiles);
