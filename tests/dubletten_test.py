#!/usr/bin/env python3
"""Tests für 1.99.2: Keine doppelten Buchungen – Schutz beim Import (alle Wege, alle Banken), Überträge gegen
schon vorhandene Buchungen, Bereinigen bestehender Doppelter (ins Archiv), fehlerhaftes Hochladen rückgängig.
Nur erfundene Testdaten. Datum fest auf den 20. Juni 2026.
Aufruf: python3 tests/dubletten_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

UBS = """IBAN:;CH00 0000 0000 0000 0001 A;
Schlusssaldo:;500.00;

Abschlussdatum;Abschlusszeit;Buchungsdatum;Valutadatum;Währung;Belastung;Gutschrift;Einzelbetrag;Saldo;Transaktions-Nr.;Beschreibung1;Beschreibung2;Beschreibung3;Fussnoten;
2026-06-02;;2026-06-02;2026-06-02;CHF;-80.00;;;920.00;1;Testversicherung AG;Belastung;;;
2026-06-05;;2026-06-05;2026-06-05;CHF;-150.00;;;770.00;2;Testwerk Energie AG;Belastung;;;
2026-06-10;;2026-06-10;2026-06-10;CHF;-270.00;;;500.00;3;Testperson Muster;Belastung;;;
"""
PF = """Konto:;CH0000000000000000003
Währung:;CHF

Datum;Bewegungstyp;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie
08.06.2026;Belastung;KARTE TESTLADEN ZUERICH;;-42.50;;Lebensmittel
12.06.2026;Belastung;KARTE TESTBAECKER BERN;;-9.80;;Lebensmittel
11.06.2026;Gutschrift;GIRO TESTPERSON MUSTER;270.00;;;
"""
FILES = {'ubs.csv': UBS, 'pf.csv': PF}

SEED = r"""() => { D = blank(); D.bkLog = []; const add = (id, name, x) => D.accounts.push(Object.assign({id, name, kind:'asset', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false}, x));
  add('hh', 'Testkonto Haus', {});
  let n = 0; const tx = (d, acc, sa, txt, c) => D.tx.push({id:'w' + (n++), d, c:c || '_offen', a:c === '_inc' ? sa : c === BK_TRANSFER ? 0 : -sa, sa, n:txt, src:'wallet', imp:true, bacc:acc, acc:'pf'});
  tx('2026-06-02', 'hh', -80, 'Giro · Testversicherung', 'versicherungen');   // genau gleich
  tx('2026-06-06', 'hh', -150, 'Giro · Testwerk Energie');                     // einen Tag später
  tx('2026-06-09', 'pf', -42.5, 'Giro · Testladen', 'lebensmittel');
  tx('2026-06-11', 'pf', -10.2, 'Giro · Testbäckerei', 'lebensmittel');       // Betrag leicht anders
  calc(); render(); return true; }"""
OLD = """async (fs) => { const results = []; for(const [n, t] of Object.entries(fs)){ const r = await bkParseAny(new File([t], n)); results.push({file:n, ...r}); }
  for(const r of results) if(r.f && !r.f.wallet) D.accMap[r.f.accKey] = 'pf'; S._bkUp = {acc:'pf', bank:NaN, files:results.map(r => r.file)}; bkApply(results); }"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)
