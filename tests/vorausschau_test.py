#!/usr/bin/env python3
"""Tests für 1.99.10: Vorausschau kommender Ausgaben. Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/vorausschau_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""() => { D = blank(); D.cats.push({id:'abo', name:'Testabos', group:'fix', acc:null}, {id:'wohn', name:'Testwohnen', group:'fix', acc:null}, {id:'essen', name:'Testessen', group:'leben', acc:null});
  D.settings.acAuto = false; let i = 0; const tx = (d, c, a, n) => D.tx.push({id:'t' + (i++), d, c, a, sa:-a, n, src:'bank', imp:true, bacc:'pf', acc:'pf'});
  // monatlich, gleicher Betrag: Streaming am 3., bisher Jan–Jun gebucht, Juli fehlt noch (heute 15.06. → nächste Zahlung 03.07.)
  for(let m = 1; m <= 6; m++) tx('2026-0' + m + '-03', 'abo', 15.9, 'TESTSTREAM COM Karten Nr 1234');
  // monatlich, Betrag schwankt etwas: Strom ca. am 20. (Mai war am 20.05., fällig ca. 20.06.)
  [88.2, 91.0, 85.7, 90.3, 89.1].forEach((a, k) => tx('2026-0' + (k + 1) + '-20', 'wohn', a, 'TESTSTROM AG Rechnung'));
  // vierteljährlich: Versicherung 01.01., 01.04. → nächste 01.07. (in 16 Tagen)
  tx('2025-10-01', 'wohn', 310, 'TESTVERSICHERUNG Praemie'); tx('2026-01-01', 'wohn', 310, 'TESTVERSICHERUNG Praemie'); tx('2026-04-01', 'wohn', 310, 'TESTVERSICHERUNG Praemie');
  // Zufallseinkäufe ohne Rhythmus → dürfen NICHT erkannt werden
  ['2026-01-04', '2026-01-29', '2026-03-02', '2026-03-05', '2026-05-27'].forEach((d, k) => tx(d, 'essen', 20 + k * 9, 'TESTLADEN ZUFALL'));
  // bereits gebucht diesen Monat: Handy am 10.06., schon da → nicht nochmals erwarten
  for(let m = 1; m <= 6; m++) tx('2026-0' + m + '-10', 'abo', 29, 'TESTFUNK MOBIL');
  // kleine Beträge (< CHF 5) ignorieren
  for(let m = 1; m <= 6; m++) tx('2026-0' + m + '-07', 'abo', 2.5, 'TESTKLEIN');
  calc(); render(); return true; }"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED); p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")

    f = p.evaluate("()=>vaFind().map(x=>({k:x.key,per:x.per,amt:x.amt,next:x.next,fix:x.fix}))")
    ks = {x['k']: x for x in f}
    check('A1 Monatliches Abo erkannt (Betrag CHF 15.90, nächste Zahlung 03.07.)', any('teststream' in k and x['per'] == 'monatlich' and x['amt'] == 1590 and x['next'] == '2026-07-03' for k, x in ks.items()), f)
    check('A2 Strom mit schwankendem Betrag erkannt, als «ca.» (nicht fix)', any('teststrom' in k and not x['fix'] and 8500 < x['amt'] < 9200 for k, x in ks.items()), f)
    check('A3 Vierteljährliche Versicherung erkannt, nächste 01.07.', any('testversicherung' in k and x['per'] == 'vierteljährlich' and x['next'] == '2026-07-01' for k, x in ks.items()), f)
    check('A4 Zufallseinkäufe ohne Rhythmus werden nicht erkannt', not any('testladen' in k for k in ks), f)
    check('A5 Beträge unter CHF 5 werden ignoriert', not any('testklein' in k for k in ks), f)
    d = p.evaluate("()=>vaDue(30).map(x=>({k:x.key,due:x.due}))")
    check('A6 In 30 Tagen fällig: Strom (20.06.), Versicherung (01.07.), Streaming (03.07.)', {x['k'].split()[0] for x in d} >= {'teststrom', 'testversicherung', 'teststream'}, d)
    check('A7 Bereits gebuchte Zahlung (Handy 10.06.) wird nicht erneut erwartet', not any('testfunk' in x['k'] for x in d if x['due'] < '2026-07-05' and x['due'] <= '2026-06-30'), d)
    d7 = p.evaluate("()=>vaDue(7).map(x=>x.key)")
    check('A8 Nur 7 Tage: nur der Strom (20.06. liegt innerhalb, Juli nicht)', len(d7) == 1 and 'teststrom' in d7[0], d7)
    # Zahlung ist inzwischen gebucht → verschwindet
    p.evaluate("()=>{ D.tx.push({id:'neu1', d:'2026-06-14', c:'wohn', a:90, sa:-90, n:'TESTSTROM AG Rechnung', src:'bank', imp:true, bacc:'pf', acc:'pf'}); calc(); }")
    d2 = p.evaluate("()=>vaDue(30).map(x=>x.key)")
    d2 = p.evaluate("()=>vaDue(30).map(x=>({k:x.key,due:x.due}))")
    check('A9 Nach Buchung der Stromrechnung wird die alte Fälligkeit (20.06.) nicht mehr gezeigt', not any('teststrom' in x['k'] and x['due'] < '2026-07-01' for x in d2), d2)
    # Dauerauftrag/Plan vorhanden → nicht doppelt
    p.evaluate("()=>{ (D.plans ||= []).push({id:'pl1', name:'Testversicherung', match:'TESTVERSICHERUNG'}); }")
    d3 = p.evaluate("()=>vaDue(30).map(x=>x.key)")
    check('A10 Als Plan hinterlegte Zahlung wird nicht doppelt gezählt', not any('testversicherung' in k for k in d3), d3)
    # Anzeige
    p.evaluate("()=>{ S.view='budget'; render(); }"); p.wait_for_timeout(300)
    t = p.evaluate("()=>$('#vausschau')?.innerText||''")
    check('A11 Karte im Budget zeigt Summe, Daten und Hinweis «Schätzungen»', 'kommt in den nächsten 30 Tagen' in t and 'Schätzungen' in t and 'TESTSTREAM' in t.upper(), t[:300])
    check('A12 Keine Buchung/Plan durch die Anzeige entstanden', p.evaluate("()=>D.tx.length") == 6 + 5 + 3 + 5 + 6 + 6 + 1 and p.evaluate("()=>D.plans.length") == 1)
    n0 = p.evaluate("()=>D.tx.length")
    for v in ['home', 'start', 'budget', 'konten']:
        p.evaluate(f"()=>{{ S.view='{v}'; render(); }}")
    check('A13 Karte wird nicht mehrfach eingefügt', p.evaluate("()=>(S.view='budget', render(), render(), document.querySelectorAll('#vausschau').length)") <= 1)
    check('A14 Keine JavaScript-Fehler', not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
