#!/usr/bin/env python3
"""Tests für 2.0.0: Kontostand anpassen (Anfangsstand wird um die Differenz korrigiert). Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/kontostand_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
SEED = r"""() => { D = blank();
  D.accounts.push({id:'tk', name:'Testkonto', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2026-05', start:1000, out:0, outM:{}, abos:false});
  D.tx.push({id:'m1', d:'2026-05-10', a:200, c:'lebensmittel', acc:'tk', n:'Einkauf'}, {id:'m2', d:'2026-06-01', a:3000, c:'_inc', acc:'tk', n:'Lohn'}, {id:'m3', d:'2026-06-10', a:150, c:'lebensmittel', acc:'tk', n:'Einkauf'});
  calc(); return true; }"""
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:300])
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); S.view='start'; render(); }"); p.wait_for_timeout(300)
    calc0 = p.evaluate("()=>accValRaw(D.accounts.find(a=>a.id==='tk'))")
    check('K1 Ausgangslage: App rechnet 1000 − 200 + 3000 − 150 = 3650', abs(calc0 - 3650) < .005, calc0)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); balDialog('tk'); }"); p.wait_for_timeout(200)
    v = p.evaluate("()=>[$('#bv2').value, $('#dlgbody').innerText]")
    check('K2 Dialog schlägt den heute gerechneten Stand vor und nennt ihn', '3' in v[0] and '650' in v[0] and 'rechnet heute' in v[1], v)
    p.fill('#bv2', '3500'); p.dispatch_event('#bv2', 'input'); p.wait_for_timeout(100)
    check('K3 Differenz wird vor dem Speichern angezeigt (−150)', '150' in p.inner_text('#ksdiff') and '−' in p.inner_text('#ksdiff'), p.inner_text('#ksdiff'))
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(300)
    r = p.evaluate("()=>{ const a=D.accounts.find(x=>x.id==='tk'); return {v:accValRaw(a), start:a.start, bal:D.bal.tk, log:D.balLog}; }")
    check('K4 Stand gilt sofort genau (3500)', abs(r['v'] - 3500) < .005, r)
    check('K5 Anfangsstand um die Differenz angepasst (1000 → 850)', abs(r['start'] - 850) < .005, r)
    check('K6 Änderung nachvollziehbar gespeichert (alt, neu, Differenz)', r['log'] and r['log'][-1]['alt'] == 3650 and r['log'][-1]['neu'] == 3500 and r['log'][-1]['diff'] == -150, r['log'])
    nb = p.evaluate("()=>{ const a=D.accounts.find(x=>x.id==='tk'); D.tx.push({id:'m4', d:'2026-06-15', a:80, c:'lebensmittel', acc:'tk', n:'Neu'}); calc(); return accValRaw(a); }")
    check('K7 Neue Buchung danach wird genau abgezogen (3500 − 80)', abs(nb - 3420) < .005, nb)
    ks = p.evaluate("()=>{ const a=D.accounts.find(x=>x.id==='tk'); return {base:+a.start + D.tx.filter(t=>t.acc==='tk').reduce((s,t)=>s+(t.c==='_inc'?t.a:-t.a),0), app:accValRaw(a)}; }")
    check('K8 Auch «Anfangsstand + alle Buchungen» ergibt jetzt den App-Stand', abs(ks['base'] - ks['app']) < .005, ks)
    p.evaluate("()=>{ balDialog('tk'); }"); p.wait_for_timeout(150); p.fill('#bv2', '3420'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(300)
    r2 = p.evaluate("()=>{ const a=D.accounts.find(x=>x.id==='tk'); return {v:accValRaw(a), start:a.start, n:D.balLog.length}; }")
    check('K9 Gleicher Stand nochmals: nichts ändert sich', abs(r2['v'] - 3420) < .005 and abs(r2['start'] - 850) < .005, r2)
    p.evaluate("()=>{ balDialog('tk'); }"); p.wait_for_timeout(150); p.fill('#bv2', 'abc'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(200)
    r3 = p.evaluate("()=>({open:$('#dlg').open, start:D.accounts.find(a=>a.id==='tk').start})")
    check('K10 Ungültige Eingabe ändert nichts', r3['open'] and abs(r3['start'] - 850) < .005, r3)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")
    check('K11 Keine JavaScript-Fehler', not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
