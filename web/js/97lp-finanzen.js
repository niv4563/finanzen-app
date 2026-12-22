/* ---------------------------------------------------------------------
   LifePilot-Anbindung von «Finanzen» (Pflichtenheft §7, §22, §55–§57)
   Standardmässig AUS. Aktiv nur, wenn beim Bauen Serveradressen erlaubt wurden
   (LIFEPILOT_ORIGINS) und du sie unter Einstellungen › LifePilot einschaltest.
   - Sicherheitsstatus: bestätigter Lockdown, fehlende Freigabe oder gesperrtes Gerät → Sperrbildschirm (gilt auch offline);
     LifePilot nicht erreichbar → «Finanzen» läuft normal weiter, nur der Austausch pausiert (ADR-0006)
   - sendet NUR das Lebensmittelbudget (Plan, Rest, Status) – nie Konten, Lohn, Buchungen
   - empfängt Einkaufskosten von MenuPilot als Vormerkung (nie automatisch gebucht);
     passende Bankbuchung = erledigt, Barzahlung nur nach deiner Bestätigung
   --------------------------------------------------------------------- */
var LP_ORIGINS = (window.APP_BUILD && Array.isArray(window.APP_BUILD.lifepilot)) ? window.APP_BUILD.lifepilot : [];
var LP_FOOD = 'lebensmittel';
var lpClient = (typeof LifePilot !== 'undefined') ? LifePilot.createClient({ app: 'finanzen', allowedOrigins: LP_ORIGINS, onLock: (v, why) => lpOverlay(v, why) }) : null;

function lpOverlay(on, why){
  let el = document.getElementById('lplock');
  const others = [...document.body.children].filter(x => x.id !== 'lplock');
  if(on){
    if(!el){ el = document.createElement('div'); el.id = 'lplock'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-modal', 'true');
      el.style.cssText = 'position:fixed;inset:0;z-index:2147483647;background:#111;color:#fff;display:flex;align-items:center;justify-content:center;padding:24px;text-align:center;font:16px system-ui,sans-serif';
      document.body.appendChild(el); }
    // Neutraler Hinweis ohne vertrauliche Inhalte (§39)
    el.innerHTML = '<div><h2 style="margin:0 0 8px">LifePilot ist gesperrt</h2><p style="margin:0;opacity:.85">' +
      (why === 'device_blocked' ? 'Dieses Gerät ist gesperrt.' : why === 'not_released' ? 'Diese App ist noch nicht wieder freigegeben. Die Freigabe erfolgt nur manuell durch den Systeminhaber.' : 'Sicherheitssperre aktiv. Die Wiederfreigabe erfolgt nur manuell durch den Systeminhaber.') +
      '</p><button id="lpretry" style="margin-top:16px;padding:10px 16px">Erneut prüfen</button></div>';
    others.forEach(x => { x.inert = true; });
  } else if(el){ el.remove(); others.forEach(x => { x.inert = false; }); }
}

/** Lebensmittelbudget des laufenden Monats aus der bestehenden Rechnung (calc), in Rappen. null = nichts senden. */
function lpBudget(){
  if(!D?.cats?.some(c => c.id === LP_FOOD)) return null;
  const R = calc(), ym = TODAY, m = R.m?.[ym];
  const plan = m?.plan?.[LP_FOOD];
  if(typeof plan !== 'number' || !(plan > 0)) return null;                 // kein Budget → nichts (keine Scheinpräzision)
  const ist = R.ist?.[LP_FOOD]?.[ym] || 0;
  const last = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate();
  return LifePilot.foodBudgetPayload({ period_start: ym + '-01', period_end: ym + '-' + String(last).padStart(2, '0'),
    budget_minor: Math.round(plan * 100), spent_minor: Math.round(Math.max(0, -ist) * 100), as_of: new Date().toISOString() });
}

/** Vormerkung ↔ Bankbuchung (gleiche Kategorie, Betrag ± 5 Rp., 0–3 Tage später). Wie FinanceInbox im lifepilot-Repository. */
function lpMatch(c){
  if(c.kind !== 'actual') return null;
  const booked = D.tx.find(t => t.lpRef === c.purchase_ref); if(booked) return { status: 'manual', tx: booked.id };
  const hits = D.tx.filter(t => t.c === LP_FOOD && !t.lpRef && Math.abs(Math.round(-t.a * 100) - c.amount_minor) <= 5 &&
    (Date.parse(t.d) - Date.parse(c.date)) / 864e5 >= 0 && (Date.parse(t.d) - Date.parse(c.date)) / 864e5 <= 3);
  return hits.length === 1 ? { status: 'matched_bank', tx: hits[0].id } : hits.length > 1 ? { status: 'needs_review' } : { status: 'pending' };
}

