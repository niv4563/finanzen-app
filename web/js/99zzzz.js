/* =====================================================================
   99zzzz. VERSION 1.84.0 – SICHERUNG MIT NOTFALL-SCHLÜSSEL, EINHEITLICHE RESERVE,
           HEUTE-KARTE, MONATSABSCHLUSS, MITTEILUNGEN AM LOHNTAG, ANONYMER BERICHT
   • Die Sicherungen im Handy (Dokumente › Finanzen) sind mit einem eigenen Schlüssel verschlüsselt,
     der bisher nur in den App-Daten lag – nach Deinstallieren oder Handy-Verlust waren sie nicht zu
     öffnen. Neu: «Notfall-Schlüssel» zum Aufschreiben und «Sicherung aus Datei wiederherstellen»
     (auch auf einem neuen Handy). Gesichert wird neu jede Woche statt jeden Monat.
   • Hinweis auf der Startseite, solange die Daten nur auf diesem Gerät liegen.
   • Reserve überall gleich gerechnet: Sparkonten + Notgroschen ÷ Bedarf pro Monat.
   • «Heute»-Karte zuoberst: was heute zu tun ist, was heute frei ist, Ampel.
   • Monatsabschluss in wenigen Schritten (in den ersten Tagen eines Monats auf der Startseite).
   • Mitteilungen am Lohntag und am besten Zahltag einer Rechnung.
   • Anonymer Erkennungsbericht (ohne Beträge, ohne Namen) zum Kopieren.
   ===================================================================== */

