#!/usr/bin/env python3
"""Tests für 1.99.15: Kontostand tagesgenau, alle Konten in der Statistik, Zeitraum Monat/Jahr/Woche wählbar. Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/zeitraum_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""() => { D = blank();
  const acc = (id, name, extra) => Object.assign({id, name, kind:'asset', grp:'alltag', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false}, extra||{});
  D.accounts.push(acc('bk','Testbank',{nostats:true}), acc('cash','Testbargeld'), acc('sp2','Testsparen',{nostats:true}));
  D.bal = {bk:{d:'2026-04-30', v:1000}, cash:{d:'2026-04-30', v:100}, sp2:{d:'2026-04-30', v:500}};
  D.statsPref = {sp2:false};
  const mk = (id, d, sa, acc) => ({id, d, sa, a:Math.abs(sa), c:sa>0?'_inc':'lebensmittel', imp:1, src:'bank', acc, bacc:acc});
  D.tx.push(mk('t1','2026-05-02',-1200,'bk'), mk('t2','2026-05-05',-85.5,'bk'), mk('t3','2026-05-25',4200,'bk'), mk('t4','2026-06-03',-60,'bk'), mk('t5','2026-05-10',-20,'cash'));
  calc(); return true; }"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:300])

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
    p.evaluate("()=>{ S.view='statistik'; S.atab2='saldo'; S.ap={p:'c', from:'2026-04-01', to:'2026-06-15'}; render(); if($('#dlg').open) $('#dlg').close(); }")

    st = p.evaluate("()=>({bk:inStats(D.accounts.find(a=>a.id==='bk')), cash:inStats(D.accounts.find(a=>a.id==='cash')), sp2:inStats(D.accounts.find(a=>a.id==='sp2')), pref:JSON.stringify(D.statsPref)})")
    check('Z1 Konto, das Wallet aus der Statistik genommen hatte, zählt jetzt mit', st['bk'] and st['cash'], st)
    check('Z2 Konto, das du selbst ausgeschlossen hast, bleibt ausgeschlossen (deine Wahl gilt)', st['sp2'] is False and st['pref'] == '{"sp2":false}', st)

    same = p.evaluate("""()=>{ const days=[]; for(let d='2026-04-01'; d<='2026-06-20'; d=dAdd(d,1)) days.push(d); const ids=['bk','cash','sp2','pf'];
      ZR.on=false; const a = ids.map(id=>days.map(d=>balAt(id,d))); ZR.on=true; ZR.m.clear(); const b2 = ids.map(id=>days.map(d=>balAt(id,d))); ZR.on=false; ZR.m.clear();
      let diff=[]; a.forEach((r,i)=>r.forEach((v,j)=>{ const w=b2[i][j]; if(!(v==null && w==null) && Math.abs((v||0)-(w||0))>0.001) diff.push([ids[i],days[j],v,w]); })); return diff; }""")
    check('Z3 Schnelle Tagesrechnung ergibt für jeden Tag und jedes Konto genau denselben Stand', not same, same[:5])

    sp = p.evaluate("()=>{ const k = Object.keys(CHD).reverse().find(k=>CHD[k].label==='Kontostand im Zeitraum'); const s = CHD[k]; return {n:s.labels.length, v:s.series[0].values, tips:s.tips}; }")
    v = sp['v']; i = lambda d: (datetime.date.fromisoformat(d) - datetime.date(2026, 4, 1)).days
    check('Z4 Kontostandtrend hat einen Punkt pro Tag (76 Tage), nicht Wochen', sp['n'] == 76, sp['n'])
    check('Z5 Stand ändert sich genau am Buchungstag (2. Mai −1200, 25. Mai +4200)',
          abs(v[i('2026-05-01')] - v[i('2026-05-02')] - 1200) < .01 and abs(v[i('2026-05-25')] - v[i('2026-05-24')] - 4200) < .01 and abs(v[i('2026-05-03')] - v[i('2026-05-02')]) < .01, v[28:58])
    check('Z6 Summe am 15. Juni = Testbank 3854.5 + Bargeld 80 (Sparen ausgeschlossen)', abs(v[-1] - (1000-1200-85.5+4200-60 + 100-20)) < .01, v[-1])

    p.evaluate("()=>{ S.psOpen=true; render(); }")
    check('Z7 Zeitraum-Blatt bietet Woche, Monat, Jahr, bestimmten Monat und bestimmtes Jahr', p.locator('.pspre.cal [data-act="ap"]').count() == 3 and p.locator('#zrmon').count() == 1 and p.locator('#zryear').count() == 1)
    p.fill('#zrmon', '2026-03'); p.dispatch_event('#zrmon', 'change'); p.wait_for_timeout(150)
    a = p.evaluate("()=>apGet()")
    check('Z8 Bestimmter Monat: März 2026 vom 1. bis 31.', a['from'] == '2026-03-01' and a['to'] == '2026-03-31', a)
    p.select_option('#zryear', '2026'); p.wait_for_timeout(150); a = p.evaluate("()=>apGet()")
    check('Z9 Bestimmtes Jahr: 2026 vom 1. Januar bis 31. Dezember', a['from'] == '2026-01-01' and a['to'] == '2026-12-31' and a['p'] == 'y', a)
    p.click('.pspre.cal [data-act="ap"][data-p="wk"]'); p.wait_for_timeout(150); a = p.evaluate("()=>apGet()")
    check('Z10 Woche: 7 Tage', a['p'] == 'wk' and p.evaluate("([f,t])=>dDiff(f,t)", [a['from'], a['to']]) == 6, a)
    p.evaluate("()=>{ S.ap={p:'c', from:'2026-05-01', to:'2026-05-31'}; render(); }")
    sp2 = p.evaluate("()=>{ const k = Object.keys(CHD).reverse().find(k=>CHD[k].label==='Kontostand im Zeitraum'); return CHD[k].labels.length; }")
    check('Z11 Von … bis … (Mai) zeigt 31 Tagespunkte', sp2 == 31, sp2)

    ms = p.evaluate("""()=>{ for(let i=0;i<9000;i++){ const d = dAdd('2024-01-01', i%880); D.tx.push({id:'p'+i, d, sa:(i%7?-1:1)*(10+i%90), a:10+i%90, c:'lebensmittel', imp:1, src:'bank', acc:'bk', bacc:'bk'}); }
      S.ap={p:'c', from:'2025-06-16', to:'2026-06-15'}; const t0=performance.now(); render(); return performance.now()-t0; }""")
    check('Z12 Ein Jahr Tag für Tag mit 9000 Buchungen bleibt schnell (unter 2 s)', ms < 2000, round(ms))
    body = p.inner_text('body')
    check('Z13 Keine unfertigen Werte im Bildschirm', 'NaN' not in body and 'undefined' not in body)
    check('Z14 Keine JavaScript-Fehler', not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