CLOSE = "()=>{ if($('#dlg').open) $('#dlg').close(); }"

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 20, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500)

    # D1–D3: fehlerhaftes Hochladen wie bis 1.99.1 (alle Dateien in EIN Konto) erkennen und rückgängig (Archiv)
    p.evaluate(SEED); p.evaluate(CLOSE); n0 = p.evaluate("()=>D.tx.length")
    p.evaluate(OLD, FILES); p.wait_for_timeout(1200); p.evaluate(CLOSE); n1 = p.evaluate("()=>D.tx.length")
    bad = p.evaluate("()=>bkBadUploads().map(e=>e.files.length)")
    check('D1 Hochladen mehrerer Dateien in ein Konto wird erkannt', n1 > n0 and bad == [2], (n0, n1, bad))
    p.evaluate("()=>{ S.view='daten'; render(); }"); p.wait_for_timeout(300)
    check('D2 Karte «Hochladen prüfen» unter Daten', 'Hochladen prüfen' in p.evaluate("()=>$('#dupbad')?.innerText || ''"))
    p.click('#dupbad [data-act=bkbadundo]'); p.wait_for_timeout(400)
    t = p.evaluate("()=>$('#dlg').innerText"); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(600)
    r = p.evaluate("()=>({n:D.tx.length, arch:(D.txArchiv||[]).length, undo:!!S.undo, map:Object.values(D.accMap||{}).filter(v=>v==='pf').length})")
    check('D3 Rückgängig legt die Buchungen ins Archiv (nichts gelöscht), Rückgängig möglich, Zuordnung vergessen',
          'ins Archiv' in t and r['n'] == n0 and r['arch'] == n1 - n0 and r['undo'], (t[:200], r))

    # D4–D6: Nochmals über «Bankdatei hochladen» → jede Datei ihr Konto, schon Vorhandenes erkannt, Unsicheres zurückgehalten
    p.evaluate("(fs)=>bkUpRun(Object.entries(fs).map(([n,t])=>new File([t],n)), 'pf', NaN)", FILES); p.wait_for_timeout(1200)
    sel = p.evaluate("()=>[...document.querySelectorAll('#dlg select[id^=fia]')].map(s=>s.value)")
    check('D4 «Bankdatei hochladen» mit mehreren Dateien: jede Datei ihr eigenes Konto (nicht alle ins gewählte)', sel == ['hh', 'pf'], sel)
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(900)
    t = p.evaluate("()=>$('#dlg').innerText")
    check('D5 Vorschau: genau und ± 1 Tag gleich = schon da; leicht anderer Betrag = «vielleicht schon vorhanden»',
          '1 vielleicht schon vorhanden' in t and 'Testbaecker' in t.replace('TESTBAECKER', 'Testbaecker') and '2 neue Buchungen' in t, t[:900])
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(1200)
    r = p.evaluate("()=>({n:D.tx.length, bak:D.tx.filter(t=>/BAECKER/i.test(t.n)).length, tr:D.tx.filter(t=>t.src==='bank' && t.c===BK_TRANSFER).map(t=>t.bacc+':'+t.sa)})")
    check('D6 Nur Neues übernommen, Unsicheres nicht', r['n'] == n0 + 2 and r['bak'] == 0, r)
    check('D7 Übertrag erkannt: Gegenbuchung auf dem anderen Konto (270) – beide Seiten Übertrag', sorted(r['tr']) == ['hh:-270', 'pf:270'], r)
    p.evaluate(CLOSE)
    check('D8 Danach keine Doppelten', p.evaluate("()=>dupFind().length") == 0)

    # D9–D10: Gegenbuchung schon in der App (z. B. Wallet) → neue Zeile wird Übertrag
    p.evaluate(SEED); p.evaluate(CLOSE)
    p.evaluate("()=>{ D.tx.push({id:'wt', d:'2026-06-10', c:BK_TRANSFER, a:0, sa:-270, n:'Übertrag', src:'wallet', imp:true, bacc:'hh', acc:'pf'}); D.accMap={'id:CH0000000000000000003':'pf'}; calc(); }")
    p.evaluate("(t)=>bkImportFiles([new File([t],'pf.csv')])", PF); p.wait_for_timeout(900); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(900); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(900); p.evaluate(CLOSE)
    r = p.evaluate("()=>D.tx.filter(t=>t.src==='bank' && t.sa===270).map(t=>t.c===BK_TRANSFER)")
    check('D9 Einzelne Datei: Gegenbuchung schon in der App → Übertrag statt Einnahme', r == [True], r)

    # D10–D12: bestehende Doppelte bereinigen (gleiches Konto und anderes Konto), Kategorie bleibt
    p.evaluate(SEED); p.evaluate(CLOSE)
    p.evaluate("""()=>{ D.accounts.push({id:'zz', name:'Testkonto Falsch', kind:'asset', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false});
      const bt = (id, d, acc, sa, n, c) => D.tx.push({id, d, c:c||'_offen', a:-sa, sa, n, src:'bank', imp:true, bacc:acc, acc:'pf'});
      bt('b1', '2026-06-07', 'hh', -150, 'Testwerk Energie AG', 'energie');      // doppelt zu w1 (± 1 Tag), mit Kategorie
      bt('b2', '2026-06-08', 'zz', -42.5, 'KARTE TESTLADEN ZUERICH');            // doppelt, aber im falschen Konto
      bt('b3', '2026-06-15', 'hh', -99, 'Testgarage');                           // echt neu
      D.tx.push({id:'t1', d:'2026-06-10', c:BK_TRANSFER, a:0, sa:-200, n:'Übertrag Testperson', src:'wallet', imp:true, bacc:'pf', acc:'pf'});
      bt('b4', '2026-06-10', 'hh', -200, 'Übertrag Testperson', BK_TRANSFER);    // anderer Weg desselben Betrags, aber Übertrag → nicht doppelt
      calc(); }""")
    P = p.evaluate("()=>dupFind().map(x=>x.dup.id+'>'+x.keep.id+(x.other?'*':''))")
    check('D10 Doppelte gefunden: gleiches Konto (± 1 Tag) und falsches Konto; echte neue und Überträge nicht', sorted(P) == ['b1>w1', 'b2>w2*'], P)
    p.evaluate("()=>{ S.view='daten'; render(); }"); p.wait_for_timeout(300); p.click('#dupcard [data-act=dupcheck]'); p.wait_for_timeout(500)
    t = p.evaluate("()=>$('#dlg').innerText"); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(600)
    r = p.evaluate("()=>({ids:D.tx.map(t=>t.id).filter(i=>/^b/.test(i)), arch:(D.txArchiv||[]).map(t=>t.id+':'+t.archWhy), w1:D.tx.find(t=>t.id==='w1').c, undo:!!S.undo})")
    check('D11 Bereinigen: Doppelte ins Archiv, echte bleiben, Rückgängig möglich', '2 doppelte Buchungen' in t and 'gehört zu' in t and sorted(r['ids']) == ['b3', 'b4'] and sorted(r['arch']) == ['b1:doppelt', 'b2:doppelt'] and r['undo'], (t[:300], r))
    check('D12 Kategorie der Bankbuchung geht auf die bleibende über, wenn diese keine hatte', r['w1'] == 'energie', r)

    # D15–D17: Alte Fehler werden durch ein neues Hochladen behoben (ohne vorher rückgängig zu machen)
    p.evaluate(SEED); p.evaluate(CLOSE); n0 = p.evaluate("()=>D.tx.length")
    p.evaluate(OLD, FILES); p.wait_for_timeout(1200); p.evaluate(CLOSE)
    balWrong = p.evaluate("()=>D.bal?.pf?.v ?? null")
    p.evaluate("()=>{ D.accMap = {}; }")    # wie nach einem Neustart der Zuordnung
    p.evaluate("(fs)=>bkUpRun(Object.entries(fs).map(([n,t])=>new File([t],n)), 'pf', NaN)", FILES); p.wait_for_timeout(1200)
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(900)
    t = p.evaluate("()=>$('#dlg').innerText")
    check('D15 Vorschau zeigt «alte Fehler beheben» (falsches Konto, doppelt)', 'alte Fehler beheben' in t and 'im falschen Konto' in t, t[:1200])
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(1200)
    t = p.evaluate("()=>$('#dlg').open ? $('#dlg').innerText : ''"); p.evaluate(CLOSE)
    r = p.evaluate("()=>({balPf:D.bal?.pf?.v ?? null, balHh:D.bal?.hh?.v ?? null, n:D.tx.length, wrong:D.tx.filter(t=>t.bacc==='pf' && /Test(versicherung|werk|person)/i.test(t.n) && t.src==='bank' && t.sa<0).length, arch:(D.txArchiv||[]).filter(t=>t.archWhy==='falsches-konto').length, dup:dupFind().length, undo:!!S.undo})")
    # + 3: wie sauber importiert (2 neu) plus die Bäckerei-Zeile, die schon früher übernommen wurde und im Betrag
    # von Wallet abweicht – nicht sicher doppelt, darum bleibt sie
    check('D16 Danach nichts doppelt, nichts im falschen Konto', r['n'] == n0 + 3 and r['wrong'] == 0 and r['dup'] == 0, r)
    check('D16b Falscher Kontostand vom früheren Hochladen zurückgesetzt (Privatkonto hatte den UBS-Stand 500), UBS-Konto richtig', balWrong == 500 and r['balPf'] is None and r['balHh'] == 500, (balWrong, r))
    check('D17 Alte Fehler im Archiv, Hinweis im Abschluss, Rückgängig möglich', r['arch'] >= 3 and 'alte Fehler behoben' in t and r['undo'], (r, t[-400:]))
    n_before_undo = p.evaluate("()=>D.tx.length")
    p.evaluate("()=>{ D = migrate(JSON.parse(S.undo.snap)); calc(); }")
    check('D18 Rückgängig stellt den Stand vor dem Hochladen wieder her (inkl. behobener Fehler)', p.evaluate("()=>D.tx.length") > n_before_undo)

    # D14: rückwirkend 2 Monate – ältere Doppelte bleiben unangetastet
    p.evaluate(SEED); p.evaluate(CLOSE)
    r = p.evaluate("""()=>{ const add=(id,d,src)=>D.tx.push({id, d, c:'_offen', a:33, sa:-33, n:'Testtankstelle', src, imp:true, bacc:'hh', acc:'pf'});
      add('o1','2026-04-25','wallet'); add('o2','2026-04-25','bank');   // innerhalb 2 Monaten (ab 20.04.)
      add('o3','2026-04-10','wallet'); add('o4','2026-04-10','bank');   // älter
      calc(); return [dupFrom(), dupFind().map(x=>x.dup.id)]; }""")
    check('D14 Doppelte rückwirkend 2 Monate (ab 20.04.2026); ältere werden nicht angefasst', r == ['2026-04-20', ['o2']], r)

    # D13: bisheriger Weg (z. B. Wallet-Export) überspringt, was aus der Bankdatei schon da ist
    p.evaluate(SEED); p.evaluate(CLOSE)
    p.evaluate("()=>{ D.tx.push({id:'bx', d:'2026-06-18', c:'_offen', a:12, sa:-12, n:'Testkiosk', src:'bank', imp:true, bacc:'hh', acc:'pf'}); D.accMap['wallet:Testkonto Haus']='hh'; calc(); }")
    n0 = p.evaluate("()=>D.tx.length")
    p.evaluate("()=>bkImportFiles([new File(['account;category;currency;amount;ref_currency_amount;type;payment_type;payment_type_local;note;date;payee\\nTestkonto Haus;Essen;CHF;-12.00;-12.00;Ausgaben;CARD;Karte;;2026-06-17T10:00:00;Testkiosk\\nTestkonto Haus;Essen;CHF;-7.00;-7.00;Ausgaben;CARD;Karte;;2026-06-19T10:00:00;Testcafe'], 'wallet.csv')])"); p.wait_for_timeout(1500)
    t = p.evaluate("()=>$('#dlg').open ? $('#dlg').innerText : ''")
    check('D13 Wallet-Import: aus der Bankdatei schon Vorhandenes nicht nochmals (1 von 2 neu)', p.evaluate("()=>D.tx.length") == n0 + 1 and 'schon da und wurden nicht nochmals' in t, (p.evaluate("()=>D.tx.length") - n0, t[:400]))
    p.evaluate(CLOSE)

    # D19–D25: Doppelte aus allen Quellen (1.99.6)
    p.evaluate(SEED); p.evaluate(CLOSE)
    p.evaluate("""()=>{ D.accounts.push({id:'bar', name:'Testbargeld', kind:'asset', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false}, {id:'kk', name:'Testkarte', kind:'debt', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false});
      const w = (id, d, acc, sa, n, x) => D.tx.push(Object.assign({id, d, c:'_offen', a:-sa, sa, n, src:'wallet', imp:true, bacc:acc, acc:'pf'}, x||{}));
      D.tx.push({id:'h1', d:'2026-06-10', c:'restaurant', a:5.5, n:'Testcafé', acc:'pf', tags:['znüni']});                  // von Hand
      w('w5', '2026-06-11', 'pf', -5.5, 'Giro · Testcafé');                                                             // dieselbe Zahlung aus Wallet
      D.bills = [{id:'bb1', creditor:'Testgarage', amount:240, due:'2026-06-05', status:'bezahlt', tx:'r1'}];
      D.tx.push({id:'r1', d:'2026-06-05', c:'auto', a:240, n:'Testgarage · Rechnung 7', acc:'pf', src:'rechnung', bill:'bb1'});
      D.tx.push({id:'k1', d:'2026-06-08', c:'_offen', a:240, sa:-240, n:'TESTGARAGE AG', src:'bank', imp:true, bacc:'kk', acc:'pf', fi:1});   // mit Kreditkarte bezahlt
      D.tx.push({id:'c1', d:'2026-06-10', c:'_offen', a:4.5, n:'Kaffee', acc:'bar'});                                     // Bargeld …
      w('w6', '2026-06-10', 'pf', -4.5, 'Giro · Kiosk');                                                                // … und eine andere Zahlung
      w('w7', '2026-06-12', 'pf', -18.9, 'Giro · Testbuch'); w('w8', '2026-06-12', 'pf', -18.9, 'Giro · Testbuch');      // zweimal gleich – kann echt sein
      D.tx.push({id:'o1', d:'2026-06-13', c:'_offen', a:7, sa:-7, n:'TESTKIOSK BERN', src:'bank', imp:true, bacc:'pf', acc:'pf'}, {id:'o2', d:'2026-06-13', c:'_offen', a:7, sa:-7, n:'TESTKIOSK BERN Karte 1234', src:'bank', imp:true, bacc:'pf', acc:'pf', fi:1});   // früherer Import + Bankabgleich
      D.tx.push({id:'h9', d:'2026-02-03', c:'_offen', a:30, n:'Testalt', acc:'pf'}); w('w9', '2026-02-03', 'pf', -30, 'Giro · Testalt');   // älter als 2 Monate
      D.att = {h1:'data:image/jpeg;base64,AA=='}; calc(); }""")
    P = p.evaluate("()=>dupFind().map(x=>x.dup.id+'>'+x.keep.id)")
    check('D19 Von Hand + Wallet = doppelt (Wallet bleibt)', 'h1>w5' in P, P)
    check('D20 Bezahlte Rechnung + Kreditkarten-Bankbuchung = doppelt (Bank bleibt)', 'r1>k1' in P, P)
    check('D21 Bargeld-Eintrag wird nicht mit einer Kontozahlung verwechselt', not any(x.startswith('c1>') or x.endswith('>c1') for x in P), P)
    check('D22 Dieselbe Bankzeile über alten Import und Bankabgleich = doppelt; zwei gleiche Wallet-Zahlungen bleiben (können echt sein)', 'o1>o2' in P and not any(x in P for x in ['w8>w7', 'w7>w8']), P)
    check('D23 Älter als 2 Monate erst mit «auch ältere prüfen»', 'h9>w9' not in P and 'h9>w9' in p.evaluate("()=>{ S.dupAll=true; const r=dupFind().map(x=>x.dup.id+'>'+x.keep.id); S.dupAll=false; return r; }"), P)
    p.evaluate("()=>dupClean(dupFind())")
    r = p.evaluate("()=>{ const w5=D.tx.find(t=>t.id==='w5'), k1=D.tx.find(t=>t.id==='k1'); return {w5c:w5.c, w5tags:w5.tags, w5att:!!D.att.w5, k1c:k1.c, bill:D.bills[0].tx, left:D.tx.map(t=>t.id).sort().join(',')}; }")
    check('D24 Bereinigen übernimmt Kategorie, Labels, Beleg und Rechnungs-Verknüpfung', r['w5c'] == 'restaurant' and r['w5tags'] == ['znüni'] and r['w5att'] and r['k1c'] == 'auto' and r['bill'] == 'k1' and 'h1' not in r['left'] and 'r1' not in r['left'] and 'c1' in r['left'], r)
    # D25: beim Hochladen ersetzt die Bankzeile den eigenen Eintrag
    p.evaluate(SEED); p.evaluate(CLOSE)
    p.evaluate("()=>{ D.tx.push({id:'r2', d:'2026-06-08', c:'auto', a:270, n:'Testperson Muster · Rechnung 9', acc:'pf', src:'rechnung'}); D.accMap={'id:CH000000000000000001A':'hh'}; calc(); }")
    p.evaluate("(t)=>bkImportFiles([new File([t],'ubs.csv')])", UBS); p.wait_for_timeout(900); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(900)
    t = p.evaluate("()=>$('#dlg').innerText")
    check('D25 Vorschau: eigener Eintrag wird durch die Bankbuchung ersetzt', '1 eigene Einträge' in t, t[:800])
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(1200); p.evaluate(CLOSE)
    r = p.evaluate("()=>({r2:D.tx.some(t=>t.id==='r2'), arch:(D.txArchiv||[]).some(t=>t.id==='r2'&&t.archWhy==='ersetzt-durch-bank'), bank:D.tx.find(t=>t.src==='bank'&&t.sa===-270)?.c})")
    check('D26 Danach nur die Bankbuchung, mit der Kategorie der Rechnung', not r['r2'] and r['arch'] and r['bank'] == 'auto', r)
    check('Keine JavaScript-Fehler', not errs, errs[:3])
    b.close()

print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
