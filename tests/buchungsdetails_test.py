#!/usr/bin/env python3
"""Tests für 1.99.13: Buchungsdetails (Empfänger/Zahler, Bemerkung, fehlende Angaben, Kontostand sofort). Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/zeit_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()


SEED = r"""() => { D = blank(); D.accounts.push({id:'tk', name:'Testkonto', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false, liquid:true});
  D.accMap = {'wallet:Testkonto':'tk', 'id:REV1':'tk'}; D.settings.acAuto = false; calc(); render(); return true; }"""


fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)

SEED2 = """() => { D = blank(); D.accounts.push({id:'tk', name:'Testkonto', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false});
  D.accounts.push({id:'tw', name:'Testwallet', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false});
  D.settings.acAuto = false; D.cats.push({id:'essen', name:'Essen', group:'freizeit', acc:null});
  const mk = (id, d, sa, n, c, extra) => Object.assign({id, d, sa, a:Math.abs(sa), c, n, imp:1, src:'bank', acc:'tk', bacc:'tk'}, extra||{});
  D.tx.push(mk('i1','2026-06-01',-10,'KAUF/DIENSTLEISTUNG VOM 01.06.2026 Testmarkt Aarau','essen'));
  D.tx.push(mk('i2','2026-06-03',-12,'KAUF/DIENSTLEISTUNG VOM 03.06.2026 Testmarkt Aarau','essen'));
  D.tx.push(mk('i3','2026-06-08',-9,'KAUF/DIENSTLEISTUNG VOM 08.06.2026 Testmarkt Aarau','_offen'));
  D.tx.push(mk('i4','2026-06-09',-5,'TWINT KAUF/DIENSTLEISTUNG VOM 09.06.2026 Kiosk Sued','_offen'));
  D.tx.push(mk('i5','2026-06-10',-7,'LASTSCHRIFT','_offen'));
  D.tx.push(mk('i6','2026-06-05',-20,'Auto Testmarkt Nachtrag','essen',{ai:2}));
  D.bal = {tk:{d:'2026-06-01', v:1000, src:'bank'}, tw:{d:'2026-06-01', v:500, src:'wallet'}};
  calc(); render(); return true; }"""

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED2); p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")

    r = p.evaluate("()=>{ const n = bdAuto(); const g = id => D.tx.find(t=>t.id===id); return {n, pe:['i1','i2','i3','i4','i5'].map(i=>g(i).pe)}; }")
    check('B1 Empfänger wird aus dem Buchungstext abgeleitet (ohne Datum, ohne Zusatz «Kauf/Dienstleistung»)', r['pe'][0].lower().startswith('testmarkt') and r['pe'][3].lower().startswith('kiosk'), r)
    check('B2 Allgemeiner Text ohne Händler («Lastschrift») ergibt keinen erfundenen Empfänger', r['pe'][4] == '', r)

    r = p.evaluate("()=>{ const H = bdHistory(); const t = D.tx.find(x=>x.id==='i3'); const u = D.tx.find(x=>x.id==='i4'); return {s:bdSuggest(t,H), u:bdSuggest(u,H), m:bdMissing(u), m5:bdMissing(D.tx.find(x=>x.id==='i5'))}; }")
    check('B3 Vorschlag aus bestätigter Geschichte: gleicher Händler zweimal «Essen» → sicher', r['s'] and r['s']['c'] == 'essen' and r['s']['safe'], r)
    check('B4 Unbekannter Händler: kein Vorschlag, Buchung gilt als unvollständig (Kategorie)', r['u'] is None and 'Kategorie' in r['m'], r)
    check('B5 Fehlender Empfänger wird gemeldet', 'Empfänger/Zahler' in r['m5'], r)
    r = p.evaluate("()=>{ const H = bdHistory(); return H['TESTMARKT AARAU'] ? H['TESTMARKT AARAU'].n : (Object.values(H)[0]||{}).n; }")
    check('B6 Automatisch zugeordnete, nicht bestätigte Buchung (ai=2) zählt nicht als Lernquelle', r == 2, r)

    p.evaluate("()=>{ S.view='angaben'; render(); }"); p.wait_for_timeout(300)
    body = p.evaluate("()=>document.querySelector('#main').innerText")
    check('B7 Ansicht «Angaben ergänzen» zeigt Fehlendes und den sicheren Vorschlag', 'Angaben ergänzen' in body and 'Fehlt' in body and 'Alle übernehmen' in body, body[:300])
    p.click('[data-act="bdall"]'); p.wait_for_timeout(300)
    r = p.evaluate("()=>({c:D.tx.find(x=>x.id==='i3').c, ai:D.tx.find(x=>x.id==='i3').ai, u:D.tx.find(x=>x.id==='i4').c})")
    check('B8 «Alle übernehmen» ergänzt nur sichere Vorschläge, der Unbekannte bleibt offen', r['c'] == 'essen' and r['ai'] == 2 and r['u'] == '_offen', r)

    # Buchungsdialog: Empfänger und Bemerkung speichern
    p.evaluate("()=>txDialog(D.tx.find(x=>x.id==='i4'))"); p.wait_for_timeout(300)
    has = p.evaluate("()=>!!document.getElementById('bdpe') && !!document.getElementById('bdnt')")
    check('B9 Buchungsdialog hat Empfänger/Zahler und Bemerkung', has)
    p.fill('#bdpe', 'Kiosk Sued AG'); p.fill('#bdnt', 'Zeitung und Kaffee'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(300)
    r = p.evaluate("()=>{ const t = D.tx.find(x=>x.id==='i4'); return {pe:t.pe, nt:t.nt, pa:t.pa||0}; }")
    check('B10 Empfänger und Bemerkung werden gespeichert; von Hand geändert = nicht mehr «automatisch»', r['pe'] == 'Kiosk Sued AG' and r['nt'] == 'Zeitung und Kaffee' and r['pa'] == 0, r)

    # Kontostand sofort nachführen
    v0 = p.evaluate("()=>accValRaw(D.accounts.find(a=>a.id==='tk'))")
    p.evaluate("()=>txDialog(null,{c:'essen',a:25,acc:'tk'})"); p.wait_for_timeout(200)
    p.fill('#fa', '25'); p.fill('#bdpe', 'Testbeiz'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(400)
    v1 = p.evaluate("()=>accValRaw(D.accounts.find(a=>a.id==='tk'))")
    check('B11 Neue Buchung von Hand zieht sofort vom Konto ab (Konto mit Bankstand)', abs((v0 - v1) - 25) < .005, (v0, v1))
    toast = p.evaluate("()=>document.body.innerText")
    check('B12 Meldung nennt den neuen Kontostand', 'Kontostand «Testkonto»' in toast, toast[-200:])

    w0 = p.evaluate("()=>accValRaw(D.accounts.find(a=>a.id==='tw'))")
    p.evaluate("()=>txDialog(null,{c:'essen',a:40,acc:'tw'})"); p.wait_for_timeout(200)
    p.fill('#fa', '40'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(400)
    w1 = p.evaluate("()=>accValRaw(D.accounts.find(a=>a.id==='tw'))")
    check('B13 Neue Buchung von Hand zieht auch bei einem Konto mit Wallet-Stand sofort ab', abs((w0 - w1) - 40) < .005, (w0, w1))

    body = p.evaluate("()=>{ for(const v of ['buchungen','konten','angaben','home']){ S.view=v; render(); } return document.body.innerText; }")
    check('B14 Keine unfertigen Werte im Bildschirm (undefined, NaN, null)', not any(w in body for w in ['undefined', 'NaN', 'null']), body[:200])
    check('B15 Keine JavaScript-Fehler', not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
