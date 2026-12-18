#!/usr/bin/env python3
"""Tests für 1.99.8: Kategorien aus dem Buchungstext lernen. Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/kategorien_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""() => { D = blank(); D.cats.push({id:'oev', name:'Testverkehr', group:'fix', acc:null}, {id:'abo', name:'Testabos', group:'fix', acc:null}, {id:'essen', name:'Testessen', group:'leben', acc:null});
  D.settings.acAuto = false;   // Test steuert selbst
  let i = 0; const tx = (d, c, a, n) => D.tx.push({id:'t' + (i++), d, c, a, sa:-a, n, src:'bank', imp:true, bacc:'pf', acc:'pf'});
  // Geschichte: allgemeine Wörter («Karten Nr», «TWINT») kommen überall vor, aussagekräftig sind «testbahn», «teststream», «testmarkt»
  for(let m = 1; m <= 5; m++){ const d = '2026-0' + m + '-1';
    tx(d + '0', 'oev', 12.4, 'TWINT TESTBAHN Karten Nr 1234'); tx(d + '1', 'oev', 8.2, 'TWINT TESTBAHN Karten Nr 1234');
    tx(d + '2', 'abo', 15.9, 'TESTSTREAM COM Karten Nr 1234'); tx(d + '3', 'essen', 45.3, 'TESTMARKT AARAU Karten Nr 1234'); tx(d + '4', 'essen', 38.1, 'TESTMARKT OLTEN Karten Nr 1234'); }
  D.tx.push({id:'o1', d:'2026-06-10', c:'_offen', a:10.6, sa:-10.6, n:'TWINT TESTBAHN Karten Nr 9876', src:'bank', imp:true, bacc:'pf', acc:'pf'},
            {id:'o2', d:'2026-06-11', c:'_offen', a:15.9, sa:-15.9, n:'TESTSTREAM COM', src:'bank', imp:true, bacc:'pf', acc:'pf'},
            {id:'o3', d:'2026-06-12', c:'_offen', a:22.0, sa:-22, n:'NEUER LADEN Karten Nr 1234', src:'bank', imp:true, bacc:'pf', acc:'pf'});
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

    r = p.evaluate("()=>klTokens({n:'TWINT TESTBAHN Karten Nr 9876 CH'})")
    check('L1 Allerweltswörter (TWINT, Karten, Nr, CH, Nummern) zählen nicht', r == ['testbahn'], r)
    r = p.evaluate("()=>['o1','o2','o3'].map(id=>{ const x=acBest(D.tx.find(t=>t.id===id)); return x && [x.c, Math.round(x.p*100)]; })")
    check('L2 «TESTBAHN» → Testverkehr, sicher genug für automatisch (≥ 75 %)', r[0] and r[0][0] == 'oev' and r[0][1] >= 75, r)
    check('L3 «TESTSTREAM» → Testabos (≥ 75 %)', r[1] and r[1][0] == 'abo' and r[1][1] >= 75, r)
    check('L4 Unbekannter Händler mit nur Allerweltswörtern: nicht automatisch', r[2] is None or r[2][1] < 75, r)
    r = p.evaluate("()=>{ D.settings.acAuto = true; const n = acRun(); return [n, D.tx.find(t=>t.id==='o1').c, D.tx.find(t=>t.id==='o2').c, D.tx.find(t=>t.id==='o3').c]; }")
    check('L5 Automatische Zuordnung ordnet die sicheren zu, den unbekannten nicht', r[1:] == ['oev', 'abo', '_offen'], r)
    r = p.evaluate("()=>klPredict({n:'Testmarkt Bern', sa:-30, imp:true, c:'_offen', d:'2026-06-14'})")
    check('L6 Gelernt auch mit anderem Ort: «Testmarkt» → Testessen', r and r['c'] == 'essen', r)
    r = p.evaluate("()=>klPredict({n:'TESTBAHN Rückerstattung', sa:12.4, imp:true, c:'_offen', d:'2026-06-14'})")
    check('L7 Einnahmen getrennt: eine Gutschrift wird nicht als Ausgabe-Kategorie gelernt', r is None, r)
    p.evaluate("()=>{ S.view='budget'; S.ym='2026-06'; render(); }"); p.wait_for_timeout(300)
    t = p.evaluate("()=>$('#klopen')?.innerText || ''")
    check('L8 Budget zeigt Ausgaben ohne Kategorie (1 · CHF 22.00) mit «Jetzt zuordnen»', '1 Ausgaben ohne Kategorie' in t and 'CHF 22.00' in t and 'Jetzt zuordnen' in t, t)
    r = p.evaluate("""()=>{ const L=[]; for(let i=0;i<6;i++) L.push({id:'z'+i, d:'2026-05-0'+(i+1), c:'abo', a:9, sa:-9, n:'TESTFALSCH '+i, imp:true, src:'bank', ai:2});
      const a = klPredict({n:'TESTFALSCH', sa:-9, imp:true, c:'_offen', d:'2026-06-14'}, klModel(L));
      L.forEach(t=>t.acOk=1); const b = klPredict({n:'TESTFALSCH', sa:-9, imp:true, c:'_offen', d:'2026-06-14'}, klModel(L)); return [a, b && b.c]; }""")
    check('L9 Eigene unbestätigte Automatik-Zuordnungen lernen nicht mit, bestätigte schon', r[0] is None and r[1] == 'abo', r)
    check('Keine JavaScript-Fehler', not errs, errs[:3])
    b.close()

print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
