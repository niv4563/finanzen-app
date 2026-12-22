#!/usr/bin/env python3
"""Sauber neu aufbauen (2.5.0): zwei Kreditkarten, Doppelte, falsche Einträge – danach gilt genau die Bank.
Nur erfundene Testdaten. Aufruf: python3 tests/neuaufbau_test.py www [Bild]"""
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
import json
de = lambda d: '.'.join(reversed(d.split('-')))
D0 = datetime.date(2026, 11, 30); day = lambda n: (D0 + datetime.timedelta(days=n)).isoformat()
def pf(rows, asc=False):
    L = ['Datum von:;="01.11.2026"','Datum bis:;="31.12.2026"','Kategorie:;="Alle"','Konto:;="CH0009000000000000001"','Währung:;="CHF"','','Datum;Bewegungstyp;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie','']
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

def karte(rows, nr='0001'):
    L = ['Kartenkonto:;0000 0000 0000 '+nr+'','Karte:;XXXX XXXX XXXX '+nr+' PostFinance Visa Classic Card','Karteninhaber:in:;TEST','Kategorie:;="Alle"','','Rechnungsperiode;Buchungsdatum;Einkaufsdatum;Buchungsdetails;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie']
    for d, t, r in rows[::-1]: L.append(f'x;{de(d)};{de(d)};"{t}";{r/100 if r>0 else ""};{r/100 if r<0 else ""};;{"Überträge" if "LADUNG" in t else "Einkauf"}')
    return '\ufeff' + '\n'.join(L) + '\n'
SEED = """(st)=>{ HT.shut(); D=blank(); (D.flags??={}).cls1=true; const acc=(id,name,grp)=>({id,name,kind:'asset',grp,cur:'CHF',rate:0,startYm:'2026-01',start:0,out:0,outM:{},abos:false});
  const m=D.accounts.find(a=>a.id==='pf'); if(m) Object.assign(m,{name:'Testkonto Privat',start:0,startYm:'2026-01'}); else D.accounts.push(acc('pf','Testkonto Privat','alltag'));
  D.accounts=D.accounts.filter(a=>a.id==='pf'||a.main); D.accounts.push(acc('kk','Testkarte Visa','karte'),acc('hh','Testkonto Haushalt','haushalt'),acc('sp','Testkonto Sparen','sparen')); D.accMap={'id:CH0000000000000000002':'hh'}; calc();
  S.view='start'; render(); for(const [k,v] of [['pf',5000],['kk',-300],['hh',1000],['sp',8000]]) ksApply(k,v,st||'2026-11-30'); calc(); GG.sig=null; render(); }"""
