#!/usr/bin/env python3
"""Übertrag passt immer beide Konten an, auch ausgeblendete (2.19.0). Nur erfundene Testdaten. Aufruf: python3 tests/beidekonten_test.py www"""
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
    U = datetime.datetime; uhr = lambda t: p.clock.set_fixed_time(t); IB = 'CH9300762011623852957'
    ST = lambda: p.evaluate("()=>Object.fromEntries(D.accounts.map(a=>[a.id,Math.round(accValRaw(a)*100)/100]))"); KBL = lambda: p.evaluate("()=>kbList().map(x=>x.id).sort()"); AT = lambda d: p.evaluate("d=>[balAt('pf',d),balAt('spa',d)]", d)
    K0 = """o=>{ D.tx=D.tx.filter(t=>t.d<'2026-12-10'); const T=todayIso(); for(const [n,z] of o.st) ksApply(n,1000,T,z); D.accMap['id:CH5604835012345678009']='pf'; D.accMap['id:CH9300762011623852957']='spa'; const s=D.accounts.find(a=>a.id==='spa'); if(o.aus==='still') s.archived=true; if(o.aus==='kachel') s.vornAus=true; if(o.aus==='statistik'){ (D.statsPref??={}).spa=false; s.nostats=true; } calc(); save(); render(); }"""
    def fall(tag, zeit, st=(('pf', '10:00'), ('spa', '10:00')), aus='', betrag=-200):
        uhr(U(2026, 12, 23, 18, 0)); zu(); p.evaluate(SEED); zu(); p.evaluate(K0, {'st': st, 'aus': aus}); uhr(zeit); laden(pf([(tag, 'GIRO ' + IB + ' MUSTER', betrag, '')])); zu()
    los = lambda v: (p.evaluate("v=>{ S.view=v; render(); }", v), p.wait_for_timeout(250))
    M = U(2026, 12, 24, 15, 0); E = U(2026, 12, 23, 20, 0)
    fall(-1, M); check('B1 Neuer Übertrag: beide Konten passen sich an', (ST()['pf'], ST()['spa']) == (800, 1200), ST()); check('B2 Der Stand von früher bleibt stehen', AT('2026-12-23') == [1000, 1000] and AT('2026-12-20') == [1000, 1000], (AT('2026-12-23'), AT('2026-12-20')))
    check('B3 Überweisung auf das eigene Konto ist ein Übertrag, keine Ausgabe', p.evaluate("()=>D.tx.filter(t=>t.fi).every(isTr)"))
    n = p.evaluate("()=>D.tx.length"); laden(pf([(-1, 'GIRO ' + IB + ' MUSTER', -200, '')])); zu(); check('B4 Gleiche Datei nochmals: nichts ändert sich', ST()['spa'] == 1200 and p.evaluate("()=>D.tx.length") == n, ST())
    for aus, name in (('kachel', 'Kachel aus'), ('statistik', 'zählt nicht zu Verfügbar'), ('still', 'stillgelegt')):
        fall(-1, M, aus=aus); check(f'B5 Ausgeblendetes Konto ({name}) passt sich trotzdem an', (ST()['pf'], ST()['spa']) == (800, 1200), ST())
    fall(-1, M, aus='kachel', betrag=300); check('B6 Auch umgekehrt: Geld kommt vom ausgeblendeten Konto', (ST()['pf'], ST()['spa']) == (1300, 700), ST())
    # Übertrag am Tag, an dem die Stände eingetragen wurden
    fall(0, E); check('B7 Am selben Tag: beide Konten fragen, keines bleibt still stehen', KBL() == ['pf', 'spa'], KBL()); los('start'); p.locator('[data-kbid=pf]').first.click(); p.wait_for_timeout(300)
    check('B8 Eine Antwort genügt: das zweite Konto geht mit', (ST()['pf'], ST()['spa']) == (800, 1200) and KBL() == [], (ST(), KBL())); check('B9 … und die Vergangenheit bleibt', AT('2026-12-20') == [1000, 1000], AT('2026-12-20'))
    p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); save(); render(); }"); check('B10 Nach dem Laden gleich', (ST()['pf'], ST()['spa']) == (800, 1200), ST())
    fall(0, E, betrag=300); los('start'); p.locator('[data-act=kbja][data-id=pf]').first.click(); p.wait_for_timeout(300); check('B11 Geld war schon angekommen: auf dem anderen Konto schon weg, keine zweite Frage', (ST()['pf'], ST()['spa']) == (1000, 1000) and KBL() == [], (ST(), KBL()))
    fall(0, E, st=(('pf', '10:00'), ('spa', '16:00'))); los('start'); p.locator('[data-kbid=pf]').first.click(); p.wait_for_timeout(300); check('B12 Zweiter Stand ist neuer: App rät nicht, sie fragt', ST()['pf'] == 800 and ST()['spa'] == 1000 and KBL() == ['spa'], (ST(), KBL()))
    los('start'); p.locator('[data-kbid=spa]').first.click(); p.wait_for_timeout(300); check('B13 … und übernimmt die Antwort', ST()['spa'] == 1200 and KBL() == [], ST())
    # Übertrag von Hand, auch für einen späteren Tag
    uhr(E); zu(); p.evaluate(SEED); zu(); p.evaluate(K0, {'st': (('pf', '10:00'), ('spa', '10:00')), 'aus': 'kachel'}); p.evaluate("()=>{ D.tx.push({id:'zuk',d:'2026-12-28',c:BK_TRANSFER,a:150,acc:'pf',toAcc:'spa',n:'Sparen'}); calc(); save(); render(); }"); check('B14 Künftiger Übertrag zählt heute noch nicht', (ST()['pf'], ST()['spa']) == (1000, 1000), ST())
    uhr(U(2026, 12, 28, 9, 0)); p.evaluate("()=>{ try{_atC.clear();}catch(e){} calc(); render(); }"); check('B15 … am Tag selbst auf beiden Konten', (ST()['pf'], ST()['spa']) == (850, 1150), ST())
    # Zufall: 40 Überträge hin und her, Tag für Tag
    import random; R = random.Random(7); uhr(E); p.evaluate(SEED); zu(); p.evaluate(K0, {'st': (('pf', '10:00'), ('spa', '10:00')), 'aus': 'kachel'}); s1 = s2 = 100000; ok = True; hist = {}
    for i in range(1, 41):
        d = datetime.date(2026, 12, 23) + datetime.timedelta(days=i); b_ = R.randint(100, 9000) * R.choice((-1, 1)); s1 += b_; s2 -= b_; uhr(U(d.year, d.month, d.day, 12, 0)); p.evaluate("([d,b,i])=>{ D.tx.push({id:'z'+i,d,c:'_offen',a:-b/100,sa:b/100,n:'GIRO CH9300762011623852957 NR '+i,imp:true,src:'bank',fi:1,bacc:'pf',acc:'pf'}); calc(); save(); render(); }", [str(d), b_, i]); v = ST(); hist[str(d)] = (s1, s2); ok = ok and round(v['pf'] * 100) == s1 and round(v['spa'] * 100) == s2
    check('B16 40 Tage hin und her: beide Konten jeden Tag auf den Rappen', ok, (v, s1, s2)); check('B17 … und jeder frühere Tag unverändert', all([round(x * 100) for x in AT(d)] == list(w) for d, w in list(hist.items())[:-1]))
    # Stillgelegtes Konto zurückholen, Hinweis bei «Verfügbar»
    fall(-1, M, aus='still'); los('konten'); p.click('#gfstill summary'); p.click('#gfstill [data-act=gfauf]'); p.wait_for_timeout(300); check('B18 Stillgelegtes Konto wieder führen, ohne Kachel vorne', p.evaluate("()=>{ const a=D.accounts.find(a=>a.id==='spa'); return !a.archived&&a.vornAus; }") and ST()['spa'] == 1200)
    p.wait_for_timeout(100); p.click('[data-kk=pf] .kkh'); p.wait_for_timeout(300); p.locator('#kdvorn').click(); check('B19 Hinweis: Betrag steckt noch in «Verfügbar»', p.locator('#gfhin').count() == 1); p.locator('#kdav').click(); check('B20 … weg, wenn auch das aus ist', p.locator('#gfhin').count() == 0); zu()
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
