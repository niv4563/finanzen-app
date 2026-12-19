#!/usr/bin/env python3
"""Tests für den Reiter Budget › Einkommen (ab 1.98.0). Nur erfundene Testdaten.
Aufruf: python3 tests/einkommen_test.py www   → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""() => {
  D = blank(); const T = TODAY;
  for(let i=-3;i<=6;i++){ const ym = ymAdd(T,i); D.income[ym] = 5000; (D.plan.miete ??= {})[ym] = 1500; }
  calc(); render(); return true;
}"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 412, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500)
    p.evaluate(SEED)
    # E1: Reiter im Budget, direkt nach «Planen», per Antippen erreichbar
    p.evaluate("()=>{S.view='budget';render();}"); p.wait_for_timeout(200)
    tabs = p.evaluate("()=>[...document.querySelectorAll('.hubtabs a')].map(a=>a.innerText.trim())")
    check('E1 Budget hat den Reiter «Einkommen» nach «Planen»', tabs[:4] == ['Übersicht', 'Im Griff', 'Planen', 'Einkommen'], tabs)
    p.locator('.hubtabs a', has_text='Einkommen').click(); p.wait_for_timeout(300)
    check('E2 Reiter zeigt das geplante Einkommen pro Monat', p.evaluate("()=>S.view==='einkommen' && /Lohn netto pro Monat/.test($('#main').innerText)"))
    # E3: Auf dem Handy «Lohn ändern» antippen, «nur dieser Monat» → nur dieser Monat ändert
    ym = p.evaluate("()=>S.incY===TODAY.slice(0,4)?TODAY:C.months.find(m=>m.startsWith(S.incY))")
    other = p.evaluate(f"()=>C.months.find(m=>m.startsWith(S.incY) && m!=='{ym}')")
    p.locator(f'button[data-act="incedit"][data-id="_lohn"][data-ym="{ym}"]').click(); p.wait_for_timeout(300)
    check('E3 Dialog öffnet sich auf dem Handy', p.evaluate("()=>$('#dlg').open"))
    p.fill('#isv', '6100'); p.check('input[name=isc][value=one]'); p.click('[data-dlg="ok"]'); p.wait_for_timeout(300)
    r = p.evaluate(f"()=>[lohnOf('{ym}'), lohnOf('{other}'), S.view]")
    # Nach dem Speichern kann bei frischen Testdaten der einmalige Hinweis «Kategorien neu einordnen» erscheinen – schliessen.
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")
    check('E4 «nur dieser Monat» ändert nur diesen Monat', abs(r[0]-6100) < .01 and abs(r[1]-5000) < .01 and r[2] == 'einkommen', r)
    # E5: «ab diesem Monat» ändert auch die Folgemonate
    nx = p.evaluate(f"()=>ymAdd('{ym}',1)")
    p.locator(f'button[data-act="incedit"][data-id="_lohn"][data-ym="{ym}"]').click(); p.wait_for_timeout(300)
    p.fill('#isv', '5500'); p.check('input[name=isc][value=fwd]'); p.click('[data-dlg="ok"]'); p.wait_for_timeout(300)
    r = p.evaluate(f"()=>[lohnOf('{ym}'), lohnOf('{nx}'), lohnOf(ymAdd('{ym}',-1))]")
    check('E5 «ab diesem Monat» ändert die Folgemonate, nicht die früheren', abs(r[0]-5500) < .01 and abs(r[1]-5500) < .01 and abs(r[2]-5000) < .01, r)
    # E6: Jahreswechsel mit ‹ ›
    yrs = p.evaluate("()=>[...new Set(C.months.map(m=>m.slice(0,4)))]")
    if len(yrs) > 1:
        p.evaluate(f"()=>{{S.incY='{yrs[0]}';render();}}"); p.locator('button[data-act="einky"]').nth(1).click(); p.wait_for_timeout(200)
        check('E6 Jahr wechseln mit ›', p.evaluate("()=>S.incY") == yrs[1])
    else: check('E6 Jahr wechseln (nur ein Jahr vorhanden)', True)
    check('E7 Keine Programmfehler', not errs, errs[:3])
    b.close()
print(f'{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
