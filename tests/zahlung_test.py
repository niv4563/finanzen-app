#!/usr/bin/env python3
"""Eigener Reiter «Rechnungen & Zahlungen» (2.17.0). Nur erfundene Testdaten. Aufruf: python3 tests/zahlung_test.py www [Bild]"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve(); shot = sys.argv[2] if len(sys.argv) > 2 else ''
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class TS(socketserver.ThreadingTCPServer): daemon_threads = True
srv = TS(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:700])
T = datetime.date(2026, 12, 23); D8 = lambda n: (T - datetime.timedelta(days=n)).strftime('%d.%m.%Y')
def pf(z, iban='CH5604835012345678009'): return ('\ufeffDatum von:;="01.01.2023"\r\nDatum bis:;="23.12.2026"\r\nKategorie:;="Alle"\r\nKonto:;="' + iban + '"\r\nWährung:;="CHF"\r\n\r\nDatum;Bewegungstyp;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie\r\n\r\n' + '\r\n'.join(f'{D8(n)};Buchung;"{t}";{v if v > 0 else ""};{v if v < 0 else ""};;{k}' for n, t, v, k in z) + '\r\n\r\nDisclaimer:\r\nTest\r\n').encode()
K = 'KAUF/DIENSTLEISTUNG VOM 01.12.2026 KARTEN NR. XXXX1234 '
ZEILEN = [(1, K + 'COOP MUSTERORT', -21.35, 'Einkaufen // Supermärkte'), (2, K + 'MIGROS MUSTERORT', -13.25, 'Einkaufen // Supermärkte'), (2, 'TWINT KAUF PARKINGPAY-TWINT', -1.2, 'Mobilität // Privater Verkehr'), (3, 'GUTSCHRIFT AUFTRAGGEBER: MUSTERFIRMA AG MITTEILUNGEN: SALARZAHLUNG', 5000, 'Sonstige Einnahmen'), (3, 'LASTSCHRIFT CSS KRANKEN-VERSICHERUNG', -300.4, 'Finanzen // Versicherungen'), (4, K + 'PRAXIS DR MUSTER', -80, 'Leben // Gesundheit'), (5, K + 'SBB MOBILE', -4.3, 'Mobilität // Öffentlicher Verkehr'), (6, K + 'COOP MUSTERORT', -9.9, 'Einkaufen // Supermärkte'), (7, K + 'RESTAURANT LINDE', -32, 'Freizeit // Gastronomie'), (8, 'LASTSCHRIFT UNBEKANNT', -66.6, 'Sonstige Ausgaben')]
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': 1300, 'height': 900}, service_workers='block'); c.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort()); p = c.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e.stack or e)[:400])); p.clock.install(time=datetime.datetime(2026, 12, 23, 10, 0)); p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(900)
    SEED = """()=>{ D=blank(); (D.flags??={}).cls1=true; S.abLater=true; D.settings.acAuto=false; S.auZk=''; const A=(id,name,grp,o={})=>D.accounts.push({id,name,kind:grp==='karte'?'debt':'asset',grp,cur:'CHF',rate:0,startYm:'2025-01',start:0,out:0,outM:{},abos:false,liquid:true,...o}); A('all','Alltag Topf','alltag'); A('spa','Sparschwein','sparen'); A('rev','Reisekarte','alltag');
      const cat=n=>{ let c=D.cats.find(c=>c.name===n); if(!c){ c={id:'k'+bkNorm(n).replace(/ /g,''),name:n,group:'freizeit',freq:'m',topf:false,accum:false}; D.cats.push(c); } return c.id; }; const lm=cat('Lebensmittel'), pk=cat('Parken'), rs=cat('Restaurant'); cat('Einkaufen'); cat('Krankenversicherung'); cat('Gesundheitsversorgung, Arzt'); cat('Öffentliche Verkehrsmittel');
      const W=(id,bacc,d,sa,n,c)=>D.tx.push({id,d,c,a:c==='_inc'?sa:-sa,sa,n,imp:true,src:'wallet',wid:id,bacc,acc:'pf'}); let i=0; for(let n=40;n<400;n+=6){ W('w'+i++,'all',dAdd(todayIso(),-n),-(10+i%30),n%4?'Coop Musterort':'Migros Musterort',lm); if(n%5===0) W('w'+i++,'all',dAdd(todayIso(),-n),-2,'Parkingpay',pk); if(n%3===0) W('w'+i++,'rev',dAdd(todayIso(),-n),-20,'Tapas Lissabon',rs); } for(let m=1;m<12;m++) W('l'+m,'all',dAdd(todayIso(),-m*30-10),5000,'Musterfirma AG Lohn','_inc'); calc(); save(); S.view='start'; render(); }"""
    H = lambda: p.evaluate("()=>{ const g=document.querySelector('#dlg'); return g.open&&!g.classList.contains('auhid')?document.querySelector('#dlgbody h3')?.textContent||'':''; }"); zu = lambda: p.evaluate("()=>{ const g=document.querySelector('#dlg'); if(g.open) g.close(); }")
    def laden(*F, bis=('Import fertig', 'Zu welchem Konto')):
        zu(); p.wait_for_timeout(450); p.evaluate("()=>{ S.view='start'; render(); }"); p.wait_for_timeout(100)
        with p.expect_file_chooser() as fc: p.locator('[data-act=bkimport]:visible').first.click()
        fc.value.set_files(files=[{'name': f'export{i}.csv', 'mimeType': 'text/csv', 'buffer': x} for i, x in enumerate(F)]); weg = []
        for _ in range(120):
            h = H()
            if h and (not weg or weg[-1] != h): weg.append(h)
            if any(z in h for z in bis): break
            p.wait_for_timeout(50)
        p.wait_for_timeout(300); return [w for w in weg if 'gelesen' not in w]
    los = lambda v: (p.evaluate("v=>{ const g=document.querySelector('#dlg'); if(g.open) g.close(); S.view=v; render(); }", v), p.wait_for_timeout(200))
    p.evaluate(SEED); zu(); p.evaluate("""()=>{ const h=todayIso(); D.tx=[]; D.plans=[]; D.yearly=[]; D.abos=[]; const B=(id,n,a,due,status='offen')=>({id,creditor:n,amount:a,due,status,created:dAdd(h,-3),cat:D.cats[0].id});
      D.bills=[B('b1','Elektro Muster',120.5,dAdd(h,-2)),B('b2','Zahnarzt Muster',300,dAdd(h,5)),B('b3','Garage Muster',450,dAdd(h,20)),B('b4','Schon Bezahlt',99,dAdd(h,3),'bezahlt'),B('b5','Weit Weg',700,dAdd(h,200))];
      D.plans.push({id:'p1',name:'Miete Muster',type:'out',amount:1500,day:+dAdd(h,6).slice(8),from:TODAY,freq:'M',acc:'pf',cat:D.cats.find(c=>c.name==='Miete')?.id||D.cats[0].id},{id:'p2',name:'Lohn Muster',type:'in',amount:5000,day:+dAdd(h,2).slice(8),from:TODAY,freq:'M',acc:'pf'}); calc(); save(); }""")
    los('kommend'); t = p.inner_text('#main'); N = lambda: p.evaluate("()=>[...document.querySelectorAll('.zhg .zhm b')].map(e=>e.textContent)")
    check('Z1 Eigener Eintrag im Menü und richtiger Titel', p.inner_text('header h1') == 'Rechnungen & Zahlungen' and 'Rechnungen & Zahlungen' in p.inner_text('nav'), p.inner_text('header h1'))
    check('Z2 Reiter: Alle, Rechnungen, Regelmässig, Abos, Jahreskosten', all(x in p.inner_text('.hubtabs') for x in ['Alle', 'Rechnungen', 'Regelmässig', 'Abos', 'Jahreskosten']), p.inner_text('.hubtabs'))
    n = N(); check('Z3 Offene Rechnungen und Miete da, bezahlte und ferne nicht', {'Elektro Muster', 'Zahnarzt Muster', 'Garage Muster', 'Miete Muster'} <= set(n) and 'Schon Bezahlt' not in n and 'Weit Weg' not in n, n)
    check('Z4 Jede Rechnung genau einmal', all(n.count(x) == 1 for x in ['Elektro Muster', 'Zahnarzt Muster', 'Garage Muster']), n)
    d = p.evaluate("()=>zhListe(90).map(x=>x.d)"); check('Z5 Nach Fälligkeit geordnet', d == sorted(d), d)
    k = p.evaluate("()=>[...document.querySelectorAll('.zhk b')].map(e=>e.textContent)"); check('Z6 Summen stimmen, Lohn zählt nicht als Zahlung', '120.50' in k[0] and "1'800.00" in k[1].replace('’', "'") and "2'250.00" in k[2].replace('’', "'"), k)
    if shot: p.screenshot(path=shot + '1.png')
    p.click('[data-act=zhjahr]'); p.wait_for_timeout(200); check('Z7 Ganzes Jahr zeigt auch die ferne Rechnung', 'Weit Weg' in N(), N()); p.click('[data-act=zhjahr]'); p.wait_for_timeout(150)
    v = p.evaluate("()=>JSON.stringify(D.accounts.map(a=>accValRaw(a)))"); p.click('.zh:has-text("Zahnarzt") [data-act=zhbez]'); p.wait_for_timeout(300); t = p.inner_text('#main')
    check('Z8 «Bezahlt»: wartet auf die Bank, keine erfundene Buchung', 'wartet auf die Bank' in t and p.evaluate("()=>D.bills.find(b=>b.id==='b2').status") == 'angewiesen' and p.evaluate("()=>D.tx.length") == 0 and v == p.evaluate("()=>JSON.stringify(D.accounts.map(a=>accValRaw(a)))"), t[:300])
    p.click('[data-act=zhoffen]'); p.wait_for_timeout(200); check('Z9 «Doch offen» macht es rückgängig', p.evaluate("()=>D.bills.find(b=>b.id==='b2').status") == 'offen')
    p.click('.zh:has-text("Garage") .zhh'); p.wait_for_timeout(300); check('Z10 Antippen öffnet die Rechnung', p.evaluate("()=>document.querySelector('#dlg').open") and p.evaluate("()=>[...document.querySelectorAll('#dlg input')].some(i=>i.value.includes('Garage Muster'))")); zu()
    p.click('.zh:has-text("Miete Muster") .zhh'); p.wait_for_timeout(300); check('Z11 Antippen öffnet die regelmässige Zahlung', p.evaluate("()=>document.querySelector('#dlg').open") and p.evaluate("()=>[...document.querySelectorAll('#dlg input')].some(i=>i.value.includes('Miete Muster'))")); zu()
    p.click('[data-act=billnew]'); p.wait_for_timeout(300); check('Z12 + Rechnung öffnet die Erfassung', p.evaluate("()=>document.querySelector('#dlg').open")); zu()
    p.evaluate("()=>{ D.bills=[]; D.plans=[]; calc(); }"); los('kommend'); check('Z13 Leer: verständlicher Hinweis', 'Nichts offen' in p.inner_text('#main'))
    p.set_viewport_size({'width': 390, 'height': 844}); los('kommend'); check('Z14 Handy: kurzer Titel, nichts ragt hinaus', p.inner_text('header h1') == 'Zahlungen' and p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1"), p.inner_text('header h1'))
    if shot: p.screenshot(path=shot + '2.png')
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
