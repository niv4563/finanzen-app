#!/usr/bin/env node
/* Finanzen – lokaler MCP-Dienst, NUR LESEN (1.99.14)
   Spricht MCP über stdin/stdout (eine JSON-Zeile pro Nachricht). Keine Abhängigkeiten, kein Netzwerk, keine Schreibzugriffe.
   Daten: der verschlüsselte «Auszug» aus der App (Daten → KI-Schnittstelle → Auszug speichern).
   Start:  FINANZEN_AUSZUG=/pfad/Finanzen_KI_Auszug_….json FINANZEN_PASSWORT=… node finanzen-mcp.js
   Das Passwort steht nur in der Umgebung des Prozesses, nie in einer Datei oder in einer Ausgabe. */
'use strict';
const fs = require('fs'), crypto = require('crypto');
const MAX_BYTES = 100 * 1024 * 1024, MAX_ROWS = 200, KEEP = 8;
const FILE = process.env.FINANZEN_AUSZUG || process.argv[2] || '', PW = process.env.FINANZEN_PASSWORT || '';
delete process.env.FINANZEN_PASSWORT;

/* ---- Maskierung (zweite Sicherung; die App maskiert schon beim Export) ---- */
function keep(s){ s = String(s); const n = (s.match(/[A-Za-z0-9]/g) || []).length; if(n <= KEEP) return s; let i = 0; return s.replace(/[A-Za-z0-9]/g, c => (i++ < n - KEEP) ? 'X' : c); }
function maskText(s){ return String(s)
  .replace(/\b[A-Z]{2}\d{2}(?:[ ]?[A-Za-z0-9]{2,4}){3,8}\b/g, keep).replace(/\b\d{2}-\d{3,7}-\d\b/g, keep).replace(/\b\d(?:[ ]?\d){9,}\b/g, keep); }

/* ---- Auszug laden (entschlüsseln, bei Änderung neu lesen) ---- */
let cache = { mtime: 0, size: -1, data: null };
function load(){
  if(!FILE) throw new Error('Kein Auszug angegeben. Setze FINANZEN_AUSZUG auf den Pfad der Datei.');
  const st = fs.statSync(FILE); if(!st.isFile()) throw new Error('Der Auszug ist keine Datei.'); if(st.size > MAX_BYTES) throw new Error('Der Auszug ist zu gross.');
  if(cache.data && cache.mtime === st.mtimeMs && cache.size === st.size) return cache.data;
  const j = JSON.parse(fs.readFileSync(FILE, 'utf8')); let d;
  if(j.format === 'finanzen-ki-enc'){
    if(!PW) throw new Error('Der Auszug ist verschlüsselt. Setze FINANZEN_PASSWORT.');
    try{
      const iter = Number.isInteger(j.iter) && j.iter >= 100000 && j.iter <= 5000000 ? j.iter : 600000;
      const key = crypto.pbkdf2Sync(PW, Buffer.from(j.salt, 'base64'), iter, 32, 'sha256'), ct = Buffer.from(j.ct, 'base64');
      const dec = crypto.createDecipheriv('aes-256-gcm', key, Buffer.from(j.iv, 'base64')); dec.setAuthTag(ct.subarray(ct.length - 16));
      d = JSON.parse(Buffer.concat([dec.update(ct.subarray(0, ct.length - 16)), dec.final()]).toString('utf8'));
    }catch(e){ throw new Error('Falsches Passwort oder beschädigter Auszug.'); }
  } else if(j.format === 'finanzen-ki-auszug'){ d = j; }
  else throw new Error('Unbekanntes Dateiformat. Bitte in der App einen Auszug für die KI-Schnittstelle speichern.');
  if(!Array.isArray(d.buchungen) || !Array.isArray(d.konten)) throw new Error('Der Auszug ist unvollständig.');
  cache = { mtime: st.mtimeMs, size: st.size, data: d }; return d;
}