/* ---------- Sicherung: wöchentlich, Notfall-Schlüssel, Wiederherstellen aus Datei ---------- */
monthSnap = (prev => async function(force){
  if(!force && D && !S.locked && D.snapAt && dDiff(D.snapAt.slice(0,10), todayIso()) >= 1) force = true;
  if(force && D) D.snapAt = new Date().toISOString();
  return prev(force);
})(monthSnap);
var fmtKey = k => String(k||'').match(/.{1,4}/g)?.join(' ') || '';
var keyFromCode = c => String(c||'').replace(/[\s-]/g,'');
function backupState(){
  const sync = typeof syncReady==='function' && syncReady();
  return {sync, native:NATIVE, snap:D?.snapAt || D?.snapYm || null, keyOk: !!D?.settings?.archKeyNoted, hasKey: !!D?.archKey};
}
function recoveryDialog(){
  if(!D.archKey){ toastMsg('Noch keine Sicherung – zuerst «Jetzt sichern».'); return; }
  dialog(`<h3>Notfall-Schlüssel</h3>
    <p class="small">Mit diesem Schlüssel öffnest du deine Sicherungen aus Dokumente › Finanzen auch dann, wenn die App gelöscht wurde oder das Handy verloren ist.</p>
    <div class="card" style="padding:12px;font:600 17px/1.6 ui-monospace,monospace;letter-spacing:.5px;word-break:break-all;text-align:center" id="rkey">${esc(fmtKey(D.archKey))}</div>
    <ul class="small" style="padding-left:18px"><li>Von Hand auf Papier abschreiben und zu Hause sicher aufbewahren.</li><li>Nicht fotografieren, nicht per Mail oder Chat verschicken.</li><li>Wer Schlüssel <b>und</b> Sicherungsdatei hat, kann deine Daten lesen.</li></ul>
    ${chk('rkok', !!D.settings.archKeyNoted, 'Ich habe den Schlüssel aufgeschrieben')}
    <div class="acts"><button class="btn pri" data-dlg="ok">Fertig</button></div>`, ()=>{ D.settings.archKeyNoted = !!$('#rkok')?.checked; save(); render(); });
}
async function restoreFromFile(){
  const f = await bkPick('.json,application/json', false); const file = f?.[0]; if(!file) return;
  let o; try{ o = JSON.parse(await file.text()); }catch(e){ alert('Das ist keine Sicherungsdatei der Finanzen-App.'); return; }
  if(o?.format!=='finanzen-monat' || !o.iv || !o.ct){ alert('Das ist keine Wochen- bzw. Monatssicherung (Dokumente › Finanzen › Finanzen_….enc.json). Eine mit «Sicherung speichern» erstellte Datei öffnest du unter Daten & Sicherheit › «Backup laden».'); return; }
  dialog(`<h3>Sicherung wiederherstellen</h3><p class="small muted">Sicherung vom ${esc(o.ym||'')}. Gib deinen Notfall-Schlüssel ein (Leerzeichen sind egal).</p>
    <label class="f">Notfall-Schlüssel<input id="rkin" autocomplete="off" autocapitalize="off" spellcheck="false" style="font-family:ui-monospace,monospace"></label><div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Wiederherstellen</button></div>`, async ()=>{
    const code = keyFromCode(val('rkin') || $('#rkin')?.value); if(code.length < 40){ alert('Der Schlüssel ist zu kurz – bitte genau abschreiben.'); return false; }
    try{
      const key = await crypto.subtle.importKey('raw', unb64u(code), 'AES-GCM', false, ['decrypt']);
      const x = JSON.parse(td.decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:unb64(o.iv), additionalData: te.encode('finanzen-monat-v1')}, key, unb64(o.ct))));
      setTimeout(async ()=>{ if(!confirm(`Stand vom ${new Date(x.at).toLocaleDateString('de-CH')} wiederherstellen? Was auf diesem Gerät seither erfasst wurde, wird ersetzt.`)) return;
        const keep = {snapYm: D.snapYm, snapWhere: D.snapWhere};
        D = migrate(x.d); Object.assign(D, keep); D.archKey = code; D.settings.archKeyNoted = true; D.sync = {...(D.sync||{}), dirty:true};
        await save(); render(); toastMsg('Sicherung wiederhergestellt'); }, 50);
    }catch(e){ alert('Mit diesem Schlüssel lässt sich die Sicherung nicht öffnen. Bitte den Schlüssel prüfen.'); return false; }
  });
}
vDaten2 = (prev => function(){ const h = prev(); const B = backupState();
  return h + `<div class="card mt"><h3>Sicherung ausserhalb der App</h3>
    <div class="li"><span class="sp"><b>Geräte-Abgleich</b><em class="small muted" style="display:block;font-style:normal">${typeof nasOn === 'function' && nasOn()?'eingerichtet – verschlüsselt auf deinem NAS':B.sync?'eingerichtet – verschlüsselte Kopie ausserhalb des Handys':'nicht eingerichtet – Daten liegen nur auf diesem Gerät'}</em></span><b class="${B.sync || (typeof nasOn === 'function' && nasOn())?'in':'neg'}">${B.sync || (typeof nasOn === 'function' && nasOn())?'✓':'!'}</b></div>
    ${NATIVE?`<div class="li"><span class="sp"><b>Tägliche Sicherung im Handy</b><em class="small muted" style="display:block;font-style:normal">${B.snap?'zuletzt '+esc(String(B.snap).slice(0,10).split('-').reverse().join('.')):'noch keine'} · Dokumente › Finanzen</em></span><b class="${B.snap?'in':'neg'}">${B.snap?'✓':'!'}</b></div>
    <div class="li"><span class="sp"><b>Notfall-Schlüssel aufgeschrieben</b><em class="small muted" style="display:block;font-style:normal">nötig, um eine Sicherung auf einem neuen Handy zu öffnen</em></span><b class="${B.keyOk?'in':'neg'}">${B.keyOk?'✓':'!'}</b></div>`:''}
    <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap">${NATIVE?'<button class="btn sm" data-act="rkshow">Notfall-Schlüssel zeigen</button><button class="btn sm" data-act="rkrestore">Sicherung aus Datei wiederherstellen</button>':''}</div></div>
    <div class="card mt"><h3>Erkennungsbericht</h3><p class="small muted">Zeigt, was die App erkannt hat (Abos, Lohntag, Kategorien, Rechnungen) – <b>ohne Beträge, ohne Namen von Personen, ohne Kontonummern</b>. Zum Weitergeben, wenn etwas nicht richtig erkannt wird.</p>
    <button class="btn sm" data-act="diagrep">Bericht anzeigen und kopieren</button></div>`; })(vDaten2);

