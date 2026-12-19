#!/usr/bin/env python3
"""Tests für 1.99.14: KI-Schnittstelle (nur lesen). App-Auszug + lokaler MCP-Dienst (tools/mcp/finanzen-mcp.js). Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/ki_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime, json, subprocess, tempfile, os, re, hashlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
SERVER = pathlib.Path(__file__).resolve().parent.parent / 'tools' / 'mcp' / 'finanzen-mcp.js'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

IBAN = 'CH93 0076 2011 6238 5295 7'; CARD = '5412345678901234'; REF = '123456789012345678'; PW = 'test-passwort-123'
SEED = r"""() => { D = blank();
  D.accounts.push({id:'bk', name:'Testbank', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false});
  D.bal = {bk:{d:'2026-04-30', v:1000}};
  const mk = (id, d, sa, c, extra) => Object.assign({id, d, sa, a:Math.abs(sa), c, imp:1, src:'bank', acc:'bk', bacc:'bk'}, extra||{});
  D.tx.push(
    mk('t1','2026-05-02',-1200,'miete',{pe:'Vermieter Muster', kn:'%(iban)s', n:'Zahlung an %(iban)s Miete'}),
    mk('t2','2026-05-05',-85.5,'lebensmittel',{pe:'Testmarkt', bt:'Kauf Karten Nr. %(card)s Testmarkt'}),
    mk('t3','2026-05-25',4200,'_inc',{pe:'Beispiel AG', kn:'12-345678-9', wi:'Referenz %(ref)s Lohn'}),
    mk('t4','2026-05-27',-30,'_offen',{n:'Kiosk'}),
    mk('t5','2026-06-03',-60,'lebensmittel',{pe:'Testmarkt'}),
    {id:'m1', d:'2026-05-10', c:'lebensmittel', a:40, n:'Handy-Einkauf', acc:'pf'},
    {id:'m2', d:'2026-05-12', c:'_inc', a:100, n:'Geschenk', acc:'pf'},
    {id:'m3', d:'2026-05-15', c:'_transfer', a:200, n:'Umbuchung', acc:'pf', toAcc:'spar'});
  D.plan = {lebensmittel:{'2026-05':500}}; D.income = {'2026-05':4200};
  D.abos = [{id:'a1', n:'Streaming', a:19.9, iban:'%(iban)s', _geheim:'GEHEIM-ABO', token:'GEHEIM-TOKEN'}];
  D._xr = {k:'GEHEIM-XR'}; calc(); return true; }""" % {'iban': IBAN, 'card': CARD, 'ref': REF}

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:300])

def keep8(s):
    n = len(re.findall(r'[A-Za-z0-9]', s)); i = [0]
    def f(m):
        i[0] += 1; return 'X' if i[0] <= n - 8 else m.group(0)
    return re.sub(r'[A-Za-z0-9]', f, s) if n > 8 else s

class Dienst:
    def __init__(self, datei, pw=None, extra_env=None):
        env = {k: v for k, v in os.environ.items() if k not in ('FINANZEN_PASSWORT', 'FINANZEN_AUSZUG')}
        env['FINANZEN_AUSZUG'] = str(datei)
        if pw is not None: env['FINANZEN_PASSWORT'] = pw
        self.p = subprocess.Popen(['node', str(SERVER)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, env=env); self.n = 0
    def rpc(self, method, params=None):
        self.n += 1; self.p.stdin.write(json.dumps({'jsonrpc': '2.0', 'id': self.n, 'method': method, 'params': params or {}}) + '\n'); self.p.stdin.flush()
        return json.loads(self.p.stdout.readline())
    def tool(self, name, **a):
        r = self.rpc('tools/call', {'name': name, 'arguments': a}); res = r.get('result')
        if res is None: return None, True, json.dumps(r)
        txt = res['content'][0]['text']; err = res.get('isError', False)
        return (None if err else json.loads(txt)), err, txt
    def raw(self, line):
        self.p.stdin.write(line + '\n'); self.p.stdin.flush(); return json.loads(self.p.stdout.readline())
    def close(self):
        try: self.p.stdin.close(); self.p.wait(timeout=5)
        except Exception: self.p.kill()

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)

    X = p.evaluate("()=>kiBuild()"); txt = json.dumps(X, ensure_ascii=False)
    packed = p.evaluate("(pw)=>kiPack(kiBuild(), pw)", PW)
    stand_app = p.evaluate("()=>({s:accValRaw(D.accounts.find(a=>a.id==='bk')), c:accVal(D.accounts.find(a=>a.id==='bk'))})")
    byid = {t['id']: t for t in X['buchungen']}

    check('K1 Auszug hat Format, Konten, Buchungen und Hinweis auf nur lesen', X['format'] == 'finanzen-ki-auszug' and len(X['buchungen']) == 8 and 'Nur lesen' in X['hinweis'])
    check('K2 IBAN/Kontonummer nirgends im Klartext (Konto, Text, Buchungstext, weitere Information)',
          IBAN not in txt and IBAN.replace(' ', '') not in txt and CARD not in txt and REF not in txt and '12-345678-9' not in txt and '0076 2011' not in txt, txt[:200])
    check('K3 Nur die letzten 8 Zeichen der Kontonummer bleiben, der Rest ist X', byid['t1']['kontonummer'] == keep8(IBAN) and byid['t1']['kontonummer'].endswith('5295 7') and byid['t1']['kontonummer'].startswith('XXXX XXXX'), byid['t1']['kontonummer'])
    check('K4 Auch im Freitext (Zahlungstext, Karte, Referenz) nur die letzten 8 Ziffern', 'XXXXXXXX78901234' in byid['t2']['buchungstext'] and CARD[:8] not in byid['t2']['buchungstext'] and IBAN not in byid['t1']['text'] and byid['t1']['text'].endswith('Miete'), byid['t1']['text'])
    check('K5 Geheimnisse (_xr, Token, Schlüssel, IBAN-Felder) sind nicht im Auszug', 'GEHEIM' not in txt and 'iban' not in json.dumps(X['abos']).lower() and X['abos'][0]['n'] == 'Streaming' and X['abos'][0]['a'] == 19.9, X['abos'])
    k = next(k for k in X['konten'] if k['id'] == 'bk')
    check('K6 Kontostand kommt aus der App selbst (gleiche Zahl) und stimmt mit der Handrechnung', abs(k['stand'] - stand_app['s']) < .001 and abs(k['stand'] - 3824.5) < .001 and abs(k['standInChf'] - stand_app['c']) < .001, (k, stand_app))
    check('K7 Vorzeichen: Ausgaben negativ, Einnahmen positiv, Handbuchung ebenso, Umbuchung gekennzeichnet', byid['t1']['betrag'] == -1200 and byid['t3']['betrag'] == 4200 and byid['m1']['betrag'] == -40 and byid['m2']['betrag'] == 100 and byid['m3']['umbuchung'] is True)

    p.evaluate("()=>{ S.view='daten'; render(); }"); body = p.inner_text('body')
    check('K8 In «Daten» gibt es die Karte «KI-Schnittstelle (nur lesen)» mit Knopf', 'KI-Schnittstelle (nur lesen)' in body and p.locator('[data-act="kiexp"]').count() == 1)
    p.click('[data-act="kiexp"]'); p.wait_for_timeout(200); p.fill('#kp1', 'kurz'); p.fill('#kp2', 'kurz'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(200)
    check('K9 Zu kurzes Passwort wird abgelehnt, nichts wird gespeichert', 'mindestens 8' in p.inner_text('#kerr'))
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")

    tmp = pathlib.Path(tempfile.mkdtemp(prefix='kitest_')); enc = tmp / 'auszug_enc.json'; enc.write_text(packed)
    check('K10 Die gespeicherte Datei ist verschlüsselt (kein Klartext)', 'Vermieter' not in packed and 'Testmarkt' not in packed and json.loads(packed)['format'] == 'finanzen-ki-enc')
    before = hashlib.sha256(enc.read_bytes()).hexdigest(); listing = sorted(os.listdir(tmp))

    s = Dienst(enc, PW)
    init = s.rpc('initialize', {'protocolVersion': '2025-06-18', 'capabilities': {}, 'clientInfo': {'name': 't', 'version': '1'}})
    check('K11 MCP-Start: Werkzeuge angeboten, Hinweis auf nur lesen', 'tools' in init['result']['capabilities'] and 'Nur lesender' in init['result']['instructions'])
    tl = s.rpc('tools/list')['result']['tools']; names = [t['name'] for t in tl]
    check('K12 Alle Werkzeuge sind als «nur lesen» gekennzeichnet, keines schreibt oder löscht',
          len(tl) >= 8 and all(t['annotations']['readOnlyHint'] and not t['annotations']['destructiveHint'] and not t['annotations']['openWorldHint'] for t in tl)
          and not any(re.search(r'schreib|loesch|import|speicher|aender|neu', n) for n in names), names)

    u, e, _u = s.tool('uebersicht')
    check('K13 Übersicht: 8 Buchungen, Testbank 3824.5, Konten ohne Stand genannt', not e and u['anzahlBuchungen'] == 5 + 2 and any(x['name'] == 'Testbank' and x['stand'] == 3824.5 for x in u['konten']) and 'Privatkonto' in u['kontenOhneStand'], _u)
    m, e, _m = s.tool('monatsverlauf'); assert not e, _m
    mm = {x['monat']: x for x in m['monate']}
    check('K14 Monatsverlauf: Mai 4300 Einnahmen, 1355.5 Ausgaben (Umbuchung zählt nicht), Juni 60', mm['2026-05']['einnahmen'] == 4300 and mm['2026-05']['ausgaben'] == 1355.5 and mm['2026-06']['ausgaben'] == 60, m)
    c, e, _ = s.tool('summe_nach_kategorie', von='2026-05', bis='2026-05')
    check('K15 Summe nach Kategorie: Mai total 1355.5, Miete zuerst mit 1200', c['total'] == 1355.5 and c['kategorien'][0]['summe'] == 1200 and c['kategorien'][0]['kategorie'] == 'Miete', c)
    bv, e, _ = s.tool('budget_vergleich', monat='2026-05'); lb = next(x for x in bv['kategorien'] if x['plan'] == 500)
    check('K16 Budget Lebensmittel: Plan 500, ausgegeben 125.5, verbleibend 374.5', lb['ist'] == 125.5 and lb['verbleibend'] == 374.5 and lb['verbrauchtProzent'] == 25.1, bv)
    bu, e, raw = s.tool('buchungen', suche='testmarkt')
    check('K17 Suche findet beide Testmarkt-Buchungen, Summe stimmt, Karte nur mit letzten 8 Ziffern', bu['treffer'] == 2 and bu['summe'] == -145.5 and CARD not in raw and '78901234' in raw, bu)
    bu2, e2, raw2 = s.tool('buchungen', limit=9999)
    check('K18 Zeilenzahl ist begrenzt (höchstens 200) und neueste zuerst', not e2 and len(bu2['zeilen']) <= 200 and bu2['zeilen'][0]['datum'] >= bu2['zeilen'][-1]['datum'])
    _, e3, t3 = s.tool('buchungen', von='gestern')
    check('K19 Ungültiges Datum gibt eine verständliche Fehlermeldung', e3 and 'JJJJ-MM' in t3, t3)
    off, e, _ = s.tool('offene_buchungen')
    check('K20 Offene Buchungen: genau die ohne Kategorie (Kiosk, -30)', off['anzahl'] == 1 and off['summe'] == -30, off)
    te, e, _ = s.tool('top_empfaenger', art='ausgaben')
    check('K21 Top-Empfänger: Vermieter Muster 1200 vorne', te['empfaenger'][0]['name'] == 'Vermieter Muster' and te['empfaenger'][0]['summe'] == 1200, te)
    allraw = ' '.join(s.tool(n)[2] for n in ['uebersicht', 'konten', 'abos_und_ziele', 'offene_buchungen']) + raw + raw2
    check('K22 In keiner Antwort steht eine volle IBAN, Kartennummer, Referenz oder ein Geheimnis', not any(x in allraw for x in [IBAN, IBAN.replace(' ', ''), CARD, REF, '12-345678-9', 'GEHEIM']))
    unk = s.rpc('tools/call', {'name': 'loeschen', 'arguments': {}})
    check('K23 Unbekanntes Werkzeug wird abgelehnt', 'error' in unk)
    bad = s.raw('das ist kein json'); ok = s.rpc('ping')
    check('K24 Ungültige Nachricht stört den Dienst nicht', bad['error']['code'] == -32700 and ok['result'] == {})
    s.close()

    check('K25 Die Auszugsdatei und der Ordner sind danach unverändert (nichts geschrieben)', hashlib.sha256(enc.read_bytes()).hexdigest() == before and sorted(os.listdir(tmp)) == listing)
    w = Dienst(enc, 'falsches-passwort'); _, e, t = w.tool('uebersicht'); w.close()
    check('K26 Falsches Passwort: Fehlermeldung, keine Daten', e and 'Falsches Passwort' in t and 'Testbank' not in t, t)
    n0 = Dienst(enc, None); _, e, t = n0.tool('uebersicht'); n0.close()
    check('K27 Ohne Passwort: klare Meldung, keine Daten', e and 'FINANZEN_PASSWORT' in t)
    pl = tmp / 'plain.json'; pl.write_text(json.dumps(X)); q = Dienst(pl); u2, e, _ = q.tool('uebersicht'); q.close()
    check('K28 Auch ein unverschlüsselter Auszug (nur für Tests) lässt sich lesen', not e and u2['anzahlBuchungen'] == 7)

    src = SERVER.read_text()
    forbidden = ['writeFile', 'appendFile', 'unlink', 'rmSync', 'rename', 'mkdir', 'createWriteStream', "require('http", "require('https", "require('net", "require('child_process", 'fetch(', 'XMLHttpRequest', 'dgram', 'process.env.FINANZEN_PASSWORT)', 'console.log', 'console.error']
    check('K29 Quelltext: keine Schreibzugriffe, kein Netzwerk, keine Unterprozesse, keine Ausgabe des Passworts', not [f for f in forbidden if f in src], [f for f in forbidden if f in src])

    check('K30 Keine JavaScript-Fehler in der App', not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