/* ---- Hilfen ---- */
const r2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
const isDate = s => typeof s === 'string' && /^\d{4}-\d{2}(-\d{2})?$/.test(s);
const lo = s => s.length === 7 ? s + '-01' : s, hi = s => s.length === 7 ? s + '-31' : s;
function range(a){ for(const k of ['von', 'bis']) if(a[k] != null && !isDate(a[k])) throw new Error(`«${k}» muss JJJJ-MM oder JJJJ-MM-TT sein.`); return { von: a.von ? lo(a.von) : '0000-00-00', bis: a.bis ? hi(a.bis) : '9999-99-99' }; }
function num(v, def, min, max){ const n = v == null ? def : +v; if(!isFinite(n)) throw new Error('Zahl erwartet.'); return Math.min(max, Math.max(min, n)); }
const real = d => d.buchungen.filter(t => !t.umbuchung && !t.geplant);
function pick(d, a){ const r = range(a); let L = real(d).filter(t => t.datum >= r.von && t.datum <= r.bis);
  if(a.konto) L = L.filter(t => t.konto.toLowerCase() === String(a.konto).toLowerCase() || t.kontoId === a.konto); return L; }
const fresh = d => ({ auszugErstelltAm: d.erstellt, hinweis: 'Daten vom Zeitpunkt des Auszugs, nicht live.' });
const out = (o) => ({ ...o });

/* ---- Werkzeuge (alle nur lesend) ---- */
const T = {};
T.uebersicht = { d: 'Überblick: Konten und Stände, Vermögen, Zeitraum, Anzahl Buchungen, offene Punkte.', p: {}, f: () => {
  const d = load(), L = real(d), ds = L.map(t => t.datum).sort(), act = d.konten.filter(k => !k.archiviert);
  const sum = f => r2(act.filter(f).reduce((s, k) => s + (k.standInChf ?? k.stand ?? 0), 0));
  return out({ ...fresh(d), zeitraum: ds.length ? { von: ds[0], bis: ds[ds.length - 1] } : null, anzahlBuchungen: L.length, anzahlKonten: act.length,
    summeStandInChf: sum(() => true), summeLiquideInChf: sum(k => k.liquide),
    kontenOhneStand: act.filter(k => k.standFehlt).map(k => k.name), ohneKategorie: L.filter(t => t.kategorieId === '_offen').length,
    konten: act.map(k => ({ name: k.name, stand: k.stand, waehrung: k.waehrung, standInChf: k.standInChf, standFehlt: k.standFehlt })) }); } };
T.konten = { d: 'Alle Konten mit Stand, Währung, Art und Datum des eingetragenen Standes.', p: { archivierte: 'boolean – auch archivierte Konten' }, f: a => {
  const d = load(); return out({ ...fresh(d), konten: d.konten.filter(k => a.archivierte || !k.archiviert) }); } };
T.buchungen = { d: 'Buchungen suchen und filtern (neueste zuerst). Enthält Empfänger/Zahler, maskierte Kontonummer, Buchungstext, weitere Information.',
  p: { von: 'JJJJ-MM[-TT]', bis: 'JJJJ-MM[-TT]', konto: 'Kontoname', kategorie: 'Kategoriename oder -id', suche: 'Text in Empfänger, Text, Bemerkung, Buchungstext',
       art: '«ausgaben» oder «einnahmen»', min: 'Mindestbetrag (Betrag ohne Vorzeichen)', max: 'Höchstbetrag', limit: `1–${MAX_ROWS}, Standard 50`, offset: 'ab Zeile' }, f: a => {
  const d = load(); let L = pick(d, a);
  if(a.kategorie){ const k = String(a.kategorie).toLowerCase(); L = L.filter(t => t.kategorie.toLowerCase() === k || t.kategorieId === a.kategorie); }
  if(a.art === 'ausgaben') L = L.filter(t => t.betrag < 0); else if(a.art === 'einnahmen') L = L.filter(t => t.betrag > 0);
  if(a.min != null) L = L.filter(t => Math.abs(t.betrag) >= +a.min); if(a.max != null) L = L.filter(t => Math.abs(t.betrag) <= +a.max);
  if(a.suche){ const q = String(a.suche).toLowerCase(); L = L.filter(t => [t.empfaenger, t.text, t.bemerkung, t.buchungstext, t.weitereInformation].join(' ').toLowerCase().includes(q)); }
  const lim = num(a.limit, 50, 1, MAX_ROWS), off = num(a.offset, 0, 0, 1e9);
  return out({ ...fresh(d), treffer: L.length, summe: r2(L.reduce((s, t) => s + t.betrag, 0)), zeilen: L.slice(off, off + lim).map(({ id, kategorieBestaetigt, kontoId, kategorieId, ...x }) => x) }); } };
