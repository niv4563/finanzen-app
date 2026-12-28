#!/usr/bin/env python3
"""Tempo: Start ohne Passwort, Schritt-Rechnungen gleich, kein doppeltes Speichern und Zeichnen (2.27.0). Nur erfundene Testdaten. Aufruf: python3 tests/tempo227_test.py www [Bild]"""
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
    p.evaluate("()=>{ const a=mainAcc().id; for(let i=0;i<900;i++) D.tx.push({id:'z'+i,d:dAdd(todayIso(),-(i%300)),c:D.cats[i%D.cats.length].id,a:5+i%40,sa:-(5+i%40),n:'Laden '+i%30,wc:'LADEN '+i%30,imp:true,src:'bank',bacc:a,acc:a}); save(); render(); }"); p.wait_for_timeout(800)
    v = p.evaluate("()=>D.accounts.map(a=>{ const n=JSON.stringify([kernFlows(a.id),balNow(a.id)]), m=imTempo(()=>{ calc(); return JSON.stringify([kernFlows(a.id),balNow(a.id),txKonto(a.id).length<D.tx.length]); }); return [n, m]; }).filter(([n,m])=>JSON.parse(n)[1]!==JSON.parse(m)[1]||JSON.stringify(JSON.parse(n)[0])!==JSON.stringify(JSON.parse(m)[0])).length")
    check('T1 Kontostände und Flüsse gleich, ob mit oder ohne Abkürzung', v == 0, v)
    v = p.evaluate("()=>imTempo(()=>{ const a=mainAcc().id, n=txKonto(a).length; D.tx.push({id:'neu1',d:todayIso(),c:'_offen',a:7,sa:-7,n:'Neu',imp:true,bacc:a,acc:a}); const m=txKonto(a).length; D.tx.pop(); return m-n; })"); check('T2 Neue Buchung ist sofort dabei', v == 1, v)
    v = p.evaluate("async()=>{ const f=()=>JSON.stringify(kpCheck().map(x=>[x.t.id,x.why])); _acc={}; const a=f(); _acc={}; await new Promise(z=>kpLeise(z)); return a===f(); }"); check('T3 Prüfung in kleinen Schritten findet dasselbe', v)
    v = p.evaluate("()=>{ D.wishes=[{id:'w1',name:'Rad',price:10,_p:{x:1}}]; const t=dText(); D.wishes=[]; const o=JSON.parse(t); return [o.wishes[0]._p===undefined, o.wishes[0].name, o.tx.length===D.tx.length]; }"); check('T4 Gespeichert wird alles ausser Zwischenwerten', v == [True, 'Rad', True], v)
    v = p.evaluate("async()=>{ let n=0; const o=save; save=function(){ n++; return o.apply(this,arguments); }; for(const x of ['start','buchungen','budget']){ S.view=x; render(); } await new Promise(z=>setTimeout(z,1500)); const m=n; uiSichern(); const k=n; await new Promise(z=>setTimeout(z,300)); save=o; return [m,k]; }"); check('T5 Seitenwechsel speichert nicht jedes Mal, die Ansicht wird aber gesichert', v == [0, 1], v)
    v = p.evaluate("async()=>{ let n=0; const o=render; S.view='buchungen'; render(); await new Promise(z=>setTimeout(z,300)); txDialog(D.tx.find(t=>t.id==='z5')); await new Promise(z=>setTimeout(z,150)); render=function(){ n++; return o.apply(this,arguments); }; document.querySelector('#fn').value='Notiz'; document.querySelector('#dlg [data-dlg=ok]').click(); await new Promise(z=>setTimeout(z,1500)); render=o; return [n, D.tx.find(t=>t.id==='z5').n]; }"); check('T6 Buchung speichern zeichnet die Seite einmal', v == [1, 'Notiz'], v)
    v = p.evaluate("async()=>{ const d=syncPayload(D); return [await nasHashLang(d)===nasHash(d), await nasHashLang({...d,tx:[...d.tx].reverse()})===nasHash(d), nasStand()===nasStand()]; }"); check('T7 Fingerabdruck in Schritten ist derselbe', v == [True, True, True], v)
    p.evaluate("()=>save()"); p.wait_for_timeout(500); er2 = []; p.on('pageerror', lambda e: er2.append(str(e))); p.reload(); p.wait_for_timeout(2500)
    v = p.evaluate("()=>[typeof lfOk, typeof kvDaily, Array.isArray(ABO_BRANDS)||typeof ABO_BRANDS, D.tx.length>900, document.querySelector('#main').innerText.length>200]"); check('T8 Start ohne Passwort lädt alle Teile ohne Fehler', not er2 and v[0] == 'function' and v[1] == 'function' and v[3] and v[4], [v, er2[:2]])
    b.close()
print(f'{passed} bestanden, {len(fails)} Fehler'); import os; sys.stdout.flush(); os._exit(1 if fails else 0)
