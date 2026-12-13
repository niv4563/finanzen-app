/* ---------- 1.99.0: GELDFLUSS-DIAGRAMM (Sankey) ----------
   Ein Knopf zeichnet aus Budget und echten Buchungen automatisch, wie das Geld fliesst:
   Einkommen → Konten → Ausgaben, Sparen und Zwecke. Drei Ansichten:
   • Bisher  = Ø der echten Buchungen der letzten 12 abgeschlossenen Monate
   • Monat   = Budget eines Monats (gleiche Zahlen wie Budget › Übersicht)
   • Zukunft = Ø Budget der nächsten 12 Monate
   Durchlaufkonten: Wird Geld für einen Zweck zuerst auf ein anderes Konto gelegt und von dort bezahlt
   (z. B. Steuern: Privatkonto → Sparkonto → Steuern), zeigt das Diagramm die ganze Kette und den Zweck
   als eigenes Ziel. Echtes Sparen endet auf dem Sparkonto. Nur Anzeige – es wird nichts geändert. */
var GD_MIN = 5;                                                   // kleinere Flüsse (CHF/Mt.) ausblenden
var GD_COL = {inc:'#d49b14', acc:'var(--acc)', save:'var(--spar)', card:'var(--sch)', rest:'var(--muted)', fehlt:'var(--bad)', offen:'#8e98a6'};
var gdAccOk = id => !!D.accounts.find(a => a.id === id);
var gdAcc = id => D.accounts.find(a => a.id === id) || {};
var gdGrpOf = id => { const a = D.accounts.find(x => x.id === id); return a && typeof accGrp === 'function' ? accGrp(a) : 'alltag'; };
var gdIsSave = id => ['sparen', 'vorsorge', 'invest'].includes(gdGrpOf(id));
var gdIsPass = id => ['sparen', 'vorsorge', 'invest', 'haushalt'].includes(gdGrpOf(id));   // Zahlungen von hier = Durchlauf mit Zweck
var gdCat = id => D.cats.find(c => c.id === id);

/* Konto, auf dem der Lohn landet: Geldfluss-Plan › bisherige Einnahmen › Hauptkonto */
function gdIncAcc(){
  try{ const e = FL().edges.find(x => flN(x.f)?.t === 'inc' && flN(x.f).ref === 'lohn'); const a = e && flSrcAcc(flN(e.t)); if(a && gdAccOk(a)) return a; }catch(e){}
  const from = ymAdd(TODAY, -6) + '-01', cnt = {};
  for(const t of D.tx) if(t.d >= from && !t.planned && !isTr(t) && brIsInc(t) && sv(t) > 0){ const a = bkAcc(t); cnt[a] = (cnt[a] || 0) + sv(t); }
  const top = Object.keys(cnt).filter(gdAccOk).sort((a, b) => cnt[b] - cnt[a])[0];
  return top || mainAcc()?.id;
}
/* Welches Konto bezahlt eine Kategorie? Geldfluss-Plan › meistgenutztes Konto der letzten 12 Monate */
function gdPayers(){
  const out = {};
  try{ for(const n of FL().nodes.filter(x => x.t === 'exp')){ const e = flIn(n.id)[0], a = e && flSrcAcc(flN(e.f)); if(!a) continue; for(const c of flExpCats(n)) out[c] ??= a; } }catch(e){}
  const from = ymAdd(TODAY, -12) + '-01', pay = {};
  for(const t of D.tx){ if(t.d < from || t.planned || t.vorm || isTr(t) || brIsInc(t)) continue; const v = kSpend(t); if(!(v > 0)) continue;
    const c = bhKey(t.c), a = bkAcc(t); (pay[c] ??= {})[a] = (pay[c][a] || 0) + v; }
  for(const [c, m] of Object.entries(pay)){ if(out[c]) continue; const a = Object.keys(m).filter(gdAccOk).sort((x, y) => m[y] - m[x])[0]; if(a) out[c] = a; }
  return out;
}

/* ---------- Graph ---------- */
function gdNew(){ const G = {N:{}, L:{}, sum:{inc:0, g:{}, rest:0}};
  G.node = (id, o) => G.N[id] ??= {id, ...o};
  G.link = (s, t, v) => { if(!(v > 0) || s === t) return; const k = s + '>' + t; G.L[k] = (G.L[k] || 0) + v; };
  G.accNode = id => { const a = gdAcc(id), g = gdGrpOf(id);
    return G.node('a:' + id, {l:a.name || accName(id), k:'acc', sub:(typeof FL_AK === 'object' && FL_AK[g]) || 'Konto', c:g === 'karte' ? GD_COL.card : gdIsSave(id) ? GD_COL.save : GD_COL.acc, ref:id}).id; };
  G.grpNode = k => { const s = GS.find(x => x.k === k); return G.node('g:' + k, {l:s?.n || 'Ausgaben', k:'grp', c:s?.c || GD_COL.offen, gk:k}).id; };
  G.catNode = c => { const s = gSec(c); return G.node('c:' + c.id, {l:c.name, k:'cat', c:s.c, gk:s.k, sub:s.n}).id; };
  G.addG = (k, v) => G.sum.g[k] = (G.sum.g[k] || 0) + v;
  return G; }

