/* ---------- KI-Schnittstelle, nur lesen (1.99.14) ----------
   Die App speichert auf Wunsch einen verschlüsselten «Auszug» (Konten, Buchungen, Budgets) auf deinem Gerät.
   Ein kleiner lokaler Dienst (tools/mcp/finanzen-mcp.js, auf dem PC) liest diese Datei und beantwortet Fragen einer KI.
   Der Dienst kann nichts ändern, kennt keine Zugangsdaten und ist von aussen nicht erreichbar.
   Kontonummern, IBAN und lange Ziffernfolgen: nur die letzten 8 Zeichen bleiben sichtbar, alles davor wird zu X.
   Alle Zahlen kommen aus der App selbst (accValRaw/accVal), damit KI und App nie verschiedene Beträge zeigen. */
const KI_KEEP = 8;
// Alles ausser den letzten 8 Buchstaben/Ziffern wird zu X (Trennzeichen bleiben stehen).
function kiMaskKeep(s){ s = String(s ?? ''); const n = (s.match(/[A-Za-z0-9]/g) || []).length; if(n <= KI_KEEP) return s;
  let seen = 0; return s.replace(/[A-Za-z0-9]/g, ch => (seen++ < n - KI_KEEP) ? 'X' : ch); }
// Freitext: IBAN, Kontonummern (12-345678-9) und Ziffernfolgen ab 10 Stellen (Karten, Referenzen) unkenntlich machen.
function kiMaskText(s){ if(s == null) return s; s = String(s);
  return s.replace(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Za-z0-9]{2,4}){3,8}\b/g, m => kiMaskKeep(m))
          .replace(/\b\d{2}-\d{3,7}-\d\b/g, m => kiMaskKeep(m))
          .replace(/\b\d(?:[ ]?\d){9,}\b/g, m => kiMaskKeep(m)); }
const KI_SKIP = /iban|^kn$|token|passw|pw$|secret|^_|key|pin|salt|iv$|^ct$/i;
// Unbekannte Datensätze (Abos, Ziele, Wünsche): nur einfache Werte, nichts Verdächtiges, Text maskiert.
function kiPlain(o){ const r = {}; for(const k in (o || {})){ if(KI_SKIP.test(k)) continue; const v = o[k];
  if(typeof v === 'string') r[k] = kiMaskText(v); else if(typeof v === 'number' && isFinite(v)) r[k] = v; else if(typeof v === 'boolean') r[k] = v; } return r; }
function kiSigned(t){ if(t.imp) return r2(+t.sa || 0); if(isTr(t)) return r2(Math.abs(+t.ta || +t.a || 0));
  return r2(t.c === '_inc' ? Math.abs(+t.a || 0) : -Math.abs(+t.a || 0)); }
