#!/usr/bin/env python3
"""Tests für den Weiterfluss im Geldfluss (ab 1.98.1): Ausgabe → weitere Ausgaben.
Nur erfundene Testdaten. Aufruf: python3 tests/geldfluss_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

# Erfunden: Lohn 5000 → Privatkonto → Miete 1200 (Budget). Miete fliesst weiter an Hypothek 600 und Nebenkosten 500 (ohne eigenes Budget).
SEED = r"""() => { D = blank(); const T = TODAY;
  const mc = D.cats.find(c=>c.id==='miete'); D.cats.push({...mc, id:'t_hyp', name:'Hypothek', acc:null}, {...mc, id:'t_nk', name:'Nebenkosten', acc:null});
  for(let i=-2;i<=3;i++){ const ym = ymAdd(T,i); D.income[ym] = 5000; (D.plan.miete ??= {})[ym] = 1200; }
  calc(); const F = FL();
  F.nodes = [{id:'n1',t:'inc',ref:'lohn',x:20,y:40},{id:'n2',t:'acc',ref:'pf',x:320,y:40},{id:'n3',t:'exp',ref:'c:miete',x:620,y:40},{id:'n4',t:'exp',ref:'c:t_hyp',x:920,y:0},{id:'n5',t:'exp',ref:'c:t_nk',x:920,y:200}];
  F.edges = [{id:'e1',f:'n1',t:'n2',mode:'rest'},{id:'e2',f:'n2',t:'n3',mode:'deckt'}];
  S.view = 'geldfluss'; render(); S.gfEdit = true; render(); return true; }"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1600, 'height': 1000}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500)
    p.evaluate(SEED)
    r = p.evaluate("()=>[flCanLink('n3','n4'), flCanLink('n3','n2'), flCanLink('n3','n1')]")
    check('W1 Von einer Ausgabe darf ein Draht zu einer weiteren Ausgabe gehen', r[0] == '', r)
    check('W2 Von einer Ausgabe nicht zurück zu Konto oder Einkommen', r[1] != '' and r[2] != '', r)
    r = p.evaluate("""()=>{ const F = FL(); F.edges.push({id:'e3',f:'n3',t:'n4',mode:'deckt'},{id:'e4',f:'n3',t:'n5',mode:'deckt'}); flSync();
      const m = F.edges.filter(e=>e.f==='n3').map(e=>e.mode); F.edges.find(e=>e.id==='e3').a = 600; F.edges.find(e=>e.id==='e4').a = 500; flSave();
      return {m, loop: flCanLink('n4','n3')}; }""")
    check('W3 Neuer Weiterfluss zu Kästchen ohne Budget: fester Betrag statt 0', r['m'] == ['fix', 'fix'], r)
    check('W4 Keine Schleife möglich', r['loop'] != '', r)
    r = p.evaluate("""()=>{ if($('#dlg').open) $('#dlg').close(); fbList().forEach(b=>b.open=true); render(); const T = TODAY, P = flPlan(T), s = flSum(T, P);
      const nh = flNodeHtml(flN('n3'), P, {}).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' '), kh = flNodeHtml(flN('n4'), P, {}).replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ');
      return {E:P.E, toExp:s.toExp, nh, kh, pin:(flNodeHtml(flN('n3'), P, {}).match(/data-pin="out"/g)||[]).length, box:document.querySelector('.fbox .fnv')?.innerText||'', warn:/Geldfluss verteilt/.test($('#main').innerText)}; }""")
    check('W5 Beträge: Miete 1200, weiter an Hypothek 600 und Nebenkosten 500', r['E'].get('e2') == 1200 and r['E'].get('e3') == 600 and r['E'].get('e4') == 500, r['E'])
    check('W6 Weiterfluss zählt im Total nicht doppelt (in Ausgaben = 1200)', abs(r['toExp'] - 1200) < .01 and not r['warn'], r)
    check('W7 Miete zeigt «fliesst weiter CHF 1\'100 · bleibt CHF 100» und hat einen Ausgang', "fliesst weiter CHF 1'100" in r['nh'] and 'bleibt CHF 100' in r['nh'] and r['pin'] >= 1, r['nh'])
    check('W8 Hypothek zeigt den weitergeleiteten Betrag statt CHF 0', "CHF 600" in r['kh'] and 'fliesst von Miete weiter' in r['kh'], r['kh'])
    check('W9 Sammelbox zählt den Weiterfluss nicht doppelt', (not r['box']) or "1'200" in r['box'], r['box'])
    r = p.evaluate("()=>{ const P = flPlan(TODAY); FL().edges.find(e=>e.id==='e3').a = 800; const P2 = flPlan(TODAY); return flNodeHtml(flN('n3'), P2, {}).replace(/<[^>]+>/g,' '); }")
    check('W10 Mehr weiter als rein wird gemeldet', 'mehr weiter als rein' in r, r)
    # W12: Draht am PC mit der Maus von Miete zu Nebenkosten ziehen (neue Seite, frische Daten)
    p.evaluate(SEED); p.evaluate("()=>{ FL().boxAuto = false; FL().boxes = []; render(); try{ flFit(); }catch(e){} $('#flc').scrollIntoView(); }"); p.wait_for_timeout(400)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")
    a = p.locator('.fnode[data-n="n3"] [data-pin="out"]').first.bounding_box(); t = p.locator('.fnode[data-n="n5"]').first.bounding_box()
    p.mouse.move(a['x'] + a['width']/2, a['y'] + a['height']/2); p.mouse.down()
    for i in range(1, 11): p.mouse.move(a['x'] + (t['x'] + 30 - a['x'])*i/10, a['y'] + (t['y'] + t['height']/2 - a['y'])*i/10); p.wait_for_timeout(20)
    p.mouse.up(); p.wait_for_timeout(500)
    r = p.evaluate("()=>({e: FL().edges.filter(e=>e.f==='n3').map(e=>[e.t, e.mode]), dlg: $('#dlg').open && /Betrag|Draht|Fester/.test($('#dlg').innerText)})")
    check('W12 Mit der Maus von Miete zu Nebenkosten ziehen legt den Weiterfluss an und öffnet den Betrag', r['e'] == [['n5', 'fix']] and r['dlg'], r)
    check('W11 Keine Programmfehler', not errs, errs[:3])
    b.close()
print(f'{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