/* Budget (Plan) eines Monats mit Gewicht f in den Graphen */
function gdPlanInto(G, ym, f, IA, payers){
  const m = C.m[ym]; if(!m) return;
  const inc = +m.inc || 0, side = (D.incSide || []).map(s => [s, +(s.plan?.[ym]) || 0]).filter(x => x[1] > 0);
  const lohn = Math.max(0, inc - side.reduce((a, x) => a + x[1], 0)), ia = G.accNode(IA);
  if(lohn > 0){ G.node('i:lohn', {l:'Lohn', k:'inc', c:GD_COL.inc}); G.link('i:lohn', ia, lohn * f); }
  for(const [s, v] of side){ G.node('i:' + s.id, {l:s.name || 'Einkommen', k:'inc', c:GD_COL.inc}); G.link('i:' + s.id, ia, v * f); }
  G.sum.inc += inc * f; let used = 0;
  for(const c of D.cats){ const v = +(m.plan[c.id]) || 0; if(v < 0.5) continue; used += v; const gk = gSec(c).k, w = v * f; G.addG(gk, w);
    const dest = c.acc && gdAccOk(c.acc) && c.acc !== IA ? c.acc : null;
    if(dest){ const dn = G.accNode(dest); G.link(ia, dn, w);
      if(gk === 'spar' && gdIsSave(dest)) continue;                         // echtes Sparen: bleibt auf dem Konto
      if(gdIsPass(dest)) G.link(dn, G.catNode(c), w);                       // Durchlauf: z. B. Sparkonto → Steuern
      else G.link(dn, gk === 'spar' ? G.catNode(c) : G.grpNode(gk), w);
      continue; }
    const payer = payers[c.id] && payers[c.id] !== IA && gdAccOk(payers[c.id]) ? payers[c.id] : null;
    if(payer){ const pn = G.accNode(payer); G.link(ia, pn, w); G.link(pn, gdIsPass(payer) ? G.catNode(c) : G.grpNode(gk), w); }
    else G.link(ia, G.grpNode(gk), w); }
  const rest = inc - used;
  if(rest > 0.5){ G.node('x:rest', {l:'Nicht verplant', k:'rest', c:GD_COL.rest}); G.link(ia, 'x:rest', rest * f); }
  else if(rest < -0.5){ G.node('x:fehlt', {l:'Mehr verplant als Einkommen', k:'fehlt', c:GD_COL.fehlt}); G.link('x:fehlt', ia, -rest * f); }
  G.sum.rest += rest * f;
}

/* Echte Buchungen eines Monats mit Gewicht f; Überträge werden gesammelt und am Ende verrechnet */
/* ---------- Überträge zwischen eigenen Konten automatisch erkennen ----------
   Auch wenn die Bank oder Wallet eine Buchung nicht als «Übertrag» markiert hat:
   1. Gegenbuchung: gleicher Betrag geht auf einem Konto weg und kommt auf einem anderen eigenen Konto an (höchstens 3 Tage auseinander)
   2. Zielkonto in der Buchung angegeben (bei eigenen Überträgen)
   3. eigene IBAN oder eigener Kontoname im Buchungstext
   4. passender Dauerauftrag (geplanter Übertrag gleicher Betrag, gleiches Konto, ± 4 Tage)
   5. Zahlung an die Kreditkarte (Text wie «Zahlung Kreditkarte»), wenn es genau eine Karte gibt
   Erkannte Buchungen zählen im Diagramm nicht mehr als Ausgabe oder Einnahme, sondern als Übertrag. */