function kiBuild(){
  const today = todayIso(), accName2 = id => (D.accounts.find(a => a.id === id) || {}).name || id;
  const konten = D.accounts.map(a => { let chfV = null; try{ chfV = r2(accVal(a)); }catch(e){}
    return { id: a.id, name: a.name, art: a.kind || null, gruppe: a.grp || null, waehrung: accCur(a), stand: r2(accValRaw(a)), standInChf: chfV,
      standEingetragenAm: D.bal?.[a.id]?.d || null, standFehlt: !!(typeof balMissing === 'function' && balMissing(a)),
      archiviert: !!a.archived, liquide: !!a.liquid, hauptkonto: !!a.main, zinssatz: +a.rate || 0 }; });
  const kategorien = D.cats.map(c => ({ id: c.id, name: c.name, gruppe: (GROUPS[c.group] && (GROUPS[c.group].name || GROUPS[c.group].n)) || c.group }));
  const buchungen = D.tx.map(t => { const tr = isTr(t), kid = t.bacc || t.acc;
    const o = { id: t.id, datum: t.d, zeit: t.tm || null, betrag: kiSigned(t), konto: accName2(kid), kontoId: kid,
      kategorie: tr ? 'Umbuchung' : (typeof catName === 'function' ? catName(t.c) : t.c), kategorieId: t.c,
      empfaenger: kiMaskText(t.pe || ''), text: kiMaskText(t.n || ''), bemerkung: kiMaskText(t.nt || ''),
      kontonummer: t.kn ? kiMaskKeep(t.kn) : '', buchungstext: kiMaskText(t.bt || ''), weitereInformation: kiMaskText(t.wi || ''),
      quelle: t.src || 'manuell', umbuchung: tr, geplant: !!(t.planned || t.vorm), kategorieBestaetigt: t.ai === 2 ? false : true };
    if(tr && t.toAcc) o.nachKonto = accName2(t.toAcc);
    return o; }).sort((a, b) => a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0);
  const plan = []; for(const c in D.plan) for(const ym in D.plan[c]){ const v = +D.plan[c][ym]; if(v) plan.push({ kategorieId: c, monat: ym, betrag: r2(v) }); }
  const einkommenPlan = {}; for(const ym in D.income){ const v = +D.income[ym]; if(v) einkommenPlan[ym] = r2(v); }
  return { format: 'finanzen-ki-auszug', v: 1, erstellt: new Date().toISOString(), heute: today, waehrung: 'CHF',
    hinweis: 'Nur lesen. Beträge: Ausgaben negativ, Einnahmen positiv. Kontonummern: nur die letzten 8 Zeichen, Rest X.',
    konten, kategorien, buchungen, plan, einkommenPlan,
    abos: (D.abos || []).map(kiPlain), ziele: (D.goals || []).map(kiPlain), wuensche: (D.wishes || []).map(kiPlain) };
}
// Eigene, feste Verschlüsselung (unabhängig von den App-Schlüsseln): PBKDF2-SHA256 (600'000 Runden) + AES-256-GCM, damit der Dienst sie ohne App-Code lesen kann.
const KI_ITER = 600000;
async function kiPack(obj, pw){ const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const base = await crypto.subtle.importKey('raw', te.encode(pw), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: KI_ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, te.encode(JSON.stringify(obj)));
  return JSON.stringify({ format: 'finanzen-ki-enc', v: 1, kdf: 'pbkdf2-sha256', iter: KI_ITER, salt: b64safe(salt), iv: b64safe(iv), ct: b64safe(ct) }); }
function kiDialog(){
  dialog(`<h3>Auszug für die KI-Schnittstelle</h3>
    <p class="small muted" style="margin-top:-8px">Speichert eine <b>verschlüsselte</b> Datei auf diesem Gerät. Ein lokaler Dienst auf dem PC liest sie nur, ändern kann er nichts. Kontonummern sind bis auf die letzten 8 Zeichen durch X ersetzt. Das Passwort gibst du nur dem Dienst auf deinem PC.</p>
    <label class="f">Passwort für den Auszug (mind. 8 Zeichen)<input id="kp1" type="password" autocomplete="new-password"></label>
    <label class="f">Passwort wiederholen<input id="kp2" type="password" autocomplete="new-password"></label>
    <p class="small neg" id="kerr"></p>${acts(true)}`,
  () => { const p1 = $('#kp1').value, p2 = $('#kp2').value, err = t => { $('#kerr').textContent = t; return false; };
    if(p1.length < 8) return err('Das Passwort muss mindestens 8 Zeichen haben.'); if(p1 !== p2) return err('Die Passwörter stimmen nicht überein.');
    (async () => { const txt = await kiPack(kiBuild(), p1); download('Finanzen_KI_Auszug_' + todayIso() + '_verschluesselt.json', txt, 'application/json');
      setTimeout(() => toastMsg('Auszug gespeichert. Er enthält nur maskierte Kontonummern.'), 50); })(); });
}
function kiCard(){ return `<div class="card"><h3>KI-Schnittstelle (nur lesen)</h3>
  <p class="small muted">Lass Claude oder eine andere KI Fragen zu deinen Finanzen beantworten, ohne dass etwas geändert werden kann. Der Dienst läuft nur auf deinem PC (Anleitung: <code>tools/mcp/README.md</code>). Die KI sieht nur, was sie abfragt. Kontonummern bleiben bis auf die letzten 8 Zeichen verdeckt.</p>
  <div class="row"><button class="btn" data-act="kiexp">Auszug speichern</button></div></div>`; }
vDaten2 = (prev => function(){ const h = prev.apply(this, arguments); try{ return h + kiCard(); }catch(e){ console.warn(e); return h; } })(vDaten2);
document.addEventListener('click', e => { const a = e.target.closest('[data-act="kiexp"]'); if(!a || !D) return; e.stopPropagation(); kiDialog(); }, true);