/* ---------- Anonymer Erkennungsbericht ---------- */
function diagReport(){
  const L = [], ym = TODAY, pm = ymAdd(TODAY,-1);
  L.push(`Finanzen ${window.APP_BUILD?.version||''} · ${NATIVE?'Android':'PC'} · ${todayIso()}`);
  L.push(`Buchungen: ${D.tx.length} (letzte 90 Tage: ${D.tx.filter(t=>t.d>=dAdd(todayIso(),-90)).length}) · ohne Kategorie im ${ymLabel(pm)}: ${D.tx.filter(t=>t.d.startsWith(pm) && (!t.c || t.c==='_offen') && !isTr(t)).length}`);
  L.push(`Konten: ${D.accounts.filter(a=>!a.archived).length} · Kategorien: ${D.cats.filter(c=>!c.deleted).length} (davon Wallet: ${D.cats.filter(c=>c.wid&&!c.deleted).length}, Wallet ohne Budget-Zuordnung: ${D.cats.filter(c=>c.wid&&!c.deleted&&!c.bud).length})`);
  const B = backupState(); L.push(`Abgleich: ${B.sync?'ja':'nein'} · Sicherung: ${B.snap?'ja':'nein'} · Notfall-Schlüssel notiert: ${B.keyOk?'ja':'nein'}`);
  const pd = nextPayday(), ls = typeof lastSalary==='function' ? lastSalary() : null; L.push(`Lohntag: letzter ${ls?.d||'–'}, nächster ${pd?.d||'–'} (${pd?.src||'–'})`);
  try{ const F = foodCats(), fr = foodReserve(todayIso(), pd?.d || mEnd(TODAY)); L.push(`Essen: ${F.own.length} eigene, ${F.set.size-F.own.length} Wallet-Kategorien · Grundlage ${fr.src}`); }catch(e){}
  L.push(`Abos erfasst: ${(D.abos||[]).length} (${(D.abos||[]).map(a=>aboBrand(a.name)||'eigenes').join(', ')||'–'})`);
  try{ const sc = aboScan(); L.push(`Abo-Erkennung: ${sc.length} Treffer`); for(const r of sc) L.push(`  · ${r.known?r.who:'unbekannter Anbieter'} · ${r.months} Monate · ${r.weekly?'wöchentlich':'monatlich'} · ${aboKnown(r)?'schon erfasst':'neu'}`); }catch(e){ L.push('Abo-Erkennung: Fehler '+e.message); }
  try{ const by = {}; for(const t of D.tx.filter(t=>t.d>=dAdd(todayIso(),-120) && kSpend(t)>0)){ const s = aboText(t); if(/kauf|online|shopping|karten/i.test(s) && !aboBrand(s)){ const k = aboKeyOf(t).split(' ')[0]; by[k] = (by[k]||0)+1; } }
    const top = Object.entries(by).filter(x=>x[1]>=3).length; L.push(`Kartenzahlungen ohne erkannten Anbieter (Schlüssel mit ≥3 Buchungen): ${top}`); }catch(e){}
  L.push(`Rechnungen offen: ${(D.bills||[]).filter(b=>b.status==='offen').length} · ohne Fälligkeit: ${(D.bills||[]).filter(b=>b.status==='offen'&&!b.due).length} · ohne Kategorie: ${(D.bills||[]).filter(b=>b.status==='offen'&&!ownCat(b.cat)).length}`);
  L.push(`Budget ${ymLabel(ym)}: ${D.cats.filter(c=>(C.m[ym]?.plan?.[c.id]||0)>0).length} Kategorien mit Betrag · ergänzt durch Abos/Rechnungen: ${Object.keys(D.obBud||{}).length} Kategorien`);
  try{ const r = reserveInfo(); L.push(`Reserve: ${r.mon.toFixed(1)} Monate · Ziel ${D.settings.notMonate} Monate`); }catch(e){}
  const errs = (()=>{ try{ return JSON.parse(localStorage.getItem(KEY+'.starterr')||'null'); }catch(e){ return null; } })(); if(errs) L.push('Letzter Startfehler: '+String(errs.msg||errs).slice(0,160));
  return L.join('\n');
}

/* ---------- Reserve überall gleich ---------- */
function reserveInfo(){
  const accs = D.accounts.filter(a=>!a.archived && !a.hidden);
  const amt = r2(accs.filter(a=>accGrp(a)==='sparen' || a.notgroschen).reduce((s,a)=>s+Math.max(0, accVal(a)),0));
  const bed = C.bedarf || 1, mon = amt / bed;
  return {amt, bed, mon, target: C.reserveZiel || bed*(D.settings.notMonate||3), goal: D.settings.notMonate||3};
}
coachState = (prev => function(){ const s = prev(); try{ const r = reserveInfo(); s.monthsRes = r.mon; s.reserve = r.amt; }catch(e){} return s; })(coachState);
vHome = (prev => function(){ const h = prev(); try{ const r = reserveInfo();
  return h.replace(/<div><span class="small muted">Reserve<\/span><b class="num">[^<]*<\/b><span class="small muted">[^<]*<\/span><\/div>/,
    `<div><span class="small muted">Reserve</span><b class="num ${r.mon<1?'neg':''}">${r.mon.toFixed(1).replace('.',',')} Monate</b><span class="small muted">CHF ${chf0(r.amt)} · Ziel ${r.goal} Monate</span></div>`); }catch(e){ return h; } })(vHome);

