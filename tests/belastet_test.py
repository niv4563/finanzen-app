#!/usr/bin/env python3
"""Belastet heisst belastet (2.13.1): neue Buchungen am Tag des eingetragenen Stands. Nur erfundene Testdaten. Aufruf: python3 tests/belastet_test.py www [Bild]"""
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
    V = lambda: round(p.evaluate("()=>accValRaw(D.accounts.find(a=>a.id==='all'))"), 2); da = lambda: p.locator('.kbx').count(); LAD = lambda n, v, t='LADEN NEU': (n, t, v, 'Einkaufen // Supermärkte')
    def uhr(h, m=0): p.clock.set_fixed_time(datetime.datetime(2026, 12, 23, h, m))
    def dateizeit(h, m=0): p.evaluate("(t)=>{ window.DZ=t; if(window.dzAn) return; window.dzAn=1; Object.defineProperty(File.prototype,'lastModified',{get(){ return window.DZ; }}); }", int(datetime.datetime(2026, 12, 23, h, m).timestamp() * 1000))
    stand = lambda v: p.evaluate("(v)=>{ ksApply('all',v,todayIso()); calc(); save(); }", v)
    # Alltag: am Morgen Stand und Datei, am Abend eine neue Belastung
    p.evaluate(SEED); uhr(8); stand(5000); dateizeit(8, 5); laden(pf(ZEILEN)); check('N1 Datei von kurz nach dem Eintrag: Stand bleibt, keine Frage', V() == 5000 and da() == 0, (V(), da()))
    if shot: p.screenshot(path=shot + '1.png')
    check('N2 Alle Zeilen der Datei sind da', p.evaluate("()=>D.tx.filter(t=>t.fi).length") == len(ZEILEN))
    uhr(19); dateizeit(19); Z2 = ZEILEN + [LAD(0, -500)]; laden(pf(Z2)); check('N3 Am Abend belastet: Kontostand sinkt von selbst, keine Frage', V() == 4500 and da() == 0, (V(), da()))
    m = p.evaluate("()=>{ const M=stMap(new Set(['all'])), t=D.tx.find(t=>t.sa===-500); return M.get(t.id+'|all').v; }"); check('N4 Die Zeile zeigt denselben neuen Kontostand', m == 4500, m)
    laden(pf(Z2)); check('N5 Gleiche Datei nochmals: nichts doppelt abgezogen', V() == 4500)
    laden(pf(Z2 + [LAD(2, -40, 'NACHGEREICHT')])); check('N6 Von der Bank nachgereicht, älteres Datum: zählt', V() == 4460 and da() == 0, (V(), da()))
    p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); }"); check('N7 Speichern und Laden: gleich', V() == 4460)
    # Zwei Dateien desselben Kontos: zuerst die ältere, dann die neuere
    zu(); p.evaluate(SEED); p.evaluate("()=>{ (D.accMap??={})['id:CH5604835012345678009']='all'; }"); uhr(8); stand(5000); dateizeit(8, 5); alt = pf([LAD(20 + n, -3 - n, f'ALT {n}') for n in range(6)]).replace(b'23.12.2026"', D8(18).encode() + b'"'); laden(alt); laden(pf([LAD(5 + n, -30 - n, f'JUNG {n}') for n in range(6)])); check('N8 Zuerst ältere, dann neuere Datei: Stand bleibt', V() == 5000, V())
    laden(pf([LAD(5 + n, -30 - n, f'JUNG {n}') for n in range(6)] + [LAD(6, -9, 'WIRKLICH NEU')])); check('N9 Danach nachgereichte Buchung zählt trotzdem', V() == 4991, V())
    # Unklar: Stand am Morgen, erste Datei erst am Abend
    zu(); p.evaluate(SEED); p.evaluate("()=>{ (D.accMap??={})['id:CH5604835012345678009']='all'; }"); uhr(8); stand(5000); uhr(19); dateizeit(19); laden(pf([LAD(0, -500), LAD(9, -7, 'LANGE HER')])); t = p.inner_text('#dlg .kbx'); check('U1 Unklar: beide Beträge stehen da', "5'000.00" in t and "4'500.00" in t, t); zu(); p.wait_for_timeout(450)
    p.evaluate("()=>{ S.view='start'; render(); }"); check('U2 Weggeklickt: Hinweis bleibt auf der Startseite', p.locator('#kboffen .kbx').count() == 1)
    if shot: p.screenshot(path=shot + '2.png')
    p.click('#kboffen [data-act=isacount]'); p.wait_for_timeout(200); check('U3 «noch nicht enthalten»: abgezogen, alte Buchung bleibt enthalten, Hinweis weg', V() == 4500 and p.locator('#kboffen').count() == 0, V())
    zu(); p.evaluate(SEED); p.evaluate("()=>{ (D.accMap??={})['id:CH5604835012345678009']='all'; }"); uhr(8); stand(5000); uhr(19); dateizeit(19); laden(pf([LAD(0, -500)])); p.click('#dlg [data-act=kbja]'); p.wait_for_timeout(150); check('U5 «schon enthalten»: Stand bleibt, Frage weg', V() == 5000 and p.evaluate("()=>kbList().length") == 0, V())
    uhr(20); dateizeit(20); laden(pf([LAD(0, -500), LAD(0, -60, 'ABENDS')])); check('U6 Danach zählt Neues von selbst', V() == 4940 and da() == 0, (V(), da())); p.evaluate("()=>{ D.bal.all.ids=D.bal.all.ids.filter(i=>D.tx.find(t=>t.id===i)?.sa!==-500); }")
    p.evaluate("()=>{ D.bal.all.offen={ids:D.tx.filter(t=>t.sa===-500).map(t=>t.id)}; render(); }"); check('U4 Bereits gezählt: keine zweite Frage', p.evaluate("()=>kbList().length") == 0)
    # Datei stammt von vor dem Eintrag: kein Beleg
    zu(); p.evaluate(SEED); p.evaluate("()=>{ (D.accMap??={})['id:CH5604835012345678009']='all'; }"); uhr(12); stand(5000); dateizeit(9); laden(pf(ZEILEN)); check('B1 Alte Datei gilt nicht als Beleg', p.evaluate("()=>!D.bal.all.seen")); dateizeit(13); laden(pf(Z2)); check('B2 … darum wird bei der nächsten gefragt statt geraten', V() == 5000 and da() >= 1)
    # Bereits falsch gezählt (vor 2.13.1)
    zu(); p.evaluate(SEED); p.evaluate("()=>{ (D.accMap??={})['id:CH5604835012345678009']='all'; }"); uhr(8); stand(5000); p.evaluate("()=>{ D.tx.push({id:'alt1',d:todayIso(),c:'_offen',a:30,sa:-30,n:'Laden',imp:true,fi:1,src:'bank',bacc:'all',acc:'pf'}); D.bal.all.ids.push('alt1'); delete D.settings.kbAlt; calc(); S.view='start'; render(); }"); check('R1 Früher still verschluckte Belastung wird einmal nachgefragt', p.locator('#kboffen').count() == 1); p.click('#kboffen [data-act=isacount]'); p.wait_for_timeout(150); check('R2 … und dann abgezogen', V() == 4970, V())
    # --- Datum und Uhrzeit
    ok = lambda: (p.click('#dlg [data-dlg=ok]'), p.wait_for_timeout(250)); H0 = """()=>{ const h=(id,d,tm,v)=>D.tx.push({id,d,...(tm?{tm}:{}),c:'_offen',a:-v,sa:v,n:id,imp:true,fi:1,src:'bank',bacc:'all',acc:'pf'}); h('frueh',todayIso(),'08:15:00',-10); h('spaet',todayIso(),'17:30:00',-25); h('gest1',dAdd(todayIso(),-1),'09:00:00',-3); h('gest2',dAdd(todayIso(),-1),'20:00:00',-4); calc(); S.view='start'; render(); }"""
    def neu(v, d, z, ohne=False):
        zu(); p.wait_for_timeout(450); p.evaluate(SEED); p.evaluate("()=>{ (D.accMap??={})['id:CH5604835012345678009']='all'; }"); p.evaluate(H0); uhr(19)
        if ohne: p.evaluate("()=>{ D.tx.push({id:'ohne',d:todayIso(),c:'_offen',a:40,sa:-40,n:'ohne',imp:true,fi:1,src:'bank',bacc:'all',acc:'pf'}); calc(); }")
        p.evaluate("()=>balDialog('all')"); p.wait_for_timeout(150); p.fill('#bv2', v)
        if d: p.fill('#bd2', d); p.dispatch_event('#bd2', 'change')
        if z: p.fill('#bz2', z); p.dispatch_event('#bz2', 'change')
    neu('5000', '', ''); 
    if shot: p.screenshot(path=shot + '3.png')
    ok(); check('T1 Stand jetzt: gilt genau', V() == 5000, V()); neu('5000', '', '12:00'); ok(); check('T2 Stand heute 12:00: nur die Buchung von 17:30 zählt', V() == 4975, V())
    neu('5000', '2026-12-22', ''); check('T3 Früherer Tag: Vorschlag Tagesende', p.input_value('#bz2') == '23:59'); ok(); check('T4 Stand gestern Tagesende: beide Buchungen von heute zählen', V() == 4965, V())
    neu('5000', '2026-12-22', '12:00'); ok(); check('T5 Stand gestern 12:00: auch die von gestern 20:00 zählt', V() == 4961, V())
    m = p.evaluate("()=>{ const M=stMap(new Set(['all'])); return ['spaet','frueh','gest2','gest1'].map(i=>M.get(i+'|all').v); }"); check('T6 Jede Zeile zeigt den passenden Stand', m == [4961, 4986, 4996, 5000], m)
    neu('5000', '', '23:30'); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(100); check('T7 Zeit in der Zukunft: geht nicht', p.evaluate("()=>document.querySelector('#dlg').open&&!D.bal?.all"))
    neu('5000', '', '12:00', True); ok(); check('T8 Buchung ohne Uhrzeit: Nachfrage statt Raten', V() == 4975 and p.locator('#kboffen .kbx').count() == 1, V()); p.click('#kboffen [data-act=isacount]'); p.wait_for_timeout(150); check('T9 … und richtig abgezogen', V() == 4935, V())
    p.evaluate("()=>balDialog('all')"); check('T10 Zeigt, wann zuletzt eingetragen', '12:00' in p.inner_text('#bzalt'), p.inner_text('#bzalt')); zu()
    neu('5000', '2026-12-22', '12:00'); ok(); dateizeit(19); laden(pf([LAD(1, -100)])); check('T11 Datei danach, Buchung vom selben Tag ohne Uhrzeit: Nachfrage', V() == 4961 and p.locator('#dlg .kbx').count() == 1, V()); p.click('#dlg [data-act=isacount]'); p.wait_for_timeout(150); check('T12 … zählt nach der Antwort', V() == 4861, V())
    r = p.evaluate("""()=>{ const W=[['2026-12-23','18:00:00',-7],['2026-12-23','08:00:00',-8],['2026-12-22','10:00:00',-9]].map(([d,tm,sa],i)=>({d,tm,sa,cur:'CHF',oa:null,acc:'Topf',wcat:'',text:'x'+i,f:{},tags:[],tr:false,id:'w'+i})); const R=nsRun(W,{Topf:'all'},[{id:'all',v:900}],{cats:[],sd:'2026-12-23',sz:'12:00'}); return [R.ok,accValRaw(D.accounts.find(a=>a.id==='all'))]; }"""); check('T13 Neustart mit Uhrzeit: nur Späteres zählt', r == [True, 893], r)
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
