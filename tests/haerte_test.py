#!/usr/bin/env python3
"""Härtetest: zufällige Monate gegen eine unabhängig gerechnete «Bank» (in Rappen).
Viele gleiche Beträge an nahen Tagen, überlappende, wiederholte und verkehrt gereihte Dateien, halbe Tage, Barbezüge von
Hand vor und nach der Bankdatei, Löschen, Ändern, Neuladen. Nach jedem Schritt muss jedes Konto auf den Rappen stimmen.
Nur erfundene Testdaten. Aufruf: python3 tests/haerte_test.py www [Anzahl Monate] [erster Startwert] → Exit-Code 0 = in Ordnung"""
import random, sys, threading, functools, http.server, socketserver, pathlib, datetime, tempfile
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
tmp = tempfile.mkdtemp()
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:700])
N = int(sys.argv[2]) if len(sys.argv) > 2 else 12; FIRST = int(sys.argv[3]) if len(sys.argv) > 3 else 1
de = lambda d: '.'.join(reversed(d.split('-')))
D0 = datetime.date(2026, 11, 30); day = lambda n: (D0 + datetime.timedelta(days=n)).isoformat()
def pf(rows, asc=False):
    L = ['Datum von:;="01.11.2026"','Datum bis:;="31.12.2026"','Kategorie:;="Alle"','Konto:;="CH0000000000000000001"','Währung:;="CHF"','','Datum;Bewegungstyp;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie','']
    for d, t, r in (rows if asc else rows[::-1]): L.append(f'{de(d)};Buchung;"{t}";{r/100 if r>0 else ""};{r/100 if r<0 else ""};;')
    return '\ufeff' + '\n'.join(L) + '\n\n\nDisclaimer:\nTesttext.\n'
def ubs(rows, end):
    L = ['Kontonummer:;0000 00000000.01;','IBAN:;CH00 0000 0000 0000 0000 2;','Von:;2026-12-01;','Bis:;2026-12-31;','Anfangssaldo:;0.00;',f'Schlusssaldo:;{end/100:.2f};','Bewertet in:;CHF;',f'Anzahl Transaktionen in diesem Zeitraum:;{len(rows)};','','Abschlussdatum;Abschlusszeit;Buchungsdatum;Valutadatum;Währung;Belastung;Gutschrift;Einzelbetrag;Saldo;Transaktions-Nr.;Beschreibung1;Beschreibung2;Beschreibung3;Fussnoten;']
    s = end
    for k, (d, t, r) in enumerate(rows[::-1]): L.append(f'{d};;{d};{d};CHF;{f"{r/100:.2f}" if r<0 else ""};{f"{r/100:.2f}" if r>0 else ""};;{s/100:.2f};T{len(rows)-k};"{t}";"";"";;'); s -= r
    return '\n'.join(L) + '\n'
JS = r"""()=>{ window.zz=ms=>new Promise(r=>setTimeout(r,ms)); window.HT={
  dlg:()=>document.querySelector('#dlg'), shut(){ const g=this.dlg(); if(g&&g.open) g.close(); },
  async up(txt,acc){ this.shut(); await zz(5); await bkUpRun([new File([txt],'t.csv',{type:'text/csv'})],acc);
    for(let i=0;i<60;i++){ await zz(15); const g=this.dlg(); if(!g?.open) continue; const h=g.querySelector('h3')?.textContent||'';
      if(h.startsWith('Import fertig')){ await zz(100); const t=document.querySelector('#dlgbody').innerText; this.shut(); return t; }
      g.querySelectorAll('select').forEach(s=>{ if([...s.options].some(o=>o.value===acc)) s.value=acc; });
      g.querySelector('[data-dlg=ok]')?.click(); await zz(50); }
    const t=this.dlg()?.innerText||''; this.shut(); return 'KEIN ABSCHLUSS: '+t.slice(0,200); },
  async hand(d,a,from,to,same){ this.shut(); await zz(5); txDialog(null); await zz(40); const q=s=>document.querySelector(s);
    if(to){ q('.ttype [data-tt=tr]').click(); await zz(20); }
    q('#fa').value=a; q('#fd').value=d; q('#fk').value=from; if(to) q('#fto').value=to; else { const s=q('#fc'); s.value=[...s.options].find(o=>o.value&&!o.value.startsWith('_')).value; }
    const n=new Set(D.tx.map(t=>t.id)); q('#dlg [data-dlg=ok]').click(); await zz(30); const id=D.tx.find(t=>!n.has(t.id))?.id; await zz(110);
    let ask=false; if(this.dlg()?.open && /dieselbe Zahlung/.test(this.dlg().innerText)){ ask=true; q(`#dlg [data-dlg=${same?'ok':'cancel'}]`).click(); await zz(50); } this.shut(); return {id,ask}; },
  val(){ return Object.fromEntries(D.accounts.map(a=>[a.id,Math.round(accValRaw(a)*100)])); } }; }"""
