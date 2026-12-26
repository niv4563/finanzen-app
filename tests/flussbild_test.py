#!/usr/bin/env python3
"""Geldfluss-Brett geordnet und Wechsel vom Monats- zum Jahresabo (2.24.0). Nur erfundene Testdaten. Aufruf: python3 tests/flussbild_test.py www [Bild]"""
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
    p.evaluate("""()=>{ const m=TODAY, A=(id,name,grp)=>D.accounts.push({id,name,kind:grp==='karte'?'debt':'asset',grp,cur:'CHF',rate:0,startYm:'2025-01',start:0,out:0,outM:{},abos:false,liquid:true}); A('karte1','Karte Muster','karte');
      const set=(n,g,v)=>{ let c=D.cats.find(c=>c.name===n); if(!c){ c={id:'q'+bkNorm(n).replace(/ /g,''),name:n,freq:'m',topf:false,accum:false}; D.cats.push(c); } c.group=g; (D.plan[c.id]??={})[m]=v; return c.id; }; D.plan={}; (D.income??={})[m]=5000;
      set('Mietzins','fix',1500); set('Prämie','fix',400); set('Lebensmittel','leben',600); set('Restaurant','freizeit',200); set('Notgroschen','spar',300);
      const tr=(to,v)=>(D.plans??=[]).push({id:'p'+uid(),type:'tr',name:'x',amount:v,freq:'M',start:m+'-05',day:5,acc:mainAcc().id,to,cat:BK_TRANSFER,match:''}); tr('spa',300); tr('karte1',450); S.undo=null; calc(); save(); S.view='geldfluss'; render(); }"""); p.wait_for_timeout(300); zu()
    M = p.evaluate("()=>{ const m=gfModell(flYm()), r=m.roots[0]; return {n:m.roots.length, v:r.v, k:r.kids.map(k=>[k.n,Math.round(k.v),k.kids.map(x=>x.n)]), karte:m.karte, dop:m.doppelt, over:m.over}; }"); N = {k[0]: k for k in M['k']}
    check('F1 Einkommen und Bereiche stimmen mit dem Budget', M['v'] == 5000 and N['Fixkosten'][1] == 1900 and N['Grundbedürfnisse'][1] == 600, M)
    check('F2 Grösster Posten zuoberst, der Rest zuletzt', [k[1] for k in M['k'][:-1]] == sorted([k[1] for k in M['k'][:-1]], reverse=True) and M['k'][-1][0] == 'Noch nicht verteilt' and N['Fixkosten'][2] == ['Mietzins', 'Prämie'], M)
    check('F3 Kreditkarte und gleiches Sparziel nicht doppelt', M['karte'] == 450 and M['dop'] == 300 and M['over'] == 0 and sum(k[1] for k in M['k']) == 5000, M)
    p.click('#main [data-act=flauto]'); p.wait_for_timeout(1200)
    if H(): p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(1200)
    p.wait_for_timeout(2500); zu(); p.evaluate("()=>render()"); p.wait_for_timeout(200)
    MESS = """()=>{ const R=[...document.querySelectorAll('#flw .fnode, #flw .fbox')].map(e=>({n:e.dataset.n||e.dataset.b,r:e.getBoundingClientRect()})), in2=(a,b,m)=>a.left<b.right-m&&b.left<a.right-m&&a.top<b.bottom-m&&b.top<a.bottom-m, o=[], d=[], l=[]; for(let i=0;i<R.length;i++) for(let j=i+1;j<R.length;j++) if(in2(R[i].r,R[j].r,1)) o.push(R[i].n+'|'+R[j].n);
      for(const e of document.querySelectorAll('#flw svg.fls path.fwl')){ const M=e.getScreenCTM(), L=e.getTotalLength(); for(let k=6;k<L-6;k+=6){ const q=e.getPointAtLength(k).matrixTransform(M); const x=R.find(z=>q.x>z.r.left+3&&q.x<z.r.right-3&&q.y>z.r.top+3&&q.y<z.r.bottom-3); if(x){ d.push(x.n); break; } } }
      const T=[...document.querySelectorAll('#flw .fwt b')].map(e=>e.getBoundingClientRect()); for(let i=0;i<T.length;i++) for(let j=i+1;j<T.length;j++) if(in2(T[i],T[j],1)) l.push(i+'|'+j);
      const c=document.querySelector('#flc').getBoundingClientRect(), raus=R.filter(z=>z.r.left<c.left-1||z.r.right>c.right+1||z.r.top<c.top-1||z.r.bottom>c.bottom+1).map(z=>z.n), M=document.querySelector('#main > .hubtabs'); return {n:R.length, dr:document.querySelectorAll('#flw .fw').length, o, d, l, raus, vorn:!!M?.nextElementSibling?.querySelector?.('[data-act=undo]')||!!M?.nextElementSibling?.classList.contains('flbar')}; }"""
    G = p.evaluate(MESS); check('F4 Brett mit Kästchen und Drähten: nichts überdeckt sich, kein Draht läuft hinter einem Kästchen', G['n'] >= 5 and G['dr'] >= 4 and not G['o'] and not G['d'], G)
    check('F5 Beträge überdecken sich nicht, alles ist ohne Schieben sichtbar, Brett zuoberst', not G['l'] and not G['raus'] and G['vorn'], G)
    if shot: p.screenshot(path=shot, full_page=True)
    kanten = p.evaluate("()=>JSON.stringify(FL().edges)"); p.evaluate("()=>{ const F=FL(); F.nodes.forEach((n,i)=>{ n.x=37*i%400; n.y=91*i%500; }); fbList().forEach(b=>{b.x=60;b.y=80;}); delete F.koV; delete F.koP; S.undo=null; save(); window.alt0=JSON.stringify(F.nodes.map(n=>[n.id,n.x,n.y])); render(); }"); p.wait_for_timeout(300); G = p.evaluate(MESS)
    check('F6 Bestehendes, unordentliches Brett wird einmal geordnet, Verbindungen bleiben gleich', not G['o'] and not G['d'] and p.evaluate("()=>JSON.stringify(FL().edges)") == kanten, G)
    p.click('#main [data-act=undo]'); p.wait_for_timeout(300); check('F6b Rückgängig bringt die alte Anordnung und sie bleibt', p.evaluate("()=>{ render(); return !FL().koP; }"))
    p.click('#main [data-act=fllay]'); p.wait_for_timeout(300); G = p.evaluate(MESS); check('F6c «Anordnen» ordnet wieder', not G['o'] and not G['d'], G)
    p.click('#main [data-act=flzoom][data-d="1.15"]'); Z = p.evaluate("()=>{ const a=S.flView.z; render(); return [a,S.flView.z]; }"); check('F6e Eigener Zoom bleibt beim Neuzeichnen', Z[0] == Z[1], Z)
    V = p.evaluate("()=>{ const n=FL().nodes.find(n=>n.t==='acc'); n.x+=37; n.y-=19; const a=[n.x,n.y]; save(); render(); render(); return [a,[n.x,n.y]]; }"); check('F6d Von Hand Verschobenes bleibt liegen', V[0] == V[1], V)
    p.set_viewport_size({'width': 390, 'height': 844}); p.evaluate("()=>render()"); p.wait_for_timeout(300); X = p.evaluate("()=>[!!document.querySelector('.gfl'), document.querySelectorAll('.gfl section').length, document.documentElement.scrollWidth-innerWidth]"); check('F7 Handy: Liste von oben nach unten ohne Querrollen', X[0] and X[1] == len(M['k']) and X[2] <= 0, X); p.set_viewport_size({'width': 1300, 'height': 900})
    V = p.evaluate("()=>{ const F=FL(), o=JSON.stringify(D.flow), m=flYm(), c=D.cats.find(c=>c.name==='Notgroschen').id; F.nodes=[{id:'i',t:'inc',ref:'lohn',x:0,y:0},{id:'a',t:'acc',ref:mainAcc().id,x:0,y:0},{id:'s',t:'acc',ref:'spa',x:0,y:0}]; F.edges=[{id:'e1',f:'i',t:'a',mode:'rest'},{id:'e2',f:'a',t:'s',mode:'kat',cats:[c]}]; const r=gfModell(m).roots, k=r[0]?.kids.find(k=>k.acc==='spa'); D.flow=JSON.parse(o||'null'); return [r.length, k&&k.v]; }"); check('F8 Verbindung und geplanter Übertrag aufs gleiche Konto zählen einmal', V == [1, 300], V)
    # Wechsel vom Monats- zum Jahresabo
    ABO = """(o)=>{ const c=D.cats.find(c=>c.name==='Öffentliche Verkehrsmittel').id; D.tx=D.tx.filter(t=>!String(t.id).startsWith('abo')); const T=(id,d,v)=>D.tx.push({id:'abo'+id,d,c,a:v,sa:-v,n:'Bahn Muster',acc:mainAcc().id,man:true}); for(let i=0;i<o.n;i++) T(i, ymAdd('2026-11',-i)+'-08', 90); T('j','2026-12-20',o.j); if(o.mt) T('m','2026-12-22',90); D.settings.jwNein={}; D.plan[c]={}; for(let i=0;i<14;i++) D.plan[c][ymAdd('2026-12',i)]=100; D.plans=(D.plans||[]).filter(p=>p.cat!==c&&!/^Rücklage/.test(p.name)); D.plans.push({id:'palt',type:'out',name:'Monatsabo',amount:90,freq:'M',start:'2026-01-08',day:8,acc:mainAcc().id,cat:c,match:''}); calc(); save(); S.view='start'; render(); return [jwFinden().length, !!document.querySelector('#jwk')]; }"""
    check('J1 Wechsel erkannt, Karte auf der Startseite', p.evaluate(ABO, {'n': 9, 'j': 850}) == [1, True])
    check('J2 Zu wenige Monate, zu grosser Kauf oder Monatsabo läuft weiter: keine Karte', [p.evaluate(ABO, x)[0] for x in ({'n': 3, 'j': 850}, {'n': 9, 'j': 2500}, {'n': 9, 'j': 850, 'mt': 1})] == [0, 0, 0])
    p.evaluate(ABO, {'n': 9, 'j': 850}); zu(); p.click('[data-act=jwja]'); p.wait_for_timeout(150); d = p.evaluate("()=>[document.querySelector('#jwv').value, document.querySelector('#jwz').value, document.querySelector('#jwd').value, document.querySelector('#dlgbody').textContent]")
    check('J3 Betrag, Sparkonto und Datum vorbelegt, Hinweis auf die Bank', d[0].startswith('90') and d[1] == 'spar' and d[2].startswith('2027-01') and 'Dauerauftrag' in d[3], d)
    n = p.evaluate("()=>D.tx.length"); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300)
    E = p.evaluate("()=>{ const c=D.cats.find(c=>c.name==='Öffentliche Verkehrsmittel').id, t=D.plans.find(p=>/^Rücklage/.test(p.name)), j=D.plans.find(p=>p.freq==='J'&&p.cat===c); return {t:[t?.type,t?.amount,t?.acc===mainAcc().id,t?.to], j:[j?.amount,j?.start], alt:D.plans.find(p=>p.id==='palt').off, b:[D.plan[c]['2026-12'],D.plan[c]['2027-01'],D.plan[c]['2027-12'],D.plan[c]['2028-01']], n:D.tx.length, k:!!document.querySelector('#jwk')}; }")
    check('J4 Übertrag, nächstes Jahresabo und Budget eingerichtet', E['t'] == ['tr', 90, True, 'spar'] and E['j'] == [850, '2027-12-20'] and E['alt'] is True and E['b'][:3] == [100, 10, 10], E)
    check('J5 Keine Buchung erfunden, Karte weg', E['n'] == n and not E['k'], E)
    u = p.locator('#main [data-act=undo]:visible').count(); p.evaluate("()=>document.querySelector('#main [data-act=undo]')?.click()"); p.wait_for_timeout(200); U = p.evaluate("()=>[D.plans.some(p=>/^Rücklage/.test(p.name)), !!D.plans.find(p=>p.id==='palt').off, !!document.querySelector('#jwk')]"); check('J5b Rückgängig stellt alles wieder her', u == 1 and U == [False, False, True], (u, U))
    p.evaluate(ABO, {'n': 9, 'j': 850}); zu(); p.click('[data-act=jwnein]'); p.wait_for_timeout(150); p.evaluate("()=>render()"); check('J6 «Nein danke» bleibt', p.locator('#jwk').count() == 0)
    check('Z Keine Fehler', not errs, errs); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
