/* ---------- Kontokacheln: überall derselbe, heutige Stand (2.15.0) ----------
   Wunsch des Besitzers (24.12.2026): Startseite und Einstellungen › Konten zeigen denselben effektiven Stand, nicht den Planwert «Anfang Monat»;
   Kacheln viel kleiner; Grafik echt, ein Punkt pro Tag.
   Betrag = accValRaw, Verlauf = von diesem Stand rückwärts mit den echten Buchungen (kvDeltaFn, gleich wie die Seite Kontoverlauf). Kein Planwert. */
const KK_TAGE = 30;
function kkSerien(accs, n = KK_TAGE){ const today = todayIso(), from = dAdd(today, -(n - 1)), tx = D.tx.filter(t => t.d && t.d >= from && t.d <= today && !t.planned && !t.vorm), days = Array.from({ length: n }, (_, i) => dAdd(from, i)), out = {};
  for(const a of accs){ const f = kvDeltaFn(a), by = {}; for(const t of tx){ const x = f(t); if(x) by[t.d] = (by[t.d] || 0) + x; } let c = +accValRaw(a) || 0; const v = new Array(n); for(let i = n - 1; i >= 0; i--){ v[i] = r2(c); c -= by[days[i]] || 0; } out[a.id] = { days, v }; }
  return out; }
function kkGraf(s){ const W = 170, H = 34, p = 4, lo = Math.min(...s.v), hi = Math.max(...s.v), n = s.v.length, x = i => (p + i * (W - 2 * p) / (n - 1)).toFixed(1), y = v => (hi - lo < .005 ? H / 2 : p + (hi - v) / (hi - lo) * (H - 2 * p)).toFixed(1);
  return `<svg class="kkg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Kontostand der letzten ${n} Tage: tiefster ${chf(lo)}, höchster ${chf(hi)}"><polyline points="${s.v.map((v, i) => x(i) + ',' + y(v)).join(' ')}"/>${s.v.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === n - 1 ? 2.6 : 1.3}"><title>${esc(nbD(s.days[i]))}: ${v < 0 ? '−' : ''}${chf(Math.abs(v))}</title></circle>`).join('')}</svg>`; }
const kkBetrag = a => { const w = +accValRaw(a) || 0, c = accCur(a); return `${c === 'CHF' ? '' : esc(c) + ' '}${w < 0 ? '−' : ''}${chf(Math.abs(w))}`; };
// Eine Kachel für beide Orte. edit: mit Knöpfen zum Anpassen und Bearbeiten
function kkKachel(a, s, { edit, hide } = {}){ const w = +accValRaw(a) || 0, miss = typeof balMissing === 'function' && balMissing(a);
  return `<div class="kk" data-kk="${esc(a.id)}"><button type="button" class="kkh" data-act="${edit || hide ? 'kkopen' : 'kvopen'}" data-id="${esc(a.id)}" title="${esc(a.name)}: ${edit || hide ? 'Stand und Konto ändern' : 'Verlauf ansehen'}"><span class="kkn"><i style="background:${esc(wAccColor(a))}"></i><span>${esc(a.name)}</span></span><b class="num${!hide && w < 0 ? ' neg' : ''}">${hide ? '•••••' : kkBetrag(a)}</b>${hide ? '' : miss ? '<span class="small neg">Stand fehlt</span>' : kkGraf(s)}</button>${edit ? `<button type="button" class="kkv" data-act="kvopen" data-id="${esc(a.id)}">Verlauf</button>` : ''}</div>`; }
function kkSeite(){ if(!D || S.locked || S.view !== 'konten' || $('#kkall')) return; const alt = document.querySelector('#main .card.acc')?.parentElement; if(!alt) return;
  const L = activeAccs().filter(a => !isL3(a) || l3Vis()), R = kkSerien(L), d = document.createElement('div'); d.id = 'kkall'; d.className = 'kkgrid gross'; d.innerHTML = L.map(a => kkKachel(a, R[a.id], { edit: true })).join(''); alt.replaceWith(d);
  d.insertAdjacentHTML('beforebegin', `<div class="small muted" id="kkinfo">Konto antippen, um Stand, Name oder Art zu ändern. Grafik: letzte ${KK_TAGE} Tage.</div>`); }
// Immer direkt unter die Reiter, auch wenn sich Karten und Hinweise später einschieben
function kkOben(){ const d = $('#kkall'), i = $('#kkinfo'), m = $('#main'); if(!d || !i || S.view !== 'konten') return; const h = m.querySelector(':scope > .hubtabs'); if((h ? h.nextElementSibling : m.firstElementChild) === i && i.nextElementSibling === d) return; h ? h.after(i, d) : m.prepend(i, d); }
render = (prev => function(){ const r = prev.apply(this, arguments); const los = () => { try{ kkSeite(); kkOben(); }catch(e){ console.warn('kk', e); } }; if(S.view === 'konten'){ los(); queueMicrotask(() => queueMicrotask(los)); setTimeout(los, 0); setTimeout(los, 60); } return r; })(render);
