#!/usr/bin/env python3
"""Tests für 1.99.11: Gleicher Tag + Uhrzeit + Betrag = nie doppelt; Betrieb ohne Internet. Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/zeit_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()


WALLET = "account;category;currency;amount;ref_currency_amount;type;payment_type;payment_type_local;note;date;gps_latitude;gps_longitude;gps_accuracy_in_meters;warranty_in_month;transfer;payee;labels;envelope_id;custom_category\n" + "\n".join([
 "Testkonto;Essen;CHF;-12.50;-12.50;Ausgaben;CASH;Bargeld;Mittag;2026-06-10 12:34:56;;;;0;false;Testbeiz;;;",
 "Testkonto;Essen;CHF;-12.50;-12.50;Ausgaben;CASH;Bargeld;Mittag;2026-06-10 12:34:56;;;;0;false;Testbeiz;;;",   # gleiche Zeit → doppelt
 "Testkonto;Essen;CHF;-4.20;-4.20;Ausgaben;CASH;Bargeld;Kaffee;2026-06-10 01:00:00;;;;0;false;Testcafe;;;",     # nur Datum
 "Testkonto;Essen;CHF;-4.20;-4.20;Ausgaben;CASH;Bargeld;Kaffee;2026-06-10 01:00:00;;;;0;false;Testcafe;;;",     # zweiter Kaffee, echt
 "Testkonto;Essen;CHF;-12.50;-12.50;Ausgaben;CASH;Bargeld;Mittag;2026-06-10 18:00:00;;;;0;false;Testbeiz;;;"])   # gleicher Betrag, andere Zeit → echt

SEED = r"""() => { D = blank(); D.accounts.push({id:'tk', name:'Testkonto', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false, liquid:true});
  D.accMap = {'wallet:Testkonto':'tk', 'id:REV1':'tk'}; D.settings.acAuto = false; calc(); render(); return true; }"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    external = []
    def route(r):
        u = r.request.url
        if u.startswith(f'http://127.0.0.1:{port}'): return r.continue_()
        external.append(u); r.abort()
    ctx.route('**/*', route)
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED); p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")

    r = p.evaluate("()=>[tmOf('2026-06-10 12:34:56'), tmOf('2026-06-10 01:00:00'), tmOf('2026-06-10 00:00:00'), tmOf('10.06.2026'), tmOf('2026-06-10T14:05:09Z'), tmOf('2026-06-10 9:05')]")
    check('Z1 Uhrzeit wird gelesen; Platzhalter (00:00, 01:00, 02:00) und reine Daten zählen nicht', r == ['12:34:56', '', '', '', '14:05:09', '09:05:00'], r)

    # Wallet-Datei einlesen
    p.evaluate("(t)=>bkImportFiles([new File([t],'wallet_test.csv')])", WALLET); p.wait_for_timeout(1800)
    for _ in range(3):
        if p.evaluate("()=>$('#dlg').open && !!$('#dlg [data-dlg=\"ok\"]')"): p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(1200)
    tx = p.evaluate("()=>D.tx.filter(t=>t.imp).map(t=>({d:t.d,tm:t.tm||'',sa:t.sa}))")
    n_mit = sum(1 for t in tx if t['tm'] == '12:34:56'); n_kaffee = sum(1 for t in tx if abs(t['sa'] + 4.2) < .001)
    check('Z2 Wallet: gleiche Zeit + Betrag nur einmal (12:34:56 CHF 12.50)', n_mit == 1, tx)
    check('Z3 Wallet: zwei Kaffee am selben Tag ohne Uhrzeit bleiben beide (echte Zahlungen)', n_kaffee == 2, tx)
    check('Z4 Wallet: gleicher Betrag, andere Uhrzeit bleibt', any(abs(t['sa'] + 12.5) < .001 and t['tm'] == '' for t in tx) or sum(1 for t in tx if abs(t['sa'] + 12.5) < .001) == 2, tx)
    n0 = len(tx)
    p.evaluate("(t)=>bkImportFiles([new File([t],'wallet_test.csv')])", WALLET); p.wait_for_timeout(1800)
    for _ in range(3):
        if p.evaluate("()=>$('#dlg').open && !!$('#dlg [data-dlg=\"ok\"]')"): p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(1000)
    check('Z5 Dieselbe Datei nochmals: nichts Neues', p.evaluate("()=>D.tx.filter(t=>t.imp).length") == n0)

    # Kontoauszug mit Uhrzeit (fiPlan/fiApply)
    PL = """() => ({accs:[{key:'id:REV1', name:'Testbank', cur:'CHF', art:'Konto', bank:'Test', list:[
      {d:'2026-06-11', tm:'14:32:11', sa:-30, text:'Zahlung A', cat:'', saldo:NaN},
      {d:'2026-06-11', tm:'14:32:11', sa:-30, text:'Zahlung A', cat:'', saldo:NaN},
      {d:'2026-06-11', tm:'15:00:00', sa:-30, text:'Zahlung B', cat:'', saldo:NaN},
      {d:'2026-06-12', sa:-8, text:'Kaffee ohne Zeit', cat:'', saldo:NaN},
      {d:'2026-06-12', sa:-8, text:'Kaffee ohne Zeit', cat:'', saldo:NaN}]}], rec:[]})"""
    r = p.evaluate("([pl])=>{ const P = eval(pl)(); const X = fiPlan(P, {'id:REV1':'tk'}, {}); S._X = X; fiApply(P, X, false); if($('#dlg').open) $('#dlg').close();"
                   " return {neu:X.neu, da:X.da, tmN:X.tmN, tx:D.tx.filter(t=>t.src==='bank').map(t=>({tm:t.tm||'', sa:t.sa, d:t.d}))}; }", [PL])
    n_a = sum(1 for t in r['tx'] if t['tm'] == '14:32:11'); n_b = sum(1 for t in r['tx'] if t['tm'] == '15:00:00'); n_k = sum(1 for t in r['tx'] if t['d'] == '2026-06-12')
    check('Z6 Auszug: zwei gleiche Zeilen (gleiche Sekunde, gleicher Betrag) sind zwei echte Zahlungen und bleiben beide', n_a == 2 and r['tmN'] == 0, r)
    check('Z7 Auszug: gleicher Betrag mit anderer Uhrzeit bleibt', n_b == 1, r)
    check('Z8 Auszug: gleiche Beträge am selben Tag ohne Uhrzeit bleiben beide', n_k == 2, r)
    r = p.evaluate("([pl])=>{ const P = eval(pl)(); const X = fiPlan(P, {'id:REV1':'tk'}, {}); const before = D.tx.length; fiApply(P, X, false); if($('#dlg').open) $('#dlg').close(); return {neu:X.neu, add:D.tx.length - before}; }", [PL])
    check('Z9 Auszug nochmals hochgeladen: 0 neue Buchungen', r['add'] == 0 and r['neu'] == 0, r)

    # vorhandene Buchung ohne Zeit lernt die Zeit nach
    p.evaluate("()=>{ D.tx.push({id:'alt1', d:'2026-06-13', c:'_offen', a:-55, sa:-55, n:'Alte Zahlung', src:'bank', imp:true, bacc:'tk', acc:'tk', fi:1}); calc(); }")
    PL2 = """() => ({accs:[{key:'id:REV1', name:'Testbank', cur:'CHF', art:'Konto', bank:'Test', list:[{d:'2026-06-13', tm:'09:15:30', sa:-55, text:'Alte Zahlung', cat:'', saldo:NaN}]}], rec:[]})"""
    r = p.evaluate("([pl])=>{ const P = eval(pl)(); const X = fiPlan(P, {'id:REV1':'tk'}, {}); fiApply(P, X, false); if($('#dlg').open) $('#dlg').close(); return {tm:D.tx.find(t=>t.id==='alt1').tm, n:D.tx.filter(t=>t.d==='2026-06-13').length}; }", [PL2])
    check('Z10 Bestehende Buchung wird nicht doppelt und lernt die Uhrzeit', r['tm'] == '09:15:30' and r['n'] == 1, r)

    # Bereinigen
    p.evaluate("()=>{ D.tx.push({id:'dx1', d:'2026-06-14', tm:'11:11:11', c:'_offen', a:-9, sa:-9, n:'Doppelt X', src:'wallet', imp:true, bacc:'tk', acc:'tk'}, {id:'dx2', d:'2026-06-14', tm:'11:11:11', c:'_offen', a:-9, sa:-9, n:'Gamma Delta anderer Text', src:'wallet', imp:true, bacc:'tk', acc:'tk'}, {id:'dx3', d:'2026-06-14', tm:'11:11:12', c:'_offen', a:-9, sa:-9, n:'Ganz Anderes', src:'wallet', imp:true, bacc:'tk', acc:'tk'}); calc(); }")
    pairs = p.evaluate("()=>dupFind().filter(x=>x.tm).map(x=>[x.dup.id,x.keep.id])"); allp = p.evaluate("()=>dupFind().map(x=>[x.dup.id,x.keep.id,!!x.tm])"); print(allp)
    check('Z11 Bereinigen findet gleiche Zeit + Betrag (auch bei anderem Text), nicht die Sekunde danach', len(pairs) == 1 and set(pairs[0]) == {'dx1', 'dx2'}, pairs)

    # Kontoauszug: 3 gleiche Zeilen, eine davon schon vorhanden (Wallet mit echter Zeit) → nur 2 neue; Kontostand = Summe
    PL3 = """() => ({accs:[{key:'id:REV1', name:'Testbank', cur:'CHF', art:'Konto', bank:'Test', list:[
      {d:'2026-06-09', tm:'14:05:10', sa:-1.64, text:'Parkhaus', cat:'', saldo:NaN}, {d:'2026-06-09', tm:'14:05:10', sa:-1.64, text:'Parkhaus', cat:'', saldo:NaN}, {d:'2026-06-09', tm:'14:05:10', sa:-1.64, text:'Parkhaus', cat:'', saldo:NaN}]}], rec:[]})"""
    p.evaluate("()=>{ D.tx.push({id:'w164', d:'2026-06-09', tm:'14:05:10', c:'_offen', a:1.64, sa:-1.64, n:'Parkhaus Wallet', src:'wallet', imp:true, bacc:'tk', acc:'tk'}); calc(); }")
    r = p.evaluate("([pl])=>{ const P = eval(pl)(); const X = fiPlan(P, {'id:REV1':'tk'}, {}); const b = D.tx.length; fiApply(P, X, false); if($('#dlg').open) $('#dlg').close(); const l = D.tx.filter(t=>t.d==='2026-06-09'); return {add:D.tx.length-b, n:l.length, sum:Math.round(l.reduce((s,t)=>s+t.sa,0)*100)/100}; }", [PL3])
    check('Z11b Drei gleiche Auszugszeilen, eine schon da: zwei neu, Summe CHF -4.92 (= Bank)', r['add'] == 2 and r['n'] == 3 and abs(r['sum'] + 4.92) < .001, r)
    # Ohne Internet
    p.evaluate("()=>{ for(const v of ['home','buchungen','budget','konten','analyse','plan','daten','wallet','mehr']){ S.view=v; render(); } }"); p.wait_for_timeout(800)
    body = p.evaluate("()=>document.body.innerText")
    check('Z12 Ohne Internet: kein Fehlertext im Bildschirm (Failed to fetch, NetworkError, undefined, NaN)', not any(w in body for w in ['Failed to fetch', 'NetworkError', 'undefined', 'NaN']), body[:200])
    check('Z13 Beim normalen Arbeiten keine Pflicht-Anfrage ins Internet (nur Hintergrund: Kurse/Update erlaubt, nie Daten)', all(('frankfurter' in u or 'api.github.com' in u or 'ntfy' in u) for u in external), external)
    check('Z14 Keine JavaScript-Fehler', not errs, errs)

    # Offline-Teile im Service Worker
    sw = (root / 'sw.js').read_text(encoding='utf-8') if (root / 'sw.js').exists() else ''
    check('Z15 Offline-Speicher enthält QR-Code, PDF und Texterkennung (nur Web-Version)', (not sw) or all(k in sw for k in ['vendor/qrcode.js', 'vendor/jsQR.js', 'vendor/pdf/pdf.min.js', 'vendor/tesseract/tesseract.min.js']), sw[:100])
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
