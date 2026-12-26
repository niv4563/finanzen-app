#!/usr/bin/env python3
"""Tests für 2.0.0: Oberfläche (Menü mit Bereichen, alle Seiten erreichbar, keine doppelten Karten). Nur erfundene Testdaten.
Aufruf: python3 tests/ui2_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
SEED = r"""()=>{ D = blank(); const t0 = todayIso();
  const acc = (id,name,start,extra)=>Object.assign({id,name,kind:'asset',grp:'alltag',cur:'CHF',rate:0,startYm:'2025-10',start,out:0,outM:{},abos:false},extra||{});
  D.accounts = [acc('pk','Privatkonto',2400),acc('sp','Sparkonto',6000,{grp:'sparen'}),acc('kk','Kreditkarte',0),acc('bar','Bargeld',80),acc('s3','Säule 3a',18000,{grp:'vorsorge'})];
  for(const [id,name,group] of [['restaurant','Restaurant & Ausgang','freizeit'],['verkehr','Öffentlicher Verkehr','fix'],['kommunikation','Handy & Internet','fix'],['krankenkasse','Krankenkasse','fix'],['freizeit','Streaming & Medien','freizeit'],['ferien','Ferien','freizeit']]) if(!D.cats.some(c=>c.id===id)) D.cats.push({id,name,group,acc:null});
  let n=0; const add=(d,a,c,acc,nm,extra)=>D.tx.push(Object.assign({id:'d'+(n++),d,a:Math.abs(a),c,acc,n:nm},extra||{}));
  for(let m=0;m<15;m++){ const ym = dAdd('2025-10-01', m*31).slice(0,7); if(ym > t0.slice(0,7)) break;
    const D1=d=>ym+'-'+String(d).padStart(2,'0'); if(D1(25)<=t0) add(D1(25),5400,'_inc','pk','Lohn',{tm:'06:15:00'});
    if(D1(1)<=t0) add(D1(1),1650,'miete','pk','Miete'); if(D1(3)<=t0) add(D1(3),420,'krankenkasse','pk','Krankenkasse');
    if(D1(26)<=t0) D.tx.push({id:'u'+(n++),d:D1(26),a:900+((m*137)%500),c:'_transfer',acc:'pk',toAcc:'sp',n:'Sparen'});
    if(D1(27)<=t0) D.tx.push({id:'u'+(n++),d:D1(27),a:604,c:'_transfer',acc:'pk',toAcc:'s3',n:'Säule 3a'});
    for(let k=2;k<=28;k+=3){ const d=D1(k); if(d<=t0) add(d,25+((k*m*7)%90),'lebensmittel', k%2?'kk':'pk', k%3?'Migros':'Coop',{tm:String(8+(k*m)%12).padStart(2,'0')+':'+String((k*7)%60).padStart(2,'0')+':00'}); if(k%6===2 && d<=t0) add(d,12+(k%5)*4,'restaurant','pk','Café',{tm:'12:'+String(10+k).padStart(2,'0')+':00'}); }
    if(m===6 && D1(12)<=t0) add(D1(12),2300,'ferien','kk','Ferien');
    if(D1(28)<=t0) D.tx.push({id:'u'+(n++),d:D1(28),a:520+((m*53)%120),c:'_transfer',acc:'pk',toAcc:'kk',n:'Kreditkarte begleichen'}); }
  for(let m=0;m<15;m++){ const ym = dAdd('2025-10-01', m*31).slice(0,7); const D1=d=>ym+'-'+String(d).padStart(2,'0');
    if(D1(5)<=t0) add(D1(5), m<12?19.9:22.9,'freizeit','kk','Netflix',{pe:'Netflix'});
    if(D1(2)<=t0) add(D1(2),210,'verkehr','pk','SBB Streckenabo',{pe:'SBB Streckenabo'});
    if(D1(10)<=t0) add(D1(10),49,'kommunikation','pk','Swisscom Mobile',{pe:'Swisscom'});
    if(ym===t0.slice(0,7)) for(const dd of [4,9,11,15,17]) if(D1(dd)<=t0) add(D1(dd),60+dd*3,'restaurant','pk','Restaurant',{tm:'19:30:00'}); }
  D.settings.sparZiel = 1200; D.bills = [{id:'b1', creditor:'Steuerrechnung Kanton', amount:9800, due:'2026-12-23', status:'offen', cat:'steuern'}];
  D.plans = (D.plans||[]); D.plans.push({id:'lohn', name:'Lohn', amount:5400, day:25, type:'in', freq:'m', cat:'_inc', acc:'pk'});
  calc(); return true; }