var GD_WHY = {paar:'Gegenbuchung auf dem anderen Konto', ziel:'Zielkonto in der Buchung', text:'eigene IBAN oder Kontoname im Text', dauer:'Dauerauftrag', karte:'Zahlung an die Kreditkarte', manuell:'als Übertrag erfasst'};
function gdTransfers(ms){
  const R = {by:{}, used:new Set(), list:[]}; if(!ms.length) return R;
  const from = dAdd(ms[0] + '-01', -3), to = dAdd(mEnd(ms.at(-1)), 3), inM = new Set(ms);
  const add = (t, A, B, v, why, other) => { if(!A || !B || A === B || !(v > 0)) return; const ym = t.d.slice(0, 7); R.used.add(t.id); if(other) R.used.add(other.id);
    if(!inM.has(ym)) return; const k = A + '>' + B; (R.by[ym] ??= {})[k] = (R.by[ym][k] || 0) + v; R.list.push({d:t.d, f:A, t:B, v, why, n:t.n || ''}); };
  const L = D.tx.filter(t => t.d >= from && t.d <= to && !t.planned && !t.vorm && gdAccOk(bkAcc(t)));
  // eigene, von Hand erfasste Überträge (wie bisher)
  for(const t of L) if(isTr(t) && !t.imp && t.ta && t.acc && t.toAcc) add(t, t.acc, t.toAcc, +t.ta, 'manuell');
  const cand = L.filter(t => !R.used.has(t.id) && !(isTr(t) && !t.imp) && Math.abs(sv(t)) > 0.004);
  const outs = cand.filter(t => sv(t) < 0).sort((a, b) => a.d.localeCompare(b.d)), ins = cand.filter(t => sv(t) > 0);
  // 1. Gegenbuchung (markierte Überträge zuerst)
  for(const o of [...outs.filter(isTr), ...outs.filter(t => !isTr(t))]){ const A = bkAcc(o), v = -sv(o);
    if(!isTr(o) && v < 20) continue;
    const m = ins.filter(i => !R.used.has(i.id) && bkAcc(i) !== A && Math.abs(sv(i) - v) < 0.02 && Math.abs(dDiff(i.d, o.d)) <= 3 && (isTr(o) || isTr(i) || v >= 20))
      .sort((a, b) => (isTr(b) - isTr(a)) || Math.abs(dDiff(a.d, o.d)) - Math.abs(dDiff(b.d, o.d)))[0];
    if(m) add(o, A, bkAcc(m), v, 'paar', m); }
  // 2.–5. nur eine Seite vorhanden
  const ibans = Object.entries(D.accMap || {}).filter(([k, v]) => /^id:(CH|LI)/i.test(k) && gdAccOk(v)).map(([k, v]) => [k.slice(3).replace(/\s/g, '').toUpperCase(), v]);
  const names = D.accounts.filter(a => !a.archived && bkNorm(a.name).length >= 6 && /konto|karte|3a|depot|spar|visa|master/i.test(a.name)).map(a => [bkNorm(a.name), a.id]);
  const cards = D.accounts.filter(a => !a.archived && gdGrpOf(a.id) === 'karte' && !isLoanAcc(a));
  const ownIn = (t, self) => { const raw = String(t.n || '').replace(/\s/g, '').toUpperCase(), nn = bkNorm(t.n);
    return (ibans.find(([ib, a]) => a !== self && raw.includes(ib)) || names.find(([nm, a]) => a !== self && nn.includes(nm)) || [])[1]; };
  for(const o of outs){ if(R.used.has(o.id)) continue; const A = bkAcc(o), v = -sv(o);
    if(o.toAcc && gdAccOk(o.toAcc)){ add(o, A, o.toAcc, v, 'ziel'); continue; }
    const B = ownIn(o, A); if(B){ add(o, A, B, v, 'text'); continue; }
    const p = (D.plans || []).find(p => p.type === 'tr' && !p.off && p.acc === A && p.to && gdAccOk(p.to) && Math.abs((+p.amount || 0) - v) <= Math.max(0.02, v * 0.01)
      && Math.abs(+o.d.slice(8) - (+p.day || +String(p.start || '').slice(8) || +o.d.slice(8))) <= 4);
    if(p){ add(o, A, p.to, v, 'dauer'); continue; }
    if(cards.length === 1 && cards[0].id !== A && (isTr(o) || BK_TRANSFER_RX.test(o.n || '')) && /kredit|karte|visa|master|amex|lsv/i.test(o.n || '')) add(o, A, cards[0].id, v, 'karte'); }
  for(const i of ins){ if(R.used.has(i.id) || !isTr(i)) continue; const B = bkAcc(i), A = ownIn(i, B); if(A) add(i, A, B, sv(i), 'text'); }
  return R;
}

function gdIstInto(G, ym, f, pairs, TR){
  for(const t of flMonthTx(ym)){
    if(isTr(t) || TR.used.has(t.id)) continue;
    if(brIsInc(t)){ const v = sv(t); if(v > 0){ G.node('i:all', {l:'Einkommen', k:'inc', c:GD_COL.inc}); G.link('i:all', G.accNode(bkAcc(t)), v * f); G.sum.inc += v * f; } continue; }
    const v = kSpend(t); if(!v) continue; const A = bkAcc(t), c = gdCat(bhKey(t.c)), w = v * f;
    const an = G.accNode(A);
    if(!c){ G.node('x:offen', {l:'Ohne Kategorie', k:'grp', c:GD_COL.offen, gk:'offen'}); G.link(an, 'x:offen', w); G.addG('offen', w); continue; }
    const gk = gSec(c).k; G.addG(gk, w);
    if(gk !== 'spar' && gdIsSave(A)) G.addG('spar', -w);                   // vom Sparkonto bezahlt (z. B. Steuern): war schon als «gespart» gezählt
    G.link(an, gdIsPass(A) || gk === 'spar' ? G.catNode(c) : G.grpNode(gk), w); }
  for(const [k, v] of Object.entries(TR.by[ym] || {})) pairs[k] = (pairs[k] || 0) + v * f;
}
function gdIstPairs(G, pairs){
  const done = new Set();
  for(const k of Object.keys(pairs)){ const [a, b] = k.split('>'), r = b + '>' + a; if(done.has(k)) continue; done.add(k); done.add(r);
    const net = (pairs[k] || 0) - (pairs[r] || 0); if(Math.abs(net) < 0.01) continue;
    const [s, t] = net > 0 ? [a, b] : [b, a]; G.link(G.accNode(s), G.accNode(t), Math.abs(net));
    if(gdIsSave(t) && !gdIsSave(s)) G.addG('spar', Math.abs(net));
    if(gdIsSave(s) && !gdIsSave(t)) G.addG('spar', -Math.abs(net)); }
}

