/* ---------- «Im Griff»: acht Hilfen gegen Überraschungen (Entwurf 2.00.00) ----------
   (2) Tagesbudget: frei bis zum nächsten Lohn ÷ Tage (aus payCycle), heute schon ausgegeben, noch frei heute.
   (1) Tempo-Warnung: Ausgaben bis heute gegenüber dem gleichen Tag im Vormonat; ab +15 % und +CHF 50 Warnung
       mit der Kategorie, die am meisten zulegt.
   (4) Konto läuft ins Minus: Zahlungskonten mit den bekannten kommenden Zahlungen (upcoming + erkannte
       wiederkehrende Zahlungen) 35 Tage vorwärts gerechnet.
   (9) Fix gegen variabel: Fixkosten (Kategoriegruppe «fix») und erkannte feste Zahlungen gegen den Rest.
   (11) Abos: erkannte wiederkehrende Zahlungen mit Jahreskosten und Preisänderung.
   (13) Monatlich oder jährlich: Jahrespreis eintragen → Ersparnis pro Jahr.
   (14) Gespart: Summe der Spar- und Vorsorgekonten, Verlauf im Monat, diesen Monat zur Seite gelegt.
   (15) Sparziel pro Monat mit Fortschritt.
   Ansicht CUSTOM_V.imgriff, Kurzkarte oben auf der Startseite. Nur Anzeigen und Schätzungen, es wird nichts gebucht. */
const IG_DAY = 86400000;
const igAll = () => D.accounts.filter(a => !a.archived && inStats(a));
const igSave = () => D.accounts.filter(a => !a.archived && ['sparen', 'vorsorge'].includes(accGrp(a)));
const igPay = () => D.accounts.filter(a => !a.archived && ['alltag', 'haushalt'].includes(accGrp(a)) && (a.liquid || a.main || accGrp(a) === 'alltag'));
function igSet(){ D.settings = D.settings || {}; return D.settings; }

