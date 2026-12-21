#!/usr/bin/env python3
"""Tests für 2.0.1: Kontostand nach dem Import = Bank. Schlussstand bei mehreren Buchungen am selben Tag, Stand-Abfrage für Dateien
ohne Saldo, Wallet-Konten nach Name/neu, genaue Beträge auf den Kacheln. Nur erfundene Testdaten. Datum fest 15.12.2026.
Aufruf: python3 tests/importstand_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
# Erfundene Datei im UBS-Aufbau: neueste Buchung zuoberst, drei Buchungen am 30.11.
UBS = """Kontonummer:;1111 22222222.40;
IBAN:;CH00 0000 0000 0000 0000 0;
Von:;2026-11-01;
Bis:;2026-11-30;
Anfangssaldo:;0.00;
Schlusssaldo:;245.30;
Bewertet in:;CHF;
Anzahl Transaktionen in diesem Zeitraum:;5;
Abschlussdatum;Abschlusszeit;Buchungsdatum;Valutadatum;Währung;Belastung;Gutschrift;Einzelbetrag;Saldo;Transaktions-Nr.;Beschreibung1;Beschreibung2;Beschreibung3;Fussnoten;
2026-11-30;;2026-11-30;2026-11-30;CHF;-500.00;;;245.30;T5;"Testbank Darlehen";"Dauerauftrag";"Zahlungsgrund: Test";;
2026-11-30;;2026-11-30;2026-11-30;CHF;-150.00;;;745.30;T4;"Testperson Sparen";"Dauerauftrag";"";;
2026-11-30;;2026-11-30;2026-11-30;CHF;-12.00;;;895.30;T3;"Testgebühr";"Belastung";"";;
2026-11-27;;2026-11-27;2026-11-27;CHF;-480.00;;;907.30;T2;"Testmiete";"Dauerauftrag";"";;
2026-11-26;;2026-11-26;2026-11-26;CHF;;1387.30;;1387.30;T1;"Testarbeitgeber";"Gutschrift";"";;
"""
SEED = r"""() => { D = blank(); D.accMap = {}; D.accounts = [];
  const add=(id,name,x)=>D.accounts.push(Object.assign({id,name,kind:'asset',grp:'alltag',cur:'CHF',rate:0,startYm:'2026-01',start:0,out:0,outM:{},abos:false},x||{}));
  add('hh','Testhaushalt'); add('pf','Testkonto PF'); add('eu','Testkonto EUR',{cur:'EUR'}); D.fx={manual:{EUR:0.93}}; calc(); return true; }"""
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:300])
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 12, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
    # 1) Schlussstand-Auswahl
    r = p.evaluate("""()=>{ const L=[{d:'2026-11-30',sa:-500,saldo:245.30},{d:'2026-11-30',sa:-150,saldo:745.30},{d:'2026-11-30',sa:-12,saldo:895.30},{d:'2026-11-27',sa:-480,saldo:907.30}];
      const asc=L.slice().reverse(); return {desc:bkEndSaldo(L).saldo, asc:bkEndSaldo(asc).saldo, kopf:bkEndSaldo(L,{endSaldo:99,endDate:'2026-11-30'}).saldo, leer:bkEndSaldo([{d:'2026-11-01',sa:1,saldo:NaN}])}; }""")
    check('I1 Mehrere Buchungen am selben Tag: zeitlich letzter Saldo (245.30), egal in welcher Reihenfolge die Datei steht', r['desc'] == 245.30 and r['asc'] == 245.30, r)
    check('I2 «Schlusssaldo» im Dateikopf hat Vorrang; Datei ohne Saldo liefert keinen Stand', r['kopf'] == 99 and r['leer'] is None, r)
    # 2) Echte Importstrecke mit erfundener UBS-Datei
    p.evaluate("([t])=>bkImportFiles([new File([t],'transactions_test.csv')])", [UBS]); p.wait_for_timeout(1200)
    for i in range(4):
        if p.evaluate("()=>$('#dlg').open && !!document.querySelector('#dlg select')"):
            p.evaluate("()=>document.querySelectorAll('#dlg select').forEach(s=>{ const o=[...s.options].find(o=>o.text==='Testhaushalt'); if(o) s.value=o.value; })")
        if p.evaluate("()=>$('#dlg').open && !!$('#dlg [data-dlg=\"ok\"]')"): p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(900)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")
    v = p.evaluate("()=>({v:accValRaw(D.accounts.find(a=>a.id==='hh')), bal:D.bal.hh})")
    check('I3 UBS-Datei: Konto zeigt genau den Schlusssaldo der Bank (245.30, nicht 895.30)', abs(v['v'] - 245.30) < .005 and v['bal'] and v['bal']['v'] == 245.30, v)
    p.evaluate("([t])=>bkImportFiles([new File([t],'transactions_test.csv')])", [UBS]); p.wait_for_timeout(1200)
    for i in range(4):
        if p.evaluate("()=>$('#dlg').open && !!$('#dlg [data-dlg=\"ok\"]')"): p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(900)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")
    v2 = p.evaluate("()=>({v:accValRaw(D.accounts.find(a=>a.id==='hh')), n:D.tx.filter(t=>t.bacc==='hh').length})")
    check('I4 Dieselbe Datei nochmals: Stand und Anzahl Buchungen bleiben gleich', abs(v2['v'] - 245.30) < .005 and v2['n'] == 5, v2)
    # 3) Datei ohne Saldo: Abfrage in der Vorschau
    PL = """() => ({accs:[{key:'id:PFTEST', name:'PF', cur:'CHF', art:'Konto', bank:'Test', list:[
      {d:'2026-12-10', sa:-40, text:'Testeinkauf A', cat:'', saldo:NaN}, {d:'2026-12-12', sa:-25.9, text:'Testeinkauf B', cat:'', saldo:NaN}]}], rec:[]})"""
    p.evaluate("([pl])=>{ fiPreview(eval(pl)(), {'id:PFTEST':'pf'}, {}); }", [PL]); p.wait_for_timeout(300)
    check('I5 Vorschau fragt bei einer Datei ohne Saldo nach dem heutigen Stand', p.evaluate("()=>!!document.querySelector('#isbox [data-isacc=\"pf\"]')"))
    p.fill('#isbox [data-isacc="pf"]', 'abc'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(300)
    check('I6 Ungültiger Betrag: Import wird nicht ausgeführt', p.evaluate("()=>$('#dlg').open && !D.tx.some(t=>t.bacc==='pf')"))
    p.fill('#isbox [data-isacc="pf"]', "2'000.00"); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(900); p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")
    r = p.evaluate("()=>{ const a=D.accounts.find(x=>x.id==='pf'); return {v:accValRaw(a), bal:D.bal.pf, n:D.tx.filter(t=>t.bacc==='pf').length}; }")
    check('I7 Eingetragener Stand gilt nach dem Import genau (2000.00), beide Buchungen übernommen', abs(r['v'] - 2000.00) < .005 and r['n'] == 2 and r['bal'], r)
    PL2 = """() => ({accs:[{key:'id:PFTEST', name:'PF', cur:'CHF', art:'Konto', bank:'Test', list:[
      {d:'2026-12-12', sa:-25.9, text:'Testeinkauf B', cat:'', saldo:NaN}, {d:'2026-12-15', sa:-12.5, text:'Testeinkauf C', cat:'', saldo:NaN}, {d:'2026-12-15', sa:300, text:'Testeingang D', cat:'', saldo:NaN}]}], rec:[]})"""
    r2 = p.evaluate("([pl])=>{ const P=eval(pl)(); const X=fiPlan(P,{'id:PFTEST':'pf'},{}); fiApply(P,X,false); if($('#dlg').open) $('#dlg').close(); return accValRaw(D.accounts.find(a=>a.id==='pf')); }", [PL2])
    check('I8 Nächste Datei: neue Buchungen (auch vom gleichen Tag) werden genau verrechnet (2000.00 − 12.50 + 300)', abs(r2 - 2287.50) < .005, r2)
    # 4) Wallet-Konten: gleicher Name oder neues Konto
    W = "account;category;currency;amount;ref_currency_amount;type;payment_type;payment_type_local;note;date;gps_latitude;gps_longitude;gps_accuracy_in_meters;warranty_in_month;transfer;payee;labels;envelope_id;custom_category\n" + \
        "Testhaushalt;Lebensmittel;CHF;-10.00;-10.00;Ausgaben;CASH;Bar;;2026-12-01 10:00:00;;;;0;false;Testladen;;1;false\n" + \
        "Testferien EUR;Restaurant;EUR;-20.00;-18.60;Ausgaben;CASH;Bar;;2026-12-02 10:00:00;;;;0;false;Testcafe;;1;false\n"
    p.evaluate("([t])=>bkImportFiles([new File([t],'report_test.csv')])", [W]); p.wait_for_timeout(1000)
    sel = p.evaluate("()=>[...document.querySelectorAll('#dlg select[id^=ak]')].map(s=>[s.closest('label').innerText.split('\\n')[0], s.options[s.selectedIndex].text])")
    check('I9 Wallet-Zuordnung: gleicher Name wird vorgeschlagen, unbekanntes Konto als «Neues Konto»', any('Testhaushalt' in a and b == 'Testhaushalt' for a, b in sel) and any('Testferien' in a and 'Neues Konto' in b for a, b in sel), sel)
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(1500)
    for i in range(3):
        if p.evaluate("()=>$('#dlg').open && !!$('#dlg [data-dlg=\"ok\"]')"): p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(900)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")
    na = p.evaluate("()=>{ const a=D.accounts.find(x=>x.name==='Testferien EUR'); return a ? {cur:a.cur, v:accValRaw(a), start:a.startYm} : null; }")
    check('I10 Neues Konto mit dem Wallet-Namen angelegt, Buchung darin (in CHF, wie Wallet sie liefert)', na and na['cur'] == 'CHF' and abs(na['v'] + 18.6) < .005 and na['start'] == '2026-12', na)
    # 5) Was vorne steht
    p.evaluate("()=>{ S.view='start'; S.stab='konten'; render(); }"); p.wait_for_timeout(300)
    tiles = p.evaluate("()=>Object.fromEntries([...document.querySelectorAll('#main .htiles .ht:not(.add)')].map(t=>[t.querySelector('.n').textContent.trim(), t.querySelector('b').textContent.trim()]))")
    check('I11 Kacheln vorne: genauer Betrag mit Rappen (245.30 − 10 aus Wallet = 235.30) und Kontowährung (EUR)', tiles.get('Testhaushalt', '') == '235.30' and tiles.get('Testkonto EUR', '').startswith('EUR') and tiles.get('Testkonto PF') == "2'287.50", tiles)
    # 6) Zwischenspeicher: jede Änderung wirkt sofort, und die Startseite bleibt schnell
    ch = p.evaluate("""async ()=>{ const t=D.tx.find(x=>x.bacc==='pf' && x.sa===300); t.sa=250; calc(); render(); await new Promise(r=>setTimeout(r,60));
      const tile=[...document.querySelectorAll('#main .htiles .ht')].find(x=>x.querySelector('.n')?.textContent.trim()==='Testkonto PF'); return tile.querySelector('b').textContent.trim(); }""")
    check('I12 Betrag einer Buchung geändert: Kachel zeigt sofort den neuen Stand (2237.50)', ch == "2'237.50", ch)
    ms = p.evaluate("""()=>{ for(let i=0;i<8000;i++){ const d=dAdd('2024-01-01', i%1080); D.tx.push({id:'z'+i, d, sa:(i%9?-1:1)*(5+i%120), a:5+i%120, c:i%9?'lebensmittel':'_inc', imp:1, src:'bank', bacc:'pf', acc:'pf', n:'Testhändler '+(i%40)}); }
      calc(); S.view='start'; render(); const L=[]; for(let k=0;k<5;k++){ const t=performance.now(); render(); L.push(performance.now()-t); } L.sort((a,b)=>a-b); return Math.round(L[2]); }""")
    check('I13 Startseite mit über 8000 Buchungen baut sich schnell auf (unter 400 ms)', ms < 400, ms)
    # 7) Leere Zeilen und Sonderformate (2.1.3): erfundene Datei im Revolut-Stil mit Komma als Trenner
    base = 'Typ,Produkt,Startdatum,Abschlussdatum,Beschreibung,Betrag,Gebühr,Währung,Status,Kontostand\n' + '\n'.join(
        f'Kartenzahlung,Aktuell,2026-11-{d:02d} 10:00:00,2026-11-{d:02d} 11:00:00,"Laden {d}, Teststadt",-{d}.50,0.00,CHF,ABGESCHLOSSEN,{1000-d*3}.00' for d in range(1, 11))
    var = {'leer vorne': '\n\n\n' + base, 'leer dazwischen': base.replace('\n', '\n\n'), 'nur Trenner': base.replace('\n', '\n,,,,,,,,,\n'), 'sep-Zeile': 'sep=,\n' + base, 'nur CR': base.replace('\n', '\r'), 'Leerzeichen': base.replace('\n', '\n   \n')}
    got = {k: p.evaluate("async (t)=>{ try{ const r = await bkParseAny(new File([t], 'test.csv', {type:'text/csv'})); return r ? r.list.length : 0; }catch(e){ return 'Fehler: ' + e.message; } }", v) for k, v in var.items()}
    check('I15 Leere Zeilen (vorne, dazwischen, nur Trenner, Leerzeichen), «sep=»-Zeile und nur CR: immer alle 10 Buchungen', all(v == 10 for v in got.values()), got)
    u16 = p.evaluate("async (t)=>{ const b = new Uint8Array(2 + t.length*2); b[0]=0xFF; b[1]=0xFE; for(let i=0;i<t.length;i++){ const c=t.charCodeAt(i); b[2+i*2]=c&255; b[3+i*2]=c>>8; } const r = await bkParseAny(new File([b], 'unicode.txt')); return r ? r.list.length : 0; }", base)
    check('I16 Excel «Unicode-Text» (UTF-16) wird gelesen', u16 == 10, u16)
    em = p.evaluate("async ()=>{ try{ await bkParseAny(new File([], 'leer.csv')); return 'kein Fehler'; }catch(e){ return e.message; } }")
    check('I17 Leere Datei: klare Meldung statt stillem Abbruch', 'ist leer' in em and 'Cloud' in em, em)
    check('I14 Keine JavaScript-Fehler', not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
