/* =====================================================================
   1.81.0 – MUSTER AUS DEINEM VERHALTEN
   Die App schaut sich an, wie DU beim gleichen Händler zuordnest – und ab welchem Betrag sich
   das ändert. Beispiel: Migrolino bis CHF 15 meist «Essen & Trinken», darüber «Tanken».
   • Muster pro Händler: aus deinen eigenen (nicht automatisch gesetzten) Zuordnungen der letzten
     2 Jahre. Gilt erst ab 4 Buchungen und wenn mindestens 85 % dazu passen.
   • Muster über ähnliche Händler: Tankstellen-Shops (Migrolino, Coop Pronto, avec, Shell, BP, Agrola …)
     werden gemeinsam ausgewertet. So ist auch ein neuer Shop gleich richtig zugeordnet.
   • Neue Buchungen werden nach dem Muster zugeordnet. Korrekturen fliessen sofort ins Muster ein.
   • «Bitte prüfen» meldet keine Buchung mehr, die zum Muster passt – dafür jene, die ihm widersprechen.
   • Jedes Muster lässt sich mit einem Tipp als eigene Regel speichern (Text + Betrag von/bis)
     oder auf frühere automatisch zugeordnete Buchungen anwenden.
   Alles wird nur auf dem Gerät berechnet.
   ===================================================================== */
var PAT_SHOP = /\b(migrolino|coop ?pronto|pronto|avec|shell|bp|agrola|tamoil|socar|eni|aral|esso|avia|ruedi ruessel|ruedi rüssel|top ?shop|spar express|tankstell\w*|tankstelle|oel ?pool|piccadilly)\b/;
var patAmt = t => Math.abs(t.sa ?? t.a) || 0;
var patTrusted = t => t.c && acOk(t.c) && !isTr(t) && !acIn(t) && (t.ai !== 2 || t.acOk || /Korrektur/.test(t.acSrc||''));
var patNice = v => v >= 100 ? Math.round(v/10)*10 : v >= 30 ? Math.round(v/5)*5 : Math.round(v);

// Bester Schwellenwert: unter X → Kategorie A, ab X → Kategorie B
function patSplit(rows){
  if(rows.length < 4) return null;
  const cnt = {}; for(const r of rows) cnt[r.c] = (cnt[r.c]||0) + 1;
  if(Object.values(cnt).filter(n => n >= 2).length < 2) return null;
  const s = [...rows].sort((a,b) => a.a - b.a); let best = null;
  for(let i = 1; i < s.length; i++){
    if(s[i].a === s[i-1].a) continue;
    const thr = patNice((s[i].a + s[i-1].a) / 2); if(thr <= 0) continue;
    const lo = s.filter(r => r.a < thr), hi = s.filter(r => r.a >= thr); if(lo.length < 2 || hi.length < 2) continue;
    const maj = L => { const m = {}; for(const r of L) m[r.c] = (m[r.c]||0) + 1; return Object.entries(m).sort((a,b) => b[1]-a[1])[0]; };
    const [cl, nl] = maj(lo), [ch, nh] = maj(hi); if(cl === ch) continue;
    const acc = (nl + nh) / s.length;
    if(!best || acc > best.acc || acc === best.acc && Math.min(nl, nh) > Math.min(best.nl, best.nh)) best = {thr, lo:cl, hi:ch, nl, nh, n:s.length, acc};
  }
  return best && best.acc >= 0.85 ? best : null;
}
function patAll(){ return acCache('pat', () => {
  const from = dAdd(todayIso(), -730), by = {}, shop = [], names = {}, shopK = new Set();
  for(const t of D.tx){
    if(t.d < from || !patTrusted(t)) continue;
    const k = acMer(t); if(!k) continue; const row = {a:patAmt(t), c:t.c};
    (by[k] ??= []).push(row); names[k] = niceName(t.n || t.text || k);
    if(PAT_SHOP.test(k)){ shop.push(row); shopK.add(k); }
  }
  const mer = {}; for(const [k, rows] of Object.entries(by)){ const p = patSplit(rows); if(p) mer[k] = {...p, name:names[k]}; }
  const grp = patSplit(shop); if(grp){ grp.name = 'Tankstellen-Shops (alle zusammen)'; grp.multi = shopK.size >= 2; }
  return {mer, grp, counts:Object.fromEntries(Object.entries(by).map(([k,r]) => [k, r.length]))};
}); }
function patFor(t){
  if(!D || acIn(t)) return null; const k = acMer(t); if(!k) return null;
  const P = patAll(); let p = P.mer[k], src = 'dein Muster bei diesem Händler';
  if(!p && P.grp && PAT_SHOP.test(k) && (P.counts[k] || 0) < 4){ p = P.grp; src = 'dein Muster bei Tankstellen-Shops'; }
  if(!p) return null;
  const a = patAmt(t), c = a < p.thr ? p.lo : p.hi;
  if(!acOk(c)) return null;
  const conf = Math.min(0.97, 0.55 + p.acc * 0.3 + Math.min(p.n, 12) * 0.01);
  return {c, p:conf, src:`${src}: ${a < p.thr ? 'unter' : 'ab'} CHF ${p.thr} meist ${bkName(c)}`, pat:p, k};
}

/* ---------- Zuordnen: Muster vor allem anderen (ausser deinen Regeln) ---------- */
acBest = (prev => function(t){
  const m = patFor(t);
  if(m){ const r = typeof ruleMatch === 'function' && t.imp ? ruleMatch({text:t.n||'', sa:t.sa, acc:t.bacc}) : null;
    if(!r || !r.cat) return {c:m.c, p:m.p, src:m.src}; }
  return prev(t);
})(acBest);