/* Kategorien ausklappen: Gruppe → Kategorien (Top 6, Rest «Übrige») */
function gdDetail(G, catFlows){
  for(const [gk, cs] of Object.entries(catFlows)){ const gid = 'g:' + gk; if(!G.N[gid]) continue;
    const L = Object.entries(cs).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    L.slice(0, 6).forEach(([cid, v]) => { const c = gdCat(cid); if(c) G.link(gid, G.catNode(c), v); });
    const rest = L.slice(6).reduce((a, x) => a + x[1], 0);
    if(rest > 0){ const s = GS.find(x => x.k === gk); G.node('o:' + gk, {l:'Übrige ' + (s?.n || ''), k:'cat', c:s?.c || GD_COL.offen}); G.link(gid, 'o:' + gk, rest); } }
}

/* ---------- Zeiträume ---------- */
function gdIstMonths(){ const ms = []; for(let i = 12; i >= 1; i--){ const ym = ymAdd(TODAY, -i); if(flMonthTx(ym).length) ms.push(ym); } return ms; }
function gdFutMonths(){ const ms = []; for(let i = 1; i <= 12; i++){ const ym = ymAdd(TODAY, i); if(C.m[ym] && (C.m[ym].inc > 0 || Object.values(C.m[ym].plan).some(v => v > 0))) ms.push(ym); } return ms; }
function gdMonthYm(){ const ms = C.months || []; let ym = S.gdYm && C.m[S.gdYm] ? S.gdYm : (C.m[TODAY] ? TODAY : ms.at(-1)); return ym; }

function gdBuild(mode){
  const G = gdNew(), det = !!S.gdCat, catFlows = {};
  if(mode === 'ist'){
    const ms = gdIstMonths(); G.months = ms; if(!ms.length) return G; const f = 1 / ms.length, pairs = {}, TR = gdTransfers(ms); G.tr = TR;
    for(const ym of ms){ gdIstInto(G, ym, f, pairs, TR);
      if(det) for(const t of flMonthTx(ym)){ if(isTr(t) || TR.used.has(t.id) || brIsInc(t)) continue; const v = kSpend(t), c = gdCat(bhKey(t.c)); if(!v || !c) continue; const gk = gSec(c).k; (catFlows[gk] ??= {})[c.id] = (catFlows[gk][c.id] || 0) + v * f; } }
    gdIstPairs(G, pairs);
    G.sum.rest = G.sum.inc - Object.values(G.sum.g).reduce((a, x) => a + x, 0);
  } else {
    const ms = mode === 'zukunft' ? gdFutMonths() : [gdMonthYm()].filter(Boolean); G.months = ms; if(!ms.length) return G;
    const f = 1 / ms.length, IA = gdIncAcc(), payers = gdPayers();
    for(const ym of ms){ gdPlanInto(G, ym, f, IA, payers);
      if(det) for(const c of D.cats){ const v = +(C.m[ym].plan[c.id]) || 0; if(v < 0.5) continue; const gk = gSec(c).k; (catFlows[gk] ??= {})[c.id] = (catFlows[gk][c.id] || 0) + v * f; } }
  }
  if(det){ // nur, was in einer Gruppe endet, wird ausgeklappt (Durchlauf-Zwecke stehen schon einzeln da)
    for(const [gk, cs] of Object.entries(catFlows)) for(const cid of Object.keys(cs)) if(G.N['c:' + cid]) delete cs[cid];
    gdDetail(G, catFlows); }
  return G;
}