/* ---------- Mitteilungen: Lohntag und bester Zahltag ---------- */
notifyItems = (prev => function(){
  const out = prev(), det = !!D.settings.notifyDetail, now = Date.now(), today = todayIso();
  const at = (d, h) => new Date(d+'T'+String(h).padStart(2,'0')+':00:00').getTime();
  const add = (d, h, title, text, gen) => { const ms = at(d, h); if(ms > now + 60000) out.push({id:1100+out.length, at:ms, title:det?title:'Finanzen', text:det?text:gen}); };
  try{ for(const p of paydays(dAdd(today, 40)).filter(p=>p>today)){
      const bills = (D.bills||[]).filter(b=>b.status==='offen' && billPay(b).opt===p);
      add(p, 9, 'Lohntag', `Heute kommt der Lohn${bills.length?` – ${bills.length} Rechnung${bills.length>1?'en':''} zahlen`:''}. Öffne «Bis zum nächsten Lohn»: Essen sichern, dann Rechnungen und Vorsorge.`, 'Heute ist Lohntag – schau dir an, was zu zahlen ist.'); }
    for(const b of D.bills||[]){ if(b.status!=='offen') continue; const P = billPay(b); if(P.pd || P.opt<=today) continue; if(P.opt===dAdd(P.due,-2)) continue;
      add(P.opt, 8, 'Rechnung heute zahlen', `${b.creditor}: CHF ${chf(b.amount)} (fällig ${dShort(P.due)})`, 'Heute ist der beste Tag, eine Rechnung zu zahlen.'); }
  }catch(e){}
  return out.sort((a,b)=>a.at-b.at).slice(0,48);
})(notifyItems);

