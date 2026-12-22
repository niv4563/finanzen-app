#!/usr/bin/env python3
"""Tests für 2.1.3: Nach dem Hochladen verändert jede neue Buchung den Kontostand (Plus und Minus).
Nur erfundene Testdaten (PostFinance-ähnliche Datei ohne Kontostand).
Aufruf: python3 tests/importsaldo_test.py www → Exit-Code 0 = alles in Ordnung"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime, tempfile
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
tmp = tempfile.mkdtemp()
PF = ('Datum von:;="01.12.2026"\nDatum bis:;="21.12.2026"\nKategorie:;="Alle"\nKonto:;="CH0000000000000000001"\nWährung:;="CHF"\n\n'
      'Datum;Bewegungstyp;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie\n\n'
      '21.12.2026;Buchung;"GUTSCHRIFT TESTFIRMA LOHN";2000;;;Sonstige Einnahmen\n'
      '21.12.2026;Buchung;"KAUF TESTLADEN A";;-30;;Einkaufen\n'
      '15.12.2026;Buchung;"KAUF TESTLADEN B";;-50;;Einkaufen\n'
      '10.12.2026;Buchung;"LASTSCHRIFT TESTVERSICHERUNG";;-120;;Versicherungen\n\nDisclaimer:\nTesttext.\n')
open(f'{tmp}/pf.csv', 'w', encoding='utf-8-sig').write(PF)
PF2 = PF.replace('21.12.2026;Buchung;"KAUF TESTLADEN A";;-30', '20.12.2026;Buchung;"KAUF TESTLADEN C";;-40')
open(f'{tmp}/pf2.csv', 'w', encoding='utf-8-sig').write(PF2)
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:500])
def upload(p, f, acc, stand=None):
    p.evaluate("()=>{ const d=document.querySelector('#dlg'); if(d&&d.open) d.close(); bkUpDialog(); }"); p.wait_for_timeout(300)
    p.evaluate("(a)=>{ document.querySelector('#bkacc').value=a; }", acc); p.set_input_files('#bkfile', f); p.wait_for_timeout(500)
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(900)
    for _ in range(6):
        if not p.evaluate("()=>document.querySelector('#dlg')?.open"): break
        if p.evaluate("()=>(document.querySelector('#dlg h3')?.textContent||'').startsWith('Import fertig')"):
            p.wait_for_timeout(400); r = p.evaluate("()=>document.querySelector('#dlgbody').innerText")
            return r
        p.evaluate("(a)=>document.querySelectorAll('#dlg select').forEach(s=>{ if([...s.options].some(o=>o.value===a)) s.value=a; })", acc)
        if stand is not None and p.query_selector('#isbox [data-isacc]'): p.fill('#isbox [data-isacc]', stand); stand = None
        p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(900)
    return p.evaluate("()=>document.querySelector('#dlg')?.innerText||''")
val = lambda p, id: p.evaluate("(id)=>accValRaw(D.accounts.find(a=>a.id===id))", id)
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 12, 21, 19, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500)
    p.evaluate("""()=>{ D=blank(); (D.flags??={}).cls1=true; const acc=(id,name,start,ym)=>({id,name,kind:'asset',grp:'alltag',cur:'CHF',rate:0,startYm:ym,start,out:0,outM:{},abos:false});
      D.accounts.push(acc('pa','Testkonto A',0,'2026-01'), acc('pb','Testkonto B',500,'2026-12'), acc('pc','Testkonto C',0,'2026-01'));
      D.bal = {pa:{d:'2026-12-21', v:1000, src:'hand', ids:[]}};   // Stand am 21.12. eingetragen, bevor die Datei hochgeladen wurde
      calc(); S.view='import'; render(); }""")
    a0 = val(p, 'pa'); txt = upload(p, f'{tmp}/pf.csv', 'pa'); a1 = val(p, 'pa')
    check('K1 Stand am 21.12. eingetragen, Datei 10.–21.12. hochgeladen: alle neuen Buchungen zählen (1000 + 2000 − 30 − 50 − 120 = 2800)', a0 == 1000 and abs(a1 - 2800) < 0.005, (a0, a1, txt[:300]))
    check('K2 Abschluss zeigt vorher → nachher und die Veränderung (+1\'800.00)', "vorher CHF 1'000.00" in txt and "2'800.00" in txt and "+1'800.00" in txt, txt[:600])
    check('K3 Abschluss erklärt die Anpassung und bietet «zurücknehmen» an', 'vor deinem eingetragenen Stand' in txt and 'zurücknehmen' in txt, txt[:700])
    p.click('[data-act=isaundo]'); p.wait_for_timeout(300); a2 = val(p, 'pa')
    check('K4 «Zurücknehmen»: nur die Buchungen vom 21.12. zählen (1000 + 2000 − 30 = 2970)', abs(a2 - 2970) < 0.005, a2)
    txt2 = upload(p, f'{tmp}/pf.csv', 'pa'); a3 = val(p, 'pa')
    check('K5 Dieselbe Datei nochmals: nichts Neues, Kontostand unverändert', abs(a3 - 2970) < 0.005, (a3, txt2[:200]))
    txt3 = upload(p, f'{tmp}/pf2.csv', 'pa'); a4 = val(p, 'pa')
    check('K6 Datei mit einer weiteren Buchung (20.12., −40): Kontostand −40', abs(a4 - 2930) < 0.005, (a4, txt3[:300]))
    b0 = val(p, 'pb'); upload(p, f'{tmp}/pf.csv', 'pb'); b1 = val(p, 'pb')
    check('K7 Konto ohne Stand (Startmonat Dezember): alle Buchungen zählen (500 + 1800 = 2300)', abs(b0 - 500) < 0.005 and abs(b1 - 2300) < 0.005, (b0, b1))
    upload(p, f'{tmp}/pf.csv', 'pc', stand='5000'); c1 = val(p, 'pc')
    check('K8 «Kontostand heute» beim Hochladen eingetragen: dieser gilt genau (5000)', abs(c1 - 5000) < 0.005, c1)
    check('K9 Keine Skriptfehler', not errs, errs[:3])
    b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
