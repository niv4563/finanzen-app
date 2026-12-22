#!/usr/bin/env python3
"""Tests für 2.2.0: Kontostand rückwirkend nachführen und Buchungen von Hand vor dem Stand.
Nur erfundene Testdaten.
Aufruf: python3 tests/nachfuehren_test.py www → Exit-Code 0 = alles in Ordnung"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime, tempfile
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:500])
val = lambda p, id: p.evaluate("(id)=>accValRaw(D.accounts.find(a=>a.id===id))", id)
near = lambda a, b: abs(a - b) < 0.005
SEED = """()=>{ const g=document.querySelector('#dlg'); if(g&&g.open) g.close(); D=blank(); (D.flags??={}).cls1=true; S.abLater=true;
  const acc=(id,name,cur)=>({id,name,kind:'asset',grp:'alltag',cur:cur||'CHF',rate:0,startYm:'2026-01',start:0,out:0,outM:{},abos:false});
  D.accounts.push(acc('pa','Testkonto A'), acc('pd','Testkonto D'), acc('pe','Testkonto E'), acc('pz','Testkonto F'));
  const b=(id,d,sa,k)=>({id,d,c:sa>0?'_inc':'_offen',a:Math.abs(sa),sa,n:'TEST '+id,src:'bank',imp:true,bacc:k,acc:mainAcc().id,fi:1});
  // alte Datei (im Stand enthalten), dann die Datei, die den Stand nicht verändert hat
  D.tx.push(b('o1','2026-11-20',-500,'pa'),b('o2','2026-11-30',-5,'pa'), b('n1','2026-11-25',-20,'pa'),b('n2','2026-12-10',-120,'pa'),b('n3','2026-12-15',-50,'pa'),b('n4','2026-12-20',2000,'pa'));
  D.tx.push(b('d1','2026-12-10',-10,'pd'), b('e1','2026-12-10',-10,'pe'), b('f1','2026-12-12',-70,'pz'));
  const at='2026-12-21T08:00:00.000Z';
  D.bal={pa:{d:'2026-12-21',v:1000,at,ids:[]}, pd:{d:'2026-12-21',v:300,src:'datei',ids:[]}, pe:{d:'2026-12-21',v:400,at,ids:[]}, pz:{d:'2026-12-21',v:600,at,ids:[]}};
  calc(); S.view='start'; render(); }"""
def hand(p, d, a, frm, to=None):
    p.evaluate("()=>{ const g=document.querySelector('#dlg'); if(g&&g.open) g.close(); txDialog(null); }"); p.wait_for_timeout(200)
    if to: p.click('.ttype [data-tt=tr]')
    p.fill('#fa', str(a)); p.fill('#fd', d); p.select_option('#fk', frm)
    if to: p.select_option('#fto', to)
    else: p.evaluate("()=>{ const s=document.querySelector('#fc'); s.value=[...s.options].find(o=>o.value&&o.value!=='_inc'&&!o.value.startsWith('_')).value; }")
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(250); return p.evaluate("()=>D.tx.at(-1).id")
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 12, 21, 19, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED); p.wait_for_timeout(400)
    h = p.evaluate("()=>document.querySelector('#nfhint')?.innerText||''")
    check('N1 Startseite: Hinweis für 3 Konten (Stand aus Bankdatei nicht dabei), ohne Beträge', '3 Konten' in h and "'" not in h and '.00' not in h, h)
    check('N2 Startseite: Knopf «Bankdatei hochladen»', p.locator('.nfbar [data-act=bkimport]').is_visible())
    check('N3 Bis zur Wahl bleibt jeder Stand unverändert', near(val(p,'pa'),1000) and near(val(p,'pe'),400))
    p.click('[data-act=nfopen]'); p.wait_for_timeout(300); t = p.evaluate("()=>document.querySelector('[data-nf=pa]').innerText")
    check('N4 Vorschlag: nur die letzte Datei (4 Buchungen, +1810) → 2810, alte Datei nicht', "4 Buchungen" in t and "2'810.00" in t and "1'000.00" in t, t)
    if len(sys.argv) > 2: p.screenshot(path=sys.argv[2])
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(200)
    check('N5 Ohne Wahl passiert nichts, Dialog bleibt offen', p.evaluate("()=>document.querySelector('#dlg').open") and near(val(p,'pa'),1000))
    p.check('[data-nf=pa] [value=add]'); p.check('[data-nf=pe] [value=ok]'); p.fill('[data-nf=pz] [data-nfown]', '555.50')
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(500)
    check('N6 Übernommen: A 2810, E 400 bestätigt, F 555.50', near(val(p,'pa'),2810) and near(val(p,'pe'),400) and near(val(p,'pz'),555.5), [val(p,x) for x in ('pa','pe','pz')])
    p.evaluate("()=>{ calc(); render(); }"); p.wait_for_timeout(300)
    check('N7 Danach kein Hinweis mehr, Neurechnen ändert nichts', not p.query_selector('#nfhint') and near(val(p,'pa'),2810))
    p.evaluate("()=>{ D.tx=D.tx.filter(t=>t.id!=='n3'); calc(); }")
    check('N8 Eingerechnete Buchung entfernt: Stand geht mit (+50)', near(val(p,'pa'),2860), val(p,'pa'))
    i = hand(p, '2026-12-18', 30, 'pe'); check('N9 Von Hand, 18.12. (vor dem Stand): −30 zählt', near(val(p,'pe'),370), val(p,'pe'))
    p.evaluate("(i)=>{ const t=D.tx.find(x=>x.id===i); t.a=45; calc(); }", i); check('N10 Betrag auf 45 geändert: Stand 355', near(val(p,'pe'),355), val(p,'pe'))
    p.evaluate("(i)=>{ const t=D.tx.find(x=>x.id===i); t.d='2026-12-22'; calc(); }", i); check('N11 Auf morgen verschoben: zählt heute nicht', near(val(p,'pe'),400), val(p,'pe'))
    p.evaluate("(i)=>{ D.tx=D.tx.filter(x=>x.id!==i); calc(); }", i)
    e0, f0 = val(p,'pe'), val(p,'pz'); hand(p, '2026-12-17', 100, 'pe', 'pz')
    check('N12 Übertrag von Hand vor dem Stand: −100 und +100', near(val(p,'pe'),e0-100) and near(val(p,'pz'),f0+100), (val(p,'pe'),val(p,'pz')))
    e1 = val(p,'pe'); hand(p, '2026-12-21', 12, 'pe'); check('N13 Von Hand heute: genau einmal abgezogen', near(val(p,'pe'),e1-12), (e1,val(p,'pe')))
    hand(p, '2026-12-18', 30, 'pd'); check('N14 Stand aus der Bankdatei bleibt der Stand der Bank', near(val(p,'pd'),300), val(p,'pd'))
    p.evaluate("()=>{ ksApply('pa', 5000, '2026-12-21'); calc(); }"); p.evaluate("()=>{ D.tx=D.tx.filter(t=>t.id!=='n2'); calc(); }")
    check('N15 Neuer Stand eingetragen: gilt genau, alte Einrechnung wirkt nicht nach', near(val(p,'pa'),5000), val(p,'pa'))
    w = p.evaluate("()=>document.documentElement.scrollWidth"); check('N16 Handy: nichts ragt über den Rand', w <= 390, w)
    check('N17 Keine Skriptfehler', not errs, errs[:3])
    b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
