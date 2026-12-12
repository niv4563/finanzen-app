#!/usr/bin/env python3
"""Tests für Budget › Übersicht (ab 1.98.0): ein Block, gleiche Zahlen wie die Monatsrechnung,
Miete nur einmal gezählt. Nur erfundene Testdaten.
Aufruf: python3 tests/budget_test.py www   → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

# Erfunden: Lohn 5000. Miete 1200 geht aufs Testkonto Wohnen, von dort fix 1100.
# Zusätzlich (falsch) budgetiert: Hypothek 600 und Nebenkosten 500 → doppelt.
SEED = r"""() => {
  D = blank(); const T = TODAY;
  D.accounts.push({id:'wohn', name:'Testkonto Wohnen', kind:'asset', rate:0, startYm:ymAdd(T,-3), start:0, out:1100, outLabel:'Fixe Wohnkosten', outM:{}, abos:false});
  let mc = D.cats.find(c=>c.id==='miete'); if(!mc){ mc = {id:'miete', name:'Miete', group:'fix'}; D.cats.push(mc); } mc.acc = 'wohn';
  D.cats.push({id:'t_hyp', name:'Hypothek', group:'fix'}, {id:'t_nk', name:'Nebenkosten & Energie', group:'fix'});
  for(let i=-3;i<=6;i++){ const ym = ymAdd(T,i); D.income[ym] = 5000; (D.plan.miete ??= {})[ym] = 1200; (D.plan.t_hyp ??= {})[ym] = 600; (D.plan.t_nk ??= {})[ym] = 500; (D.plan.lebensmittel ??= {})[ym] = 600; }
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
    close = "()=>{ if($('#dlg').open) $('#dlg').close(); }"
    p.evaluate(close); p.evaluate("()=>{S.view='budget'; S.bkM=null; render();}"); p.wait_for_timeout(300)
    r = p.evaluate("""()=>{ const m = C.m[TODAY], t = $('#main').innerText;
      return {out:m.out, inc:m.inc, t, cards:$('#main').querySelectorAll('.bdxl,.synccard,.bdband').length, ok:t.includes(chf0(m.out)) && t.includes(chf0(m.inc))}; }""")
    check('B1 Übersicht zeigt nur einen Block (keine zweite Tabelle, kein Monatsbalken)', r['cards'] == 0, r['cards'])
    check('B2 Einkommen und Ausgaben = Werte der Monatsrechnung (wie Planen)', r['ok'], (r['inc'], r['out']))
    check('B3 Doppelte Wohnkosten werden gemeldet', 'Doppelt gezählt' in r['t'] and 'ist schon in der Miete enthalten' in r['t'])
    check('B4 Aufteilung unter Miete sichtbar, zählt nicht nochmals', 'Testkonto Wohnen' in r['t'] and 'zählt nicht nochmals' in r['t'])
    before = r['out']
    p.locator('[data-act="bkmerge"]').click(); p.wait_for_timeout(400); p.evaluate(close)
    r = p.evaluate("""()=>{ const m = C.m[TODAY], pm = ymAdd(TODAY,-1), t = $('#main').innerText;
      return {out:m.out, hyp:D.plan.t_hyp[TODAY], hypPrev:D.plan.t_hyp[pm], miete:D.plan.miete[TODAY], teile:D.settings.mieteTeile, warn:t.includes('Doppelt gezählt'), t, undo:!!S.undo}; }""")
    check('B5 Zusammenfassen: Ausgaben um 1100 tiefer, Miete bleibt', abs(before - r['out'] - 1100) < .01 and r['miete'] == 1200, (before, r['out']))
    check('B6 Frühere Monate unverändert, Rückgängig vorhanden', r['hypPrev'] == 600 and r['undo'], r['hypPrev'])
    check('B7 Hypothek und Nebenkosten stehen als Aufteilung unter der Miete', not r['warn'] and 'Hypothek CHF 600' in r['t'] and 'Nebenkosten CHF 500' in r['t'], r['teile'])
    # B8: Monat wechseln
    nx = p.evaluate("()=>ymAdd(TODAY,1)")
    p.locator('[data-act="bkm"]').nth(1).click(); p.wait_for_timeout(200)
    check('B8 Monat wechseln mit ›', p.evaluate("()=>S.bkM") == nx)
    # B9: Antippen einer Kategorie öffnet den Budget-Dialog
    p.locator('[data-act="budedit"][data-c="lebensmittel"]').first.click(); p.wait_for_timeout(300)
    check('B9 Kategorie antippen öffnet «Ändern»', p.evaluate("()=>$('#dlg').open"))
    check('B10 Keine Programmfehler', not errs, errs[:3])
    b.close()
print(f'{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
