#!/usr/bin/env python3
"""Notgroschen über alle Monate, Fixkosten gedeckt (2.17.0). Nur erfundene Testdaten. Aufruf: python3 tests/notgroschen_test.py www [Bild]"""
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
    los = lambda v: (p.evaluate("v=>{ const g=document.querySelector('#dlg'); if(g.open) g.close(); calc(); S.view=v; render(); }", v), p.wait_for_timeout(200))
    BASIS = """o=>{ D.tx=[]; D.plans=[]; D.yearly=[]; D.settings.notMonate=3; delete D.settings.ntgFix; delete D.settings.ntgArt; const cat=(n,g)=>{ let c=D.cats.find(c=>c.name===n); if(!c){ c={id:'k'+n,name:n,group:g,freq:'m',topf:false,accum:false}; D.cats.push(c); } c.group=g; return c.id; };
      const mi=cat('Miete','fix'), es=cat('Lebensmittel','leben'), st=cat('Gemeindesteuer','leben'), au=cat('Autokauf','freizeit'); let i=0; const X=(ym,c,v,x={})=>D.tx.push({id:'n'+i++,d:ym+'-10',c,a:v,sa:-v,n:'Muster '+c,imp:true,bacc:'pf',acc:'pf',...x});
      for(let k=1;k<=24;k++){ const ym=ymAdd(TODAY,-k); X(ym,mi,1000); X(ym,es,k<=6?200:800); if(k===3||k===15) X(ym,st,2400); } if(o?.auto) X(ymAdd(TODAY,-8),au,30000); X(ymAdd(TODAY,-2),BK_TRANSFER,9000); calc(); }"""
    B = lambda: p.evaluate("()=>{ calc(); const b=ntgBasis(); return {alle:b.alle,fix:b.fix,basis:b.basis,m:b.monate,einmal:b.einmal,L:Object.fromEntries(b.L.map(x=>[x.n,x.v])),z:[ntgCore().target,ntgInfo().tgt,C.reserveZiel,stTarget()]}; }")
    p.evaluate(SEED); zu(); p.evaluate(BASIS); r = B(); ges = lambda e: round((23 * 1000 + 6 * 200 + 17 * 800 + 2 * 2400 + e) / 23, 2)
    check('N1 Durchschnitt über alle vollen Monate, nicht nur die letzten sechs', r['m'] == 23 and abs(r['alle'] - ges(0)) < 0.02, (r, ges(0)))
    check('N2 Überall dasselbe Ziel: 3 × Grundlage', len(set(r['z'])) == 1 and abs(r['z'][0] - round(r['basis'] * 3 / 100) * 100) <= 100, r)
    check('N3 Überträge zwischen eigenen Konten zählen nicht', r['alle'] < 2000, r)
    check('N4 Fixkosten: Miete voll, Steuern auf den Monat umgerechnet', r['L'].get('Miete') == 1000 and 250 < r['L'].get('Gemeindesteuer', 0) < 330 and 'Lebensmittel' not in r['L'], r['L'])
    p.evaluate(BASIS, {'auto': True}); r = B(); check('N5 Ein einmaliger Autokauf verfälscht nichts', abs(r['alle'] - ges(0)) < 0.02 and r['einmal'] == 30000, r)
    p.evaluate(BASIS); p.evaluate("()=>{ const m=D.cats.find(c=>c.name==='Miete').id; D.plans=[{id:'q',name:'Miete neu',type:'out',amount:2600,day:1,from:TODAY,freq:'M',cat:m,acc:'pf'}]; calc(); }"); r = B()
    check('N6 Heutige Fixkosten höher als der Durchschnitt: Notgroschen deckt sie trotzdem ganz', r['L']['Miete'] == 2600 and r['basis'] == r['fix'] and r['fix'] > r['alle'] and r['z'][0] >= 3 * r['fix'] - 50, r)
    p.evaluate("()=>{ D.plans=[]; D.yearly=[{id:'y',name:'Hausratversicherung',amount:1200,month:3,mode:'verteilt',startYm:'2025-01',from:'2025-01'}]; calc(); }"); r = B(); check('N7 Jahreskosten zählen mit einem Zwölftel', r['L'].get('Hausratversicherung') == 100, r['L'])
    p.evaluate(BASIS); p.evaluate("()=>{ const c=D.cats.find(c=>c.name==='Miete').id; D.tx=D.tx.filter(t=>t.c!==c||t.d<ymAdd(TODAY,-16)); calc(); }"); r = B(); check('N8 Längst beendete Kosten zählen nicht mehr als Fixkosten', 'Miete' not in r['L'], r['L'])
    p.evaluate(BASIS); los('ziele'); t = p.inner_text('#nbkarte'); check('N9 Rechnung ist sichtbar', 'alle 23 Monate' in t and 'Fixkosten pro Monat' in t and 'Vorhanden' in t, t)
    p.click('#nbdet summary'); p.wait_for_timeout(150)
    if shot: p.screenshot(path=shot + '1.png')
    p.locator('.nbf:has-text("Gemeindesteuer") input').click(); p.wait_for_timeout(250); r = B(); check('N10 Ein Posten lässt sich ausschalten', 'Gemeindesteuer' not in r['L'] and 'zählt nicht' in p.inner_text('#nbkarte'), r['L'])
    p.locator('.nbf:has-text("Gemeindesteuer") input').click(); p.wait_for_timeout(250); check('N11 … und wieder einschalten', 'Gemeindesteuer' in B()['L'])
    p.select_option('#nbneu', label='Lebensmittel'); p.wait_for_timeout(250); check('N12 Weitere Kategorie als Fixkosten', 'Lebensmittel' in B()['L'], B()['L'])
    p.click('[data-act=nbart][data-v=fix]'); p.wait_for_timeout(250); r = B(); check('N13 Umschalten auf «Nur Fixkosten» gilt überall', r['basis'] == r['fix'] and len(set(r['z'])) == 1, r)
    p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); }"); check('N14 Wahl bleibt nach dem Laden', B()['z'] == r['z'])
    p.evaluate("()=>{ D.tx=[]; D.plans=[]; D.yearly=[]; }"); los('ziele'); check('N15 Ohne Buchungen kein Fehler', B()['alle'] == 0)
    p.evaluate(BASIS); p.set_viewport_size({'width': 390, 'height': 844}); los('ziele'); check('N16 Handy: nichts ragt hinaus', p.evaluate("()=>document.documentElement.scrollWidth<=innerWidth+1"))
    if shot: p.screenshot(path=shot + '2.png')
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
