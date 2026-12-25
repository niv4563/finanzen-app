/* ---------- Eine Buchung ändern, die gleichen früheren mit anpassen (2.22.0) ----------
   Wunsch des Besitzers (25.12.2026): Wird eine Buchung z. B. zum Kontoübertrag, prüft die App rückwirkend alle Buchungen und fragt einmal,
   ob die gleichen auch angepasst werden sollen. Nichts geschieht ohne Ja; selbst bestätigte Kategorien sind nicht vorausgewählt.
   Übertrag: gleiche Gegenseite, gleiches Konto, gleiche Richtung. Die passende Gegenbuchung auf dem anderen Konto wird mitgenommen
   (sonst zählte sie dort weiter als Einnahme oder Ausgabe). Nicht gewählte bleiben dauerhaft unberührt (t.ggNein). Künftige gleiche Buchungen erkennt die App dann selbst. */
const RF = { L: [], v: null };
const rfDir = t => t.imp ? (+t.sa || 0) > 0 : t.c === '_inc' || (isTr(t) && RF.dir > 0);
const rfTxt = t => bkNorm(String(t.n || t.text || '')).replace(/\b\w*\d\w*\b/g, ' ').replace(/\s+/g, ' ').trim();
const rfKn = t => String(t.kn || '').replace(/\s/g, '').toUpperCase();
const RF_LEER = /^(giro|konto|kontouebertrag|kontoubertrag|ubertrag|uebertrag|zahlung|uberweisung|gutschrift|lastschrift|belastung|einkauf|karte|buchung|vergutung|auftrag|e|banking|ebanking|online|ohne|text|ch|chf|vom|von|an|auf|nach|der|die|das|und|nr|iban|transfer|dauerauftrag)$/;
const rfGen = s => !s || s.split(' ').every(w => w.length < 3 || RF_LEER.test(w));
function rfGleich(x, dir){ const kn = rfKn(x), m = acMer(x), tx = rfTxt(x), home = ggHome(x), tr = isTr(x), gen = rfGen(m);
  return D.tx.filter(t => { if(t === x || t.planned || t.vorm || t.gg || t.spl || t.sp || t.d > todayIso()) return false; if(!!t.imp !== !!x.imp) return false; const h = ggHome(t); if(tr && h !== home) return false; if((t.imp ? (+t.sa || 0) > 0 : t.c === '_inc') !== dir) return false;
    const k2 = rfKn(t); if(kn && k2) return kn === k2 && (tr || acMer(t) === m); if(rfTxt(t) === tx && tx.length >= 3) return true; return !gen && acMer(t) === m; }); }
const rfOther = t => { try{ return isTr(t) ? t.ggo || (t.sa < 0 || !t.imp ? t.toAcc : '') || ggTarget(t) || '' : ''; }catch(e){ return ''; } };
function rfPruef(x, vor){ if(!D || S.locked || !D.tx.includes(x) || x.planned || x.vorm || x.c === '_offen' || x.spl || x.sp) return false; const tr = isTr(x), other = rfOther(x); if(vor.c === x.c && (!tr || !other || other === vor.other)) return false; if(tr && !x.imp && !other) return false;
  RF.dir = vor.dir ? 1 : -1; const L = rfGleich(x, vor.dir).filter(t => t.c !== x.c || (tr && other && rfOther(t) !== other)).sort((a, b) => b.d.localeCompare(a.d)); if(!L.length) return false; for(const t of L) if(t.c === '_offen') t.ggNein = 1; rfDialog(x, L, other); return true; }
