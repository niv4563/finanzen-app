#!/usr/bin/env python3
"""Tests für 1.99.16: Kontoverlauf (Tag/Stunde, Vormonat/Vorjahr) und «Im Griff». Nur erfundene Testdaten. Datum fest 18.12.2026.
Aufruf: python3 tests/griff_test.py www → Exit-Code 0 = alles in Ordnung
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

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:300])

def app(pw, w, h):
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': w, 'height': h}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 12, 18, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); S.view='start'; render(); }"); p.wait_for_timeout(300)
    return b, p, errs

with sync_playwright() as pw:
    b, p, errs = app(pw, 390, 844)
    # --- Kacheln und Kontoverlauf
    check('G1 Kleine Kacheln: 4 pro Reihe, vorne «Alle Konten»', p.evaluate("()=>{ const t=document.querySelector('#main .htiles.sm'); return !!t && t.firstElementChild.classList.contains('all') && getComputedStyle(t).gridTemplateColumns.split(' ').length===4; }"))
    p.click('#main .htiles .ht.all'); p.wait_for_timeout(300)
    check('G2 «Alle Konten» öffnet den Verlauf, Standard ein Monat mit Vormonat und Vorjahr', p.evaluate("()=>S.view==='kverlauf' && S.kvAcc==='all' && (S.kvPer||'mon')==='mon' && document.querySelectorAll('.kvchart svg path.l').length===3 && document.querySelector('header h1, .top h1, h1').innerText.includes('Alle Konten')"))
    same = p.evaluate("""()=>{ const a=D.accounts.find(x=>x.id==='pk'); D.bal.pk={d:'2026-11-30', v:9000}; calc(); const diff=[];
      for(let d='2026-10-01'; d<='2026-12-18'; d=dAdd(d,1)){ const x=kvDaily([a], d, d).get(d), y=balAt('pk', d); if(Math.abs(x-y)>0.005) diff.push([d,x,y]); }
      delete D.bal.pk; calc(); return diff; }""")
    check('G3 Tagesstände stimmen für jeden Tag mit der Kontostandrechnung der App überein', not same, same[:4])
    m = p.evaluate("""()=>{ const a=D.accounts.find(x=>x.id==='pk'), M=kvDaily([a],'2026-11-24','2026-11-26');
      return {a:M.get('2026-11-24'), b:M.get('2026-11-25'), now:kvNow(a), last:kvDaily([a],'2026-12-18','2026-12-18').get('2026-12-18')}; }""")
    check('G4 Lohn am 25. hebt den Stand genau an diesem Tag um 5400 (abzüglich Buchungen des Tages)', abs((m['b'] - m['a']) - 5400) < 200 and m['b'] - m['a'] > 5000 and abs(m['now'] - m['last']) < .01, m)
    p.evaluate("()=>{ S.kvAcc='pk'; S.kvPer='mon'; S.kvYm=null; render(); }"); p.wait_for_timeout(200)
    n = p.evaluate("()=>JSON.parse(document.querySelector('.kvchart svg').dataset.keys).length")
    check('G5 Monatsansicht Dezember hat 31 Tage, nur bis heute gezeichnet', n == 31 and p.evaluate("()=>document.querySelector('.kvchart circle.end')!=null"), n)
    p.click('[data-act="kvym"][data-n="-1"]'); p.wait_for_timeout(200)
    check('G6 Monat zurückblättern: November mit 30 Tagen', p.evaluate("()=>S.kvYm==='2026-11' && JSON.parse(document.querySelector('.kvchart svg').dataset.keys).length===30"))
    p.evaluate("()=>{ S.kvYm=null; S.kvDay='2026-12-14'; render(); }"); p.wait_for_timeout(200)
    day = p.evaluate("()=>{ const c=document.querySelector('.kvday'); return c ? {t:c.innerText, n:c.querySelectorAll('.kvtx').length, keys:JSON.parse(c.querySelector('svg').dataset.tips||'[]').length} : null; }")
    check('G7 Tag antippen: Tagesverlauf mit 25 Stundenpunkten und Buchungen mit Uhrzeit', day and day['keys'] == 25 and day['n'] >= 1 and ':' in day['t'], day)
    sp = p.evaluate("""()=>{ const accs=kvAccs('all'), c=kvSpend(accs,'2026-12-01','2026-12-18').reduce((s,x)=>s+x.v,0);
      const hand = D.tx.filter(t=>t.d>='2026-12-01'&&t.d<='2026-12-18'&&!isTr(t)&&t.c!=='_inc').reduce((s,t)=>s+t.a,0); return {c, hand}; }""")
    check('G8 «Ausgaben im Griff»: Summe ohne Umbuchungen = Handrechnung', abs(sp['c'] - sp['hand']) < .01, sp)
    for per in ['90', '182', '365', 'all']:
        p.evaluate(f"()=>{{ S.kvPer='{per}'; S.kvDay=null; render(); }}")
    check('G9 Alle Zeiträume zeichnen ohne Fehler', p.evaluate("()=>!!document.querySelector('.kvchart svg')") and not errs, errs)
    # --- Im Griff
    p.evaluate("()=>{ S.view='start'; S.stab='konten'; render(); }"); p.wait_for_timeout(300)
    check('G10 Startseite: Karte «Im Griff» unter den Kacheln', p.evaluate("()=>{ const g=document.querySelector('#main > .igshort'); return !!g && g.previousElementSibling.classList.contains('htiles'); }"))
    t = p.evaluate("()=>igTempo()")
    check('G11 Tempo: Warnung bei +26 % gegenüber Vormonat, Restaurant legt am meisten zu', t['warn'] and 20 < t['pct'] < 35 and 'Restaurant' in t['top']['n'], t)
    mi = p.evaluate("()=>igMinus().map(x=>({a:x.a.id, d:x.first.d}))")
    check('G12 Minus-Warnung: Privatkonto wegen der Steuerrechnung', any(x['a'] == 'pk' for x in mi), mi)
    p.evaluate("()=>{ D.bills=[]; calc(); }"); mi2 = p.evaluate("()=>igMinus().length")
    check('G13 Ohne die Rechnung keine Minus-Warnung (Lohn zählt nicht als Ausgabe)', mi2 == 0, mi2)
    ab = p.evaluate("()=>igAbos().map(x=>({n:x.name, up:x.up, prev:x.prev, last:x.last, year:Math.round(x.year), hint:x.hint}))")
    nf = next((x for x in ab if x['n'] == 'Netflix'), None); sbb = next((x for x in ab if 'SBB' in x['n']), None)
    check('G14 Abos: Netflix mit Preiserhöhung 19.90 → 22.90 erkannt', nf and nf['up'] and abs(nf['prev'] - 19.9) < .01 and abs(nf['last'] - 22.9) < .01, ab)
    check('G15 Jahreskosten Streckenabo ≈ 12 × 210', sbb and abs(sbb['year'] - 2555) <= 5 and sbb['hint'], sbb)
    p.evaluate("()=>{ S.view='imgriff'; render(); if($('#dlg').open) $('#dlg').close(); }"); p.wait_for_timeout(200)
    key = p.evaluate("()=>igAbos().find(x=>/SBB/.test(x.name)).key")
    p.fill(f'[data-igyear="{key}"]', '2290'); p.dispatch_event(f'[data-igyear="{key}"]', 'change'); p.wait_for_timeout(200)
    txt16 = p.inner_text('#main'); check('G16 Jahrespreis 2290 → «Jährlich zahlen spart CHF 265», gespeichert', 'spart CHF 265' in txt16 and p.evaluate(f"()=>D.settings.igYear['{key}']===2290"), [l for l in txt16.split(chr(10)) if 'spart' in l or 'Monatlich' in l])
    fx = p.evaluate("()=>{ const f=igFix(); return {fix:Math.round(f.avg3.fix), var:Math.round(f.avg3.var)}; }")
    check('G17 Fix oder beeinflussbar: Miete, Krankenkasse, Abo im fixen Teil', fx['fix'] > 2200 and fx['var'] > 0, fx)
    sv = p.evaluate("()=>{ const s=igSaved(); return {names:s.accs.map(a=>a.id).sort(), goal:s.goal, avg3:Math.round(s.avg3)}; }")
    check('G18 Gespart: Spar- und Vorsorgekonten, Sparziel 1200', 'sp' in sv['names'] and 's3' in sv['names'] and 'pk' not in sv['names'] and sv['goal'] == 1200 and sv['avg3'] > 1000, sv)
    p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }"); p.click('[data-act="igziel"]'); p.wait_for_timeout(150); p.fill('#igz', '1500'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(200)
    check('G19 Sparziel ändern über den Dialog', p.evaluate("()=>D.settings.sparZiel===1500"))
    d = p.evaluate("()=>{ const x=igDaily(); return x && {per:x.perDay, left:x.left, free:x.free}; }")
    check('G20 Tagesbudget ist eine Zahl und nie NaN', d and all(isinstance(d[k], (int, float)) for k in d), d)
    body = p.inner_text('body')
    check('G21 Keine unfertigen Werte auf «Im Griff»', not any(w in body for w in ['NaN', 'undefined', 'Infinity']))
    check('G22 Keine JavaScript-Fehler (Handy)', not errs, errs)
    b.close()
    b, p, errs = app(pw, 1280, 900)
    p.evaluate("()=>{ S.view='imgriff'; render(); }"); p.wait_for_timeout(200)
    check('G23 PC: «Im Griff» und Kontoverlauf laufen ohne Fehler', p.evaluate("()=>document.querySelectorAll('#main .card').length>=6") and not errs, errs)
    p.evaluate("()=>{ S.view='kverlauf'; S.kvAcc='all'; render(); }")
    check('G24 PC: Startseite unverändert ohne Handy-Kacheln', p.evaluate("()=>{ S.view='start'; render(); return !document.querySelector('#main .htiles'); }") and not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
