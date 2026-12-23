/* ---------- Kontostand nach jeder Buchung (2.2.1) ----------
   Wunsch des Besitzers (22.12.2026): Hinter jedem Betrag steht der Kontostand danach – jede Buchung zählt dazu oder ab.
   Gerechnet wird vom Kontostand der App rückwärts, Buchung um Buchung. Die oberste Zeile eines Kontos zeigt darum immer
   genau seinen Kontostand. Liefert die Bank den Saldo pro Zeile (UBS, Revolut), wird verglichen: ✓ = gleich wie bei der Bank. */
const stAcc = t => t.bacc || t.acc || mainAcc()?.id;
// Reihenfolge am selben Tag (neueste zuerst): Reihenfolge der Bankdatei; sonst Uhrzeit, wenn alle eine haben; eigene zuoberst
function stSortDay(L, acc){ if(L.length < 2) return L;
  const seq = L.every(o => o.t.bkd?.[acc]?.i != null); if(!seq && L.every(o => o.t.tm)) return L.sort((a, b) => b.t.tm.localeCompare(a.t.tm) || a.i - b.i);
  const s = o => o.t.bkd?.[acc]?.i ?? null; return L.sort((a, b) => { const p = s(a), q = s(b); return p == null && q == null ? (a.t.tm && b.t.tm ? b.t.tm.localeCompare(a.t.tm) : 0) || a.i - b.i : p == null ? -1 : q == null ? 1 : q - p || a.i - b.i; }); }
function stMap(accs){
  const want = new Set(accs), by = {}, today = todayIso(), out = new Map(), main = new Map(), kids = new Map();
  // Teile einer aufgeteilten Buchung sind für den Kontostand eine einzige Bewegung
  for(const t of D.tx) if(t.spl) main.set(t.id, t); if(main.size) for(const t of D.tx) if(t.sp && main.get(t.sp)?.d === t.d && stAcc(main.get(t.sp)) === stAcc(t)) (kids.get(t.sp) || kids.set(t.sp, []).get(t.sp)).push(t);
  const part = new Set([...kids.values()].flat()), eff = (t, id) => Math.round((nfEff(t, id) + (kids.get(t.id) || []).reduce((s, k) => s + nfEff(k, id), 0)) * 100);
  D.tx.forEach((t, i) => { if(!t.d || t.planned || t.vorm || part.has(t)) return; for(const id of new Set([stAcc(t), t.toAcc])) if(id && want.has(id)) (by[id] ??= []).push({ t, i }); });
  for(const [id, L] of Object.entries(by)){ const a = D.accounts.find(x => x.id === id); if(!a) continue;
    const ab = D.buch?.[id]?.from || ''; const days = new Map(); for(const o of L) if(o.t.d >= ab) (days.get(o.t.d) || days.set(o.t.d, []).get(o.t.d)).push(o);
    const now = Math.round((+accValRaw(a) || 0) * 100), K = [...days.keys()].sort(), put = (t, v, x) => { const s = t.bkd?.[id]?.s; for(const q of [t, ...(kids.get(t.id) || [])]) out.set(q.id + '|' + id, { v: v / 100, ok: !x.soon && s != null && Math.abs(Math.round(s * 100) - v) < 1, ...x }); };
    let cur = now, n = 0;
    for(const d of K.filter(d => d <= today).reverse()) for(const { t } of stSortDay(days.get(d), id)){ const e = eff(t, id); if(!e && stAcc(t) !== id) continue;
      put(t, cur, { n: n++ }); cur -= e; }
    // Buchungen mit Datum in der Zukunft: voraussichtlicher Kontostand, vorwärts gerechnet
    cur = now; n = 0; for(const d of K.filter(d => d > today)) for(const { t } of stSortDay(days.get(d), id).reverse()){ const e = eff(t, id); if(!e && stAcc(t) !== id) continue; cur += e; put(t, cur, { n: --n, soon: true }); } }
  return out; }