SEED = """()=>{ HT.shut(); D=blank(); (D.flags??={}).cls1=true; const acc=(id,name,grp)=>({id,name,kind:'asset',grp,cur:'CHF',rate:0,startYm:'2026-01',start:0,out:0,outM:{},abos:false});
  const m=D.accounts.find(a=>a.id==='pf'); if(m) Object.assign(m,{name:'Testkonto Privat',start:0,startYm:'2026-01'}); else D.accounts.push(acc('pf','Testkonto Privat','alltag'));
  D.accounts=D.accounts.filter(a=>a.id==='pf'||a.main); D.accounts.push(acc('sp','Testkonto Sparen','sparen'),acc('bar','Bargeld','alltag')); calc();
  S.view='start'; render(); for(const [k,v] of [['pf',5000],['sp',8000],['bar',300]]) ksApply(k,v,'2026-11-30'); calc(); S.view='start'; }"""
TX = [('KAUF TESTKAFFEE',-450),('KAUF TESTKAFFEE',-450),('KAUF TESTLADEN A',-1200),('KAUF TESTLADEN B',-1200),('KAUF TESTLADEN A',-3995),('TESTBAHN BILLETT',-680),('TESTBAHN BILLETT',-680),
      ('GUTSCHRIFT TESTPERSON',2000),('GUTSCHRIFT TESTPERSON',450),('LASTSCHRIFT TESTABO',-1290),('KAUF TESTMARKT',-8765)]