function rfDialog(x, L, other){ const tr = isTr(x), ziel = tr ? (other ? `Übertrag ${vorzeichen(x) > 0 ? 'von' : 'auf'} «${esc(accName(other))}»` : 'Kontoübertrag') : `«${esc(bkName(x.c))}»`, ja = t => !(t.acOk && t.c !== '_offen' && !isTr(t)) || tr, n0 = L.filter(ja).length, Z = 150;
  dialog(`<h3>Auch die gleichen Buchungen anpassen?</h3><p>Du hast diese Buchung auf <b>${ziel}</b> geändert. Es gibt <b>${L.length}</b> gleiche ${L.length === 1 ? 'Buchung' : 'Buchungen'}, ${L.length === 1 ? 'vom ' + dShort(L[0].d) + ' ' + L[0].d.slice(0, 4) : `von ${ymLabel(L.at(-1).d.slice(0, 7))} bis ${ymLabel(L[0].d.slice(0, 7))}`}.</p>
    <details id="rfliste" ${L.length <= 5 ? 'open' : ''}><summary class="small"><b>Ansehen und auswählen</b></summary>${L.slice(0, Z).map((t, i) => `<label class="rfz"><input type="checkbox" data-rf="${i}" ${ja(t) ? 'checked' : ''}><span>${esc(String(t.n || t.text || 'Buchung').slice(0, 70))}<br><span class="small muted">${dShort(t.d)} ${t.d.slice(0, 4)} · ${esc(isTr(t) ? 'Übertrag' : bkName(t.c))}</span></span><b class="num">${chf(Math.abs(+(t.imp ? t.sa : t.a) || 0))}</b></label>`).join('')}${L.length > Z ? `<p class="small muted">… und ${L.length - Z} ältere.</p>` : ''}</details>
    <p class="small muted">Dein heutiger Kontostand bleibt, wie du ihn eingetragen hast. Rückgängig machen geht danach oben auf der Seite.</p>
    <div class="acts"><button class="btn" data-dlg="cancel">Nur diese Buchung</button><button class="btn pri" data-dlg="ok" id="rfok">${n0 === 1 ? '1 Buchung' : n0 + ' Buchungen'} anpassen</button></div>`,
  k => { if(k !== 'ok') return; const aus = new Set([...document.querySelectorAll('#rfliste [data-rf]')].filter(i => !i.checked).map(i => +i.dataset.rf)); rfAnpassen(x, L.filter((t, i) => i < Z ? !aus.has(i) : ja(t)), other); });
  $('#rfliste')?.addEventListener('change', () => { const n = [...document.querySelectorAll('#rfliste [data-rf]')].filter(i => i.checked).length + L.slice(Z).filter(ja).length; $('#rfok').textContent = `${n === 1 ? '1 Buchung' : n + ' Buchungen'} anpassen`; $('#rfok').disabled = !n; }); }
function vorzeichen(t){ return t.imp ? Math.sign(+t.sa || 0) : RF.dir; }
function rfAnpassen(x, L, other){ if(!L.length) return 0; const snap = JSON.stringify(D), tr = isTr(x), nimm = new Set(), offen = tr && other ? D.tx.filter(t => t.imp && !t.gg && !isTr(t) && ggHome(t) === other && (t.c === '_inc' || t.c === '_offen')) : []; let paar = 0;
  const alle = tr && other ? [x, ...L] : L;
  for(const t of alle){ if(t !== x){ if(!tr){ if(t.imp) setCat(t, x.c); else t.c = x.c; }
      else if(t.imp){ t.c = BK_TRANSFER; t.a = 0; if(other){ if(t.ggo !== other) delete t.ggd; t.ggo = other; if(t.sa < 0) t.toAcc = other; else delete t.toAcc; } }
      else { const h = t.acc; t.c = BK_TRANSFER; if(RF.dir > 0){ t.acc = other; t.toAcc = h; } else t.toAcc = other; }
      t.ai = 0; t.acOk = 1; delete t.acNo; delete t.ggNein; }
    if(tr && other && t.imp){ const g = offen.filter(q => !nimm.has(q) && Math.abs(+q.sa + +t.sa) < .011 && Math.abs(bkDayDiff(q.d, t.d)) <= 5).sort((a, b) => Math.abs(bkDayDiff(a.d, t.d)) - Math.abs(bkDayDiff(b.d, t.d)))[0]; if(g){ nimm.add(g); g.c = BK_TRANSFER; g.a = 0; g.ggo = ggHome(t); if(g.sa < 0) g.toAcc = ggHome(t); g.ai = 0; g.acOk = 1; paar++; } } }
  if(tr && other) rfMerk(x, other); try{ _atC.clear(); }catch(e){} TXI = null; GG.sig = null; calc(); save(); S.undo = { snap, label: `${L.length} ${L.length === 1 ? 'Buchung' : 'Buchungen'} als ${tr ? 'Übertrag' : bkName(x.c)}` }; render(); toastMsg(`${L.length} ${L.length === 1 ? 'Buchung' : 'Buchungen'} angepasst${paar ? `, ${paar} Gegenbuchung${paar === 1 ? '' : 'en'} dazu` : ''}.`); return L.length; }
// Künftige gleiche Buchungen: Zielkonto merken, alte gelernte Kategorie vergessen
function rfMerk(x, other){ try{ if(x.imp && !ggMulti(x) && !rfGen(ggKey(ggText(x)))) (D.settings.ggMap ??= {})[ggK(x)] = other; const k = acKey(x); if(k && D.acLearn?.[k]) delete D.acLearn[k]; }catch(e){} }
txDialog = (prev => function(t, preset = {}, onDone){ if(!t) return prev.apply(this, arguments); const vor = { c: t.c, other: rfOther(t), dir: t.imp ? (+t.sa || 0) > 0 : t.c === '_inc' };
  return prev.call(this, t, preset, x => { onDone?.(x); let i = 0; const los = () => { if(!x || !D) return; if($('#dlg')?.open){ if(i++ < 40) setTimeout(los, 250); return; } try{ rfPruef(x, vor); if(isTr(x) && x.imp){ const o = rfOther(x); if(o && (vor.c !== x.c || o !== vor.other)) rfMerk(x, o); } }catch(e){ console.warn('rf', e); } }; setTimeout(los, 30); }); })(txDialog);
