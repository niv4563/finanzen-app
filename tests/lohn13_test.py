#!/usr/bin/env python3
"""13. Monatslohn im November oder Dezember (2.21.0). Nur erfundene Testdaten. Aufruf: python3 tests/lohn13_test.py www [Bild]"""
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
    U = datetime.datetime; uhr = lambda t: (p.clock.set_fixed_time(t), p.goto('about:blank'), p.goto(f'http://127.0.0.1:{port}/index.html'), p.wait_for_timeout(900), p.evaluate(SEED), zu())
    LOHN = """o=>{ D.tx=[]; D.plans=[]; D.bills=[]; D.yearly=[]; D.abos=[]; D.erl=[]; delete D.settings.ml13; const h=todayIso(); let i=0; for(let k=0;k<=o.monate;k++){ const ym=ymAdd(TODAY,-k), mm=ym.slice(5), t=ym+(mm==='12'?'-21':'-25'); if(t>h) continue; const B=[]; const v=o.lohn||5000; if(o.mon&&+mm===o.mon) o.getrennt ? B.push([t,v],[ym+'-10',v]) : B.push([t,v*2]); else B.push([t,v]); for(const [d,x] of B) D.tx.push({id:'l'+i++,d,c:'_inc',a:x,sa:x,n:'Lohn Muster AG',imp:true,src:'bank',bacc:'pf',acc:'pf'}); D.tx.push({id:'l'+i++,d:ym+'-05',c:D.cats.find(c=>c.group!=='spar').id,a:4000,sa:-4000,n:'Leben Muster',imp:true,src:'bank',bacc:'pf',acc:'pf'}); } ksApply('pf',3000,h,'10:00'); calc(); save(); try{TEMPO.memo.clear();}catch(e){} }"""
    I = lambda: p.evaluate("()=>{ const I=mlInfo(); return {norm:I.norm,mon:I.mon,src:I.src,next:I.next||'',tag:I.tag,got:Object.values(I.got).map(g=>g.ym)}; }"); VP = lambda: p.evaluate("()=>vsPosten().filter(x=>x.v>=1000&&!x.tr).map(x=>[x.n,x.d,x.v])")
    p.evaluate(SEED); zu(); p.evaluate(LOHN, {'monate': 26, 'mon': 12}); r = I()
    check('M1 Dezember erkannt, üblicher Lohn richtig', r['norm'] == 5000 and r['mon'] == 12 and r['src'] == 'erkannt' and '2026-12' in r['got'] and r['next'] == '2027-12', r)
    v = VP(); check('M2 Nach dem doppelten Dezemberlohn erwartet die App im Januar einen einfachen', len(v) == 1 and v[0][2] == 5000, v); check('M3 Früher Dezemberlohn verschiebt den Januar nicht', v[0][1] == '2027-01-25' and p.evaluate("()=>nextPayday().d") == '2027-01-25', v)
    p.evaluate(LOHN, {'monate': 26, 'mon': 11}); r = I(); check('M4 November erkannt', r['mon'] == 11 and r['next'] == '2027-11', r); p.evaluate(LOHN, {'monate': 26, 'mon': 12, 'getrennt': 1}); r = I(); check('M5 Auch getrennt ausbezahlt erkannt', r['mon'] == 12 and '2026-12' in r['got'] and r['norm'] == 5000, r)
    uhr(U(2027, 11, 28, 12, 0)); p.evaluate(LOHN, {'monate': 26, 'mon': 12}); v = VP(); check('M6 Ende November: Dezember enthält Lohn und 13. Monatslohn', sum(x[2] for x in v) == 10000 and any(x[0] == '13. Monatslohn' and x[1].startswith('2027-12') for x in v), v)
    p.evaluate("()=>{ D.settings.ml13='nein'; calc(); save(); }"); v = VP(); check('M7 «Ich bekomme keinen» gilt', sum(x[2] for x in v) == 5000 and I()['next'] == '', v)
    p.evaluate(LOHN, {'monate': 8}); r = I(); check('M8 Noch nie einen gesehen: Annahme Dezember, als Annahme gekennzeichnet', r['src'] == 'annahme' and r['next'] == '2027-12' and r['norm'] == 5000 and 'angenommen' in p.evaluate("()=>mlKarte()"), r); p.evaluate(LOHN, {'monate': 0}); check('M9 Zu wenig Löhne: keine Zahl erfunden', p.evaluate("()=>vsPosten().every(x=>x.n!=='13. Monatslohn')") or I()['norm'] == 0, I())
    # Geplanter Lohn, der mit dem 13. zusammen kommt
    uhr(U(2026, 12, 23, 12, 0)); p.evaluate(LOHN, {'monate': 26, 'mon': 12}); PL = "()=>{ D.plans=[{id:'pl',type:'in',name:'Lohn',amount:5000,freq:'M',start:'2026-01-25',day:25,acc:'pf',cat:'',match:'muster ag'}]; calc(); save(); }"; p.evaluate(PL); check('M10 Doppelter Dezemberlohn deckt den geplanten Lohn', p.evaluate("()=>planPaid(D.plans[0],'2026-12-25')") and not any(x[1].startswith('2026-12') for x in VP()), VP()); check('M11 Andere Monate bleiben streng', p.evaluate("()=>{ D.tx.push({id:'x',d:'2026-07-25',c:'_inc',a:10000,sa:10000,n:'Anderes',imp:true,bacc:'pf'}); D.tx=D.tx.filter(t=>!(t.d==='2026-07-25'&&t.id!=='x')); return !planPaid(D.plans[0],'2026-07-25'); }"))
    p.evaluate(LOHN, {'monate': 26, 'mon': 12}); q = p.evaluate("()=>kForecastYear().rate"); soll = (13 * 5000 - 12 * 4000) / (13 * 5000) * 100; check('M12 Sparquote über 12 Monate mit genau einem 13.', abs(q - soll) < 0.5, (q, soll))
    a = p.evaluate("()=>kForecastYear().V"); d = [a[i + 1] - a[i] for i in range(12)]; p.evaluate("()=>{ D.settings.ml13='nein'; calc(); save(); }"); a2 = p.evaluate("()=>kForecastYear().V"); check('M13 12-Monats-Prognose: der 13. kommt genau im Dezember 2027 dazu', a[11] == a2[11] and a[12] > a2[12], (a, a2))
    p.evaluate(LOHN, {'monate': 26, 'mon': 12}); p.evaluate("()=>{ ksApply('pf',20000,todayIso(),'10:00'); D.tx=D.tx.filter(t=>t.c==='_inc'); calc(); save(); S.view='start'; render(); }"); t = p.evaluate("()=>ltCard(false)"); check('M14 Lohntag-Plan: 13. zurücklegen statt «frei»', 'ml13lt' in t and 'ohne den 13.' in t, t[:600])
    p.evaluate(LOHN, {'monate': 26, 'mon': 12}); r = p.evaluate("()=>{ for(let k=-3;k<=14;k++) D.income[ymAdd(TODAY,k)]=5000; calc(); save(); return payCycle().inc.map(x=>[x.n,x.v]); }"); check('M14b Früher Dezemberlohn wird bis zum nächsten Lohntag nicht nochmals erwartet', r == [], r)
    # Einstellung und Budget
    p.evaluate("()=>{ for(let k=-3;k<=14;k++) D.income[ymAdd(TODAY,k)]=5000; calc(); save(); S.incY='2027'; S.view='einkommen'; render(); }"); p.wait_for_timeout(300); check('M15 Karte unter Budget › Einkommen', 'Erkannt' in p.inner_text('#ml13') and 'Dezember 2027' in p.inner_text('#ml13'), p.inner_text('#ml13'))
    p.locator('#ml13').scroll_into_view_if_needed()
    if shot: p.screenshot(path=shot + '1.png')
    p.click('[data-act=ml13b]'); p.wait_for_timeout(300); check('M16 Ein Tipp plant ihn im Budget ein, nur in diesem Monat', p.evaluate("()=>[D.income['2027-11'],D.income['2027-12'],D.income['2028-01']]") == [5000, 10000, 5000] and 'eingeplant' in p.inner_text('#ml13') and p.locator('[data-act=ml13b]').count() == 0, p.evaluate("()=>D.income['2027-12']"))
    p.select_option('#ml13w', '11'); p.wait_for_timeout(300); check('M17 Auswahl November gilt', I()['next'] == '2027-11'); p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); save(); }"); check('M18 … und bleibt nach dem Laden', I()['next'] == '2027-11'); p.set_viewport_size({'width': 390, 'height': 844}); p.evaluate("()=>{ S.view='einkommen'; render(); }"); p.wait_for_timeout(200); check('M19 Handy: nichts ragt hinaus', p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1"))
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
