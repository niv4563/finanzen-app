'use strict';
/* Finanzen – gemeinsamer Speicher auf dem eigenen NAS (2.7.0)
   • Kennt den Inhalt nicht: Die App verschlüsselt auf dem Gerät (AES-256-GCM). Hier liegt nur ein unlesbarer Block.
   • Jedes Gerät hat einen eigenen Zugang (gespeichert ist nur dessen Prüfsumme) und lässt sich einzeln sperren.
   • Geschrieben wird nur auf den Stand, den das Gerät kennt (If-Match). Sonst 409: Die App führt zuerst zusammen.
   • Eine neue Version wird vollständig geschrieben und erst dann umbenannt; frühere Stände bleiben eine Zeit lang liegen.
   Ohne Fremdpakete. Nach aussen nur über HTTPS (Tailscale) erreichbar, siehe compose.yml. */
const os = require('os'), http = require('http'), fs = require('fs'), path = require('path'), C = require('crypto');
const DIR = process.env.DATEN || '/daten', PORT = +(process.env.PORT || 8080), HOST = process.env.HOST || '127.0.0.1';
const ORIGINS = new Set((process.env.HERKUNFT || 'https://niv4563.github.io,https://localhost').split(',').map(s => s.trim()));
const MAX = 40e6, WAIT = +(process.env.WARTEN || 25) * 1000, INV_MS = 10 * 60e3;
const VER = path.join(DIR, 'verlauf'); fs.mkdirSync(VER, { recursive: true, mode: 0o700 });
const BEL = path.join(DIR, 'belege'), BELRE = /^[\w-]{22}$/; fs.mkdirSync(BEL, { recursive: true, mode: 0o700 });
const sha = s => C.createHash('sha256').update(s).digest('hex'), rnd = n => C.randomBytes(n).toString('base64url');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && C.timingSafeEqual(x, y); };
function write(f, txt){ const p = path.join(DIR, f), t = p + '.neu', h = fs.openSync(t, 'w', 0o600); try{ fs.writeFileSync(h, txt); fs.fsyncSync(h); } finally { fs.closeSync(h); } fs.renameSync(t, p); try{ const d = fs.openSync(path.dirname(p), 'r'); fs.fsyncSync(d); fs.closeSync(d); }catch(e){} }
const read = f => { const p = path.join(DIR, f); return fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : null; };   // beschädigte Datei: lieber nicht starten als Daten verwerfen

let G = read('geraete.json') || { L: [] }, st = read('stand.json');
let head = st ? { ep: st.ep, rev: st.rev, at: st.at } : { ep: rnd(9), rev: 0, at: null }; st = null;
let setup = null; const inv = new Map(), waiters = new Set(), bad = [];
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', codeOf = n => Array.from(C.randomBytes(n), b => ABC[b & 31]).join('');
if(!G.L.length || process.env.NEUER_EINRICHTCODE === '1'){ const c = codeOf(20); setup = { h: sha(c), n: 0 }; console.log('\n==============================================\n Einrichtcode: ' + c.match(/.{4}/g).join('-') + '\n Gilt einmal, bis zum nächsten Start.\n==============================================\n'); }
const failed = () => { const t = Date.now(); bad.push(t); while(bad.length && t - bad[0] > 600e3) bad.shift(); };
const blocked = () => bad.filter(t => Date.now() - t < 600e3).length >= 30;
function newDev(name){ const id = rnd(6), tok = rnd(32); G.L.push({ id, h: sha(tok), name: String(name || 'Gerät').replace(/[^\p{L}\p{N} .·()-]/gu, '').slice(0, 40) || 'Gerät', at: new Date().toISOString(), seen: null }); write('geraete.json', JSON.stringify(G)); return { geraet: id, zugang: id + '.' + tok }; }
function auth(q){ const m = /^Bearer ([\w-]{6,12})\.([\w-]{40,50})$/.exec(q.headers.authorization || ''), d = m && G.L.find(x => x.id === m[1]); if(!d || !same(d.h, sha(m[2]))) return null; d.seen = new Date().toISOString(); return d; }
const body = (q, max) => new Promise((ok, no) => { const L = []; let n = 0; q.on('data', c => { n += c.length; if(n > max){ no(Object.assign(new Error('zu gross'), { s: 413 })); q.destroy(); } else L.push(c); }); q.on('end', () => { try{ ok(JSON.parse(Buffer.concat(L).toString('utf8'))); }catch(e){ no(Object.assign(new Error('Inhalt ungültig'), { s: 400 })); } }); q.on('error', no); });
const woche = d => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - (t.getUTCDay() + 6) % 7); return t.toISOString().slice(0, 10); };
function keep(){                                                     // frühere Stände: die letzten 20, dazu einer pro Woche für ein Jahr (53); danach fällt der älteste weg
  try{ const p = path.join(DIR, 'stand.json'); if(!fs.existsSync(p)) return; fs.copyFileSync(p, path.join(VER, `${new Date().toISOString().slice(0, 10)}_${String(head.rev).padStart(9, '0')}.json`));
    const L = fs.readdirSync(VER).filter(f => /^\d{4}-\d\d-\d\d_\d+\.json$/.test(f)).sort().reverse(), W = new Set(); L.forEach((f, i) => { const w = woche(f.slice(0, 10)), neu = !W.has(w); W.add(w); if(i >= 20 && !(neu && W.size <= 53)) fs.unlinkSync(path.join(VER, f)); });
  }catch(e){ console.error('Verlauf:', e.message); } }