LAD = 'LADUNG KREDITKARTENKONTO POSTFINANCE 000100000001 VOM '; ONL = '2007 ONLINE LADUNG KARTENKONTO'
fails = []; passed = 0
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 11, 30, 19, 0, 0)); p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(JS)
    up = lambda t, a: p.evaluate("([t,a])=>HT.up(t,a)", [t, a]); val = lambda: p.evaluate("()=>{ calc(); return HT.val(); }")
    clock = lambda d: p.clock.set_system_time(datetime.datetime.fromisoformat(d + 'T19:00:00')); n_kk = lambda: p.evaluate("()=>D.tx.filter(t=>t.bacc==='kk').length")
    def fresh(d='2026-12-21', st=None): clock(d); p.evaluate(SEED, st)

    shot = sys.argv[2] if len(sys.argv) > 2 else ''
    LX = lambda d, x: (d, LAD + de(d), -x)
    P = [('2026-11-20', 'KAUF TESTKAFFEE', -450), LX('2026-11-24', 30000), ('2026-11-25', 'LOHN TESTFIRMA', 480000), LX('2026-11-28', 20000), ('2026-12-01', 'LASTSCHRIFT TESTMIETE', -150000), ('2026-12-02', 'KAUF TESTKAFFEE', -450), ('2026-12-03', 'KAUF TESTKAFFEE', -450), LX('2026-12-11', 5000), LX('2026-12-21', 25000), ('2026-12-21', 'KAUF TESTMARKT', -8000)]
    K1 = [('2026-11-21', 'TESTSHOP', -9000), ('2026-11-24', ONL, 30000), ('2026-12-05', 'TESTSHOP B', -4500), ('2026-12-11', ONL, 5000)]
    K2 = [('2026-11-22', 'TESTTANKE', -7000), ('2026-11-28', ONL, 20000), ('2026-12-06', 'TESTREISE', -33000), ('2026-12-21', ONL, 25000)]
    F = [('konto.csv', pf(P)), ('karte1.csv', karte(K1, '0001')), ('karte2.csv', karte(K2, '0002'))]
    NOW = {'pf': 312345, 'k1': -1500, 'k2': -8000}
    def durcheinander():     # beide Karten in einem Konto, Doppelte, Handeinträge, falsche Stände
        fresh('2026-12-22', '2026-12-10'); up(F[0][1], 'pf')
        p.evaluate("""()=>{ const w=(i,d,sa,acc,n,c)=>D.tx.push({id:i,d,sa,a:c?0:Math.abs(sa),c:c||'_offen',n,src:'wallet',imp:true,bacc:acc,acc:mainAcc().id});
          w('w1','2026-11-21',-90,'kk','Testshop Wallet'); w('w2','2026-11-22',-70,'kk','Tanke Wallet'); w('w3','2026-12-06',-330,'kk','Reise'); w('w4','2026-11-10',-55,'kk','Alt'); w('w5','2026-12-04',-77,'pf','Gibt es bei der Bank nicht'); w('w6','2026-10-05',-12,'pf','Alt Konto');
          const t=D.tx.find(t=>/TESTMIETE/.test(t.n)); t.c=D.cats.find(c=>!c.id.startsWith('_')).id; t.a=1500; t.nt='Meine Notiz'; window.CAT=t.c; const x=D.tx.find(t=>/TESTKAFFEE/.test(t.n)&&t.d==='2026-12-03'); D.tx.push({...x,id:'dop1',bkd:undefined,fi:undefined}); calc(); save(); render(); }""")
    durcheinander(); alt = p.evaluate("()=>JSON.stringify([D.tx.length,D.bal.pf?.v])")
    p.evaluate("()=>{ S.view='daten'; render(); }"); p.wait_for_timeout(300); check('N1 Karte «Sauber neu aufbauen» unter Daten', p.is_visible('#nbcard [data-act=nbopen]')); p.click('#nbcard [data-act=nbopen]'); p.wait_for_timeout(200)
    for n, t in F: open(f'{tmp}/{n}', 'w', encoding='utf-8').write(t)
    p.set_input_files('#nbfile', [f'{tmp}/{n}' for n, _ in F]); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(500)
    g = p.evaluate("()=>[...document.querySelectorAll('[data-nbacc]')].map(s=>s.value)"); check('N2 Vorschlag: Konto bekannt, erste Karte bestehendes Konto, zweite Karte eigenes neues Konto', g == ['pf', 'kk', '_new'], g)
    p.select_option('[data-nb="2"] [data-nbacc]', 'kk'); [p.fill(f'[data-nb="{i}"] [data-nbv]', x) for i, x in enumerate(['3123.45', '15', '80'])]; p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(200)
    check('N3 Zwei Karten im gleichen Konto: wird nicht zugelassen, mit Erklärung', p.evaluate("()=>document.querySelector('#dlg').open") and 'eigenes' in p.inner_text('#nberr'))
    p.select_option('[data-nb="2"] [data-nbacc]', '_new'); p.fill('[data-nb="1"] [data-nbv]', ''); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(150); check('N4 Fehlender Kontostand wird verlangt', 'Kontostand eintragen' in p.inner_text('#nberr')); p.fill('[data-nb="1"] [data-nbv]', '15')
    if shot: p.screenshot(path=shot + '1.png')
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(700); t = p.inner_text('#dlgbody')
    if shot: p.screenshot(path=shot + '2.png')
    check('N5 Ergebnis: alles sauber, jede Bankzeile genau einmal', 'Sauber aufgebaut' in t and all(x in t for x in ('10 von 10', '4 von 4')) and '✗' not in t, t)
    k2 = p.evaluate("()=>D.accounts.at(-1).id"); v = val(); check('N6 Kontostände genau wie eingetragen', (v['pf'], v['kk'], v[k2]) == (NOW['pf'], NOW['k1'], NOW['k2']), v)
    end = lambda rows, now: now - sum(r for d, _, r in rows if d > '2026-11-30'); f = lambda x: f"{abs(x)/100:,.2f}".replace(',', "'")
    check('N7 Stand Ende November wird gezeigt (Schulden mit Minus) und stimmt', all(f(end(a, NOW[b])) in t for a, b in ((P, 'pf'), (K1, 'k1'), (K2, 'k2'))), (t, [end(P, NOW['pf']), end(K1, NOW['k1']), end(K2, NOW['k2'])]))
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300)
    r = p.evaluate("""(k2)=>{ const g=a=>D.tx.filter(t=>ggHome(t)===a&&t.d>='2026-11-20').map(t=>t.d+' '+Math.round(t.sa*100)).sort(); const m=D.tx.find(t=>/TESTMIETE/.test(t.n)); return {pf:g('pf'),kk:g('kk'),k2:g(k2),cat:m.c===CAT&&m.nt==='Meine Notiz',alt:['w4','w6'].every(i=>D.tx.some(t=>t.id===i)),weg:['w5','dop1'].map(i=>!D.tx.some(t=>t.id===i)&&D.txArchiv.some(t=>t.id===i)),gg:D.tx.filter(t=>t.gg&&!t.bkd).length}; }""", k2)
    S_ = lambda rows: sorted(f'{d} {x}' for d, _, x in rows); check('N8 Konto und beide Karten enthalten genau die Zeilen der Bank', r['pf'] == S_(P) and r['kk'] == S_(K1) and r['k2'] == S_(K2) and r['gg'] == 0, r)
    check('N9 Kategorie und Notiz bleiben, ältere Buchungen bleiben, Falsches liegt im Archiv', r['cat'] and r['alt'] and r['weg'] == [True, True], r)
    r = p.evaluate("(k2)=>['pf','kk',k2].map(a=>{ const M=stMap([a]); return D.tx.filter(t=>ggHome(t)===a).sort((x,y)=>x.d<y.d?-1:1).map(t=>[t.d,Math.round((M.get(t.id+'|'+a)?.v??NaN)*100)]); })", k2)
    def lauf(rows, now): s = now - sum(x for _, _, x in rows); o = {}; [o.__setitem__(d, (s := s + x)) for d, _, x in rows]; return o
    ok_ = True
    for L, rows, n in zip(r, (P, K1, K2), ('pf', 'k1', 'k2')):
        w = lauf(rows, NOW[n])
        for d in w: ok_ &= w[d] in [x for q, x in L if q == d]
    check('N10 Kontostand nach jeder Buchung stimmt mit der Bank überein; davor wird keiner erfunden', ok_ and all(x is None or x != x for L in r for q, x in L if q < '2026-11-20'), r)
    up(F[0][1], 'pf'); up(F[1][1], 'kk'); up(F[2][1], k2); check('N11 Alle Dateien danach normal hochgeladen: nichts ändert sich', val() == v, (val(), v))
    clock('2026-12-24'); P2 = P + [LX('2026-12-23', 10000)]; up(pf(P2), 'pf'); w = val(); h = p.evaluate("()=>ggSync().offen.length")
    check('N12 Neue Ladung, Karte unbekannt: Konto −100, keine Karte geraten, App fragt', w['pf'] == v['pf'] - 10000 and w['kk'] == v['kk'] and w[k2] == v[k2] and h == 1, (w, h))
    up(karte(K2 + [('2026-12-23', ONL, 10000)], '0002'), k2); w = val(); check('N13 Datei der zweiten Karte danach: Ladung dort, Frage erledigt', w[k2] == v[k2] + 10000 and w['kk'] == v['kk'] and p.evaluate("()=>ggSync().offen.length") == 0, w)
    durcheinander(); q = p.evaluate("()=>JSON.stringify([D.tx,D.bal,D.accounts])"); p.evaluate("(F)=>{ const P=bxBuild(F.map(x=>bxParse(x[0],x[1]))); nbDone(nbRun(P,nbGuess(P).map(g=>({a:g.a,id:g.id,v:10})),[])); }", F); p.wait_for_timeout(200); p.click('#dlg [data-dlg=undo]'); p.wait_for_timeout(200)
    check('N14 Rückgängig: alles wie vorher', json.loads(p.evaluate("()=>JSON.stringify([D.tx,D.bal,D.accounts])"))[0] == json.loads(q)[0])
    r = p.evaluate("(F)=>bxBuild([bxParse('a',F[0]),bxParse('b',F[1])]).accs.map(a=>a.list.length)", [pf(P[:7]), pf(P[3:])]); check('N15 Zwei überlappende Dateien desselben Kontos auf einmal: jede Zeile einmal', r == [10], r)
    # --- Einträge aus Wallet mitnehmen
    durcheinander(); WAL = 'account;category;currency;amount;ref_currency_amount;type;payment_type;payment_type_local;note;date;gps_latitude;gps_longitude;gps_accuracy_in_meters;warranty_in_month;transfer;payee;labels;envelope_id;custom_category\n' + ''.join(f'{a};{c};CHF;{x};{x};{"Ausgaben" if x<0 else "Einnahmen"};CASH;Bar;{n};{d} 01:00:00;;;;0;{t};{pe};{l};1;false\n' for a, c, x, n, d, t, pe, l in [
        ('Allgemein', 'Testkategorie', -12, 'Alt Konto', '2026-10-05', 'false', '', ''), ('Allgemein', 'Testkategorie', -33, 'Sehr alt', '2025-03-02', 'false', 'Testladen Alt', 'ferien'), ('Allgemein', 'Testkategorie', -33, 'Sehr alt', '2025-03-02', 'false', 'Testladen Alt', 'ferien'),
        ('Karten', 'Testkategorie', -330, 'Flug nach Test', '2026-12-05', 'false', 'Reisebüro', 'ferien'), ('Karten', 'Testkategorie', -999, 'Kennt die Bank nicht', '2026-12-04', 'false', '', ''), ('Geldbeutel', 'Testkategorie', -5, 'Gipfeli', '2026-09-01', 'false', '', '')])
    p.evaluate("()=>{ D.cats.push({id:'ct',name:'Testkategorie',group:'freizeit',acc:null}); calc(); nbOpen(); }"); p.wait_for_timeout(150); open(f'{tmp}/wallet.csv', 'w', encoding='utf-8').write(WAL)
    p.set_input_files('#nbfile', [f'{tmp}/{n}' for n, _ in F] + [f'{tmp}/wallet.csv']); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(500)
    check('W1 Wallet-Export wird erkannt, Konten zuordenbar', '6 Einträge' in p.inner_text('#dlgbody') and p.locator('[data-nw]').count() == 3, p.inner_text('#dlgbody'))
    for i, x in enumerate(['3123.45', '15', '80']): p.fill(f'[data-nb="{i}"] [data-nbv]', x)
    p.select_option('[data-nw="0"]', 'pf'); p.select_option('[data-nw="1"]', 'kk'); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(700); t = p.inner_text('#dlgbody')
    if shot: p.screenshot(path=shot + '3.png')
    r = p.evaluate("()=>{ const f=n=>D.tx.filter(t=>t.n===n||t.nt===n).map(t=>[t.d,t.sa,t.c,t.pe||'',(t.tags||[]).join(),t.src]); return {alt:f('Alt Konto'),sehr:f('Sehr alt'),flug:f('Flug nach Test'),nein:f('Kennt die Bank nicht'),bar:f('Gipfeli')}; }")
    check('W2 Ältere Einträge vollständig da (auch zwei gleiche), schon Vorhandenes nicht doppelt', len(r['sehr']) == 2 and r['sehr'][0][2:5] == ['ct', 'Testladen Alt', 'ferien'] and len(r['alt']) == 1 and len(r['bar']) == 1, r)
    check('W3 Bankbuchung der zweiten Karte erhält Kategorie, Notiz und Label aus Wallet', len(r['flug']) == 1 and r['flug'][0][:3] == ['2026-12-06', -330, 'ct'] and r['flug'][0][4:] == ['ferien', 'bank'], r)
    v = val(); k2 = p.evaluate("()=>D.accounts.filter(a=>/0002/.test(a.name)).at(-1).id"); check('W4 Was die Bank nicht kennt, kommt nicht herein; Kontostände und Bankzeilen bleiben genau', not r['nein'] and 'Sauber aufgebaut' in t and '1 nicht übernommen' in t and (v['pf'], v['kk'], v[k2]) == (312345, -1500, -8000), (r, v, t))
    p.click('#dlg [data-dlg=ok]'); n = p.evaluate("()=>D.tx.length"); p.evaluate("()=>nbOpen()"); p.wait_for_timeout(150); p.set_input_files('#nbfile', f'{tmp}/wallet.csv'); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(400)
    check('W5 Nur der Wallet-Export nochmals: nichts doppelt, Kontostände unverändert', p.evaluate("()=>D.tx.length") == n and val() == v and '0 ältere' in p.inner_text('#nwres'), (p.evaluate("()=>D.tx.length"), n, val(), v)); p.evaluate("()=>HT.shut()")
    w = p.evaluate("()=>document.documentElement.scrollWidth"); check('N16 Handy: nichts ragt über den Rand', w <= 390, w); check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
