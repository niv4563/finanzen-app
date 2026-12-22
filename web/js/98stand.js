/* ---------- Kontostand nach jeder Buchung (2.2.1) ----------
   Wunsch des Besitzers (22.12.2026): Hinter jedem Betrag steht der Kontostand danach – jede Buchung zählt dazu oder ab.
   Gerechnet wird vom Kontostand der App rückwärts, Buchung um Buchung. Die oberste Zeile eines Kontos zeigt darum immer
   genau seinen Kontostand. Liefert die Bank den Saldo pro Zeile (UBS, Revolut), wird verglichen: ✓ = gleich wie bei der Bank. */
const stAcc = t => t.bacc || t.acc;
// Reihenfolge am selben Tag (neueste zuerst): Reihenfolge der Bankdatei; sonst Uhrzeit, wenn alle eine haben; eigene zuoberst
function stSortDay(L, acc){ if(L.length < 2) return L;
  const seq = L.every(o => o.t.bkd?.[acc]?.i != null); if(!seq && L.every(o => o.t.tm)) return L.sort((a, b) => b.t.tm.localeCompare(a.t.tm) || a.i - b.i);
  const s = o => o.t.bkd?.[acc]?.i ?? null; return L.sort((a, b) => { const p = s(a), q = s(b); return p == null && q == null ? a.i - b.i : p == null ? -1 : q == null ? 1 : q - p || a.i - b.i; }); }
function stMap(accs){
  const want = new Set(accs), by = {}, today = todayIso(), out = new Map();
  D.tx.forEach((t, i) => { if(!t.d || t.d > today || t.planned || t.vorm) return; for(const id of new Set([stAcc(t), t.toAcc])) if(id && want.has(id)) (by[id] ??= []).push({ t, i }); });
  for(const [id, L] of Object.entries(by)){ const a = D.accounts.find(x => x.id === id); if(!a) continue;
    const from = D.bal?.[id] ? '' : (a.startYm || '0000-00') + '-01', days = new Map(); for(const o of L) if(o.t.d >= from) (days.get(o.t.d) || days.set(o.t.d, []).get(o.t.d)).push(o);
    let cur = Math.round((+accValRaw(a) || 0) * 100), n = 0;
    for(const d of [...days.keys()].sort().reverse()) for(const { t } of stSortDay(days.get(d), id)){ const e = Math.round(nfEff(t, id) * 100); if(!e) continue;
      const s = t.bkd?.[id]?.s; out.set(t.id + '|' + id, { v: cur / 100, ok: s != null && Math.abs(Math.round(s * 100) - cur) < 1, n: n++ }); cur -= e; } }
  return out; }
const stHide = (acc, view) => { const a = D.accounts.find(x => x.id === acc); if(!a) return true;
  if(typeof isL3 === 'function' && isL3(a) && !l3Vis()) return true;                                   // Säule 3a/Anlagen nur nach Fingerabdruck
  // Reserve bleibt verdeckt, ausser nach dem Fingerabdruck oder wenn genau dieses Konto gewählt ist
  return typeof availAccs === 'function' && !availAccs().includes(a) && !l2Vis() && !(view === 'buchungen' && S.facc === acc); };
function stShow(){
  try{ if(!D || S.locked) return; const R = [...document.querySelectorAll('#main .wrow[data-id]')].filter(r => !r.querySelector('.stnd')); if(!R.length) return;
    const by = new Map(D.tx.map(t => [t.id, t])), X = R.map(el => { const t = by.get(el.dataset.id); return t && { el, t, acc: S.facc && t.toAcc === S.facc ? t.toAcc : stAcc(t) }; }).filter(Boolean);
    const M = stMap(new Set(X.map(x => x.acc)));
    // Zeilen eines Kontos am selben Tag in dieselbe Reihenfolge bringen wie die Rechnung
    const G = new Map(); for(const x of X){ const m = M.get(x.t.id + '|' + x.acc); if(!m) continue; x.m = m; const k = x.acc + '|' + x.t.d; let q = G.get(k); if(!q || q[0].el.parentNode !== x.el.parentNode) G.set(k, q = []); q.push(x); }
    for(const q of G.values()){ const z = q.slice().sort((a, b) => a.m.n - b.m.n); if(q.length < 2 || z.every((x, i) => x === q[i])) continue;
      const slot = q.map(x => { const c = document.createComment(''); x.el.replaceWith(c); return c; }); slot.forEach((c, i) => c.replaceWith(z[i].el)); }
    for(const { el, t, acc, m } of X){ if(!m) continue; const cur = fxCurOf(acc), w = el.querySelector('.wend');
      if(stHide(acc, S.view)){ w?.insertAdjacentHTML('beforeend', '<span class="stnd">Stand •••••</span>'); continue; }
      w?.insertAdjacentHTML('beforeend', `<span class="stnd num" title="Kontostand nach dieser Buchung${m.ok ? ' – gleich wie bei der Bank' : ''}">Stand ${cur === 'CHF' ? '' : esc(cur) + ' '}${chf(m.v)}${m.ok ? ' <i aria-label="gleich wie bei der Bank">✓</i>' : ''}</span>`); }
  }catch(e){ console.warn('st', e); } }
render = (prev => function(){ const r = prev.apply(this, arguments); stShow(); return r; })(render);
