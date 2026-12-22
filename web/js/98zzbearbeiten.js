/* ---------- Bestehende Buchungen bearbeiten (2.4.0) ----------
   Fehler (vom Besitzer am 22.12.2026 gemeldet): Beim Antippen einer Buchung war «alles leer».
   • Buchungen ohne Kategorie öffneten die Seite «Zuordnung» statt der Buchung.
   • Bei Buchungen aus der Bankdatei las der Dialog die Felder der von Hand erfassten: Überträge zeigten Betrag 0.00 und
     keine Kategorie, dazu bei allen das Hauptkonto statt ihres Kontos. Ein geänderter Betrag hatte keine Wirkung.
   Jetzt: Antippen öffnet immer die Buchung mit allen Angaben (Art, Betrag, Konto, Gegenkonto, Kategorie, Datum, Text), und jede
   Änderung gilt überall. Der Ausweis der Bankzeile (t.bkd) bleibt: Dieselbe Datei nochmals hochladen ergibt nichts Doppeltes. */
var BE = { t: null, ty: '' };
window.addEventListener('click', e => { const r = e.target.closest?.('#main [data-act="mapcats"][data-id]'); if(!r || !D || S.wlSel) return;
  const t = D.tx.find(x => x.id === r.dataset.id); if(!t) return; e.preventDefault(); e.stopImmediatePropagation(); txDialog(t); }, true);
// Vor dem Speichern: gewählte Art merken. Eine Gutschrift darf auch eine Ausgaben-Kategorie haben (Rückerstattung).
window.addEventListener('click', e => { if(!e.target.closest?.('#dlg [data-dlg="ok"]') || !$('#fa') || !BE.t) return;
  BE.ty = document.querySelector('#dlg .ttype button.on')?.dataset.tt || 'out'; if(BE.ty === 'in' && $('#fc')?.value !== '_inc') S.txType = 'out'; }, true);
txDialog = (prev => function(t, preset = {}, onDone){
  if(t === undefined){ toastMsg('Diese Buchung gibt es nicht mehr. Die Liste wird neu geladen.'); render(); return; }
  if(!t || !t.imp){ BE.t = null; const r = prev.apply(this, arguments); if(t) beNone(t); return r; }
  const home = ggHome(t), o = { sa: +t.sa || 0, d: t.d, c: t.c, acc: t.acc, home, other: beOther(t) };
  const r = prev.call(this, t, preset, x => { beSave(x, o); BE.t = null; onDone?.(x); });
  BE.t = t; try{ beFill(t, o); }catch(e){ console.warn('be', e); } return r; })(txDialog);
function beOther(t){ if(!isTr(t)) return ''; const g = D.tx.find(x => x.gg === t.id) || (t.gg && D.tx.find(x => x.id === t.gg)); return g ? ggHome(g) : ggTarget(t) || ''; }
function beNone(t){ const s = $('#fc'); if(s && t.c === '_offen'){ if(![...s.options].some(q => q.value === '_offen')) s.insertAdjacentHTML('afterbegin', '<option value="_offen">Ohne Kategorie</option>'); s.value = '_offen'; } }
function beFill(t, o){
  const ty = isTr(t) ? 'tr' : o.sa > 0 ? 'in' : 'out', fk = $('#fk'), fto = $('#fto'), fc = $('#fc');
  for(const id of [o.home, o.other]) if(id && ![...fk.options].some(q => q.value === id)){ const h = `<option value="${esc(id)}">${esc(accName(id))}</option>`; fk.insertAdjacentHTML('beforeend', h); fto?.insertAdjacentHTML('beforeend', h); }
  document.querySelector(`#dlg .ttype [data-tt="${ty}"]`)?.click();
  $('#fa').value = chf(Math.abs(o.sa));
  if(ty === 'tr'){ for(const s of [fk, fto]) if(s) s.insertAdjacentHTML('afterbegin', '<option value="">– unbekannt –</option>'); fk.value = o.sa < 0 ? o.home : o.other; fto.value = o.sa < 0 ? o.other : o.home; }
  else { fk.value = o.home; if([...fc.options].some(q => q.value === t.c)) fc.value = t.c; }
  beNone(t);
  const h = document.querySelector('#dlgbody p.small.muted'); if(h && /belastet dieses Konto direkt/.test(h.textContent)) h.textContent = 'Diese Buchung kommt aus der Bankdatei. Du kannst alles anpassen; die Datei nochmals hochladen ändert deine Anpassung nicht.'; }
function beSave(x, o){
  const ty = BE.ty || 'out', v = r2(Math.abs(+x.ta || +x.a || 0)), z = zuId(x.sa === o.sa ? { ...x, d: o.d } : x, o.home);
  let home = val('fk') || o.home, sign = ty === 'in' ? 1 : -1, other = '';
  if(ty === 'tr'){ const from = val('fk'), to = val('fto'); home = [from, to].includes(o.home) ? o.home : from || to || o.home;
    sign = from === to ? Math.sign(o.sa) || -1 : home === from ? -1 : 1; other = from === to ? '' : home === from ? to : from; }
  if(z && !x.bkd?.[o.home]) (x.bkd ??= {})[o.home] = z.k ? z : { ...z, k: zuKey(x.bt || x.n) };            // Bankzeile vor der Änderung festhalten
  const sa = r2(sign * v), moved = home !== o.home || Math.abs(sa - o.sa) > 0.004;
  if(x.ocur && isFinite(x.oa) && o.sa) x.oa = home === o.home ? r2(+x.oa * sa / o.sa) : undefined; if(x.oa === undefined){ delete x.oa; delete x.ocur; }
  x.sa = sa; x.bacc = home; x.acc = o.acc || mainAcc().id; delete x.ta;
  if(ty === 'tr'){ x.c = BK_TRANSFER; x.a = 0; if(other !== o.other){ if(other) x.ggo = other; else delete x.ggo; delete x.ggd; } if(sa < 0 && other) x.toAcc = other; else delete x.toAcc; }
  else { x.c = val('fc') || x.c || '_offen'; x.a = x.c === '_inc' ? Math.abs(sa) : -sa; delete x.toAcc; delete x.ggo; }
  if(x.gg && (moved || x.c !== o.c)){ delete x.gg; x.ggx = 1; }                                              // selbst angepasste Gegenbuchung gehört jetzt dem Besitzer
  try{ if(typeof _atC === 'object') _atC.clear(); TXI = null; }catch(e){} }