"""
VIEWS = ['start','buchungen','rechnungen','konten','kalender','plan','steuern','budget','budgetedit','einkommen','geldfluss','kommend','plaene','abos','jahr','ziele','goennen','kaufen','wuensche','bericht','statistik','analyse','prognose','invest','coach','vorschau','empfehlungen','assistent','regeln','import','mbw','zuordnung','autoregeln','angaben','labels','daten','wallet','imgriff']
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:300])
with sync_playwright() as pw:
    b = pw.chromium.launch()
    for w, h, nm in [(1280, 900, 'PC'), (390, 844, 'Handy')]:
        ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block')
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
        p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
        p.clock.install(time=datetime.datetime(2026, 12, 18, 10, 0, 0))
        p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
        p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); S.view='start'; render(); }"); p.wait_for_timeout(300)
        if nm == 'PC':
            n = p.evaluate("()=>document.querySelectorAll('#nav1 a[data-go]').length")
            check('U1 PC-Menü hat 10 Einträge (vorher 18; «Konten» seit 2.25.0)', n == 10, n)
            reach = p.evaluate("([vs])=>{ const inHub = new Set(HUBS.flatMap(h=>h.tabs.map(t=>t[0]))); return vs.filter(v=>v!=='start' && !inHub.has(v)); }", [VIEWS])
            check('U2 Jede bisherige Seite ist über einen Bereich mit Reitern erreichbar', not reach, reach)
        else:
            tabs = p.evaluate("()=>[...document.querySelectorAll('#nav2 a')].map(a=>a.innerText.trim())")
            check('U3 Handy-Unterleiste: Start, Buchungen, Budget, Zahlungen, Analyse', tabs == ['Start', 'Buchungen', 'Budget', 'Zahlungen', 'Analyse'], tabs)
            order = p.evaluate("()=>[...document.querySelector('#main').children].map(e=>e.className.split(' ')[0])")
            check('U4 Handy-Startseite kurz: weitere Karten in «Mehr Übersicht»', 'agrid' not in order and 'hsum' not in order and order.count('card') <= 2, order)
        bad = []; lt = []; ab = []; dup = []
        for v in VIEWS:
            p.evaluate("([v])=>{ if($('#dlg').open) $('#dlg').close(); S.view=v; render(); }", [v]); p.wait_for_timeout(120)
            r = p.evaluate("""()=>{ const m=document.querySelector('#main'), t=m.innerText, h=hubOf(S.view), title=document.querySelector('header h1').textContent.trim();
              const vis = [...m.querySelectorAll('h2')].filter(x=>x.offsetParent && x.textContent.trim()===title);
              return {bad:/NaN|undefined/.test(t), lt:!!m.querySelector('.ltcard') && !['budget','start'].includes(S.view), ab:!!m.querySelector('#abhint') && S.view!=='start', tabs:!h || !!m.querySelector(':scope > .hubtabs'), dup:vis.length>0}; }""")
            if r['bad']: bad.append(v)
            if r['lt']: lt.append(v)
            if r['ab'] or not r['tabs']: ab.append(v)
            if r['dup']: dup.append(v)
        check(f'U5 {nm}: keine unfertigen Werte auf allen Seiten', not bad, bad)
        check(f'U6 {nm}: Karte «Lohn ist da» nur im Budget und auf der Startseite', not lt, lt)
        check(f'U7 {nm}: Hinweis «ohne Kontostand» nur auf der Startseite, Reiter überall da', not ab, ab)
        check(f'U8 {nm}: keine Überschrift, die den Titel der Kopfzeile wiederholt', not dup, dup)
        check(f'U9 {nm}: keine JavaScript-Fehler', not errs, errs)
        ctx.close()
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