/** Empfang (Kontrollstufe 3): nur MenuPilot, nur dieser Vertrag, Felder prüfen, höhere Revision gewinnt. */
function lpReceive(m){
  if(m.message_type !== 'menu.food-costs.v1' || m.verified_source !== 'menupilot') return true;   // quittieren, aber ignorieren
  const p = m.payload || {};
  const ok = /^[0-9a-f-]{36}$/i.test(p.purchase_ref) && ['planned', 'actual'].includes(p.kind) && /^\d{4}-\d{2}-\d{2}$/.test(p.date) &&
    Number.isSafeInteger(p.amount_minor) && p.amount_minor >= 0 && p.currency === 'CHF' && Number.isSafeInteger(p.rev);
  if(!ok) return true;
  D.lpCosts ||= {};
  const cur = D.lpCosts[p.purchase_ref];
  if(cur && cur.rev >= p.rev) return true;                                  // Duplikat / alt
  if(cur && D.tx.some(t => t.lpRef === p.purchase_ref)) return true;        // schon gebucht → Änderung nur manuell
  D.lpCosts[p.purchase_ref] = { purchase_ref: p.purchase_ref, kind: p.kind, date: p.date, amount_minor: p.amount_minor, merchant: String(p.merchant || '').slice(0, 60), rev: p.rev, received_at: new Date().toISOString() };
  return true;
}

/** Datei-Import (kostenlos, ohne Server): Finanzexport von MenuPilot, Abschnitt «lifepilot» (menu.food-costs.v1).
    Die Datei gilt als nicht vertrauenswürdig: Grösse, Format und jedes Feld werden geprüft (§50, Kontrollstufe 3).
    Ergebnis: Vormerkungen (nie automatisch gebucht); derselbe Import zweimal hat keine Wirkung. */
function lpImport(text){
  if(typeof text !== 'string' || text.length > 1024 * 1024) return { ok: false, reason: 'Datei zu gross oder ungültig' };
  let o; try{ o = JSON.parse(text); }catch(e){ return { ok: false, reason: 'Keine gültige JSON-Datei' }; }
  const lp = o && (o.schema === 'menu.food-costs.v1' ? o : o.lifepilot);
  if(!lp || lp.schema !== 'menu.food-costs.v1' || !Array.isArray(lp.entries)) return { ok: false, reason: 'Kein MenuPilot-Finanzexport (Abschnitt «lifepilot» fehlt – MenuPilot ab Version 2.8.1)' };
  if(lp.entries.length > 500) return { ok: false, reason: 'Zu viele Einträge' };
  const asOf = typeof lp.as_of === 'string' && /Z$/.test(lp.as_of) && !isNaN(Date.parse(lp.as_of)) ? lp.as_of : null;
  if(!asOf) return { ok: false, reason: 'Exportzeitpunkt fehlt' };
  const isDate = v => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) === v;
  let added = 0, updated = 0, same = 0, skipped = 0, invalid = 0;
  D.lpCosts ||= {};
  for(const e of lp.entries){
    const ok = e && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(e.purchase_ref) && ['planned', 'actual'].includes(e.kind) && isDate(e.date) &&
      Number.isSafeInteger(e.amount_minor) && e.amount_minor >= 0 && e.amount_minor <= 200000 && e.currency === 'CHF' &&
      ['lebensmittel', 'auswaerts'].includes(e.budget_category ?? 'lebensmittel') && Object.keys(e).every(k => ['purchase_ref', 'trip_ref', 'kind', 'date', 'amount_minor', 'currency', 'budget_category', 'merchant', 'rev'].includes(k));
    if(!ok){ invalid++; continue; }
    const cur = D.lpCosts[e.purchase_ref];
    if(D.tx.some(t => t.lpRef === e.purchase_ref)){ skipped++; continue; }                 // schon gebucht → nur manuell änderbar
    if(cur && cur.amount_minor === e.amount_minor && cur.date === e.date){ same++; continue; }
    if(cur && cur.as_of && cur.as_of >= asOf){ skipped++; continue; }                         // älterer Export überschreibt nicht
    D.lpCosts[e.purchase_ref] = { purchase_ref: e.purchase_ref, kind: e.kind, date: e.date, amount_minor: e.amount_minor,
      merchant: String(e.merchant || '').slice(0, 60), rev: (cur?.rev || 0) + 1, as_of: asOf, source: 'datei', received_at: new Date().toISOString() };
    cur ? updated++ : added++;
  }
  return { ok: true, added, updated, same, skipped, invalid };
}