/* ---------- Korrektur: nur Buchungen im gleichen Betragsbereich mitkorrigieren ---------- */
acLearnFrom = (prev => function(t, before){
  if(!t || !before || before.c === t.c) return prev(t, before);
  const m0 = patFor({...t, c:'_offen'});
  if(!m0) return prev(t, before);
  // Händler hat ein Betragsmuster: Korrektur nur für diesen Betragsbereich merken, nicht für den ganzen Händler
  const sameBand = x => (patAmt(x) < m0.pat.thr) === (patAmt(t) < m0.pat.thr);
  let n = 0;
  if(before.ai === 2) for(const x of D.tx){ if(x === t || x.ai !== 2 || x.c !== before.c || acMer(x) !== acMer(t) || !sameBand(x)) continue; acAssign(x, t.c); x.acSrc = 'aus deiner Korrektur gelernt'; n++; }
  return n;
})(acLearnFrom);

/* ---------- «Bitte prüfen»: passend zum Muster = kein Fehler; Widerspruch zum Muster = prüfen ---------- */
acSuspects = (prev => function(){ return acCache('s2', () => {
  const base = prev().filter(x => { const m = patFor(x.t); return !m || m.c !== x.t.c; }).map(x => { const m = patFor(x.t); return m ? {...x, c:m.c, why:m.src} : x; });
  const have = new Set(base.map(x => x.t)), from = dAdd(todayIso(), -365);
  for(const t of D.tx){ if(have.has(t) || t.d < from || t.acOk || !acOk(t.c) || isTr(t) || t.ai !== 2) continue;
    const m = patFor(t); if(m && m.c !== t.c && m.p >= 0.85) base.push({t, c:m.c, share:m.pat.acc, n:m.pat.n, why:m.src}); }
  return base.sort((a,b) => b.t.d.localeCompare(a.t.d)).slice(0, 60);
}); })(acSuspects);

/* ---------- Übersicht der erkannten Muster ---------- */
function patList(){ const P = patAll(); const L = Object.entries(P.mer).map(([k,p]) => ({k, ...p})).sort((a,b) => b.n - a.n); if(P.grp?.multi) L.push({k:'@shop', ...P.grp}); return L; }
function patWrong(p){ return D.tx.filter(t => t.ai === 2 && !t.acOk && !acIn(t) && (p.k === '@shop' ? PAT_SHOP.test(acMer(t)) && !(patAll().mer[acMer(t)]) : acMer(t) === p.k) && acOk(t.c) && t.c !== (patAmt(t) < p.thr ? p.lo : p.hi)); }
acCard = (prev => function(){
  const h = prev(), L = patList(); if(!L.length) return h;
  const box = `<details class="small mt" open><summary>Erkannte Muster aus deinem Verhalten (${L.length})</summary>
    <p class="muted">Gleicher Händler, anderer Betrag – andere Kategorie. Neue Buchungen ordnet die App danach zu.</p>
    ${L.slice(0, 30).map((p, i) => { const w = patWrong(p).length, ruled = (D.rules||[]).some(r => r.patK === p.k);
      return `<div class="li" style="align-items:flex-start"><span class="sp"><b>${esc(p.name)}</b><br>
        bis CHF ${p.thr} → ${esc(bkName(p.lo))} <span class="muted">(${p.nl}×)</span> · ab CHF ${p.thr} → ${esc(bkName(p.hi))} <span class="muted">(${p.nh}×)</span><br>
        <span class="muted">${Math.round(p.acc*100)} % deiner ${p.n} Buchungen passen${ruled ? ' · als Regel gespeichert' : ''}</span></span>
        <span class="row" style="gap:6px;justify-content:flex-end">${w ? `<button class="btn sm" data-act="patapply" data-i="${i}">${w} korrigieren</button>` : ''}${p.k !== '@shop' && !ruled ? `<button class="btn sm ghost" data-act="patrule" data-i="${i}">Als Regel</button>` : ''}</span></div>`; }).join('')}
  </details>`;
  return h.replace(/<\/div>\s*$/, box + '</div>');
})(acCard);
document.addEventListener('click', e => {
  const a = e.target.closest('[data-act="patapply"],[data-act="patrule"]'); if(!a || !D) return;
  e.stopPropagation(); e.preventDefault();
  const p = patList()[+a.dataset.i]; if(!p) return;
  if(a.dataset.act === 'patapply'){
    const L = patWrong(p); for(const t of L){ acAssign(t, patAmt(t) < p.thr ? p.lo : p.hi); t.acSrc = 'dein Muster'; }
    calc(); save(); if(typeof wbPushSoon === 'function') wbPushSoon(); toastMsg(`${L.length} Buchung${L.length>1?'en':''} nach deinem Muster korrigiert`);
  } else {
    D.rules ??= []; const id = () => 'r' + uid();
    D.rules.unshift({id:id(), patK:p.k, name:`${p.name} bis CHF ${p.thr}`, text:p.k, dir:'out', acc:'', cat:p.lo, min:0, max:Math.max(0.01, p.thr - 0.01), off:false},
                    {id:id(), patK:p.k, name:`${p.name} ab CHF ${p.thr}`, text:p.k, dir:'out', acc:'', cat:p.hi, min:p.thr, max:0, off:false});
    save(); toastMsg('Als zwei Regeln gespeichert – unter Kategorien & Regeln › Regeln änderbar');
  }
  render();
}, true);
