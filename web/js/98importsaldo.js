/* ---------- Kontostand nach dem Hochladen: jede neue Buchung zählt (2.1.3) ----------
   Fehler bis 2.1.2: Ein eingetragener Kontostand (von Hand, aus Wallet, «Kontostand anpassen») galt als «enthält alle
   Buchungen bis zu seinem Datum». Neu hochgeladene Buchungen mit Datum bis zu diesem Tag veränderten den Kontostand
   darum nicht. Beispiel: Stand am 21.12. eingetragen, danach die PostFinance-Datei vom 6.–21.12. hochgeladen →
   50 neue Buchungen, Kontostand unverändert. Ebenso bei Konten ohne Stand für Buchungen vor dem Startmonat.
   Wunsch des Besitzers (21.12.2026): Jedes Hochladen verändert den Kontostand um das Plus und Minus der neuen Buchungen.
   Regel jetzt:
   – Enthält die Datei den Kontostand (UBS, Revolut) oder trägst du beim Hochladen «Kontostand heute» ein, gilt dieser
     (das ist der Stand der Bank – genauer geht es nicht).
   – Sonst verändert jede neue Buchung den Kontostand: Buchungen, die vor dem eingetragenen Stand liegen, werden zum
     Stand dazugerechnet (Anker + Summe; bei Konten ohne Stand: Anfangsstand + Summe).
   – Der Abschluss zeigt pro Konto «vorher → nachher» und die Veränderung. Falls der eingetragene Stand die Buchungen doch
     schon enthielt, nimmt «Zurücknehmen» genau diese Anpassung zurück. */
const ISA = { before: null, adj: [] };
const isaLive = id => { try{ const a = D.accounts.find(x => x.id === id); return a ? r2(+accValRaw(a) || 0) : NaN; }catch(e){ return NaN; } };
fiApply = (prev => function(P, X){
  const have = new Set(D.tx.map(t => t.id)); ISA.before = Object.fromEntries(D.accounts.map(a => [a.id, isaLive(a.id)])); ISA.adj = []; ISA.inc = [];
  const bal0 = JSON.parse(JSON.stringify(D.bal || {}));
  const want = (typeof IS === 'object' && IS.want) || {};
  const fileSaldo = new Set(); try{ for(const a of P.accs){ const acc = X.perAcc[a.key]?.acc; if(acc && bkEndSaldo(a.list, a)) fileSaldo.add(acc); } }catch(e){}
  const r = prev.apply(this, arguments);
  try{ const added = D.tx.filter(t => !have.has(t.id) && t.imp && t.bacc && !t.pend), by = {};
    for(const t of added) (by[t.bacc] ??= []).push(t);
    // Ersetzt die Bankzeile einen eigenen Eintrag, der im Stand schon enthalten war (nicht dazugezählt), ist sie nichts Neues
    const inStand = t => { const o = (D.txArchiv || []).findLast(q => q.dupOf === t.id && q.archWhy === 'ersetzt-durch-bank'), an = bal0[t.bacc];
      return !!(o && an) && !(o.d > an.d || (an.late && o.id in an.late) || (o.d === an.d && an.ids && !an.ids.includes(o.id))); };
    for(const [acc, L] of Object.entries(by)){ if(fileSaldo.has(acc) || acc in want) continue;   // Stand der Bank vorhanden → der gilt
      // Buchungen vom selben Tag wie der Stand zählen schon (2.0.1, gemerkte ids); hier nur die davor
      const a = D.accounts.find(x => x.id === acc); if(!a) continue; const an = D.bal?.[acc];
      // Eingetragener Stand (2.4.0): Er enthält alles bis zu diesem Zeitpunkt. Ältere Buchungen aus der Datei zählen nicht nochmals.
      if(an?.ok){ const rows = X.rows.filter(r => r.acc === acc && !r.m), inc = [], late = [];
        for(const t of L){ const i = rows.findIndex(r => r.x.d === t.d && Math.abs(r.x.sa - t.sa) < 0.011), R0 = i >= 0 ? rows.splice(i, 1)[0] : null, x = R0?.x || {}; if(inStand(t)) continue;
          const d = x.d2 && x.d2 > t.d ? x.d2 : t.d;                                                  // Kreditkarte: massgebend ist der Buchungstag
          const uz = d === an.d && !an.full && t.d === an.d ? kbZeit(an) : ''; if(uz && t.tm){ if(t.tm.slice(0, 5) <= uz) an.ids.push(t.id); continue; }        // Uhrzeit bekannt: genau vor oder nach dem Stand
          if(kbNeu(an, R0?.a?.key, d)){ if(t.d < an.d) late.push(t); continue; }                       // 2.13.1: fehlte in der letzten Datei → sicher neu
          if(d < an.d || keHas(an, d) || (an.z && d === an.d && !an.full)){ inc.push(t); if(t.d === an.d) an.ids.push(t.id); } else if(t.d < an.d) late.push(t); }
        if(late.length) nfCount(an, acc, late);
        if(inc.length) ISA.inc.push({ acc, ids: inc.map(t => t.id), n: inc.length, d: an.d, sum: r2(inc.reduce((s, t) => s + nfEff(t, acc), 0)) });
        if(late.length || inc.length) ISA.touch = 1; continue; }
      const hidden = an ? L.filter(t => t.d < an.d || (t.d === an.d && !an.ids)).filter(t => !inStand(t)) : L.filter(t => t.d.slice(0, 7) < (a.startYm || '0000-00'));
      const sum = r2(hidden.reduce((s, t) => s + nfEff(t, acc), 0)); if(!hidden.length || Math.abs(sum) < 0.005) continue;
      if(an) nfCount(an, acc, hidden); else a.start = r2((+a.start || 0) + sum);
      ISA.adj.push({ acc, sum, ids: hidden.map(t => t.id), n: hidden.length, d: an ? an.d : null, anchor: !!an }); }
    if(ISA.adj.length || ISA.touch){ ISA.touch = 0; try{ if(typeof _atC === 'object') _atC.clear(); }catch(e){} calc(); save(); } }catch(e){ console.warn('isa', e); }
  return r; })(fiApply);