T.summe_nach_kategorie = { d: 'Ausgaben oder Einnahmen je Kategorie in einem Zeitraum (ohne Umbuchungen und geplante Buchungen).',
  p: { von: 'JJJJ-MM[-TT]', bis: 'JJJJ-MM[-TT]', konto: 'Kontoname', art: '«ausgaben» (Standard) oder «einnahmen»' }, f: a => {
  const d = load(), aus = a.art !== 'einnahmen', L = pick(d, a).filter(t => aus ? t.betrag < 0 : t.betrag > 0), m = new Map();
  for(const t of L){ const e = m.get(t.kategorie) || { kategorie: t.kategorie, summe: 0, anzahl: 0 }; e.summe += Math.abs(t.betrag); e.anzahl++; m.set(t.kategorie, e); }
  const rows = [...m.values()].map(e => ({ ...e, summe: r2(e.summe) })).sort((x, y) => y.summe - x.summe), tot = r2(rows.reduce((s, e) => s + e.summe, 0));
  return out({ ...fresh(d), art: aus ? 'ausgaben' : 'einnahmen', total: tot, kategorien: rows.map(e => ({ ...e, anteilProzent: tot ? r2(e.summe / tot * 100) : 0 })) }); } };
T.monatsverlauf = { d: 'Einnahmen, Ausgaben, Saldo und Sparquote je Monat.', p: { von: 'JJJJ-MM', bis: 'JJJJ-MM' }, f: a => {
  const d = load(), m = new Map();
  for(const t of pick(d, a)){ const ym = t.datum.slice(0, 7), e = m.get(ym) || { monat: ym, einnahmen: 0, ausgaben: 0 }; if(t.betrag > 0) e.einnahmen += t.betrag; else e.ausgaben += -t.betrag; m.set(ym, e); }
  const rows = [...m.values()].sort((x, y) => x.monat < y.monat ? -1 : 1).map(e => ({ monat: e.monat, einnahmen: r2(e.einnahmen), ausgaben: r2(e.ausgaben), saldo: r2(e.einnahmen - e.ausgaben),
    sparquoteProzent: e.einnahmen > 0 ? r2((e.einnahmen - e.ausgaben) / e.einnahmen * 100) : null }));
  return out({ ...fresh(d), monate: rows }); } };
T.budget_vergleich = { d: 'Budget (Plan) gegen tatsächliche Ausgaben je Kategorie für einen Monat.', p: { monat: 'JJJJ-MM (Standard: Monat des Auszugs)' }, f: a => {
  const d = load(), ym = a.monat || d.heute.slice(0, 7); if(!/^\d{4}-\d{2}$/.test(ym)) throw new Error('«monat» muss JJJJ-MM sein.');
  const ist = new Map(); for(const t of real(d)) if(t.datum.slice(0, 7) === ym && t.betrag < 0) ist.set(t.kategorieId, (ist.get(t.kategorieId) || 0) - t.betrag);
  const name = id => (d.kategorien.find(k => k.id === id) || {}).name || id, plan = new Map(d.plan.filter(p => p.monat === ym).map(p => [p.kategorieId, p.betrag])), ids = new Set([...ist.keys(), ...plan.keys()]);
  const rows = [...ids].map(id => { const p = plan.get(id) || 0, i = r2(ist.get(id) || 0); return { kategorie: name(id), plan: p, ist: i, verbleibend: r2(p - i), verbrauchtProzent: p ? r2(i / p * 100) : null }; }).sort((x, y) => y.ist - x.ist);
  return out({ ...fresh(d), monat: ym, einkommenGeplant: d.einkommenPlan[ym] ?? null, kategorien: rows }); } };