/* ---------- Monatsabschluss ---------- */
function closeSteps(pm){
  const tx = D.tx.filter(t=>t.d.startsWith(pm) && !isTr(t)), open = tx.filter(t=>(!t.c || t.c==='_offen') && kSpend(t)>0).length;
  let abos = 0; try{ abos = autoFind().abo.length; }catch(e){}
  const late = (D.bills||[]).filter(b=>b.status==='offen' && b.due && b.due<todayIso()).length;
  const over = D.cats.filter(c=>!c.deleted && !c.wid && (C.m[pm]?.plan?.[c.id]||0)>0 && (C.ist?.[c.id]?.[pm]||0) > (C.m[pm].plan[c.id])*1.02).map(c=>c.name);
  const nm = ymAdd(pm,1), nb = D.cats.reduce((s,c)=>s+(C.m[nm]?.plan?.[c.id]||0),0);
  return [
    {k:'offen', t:`Buchungen zuordnen`, ok:!open, d: open ? `${open} Buchung${open>1?'en':''} im ${ymLabel(pm)} ohne Kategorie` : 'Alle Buchungen haben eine Kategorie', btn: open ? `<button class="btn sm" data-go="zuordnung" data-dlg="cancel">Zuordnen</button>` : ''},
    {k:'abos', t:'Abos bestätigen', ok:!abos, d: abos ? `${abos} mögliche${abos>1?' Abos':'s Abo'} erkannt` : 'Keine neuen Abos', btn: abos ? `<button class="btn sm" data-act="mcabo">Ansehen</button>` : ''},
    {k:'bills', t:'Rechnungen', ok:!late, d: late ? `${late} überfällig` : 'Nichts überfällig', btn: late ? `<button class="btn sm" data-go="rechnungen" data-dlg="cancel">Öffnen</button>` : ''},
    {k:'budget', t:`Budget ${ymLabel(pm)} eingehalten?`, ok:!over.length, d: over.length ? `Überschritten: ${over.slice(0,4).map(esc).join(', ')}${over.length>4?' …':''}` : 'Alle Budgets eingehalten', btn: `<button class="btn sm ghost" data-act="mcbud" data-ym="${pm}">Ansehen</button>`},
    {k:'next', t:`${ymLabel(nm)} startklar`, ok: nb>0, d: nb>0 ? `Budget geplant: CHF ${chf0(nb)}` : 'Für den neuen Monat ist noch kein Budget geplant', btn: `<button class="btn sm ghost" data-act="mcbud" data-ym="${nm}">Budget</button>`}
  ];
}
function closeDialog(pm){
  const st = closeSteps(pm), n = st.filter(s=>!s.ok).length;
  dialog(`<h3>Monatsabschluss ${ymLabel(pm)}</h3><p class="small muted">${n ? `Noch ${n} Punkt${n>1?'e':''} – je ein Tipp.` : 'Alles erledigt.'}</p>
    ${st.map(s=>`<div class="li"><span class="mchip" style="${s.ok?'background:color-mix(in srgb,var(--ok) 16%,var(--card));color:var(--ok)':'background:color-mix(in srgb,var(--warn) 18%,var(--card));color:var(--warn)'}">${s.ok?'✓':'!'}</span><span class="sp"><b>${s.t}</b><em class="small muted" style="display:block;font-style:normal">${s.d}</em></span>${s.btn}</div>`).join('')}
    <div class="acts"><button class="btn" data-dlg="cancel">Später</button><button class="btn pri" data-dlg="ok">Abschluss erledigt</button></div>`,
    ()=>{ (D.settings.mClose ??= {})[pm] = todayIso(); save(); render(); toastMsg(`${ymLabel(pm)} abgeschlossen`); });
}
var closePending = () => { const pm = ymAdd(TODAY,-1), day = +todayIso().slice(8); return day<=12 && !D.settings.mClose?.[pm] && D.tx.some(t=>t.d.startsWith(pm)) ? pm : null; };
document.addEventListener('click', e=>{
  const a = e.target.closest('[data-act="mcabo"],[data-act="mcbud"],[data-act="mclose"],[data-act="rkshow"],[data-act="rkrestore"],[data-act="diagrep"],[data-act="bkhide"]'); if(!a || !D) return;
  e.stopPropagation(); e.preventDefault(); const k = a.dataset.act;
  if(k==='mcabo'){ $('#dlg')?.close(); setTimeout(()=>autoDialog(['abo']), 60); }
  else if(k==='mcbud'){ $('#dlg')?.close(); S.view = 'budget'; S.ym = a.dataset.ym; S.year = S.ym.slice(0,4); render(); }
  else if(k==='mclose') closeDialog(a.dataset.ym);
  else if(k==='rkshow') recoveryDialog();
  else if(k==='rkrestore') restoreFromFile();
  else if(k==='bkhide'){ D.settings.bkHideUntil = dAdd(todayIso(), 30); save(); render(); }
  else if(k==='diagrep'){ const t = diagReport(); dialog(`<h3>Erkennungsbericht</h3><p class="small muted">Ohne Beträge, ohne Namen von Personen, ohne Kontonummern.</p><textarea id="diagt" rows="14" style="width:100%;font:12px/1.4 ui-monospace,monospace" readonly>${esc(t)}</textarea>
      <div class="acts"><button class="btn" data-dlg="cancel">Schliessen</button><button class="btn pri" data-act="diagcopy">Kopieren</button></div>`); }
}, true);
document.addEventListener('click', e=>{ const a = e.target.closest('[data-act="diagcopy"]'); if(!a) return; e.stopPropagation(); e.preventDefault();
  const t = $('#diagt')?.value || ''; (navigator.clipboard?.writeText(t) || Promise.reject()).then(()=>toastMsg('Bericht kopiert'), ()=>{ $('#diagt')?.select(); document.execCommand?.('copy'); toastMsg('Bericht kopiert'); }); }, true);

