#!/usr/bin/env python3
"""Tests für 1.99.13: Handy-Startseite (Kontokacheln, Tachometer, «Mehr Übersicht»). Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/handy_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""()=>{ D = blank(); const t0 = todayIso(); const cats = D.cats.filter(c=>!c.archived).slice(0,9);
  D.accounts.push({id:'kk', name:'Kreditkarte', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false});
  D.accounts.push({id:'cash', name:'Bargeld', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2026-01', start:60, out:0, outM:{}, abos:false});
  D.accounts[0].start = 1800; D.accounts[1].start = 6500;
  const ym = t0.slice(0,7); let i = 0;
  for(let d=44; d>=0; d--){ const day = dAdd(t0, -d);
    if(d%3===0){ const c = cats[i++%cats.length]; D.tx.push({id:'x'+d, d:day, c:c.id, a:12+((d*7)%60), n:'Einkauf '+c.name, acc: d%2?D.accounts[0].id:'kk'}); }
    if(d===30||d===2) D.tx.push({id:'in'+d, d:day, c:'_inc', a:5400, n:'Lohn', acc:D.accounts[0].id}); }
  cats.slice(0,4).forEach((c,k)=>{ D.plan[c.id] = D.plan[c.id]||{}; D.plan[c.id][ym] = 300+k*150; });
  D.goals.push({id:'g1', name:'Notebook', target:1500, acc:D.accounts[1].id, date:'2027-03-01'});
  calc(); render(); return true; }"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)

def open_app(pw, w, h):
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); S.view='start'; S.stab='konten'; render(); }"); p.wait_for_timeout(400)
    return b, p, errs

with sync_playwright() as pw:
    b, p, errs = open_app(pw, 390, 844)
    n_acc = p.evaluate("()=>activeAccs().filter(a=>!a.archived).length")
    n_t = p.evaluate("()=>document.querySelectorAll('#main .htiles .ht:not(.add):not(.all)').length")
    check('H1 Handy: pro Konto eine Kachel (plus «Verfügbar» und «Reserve»)', n_t == n_acc and n_t >= 4 and p.evaluate("()=>!!document.querySelector('#main .htiles .ht.all')"), (n_t, n_acc))
    order = p.evaluate("()=>[...document.querySelector('#main').children].map(e=>e.className.split(' ')[0])")
    order = [o for o in order if o != 'hint']
    check('H2 Reihenfolge: Reiter, Kacheln, «Im Griff», Schnellknöpfe, Überblick', order[:5] == ['stabs', 'htiles', 'card', 'hchips', 'xcard'] and p.evaluate("()=>!!document.querySelector('#main > .igshort')"), order)
    check('H3 Erklär-Karten stehen in «Mehr Übersicht» am Ende', p.evaluate("()=>{ const d=document.querySelector('#main details.hmore'); return !!d && !!d.querySelector('.todaycard') && !!d.querySelector('.lbcard'); }"))
    check('H4 Überblick zeigt 2 grosse und 4 kleine Tachometer', p.evaluate("()=>document.querySelectorAll('.hdash .hgauge.big').length")==2 and p.evaluate("()=>document.querySelectorAll('.hdash .hgauge:not(.big)').length")==4)
    txt = p.evaluate("()=>document.querySelector('.hdash').innerText")
    check('H5 Überblick ohne unfertige Werte', not any(w in txt for w in ['NaN', 'undefined', 'Infinity']), txt)
    p.click('#main .htiles .ht:not(.add):not(.all)'); p.wait_for_timeout(300)
    check('H6 Kachel antippen öffnet den Kontoverlauf dieses Kontos', p.evaluate("()=>S.view==='kverlauf' && S.kvAcc===activeAccs().filter(a=>!a.archived)[0].id && !!document.querySelector('.kvchart')"))
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); S.view='start'; render(); }"); p.wait_for_timeout(300)
    # Zahlen: Cashflow-Anzeige entspricht den Buchungen der letzten 30 Tage
    r = p.evaluate("()=>{ const f=hdFlow(dAdd(todayIso(),-29), todayIso()); const x=D.tx.filter(t=>t.d>=dAdd(todayIso(),-29)&&t.d<=todayIso()); let e=0,a=0; for(const t of x){ const v=t.c==='_inc'?t.a:-t.a; if(v>0)e+=v; else a-=v; } return {f, e:Math.round(e*100)/100, a:Math.round(a*100)/100}; }")
    check('H7 Einnahmen/Ausgaben der letzten 30 Tage stimmen mit den Buchungen überein', abs(r['f']['ein'] - r['e']) < .01 and abs(r['f']['aus'] - r['a']) < .01, r)
    p.evaluate("()=>{ S.stab='budgets'; render(); }"); p.wait_for_timeout(300)
    check('H8 Reiter «Budgets & Ziele» bleibt unverändert (keine Kacheln)', p.evaluate("()=>!document.querySelector('#main .htiles')"))
    p.evaluate("()=>{ S.stab='budgets'; render(); }"); p.wait_for_timeout(300)
    check('H8b Budgets & Ziele: Budgetkarte steht ganz oben, Erklär-Karten darunter in «Mehr Übersicht»', p.evaluate("()=>{ const c=[...document.querySelector('#main').children].map(e=>e.className.split(' ')[0]); return c[0]==='stabs' && c[1]==='xcard' && !!document.querySelector('#main > details.hmore'); }"))
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")
    pct = p.evaluate("()=>document.querySelector('.hbudget .brow3 b').innerText")
    p.click('.hbudget [data-act="bmode2"][data-v="rest"]'); p.wait_for_timeout(250)
    rest = p.evaluate("()=>document.querySelector('.hbudget .brow3 b').innerText")
    check('H8c Umschalter «Verbleibend»: statt Prozent steht ein Frankenbetrag', '%' in pct and 'CHF' in rest, (pct, rest))
    r = p.evaluate("()=>{ const m=C.m[S.ym]; const e=D.cats.filter(c=>!c.archived&&(+m.plan[c.id]||0)>0).map(c=>[(+m.plan[c.id]||0), Math.max(0,+C.ist[c.id]?.[S.ym]||0)]); return {P:e.reduce((s,x)=>s+x[0],0), I:e.reduce((s,x)=>s+x[1],0), t:document.querySelector('.hbudget .small.muted[style]').innerText}; }")
    check('H8d Total der Budgetkarte stimmt mit Plan und Ausgaben überein', ('CHF %d von %d' % (round(r['I']), round(r['P']))) in r['t'].replace("'", '').replace('’', ''), r)
    p.click('.hbudget [data-act="bper2"][data-v="y"]'); p.wait_for_timeout(250)
    check('H8e Jahresansicht zeigt das ganze Jahr', 'Jahr 2026' in p.evaluate("()=>document.querySelector('.hbudget').innerText"))
    for tab, word in (('verm', 'Vermögen'), ('ber', 'Bericht')):
        body = p.evaluate("([t])=>{ S.view='statistik'; S.atab2=t; render(); return document.querySelector('#main').innerText; }", [tab]); p.wait_for_timeout(250)
        check('H8f Statistik-Reiter «%s» lädt ohne unfertige Werte' % tab, len(body) > 200 and not any(w in body for w in ['NaN', 'undefined', 'Infinity']), body[:200])
    check('H8g Statistik hat die Reiter Vermögen und Berichte', p.evaluate("()=>[...document.querySelectorAll('#main .stabs button')].map(b=>b.innerText).join('|')").endswith('Vermögen|Berichte'))
    check('H9 Keine JavaScript-Fehler (Handy)', not errs, errs)
    b.close()

    b, p, errs = open_app(pw, 1280, 900)
    check('H10 PC-Breite: Startseite bleibt wie bisher (keine Handy-Kacheln)', p.evaluate("()=>!document.querySelector('#main .htiles') && !document.querySelector('#main .hdash')"))
    check('H11 Keine JavaScript-Fehler (PC)', not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