/* ---------- Sankey-Layout ---------- */
function gdLayout(G, W){
  let links = Object.entries(G.L).filter(([, v]) => v >= GD_MIN).map(([k, v]) => { const [s, t] = k.split('>'); return {s, t, v}; });
  // Kreise auflösen (z. B. Hin- und Rückübertrag über drei Konten): schwächsten Rückweg weglassen
  const outOf = id => links.filter(l => l.s === id).sort((a, b) => b.v - a.v), state = {}, drop = new Set();
  const dfs = id => { state[id] = 1; for(const l of outOf(id)){ if(state[l.t] === 1) drop.add(l); else if(!state[l.t]) dfs(l.t); } state[id] = 2; };
  const ids = [...new Set(links.flatMap(l => [l.s, l.t]))];
  ids.filter(id => G.N[id]?.k === 'inc').concat(ids).forEach(id => { if(!state[id]) dfs(id); });
  links = links.filter(l => !drop.has(l));
  const nodes = [...new Set(links.flatMap(l => [l.s, l.t]))].map(id => ({...G.N[id], ins:[], outs:[]}));
  if(!nodes.length) return null;
  const by = Object.fromEntries(nodes.map(n => [n.id, n]));
  links.forEach(l => { l.S = by[l.s]; l.T = by[l.t]; l.S.outs.push(l); l.T.ins.push(l); });
  nodes.forEach(n => { n.vin = n.ins.reduce((a, l) => a + l.v, 0); n.vout = n.outs.reduce((a, l) => a + l.v, 0); n.v = Math.max(n.vin, n.vout); n.d = 0; });
  // Spalte = längster Weg ab der Quelle; alle Endpunkte ganz rechts
  for(let it = 0; it < nodes.length; it++){ let ch = false; for(const l of links) if(l.T.d < l.S.d + 1){ l.T.d = l.S.d + 1; ch = true; } if(!ch) break; }
  let maxD = Math.max(1, ...nodes.map(n => n.d));
  // Ausgaben-Gruppen mit ausgeklappten Kategorien stehen alle in derselben Spalte (weniger Kreuzungen)
  const gx = nodes.filter(n => n.k === 'grp' && n.outs.length);
  if(gx.length){ const gd = Math.max(...gx.map(n => n.d)); gx.forEach(n => n.d = gd); maxD = Math.max(maxD, gd + 1); }
  nodes.forEach(n => { if(!n.outs.length) n.d = maxD; });
  const cols = Array.from({length:maxD + 1}, (_, i) => nodes.filter(n => n.d === i));
  // Kästchen wie im Geldfluss-Plan; die Ströme dazwischen sind so dick wie der Betrag
  const PAD = 16, NW = W < 800 ? 132 : 168, MINH = 74, M = 4;
  W = Math.max(W, (maxD + 1) * NW + maxD * 70 + 2 * M);
  const H0 = Math.max(320, Math.max(...cols.map(c => c.length)) * 80);
  const ky = Math.min(...cols.filter(c => c.length).map(c => (H0 - (c.length - 1) * PAD) / c.reduce((a, n) => a + n.v, 0)));
  nodes.forEach(n => { n.fh = n.v * ky; n.h = Math.max(MINH, n.fh + 12); });
  const H = Math.max(H0, ...cols.map(c => c.reduce((a, n) => a + n.h, 0) + (c.length - 1) * PAD));
  const rank = n => n.k === 'inc' ? 0 : n.k === 'fehlt' ? 1 : n.k === 'rest' ? 9 : n.k === 'acc' && !n.ins.length ? 2 : 5;
  cols.forEach((col, i) => {
    if(i === 0) col.sort((a, b) => rank(a) - rank(b) || b.v - a.v);
    else { const bc = n => { const s = n.ins.reduce((a, l) => a + l.v, 0); return s ? n.ins.reduce((a, l) => a + (l.S.y + l.S.h / 2) * l.v, 0) / s : 1e9; };
      col.forEach(n => n.bc = bc(n)); col.sort((a, b) => (rank(a) === 9) - (rank(b) === 9) || a.bc - b.bc || b.v - a.v); }
    const tot = col.reduce((a, n) => a + n.h, 0) + (col.length - 1) * PAD; let y = (H - tot) / 2;
    const x = M + (maxD ? i * (W - 2 * M - NW) / maxD : 0);
    col.forEach(n => { n.x = x; n.y = y; y += n.h + PAD; }); });
  nodes.forEach(n => { const top = n.y + (n.h - n.fh) / 2;
    let o = 0; n.outs.sort((a, b) => (a.T.y - b.T.y)).forEach(l => { l.w = Math.max(1, l.v * ky); l.y0 = top + o + l.w / 2; o += l.v * ky; });
    let o2 = 0; n.ins.sort((a, b) => (a.S.y - b.S.y)).forEach(l => { l.y1 = top + o2 + l.w / 2; o2 += l.v * ky; }); });
  return {nodes, links, H, W, NW, maxD};
}