/* ---------- Heute-Karte ---------- */
function todayCard(){
  let P; try{ P = payCycle(); }catch(e){ return ''; }
  const today = todayIso(), todo = [];
  const late = (D.bills||[]).filter(b=>b.status==='offen' && b.due && b.due<today);
  const payNow = (D.bills||[]).filter(b=>b.status==='offen' && !(b.due && b.due<today) && billPay(b).opt<=today);
  for(const b of late) todo.push(`<b class="neg">Überfällig:</b> ${esc(b.creditor)} CHF ${chf0(b.amount)}`);
  for(const b of payNow) todo.push(`Rechnung zahlen: ${esc(b.creditor)} CHF ${chf0(b.amount)} <span class="muted">(spätestens ${dShort(billPay(b).latest)})</span>`);
  for(const x of P.pay.filter(x=>x.d===today && x.k!=='bill').slice(0,3)) todo.push(`Heute geplant: ${esc(x.n)} CHF ${chf0(x.v)}`);
  const open7 = D.tx.filter(t=>t.d>=dAdd(today,-7) && (!t.c || t.c==='_offen') && kSpend(t)>0 && !isTr(t)).length; if(open7) todo.push(`${open7} neue Buchung${open7>1?'en':''} ohne Kategorie <a class="link" data-go="zuordnung">zuordnen</a>`);
  const pm = closePending(); if(pm) todo.push(`Monatsabschluss ${ymLabel(pm)} <a class="link" data-act="mclose" data-ym="${pm}">starten</a>`);
  const after = r2(P.liquid - P.sumPay - P.food.v), perDay = after / Math.max(1, P.days);
  const lvl = after < 0 || late.length ? 'bad' : perDay < 20 || todo.length > 2 ? 'warn' : 'ok';
  const col = lvl==='bad' ? 'var(--bad)' : lvl==='warn' ? 'var(--warn)' : 'var(--ok)', word = lvl==='bad' ? 'Achtung' : lvl==='warn' ? 'Aufpassen' : 'Alles im grünen Bereich';
  return `<div class="card todaycard" style="border-left:4px solid ${col};margin-bottom:12px">
    <div class="row" style="align-items:baseline"><h3 class="sp" style="margin:0">Heute</h3><b style="color:${col}">${word}</b></div>
    <div class="row" style="gap:16px;margin:8px 0;flex-wrap:wrap">
      <div><span class="small muted">heute frei</span><br><b class="num" style="font-size:20px;${perDay<0?'color:var(--bad)':''}">CHF ${chf0(perDay)}</b></div>
      <div><span class="small muted">bis Lohn ${P.pd?dShort(P.pd.d):''}</span><br><b class="num" style="font-size:20px;${after<0?'color:var(--bad)':''}">CHF ${chf0(after)}</b></div>
      <div><span class="small muted">Essen gesichert</span><br><b class="num" style="font-size:20px;color:var(--ok)">CHF ${chf0(P.food.v)}</b></div></div>
    ${todo.length ? `<ul class="small" style="margin:4px 0 0;padding-left:18px">${todo.slice(0,6).map(t=>`<li>${t}</li>`).join('')}</ul>` : '<p class="small muted" style="margin:0">Heute ist nichts zu erledigen.</p>'}
    <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm ghost" data-act="lohnplan">Bis zum nächsten Lohn ›</button></div></div>`;
}
function backupNag(){
  const B = backupState(), nas = typeof nasOn === 'function' && nasOn(); if((nas && !NATIVE) || B.sync || (D.settings.bkHideUntil && D.settings.bkHideUntil > todayIso())) return '';
  if(NATIVE && (nas || (B.snap && B.keyOk))){ const n = D.backupAt ? dDiff(D.backupAt.slice(0,10), todayIso()) : null; if(n != null && n < 35) return '';     // einmal pro Monat an die Kopie ausserhalb des Handys erinnern
    return `<div class="hint" style="display:block;margin-bottom:12px"><b>Kopie ausserhalb des Handys:</b> ${n == null ? 'noch keine' : `die letzte ist ${n} Tage alt`}. Geht das Handy verloren, hilft nur sie.
      <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn sm pri" data-act="export">Sicherungsdatei speichern</button><button class="btn sm ghost" data-act="bkhide">Später</button></div></div>`; }
  return `<div class="hint" style="display:block;margin-bottom:12px"><b>Deine Daten liegen nur auf diesem ${NATIVE?'Handy':'PC'}.</b> ${NATIVE?'Geht das Handy verloren oder wird die App gelöscht, sind sie weg.':''} Richte den Geräte-Abgleich ein${NATIVE?' oder schreib den Notfall-Schlüssel für die tägliche Sicherung auf':''}.
    <div class="row" style="gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn sm pri" data-go="daten">Sicherung einrichten</button><button class="btn sm" data-act="export">Sicherungsdatei speichern</button>${NATIVE?'<button class="btn sm" data-act="rkshow">Notfall-Schlüssel</button>':''}<button class="btn sm ghost" data-act="bkhide">Später</button></div></div>`;
}
render = (prev => function(){ const r = prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view==='start' && !$('#main .todaycard')){ const m = $('#main'); if(m){ const anchor = m.querySelector(':scope > .hubtabs, :scope > .stabs');
      const nag = backupNag(), h = nag + todayCard(); anchor ? anchor.insertAdjacentHTML('afterend', h) : m.insertAdjacentHTML('afterbegin', h);
      if(nag) document.querySelector('.banner [data-act="export"]')?.closest('.banner')?.remove(); } } }catch(e){ console.warn(e); }
  return r; })(render);
