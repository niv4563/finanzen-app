#!/usr/bin/env python3
"""Oberfläche 3 und Uhrzeit bei Buchungen (2.14.0). Nur erfundene Testdaten. Aufruf: python3 tests/ansicht_test.py www [Bild]"""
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
    ok = lambda: (p.click('#dlg [data-dlg=ok]'), p.wait_for_timeout(300)); V = lambda i='all': round(p.evaluate("(i)=>accValRaw(D.accounts.find(a=>a.id===i))", i), 2); uhr = lambda h, m=0: p.clock.set_fixed_time(datetime.datetime(2026, 12, 23, h, m)); los = lambda v: (zu(), p.evaluate("(v)=>{ S.view=v; render(); }", v), p.wait_for_timeout(250))
    p.evaluate(SEED); uhr(9); p.evaluate("()=>{ ksApply('all',1000,todayIso(),'09:00'); ksApply('spa',500,todayIso(),'09:00'); ksApply('rev',250,todayIso(),'09:00'); calc(); save(); }"); uhr(14, 20)
    # --- Uhrzeit
    def neu(betrag, zeit=''):
        zu(); p.wait_for_timeout(150); p.evaluate("()=>txDialog(null)"); p.wait_for_timeout(250); vor = p.input_value('#ftm'); p.fill('#fa', betrag); p.select_option('#fk', 'all'); p.evaluate("()=>{ const s=document.querySelector('#fc'); s.value=[...s.options].find(o=>o.value&&!o.value.startsWith('_')).value; }")
        if zeit: p.fill('#ftm', zeit)
        ok(); return vor
    check('Z1 Neue Buchung: Uhrzeit ist vorgeschlagen', neu('20') == '14:20'); t = p.evaluate("()=>D.tx.at(-1)"); check('Z2 … und gespeichert, Kontostand sinkt', t['tm'] == '14:20:00' and V() == 980, (t, V()))
    neu('7', '08:30'); check('Z3 Uhrzeit vor dem eingetragenen Stand: schon enthalten', V() == 980, V())
    p.evaluate("()=>txDialog(D.tx.at(-1))"); p.wait_for_timeout(250); p.fill('#ftm', '10:00'); ok(); check('Z4 Uhrzeit berichtigt: jetzt zählt sie', V() == 973, V()); p.evaluate("()=>txDialog(D.tx.at(-1))"); p.wait_for_timeout(250); p.fill('#ftm', '08:30'); ok(); check('Z5 … und zurück', V() == 980, V())
    p.evaluate("()=>{ D.tx.push({id:'rv',d:todayIso(),tm:'12:05:00',c:'_offen',a:3,sa:-3,n:'Bank mit Zeit',imp:true,src:'bank',fi:1,bacc:'rev',acc:'pf'},{id:'ph',d:dAdd(todayIso(),-1),c:'_offen',a:4,sa:-4,n:'Bank ohne Zeit',imp:true,src:'bank',fi:1,bacc:'rev',acc:'pf'}); calc(); txDialog(D.tx.find(t=>t.id==='rv')); }"); p.wait_for_timeout(250); check('Z6 Uhrzeit der Bank ist fest', p.is_disabled('#ftm') and p.input_value('#ftm') == '12:05'); zu(); p.wait_for_timeout(150)
    p.evaluate("()=>txDialog(D.tx.find(t=>t.id==='ph'))"); p.wait_for_timeout(250); check('Z7 Bank ohne Uhrzeit: leer, nichts erfunden, ergänzbar', p.input_value('#ftm') == '' and 'nur den Tag' in p.inner_text('.uzl')); p.fill('#ftm', '18:45'); ok(); check('Z8 Ergänzte Uhrzeit bleibt nach dem Laden', p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); return D.tx.find(t=>t.id==='ph').tm; }") == '18:45:00')
    los('buchungen'); x = p.evaluate("()=>[...document.querySelectorAll('#main .wrow')].map(r=>r.querySelector('.uhr')?.textContent||'')"); check('Z9 Liste zeigt die Uhrzeit genau einmal', any('14:20' in q for q in x) and any('12:05' in q for q in x) and p.evaluate("()=>[...document.querySelectorAll('#main .wrow')].every(r=>r.querySelectorAll('.uhr').length<2)"), x)
    p.evaluate("()=>{ D.accMap={'id:CH5604835012345678009':'all'}; save(); }"); laden(pf([(0, K + 'LADEN', -20, '')])); r = p.evaluate("()=>D.tx.filter(t=>Math.abs(t.imp?t.sa:sv(t))===20&&t.d===todayIso()).map(t=>[!!t.imp||!!t.bkd,t.tm])"); check('Z10 Bankzeile zur eigenen Buchung: einmal vorhanden, Uhrzeit bleibt', len(r) == 1 and r[0] == [True, '14:20:00'] and V() == 980, (r, V()))
    # --- Startseite am PC
    p.set_viewport_size({'width': 1500, 'height': 950}); los('start'); o = p.evaluate("()=>[...document.querySelectorAll('#main > *')].filter(e=>e.offsetParent).map(e=>e.id||e.className.split(' ')[0])"); check('U1 Reihenfolge: Reiter, Konten, danach Buchungen und Heute', o[0] == 'stabs' and o.index('u3hero') < o.index('u3cols') and o.index('u3hero') <= 2, o)
    k = p.evaluate("()=>[...document.querySelectorAll('#u3hero .kk')].map(b=>[b.querySelector('.kkn').textContent,b.querySelector('b').textContent])"); check('U2 Jede Kachel zeigt genau den Kontostand', dict(k)['Alltag Topf'] == '980.00', k); v = p.evaluate("()=>[document.querySelector('.u3v').textContent,'CHF '+chf(availSum())]"); check('U3 «Verfügbar» ist dieselbe Zahl wie überall', v[0] == v[1], v)
    for _ in range(4): p.evaluate("()=>render()")
    p.wait_for_timeout(200); n = p.evaluate("()=>['#u3hero','.u3cols','#u3tx','.nfbar','.todaycard','.igshort'].map(s=>document.querySelectorAll('#main '+s).length)"); check('U4 Mehrmals gezeichnet: nichts doppelt, nichts verloren', n[:3] == [1, 1, 1] and all(q <= 1 for q in n) and n[3] == 1 and n[4] == 1, n)
    p.click('#u3hero .kkh >> nth=0'); p.wait_for_timeout(200); check('U5 Kachel öffnet den Verlauf', p.evaluate("()=>S.view") == 'kverlauf'); los('start'); p.click('[data-act=u3alle]'); p.wait_for_timeout(200); check('U6 «Alle ansehen» öffnet die Buchungen', p.evaluate("()=>S.view") == 'buchungen')
    p.evaluate("()=>{ D.accounts.push({id:'vor',name:'Vorsorge Test',kind:'asset',grp:'vorsorge',cur:'CHF',rate:0,startYm:'2025-01',start:9999,out:0,outM:{}}); calc(); }"); los('start'); check('U7 Gebundene Konten bleiben verdeckt', p.evaluate("()=>l3Vis()") or 'Vorsorge Test' not in p.inner_text('#u3hero'))
    if shot: p.screenshot(path=shot + '1.png')
    # --- Kontokacheln: beide Orte gleich, echter Verlauf (2.15.0)
    p.evaluate("()=>{ D.accounts=D.accounts.filter(a=>a.id!=='vor'); D.tx.push({id:'k1',d:dAdd(todayIso(),-3),c:'_offen',a:50,sa:-50,n:'Grosser Betrag offen',imp:true,src:'bank',fi:1,bacc:'all',acc:'pf'},{id:'k2',d:dAdd(todayIso(),-10),c:'_inc',a:200,sa:200,n:'Eingang',imp:true,src:'bank',fi:1,bacc:'all',acc:'pf'}); calc(); }")
    LES = "(s)=>Object.fromEntries([...document.querySelectorAll(s+' .kk')].map(b=>[b.dataset.kk,b.querySelector('b').textContent]))"; los('start'); s1 = p.evaluate(LES, '#u3hero'); bez = p.inner_text('.u3bal'); los('konten'); s2 = p.evaluate(LES, '#kkall')
    check('K1 Startseite und Konten zeigen denselben Stand', s1 and all(s2[i] == v for i, v in s1.items() if '•' not in v) and s2['all'] == p.evaluate("()=>kkBetrag(D.accounts.find(a=>a.id==='all'))"), (s1, s2))
    check('K2 Kein Planwert «Anfang Monat» mehr', 'Anfang Dezember' not in p.inner_text('#main') and p.locator('.card.acc').count() == 0)
    g = p.evaluate("()=>{ const a=D.accounts.find(a=>a.id==='all'), s=kkSerien([a]).all, k=kvDaily([a],s.days[0],todayIso()); return [document.querySelectorAll('[data-kk=all] circle').length, s.v.at(-1)===r2(accValRaw(a)), s.v.every((v,i)=>Math.abs(v-k.get(s.days[i])/kvRate(a))<.011), r2(s.v[25]-s.v[26]), new Set(s.v).size>2]; }"); check('K3 Ein Punkt pro Tag, letzter Punkt = Stand heute, Verlauf aus echten Buchungen', g == [30, True, True, 50, True], g)
    h = p.evaluate("()=>Math.max(...[...document.querySelectorAll('#kkall .kk')].map(e=>e.offsetHeight))"); check('K4 Kacheln klein (höchstens 135 px hoch, vorher rund 250)', h <= 135, h)
    p.evaluate('()=>{ render(); render(); }'); p.wait_for_timeout(250); check('K8 Kacheln stehen auf der Kontenseite zuoberst', p.evaluate("()=>{ const k=document.querySelectorAll('#kkall'), c=[...document.querySelectorAll('#main .card')].find(e=>e.offsetParent); return k.length===1&&(k[0].compareDocumentPosition(c)&4)>0; }"))
    p.click('[data-kk=all] [data-act=kvbal]'); p.wait_for_timeout(300); check('K5 «Stand ändern» öffnet den heutigen Stand mit Uhrzeit', p.locator('#bz2').count() == 1); zu(); p.wait_for_timeout(300)
    check('K6 Ohne Kategorie steht getrennt, nicht in den Ausgaben', 'Noch ohne Kategorie' in bez, bez); p.evaluate("()=>{ S.kvAcc='all'; S.kvPer='mon'; S.view='kverlauf'; render(); }"); p.wait_for_timeout(200); check('K7 Kontoverlauf: ein Punkt pro Tag', p.locator('.kvchart .dp').count() == 23, p.locator('.kvchart .dp').count())
    if shot: los('konten'); p.screenshot(path=shot + '3.png')
    # --- Lesbarkeit
    KON = """()=>{ const L=c=>{ const m=c.match(/[\\d.]+/g).map(Number); return [0,1,2].map(i=>{ const v=m[i]/255; return v<=.03928?v/12.92:((v+.055)/1.055)**2.4; }).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0); }, bg=e=>{ for(;e;e=e.parentElement){ const c=getComputedStyle(e).backgroundColor, m=c.match(/[\\d.]+/g); if(c.startsWith('rgb')&&(m.length<4||+m[3]>.95)) return c; } return 'rgb(255,255,255)'; }; const bad=[]; for(const e of document.querySelectorAll('#main .wrow *,#u3hero *,#main .card p,#main .muted')){ if(!e.offsetParent||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())||e.closest('.u3akt,.wic')) continue; const s=getComputedStyle(e); if(!s.color.startsWith('rgb')) continue; const a=L(s.color), b=L(bg(e)), k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05); if(k<4.5) bad.push([e.className,e.textContent.slice(0,30),+k.toFixed(1)]); } return bad.slice(0,6); }"""
    for w, h in ((1500, 950), (390, 844)):
        p.set_viewport_size({'width': w, 'height': h})
        for v in ('start', 'buchungen', 'konten'):
            los(v); b_ = p.evaluate(KON); check(f'L {w} {v}: Text überall gut lesbar (Kontrast 4.5)', not b_, b_); check(f'B {w} {v}: nichts ragt über den Rand', p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth"))
    f = p.evaluate("()=>Math.min(...[...document.querySelectorAll('#main .wrow *')].filter(e=>e.offsetParent&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>parseFloat(getComputedStyle(e).fontSize)))"); check('L5 Handy, Buchungen: kleinste Schrift mindestens 13.5', f >= 13.5, f)
    if shot: p.screenshot(path=shot + '2.png')
    p.set_viewport_size({'width': 390, 'height': 844}); los('konten'); p.evaluate("()=>{ document.querySelector('#main').insertAdjacentHTML('beforeend','<input type=checkbox class=sw id=swt checked>'); }"); check('L6 Schalter am Handy ganz sichtbar', p.evaluate("()=>document.querySelector('#swt').getBoundingClientRect().width>=46"))
    # --- Tempo: Gemerktes ist nie veraltet
    G = """async()=>{ const N=['stChecks','taxInfo','ltItems','coachState','kTips','autoFind'], bild=()=>JSON.stringify(N.map(n=>{ try{ return globalThis[n](); }catch(e){ return String(e); } })), out=[]; S.view='start'; render(); bild();
      const steuer=D.cats.find(c=>!c.archived).id, T=[()=>D.tx.push({id:'g1',d:todayIso(),c:steuer,a:800,sa:-800,n:'Steueramt Musterort',imp:true,src:'bank',fi:1,bacc:'all',acc:'pf'}),()=>{ D.tx.find(t=>t.id==='g1').n='Laden'; },()=>{ D.cats.find(c=>c.id===steuer).name='Steuern Test'; },()=>{ D.yearly.push({id:'y9',name:'Serafe',amount:335,month:1,mode:'verteilt',from:'2026-01',cat:''}); },()=>{ D.tx=D.tx.filter(t=>t.id!=='g1'); }];
      for(const f of T){ f(); calc(); await save(); const a=bild(); TEMPO.memo.clear(); out.push(a===bild()); } return out; }"""
    g = p.evaluate(G); check('G1 Nach jeder Änderung stimmen die gemerkten Auswertungen', g == [True] * 5, g)
    g = p.evaluate("async()=>{ S.view='start'; render(); const v=accValRaw(D.accounts.find(a=>a.id==='all')); await 0; await 0; D.tx.push({id:'g2',d:todayIso(),tm:'23:59:00',c:'_offen',a:5,sa:-5,n:'X',imp:true,src:'bank',fi:1,bacc:'all',acc:'pf'}); calc(); return [r2(v-accValRaw(D.accounts.find(a=>a.id==='all'))), txById('g2')?.a, txById('gibtsnicht')===undefined]; }"); check('G2 Neue Buchung direkt nach dem Zeichnen zählt sofort', g == [5, 5, True], g)
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