/* ---------- Zeichnen ---------- */
var gdPct = (v, inc) => inc > 0 ? Math.round(v / inc * 100) + ' %' : '';
var GD_KIND = {inc:'Einkommen', grp:'Ausgaben', rest:'Rest', fehlt:'Fehlt'};
function gdSvg(Lay, inc){
  const {nodes, links, H, W, NW} = Lay;
  const path = l => { const x0 = l.S.x + NW, x1 = l.T.x, xm = (x0 + x1) / 2; return `M${x0},${l.y0} C${xm},${l.y0} ${xm},${l.y1} ${x1},${l.y1}`; };
  const lk = links.map((l, i) => `<path class="gdl" data-act="gdinfo" data-l="${i}" d="${path(l)}" style="stroke:${l.T.c};stroke-width:${l.w.toFixed(1)}"><title>${esc(l.S.l)} → ${esc(l.T.l)}: CHF ${chf0(l.v)} pro Monat</title></path>`).join('');
  const fit = (t, n) => t.length > n ? t.slice(0, n - 1) + '…' : t, cw = Math.floor((NW - 18) / 7.6);
  const nd = nodes.map((n, i) => { const d = n.k === 'acc' ? n.vin - n.vout : 0, two = n.k === 'acc' && n.ins.length && n.outs.length && Math.abs(d) >= GD_MIN, cy = n.y + n.h / 2 - (two ? 6 : 0);
    const kind = n.k === 'acc' ? n.sub : n.k === 'cat' ? (n.id.startsWith('o:') ? 'Übrige' : 'Zweck · ' + (n.sub || '')) : GD_KIND[n.k] || '';
    const extra = n.k === 'acc' && n.ins.length && n.outs.length && Math.abs(d) >= GD_MIN ? (d > 0 ? `bleibt +${chf0(d)}` : `aus Kontostand −${chf0(-d)}`) : '';
    return `<g class="gdn gdk-${n.k}" data-act="gdinfo" data-n="${i}"><title>${esc(n.l)}: CHF ${chf0(n.v)} pro Monat</title>
      <rect class="gdbox" x="${n.x}" y="${n.y.toFixed(1)}" width="${NW}" height="${n.h.toFixed(1)}" rx="10" style="stroke:${n.c}"/>
      <rect x="${n.x}" y="${n.y.toFixed(1)}" width="5" height="${n.h.toFixed(1)}" rx="2.5" style="fill:${n.c}"/>
      <text x="${n.x + 12}" y="${cy - 14}" class="gdt0" style="fill:${n.c}">${esc(fit(kind, cw + 2))}</text>
      <text x="${n.x + 12}" y="${cy + 2}" class="gdt1">${esc(fit(n.l, cw))}</text>
      <text x="${n.x + 12}" y="${cy + 17}" class="gdt2">CHF ${chf0(n.v)}${n.k !== 'inc' && inc ? ' · ' + gdPct(n.v, inc) : ''}</text>
      ${extra ? `<text x="${n.x + 12}" y="${cy + 30}" class="gdt3">${extra}</text>` : ''}</g>`; }).join('');
  return `<svg class="gdsvg" viewBox="0 0 ${W} ${H + 10}" width="${W}" height="${H + 10}" role="img" aria-label="Geldfluss-Diagramm">${lk}${nd}</svg>`;
}

function gdSummary(G){ const g = G.sum.g, inc = G.sum.inc, spar = g.spar || 0, aus = Object.entries(g).filter(([k]) => k !== 'spar').reduce((a, [, v]) => a + v, 0);
  return {inc, aus, spar, rest:inc - aus - spar, g}; }
function gdRangeLabel(mode, ms){
  if(!ms?.length) return '';
  if(mode === 'monat') return ymLabel(ms[0]);
  const a = ms[0], b = ms.at(-1); return `Ø ${MS[+a.slice(5) - 1]} ${a.slice(0, 4)} – ${MS[+b.slice(5) - 1]} ${b.slice(0, 4)} (${ms.length} Mt.)`;
}

