#!/usr/bin/env python3
"""Kategorien & Regeln neu gestaltet, eigene Kontenseite (2.25.0). Nur erfundene Testdaten. Aufruf: python3 tests/seiten_test.py www [Bild]"""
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
    p.evaluate(SEED); laden(pf(ZEILEN)); zu()
    p.evaluate("""()=>{ const a=mainAcc().id, T=(d,k,v,n,o={})=>D.tx.push({id:'s'+uid(),d,c:k,a:v,sa:-v,n,wc:n.toUpperCase(),imp:true,src:'bank',bacc:a,acc:a,...o}), C=(name,o)=>{ const c={id:'c'+uid(),name,group:'leben',acc:null,...o}; D.cats.push(c); return c.id; }; D.cats=D.cats.filter(c=>c.id==='rueck');
      const st=C('Staatssteuer Muster'), le=C('Lebensmittel Muster',{group:'leben',need:'brauch'}), re=C('Restaurant Muster'), alt=C('Alte Kategorie',{need:'will',groupUser:1,needUser:1}); for(let i=0;i<4;i++){ const m=ymAdd('2026-12',-i); T(m+'-03',st,400,'Steueramt Muster'); T(m+'-05',le,300,'Laden Muster',{tags:['ferien-2026']}); T(m+'-06',re,100,'Gasthof Muster'); }
      T('2026-12-10','_offen',12,'Kiosk Muster'); T('2026-12-11','_offen',8,'Kiosk Muster'); T('2026-12-12','_offen',90,'Werkstatt Muster'); D.rules=[{text:'aaa',cat:le,name:'Regel A',dir:'out'},{text:'bbb',cat:re,name:'Regel B',dir:'out'}]; for(let i=0;i<30;i++) D.walletMap['HAENDLER '+i]=le; D.accounts.find(x=>x.id==='all').vornAus=true; D.accounts.push({id:'s3a',name:'Vorsorge Muster',kind:'asset',grp:'vorsorge',cur:'CHF',rate:0,startYm:'2026-01',start:0,out:0,outM:{},abos:false}); D.bal.s3a={d:'2026-12-01',v:4444,ok:1}; D.undo=null; S.undo=null; calc(); save(); }"""); zu()
    def seite(v): p.evaluate("v=>{ S.view=v; render(); }", v); p.wait_for_timeout(250); zu()
    BREIT = "()=>document.documentElement.scrollWidth-innerWidth"
    for w, n in ((1400, 'PC'), (390, 'Handy')):
        p.set_viewport_size({'width': w, 'height': 900}); r = []
        for v in ('mbw', 'zuordnung', 'angaben', 'autoregeln', 'labels', 'kontenalle'): seite(v); r.append((v, p.evaluate(BREIT), p.evaluate("()=>[...document.querySelectorAll('#main .kxz')].filter(z=>z.offsetParent&&z.scrollWidth>z.clientWidth+1).length"), p.locator('#main .kxk').count()))
        check(f'A {n}: alle Seiten im neuen Aufbau, nichts ragt hinaus', all(x[1] <= 0 and x[2] == 0 and x[3] > 0 for x in r), r)
    p.set_viewport_size({'width': 1400, 'height': 900}); seite('mbw'); t = p.inner_text('#main')
    check('K1 Betrag pro Monat statt endloser Liste, unbenutzte eingeklappt', "CHF 267" in t and 'ohne Buchung im letzten Jahr' in t and p.locator('.kxnie:not([open])').count() >= 1, t[:300])
    check('K2 Vorschläge als Hinweis, kein ungefragtes Fenster', 'Vorschläge ansehen' in t and not p.evaluate("()=>{ D.flags.cls1=false; S._clsAsked=false; render(); return document.querySelector('#dlg').open; }"))
    p.wait_for_timeout(1500); check('K2b Auch später geht keines auf', not p.evaluate("()=>document.querySelector('#dlg').open"))
    p.fill('[data-kxsuche=kat]', 'steuer'); p.wait_for_timeout(100); v = p.evaluate("()=>[...document.querySelectorAll('#main .kxz')].filter(z=>z.offsetParent).map(z=>z.querySelector('b').textContent)"); check('K3 Suche filtert', v == ['Staatssteuer Muster'], v)
    p.fill('[data-kxsuche=kat]', 'gibtsnicht'); check('K3b Nichts gefunden wird gesagt', p.locator('.kxnix').is_visible()); p.fill('[data-kxsuche=kat]', '')
    p.select_option('.kxz:has-text("Lebensmittel Muster") [data-kxneed]', 'will'); p.wait_for_timeout(150); v = p.evaluate("()=>{ const c=D.cats.find(c=>c.name==='Lebensmittel Muster'); return [c.need,c.needUser]; }"); check('K4 Muss, Brauch, Will wählen wird gespeichert und bleibt', v == ['will', 1], v)
    p.click('[data-act=catauto]'); p.wait_for_timeout(150); v = p.evaluate("()=>[...document.querySelectorAll('#dlgbody .autor')].map(l=>[l.querySelector('b').textContent,l.querySelector('input').checked])"); check('K5 Nie selbst Eingeordnetes ist angehakt, von Hand Gesetztes fehlt', ['Staatssteuer Muster', True] in v and all(x[0] != 'Alte Kategorie' for x in v), v)
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(250); v = p.evaluate("()=>{ const g=n=>D.cats.find(c=>c.name===n); return [g('Staatssteuer Muster').group,g('Staatssteuer Muster').need,g('Restaurant Muster').group,g('Lebensmittel Muster').need,g('Alte Kategorie').need]; }"); check('K6 Übernommen, Handarbeit unverändert', v == ['fix', 'muss', 'freizeit', 'will', 'will'], v)
    zu(); seite('zuordnung'); p.select_option('.zsel[data-w="KIOSK MUSTER"]', label='Restaurant Muster'); p.wait_for_timeout(250); v = p.evaluate("()=>D.tx.filter(t=>t.wc==='KIOSK MUSTER').map(t=>catName(t.c))"); check('Z1 Händler einmal zuordnen gilt für alle seine Buchungen', v == ['Restaurant Muster'] * 2, v)
    seite('autoregeln'); p.click('[data-act=ruledn] >> nth=0'); p.wait_for_timeout(150); check('R1 Reihenfolge der Regeln ändern', p.evaluate("()=>D.rules.map(r=>r.name)") == ['Regel B', 'Regel A'])
    p.fill('[data-kxsuche=gel]', 'haendler 29'); p.wait_for_timeout(200); check('R2 Suche findet auch nicht gezeigte Händler, Feld behält den Fokus', p.evaluate("()=>[...document.querySelectorAll('.kxg')].filter(z=>z.offsetParent).length") == 1 and p.evaluate("()=>document.activeElement?.dataset?.kxsuche") == 'gel')
    seite('labels'); p.click('[data-act=labopen]'); p.wait_for_timeout(150); check('E1 Etikett öffnet seine Buchungen', 'ferien-2026' in p.inner_text('#main')); p.evaluate("()=>{S.lab=null;}")
    # Konten
    check('M1 «Konten» steht im Menü', p.locator('nav.side a:has-text("Konten")').count() == 1); p.click('nav.side a:has-text("Konten")'); p.wait_for_timeout(250); zu()
    v = p.evaluate("()=>[[...document.querySelectorAll('.kak')].map(b=>b.dataset.id).sort(), D.accounts.filter(a=>!a.archived).map(a=>a.id).sort()]"); check('M2 Alle Konten sichtbar, auch ohne Kachel auf der Startseite', v[0] == v[1] and 'all' in v[0], v)
    v = p.evaluate("()=>[...document.querySelectorAll('.kak')].filter(b=>!kaZu(D.accounts.find(a=>a.id===b.dataset.id))&&b.querySelector('.kxbetrag').textContent!==kkBetrag(D.accounts.find(a=>a.id===b.dataset.id))).length"); check('M3 Gleicher Kontostand wie überall', v == 0, v)
    check('M4 Säule 3a bleibt verdeckt', '4\'444' not in p.inner_text('#main') and p.locator('.kak[data-id=s3a]').inner_text().endswith('•••••'))
    p.click('.kak[data-id=pf]'); p.wait_for_timeout(200); v = p.evaluate("""()=>{ const M=stMap(['pf']), R=[...document.querySelectorAll('.kab')].map(b=>({id:b.dataset.id,e:parseFloat(b.querySelector('b.num').textContent.replace('−','-').replace(/[’'+]/g,'')),s:M.get(b.dataset.id+'|pf')?.v})); let ok=R.length>1&&Math.abs(R[0].s-accValRaw(D.accounts.find(a=>a.id==='pf')))<.01; for(let i=0;i+1<R.length;i++) if(Math.abs(R[i].s-R[i].e-R[i+1].s)>.011) ok=false; return [ok,R.length,document.querySelector('.kaname').textContent]; }"""); check('M5 Buchungen des Kontos, Kontostand geht Zeile für Zeile auf', v[0], v)
    p.click('.kadet [data-act=kkopen]'); p.wait_for_timeout(150); check('M6 Konto bearbeiten öffnet das eine Kontofenster', H()); zu()
    p.click('[data-act=addacc]'); p.wait_for_timeout(150); check('M7 Neues Konto', H()); zu()
    if shot: p.screenshot(path=shot, full_page=True)
    p.set_viewport_size({'width': 390, 'height': 844}); p.evaluate("()=>{S.kaId=null;render();}"); p.wait_for_timeout(200); p.click('.kak[data-id=pf]'); p.wait_for_timeout(200); a = p.locator('.kaname').count(); p.click('[data-act=kazur]'); p.wait_for_timeout(150); check('M8 Handy: Konto öffnen und zurück', a == 1 and p.locator('.kak').count() > 3)
    check('Z Keine Fehler', not errs, errs); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
