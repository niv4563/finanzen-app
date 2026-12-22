#!/usr/bin/env python3
"""Tests für 1.99.13: Kontostände abgleichen (Hinweis, Dialog, Neue Bankdatei rechnet genau weiter). Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/abgleich_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""() => { D = blank();
  D.accounts.push({id:'pk', name:'Testkonto PF', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2025-01', start:0, out:0, outM:{}, abos:false});
  D.accounts.push({id:'eu', name:'Testkonto EUR', kind:'asset', grp:'alltag', cur:'EUR', rate:0, startYm:'2025-01', start:0, out:0, outM:{}, abos:false});
  D.accounts.push({id:'lv', name:'Leeres Konto', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2025-01', start:0, out:0, outM:{}, abos:false});
  D.accMap = {'id:PF1':'pk'}; D.settings.acAuto = false;
  const mk = (id, d, sa, acc) => ({id, d, sa, a:Math.abs(sa), c:'_offen', n:'Testbuchung '+id, imp:1, src:'bank', acc, bacc:acc});
  D.tx.push(mk('a1','2026-05-01',-100,'pk'), mk('a2','2026-05-20',+2500,'pk'), mk('a3','2026-06-10',-40,'pk'), mk('e1','2026-06-01',-20,'eu'));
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
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); S.view='start'; render(); }"); p.wait_for_timeout(300)

    txt = p.evaluate("()=>{ const h=document.getElementById('abhint'); return h ? h.innerText : ''; }")
    check('A1 Hinweis erscheint: 2 Konten mit Buchungen aber ohne Stand (leeres Konto zählt nicht)', 'Kontostand eintragen' in txt and 'Testkonto EUR' in txt and 'Testkonto PF' in txt and 'Leeres' not in txt, txt)
    p.click('#abhint [data-act="abopen"]'); p.wait_for_timeout(300)
    check('A2 Dialog listet die Konten mit Buchungen und einem Feld je Konto', p.evaluate("()=>!!document.getElementById('ab_pk') && !!document.getElementById('ab_eu') && !document.getElementById('ab_lv')"))
    p.fill('#ab_pk', '3000'); p.fill('#ab_eu', 'abc'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(200)
    check('A3 Ungültiger Betrag wird abgelehnt, nichts wird halb gespeichert', p.evaluate("()=>$('#dlg').open && !D.bal.pk && !D.bal.eu"))
    p.fill('#ab_eu', '50,00'); p.evaluate("()=>document.querySelector('#abd').closest('details').open=true"); p.fill('#abd', '2026-06-12'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(400)
    r = p.evaluate("()=>({pk:accValRaw(D.accounts.find(a=>a.id==='pk')), eu:accValRaw(D.accounts.find(a=>a.id==='eu')), bal:D.bal})")
    check('A4 Eingetragene Stände gelten genau (Buchungen bis zum Stichtag sind schon enthalten)', abs(r['pk'] - 3000) < .005 and abs(r['eu'] - 50) < .005, r)
    check('A5 Hinweis verschwindet, wenn alle Konten mit Buchungen einen Stand haben', p.evaluate("()=>!document.getElementById('abhint')"))

    # Neue Bankdatei mit Buchungen NACH dem Stichtag und einer schon bekannten: Betrag zieht genau nach
    PL = """() => ({accs:[{key:'id:PF1', name:'PF', cur:'CHF', art:'Konto', bank:'Test', list:[
      {d:'2026-06-10', sa:-40, text:'Testbuchung a3', cat:'', saldo:NaN},
      {d:'2026-06-14', sa:-75.5, text:'Neue Zahlung A', cat:'', saldo:NaN},
      {d:'2026-06-15', sa:+300, text:'Neuer Eingang B', cat:'', saldo:NaN}]}], rec:[]})"""
    r = p.evaluate("([pl])=>{ const P = eval(pl)(); const X = fiPlan(P, {'id:PF1':'pk'}, {}); fiApply(P, X, false); if($('#dlg').open) $('#dlg').close(); return {neu:X.neu, v:accValRaw(D.accounts.find(a=>a.id==='pk'))}; }", [PL])
    check('A6 Neue Bankdatei: Betrag zieht genau nach (3000 − 75.50 + 300), bekannte Buchung zählt nicht doppelt', abs(r['v'] - 3224.5) < .005, r)
    r2 = p.evaluate("([pl])=>{ const P = eval(pl)(); const X = fiPlan(P, {'id:PF1':'pk'}, {}); fiApply(P, X, false); if($('#dlg').open) $('#dlg').close(); return accValRaw(D.accounts.find(a=>a.id==='pk')); }", [PL])
    check('A7 Dieselbe Datei nochmals: Betrag bleibt gleich', abs(r2 - 3224.5) < .005, r2)
    p.evaluate("()=>{ S.view='start'; S.abLater=false; D.bal={}; calc(); render(); }"); p.wait_for_timeout(300)
    p.click('#abhint [data-act="ablater"]'); p.wait_for_timeout(300)
    check('A8 «Später» blendet den Hinweis aus', p.evaluate("()=>!document.getElementById('abhint')"))
    body = p.evaluate("()=>{ for(const v of ['start','konten','buchungen']){ S.view=v; render(); } return document.body.innerText; }")
    check('A9 Keine unfertigen Werte im Bildschirm', not any(w in body for w in ['NaN', 'undefined']), body[:200])
    check('A10 Keine JavaScript-Fehler', not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