/* (2) Tagesbudget */
function igDaily(){
  let P; try{ P = payCycle(); }catch(e){ return null; }
  const today = todayIso(), spentToday = D.tx.filter(t => t.d === today && !isTr(t) && kSpend(t) > 0).reduce((s, t) => s + kSpend(t), 0);
  const perDay = Math.max(0, (P.free + spentToday) / Math.max(1, P.days)), left = perDay - spentToday;
  return { perDay, spentToday, left, days: P.days, until: P.until, free: P.free, food: P.food };
}
/* (1) Tempo */
function igTempo(){
  const accs = igAll(), today = todayIso(), ym = today.slice(0, 7), pm = kvYmAdd(ym, -1), day = +today.slice(8, 10), upTo = d => pm + '-' + String(Math.min(day, kvDim(pm))).padStart(2, '0');
  const cur = kvSpend(accs, ym + '-01', today), prv = kvSpend(accs, pm + '-01', upTo());
  const s = L => L.reduce((a, x) => a + x.v, 0), c = s(cur), p = s(prv), pct = p ? (c - p) / p * 100 : 0;
  const by = L => { const m = new Map(); for(const x of L){ const k = x.t.c || '_offen'; m.set(k, (m.get(k) || 0) + x.v); } return m; };
  const bc = by(cur), bp = by(prv); let top = null; for(const [k, v] of bc){ const d = v - (bp.get(k) || 0); if(!top || d > top.d) top = { k, d, n: catName(k) }; }
  return { c, p, pct, warn: p > 0 && pct >= 15 && c - p >= 50, good: p > 0 && pct <= -10, top: top && top.d > 0 ? top : null, day };
}
/* (4) Minus-Warnung */
function igMinus(){
  const today = todayIso(), end = dAdd(today, 35), out = [];
  let up = []; try{ up = upcoming(36).filter(x => x.d >= today && x.d <= end && +x.v > 0 && x.c !== '_inc'); }catch(e){}
  let rec = []; try{ rec = vaDue(35).filter(r => !up.some(x => Math.abs(Math.abs(+x.v) - r.amt / 100) < 2 && Math.abs(dDiff(x.d, r.due)) <= 4)).map(r => ({ d: r.due < today ? today : r.due, n: r.name, v: r.amt / 100 })); }catch(e){}
  const pays = igPay(); if(!pays.length) return out;
  const main = pays.find(a => a.main) || pays[0];
  for(const a of pays){
    const items = (a === main ? up.concat(rec) : []).map(x => ({ d: x.d, n: x.n, v: -Math.abs(+x.v || 0) }));
    let v = kvNow(a) * kvRate(a), low = { v, d: today }, first = null;
    for(let d = today; d <= end; d = dAdd(d, 1)){ for(const x of items) if(x.d === d) v += x.v; if(v < low.v) low = { v, d }; if(v < 0 && !first) first = { d, v }; }
    if(first) out.push({ a, first, low, items: items.filter(x => x.d <= first.d).slice(-4) });
  }
  return out;
}
/* (9) Fix gegen variabel */
function igFix(){
  const today = todayIso(), ym = today.slice(0, 7), from = kvYmAdd(ym, -3) + '-01', to = kvYmAdd(ym, -1) + '-' + kvDim(kvYmAdd(ym, -1));
  const fixKeys = new Set(); try{ for(const r of vaFind()) if(r.fix && r.days >= 28) fixKeys.add(r.key); }catch(e){}
  const isFix = t => { const c = D.cats.find(x => x.id === t.c); return (c && c.group === 'fix') || fixKeys.has(acMer(t)); };
  const split = L => L.reduce((o, x) => { if(isFix(x.t)) o.fix += x.v; else o.var += x.v; return o; }, { fix: 0, var: 0 });
  const accs = igAll(), cur = split(kvSpend(accs, ym + '-01', today)), avg3 = split(kvSpend(accs, from, to));
  avg3.fix /= 3; avg3.var /= 3;
  const varCats = new Map(); for(const x of kvSpend(accs, from, to)) if(!isFix(x.t)){ const n = catName(x.t.c || '_offen'); varCats.set(n, (varCats.get(n) || 0) + x.v / 3); }
  return { cur, avg3, top: [...varCats].sort((a, b) => b[1] - a[1]).slice(0, 4) };
}
/* (11) Abos mit Preisänderung, (13) Jahrespreis */
function igAbos(){
  let L = []; try{ L = vaFind().filter(r => r.days >= 28); }catch(e){ return []; }
  const since = dAdd(todayIso(), -365);
  return L.map(r => { const tx = D.tx.filter(t => !isTr(t) && acMer(t) === r.key && t.d >= since).sort((a, b) => a.d < b.d ? -1 : 1), hist = tx.map(t => Math.abs(t.imp ? +t.sa : +t.a) || 0);
      const last = hist[hist.length - 1] || r.amt / 100; let prev = last, when = '';                       // letzte Preisänderung in 12 Monaten
      for(let i = hist.length - 2; i >= 0; i--) if(Math.abs(hist[i] - last) > Math.max(0.5, last * 0.02)){ prev = hist[i]; when = tx[i + 1].d; break; }
      const year = last * 365 / r.days;
      const offer = +(igSet().igYear || {})[r.key] || 0;
      return { key: r.key, name: r.name, per: r.per, days: r.days, amt: last, when, last, prev, up: last > prev * 1.02 + 0.5, down: last < prev * 0.98 - 0.5, year, offer, save: offer ? year - offer : 0,
        hint: /sbb|strecken|abo|halbtax|\bga\b|versicher|krankenkass|swisscom|sunrise|salt|netflix|spotify|disney|zattoo|fitness|digitec|zeitung|serafe|parking/i.test(r.key + ' ' + r.name) && r.days < 300 }; })
    .sort((a, b) => b.year - a.year);
}
/* (14) Gespart, (15) Sparziel */
function igSaved(){
  const accs = igSave(), today = todayIso(), ym = today.slice(0, 7), prevEnd = dAdd(ym + '-01', -1);
  if(!accs.length) return null;
  const now = accs.reduce((s, a) => s + kvNow(a) * kvRate(a), 0), start = (kvDaily(accs, prevEnd, prevEnd).get(prevEnd)) ?? now;
  const month = now - start, goal = +igSet().sparZiel || 0, dim = kvDim(ym), day = +today.slice(8, 10);
  const last3 = [1, 2, 3].map(i => { const m = kvYmAdd(ym, -i), e = m + '-' + kvDim(m), s0 = dAdd(m + '-01', -1), M = kvDaily(accs, s0, e); return (M.get(e) ?? 0) - (M.get(s0) ?? 0); });
  return { accs, now, month, goal, pct: goal ? Math.max(0, Math.min(100, month / goal * 100)) : 0, avg3: last3.reduce((s, v) => s + v, 0) / 3, day, dim };
}