function vFlBild(){
  if(!C) calc();
  const mode = ['ist', 'monat', 'zukunft'].includes(S.gdMode) ? S.gdMode : 'monat'; S.gdMode = mode;
  const G = gdBuild(mode), W = Math.max(640, Math.min(1200, (innerWidth || 1000) - (innerWidth < 900 ? 24 : 300))), Lay = gdLayout(G, W), sm = gdSummary(G);
  window._gd = {Lay, inc:sm.inc};
  const tab = (k, l) => `<button class="btn sm ${mode === k ? 'pri' : ''}" data-act="gdmode" data-m="${k}" aria-pressed="${mode === k}">${l}</button>`;
  const ym = gdMonthYm(), ms = C.months || [], i = ms.indexOf(ym);
  const nav = mode === 'monat' ? `<span class="row" style="gap:4px;align-items:center"><button class="btn sm" data-act="gdym" data-m="${ms[i - 1] || ''}" ${i > 0 ? '' : 'disabled'} aria-label="Vorheriger Monat">‹</button><b>${ymLabel(ym)}</b><button class="btn sm" data-act="gdym" data-m="${ms[i + 1] || ''}" ${i < ms.length - 1 ? '' : 'disabled'} aria-label="Nächster Monat">›</button></span>` : `<b>${gdRangeLabel(mode, G.months)}</b>`;
  const kpi = (l, v, cls = '') => `<div class="gdk"><span class="small muted">${l}</span><b class="num ${cls}">${v}</b></div>`;
  const restL = mode === 'ist' ? (sm.rest >= 0 ? 'Bleibt auf Konten' : 'Aus Reserven') : (sm.rest >= 0 ? 'Nicht verplant' : 'Zu viel verplant');
  const empty = mode === 'ist' ? 'In den letzten 12 Monaten gibt es noch keine Buchungen. Lade unter «Bankdateien» deine Bank-Exporte hoch oder verbinde Wallet.'
    : mode === 'zukunft' ? 'Für die nächsten 12 Monate ist noch kein Budget geplant. Unter «Budget › Planen» kannst du es eintragen.' : 'In diesem Monat ist nichts budgetiert.';
  // Vergleich Bisher · Jetzt · Zukunft
  const cmp = (() => { const keep = {gdMode:S.gdMode, gdCat:S.gdCat}; S.gdCat = false; const R = {};
    try{ for(const k of ['ist', 'monat', 'zukunft']){ const g2 = gdBuild(k); R[k] = g2.months?.length ? gdSummary(g2) : null; } } finally { Object.assign(S, keep); }
    const cell = (s, v) => s ? `<td class="num">${chf0(v)}${s.inc > 0 && v ? `<span class="small muted"> · ${gdPct(v, s.inc)}</span>` : ''}</td>` : '<td class="num muted">–</td>';
    const row = (l, f, cls = '') => `<tr class="${cls}"><td>${l}</td>${['ist', 'monat', 'zukunft'].map(k => cell(R[k], R[k] ? f(R[k]) : 0)).join('')}</tr>`;
    const grp = GS.filter(s => s.k !== 'spar' && Object.values(R).some(x => x && Math.abs(x.g[s.k] || 0) >= 0.5)).map(s => row(`<span class="dot" style="background:${s.c}"></span>${esc(s.n)}`, x => x.g[s.k] || 0)).join('');
    return `<div class="card mt"><h3 style="margin:0 0 8px">Bisher · Jetzt · Zukunft</h3><div class="ytable"><table class="gdcmp"><thead><tr><th></th><th class="num">Bisher (echt)</th><th class="num">${esc(ymLabel(ym))}</th><th class="num">Zukunft (Budget)</th></tr></thead><tbody>
      ${row('<b>Einkommen</b>', x => x.inc)}${grp}${R.ist?.g.offen ? row('Ohne Kategorie', x => x.g.offen || 0) : ''}${row('<b>Gespart</b>', x => x.spar, 'gdsp')}${row('Übrig', x => x.rest)}</tbody></table></div>
      <p class="small muted" style="margin:6px 0 0">Beträge pro Monat. Prozent = Anteil am Einkommen. «Gespart» = Sparen & Vorsorge inkl. Überträge auf Spar-, Vorsorge- und Anlagekonten.</p></div>`; })();
  return head('Geldfluss-Diagramm', 'Wie dein Geld vom Einkommen über deine Konten in Ausgaben und Sparen fliesst.', '<button class="btn sm ghost" data-go="geldfluss">‹ Geldfluss-Plan</button>') + `
    <div class="card gdbar"><div class="row" style="gap:6px;flex-wrap:wrap;align-items:center">${tab('ist', 'Bisher')}${tab('monat', 'Monat')}${tab('zukunft', 'Zukunft')}<span class="sp"></span>${nav}</div>
      <div class="gdks">${kpi('Einkommen', 'CHF ' + chf0(sm.inc))}${kpi('Ausgaben', 'CHF ' + chf0(sm.aus))}${kpi('Gespart', 'CHF ' + chf0(sm.spar) + (sm.inc > 0 ? ` <span class="small">(${gdPct(sm.spar, sm.inc)})</span>` : ''))}${kpi(restL, 'CHF ' + chf0(Math.abs(sm.rest)), sm.rest < -0.5 ? 'neg' : '')}</div>
      <label class="chk small" style="margin-top:8px"><input type="checkbox" data-act="gdcat" ${S.gdCat ? 'checked' : ''}> Kategorien einzeln zeigen</label></div>
    <div class="card mt gdwrap">${Lay ? gdSvg(Lay, sm.inc) : `<p class="muted">${empty}</p>`}</div>
    <p class="small" id="gdinfo" aria-live="polite" style="margin:6px 4px 0">${Lay ? 'Tippe auf einen Strom oder ein Kästchen für Details.' + (innerWidth < 700 ? ' Das Bild lässt sich seitlich wischen.' : '') : ''}</p>
    <p class="small muted" style="margin:4px 4px 0">${mode === 'ist' ? `Durchschnitt deiner echten Buchungen ${gdRangeLabel('ist', G.months)}. Überträge zwischen eigenen Konten werden automatisch erkannt (auch ohne Markierung «Übertrag») und verrechnet (hin minus zurück).`
      : `Aus deinem Budget – gleiche Zahlen wie unter Budget › Übersicht. Welches Konto zahlt: Konto der Budget-Kategorie, sonst Geldfluss-Plan, sonst das Konto, das bisher meistens bezahlt hat.`}
      Geld, das über ein Zwischenkonto für einen Zweck läuft (z. B. Steuern übers Sparkonto), steht mit dem Zweck am Ende. Flüsse unter CHF ${GD_MIN} sind ausgeblendet.</p>
    ${mode === 'ist' && G.tr?.list.length ? gdTrList(G.tr) : ''}
    ${cmp}`;
}
function gdTrList(TR){
  const auto = TR.list.filter(x => x.why !== 'manuell'), by = {};
  for(const x of TR.list){ const k = x.f + '>' + x.t; (by[k] ??= {f:x.f, t:x.t, v:0, n:0, why:{}}); by[k].v += x.v; by[k].n++; by[k].why[x.why] = (by[k].why[x.why] || 0) + 1; }
  const rows = Object.values(by).sort((a, b) => b.v - a.v).map(r => `<tr><td>${esc(accName(r.f))} → ${esc(accName(r.t))}</td><td class="num">${r.n}</td><td class="num">${chf0(r.v)}</td><td class="small muted" style="text-align:left">${Object.keys(r.why).map(w => esc(GD_WHY[w])).join(', ')}</td></tr>`).join('');
  return `<details class="card mt gdtr"><summary><b>Erkannte Überträge zwischen deinen Konten (${TR.list.length})</b>${auto.length ? ` <span class="small muted">· ${auto.length} davon automatisch erkannt</span>` : ''}</summary>
    <div class="ytable"><table class="gdcmp"><thead><tr><th>Von → Nach</th><th class="num">Anzahl</th><th class="num">Total CHF</th><th style="text-align:left">Erkannt an</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="small muted" style="margin:6px 0 0">Gilt nur fürs Diagramm. Deine Buchungen und Kategorien bleiben unverändert.</p></details>`;
}
TITLES.flbild = 'Geldfluss-Diagramm';
CUSTOM_V.flbild = vFlBild;

