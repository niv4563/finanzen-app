#!/usr/bin/env python3
"""Geplantes als erledigt markieren, Voraussage pro Konto (2.20.0). Nur erfundene Testdaten. Aufruf: python3 tests/erledigt_test.py www [Bild]"""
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
    los = lambda v: (p.evaluate("v=>{ const g=document.querySelector('#dlg'); if(g.open) g.close(); S.view=v; render(); }", v), p.wait_for_timeout(250)); NA = lambda: p.evaluate("()=>[...document.querySelectorAll('.zhg .zhm b')].map(e=>e.textContent)")
    B0 = """()=>{ const h=todayIso(), d=n=>dAdd(h,n); D.tx=[]; D.plans=[]; D.bills=[]; D.yearly=[]; D.abos=[]; delete D.erl; ksApply('pf',3000,h,'10:00'); ksApply('spa',9000,h,'10:00'); ksApply('all',500,h,'10:00'); const P=(id,n,type,v,k,o={})=>D.plans.push({id,name:n,type,amount:v,day:+d(k).slice(8),start:d(k),freq:'M',acc:'pf',cat:'',...o});
      P('p1','Miete Muster','out',1500,2); P('p2','Lohn Muster','in',5000,3); P('p3','Sparen Muster','tr',400,4,{to:'spa'}); P('p4','Kinderkonto Muster','out',800,5,{acc:'all'}); calc(); save(); try{TEMPO.memo.clear();}catch(e){} }"""
    VS = lambda i: p.evaluate("i=>{ const R=vsKontoLauf(D.accounts.find(a=>a.id===i),vsPosten()); return {start:R.start,low:R.low.v,first:R.first?.d||'',L:R.L.map(x=>[x.n,x.d,x.v,x.s])}; }", i)
    p.evaluate(SEED); zu(); p.evaluate(B0); r = VS('pf'); n = [x[0] for x in r['L']]
    check('V1 Jede Zahlung nur auf ihrem Konto', 'Kinderkonto Muster' not in n and 'Miete Muster' in n and [x[0] for x in VS('all')['L']][0] == 'Kinderkonto Muster', (n, VS('all')))
    check('V2 Lohn zählt als Eingang', any(x[0] == 'Lohn Muster' and x[2] == 5000 for x in r['L']), r['L']); check('V3 Übertrag: weg vom einen, dazu beim anderen', any(x[0] == 'Sparen Muster' and x[2] == -400 for x in r['L']) and any(x[0] == 'Sparen Muster' and x[2] == 400 for x in VS('spa')['L']))
    s = r['start']; ok = True; lo = s
    for x in r['L']: s = round(s + x[2], 2); ok = ok and s == x[3]
    check('V4 Zwischenstände gehen auf den Rappen auf', ok and r['start'] == 3000, r); check('V5 Tiefster Stand stimmt', r['low'] == 1500, r); check('V6 Keine falsche Warnung fürs Hauptkonto', 'pf' not in p.evaluate("()=>igMinus().map(x=>x.a.id)"))
    # Ein Posten mit falschem Betrag
    p.evaluate("()=>{ const d=dAdd(todayIso(),1); D.plans.push({id:'px',name:'Falscher Betrag Muster',type:'out',amount:49000,day:+d.slice(8),start:d,freq:'M',acc:'pf',cat:''}); calc(); save(); }"); los('start'); check('V7 Warnung mit Knopf «So gerechnet»', p.locator('[data-act=vsauf]').count() >= 1, p.inner_text('#main')[:300]); p.locator('[data-act=vsauf][data-id=pf]').first.click(); p.wait_for_timeout(300); t = p.inner_text('#dlgbody')
    check('V8 Rechenweg: Stand, Posten, tiefster Stand', all(x in t for x in ['Stand heute', "3'000.00", 'Miete Muster', 'Tiefster Stand']), t); check('V9 Ungewöhnlich hoher Betrag wird genannt', p.locator('#vsgross').count() == 1 and 'Falscher Betrag Muster' in p.inner_text('#vsgross'))
    if shot: p.screenshot(path=shot + '1.png')
    v0 = p.evaluate("()=>JSON.stringify(D.accounts.map(a=>accValRaw(a)))"); p.locator('.vsz:has-text("Falscher Betrag") [data-act=erlja]').first.click(); p.wait_for_timeout(500); t = p.inner_text('#dlgbody')
    check('E1 Erledigt: Posten verschwindet sofort aus der Rechnung', p.evaluate("()=>vsPosten().filter(x=>x.plan==='px'&&x.d<dAdd(todayIso(),10)).length") == 0, t); check('E2 Kontostand und Buchungen unverändert', v0 == p.evaluate("()=>JSON.stringify(D.accounts.map(a=>accValRaw(a)))") and p.evaluate("()=>D.tx.length") == 0); p.evaluate("()=>{ D.plans=D.plans.filter(p=>p.id!=='px'); D.erl=[]; calc(); save(); }")
    # Im Reiter
    los('kommend'); check('E3 Jede geplante Zahlung hat «Erledigt»', p.locator('.zh:has-text("Miete Muster") [data-act=erlja]').count() >= 1); a = NA().count('Miete Muster'); p.locator('.zh:has-text("Miete Muster") [data-act=erlja]').first.click(); p.wait_for_timeout(300); check('E4 Taucht nicht mehr auf, die nächste Fälligkeit bleibt', NA().count('Miete Muster') == a - 1 and a >= 2, (a, NA()))
    check('E5 Auch in Kalender und Tagesrechnung weg', p.evaluate("()=>!planOcc(todayIso(),dAdd(todayIso(),10)).some(x=>x.plan==='p1') && !upcoming(10).some(x=>x.plan==='p1')")); p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); save(); }"); los('kommend'); check('E6 Bleibt nach dem Laden erledigt', NA().count('Miete Muster') == a - 1)
    if shot: p.screenshot(path=shot + '2.png')
    p.click('#erlliste summary'); p.click('#erlliste [data-act=erlauf]'); p.wait_for_timeout(300); check('E7 «Doch offen» holt sie zurück', NA().count('Miete Muster') == a)
    p.locator('.zh:has-text("Miete Muster") [data-act=erlja]').first.click(); p.wait_for_timeout(250); p.locator('#erlliste').evaluate("e=>e.open=true"); p.click('[data-act=erlnie]'); p.wait_for_timeout(250); check('E7b «Nie mehr zeigen»: auch spätere Monate weg', 'Miete Muster' not in NA() and p.evaluate("()=>!planOcc(todayIso(),dAdd(todayIso(),200)).some(x=>x.plan==='p1')"), NA()); p.evaluate("()=>{ D.erl=[]; save(); vsDialog('pf'); }"); p.wait_for_timeout(200); p.locator('.vsn').first.click(); p.wait_for_timeout(300); check('E7c Posten antippen öffnet die Zahlung zum Ändern', p.locator('#dlg #pn').count() == 1)
    p.evaluate("()=>{ const h=todayIso(); D.bills=[{id:'b1',creditor:'Zahnarzt Muster',amount:300,due:dAdd(h,5),status:'offen',cat:D.cats[0].id}]; calc(); save(); }"); los('kommend'); p.click('[data-act=zhbez]'); p.wait_for_timeout(250); p.click('[data-act=erlbill]'); p.wait_for_timeout(250); check('E8 Rechnung: bezahlt, dann erledigt und weg', 'Zahnarzt Muster' not in NA() and p.evaluate("()=>D.bills[0].status") == 'bezahlt' and p.evaluate("()=>D.tx.length") == 0)
    # Erkannte Zahlung (Schätzung) unter anderem Namen
    p.evaluate("()=>{ D.plans=[]; D.bills=[]; D.erl=[]; const h=todayIso(); for(let i=1;i<=6;i++) D.tx.push({id:'r'+i,d:dAdd(h,-30*i+3),c:'_offen',a:89,sa:-89,n:'Fitness Muster AG',imp:true,src:'bank',bacc:'pf',acc:'pf'}); calc(); save(); }"); r = VS('pf'); n1 = sum(1 for x in r['L'] if x[2] == -89 and x[1] < '2027-01-05'); check('E9 Erkannte Zahlung steht genau einmal pro Monat drin', n1 == 1, r['L'])
    x = next(x for x in r['L'] if x[2] == -89); p.evaluate("x=>{ erlSetz({n:x[0],d:x[1],v:89}); erlNeu(''); }", x); r = VS('pf'); check('E10 … und ist nach «Erledigt» auch unter anderem Namen weg', not [q for q in r['L'] if q[2] == -89 and q[1] < '2027-01-05'], r['L'])
    # Zwei Geräte
    m = p.evaluate("()=>{ const c=o=>JSON.parse(JSON.stringify(o)), a=c(D), b=c(D), E=(u,n)=>({u,n,t:n,id:'',d:todayIso(),v:1,tol:10,at:''}); a.erl=[E('1','a')]; b.erl=[E('2','b')]; a.savedAt='2026-12-23T10:00'; b.savedAt='2026-12-23T11:00'; const o=mergeData(a,b); b.erlAuf=['1']; return [o.erl.length, mergeData(a,b).erl.length]; }"); check('E11 Handy und PC: beide Erledigt-Listen bleiben, «Doch offen» gewinnt', m == [2, 1], m)
    p.set_viewport_size({'width': 390, 'height': 844}); p.evaluate(B0); p.evaluate("()=>{ D.plans[0].amount=9000; calc(); save(); }"); los('kommend'); check('H1 Handy: Liste ragt nicht hinaus', p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1")); p.evaluate("()=>vsDialog('pf')"); p.wait_for_timeout(300); check('H2 Handy: Rechenweg ragt nicht hinaus', p.evaluate("()=>{ const g=document.querySelector('#dlgbody'); return g.scrollWidth<=g.clientWidth+1; }"))
    if shot: p.screenshot(path=shot + '3.png')
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
