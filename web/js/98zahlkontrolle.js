/* ---------- Zahlungskontrolle: Was diesen Monat noch nicht bezahlt ist ----------
   Grundlage: geplante Zahlungen (Daueraufträge, Abos, auch die beim Bankabgleich erkannten) und offene
   Rechnungen. Eine geplante Zahlung gilt als bezahlt, sobald eine passende Buchung da ist (planPaid:
   gleiche Kategorie oder Stichwort, Betrag ± 15 %, ± 6 Tage) – nach dem Hochladen der Kontoauszüge also
   automatisch. Überfällig ist eine geplante Zahlung 2 Tage nach ihrem Datum (Bank bucht teils später),
   eine Rechnung am Tag nach der Fälligkeit.
   Anzeige: Karte auf der Startseite (nur wenn etwas offen ist).
   Mitteilungen (Android, wenn eingeschaltet): pro überfälliger Zahlung einmal (18:00 am Tag, an dem sie
   überfällig wird) und 3 Tage vor Monatsende eine Übersicht, falls noch etwas offen ist. Ids ab 1950. */
var ZK_GRACE = 2;
function zkItems(ym){
  ym = ym || TODAY; const from = ym + '-01', to = mEnd(ym), today = todayIso(), out = [];
  for(const x of planOcc(from, to)){
    const over = dAdd(x.d, ZK_GRACE) <= today;
    out.push({key:'p:' + x.plan + ':' + x.d, kind:'plan', d:x.d, n:x.n, v:Math.abs(x.v), inc:x.v < 0, over, overAt:dAdd(x.d, ZK_GRACE), go:'plaene'});
  }
  for(const b of D.bills || []){ if(b.status !== 'offen' || !b.due || b.due > to) continue;
    out.push({key:'b:' + b.id, kind:'bill', d:b.due, n:b.creditor || 'Rechnung', v:Math.abs(+b.amount || 0), inc:false, over:b.due < today, overAt:dAdd(b.due, 1), go:'rechnungen', id:b.id}); }
  return out.sort((a, b) => a.d.localeCompare(b.d));
}
function zkSum(L){ return sumRp(L.filter(x => !x.inc).map(x => x.v)); }   // sumRp gibt schon Franken zurück
function cardZahlkontrolle(){
  const L = zkItems(); if(!L.length) return '';
  const over = L.filter(x => x.over), rest = L.filter(x => !x.over), row = x => `<div class="li small zkli${x.over ? ' zkover' : ''}" data-go="${x.go}">
      <span class="sp"><b>${esc(x.n)}</b><em class="muted" style="display:block;font-style:normal">${x.kind === 'bill' ? 'Rechnung' : x.inc ? 'Einnahme' : 'Geplante Zahlung'} · ${x.over ? (x.inc ? 'fehlt seit ' : 'fällig seit ') : ''}${dShort(x.d)}</em></span>
      <span class="num">${x.inc ? '+' : ''}CHF ${chf(x.v)}</span></div>`;
  return `<section class="card zkcard" id="zkcard"><h3>Noch offen im ${esc(MN[+TODAY.slice(5) - 1])}</h3>
    <p class="small muted" style="margin-top:-4px">${over.length ? `<b class="zkbad">${over.length} überfällig</b> · ` : ''}${rest.length} noch ausstehend · Ausgaben zusammen CHF ${chf(zkSum(L))}</p>
    <div class="list">${over.map(row).join('')}${rest.slice(0, over.length ? 3 : 5).map(row).join('')}</div>
    ${rest.length > (over.length ? 3 : 5) ? `<p class="small muted">… und ${rest.length - (over.length ? 3 : 5)} weitere</p>` : ''}
    <p class="small muted">Bezahlt wird automatisch erkannt, sobald die Buchung in der App ist (z. B. nach dem Hochladen der Kontoauszüge).</p></section>`;
}
vStart = (prev => function(){ const h = prev.apply(this, arguments);
  try{ if((S.stab || 'konten') !== 'konten' || h.includes('id="zkcard"')) return h; const c = cardZahlkontrolle(); return c ? h.replace('<div class="agrid home">', `<div class="agrid home">${c}`) : h; }catch(e){ console.warn(e); return h; } })(vStart);
function zkNotify(){
  const out = [], det = !!D.settings.notifyDetail, now = Date.now(), at = (d, h) => new Date(d + 'T' + String(h).padStart(2, '0') + ':00:00').getTime();
  const add = (ms, title, text, gen) => { if(ms > now + 60000) out.push({id:1950 + out.length, at:ms, title:det ? title : 'Finanzen', text:det ? text : gen}); };
  const L = zkItems();
  for(const x of L) if(!x.over) add(at(x.overAt, 18), x.inc ? 'Einnahme fehlt' : 'Noch nicht bezahlt', `${x.n}: CHF ${chf(x.v)} (${dShort(x.d)})`, x.inc ? 'Eine erwartete Einnahme ist noch nicht eingegangen.' : 'Eine Zahlung ist noch nicht bezahlt.');
  // 3 Tage vor Monatsende: was im Monat noch offen ist (inkl. der Zahlungen der letzten Tage)
  if(L.length) add(at(dAdd(mEnd(TODAY), -3), 18), 'Bis Monatsende noch offen', `${L.length} Zahlung${L.length > 1 ? 'en' : ''}, zusammen CHF ${chf(zkSum(L))}`, 'Bis Monatsende ist noch etwas offen.');
  return out.slice(0, 40);
}
notifyItems = (prev => function(){ const r = prev.apply(this, arguments); try{ return r.concat(zkNotify()); }catch(e){ console.warn(e); return r; } })(notifyItems);
