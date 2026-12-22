#!/usr/bin/env python3
"""Tests für 1.99.2: Kontoauszüge mehrerer Banken hochladen und abgleichen (schon vorhanden / neu /
verbessert, Überträge, Kontostände, regelmässige Zahlungen) und Zahlungskontrolle (überfällig, Monatsende).
Nur erfundene Testdaten (Muster-IBANs, Muster-Namen). Das Datum ist fest auf den 20. Juni 2026 gestellt.
Aufruf: python3 tests/bankabgleich_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

# ---------- erfundene Kontoauszüge ----------
UBS_A = """Kontonummer:;0000 00000000.01A;
IBAN:;CH00 0000 0000 0000 0001 A;
Von:;2026-03-01;
Bis:;2026-06-18;
Anfangssaldo:;1000.00;
Schlusssaldo:;1350.00;
Bewertet in:;CHF;
Anzahl Transaktionen in diesem Zeitraum:;6;

Abschlussdatum;Abschlusszeit;Buchungsdatum;Valutadatum;Währung;Belastung;Gutschrift;Einzelbetrag;Saldo;Transaktions-Nr.;Beschreibung1;Beschreibung2;Beschreibung3;Fussnoten;
2026-03-30;;2026-03-30;2026-03-30;CHF;-100.00;;;900.00;1;Testperson Muster;Dauerauftrag;Zahlungsgrund: Sparen Testziel;;
2026-04-30;;2026-04-30;2026-04-30;CHF;-100.00;;;800.00;2;Testperson Muster;Dauerauftrag;Zahlungsgrund: Sparen Testziel;;
2026-05-30;;2026-05-30;2026-05-30;CHF;-100.00;;;700.00;3;Testperson Muster;Dauerauftrag;Zahlungsgrund: Sparen Testziel;;
2026-06-01;;2026-06-01;2026-06-01;CHF;;900.00;;1600.00;4;Testperson Muster;Gutschrift;Zahlungsgrund: Testmiete;;
2026-06-10;;2026-06-10;2026-06-10;CHF;-150.00;;;1450.00;5;Testwerk Energie AG;Belastung;Zahlungsgrund: Rechnung 123;;
2026-06-15;;2026-06-15;2026-06-15;CHF;-100.00;;;1350.00;6;Testperson Muster;Dauerauftrag;Zahlungsgrund: Sparen Testziel;;
"""
UBS_B = """IBAN:;CH00 0000 0000 0000 0002 B;
Schlusssaldo:;400.00;
Bewertet in:;CHF;

Abschlussdatum;Abschlusszeit;Buchungsdatum;Valutadatum;Währung;Belastung;Gutschrift;Einzelbetrag;Saldo;Transaktions-Nr.;Beschreibung1;Beschreibung2;Beschreibung3;Fussnoten;
2026-03-30;;2026-03-30;2026-03-30;CHF;;100.00;;100.00;7;Testperson Muster;Gutschrift;;;
2026-04-30;;2026-04-30;2026-04-30;CHF;;100.00;;200.00;8;Testperson Muster;Gutschrift;;;
2026-05-30;;2026-05-30;2026-05-30;CHF;;100.00;;300.00;9;Testperson Muster;Gutschrift;;;
2026-06-15;;2026-06-15;2026-06-15;CHF;;100.00;;400.00;10;Testperson Muster;Gutschrift;;;
"""
PF_KONTO = """Datum von:;2026-06-01
Datum bis:;2026-06-18
Konto:;CH0000000000000000003
Währung:;CHF

Datum;Bewegungstyp;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie
01.06.2026;Belastung;GIRO POST TESTHAUS MIETE;;-900.00;;Miete
02.06.2026;Belastung;LADUNG KREDITKARTENKONTO 0000;;-300.00;;Überträge
05.06.2026;Gutschrift;LOHN TESTFIRMA AG;5000.00;;;Lohn
08.06.2026;Belastung;KARTE TESTLADEN ZUERICH;;-42.50;;Lebensmittel
"""
PF_VISA = """Kartenkonto:;0000 0000 0000 0004
Karte:;XXXX XXXX XXXX 9876 PostFinance Visa Card

