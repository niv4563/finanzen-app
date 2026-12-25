#!/usr/bin/env python3
"""Ein Kontofenster, Konto löschen, Kacheln anordnen (2.16.0). Nur erfundene Testdaten. Aufruf: python3 tests/konto_test.py www [Bild]"""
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
    ST = lambda: p.evaluate("()=>Object.fromEntries(D.accounts.map(a=>[a.id,r2(accValRaw(a))]))"); ok = lambda: (p.click('#dlg [data-dlg=ok]'), p.wait_for_timeout(300)); auf = lambda i: (zu(), p.wait_for_timeout(150), p.evaluate("(i)=>balDialog(i)", i), p.wait_for_timeout(200)); los = lambda v: (zu(), p.evaluate("(v)=>{ S.view=v; render(); }", v), p.wait_for_timeout(300))
    BASIS = """()=>{ const T=todayIso(); D.accounts.push({id:'vor',name:'Vorsorge Test',kind:'asset',grp:'vorsorge',cur:'CHF',rate:0,startYm:'2025-01',start:9999,out:0,outM:{}}); const b=(id,d,sa,acc,x={})=>D.tx.push({id,d:dAdd(T,-d),c:sa>0?'_inc':'_offen',a:Math.abs(sa),sa,n:'Test '+id,imp:true,src:'bank',fi:1,bacc:acc,acc:'pf',...x}); for(const a of D.accounts) ksApply(a.id,1000,dAdd(T,-20)); b('a1',5,-40,'all'); b('a2',4,3000,'all'); b('s1',3,-15,'spa'); b('s2',2,-25,'spa');
      b('u1',6,-200,'all',{c:BK_TRANSFER,toAcc:'spa',a:0}); b('u2',6,200,'spa',{c:BK_TRANSFER,gg:'u1',a:0}); D.tx.push({id:'h1',d:dAdd(T,-7),c:BK_TRANSFER,a:70,ta:70,acc:'spa',toAcc:'all',n:'Von Hand'},{id:'h2',d:dAdd(T,-8),c:BK_TRANSFER,a:30,ta:30,acc:'all',toAcc:'spa',n:'Von Hand 2'}); D.accMap={'id:X1':'spa','id:X2':'all'}; calc(); save(); }"""
    p.evaluate(SEED); p.evaluate(BASIS); s0 = ST()
    # --- Ein Fenster
    los('konten'); check('E1 Kontenseite: nur noch die Kacheln, keine zweite Liste mit denselben Angaben', p.evaluate("()=>!document.querySelector('#acccount,#adcard,#kkcard,#main [data-act=setist],#main [data-act=accdet],#main [data-act=editacc]')&&document.querySelectorAll('#kkneu').length===1&&document.querySelectorAll('#main [data-act=addacc]').length===1"))
    p.click('[data-kk=all] .kkh'); p.wait_for_timeout(300); check('E2 Kachel öffnet das eine Kontofenster mit Stand, Name, Art, Verfügbar, Löschen', all(p.locator(q).count() == 1 for q in ('#bv2', '#kdname', '#kdart', '#kdav', '[data-act=kddel]')))
    check('E3 Kein Passwortfeld für den Kontostand', p.locator('#dlg input[type=password]').count() == 0)
    if shot: p.screenshot(path=shot + '1.png')
    an = p.evaluate("()=>JSON.stringify(D.bal.all)"); p.fill('#kdname', 'Alltagskonto'); ok(); check('E4 Nur umbenannt: Name neu, Stand und Bezugspunkt unverändert', p.evaluate("()=>accName('all')") == 'Alltagskonto' and p.evaluate("()=>JSON.stringify(D.bal.all)") == an and ST() == s0)
    auf('all'); p.fill('#bv2', '2222.20'); ok(); check('E5 Stand geändert: gilt sofort, andere Konten bleiben', ST() == {**s0, 'all': 2222.2}, ST()); check('E6 Nach dem Speichern keine Passwortabfrage', p.evaluate("()=>!document.querySelector('#dlg').open"))
    auf('all'); p.fill('#bv2', 'abc'); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(150); check('E7 Ungültiger Betrag wird abgewiesen', p.evaluate("()=>document.querySelector('#dlg').open") and ST()['all'] == 2222.2)
    p.fill('#bv2', '2222.20'); p.fill('#kdname', p.evaluate("()=>accName('spa')")); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(150); check('E8 Doppelter Name wird abgewiesen', p.evaluate("()=>document.querySelector('#dlg').open&&accName('all')==='Alltagskonto'"))
    auf('spa'); v0 = p.evaluate("()=>r2(availSum())"); on = p.is_checked('#kdav'); p.click('#kdav'); p.select_option('#kdart', 'haushalt'); p.click('.kdcol button >> nth=3'); ok(); r = p.evaluate("()=>{ const a=D.accounts.find(a=>a.id==='spa'); return [!a.nostats,accGrp(a),a.color,r2(availSum())]; }"); check('E9 Art, Farbe und «Verfügbar» aus demselben Fenster', r[0] != on and r[1] == 'haushalt' and r[2] and r[3] != v0, (on, v0, r)); auf('spa'); p.click('#kdav'); ok()
    los('konten'); p.click('#kkneu'); p.wait_for_timeout(300); p.fill('#kdname', 'Ferienkonto'); p.fill('#kdst', '123.45'); ok(); check('E10 Neues Konto mit heutigem Stand', p.evaluate("()=>r2(accValRaw(D.accounts.find(a=>a.name==='Ferienkonto')))") == 123.45)
    # --- Verdeckt auf der Startseite: Stand trotzdem ohne Passwort änderbar, Betrag bleibt verdeckt
    p.set_viewport_size({'width': 1500, 'height': 950}); p.evaluate("()=>{ (D.statsPref??={}).spa=false; S.l2=0; calc(); }"); los('start'); t = p.inner_text('#u3hero [data-kk=spa]')
    if '•' in t:
        p.click('#u3hero [data-kk=spa] .kkh'); p.wait_for_timeout(300); d = p.inner_text('#dlgbody'); check('V1 Verdecktes Konto: Fenster ohne Betrag und ohne Passwort', p.input_value('#bv2') == '' and 'verdeckt' in d and p.locator('#dlg input[type=password]').count() == 0, d); p.fill('#bv2', '555'); ok(); check('V2 … Stand trotzdem gesetzt', ST()['spa'] == 555, ST()); check('V3 … und bleibt verdeckt', '•' in p.inner_text('#u3hero [data-kk=spa]'))
    else: check('V1 Verdecktes Konto vorhanden', False, t)
    # --- Anordnen
    ordn = lambda: p.evaluate("()=>[...document.querySelectorAll('#u3hero .kk, #kkall .kk')].map(e=>e.dataset.kk)"); st = ST(); o1 = ordn(); p.click('#kksort'); p.wait_for_timeout(100); a, z = p.locator('.kk').nth(0).bounding_box(), p.locator('.kk').nth(2).bounding_box(); p.mouse.move(a['x'] + 40, a['y'] + 40); p.mouse.down(); p.mouse.move(a['x'] + 80, a['y'] + 45, steps=4); p.mouse.move(z['x'] + z['width'] * .7, z['y'] + z['height'] * .6, steps=12); p.mouse.up(); p.wait_for_timeout(200); o2 = ordn(); check('O1 Ziehen verschiebt die Kachel', o2[2] == o1[0] and sorted(o1) == sorted(o2), (o1, o2)); check('O2 Dabei öffnet sich kein Fenster', p.evaluate("()=>!document.querySelector('#dlg').open&&S.view==='start'"))
    p.click('#kksort'); p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); }"); los('start'); check('O3 Reihenfolge bleibt nach dem Laden', ordn() == o2, ordn()); los('konten'); o3 = [x for x in ordn() if x in o2]; check('O4 … und gilt auch auf der Kontenseite', o3 == o2, (o3, o2)); check('O5 Anordnen ändert keinen Kontostand, Hauptkonto bleibt', ST() == st and p.evaluate("()=>mainAcc().id") == 'pf')
    p.click('#kksort'); p.focus('#kkall .kk:nth-child(2) .kkh'); vor = ordn(); p.keyboard.press('ArrowLeft'); p.wait_for_timeout(150); check('O6 Auch mit den Pfeiltasten', ordn()[0] == vor[1]); p.click('#kksort')
    p.set_viewport_size({'width': 390, 'height': 844}); los('start'); h = p.evaluate("()=>[...document.querySelectorAll('.htiles .ht[data-id]:not(.all)')].map(e=>e.dataset.id)"); w = [x for x in p.evaluate("()=>D.accounts.map(a=>a.id)") if x in h]; check('O7 Gleiche Reihenfolge am Handy', [x for x in h if x in w] == w, (h, w))
    # --- Löschen
    zu(); p.evaluate(SEED); p.evaluate(BASIS); s0 = ST(); los('konten'); p.click('[data-kk=spa] .kkh'); p.wait_for_timeout(300); p.click('[data-act=kddel]'); p.wait_for_timeout(300); t = p.inner_text('#dlgbody'); check('L1 Löschen fragt nach und nennt die Zahl der Buchungen', '3 Buchungen' in t, t)
    if shot: p.screenshot(path=shot + '2.png')
    p.click('#dlg [data-dlg=weg]'); p.wait_for_timeout(500); s1 = ST(); check('L2 Konto weg, alle anderen Kontostände auf den Rappen gleich', 'spa' not in s1 and s1 == {k: v for k, v in s0.items() if k != 'spa'}, (s0, s1))
    r = p.evaluate("()=>({ref:/\"spa\"/.test(JSON.stringify([D.tx,D.accMap,D.bal,D.cats,D.plans])),u:D.tx.filter(t=>['u1','h1','h2'].includes(t.id)).map(t=>[t.id,t.c===BK_TRANSFER])})"); check('L3 Keine Verweise mehr, Überträge der anderen Konten bleiben Überträge', not r['ref'] and len(r['u']) == 3 and all(x[1] for x in r['u']), r)
    p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); ggSync(); calc(); render(); }"); check('L4 Nach dem Laden gleich', ST() == s1, ST()); p.evaluate("()=>{ S.undo=S.undo||null; }"); los('konten'); p.locator('[data-act=undo]').first.dispatch_event('click'); p.wait_for_timeout(300); check('L5 Rückgängig stellt alles wieder her', ST() == s0, ST())
    p.evaluate("()=>kdFrage('spa')"); p.wait_for_timeout(200); p.click('#dlg [data-dlg=aus]'); p.wait_for_timeout(300); check('L6 Nur ausblenden: Buchungen bleiben, Konto wird weitergeführt', p.evaluate("()=>{ const a=D.accounts.find(a=>a.id==='spa'); return !a.archived&&a.vornAus&&a.nostats&&D.tx.some(t=>t.id==='s1'); }"))
    zu(); p.evaluate(SEED); p.evaluate(BASIS); s0 = ST(); r = p.evaluate("()=>{ const r=kdLoeschen('pf'); return [r.ok,r.why||'',mainAcc().id,accName(mainAcc().id)]; }"); s1 = ST(); check('L7 Hauptkonto löschen: Lohnkonto übernimmt, Stände bleiben', r[0] and r[3] == 'Alltag Topf' and s1['pf'] == s0['all'] and all(s1[k] == s0[k] for k in s1 if k != 'pf'), (r, s0, s1))
    r = p.evaluate("()=>{ while(D.accounts.length>1) if(!kdLoeschen(D.accounts.find(a=>a.id!==mainAcc().id).id).ok) return 'stop'; return [kdLoeschen(D.accounts[0].id).ok,D.accounts.length]; }"); check('L8 Das letzte Konto bleibt', r == [False, 1], r)
    # --- Kachel auf der Startseite zeigen oder nicht (2.18.0)
    p.set_viewport_size({'width': 1300, 'height': 900}); zu(); p.evaluate(SEED); p.evaluate(BASIS); s0 = ST(); SU = "()=>[availSum(),reserveSum()]"; v0 = p.evaluate(SU); pc = lambda: p.evaluate("()=>[...document.querySelectorAll('#u3hero .kk')].map(e=>e.dataset.kk)")
    los('start'); k0 = pc(); los('konten'); p.click('[data-kk=spa] .kkh'); p.wait_for_timeout(300); check('V1 Zwei getrennte Schalter im Kontofenster, beide an', p.is_checked('#kdav') and p.is_checked('#kdvorn'))
    if shot: p.screenshot(path=shot + '3.png')
    p.locator('#kdvorn').click(); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300); check('V2 Seite Konten zeigt die Kachel weiter, mit Hinweis', 'Nicht auf der Startseite' in p.inner_text('[data-kk=spa]')); los('start'); k1 = pc()
    if shot: p.screenshot(path=shot + '4.png')
    check('V3 Kachel vorne weg, alle anderen bleiben in derselben Reihenfolge', 'spa' in k0 and k1 == [x for x in k0 if x != 'spa'], (k0, k1)); check('V4 Stände, Verfügbar und Reserve unverändert', ST() == s0 and p.evaluate(SU) == v0, (v0, p.evaluate(SU)))
    check('V5 «1 ausgeblendet» führt zu den Konten', p.locator('#u3hero a[data-go=konten]:has-text("1 ausgeblendet")').count() == 1)
    p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); }"); p.set_viewport_size({'width': 390, 'height': 844}); los('start'); h = p.evaluate("()=>[...document.querySelectorAll('.htiles .ht[data-id]')].map(e=>e.dataset.id)"); check('V6 Gilt nach dem Laden auch am Handy', 'spa' not in h and 'all' in h and 'pf' in h, h)
    los('konten'); p.click('[data-kk=spa] .kkh'); p.wait_for_timeout(300); p.locator('#kdvorn').click(); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300); los('start'); check('V7 Wieder eingeschaltet: Kachel ist zurück', p.locator('.htiles .ht[data-id=spa]').count() == 1)
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