const stHide = (acc, view) => { const a = D.accounts.find(x => x.id === acc); if(!a) return true;
  if(typeof isL3 === 'function' && isL3(a) && !l3Vis()) return true;                                   // Säule 3a/Anlagen nur nach Fingerabdruck
  // Reserve nur vorne auf der Startseite verdeckt (bis zum Fingerabdruck); in allen anderen Listen sichtbar
  return view === 'start' && typeof availAccs === 'function' && !availAccs().includes(a) && !l2Vis(); };
const stText = (acc, m) => { const cur = fxCurOf(acc); return `${m.soon ? 'Kontostand dann' : 'Kontostand'} ${cur === 'CHF' ? '' : esc(cur) + ' '}${chf(m.v)}${m.ok ? ' <i aria-label="gleich wie bei der Bank">✓</i>' : ''}`; };
function stShow(){
  try{ if(!D || S.locked) return; const R = [...document.querySelectorAll('#main .wrow[data-id], #main .kvtx[data-id]')].filter(r => !r.querySelector('.stnd')); if(!R.length) return;
    const by = new Map(D.tx.map(t => [t.id, t])), X = R.map(el => { const t = by.get(el.dataset.id); return t && { el, t, acc: S.facc && t.toAcc === S.facc ? t.toAcc : stAcc(t) }; }).filter(Boolean);
    const M = stMap(new Set(X.map(x => x.acc)));
    // Zeilen eines Kontos am selben Tag in dieselbe Reihenfolge bringen wie die Rechnung
    const G = new Map(); for(const x of X){ const m = M.get(x.t.id + '|' + x.acc); if(!m) continue; x.m = m; if(!x.el.classList.contains('wrow')) continue; const k = x.acc + '|' + x.t.d; let q = G.get(k); if(!q || q[0].el.parentNode !== x.el.parentNode) G.set(k, q = []); q.push(x); }
    for(const q of G.values()){ const z = q.slice().sort((a, b) => a.m.n - b.m.n); if(q.length < 2 || z.every((x, i) => x === q[i])) continue;
      const slot = q.map(x => { const c = document.createComment(''); x.el.replaceWith(c); return c; }); slot.forEach((c, i) => c.replaceWith(z[i].el)); }
    for(const { el, acc, m } of X){ if(!m) continue; const w = el.querySelector('.wend'), hide = stHide(acc, S.view);
      const h = `<span class="stnd${hide ? '' : ' num'}">${hide ? 'Kontostand •••••' : stText(acc, m)}</span>`;
      if(w) w.insertAdjacentHTML('beforeend', h); else el.querySelector('.sp')?.insertAdjacentHTML('beforeend', '<br>' + h); }
  }catch(e){ console.warn('st', e); } }
render = (prev => function(){ const r = prev.apply(this, arguments); stShow(); stWatch(); return r; })(render);
// Manche Listen (Startseite, Suche, «Mehr anzeigen») kommen erst nach dem Zeichnen dazu: jede neue Zeile bekommt ihren Kontostand
var stObs = null, stT = 0;
function stWatch(){ const m = document.querySelector('#main'); if(!m || stObs?.el === m) return; stObs?.o.disconnect();
  const o = new MutationObserver(() => { if(stT) return; stT = 1; queueMicrotask(() => { stT = 0; stShow(); }); }); o.observe(m, { childList: true, subtree: true }); stObs = { el: m, o }; }
// Beim Öffnen einer Buchung: Kontostand danach (bei Überträgen für beide Konten)
txDialog = (prev => function(t){ const r = prev.apply(this, arguments);
  try{ if(t?.id && !t.planned && !t.vorm){ const A = nfAccs({ acc: stAcc(t), toAcc: t.imp ? '' : t.toAcc }), M = stMap(A), L = A.filter(a => M.has(t.id + '|' + a) && !(isL3(D.accounts.find(x => x.id === a) || {}) && !l3Vis()));
    if(L.length) document.querySelector('#dlgbody h3')?.insertAdjacentHTML('afterend', `<p class="small stdlg" style="margin-top:-6px">${L.map(a => `${esc(accName(a))}: <b class="num">${stText(a, M.get(t.id + '|' + a))}</b> nach dieser Buchung`).join('<br>')}</p>`); } }catch(e){ console.warn('st', e); }
  return r; })(txDialog);