// Abschluss: Kontostand vorher → nachher, Veränderung, und falls angepasst: erklären und zurücknehmen können
fiDone = (prev => function(){ const r = prev.apply(this, arguments);
  // fiDone läuft noch innerhalb von fiApply – die Anpassung oben folgt erst danach. Darum erst kurz später anzeigen.
  try{ const B = ISA.before; ISA.before = null; if(!B) return r;
    setTimeout(() => { try{ const box = $('#dlgbody'); if(!box || !$('#dlg')?.open) return; const adj = ISA.adj.slice(), inc = (ISA.inc || []).slice();
      const rows = D.accounts.filter(a => !a.archived).map(a => { const b = B[a.id], n = isaLive(a.id); if(!isFinite(b) || !isFinite(n) || (Math.abs(n - b) < 0.005 && !adj.some(x => x.acc === a.id))) return '';
        const d = r2(n - b), cur = accCur(a) || 'CHF';
        return `<div class="li small" style="gap:8px"><span class="sp"><b>${esc(a.name)}</b><em class="muted" style="display:block;font-style:normal">vorher ${esc(cur)} ${chf(b)}</em></span><span class="num"><b>${esc(cur)} ${chf(n)}</b><br><span class="${d >= 0 ? 'pos' : 'neg'}">${d >= 0 ? '+' : '−'}${chf(Math.abs(d))}</span></span></div>`; }).filter(Boolean).join('');
            // bisherige Liste «Kontostände» behält «laut Datei …»; ihr Betrag rechts war der eingetragene Stand, nicht der aktuelle → entfernen
      [...box.querySelectorAll('h4')].filter(h => h.textContent.trim() === 'Kontostände').forEach(h => { const l = h.nextElementSibling; if(l?.classList.contains('list')) l.querySelectorAll(':scope > .li > .num').forEach(n => n.remove()); });
      const info = adj.length ? `<p class="small" style="margin:6px 0 0">${adj.map(x => { const a = D.accounts.find(y => y.id === x.acc); return `<b>${esc(a?.name || '')}</b>: ${x.n} neue Buchung${x.n > 1 ? 'en' : ''} ${x.anchor ? `vor deinem eingetragenen Stand vom ${dShort(x.d)}` : 'vor dem Startmonat'} (${x.sum >= 0 ? '+' : '−'}${chf(Math.abs(x.sum))}) zum Kontostand dazugerechnet.`; }).join(' ')}
        <br><button class="btn sm" data-act="isaundo" style="margin-top:6px">Stand enthielt sie schon – zurücknehmen</button></p>` : '';
      const acts = box.querySelector('.acts'); if(acts && inc.length) acts.insertAdjacentHTML('beforebegin', inc.map(x => `<p class="small" data-isainc><b>${esc(accName(x.acc))}: Kontostand bleibt.</b> ${x.n} Buchung${x.n > 1 ? 'en waren' : ' war'} in deinem Stand vom ${esc(dShort(x.d))} schon enthalten.<br><button class="btn sm ghost" data-act="isacount" data-acc="${esc(x.acc)}">Nicht enthalten – doch einrechnen (${x.sum >= 0 ? '+' : '−'}${chf(Math.abs(x.sum))})</button></p>`).join(''));
      S._isaInc = inc; if(acts && (rows || info)) acts.insertAdjacentHTML('beforebegin', `<h4 style="margin:10px 0 4px">Kontostand in der App</h4>${rows ? `<div class="list isalist">${rows}</div>` : ''}${info}
`);
      S._isaUndo = adj; }catch(e){ console.warn('isa', e); } }, 80); }catch(e){ console.warn('isa', e); }
  return r; })(fiDone);
document.addEventListener('click', e => { const b = e.target.closest?.('[data-act="isaundo"]'); if(!b || !D) return; e.preventDefault(); e.stopPropagation();
  const adj = S._isaUndo || []; for(const x of adj){ const a = D.accounts.find(y => y.id === x.acc); if(!a) continue;
    if(x.anchor && D.bal?.[x.acc]) { nfUncount(D.bal[x.acc], x.ids); nfMark(x.acc); } else if(!x.anchor) a.start = r2((+a.start || 0) - x.sum); }
  S._isaUndo = null; calc(); save(); b.closest('p')?.insertAdjacentHTML('afterend', '<p class="small pos" style="margin:4px 0 0">Zurückgenommen – der eingetragene Stand gilt wieder.</p>'); b.remove(); }, true);