var lpBusy = false;
async function lpTick(){
  if(!lpClient || !lpClient.enabled() || lpBusy) return;
  lpBusy = true;
  try{
    const s = await lpClient.checkStatus();
    if(s.locked || !lpClient.exchangeAllowed()) return;   // gesperrt oder nicht erreichbar: Austausch pausiert
    const b = lpBudget(), key = 'lifepilot-finanzen-lastBudget';
    const sig = b ? JSON.stringify({ ...b, as_of: 0 }) : null;
    const last = (() => { try{ return JSON.parse(localStorage.getItem(key)); }catch(e){ return null; } })();
    if(b && (!last || last.sig !== sig || Date.now() - last.at > 6 * 3600e3)){
      const r = await lpClient.send('finance.food-budget.v1', 'menupilot', b, 'Lebensmittelbudget für MenuPilot');
      if(r.result === 'forward' || r.result === 'duplicate') localStorage.setItem(key, JSON.stringify({ sig, at: Date.now() }));
    }
    const before = JSON.stringify(D.lpCosts || {});
    await lpClient.receive(m => lpReceive(m));
    if(JSON.stringify(D.lpCosts || {}) !== before){ save(); if(typeof render === 'function') render(); }
  }catch(e){ /* Netzfehler: Status-Logik entscheidet über Sperre */ }
  finally{ lpBusy = false; }
}

function lpCard(){
  if(!lpClient) return '';
  const c = lpClient.cfg(), st = lpClient.status(), srv = LP_ORIGINS.length > 0;
  const ym = TODAY, list = Object.values(D.lpCosts || {}).filter(x => x.date.slice(0, 7) === ym).sort((a, b) => a.date.localeCompare(b.date));
  const planned = list.filter(x => x.kind === 'planned').reduce((s, x) => s + x.amount_minor, 0);
  const rows = list.filter(x => x.kind === 'actual').map(x => { const m = lpMatch(x);
    const lab = { matched_bank: 'mit Bankbuchung abgeglichen', manual: 'gebucht', needs_review: 'mehrere passende Buchungen – bitte prüfen', pending: 'vorgemerkt, nicht gebucht' }[m.status];
    return `<div class="row" style="justify-content:space-between;gap:8px;padding:4px 0"><span>${esc(x.date)} · ${esc(x.merchant || 'Einkauf')} · CHF ${chf(x.amount_minor / 100)}<br><span class="small muted">${lab}</span></span>${m.status === 'pending' ? `<button class="btn sm" data-act="lpbook" data-ref="${esc(x.purchase_ref)}">Als Ausgabe buchen</button>` : ''}</div>`; }).join('');
  return `<div class="card" id="lpcard"><h3>Einkäufe aus MenuPilot ${srv ? (c.enabled ? '<span class="tag">LifePilot ein</span>' : '<span class="tag w">LifePilot aus</span>') : ''}</h3>
    <p class="small muted">Einkäufe aus MenuPilot werden hier nur vorgemerkt – gebucht wird erst, wenn die Bank sie meldet oder du bestätigst. So entsteht keine Doppelbuchung.</p>
    ${srv && c.enabled && !lpClient.exchangeAllowed() ? `<p class="small"><b>Austausch pausiert:</b> LifePilot ist gerade nicht erreichbar. «Finanzen» funktioniert normal, der Austausch läuft von selbst weiter, sobald die Verbindung wieder da ist.</p>` : ''}
    <p class="small"><b>Kostenlos per Datei:</b> In MenuPilot unter Einkauf den Finanzexport (JSON) speichern und hier einlesen.</p>
    <label class="btn">Datei von MenuPilot einlesen<input type="file" id="lpfile" accept=".json,application/json" hidden></label>
    ${srv ? `<details class="mt"><summary class="small">Automatisch über den LifePilot-Server</summary>
    <p class="small muted">Sendet nur dein Lebensmittelbudget (Plan, Rest, Status) an MenuPilot und holt Einkäufe automatisch ab.</p>
    ${c.enabled ? `<p class="small">Sicherheitsstatus: ${esc(st.state || 'noch nicht geprüft')} · Generation ${esc(st.epoch)}</p>` : ''}
    <label class="f">Hub-Adresse<input class="in" id="lphub" value="${esc(c.hub || LP_ORIGINS[0] || '')}"></label>
    <label class="f">Security-Center-Adresse<input class="in" id="lpsc" value="${esc(c.sc || LP_ORIGINS[1] || '')}"></label>
    <label class="f">Schlüssel-ID dieses Geräts<input class="in" id="lpkey" value="${esc(c.keyId || '')}" placeholder="z. B. fin-s24"></label>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn pri" data-act="lpsave" data-on="${c.enabled ? 0 : 1}">${c.enabled ? 'Ausschalten' : 'Einschalten'}</button><button class="btn" data-act="lppub">Öffentlichen Schlüssel anzeigen</button></div>
    <pre id="lppubout" class="small" style="white-space:pre-wrap;word-break:break-all"></pre></details>` : ''}
    ${list.length ? `<h4>Einkäufe aus MenuPilot (${esc(ymLabel(ym))})</h4><p class="small muted">Geplant: CHF ${chf(planned / 100)}</p>${rows}` : ''}
  </div>`;
}