Rechnungsperiode;Buchungsdatum;Einkaufsdatum;Buchungsdetails;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie
06.2026;03.06.2026;02.06.2026;ONLINE LADUNG KARTENKONTO;300.00;;;Überträge
06.2026;06.06.2026;04.06.2026;Testkino Bern;;-25.00;;Freizeit
06.2026;09.06.2026;08.06.2026;Revolut**1111* Testort;;-50.00;;Überträge
"""
REV_CHF = """Art,Produkt,Datum des Beginns,Datum des Abschlusses,Beschreibung,Betrag,Gebühr,Währung,Status,Kontostand
Einzahlung,Aktuell,2026-06-08 10:00:00,2026-06-08 10:00:01,Einzahlung von *9876,50.00,0.00,CHF,ABGESCHLOSSEN,50.00
Kartenbezahlung,Aktuell,2026-06-10 12:00:00,2026-06-11 09:00:00,Testcafe,-4.50,0.00,CHF,ABGESCHLOSSEN,45.50
Kartenbezahlung,Aktuell,2026-06-12 12:00:00,,Testshop Storno,-20.00,0.00,CHF,STORNIERT,
Belastung,Aktuell,2026-06-14 08:00:00,2026-06-14 08:00:00,Abo-Gebühr,0.00,5.00,CHF,ABGESCHLOSSEN,40.50
Kartenbezahlung,Aktuell,2026-06-17 18:00:00,,Testkiosk,-3.00,0.00,CHF,AUSSTEHEND,
"""
REV_EUR = """Art,Produkt,Datum des Beginns,Datum des Abschlusses,Beschreibung,Betrag,Gebühr,Währung,Status,Kontostand
Kartenbezahlung,Aktuell,2026-06-05 12:00:00,2026-06-06 09:00:00,Testbistro Paris,-20.00,0.00,EUR,ABGESCHLOSSEN,30.00
Kartenbezahlung,Aktuell,2026-06-07 12:00:00,2026-06-08 09:00:00,Testmarkt Lyon,-10.00,0.00,EUR,ABGESCHLOSSEN,20.00
"""
FILES = {'ubs_a.csv': UBS_A, 'ubs_b.csv': UBS_B, 'pf_konto.csv': PF_KONTO, 'pf_visa.csv': PF_VISA, 'rev_chf.csv': REV_CHF, 'rev_eur.csv': REV_EUR}

SEED = r"""() => { D = blank(); const add = (id, name, x) => D.accounts.push(Object.assign({id, name, kind:'asset', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false}, x));
  add('hh', 'Testkonto Haus', {}); add('hs', 'Testkonto Sparziel', {grp:'sparen'}); add('kk', 'Testkarte', {kind:'debt', grp:'karte'}); add('rc', 'Revolut CHF', {}); add('re', 'Revolut EUR', {cur:'EUR'});
  let n = 0; const tx = (d, acc, sa, txt, c) => D.tx.push({id:'w' + (n++), d, c:c || '_offen', a:c === '_inc' ? sa : -sa, sa, n:txt, src:'wallet', imp:true, bacc:acc, acc:'pf'});
  // schon in der App (z. B. aus Wallet): teils einen Tag verschoben, Reise-EUR in CHF umgerechnet
  tx('2026-03-31', 'hh', -100, 'Giro · Testperson Muster'); tx('2026-04-30', 'hh', -100, 'Giro · Testperson Muster'); tx('2026-05-29', 'hh', -100, 'Giro · Testperson Muster');
  tx('2026-06-10', 'hh', -150, 'Giro · Testwerk Energie');
  tx('2026-06-08', 'pf', -42.5, 'Giro · Testladen');
  tx('2026-06-08', 'rc', 50.75, 'Revolut Aufladung', BK_TRANSFER);
  tx('2026-06-06', 're', -21.4, 'Giro · Testbistro Paris');
  D.fx = {manual:{EUR:1.07}};   // eigener Kurs (erfunden), damit der Test ohne Internet läuft
  calc(); render(); return true; }"""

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
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED); p.evaluate(CLOSE)

    # B1–B4: Formate erkennen
    r = p.evaluate("(fs)=>Object.fromEntries(Object.entries(fs).map(([n,t])=>{ const A = bxParse(n,t); return [n, A && {key:A.key, name:A.name, cur:A.cur, art:A.art, n:A.list.length, L:A.list.map(x=>({d:x.d, sa:x.sa, text:x.text, cat:x.cat, saldo:isFinite(x.saldo)?x.saldo:null, pend:x.pend||0}))}]; }))", FILES)
    u = r['ubs_a.csv']
    check('B1 UBS: Konto per IBAN, Text aus allen Beschreibungen, Saldo pro Buchung', u and u['key'] == 'id:CH000000000000000001A' and u['n'] == 6
          and 'Dauerauftrag' in u['L'][0]['text'] and 'Sparen Testziel' in u['L'][0]['text'] and u['L'][-1]['saldo'] == 1350, u and u['L'][0])
    pk = r['pf_konto.csv']
    check('B2 PostFinance Konto: IBAN, Bank-Kategorie übernommen', pk and pk['key'] == 'id:CH0000000000000000003' and [x['cat'] for x in pk['L']][:3] == ['Miete', 'Überträge', 'Lohn'], pk)
    pv = r['pf_visa.csv']
    check('B3 PostFinance Kreditkarte: Einkaufsdatum, Kartenendung, Art Kreditkarte', pv and pv['L'][1]['d'] == '2026-06-04' and '9876' in pv['name'] and pv['art'] == 'Kreditkarte', pv)
    rc, re_ = r['rev_chf.csv'], r['rev_eur.csv']
    check('B4 Revolut: Storno weggelassen, Gebühr abgezogen, ausstehend markiert, eigenes Konto je Währung',
          rc and rc['n'] == 4 and not any('Storno' in x['text'] for x in rc['L']) and any(x['sa'] == -5 for x in rc['L']) and rc['L'][-1]['pend'] == 1
          and rc['key'] == 'revolut:CHF' and re_['key'] == 'revolut:EUR' and re_['cur'] == 'EUR', (rc, re_ and re_['key']))

    # B5–B8: Überträge und regelmässige Zahlungen
    r = p.evaluate("(fs)=>{ const P = bxBuild(Object.entries(fs).map(([n,t])=>bxParse(n,t))); const g = (k, d, sa) => { const a = P.accs.find(a => a.key === k), x = a.list.find(x => x.d === d && x.sa === sa); return x && {tr:!!x.tr, cat:x.cat, gegen:x.gegen||''}; };"
                   " return {spA:g('id:CH000000000000000001A','2026-04-30',-100), spB:g('id:CH000000000000000002B','2026-04-30',100), mieteUbs:g('id:CH000000000000000001A','2026-06-01',900), mietePf:g('id:CH0000000000000000003','2026-06-01',-900),"
                   " ladPf:g('id:CH0000000000000000003','2026-06-02',-300), ladKk:g('id:0000000000000004-9876','2026-06-02',300), revKk:g('id:0000000000000004-9876','2026-06-08',-50), revIn:g('revolut:CHF','2026-06-08',50), lohn:g('id:CH0000000000000000003','2026-06-05',5000),"
                   " rec:P.rec.map(x=>({name:x.name, amount:x.amount, day:x.day, tr:x.tr, von:x.von})) }; }", FILES)
    check('B5 Dauerauftrag aufs Sparkonto: beide Seiten Übertrag, Gegenkonto gesetzt', r['spA']['tr'] and r['spB']['tr'] and 'B' in r['spA']['gegen'], r)
    check('B6 Miete: PostFinance-Seite bleibt «Miete», Gutschrift aufs Hauskonto wird Übertrag', not r['mietePf']['tr'] and r['mietePf']['cat'] == 'Miete' and r['mieteUbs']['tr'], r)
    check('B7 Kreditkarte laden und Revolut aufladen werden als Überträge gepaart', r['ladPf']['tr'] and r['ladKk']['tr'] and r['revKk']['tr'] and r['revIn']['tr'], r)
    check('B8 Lohn bleibt Einnahme; Dauerauftrag (3 Monate) wird als regelmässige Zahlung erkannt',
          not r['lohn']['tr'] and any(x['amount'] == 100 and x['tr'] and x['day'] == 30 for x in r['rec']), r)

    # B9–B13: ganzer Ablauf
    p.evaluate("(fs)=>bkImportFiles(Object.entries(fs).map(([n,t])=>new File([t],n)))", FILES); p.wait_for_timeout(1200)
    acc = p.evaluate("()=>[...document.querySelectorAll('#dlg select[id^=fia]')].map(s=>s.value)")
    check('B9 Konten werden selbst erkannt (gleiche Buchungen bzw. Name)', acc[:1] == ['hh'] and 'rc' in acc and 're' in acc, acc)
    # restliche Konten zuordnen (erstes Mal)
    p.evaluate("()=>{ const s=[...document.querySelectorAll('#dlg select[id^=fia]')]; const want={'id:CH000000000000000002B':'hs','id:CH0000000000000000003':'pf','id:0000000000000004-9876':'kk'};"
               " s.forEach((x,i)=>{ const k=S._bxP.accs[i].key; if(want[k]) x.value=want[k]; }); }")
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(1000)
    t = p.evaluate("()=>$('#dlg').innerText")
    import re as _re
    da = 0
    for line in t.split('\n'):
        m = _re.search(r'(\d+) schon da', line); v = _re.search(r'(\d+) verbessert', line)
        if m: da += int(m.group(1)) + (int(v.group(1)) if v else 0)
    check('B10 Vorschau: bereits vorhandene Buchungen werden erkannt (auch ± 1 Tag, Gebühr, Fremdwährung)', da == 7, (da, t[:900]))
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(1500)
    t = p.evaluate("()=>$('#dlg').open ? $('#dlg').innerText : ''")
    bal = p.evaluate("()=>({hh:D.bal.hh?.v, hs:D.bal.hs?.v, rc:D.bal.rc?.v, re:D.bal.re?.v, pf:D.bal.pf?.v})")
    check('B11 Kontostand aus der Datei (UBS, Revolut ohne ausstehende), PostFinance ohne Saldo bleibt',
          bal['hh'] == 1350 and bal['hs'] == 400 and bal['rc'] == 40.5 and bal['re'] == 20 and bal['pf'] is None, bal)
    check('B12 Abschluss zeigt Kontostände laut Datei', 'Kontostände' in t and 'laut Datei EUR 20.00' in t and 'Datei ohne Kontostand' in t, t[-700:])
    r = p.evaluate("()=>D.tx.filter(t=>t.bacc==='re' && t.src==='bank').map(t=>[t.n.slice(0,30), t.sa, t.oa, t.ocur])")
    check('B15 Fremdwährung: neue EUR-Buchung in CHF umgerechnet (10 EUR × 1.07 = 10.70), Originalbetrag bleibt', any('Testmarkt' in x[0] and x[1] == -10.7 and x[2] == -10 and x[3] == 'EUR' for x in r), r)
    check('B16 Abschluss nennt den Kurs', 'Fremdwährung in CHF umgerechnet' in t and '1 EUR = CHF 1.0700' in t, t[-500:])
    p.evaluate(CLOSE); n1 = p.evaluate("()=>D.tx.length")
    p.evaluate("(fs)=>bkImportFiles(Object.entries(fs).map(([n,t])=>new File([t],n)))", FILES); p.wait_for_timeout(1200)
    p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(1000)
    t = p.evaluate("()=>$('#dlg').innerText")
    check('B13 Gleiche Dateien nochmals: Konten gemerkt, nichts doppelt', '0 neue Buchungen' in t or 'Keine neuen' in t or ' 0 neu' in t, t[:600])
    p.evaluate(CLOSE); check('B13b Anzahl Buchungen unverändert', p.evaluate("()=>D.tx.length") == n1)
    # Wallet-Export läuft weiter über den bisherigen Weg
    p.evaluate("()=>bkImportFiles([new File(['account;category;currency;amount;ref_currency_amount;type;payment_type;payment_type_local;note;date\\nTestkonto Neu;Essen;CHF;-5.00;-5.00;Ausgaben;CASH;Bar;Test;2026-06-19T10:00:00'], 'wallet.csv')])"); p.wait_for_timeout(1200)
    check('B14 Wallet-Export weiterhin wie bisher (Konto-Frage)', p.evaluate("()=>$('#dlg').open && /Wallet-Konto/.test($('#dlg').innerText)"))
    p.evaluate(CLOSE)

    # Z1–Z5: Zahlungskontrolle
    p.evaluate("""()=>{ D.plans = [{id:'pz1', name:'Testversicherung', amount:80, freq:'M', day:12, start:'2026-01-12', cat:'versicherungen', match:'testversicherung', type:'out'},
        {id:'pz2', name:'Testabo', amount:15, freq:'M', day:28, start:'2026-01-28', cat:'abos', match:'testabo', type:'out'},
        {id:'pz3', name:'Testenergie', amount:150, freq:'M', day:10, start:'2026-01-10', cat:'', match:'testwerk', type:'out'}];
      D.bills = [{id:'bz1', creditor:'Testgarage', amount:240, due:'2026-06-18', status:'offen'}, {id:'bz2', creditor:'Testzahnarzt', amount:90, due:'2026-07-15', status:'offen'}];
      D.settings.notifyDetail = true; calc(); }""")
    L = p.evaluate("()=>zkItems().map(x=>x.n+'|'+x.over)")
    check('Z1 Überfällig: Versicherung (12.) und Rechnung (18.); Abo (28.) ausstehend; Energie schon bezahlt; Juli-Rechnung nicht dabei',
          L == ['Testversicherung|true', 'Testgarage|true', 'Testabo|false'], L)
    p.evaluate("()=>{ S.view='start'; S.stab='konten'; render(); }"); p.wait_for_timeout(300)
    t = p.evaluate("()=>$('#zkcard')?.innerText || ''")
    check('Z2 Karte auf der Startseite mit überfälligen Zahlungen, Summe richtig (80 + 240 + 15 = 335)', '2 überfällig' in t and 'Testgarage' in t and 'fällig seit' in t and 'CHF 335.00' in t, t)
    N = p.evaluate("()=>notifyItems().filter(x=>x.id>=1950).map(x=>[new Date(x.at).toISOString().slice(0,10), x.title, x.text])")
    check('Z3 Mitteilung: Abo noch nicht bezahlt (2 Tage nach Datum) und Übersicht 3 Tage vor Monatsende',
          any(x[1] == 'Noch nicht bezahlt' and 'Testabo' in x[2] and x[0] == '2026-06-30' for x in N) and any(x[1] == 'Bis Monatsende noch offen' and x[0] == '2026-06-27' and '3 Zahlungen, zusammen CHF 335.00' in x[2] for x in N), N)
    N2 = p.evaluate("()=>{ D.settings.notifyDetail = false; const r = notifyItems().filter(x=>x.id>=1950).map(x=>x.title+' '+x.text); D.settings.notifyDetail = true; return r; }")
    check('Z4 Ohne «Namen und Beträge zeigen» keine Namen in der Mitteilung', N2 and all('Test' not in x and 'CHF' not in x for x in N2), N2)
    p.evaluate("()=>{ D.tx.push({id:'zz1', d:'2026-06-17', c:'versicherungen', a:80, sa:-80, n:'Testversicherung AG', acc:'pf'}); D.bills.find(b=>b.id==='bz1').status='bezahlt'; calc(); render(); }")
    L = p.evaluate("()=>zkItems().map(x=>x.n)")
    check('Z5 Nach der Zahlung verschwindet der Eintrag von selbst', L == ['Testabo'], L)

    check('Keine JavaScript-Fehler', not errs, errs[:3])
    b.close()

print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