T.top_empfaenger = { d: 'Grösste Empfänger/Zahler nach Summe in einem Zeitraum.', p: { von: 'JJJJ-MM[-TT]', bis: 'JJJJ-MM[-TT]', art: '«ausgaben» (Standard) oder «einnahmen»', limit: '1–50, Standard 15' }, f: a => {
  const d = load(), aus = a.art !== 'einnahmen', m = new Map();
  for(const t of pick(d, a).filter(t => aus ? t.betrag < 0 : t.betrag > 0)){ const n = t.empfaenger || t.text || '(ohne Angabe)', e = m.get(n) || { name: n, summe: 0, anzahl: 0 }; e.summe += Math.abs(t.betrag); e.anzahl++; m.set(n, e); }
  return out({ ...fresh(d), art: aus ? 'ausgaben' : 'einnahmen', empfaenger: [...m.values()].map(e => ({ ...e, summe: r2(e.summe) })).sort((x, y) => y.summe - x.summe).slice(0, num(a.limit, 15, 1, 50)) }); } };
T.offene_buchungen = { d: 'Buchungen ohne Kategorie, die noch eingeordnet werden müssen.', p: { limit: `1–${MAX_ROWS}, Standard 50` }, f: a => {
  const d = load(), L = real(d).filter(t => t.kategorieId === '_offen');
  return out({ ...fresh(d), anzahl: L.length, summe: r2(L.reduce((s, t) => s + t.betrag, 0)), zeilen: L.slice(0, num(a.limit, 50, 1, MAX_ROWS)).map(t => ({ datum: t.datum, betrag: t.betrag, konto: t.konto, empfaenger: t.empfaenger, text: t.text })) }); } };
T.abos_und_ziele = { d: 'Abos, Sparziele und Wünsche, wie in der App erfasst.', p: {}, f: () => { const d = load(); return out({ ...fresh(d), abos: d.abos || [], ziele: d.ziele || [], wuensche: d.wuensche || [] }); } };

const TOOLS = Object.entries(T).map(([name, t]) => ({ name, description: t.d + ' Nur lesend.',
  inputSchema: { type: 'object', additionalProperties: false, properties: Object.fromEntries(Object.entries(t.p).map(([k, v]) => [k, { type: /^boolean/.test(v) ? 'boolean' : /^1–|Mindest|Höchst|ab Zeile/.test(v) ? 'number' : 'string', description: v.replace(/^boolean – /, '') }])) },
  annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } }));

/* ---- MCP über stdio ---- */
const send = o => process.stdout.write(JSON.stringify(o) + '\n');
function handle(m){
  const id = m.id, ok = result => send({ jsonrpc: '2.0', id, result }), bad = (code, message) => send({ jsonrpc: '2.0', id, error: { code, message } });
  if(m.method === 'initialize') return ok({ protocolVersion: (m.params && m.params.protocolVersion) || '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'finanzen-lesen', version: '1.99.14' },
    instructions: 'Nur lesender Zugriff auf den lokalen Auszug der Finanzen-App. Betrag: Ausgaben negativ. Kontonummern sind bis auf die letzten 8 Zeichen durch X ersetzt. Daten sind nicht live.' });
  if(m.method === 'ping') return ok({});
  if(m.method === 'tools/list') return ok({ tools: TOOLS });
  if(m.method === 'tools/call'){ const t = T[m.params && m.params.name]; if(!t) return bad(-32602, 'Unbekanntes Werkzeug.');
    try{ const res = t.f((m.params && m.params.arguments) || {}); return ok({ content: [{ type: 'text', text: maskText(JSON.stringify(res, null, 1)) }], isError: false }); }
    catch(e){ return ok({ content: [{ type: 'text', text: String(e && e.message || e) }], isError: true }); } }
  if(id !== undefined && id !== null) bad(-32601, 'Methode nicht unterstützt.');   // Benachrichtigungen (ohne id) werden still ignoriert
}
let buf = ''; process.stdin.setEncoding('utf8');
process.stdin.on('data', c => { buf += c; let i; while((i = buf.indexOf('\n')) >= 0){ const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if(!line) continue;
  try{ handle(JSON.parse(line)); }catch(e){ send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Ungültige Nachricht.' } }); } } });
process.stdin.on('end', () => process.exit(0));