/* Knopf im Geldfluss-Plan (die Budget-Übersicht bleibt wie bis 1.97.8) */
CUSTOM_V.geldfluss = (prev => function(){ const h = prev.apply(this, arguments);
  return `<div class="card gdcta"><div class="row" style="gap:10px;align-items:center;flex-wrap:wrap"><div class="sp"><b>Geldfluss auf einen Blick</b><div class="small muted">Diagramm aus Budget und echten Buchungen: bisher, jetzt und künftig.</div></div><button class="btn pri" data-go="flbild">Geldfluss-Diagramm erstellen</button></div></div>` + h; })(CUSTOM_V.geldfluss);

document.addEventListener('click', e => { const a = e.target.closest?.('[data-act="gdmode"],[data-act="gdym"],[data-act="gdinfo"]'); if(!a || !D) return; e.stopPropagation();
  const k = a.dataset.act;
  if(k === 'gdmode'){ S.gdMode = a.dataset.m; return render(); }
  if(k === 'gdym'){ if(a.dataset.m){ S.gdYm = a.dataset.m; render(); } return; }
  const G = window._gd, box = $('#gdinfo'); if(!G?.Lay || !box) return;
  document.querySelectorAll('.gdsvg .on').forEach(x => x.classList.remove('on')); a.classList.add('on');
  if(a.dataset.l != null){ const l = G.Lay.links[+a.dataset.l]; if(!l) return;
    box.innerHTML = `<b>${esc(l.S.l)} → ${esc(l.T.l)}</b>: CHF ${chf0(l.v)} pro Monat${G.inc > 0 ? ` · ${gdPct(l.v, G.inc)} vom Einkommen` : ''}`; return; }
  const n = G.Lay.nodes[+a.dataset.n]; if(!n) return;
  const li = L => L.sort((x, y) => y.v - x.v).map(l => `${esc((L === n.ins ? l.S : l.T).l)} ${chf0(l.v)}`).join(', ');
  box.innerHTML = `<b>${esc(n.l)}</b>${n.sub ? ` <span class="muted">(${esc(n.sub)})</span>` : ''}: ${n.ins.length ? `rein CHF ${chf0(n.vin)} von ${li(n.ins)}` : ''}${n.ins.length && n.outs.length ? ' · ' : ''}${n.outs.length ? `raus CHF ${chf0(n.vout)} an ${li(n.outs)}` : ''}`;
}, true);
document.addEventListener('change', e => { const a = e.target.closest?.('[data-act="gdcat"]'); if(!a || !D) return; S.gdCat = a.checked; render(); }, true);