document.addEventListener('click', async e => {
  const a = e.target.closest('[data-act^="lp"], #lpretry'); if(!a || !lpClient) return;
  if(a.id === 'lpretry'){ lpTick(); return; }
  e.stopPropagation(); e.preventDefault();
  try{
    if(a.dataset.act === 'lpsave'){
      const on = a.dataset.on === '1';
      lpClient.configure({ hub: document.getElementById('lphub').value.trim(), sc: document.getElementById('lpsc').value.trim(), keyId: document.getElementById('lpkey').value.trim(), enabled: on });
      toastMsg(on ? 'LifePilot eingeschaltet' : 'LifePilot ausgeschaltet'); render(); if(on) lpTick();
    } else if(a.dataset.act === 'lppub'){
      document.getElementById('lppubout').textContent = JSON.stringify(await lpClient.publicJwk());
    } else if(a.dataset.act === 'lpbook'){
      const x = D.lpCosts?.[a.dataset.ref]; if(!x || lpMatch(x).status !== 'pending'){ toastMsg('Nicht mehr offen'); return; }
      D.tx.push({ id: uid(), d: x.date, c: LP_FOOD, a: -x.amount_minor / 100, n: 'Einkauf ' + (x.merchant || 'MenuPilot'), acc: mainAcc().id, src: 'menupilot', lpRef: x.purchase_ref });
      calc(); save(); render(); toastMsg('Als Ausgabe gebucht');
    }
  }catch(err){ toastMsg(err.code === 'origin_not_allowed' ? 'Diese Adresse ist in dieser App-Version nicht erlaubt' : err.code === 'invalid_key_id' ? 'Schlüssel-ID: 3–64 Zeichen a–z, 0–9, -' : 'Fehler: ' + (err.code || 'unbekannt')); }
}, true);

document.addEventListener('change', async e => {
  if(e.target?.id !== 'lpfile' || !e.target.files?.[0]) return;
  const f = e.target.files[0]; e.target.value = '';
  if(f.size > 1024 * 1024){ toastMsg('Datei zu gross'); return; }
  const r = lpImport(await f.text());
  if(!r.ok){ toastMsg(r.reason); return; }
  save(); render();
  toastMsg(`${r.added} neu, ${r.updated} aktualisiert, ${r.same} schon vorhanden` + (r.invalid ? `, ${r.invalid} ungültig übersprungen` : ''));
}, true);

window.addEventListener('load', () => {
  if(!lpClient || !lpClient.enabled()) return;
  const why = lpClient.initialLock(); if(why) lpOverlay(true, why);
  lpTick(); setInterval(lpTick, 60 * 1000);
  document.addEventListener('visibilitychange', () => { if(!document.hidden) lpTick(); });
});