/* ---------- Darstellung ---------- */
const igBar = (pct, cls) => `<div class="igbar"><i class="${cls || ''}" style="width:${Math.max(0, Math.min(100, pct)).toFixed(0)}%"></i></div>`;
function igShort(){
  const t = igTempo(), d = igDaily(), m = igMinus(), sv = igSaved(), lines = [];
  if(m.length) lines.push(`<div class="igrow bad"><b>${esc(m[0].a.name)}</b> fällt voraussichtlich am ${dShort(m[0].first.d)} unter 0 (tiefster Stand ${kvSign(m[0].low.v)})</div>`);
  if(t.warn) lines.push(`<div class="igrow warn">Du gibst diesen Monat <b>${Math.round(t.pct)} % mehr</b> aus als im Vormonat am gleichen Tag${t.top ? `, vor allem für ${esc(t.top.n)} (+${chf0(t.top.d)})` : ''}.</div>`);
  return `<div class="card igshort"><div class="row"><h3 class="sp">Im Griff</h3><button class="btn sm" data-go="imgriff">Alles ansehen</button></div>
    ${lines.join('')}
    <div class="iggrid">
      ${d ? (d.free < 0 ? `<div><span class="small muted">Bis zum Lohn</span><b class="num neg">−${chf0(-d.free)}</b><span class="small muted">fehlen</span></div>` : `<div><span class="small muted">Heute frei</span><b class="num ${d.left < 0 ? 'neg' : ''}">${chf0(d.left)}</b><span class="small muted">von ${chf0(d.perDay)} pro Tag</span></div>`) : ''}
      <div><span class="small muted">Ausgaben gegenüber Vormonat</span><b class="num ${t.warn ? 'neg' : t.good ? 'pos' : ''}">${t.p ? (t.pct >= 0 ? '+' : '−') + Math.abs(Math.round(t.pct)) + ' %' : '–'}</b><span class="small muted">am ${t.day}. Tag</span></div>
      ${sv ? `<div><span class="small muted">Diesen Monat gespart</span><b class="num ${sv.month >= 0 ? 'pos' : 'neg'}">${kvSign(sv.month)}</b>${sv.goal ? igBar(sv.pct, 'ok') + `<span class="small muted">Ziel ${chf0(sv.goal)}</span>` : '<span class="small muted">kein Sparziel</span>'}</div>` : ''}
    </div></div>`;
}
function vImgriff(){
  const d = igDaily(), t = igTempo(), m = igMinus(), f = igFix(), ab = igAbos(), sv = igSaved();
  let h = '';
  // (2) Tagesbudget
  if(d && d.free < 0) h += `<div class="card igwarn"><h3>Tagesbudget</h3><div class="igbig"><b class="num neg">CHF ${chf0(-d.free)}</b><span>fehlen bis zum Lohn am ${dShort(d.until)}</span></div>
    <p>Die bekannten Rechnungen und das Geld für Essen sind höher als das Geld auf den Zahlungskonten. Heute ist nichts frei. Vorschlag: Geld vom Sparkonto umbuchen oder eine Rechnung erst nach dem Lohn zahlen.</p></div>`;
  else if(d) h += `<div class="card"><h3>Tagesbudget</h3><div class="igbig"><b class="num ${d.left < 0 ? 'neg' : ''}">CHF ${chf0(d.left)}</b><span>heute noch frei</span></div>
    ${igBar(d.perDay ? (d.spentToday / d.perDay * 100) : 0, d.left < 0 ? 'bad' : 'ok')}
    <div class="kvstat"><div><span class="small muted">Pro Tag bis Lohn</span><b class="num">${chf0(d.perDay)}</b><span class="small muted">noch ${d.days} Tage bis ${dShort(d.until)}</span></div>
      <div><span class="small muted">Heute ausgegeben</span><b class="num">${chf0(d.spentToday)}</b></div>
      <div><span class="small muted">Frei bis Lohn</span><b class="num">${chf0(d.free)}</b><span class="small muted">nach Rechnungen und Essen</span></div></div>
    <p class="small muted">Rechnet mit deinen Zahlungskonten, den bekannten Rechnungen und Abos bis zum Lohn und dem Geld für Essen. Wird jeden Tag neu gerechnet.</p></div>`;
  // (1) Tempo
  h += `<div class="card ${t.warn ? 'igwarn' : ''}"><h3>Tempo diesen Monat</h3>
    <p>${t.p ? (t.warn ? `<b class="neg">Achtung:</b> Bis heute ${chf0(t.c)} ausgegeben, im Vormonat am gleichen Tag ${chf0(t.p)}. Das sind <b>${Math.round(t.pct)} % mehr</b>.` : t.good ? `Gut: ${Math.abs(Math.round(t.pct))} % weniger als im Vormonat am gleichen Tag (${chf0(t.c)} statt ${chf0(t.p)}).` : `Etwa wie im Vormonat: ${chf0(t.c)} statt ${chf0(t.p)} am gleichen Tag.`) : 'Für den Vormonat gibt es noch keine Ausgaben zum Vergleich.'}</p>
    ${t.top ? `<p class="small">Am meisten zugelegt: <b>${esc(t.top.n)}</b> (+${chf0(t.top.d)})</p>` : ''}
    <div class="igcmp"><div><span class="small muted">Diesen Monat</span>${igBar(100 * t.c / Math.max(t.c, t.p, 1), t.warn ? 'bad' : 'ok')}<b class="num">${chf0(t.c)}</b></div>
      <div><span class="small muted">Vormonat gleicher Tag</span>${igBar(100 * t.p / Math.max(t.c, t.p, 1), 'mut')}<b class="num">${chf0(t.p)}</b></div></div>
    <p class="small muted">Warnung ab 15 % und CHF 50 mehr als im Vormonat. Erscheint dann oben auf der Startseite.</p></div>`;
  // (4) Minus
  h += `<div class="card ${m.length ? 'igwarn' : ''}"><h3>Reicht das Geld auf den Konten?</h3>${m.length ? m.map(x => `<p><b class="neg">${esc(x.a.name)}</b> fällt voraussichtlich am <b>${dShort(x.first.d)}</b> unter 0. Tiefster Stand ${kvSign(x.low.v)} (${dShort(x.low.d)})</p>
      ${x.items.length ? `<p class="small muted">Grund: ${x.items.map(i => esc(i.n || 'Zahlung') + ' ' + chf0(-i.v) + ' am ' + dShort(i.d)).join(', ')}</p>` : ''}<p class="small">Vorschlag: Geld vom Sparkonto umbuchen oder eine Zahlung verschieben.</p>`).join('')
    : '<p class="pos">Alle Zahlungskonten bleiben in den nächsten 35 Tagen im Plus.</p>'}
    <p class="small muted">Gerechnet mit Rechnungen, Daueraufträgen, Abos und erkannten wiederkehrenden Zahlungen. Lohn ist nicht eingerechnet, damit die Warnung früh kommt.</p></div>`;
  // (9) Fix gegen variabel
  const tot = f.avg3.fix + f.avg3.var;
  h += `<div class="card"><h3>Fix oder beeinflussbar?</h3><p class="small muted">Ø der letzten 3 Monate. Sparen lässt sich nur beim beeinflussbaren Teil.</p>
    <div class="igsplit"><i class="fix" style="width:${tot ? (f.avg3.fix / tot * 100).toFixed(0) : 50}%"></i><i class="var" style="width:${tot ? (f.avg3.var / tot * 100).toFixed(0) : 50}%"></i></div>
    <div class="kvleg"><span><i class="fixd"></i>Fix ${chf0(f.avg3.fix)} pro Monat</span><span><i class="vard"></i>Beeinflussbar ${chf0(f.avg3.var)} pro Monat</span></div>
    <div class="kvstat"><div><span class="small muted">Fix diesen Monat</span><b class="num">${chf0(f.cur.fix)}</b></div><div><span class="small muted">Beeinflussbar diesen Monat</span><b class="num">${chf0(f.cur.var)}</b></div><div><span class="small muted">10 % weniger beeinflussbar</span><b class="num pos">+${chf0(f.avg3.var * 0.1 * 12)}</b><span class="small muted">pro Jahr mehr gespart</span></div></div>
    ${f.top.length ? `<h4>Grösste beeinflussbare Posten</h4>${f.top.map(([n, v]) => `<div class="kvcat"><span class="sp">${esc(n)}</span><span></span><span class="kvdbar"><i class="up" style="width:${(v / f.top[0][1] * 100).toFixed(0)}%"></i></span><b class="num">${chf0(v)}</b></div>`).join('')}` : ''}</div>`;
  // (11) + (13) Abos
  const yTot = ab.reduce((s, x) => s + x.year, 0);
  h += `<div class="card"><h3>Abos und feste Zahlungen</h3><p class="small muted">Von der App erkannt: ${ab.length} wiederkehrende Zahlungen, zusammen <b>CHF ${chf0(yTot)} pro Jahr</b>.</p>
    ${ab.length ? ab.map(x => `<div class="igabo"><div class="row"><span class="sp"><b>${esc(x.name)}</b><br><span class="small muted">${esc(x.per)} · CHF ${chf(x.amt)}</span></span><b class="num">${chf0(x.year)} / Jahr</b></div>
      ${x.up ? `<div class="small neg">Preis gestiegen${x.when ? ' seit ' + dShort(x.when) : ''}: ${chf(x.prev)} → ${chf(x.last)} (+${chf0((x.last - x.prev) * 365 / x.days)} pro Jahr)</div>` : x.down ? `<div class="small pos">Preis gesunken${x.when ? ' seit ' + dShort(x.when) : ''}: ${chf(x.prev)} → ${chf(x.last)}</div>` : ''}
      ${x.days < 300 && x.hint ? `<div class="igyear"><label class="small">Jahrespreis (oft günstiger)<input type="number" inputmode="decimal" min="0" step="1" placeholder="z. B. ${chf0(x.year * 0.9)}" value="${x.offer || ''}" data-igyear="${esc(x.key)}"></label>
        ${x.offer ? `<span class="small ${x.save > 0 ? 'pos' : 'neg'}"><b>${x.save > 0 ? 'Jährlich zahlen spart CHF ' + chf0(x.save) : 'Monatlich bleibt günstiger (' + chf0(-x.save) + ')'}</b></span>` : ''}</div>` : ''}</div>`).join('')
      : '<p class="muted small">Noch keine wiederkehrenden Zahlungen erkannt. Dafür braucht es mindestens drei gleiche Zahlungen.</p>'}</div>`;
  // (14) + (15) Gespart, Sparziel
  if(sv){ const ym = todayIso().slice(0, 7), M = kvDaily(sv.accs, ym + '-01', todayIso()), days = Array.from({ length: kvDim(ym) }, (_, i) => ym + '-' + String(i + 1).padStart(2, '0'));
    h += `<div class="card"><div class="row"><h3 class="sp">Gespart</h3><button class="btn sm" data-act="igziel">${sv.goal ? 'Sparziel ändern' : 'Sparziel setzen'}</button></div>
      <div class="igbig"><b class="num">CHF ${chf0(sv.now)}</b><span>auf ${sv.accs.map(a => esc(a.name)).join(', ')}</span></div>
      <div class="kvstat"><div><span class="small muted">Diesen Monat</span><b class="num ${sv.month >= 0 ? 'pos' : 'neg'}">${kvSign(sv.month)}</b></div><div><span class="small muted">Ø letzte 3 Monate</span><b class="num">${kvSign(sv.avg3)}</b></div>
        <div><span class="small muted">Sparziel pro Monat</span><b class="num">${sv.goal ? chf0(sv.goal) : '–'}</b>${sv.goal ? `<span class="small ${sv.month >= sv.goal ? 'pos' : 'muted'}">${sv.month >= sv.goal ? 'erreicht' : 'noch ' + chf0(sv.goal - sv.month)}</span>` : ''}</div></div>
      ${sv.goal ? igBar(sv.pct, sv.month >= sv.goal ? 'ok' : '') + `<p class="small muted">${Math.round(sv.pct)} % des Sparziels. ${sv.month < sv.goal && sv.avg3 >= sv.goal ? 'In den letzten Monaten hast du das Ziel im Schnitt erreicht – die Sparbuchung kommt meist gegen Monatsende.' : ''}</p>` : '<p class="small muted">Mit einem Sparziel zeigt die App jeden Monat, ob du es erreichst.</p>'}
      ${kvChart({ labels: days.map(d => +d.slice(8) + '.'), lines: [{ name: 'Gespart', v: days.map(d => M.get(d) ?? null) }], tips: days.map(d => dShort(d) + (M.get(d) != null ? ' · CHF ' + chf(M.get(d)) : '')), free: true, aria: 'Gespart im Monat Tag für Tag' })}</div>`; }
  else h += '<div class="card"><h3>Gespart</h3><p class="muted">Kein Spar- oder Vorsorgekonto gefunden. Unter Konten kannst du einem Konto die Art «Sparkonto» geben.</p></div>';
  return h;
}
TITLES.imgriff = 'Im Griff';
CUSTOM_V.imgriff = vImgriff;
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'start' && S.stab !== 'budgets' && !$('#main .igshort')){ const m = $('#main'); const h = m ? igShort() : '';
      queueMicrotask(() => { if($('#main .igshort')) return; const a2 = m.querySelector('.htiles') || m.querySelector(':scope > #abhint'); if(a2) a2.insertAdjacentHTML('afterend', h); else m.insertAdjacentHTML('afterbegin', h); }); } }catch(e){ console.warn(e); }
  return r; })(render);
document.addEventListener('change', e => { const i = e.target.closest('[data-igyear]'); if(!i || !D) return; const s = igSet(); s.igYear = s.igYear || {}; const v = Math.round(+i.value || 0);
  if(v > 0) s.igYear[i.dataset.igyear] = v; else delete s.igYear[i.dataset.igyear]; save(); render(); }, true);
document.addEventListener('click', e => { const a = e.target.closest('[data-act="igziel"]'); if(!a || !D) return; e.stopPropagation();
  dialog(`<h3>Sparziel pro Monat</h3><p class="small muted">So viel möchtest du jeden Monat auf Spar- und Vorsorgekonten legen. 0 = kein Ziel.</p>
    <label class="f">Betrag in CHF<input id="igz" type="number" inputmode="decimal" min="0" step="50" value="${+igSet().sparZiel || ''}"></label>${acts(true)}`,
    () => { const v = Math.max(0, Math.round(+$('#igz').value || 0)); igSet().sparZiel = v || 0; save(); render(); }); }, true);
