#!/usr/bin/env python3
"""Eingetragener Kontostand bleibt (2.3.0): Der Wallet-Abgleich überschreibt ihn nicht mehr; überschriebene Stände lassen sich
wiederherstellen; der Stand übersteht Speichern und Neuladen. Nur erfundene Testdaten.
Aufruf: python3 tests/standschutz_test.py www → Exit-Code 0 = alles in Ordnung"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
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
SEED = """()=>{ const g=document.querySelector('#dlg'); if(g&&g.open) g.close(); D=blank(); (D.flags??={}).cls1=true; S.abLater=true; const acc=(id,name,wid)=>({id,name,kind:'asset',grp:'alltag',cur:'CHF',rate:0,startYm:'2026-01',start:0,out:0,outM:{},abos:false,wid});
  D.accounts=D.accounts.filter(a=>a.main); D.accounts.push(acc('ka','Testkonto A','wa'),acc('kb','Testkonto B','wb'),acc('kc','Testkonto C','wc'));
  D.accMap={'wallet:Testkonto A':'ka','wallet:Testkonto B':'kb','wallet:Testkonto C':'kc'}; D.walletApi={token:'test',auto:false,push:false}; D.settings.wlCutAsked=1;
  D.bal={ka:{d:'2026-12-20',v:900,src:'wallet',at:'2026-12-20T10:00:00.000Z'},kb:{d:'2026-12-20',v:500,src:'wallet',at:'2026-12-20T10:00:00.000Z'}};
  window.WV={wa:900,wb:500,wc:70};
  wbGet=async()=>({accounts:[['wa','Testkonto A'],['wb','Testkonto B'],['wc','Testkonto C']].map(([id,name],i)=>({id,name,position:i,accountType:'General',balance:{rawCurrentBalance:{value:WV[id]},currencyCode:'CHF'}}))});
  calc(); S.view='start'; render(); }"""
val = lambda p: p.evaluate("()=>{ calc(); return Object.fromEntries(D.accounts.map(a=>[a.id,Math.round(accValRaw(a)*100)/100])); }")
sync = lambda p: p.evaluate("async()=>{ await wbAccountsSync(); calc(); }")
def enter(p, acc, v):
    p.evaluate("(a)=>{ const g=document.querySelector('#dlg'); if(g&&g.open) g.close(); balDialog(a); }", acc); p.wait_for_timeout(200); t = p.inner_text('#dlgbody')
    p.fill('#bv2', str(v)); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300); return t
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 12, 22, 8, 0, 0)); p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
    sync(p); v = val(p); check('S1 Ausgangslage: Stände kommen aus Wallet', v['ka'] == 900 and v['kb'] == 500 and v['kc'] == 70, v)
    t = enter(p, 'ka', '1234.50'); check('S2 Dialog sagt vorher: Stand kommt aus Wallet, deiner gilt danach', 'kommt aus Wallet' in t, t)
    check('S3 Eingetragener Stand gilt', val(p)['ka'] == 1234.5, val(p))
    for _ in range(3): sync(p)
    v = val(p); check('S4 Wallet-Abgleich (3×) überschreibt ihn nicht mehr', v['ka'] == 1234.5, v)
    p.evaluate("()=>{ WV.wa=111; WV.wb=650; }"); sync(p); v = val(p)
    check('S5 Wallet meldet andere Werte: dein Konto bleibt, das Wallet-Konto folgt Wallet', v['ka'] == 1234.5 and v['kb'] == 650, v)
    p.clock.set_system_time(datetime.datetime(2026, 12, 23, 8, 0, 0)); sync(p); check('S6 Auch am nächsten Tag: bleibt', val(p)['ka'] == 1234.5, val(p))
    p.evaluate("()=>{ D.tx.push({id:'n1',d:'2026-12-23',c:'_offen',a:20,sa:-20,n:'TEST',src:'bank',imp:true,bacc:'ka',acc:mainAcc().id,fi:1}); calc(); }"); sync(p)
    check('S7 Neue Buchung zählt ab deinem Stand (1234.50 − 20)', val(p)['ka'] == 1214.5, val(p))
    r = p.evaluate("()=>{ const s=JSON.stringify(D); D=migrate(JSON.parse(s)); calc(); return [accValRaw(D.accounts.find(a=>a.id==='ka')), D.bal.ka.src||'']; }")
    check('S8 Speichern und Laden: Stand und Besitzer bleiben', r == [1214.5, ''], r)
    p.evaluate("()=>{ const g=document.querySelector('#dlg'); if(g&&g.open) g.close(); balDialog('ka'); }"); p.wait_for_timeout(200); t = p.inner_text('#ssinfo')
    check('S9 Dialog zeigt: dein Stand gilt, Wallet-Wert nur zum Vergleich', 'Dein eingetragener Stand gilt' in t and '111.00' in t, t)
    p.click('[data-act=ssback]'); p.wait_for_timeout(300); check('S10 Bewusst zurück zu Wallet: geht, und nur so', val(p)['ka'] == 111, val(p))
    # Datei-Stand und «Wallet abgeschlossen»
    p.evaluate("()=>{ D.bal.kc={d:'2026-12-23',v:300,src:'datei',ids:[]}; WV.wc=5; }"); sync(p); check('S11 Stand aus der Bankdatei wird von Wallet nicht überschrieben', val(p)['kc'] == 300, val(p))
    p.evaluate("()=>{ D.settings.walletDone='2026-12-23'; WV.wb=1; }"); sync(p); check('S12 Wallet abgeschlossen: kein Stand wird mehr aus Wallet gesetzt', val(p)['kb'] == 650, val(p))
    # Schon überschrieben (vor dem Update): wiederherstellen
    p.evaluate(SEED); p.evaluate("()=>{ ksApply('ka', 2000, '2026-12-21'); D.balLog.at(-1).at='2026-12-21T18:00:00.000Z'; D.tx.push({id:'n2',d:'2026-12-22',c:'_offen',a:30,sa:-30,n:'TEST',src:'bank',imp:true,bacc:'ka',acc:mainAcc().id,fi:1}); D.bal.ka={d:'2026-12-23',v:900,src:'wallet',at:'2026-12-23T07:00:00.000Z'}; calc(); S.view='start'; render(); }"); p.wait_for_timeout(200)
    check('S13 Startseite meldet den überschriebenen Stand', p.locator('#sshint').is_visible() and 'einem Konto' in p.inner_text('#sshint'))
    p.click('[data-act=ssopen]'); p.wait_for_timeout(200); t = p.inner_text('#dlgbody'); check('S14 Dialog zeigt deinen Stand und den Wallet-Stand', "2'000.00" in t and '900.00' in t, t)
    if len(sys.argv) > 2: p.screenshot(path=sys.argv[2])
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300); v = val(p); check('S15 Wiederhergestellt: 2000 − 30 (Buchung danach)', v['ka'] == 1970, v)
    sync(p); p.evaluate("()=>render()"); check('S16 Bleibt nach dem Abgleich, Hinweis ist weg', val(p)['ka'] == 1970 and not p.query_selector('#sshint'), val(p))
    # Verbindung trennen
    p.evaluate(SEED); p.evaluate("()=>{ D.tx.push({id:'w1',d:'2026-12-10',c:'_offen',a:5,sa:-5,n:'WALLET TEST',src:'wallet',imp:true,bacc:'ka',acc:mainAcc().id}); delete D.settings.wlCutAsked; calc(); S.view='start'; render(); }"); p.wait_for_timeout(1300)
    t = p.inner_text('#dlgbody') if p.evaluate("()=>document.querySelector('#dlg').open") else ''; check('S19 App bietet das Trennen einmal von selbst an und sagt, was bleibt', 'trennen' in t and 'bleiben hier' in t, t)
    v0 = val(p); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300)
    r = p.evaluate("()=>({api:!!D.walletApi, tx:D.tx.some(t=>t.id==='w1'), acc:D.accounts.length, src:Object.values(D.bal).map(b=>b.src||'eigen'), done:D.settings.walletDone})")
    check('S20 Getrennt: Token weg, Buchungen und Konten bleiben, Kontostände unverändert und jetzt eigene', not r['api'] and r['tx'] and val(p) == v0 and set(r['src']) == {'eigen'} and r['done'], (r, v0, val(p)))
    p.evaluate("()=>{ D.tx.push({id:'n9',d:'2026-12-23',c:'_offen',a:10,sa:-10,n:'TEST',src:'bank',imp:true,bacc:'ka',acc:mainAcc().id,fi:1}); calc(); render(); }"); p.wait_for_timeout(1200)
    check('S21 Danach zählt jede Buchung, keine weitere Frage, kein Abgleich', val(p)['ka'] == v0['ka'] - 10 and not p.evaluate("()=>document.querySelector('#dlg').open"), val(p))
    w = p.evaluate("()=>document.documentElement.scrollWidth"); check('S17 Handy: nichts ragt über den Rand', w <= 390, w)
    check('S18 Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