const wake = () => { for(const w of [...waiters]) w(); };

const srv = http.createServer(async (q, a) => {
  const o = q.headers.origin, H = { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'", 'Referrer-Policy': 'no-referrer', Vary: 'Origin' };
  if(o && ORIGINS.has(o)) Object.assign(H, { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Headers': 'authorization, content-type, if-match', 'Access-Control-Allow-Methods': 'GET, PUT, POST, DELETE', 'Access-Control-Max-Age': '600', 'Access-Control-Allow-Private-Network': 'true' });
  const send = (s, j) => { if(a.writableEnded || a.destroyed) return; a.writeHead(s, { ...H, 'Content-Type': 'application/json' }); a.end(j === undefined ? '' : typeof j === 'string' ? j : JSON.stringify(j)); };
  try{
    const u = new URL(q.url, 'http://x'), P = q.method + ' ' + u.pathname;
    if(P === 'GET /gesund') return send(200, { ok: true });
    if(o && !ORIGINS.has(o)) return send(403, { f: 'Herkunft nicht erlaubt' });
    if(q.method === 'OPTIONS') return send(204);
    if(blocked()) return send(429, { f: 'Zu viele Fehlversuche' });
    if(P === 'POST /v1/einrichten'){ const b = await body(q, 4000); if(!setup || !same(setup.h, sha(String(b.code || '')))){ failed(); if(setup && ++setup.n >= 10) setup = null; return send(403, { f: 'Einrichtcode falsch oder schon benutzt' }); } setup = null; return send(200, { ...newDev(b.name), ep: head.ep, rev: head.rev }); }
    if(P === 'POST /v1/beitreten'){ const b = await body(q, 4000), i = inv.get(String(b.id)); if(!i || i.bis < Date.now() || !same(i.h, sha(String(b.beweis || '')))){ failed(); if(i && (++i.n >= 5 || i.bis < Date.now())) inv.delete(String(b.id)); return send(403, { f: 'Code falsch oder abgelaufen' }); } inv.delete(String(b.id)); return send(200, { ...newDev(b.name), box: i.box }); }
    const d = auth(q); if(!d){ failed(); return send(401, { f: 'Zugang ungültig oder gesperrt' }); }
    if(P === 'GET /v1/neu'){ const ep = u.searchParams.get('ep'), rev = +u.searchParams.get('rev') || 0; if(ep !== head.ep || rev !== head.rev || u.searchParams.get('sofort')) return send(200, head);
      let t; const done = () => { clearTimeout(t); waiters.delete(done); if(!G.L.includes(d)) return send(401, { f: 'gesperrt' }); send(200, head); }; t = setTimeout(done, WAIT); waiters.add(done); a.on('close', () => { clearTimeout(t); waiters.delete(done); }); return; }
    if(P === 'GET /v1/daten') return head.rev ? send(200, fs.readFileSync(path.join(DIR, 'stand.json'), 'utf8')) : send(404, { f: 'leer' });
    if(P === 'PUT /v1/daten'){ const b = await body(q, MAX); if(!/^[A-Za-z0-9+/]{16}$/.test(b.iv || '') || typeof b.ct !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(b.ct)) return send(400, { f: 'Inhalt ungültig' }); if(!G.L.includes(d)) return send(401, { f: 'gesperrt' });
      if(q.headers['if-match'] !== head.ep + ':' + head.rev) return send(409, head); keep(); const n = { ep: head.ep, rev: head.rev + 1, at: new Date().toISOString() }; write('stand.json', JSON.stringify({ ...n, iv: b.iv, ct: b.ct })); head = n; send(200, head); wake(); return; }
    // Belege (2.11.0): unlesbare Blöcke mit zufälliger Nummer. Einmal geschrieben, nie verändert.
    if(P === 'GET /v1/belege') return send(200, fs.readdirSync(BEL).filter(f => BELRE.test(f)));
    if(u.pathname.startsWith('/v1/beleg/')){ const id = u.pathname.slice(10), f = path.join(BEL, id); if(!BELRE.test(id)) return send(400, { f: 'ungültig' });
      if(q.method === 'GET') return fs.existsSync(f) ? send(200, { d: fs.readFileSync(f).toString('base64') }) : send(404, { f: 'fehlt' });
      if(q.method === 'PUT'){ const b = await body(q, 14e6); if(typeof b.d !== 'string' || b.d.length < 40 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b.d)) return send(400, { f: 'Inhalt ungültig' }); if(!G.L.includes(d)) return send(401, { f: 'gesperrt' }); if(!fs.existsSync(f)) write('belege/' + id, Buffer.from(b.d, 'base64')); return send(200, { ok: true }); } }
    if(P === 'POST /v1/einladung'){ const b = await body(q, 4000); if(!/^[0-9A-Z]{4}$/.test(b.id || '') || !/^[0-9a-f]{64}$/.test(b.h || '') || typeof b.box?.ct !== 'string') return send(400, { f: 'ungültig' }); inv.clear(); inv.set(b.id, { h: b.h, box: b.box, bis: Date.now() + INV_MS, n: 0 }); return send(200, { ok: true }); }
    if(P === 'GET /v1/geraete') return send(200, G.L.map(x => ({ id: x.id, name: x.name, at: x.at, seen: x.seen, ich: x === d })));
    if(q.method === 'DELETE' && /^\/v1\/geraete\/[\w-]{6,12}$/.test(u.pathname)){ const id = u.pathname.split('/').pop(); G.L = G.L.filter(x => x.id !== id); write('geraete.json', JSON.stringify(G)); wake(); return send(200, { ok: true }); }
    return send(404, { f: 'unbekannt' });
  }catch(e){ if(!e.s) console.error(new Date().toISOString(), q.method, e.message); try{ send(e.s || 500, { f: e.s ? e.message : 'Fehler auf dem NAS' }); }catch(x){} }
});
srv.requestTimeout = 120e3; srv.headersTimeout = 20e3; srv.listen(PORT, HOST, () => console.log('Finanzen-Speicher bereit, Stand ' + head.rev + ', Geräte ' + G.L.length));
for(const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { write('geraete.json', JSON.stringify(G)); srv.close(); srv.closeAllConnections?.(); setTimeout(() => process.exit(0), 200); });
/* Netzwache: Startet der Netz-Container (finanzen-netz) allein neu, etwa nach einem Stromausfall ohne Internet, bleibt dieser Dienst
   in dessen altem, totem Netz zurück. Dann beendet er sich, und Docker startet ihn im neuen Netz wieder. Daten sind immer schon geschrieben. */
if(process.env.NETZWACHE === '1' || (process.env.NETZWACHE !== '0' && fs.existsSync('/.dockerenv'))){ let weg = 0;
  setInterval(() => { weg = Object.values(os.networkInterfaces()).flat().some(i => i && !i.internal) ? 0 : weg + 1; if(weg >= 2){ console.error('Netz verloren, starte neu'); process.exit(1); } }, +(process.env.NETZTAKT || 5) * 1000); }