def month(p, seed):
    R = random.Random(seed); log = []; bank = {'pf': 500000, 'sp': 800000, 'bar': 30000}
    rows = {'pf': [], 'sp': []}; files = []; cash = []; pend = 0        # pend: Bezug von Hand, Bankzeile noch nicht hochgeladen
    upto = 0; p.clock.set_system_time(datetime.datetime(2026, 11, 30, 19)); p.evaluate(SEED); known = 0
    def cmp(step, full):
        v, top = p.evaluate("()=>{ calc(); const v=HT.val(), M=stMap(D.accounts.map(a=>a.id)), top={}; for(const [k,m] of M) if(m.n===0) top[k.split('|')[1]]=Math.round(m.v*100); return [v,top]; }")
        for k, x in top.items():
            if x != v[k]: return f'Startwert {seed}, {step}: oberste Zeile {k} zeigt {x}, Kontostand {v[k]}'
        want = dict(bank)
        if not full: v.pop('pf'); want.pop('pf')
        want['sp'] = spk[0]
        bad = {k: (v.get(k), want[k]) for k in want if v.get(k) != want[k]}
        return f'Startwert {seed}, {step}: App/Bank {bad} | ' + ' / '.join(log[-9:]) if bad else None
    spk = [800000]
    def cut(back):      # Banken liefern ganze Tage. Mitten im Tag beginnt eine Datei nur bei der Zeilengrenze (z. B. 50), dann ist dieser Tag längst hochgeladen
        L = rows['pf']; lo = max(0, known - back)
        if lo < len(L) and lo and L[lo][0] == L[lo - 1][0] and sum(1 for x in L[:known] if x[0] == L[lo][0]) < sum(1 for x in L if x[0] == L[lo][0]):
            while lo and L[lo - 1][0] == L[lo][0]: lo -= 1
        return lo
    for n in range(1, 29):
        d = day(n); p.clock.set_system_time(datetime.datetime.fromisoformat(d + 'T19:00:00'))
        for half in range(2):
            for _ in range(R.choice([0, 0, 1, 1, 2, 3])):
                t, r = R.choice(TX); rows['pf'].append((d, t, r)); bank['pf'] += r
            if n == 25 and half: rows['pf'].append((d, 'LOHN TESTFIRMA', 512345)); bank['pf'] += 512345
            if R.random() < .06: x = R.choice([10000, 25000]); rows['pf'].append((d, 'DAUERAUFTRAG TESTSPAREN', -x)); rows['sp'].append((d, 'GUTSCHRIFT TESTUMZUG', x)); bank['pf'] -= x; bank['sp'] += x
            if R.random() < .15:
                x = R.choice([5000, 10000]); rows['pf'].append((d, 'BARGELDBEZUG', -x)); bank['pf'] -= x; first = R.random() < .5
                if not first: log.append(f'{d} Datei mit Bezug'); p.evaluate("([t,a])=>HT.up(t,a)", [pf(rows['pf'][cut(R.randint(0, 6)):]), 'pf']); known = len(rows['pf'])
                q = p.evaluate("([d,a,f,t,s])=>HT.hand(d,a,f,t,s)", [d, x / 100, 'pf', 'bar', not first]); bank['bar'] += x; log.append(f'{d} Bezug {x/100} von Hand {"vor" if first else "nach"} Datei, gefragt {q["ask"]}')
                e = cmp('Bezug', not first)
                if e: return e
            a = R.random()
            if a < .22:
                x = R.choice([350, 450, 1200, 2215]); back = R.choice([0, 0, 1, 3]); q = p.evaluate("([d,a,f])=>HT.hand(d,a,f)", [day(max(1, n - back)), x / 100, 'bar']); bank['bar'] -= x; cash.append([q['id'], x]); log.append(f'{d} Bar {x/100}')
            elif a < .28 and cash:
                c = cash.pop(R.randrange(len(cash))); p.evaluate("(i)=>{ markDel(i); D.tx=D.tx.filter(t=>t.id!==i); }", c[0]); bank['bar'] += c[1]; log.append(f'{d} Bar gelöscht')
            elif a < .33 and cash:
                c = R.choice(cash); x = R.choice([100, 995, 4005]); p.evaluate("([i,a])=>{ D.tx.find(t=>t.id===i).a=a; }", [c[0], x / 100]); bank['bar'] += c[1] - x; c[1] = x; log.append(f'{d} Bar geändert')
            elif a < .37: p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); }"); log.append(f'{d} neu geladen')
            elif a < .40: p.evaluate("([v,d])=>ksApply('bar',v,d)", [bank['bar'] / 100, d]); cash.clear(); log.append(f'{d} Bargeld gezählt')      # gezählt gilt: spätere Korrekturen davor ändern nichts mehr
            if R.random() < .3:
                lo = cut(R.choice([0, 0, 1, 2, 4, 9])); part = rows['pf'][lo:]
                if part:
                    f = pf(part, R.random() < .3); files.append(f); known = len(rows['pf']); r = p.evaluate("([t,a])=>HT.up(t,a)", [f, 'pf']); log.append(f'{d} Datei ab Zeile {lo} ({len(part)})')
                    if 'KEIN' in r: return f'Startwert {seed}: {r}'
                    e = cmp('Datei', True)
                    if e: return e
            if files and R.random() < .1:
                p.evaluate("([t,a])=>HT.up(t,a)", [R.choice(files), 'pf']); log.append(f'{d} alte Datei nochmals')
            if rows['sp'] and R.random() < .12: p.evaluate("([t,a])=>HT.up(t,a)", [ubs(rows['sp'], bank['sp']), 'sp']); spk[0] = bank['sp']; log.append(f'{d} Sparen')
            e = cmp('Schritt', known == len(rows['pf']))
            if e: return e
    p.evaluate("([t,a])=>HT.up(t,a)", [pf(rows['pf']), 'pf']); log.append('ganzer Monat nochmals'); e = cmp('Schluss', True)
    if e: return e
    # Stand am Ende jedes Tages und Saldo jeder Sparkonto-Zeile gegen die Bank
    end, s = {}, 500000
    for d, t, r in rows['pf']: s += r; end[d] = s
    got, n, ok = p.evaluate("()=>{ const M=stMap(['pf','sp']), g={}, by=new Map(D.tx.map(t=>[t.id,t])); let n=0, ok=0; for(const [k,m] of M){ const [i,a]=k.split('|'), t=by.get(i); if(a==='pf'){ if(!(t.d in g)||m.n<g[t.d][0]) g[t.d]=[m.n,Math.round(m.v*100)]; } else if(t.bkd?.sp?.s!=null){ n++; ok+=m.ok; } } return [Object.fromEntries(Object.entries(g).map(([d,x])=>[d,x[1]])),n,ok]; }")
    bad = {d: (got.get(d), end[d]) for d in end if got.get(d) != end[d]}
    return f'Startwert {seed}: Stand am Tagesende App/Bank {dict(list(bad.items())[:4])}' if bad else f'Startwert {seed}: Sparen nur {ok} von {n} Zeilen gleich' if ok != n else None
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 11, 30, 19, 0, 0)); p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(JS)
    for s in range(FIRST, FIRST + N):
        e = month(p, s); check(f'Monat {s}: jedes Konto nach jedem Schritt auf den Rappen', not e, e)
    # --- Sichtbar in der Liste
    p.evaluate("()=>{ S.view='buchungen'; S.ym='2026-12'; S.facc='pf'; S.txShow=500; render(); }"); p.wait_for_timeout(300)
    r = p.evaluate("()=>{ const L=[...document.querySelectorAll('#main .wrow[data-id]')].filter(e=>e.querySelector('.wend')); return {n:L.length, st:L.filter(e=>/Kontostand/.test(e.querySelector('.stnd')?.innerText||'')).length, top:L[0]?.querySelector('.stnd')?.innerText, v:chf(accValRaw(D.accounts.find(a=>a.id==='pf'))), w:document.documentElement.scrollWidth}; }")
    check('Buchungen: hinter jeder Zeile der Kontostand, oberste Zeile = Kontostand', r['n'] > 10 and r['n'] == r['st'] and r['v'] in (r['top'] or '') and r['w'] <= 390, r)
    q = p.evaluate("()=>{ let s=null; const L=[...document.querySelectorAll('#main .wrow[data-id]')], M=stMap(['pf']), x=L.map(e=>[M.get(e.dataset.id+'|pf')?.n]).flat(); return x.every((n,i)=>i===0||n===x[i-1]+1); }")
    check('Reihenfolge auf dem Bildschirm = Reihenfolge der Rechnung (Betrag für Betrag nachrechenbar)', q)
    if len(sys.argv) > 4: (p.evaluate("()=>{ document.querySelectorAll('.toast,#toast').forEach(e=>e.remove()); document.querySelectorAll('#main .wrow')[0].scrollIntoView({block:'start'}); window.scrollBy(0,-120); }"), p.wait_for_timeout(300), p.screenshot(path=sys.argv[4]))
    p.evaluate("()=>{ S.facc='sp'; render(); }"); p.wait_for_timeout(200); a = p.evaluate("()=>document.querySelector('#main .stnd')?.innerText||''")
    p.evaluate("()=>{ S.facc=''; const s=D.accounts.find(a=>a.id==='sp'); s.stat=false; render(); }")
    # --- In jeder Ansicht mit Einträgen steht der Kontostand
    r = p.evaluate('''async()=>{ HT.shut(); const V=new Set(['start','buchungen','kverlauf','geplant','kommend','plan','kalender','labels','bericht','imgriff','daten']), bad=[]; let n=0; S.stab='konten'; S.kvAcc='pf'; S.facc='';
      for(const v of [...V]){ S.view=v; render(); await zz(150); for(const e of document.querySelectorAll('#main .wrow[data-id], #main .kvtx[data-id]')){ if(!D.tx.some(t=>t.id===e.dataset.id)) continue; n++; if(e.querySelectorAll('.stnd').length!==1) bad.push(v+':'+e.className); } } return {n,bad:[...new Set(bad)]}; }''')
    check('Alle Ansichten: bei jedem Eintrag genau ein Kontostand', r['n'] > 40 and not r['bad'], r)
    r = p.evaluate('''async()=>{ const t=D.tx.find(t=>t.bacc==='pf'); txDialog(t); await zz(60); const a=document.querySelector('.stdlg')?.innerText||''; HT.shut();
      const f={id:'zuk',d:'2027-01-05',c:'_inc',a:100,n:'Test Zukunft',acc:'pf'}; D.tx.push(f); calc(); const v=accValRaw(D.accounts.find(a=>a.id==='pf')), m=stMap(['pf']).get('zuk|pf'); D.tx.pop(); calc(); return {a,soon:m.soon,ok:Math.abs(m.v-v-100)<.005}; }''')
    check('Geöffnete Buchung zeigt den Kontostand; Buchung in der Zukunft zeigt den voraussichtlichen', 'Kontostand' in r['a'] and r['soon'] and r['ok'], r)
    # --- Kaputte Dateien: verständliche Meldung, nichts verändert
    ref = p.evaluate("()=>{ const s=JSON.stringify([D.tx,D.bal]); HT.ref=s; return D.tx.length; }")
    for name, txt in [('leer', ''), ('nur Leerzeilen', '\n\n;;;\n\n'), ('Webseite statt Datei', '<!DOCTYPE html><html><body>Sitzung abgelaufen</body></html>'), ('Zufallszeichen', ''.join(chr(random.Random(5).randrange(33, 900)) for _ in range(3000))), ('nur Kopfzeile', 'Datum;Bewegungstyp;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie\n'), ('kaputte Beträge und Daten', 'Datum;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF\n31.02.2026;A;abc;\n99.99.9999;B;;-5\nfoo;C;;NaN\n')]:
        p.evaluate("([t,a])=>HT.up(t,a).catch(e=>String(e))", [txt, 'pf']); ok = p.evaluate("()=>JSON.stringify([D.tx,D.bal])===HT.ref"); check(f'Kaputte Datei ({name}): nichts verändert', ok)
    # --- Sehr viele Buchungen
    ms = p.evaluate('''()=>{ HT.shut(); for(let i=0;i<20000;i++){ const d=new Date(Date.UTC(2026,11,27)-Math.floor(i/14)*864e5).toISOString().slice(0,10), v=-(100+i%977)/100; D.tx.push({id:'m'+i,d,c:'_offen',a:-v,sa:v,n:'MASSE '+i%50,src:'bank',imp:true,bacc:'pf',acc:mainAcc().id,fi:1}); } calc(); S.view='buchungen'; S.facc=''; S.txShow=150; render(); const t=performance.now(); stMap(['pf','sp','bar']); return Math.round(performance.now()-t); }''')
    check('20 000 Buchungen: Kontostände pro Zeile in unter 0.4 s', ms < 400, ms)
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
