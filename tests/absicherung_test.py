#!/usr/bin/env python3
"""Absicherung (2.6.0): geprüfte Monate, Aufteilen, camt.053/ZIP, Kontoverlauf, wöchentliche Sicherung.
Nur erfundene Testdaten. Aufruf: python3 tests/absicherung_test.py www [Bild]"""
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
    F = [('konto.csv', pf(P)), ('karte1.csv', karte(K1, '0001')), ('karte2.csv', karte(K2, '0002'))]
    NOW = [3123.45, -15, -80]
    def neu(files=F, now=NOW):
        fresh('2026-12-22'); return p.evaluate("([F,N])=>{ const P=bxBuild(F.map(x=>bxParse(x[0],x[1]))); const r=nbRun(P,nbGuess(P).map((g,i)=>({a:g.a,id:g.id,v:N[i]})),[]); window.K2=r.res[2]?.id; return r.res.map(x=>[x.ok,x.end]); }", [files, now])
    CAT = "(()=>{ const L=D.cats.filter(c=>!c.id.startsWith('_')&&!c.archived); return [L[0].id,L[1].id,L[2].id]; })()"
    # --- Aufteilen
    r = neu(); check('T0 Neuaufbau sauber', all(x[0] for x in r), r); v0 = val()
    r = p.evaluate("""()=>{ const C="""+CAT+""", t=D.tx.find(t=>/TESTMARKT/.test(t.n)); t.c=C[0]; t.a=80; calc(); const m='2026-12', b=C.map(c=>C_(c,m)); window.TID=t.id; spSplit(t,[{c:C[1],a:30},{c:C[2],a:10}]); calc(); save();
      return {b,n:C.map(c=>C_(c,m)),sum:D.tx.filter(x=>x.id===t.id||x.sp===t.id).reduce((s,x)=>s+x.sa,0)}; }""".replace('C_(c,m)', '(C0.ist[c]?.[m]||0)').replace('C0', 'window.__C()')) if p.evaluate("()=>{ window.__C=()=>C; return true; }") else None
    d = [round(y - x, 2) for x, y in zip(r['b'], r['n'])]; check('T1 Aufteilen: Hauptkategorie nur noch der Rest, Teile einmal, Summe = Bank', d == [-40, 30, 10] and abs(r['sum'] + 80) < .001, (d, r))
    check('T2 Aufteilen ändert keinen Kontostand', val() == v0, (val(), v0))
    st = p.evaluate("()=>{ const M=stMap(['pf']); return D.tx.filter(t=>t.id===TID||t.sp===TID).map(t=>M.get(t.id+'|pf')?.v); }"); check('T3 Alle Teile zeigen denselben Kontostand nach der Buchung', len(st) == 3 and len(set(st)) == 1 and abs(st[0] - 3123.45) < .001, st)
    up(F[0][1], 'pf'); k = p.evaluate("()=>[D.tx.filter(t=>t.sp===TID).length, D.tx.filter(t=>t.bacc==='pf'&&/TESTMARKT/.test(t.n)).reduce((s,t)=>s+t.sa,0)]"); check('T4 Datei nochmals hochladen: Teile bleiben, nichts doppelt', k == [2, -80] and val() == v0, (k, val(), v0))
    q = P + [('2026-12-21', 'KAUF TESTMARKT', -3000)]; up(pf(q), 'pf'); w = p.evaluate("()=>D.tx.filter(t=>t.bacc==='pf'&&/TESTMARKT/.test(t.n)).map(t=>t.sa).sort()"); check('T5 Gleichentags neuer Kauf im Betrag eines Teils: eigene Buchung', sorted(w) == [-40, -30, -30, -10], w)
    r = p.evaluate("(F)=>{ const P=bxBuild([bxParse('a',F)]); const r=nbRun(P,[{a:P.accs[0],id:'pf',v:3093.45}],[]); const o=[r.res[0].ok,D.tx.filter(t=>t.sp===TID).length]; D=JSON.parse(S.undo.snap); TXI=null; calc(); return [...o,D.tx.filter(t=>t.sp===TID).length,D.tx.find(t=>t.id===TID).spl]; }", pf(q)); check('T6 Neuaufbau mit aufgeteilter Buchung: sauber, Teile bleiben, auch nach Rückgängig', r == [True, 2, 2, 1], r)
    v = val(); p.evaluate("()=>{ const t=D.tx.find(t=>t.id===TID); txDialog(t); }"); p.wait_for_timeout(80); p.click('#dlg [data-dlg=del]'); p.wait_for_timeout(250); w = val(); check('T7 Aufgeteilte Buchung löschen: Teile gehen mit', p.evaluate("()=>D.tx.filter(t=>t.sp===TID).length") == 0, w)
    neu(); r = p.evaluate("""()=>{ const C="""+CAT+""", t=D.tx.find(t=>/TESTMARKT/.test(t.n)); t.c=C[0]; t.sa=-50; t.spl=1; t.a=80; D.tx.push({...t,id:'alt1',sp:t.id,spl:undefined,sa:-30,a:30,c:C[1]}); delete D.flags.teil26; calc(); return [t.a,D.tx.find(x=>x.id==='alt1').bkd??null,window.__C().ist[C[0]]['2026-12']]; }""")
    check('T8 Bestehende falsche Aufteilungen werden beim Start berichtigt', r[0] == 50 and r[1] is None, r); check('T8b Kontostand dabei unverändert', list(val().values()) == list(v0.values()), (val(), v0))
    # --- Geprüfte Monate
    neu(); r = p.evaluate("()=>{ render(); maKontoDialog('2026-11'); return [...document.querySelectorAll('[data-makonto]')].map(i=>[i.dataset.makonto,+i.dataset.app]); }"); ids = dict(r); k2 = p.evaluate("()=>K2")
    end = lambda rows, now: now - sum(x for d, _, x in rows if d > '2026-11-30')
    check('G1 Monatsabschluss: alle Konten (auch Haushalt) und beide Kreditkarten mit richtigem Stand Ende November', 'hh' in ids and all(round(ids.get(a, 0) * 100) == end(b, n) for a, b, n in (('pf', P, 312345), ('kk', K1, -1500), (k2, K2, -8000))), ids)
    for a in ('pf', 'kk', k2): p.fill(f'[data-makonto="{a}"]', f'{abs(ids[a]):.2f}')
    if shot: p.screenshot(path=shot + '1.png')
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(200); p.evaluate("()=>HT.shut()"); r = p.evaluate("()=>[Object.keys(D.zu||{}).sort(),zgCheck()]"); check('G2 Stimmt der Stand (Schulden als positiver Betrag eingetippt), gilt der Monat als geprüft', r[0] == sorted(['pf', 'kk', k2]) and r[1] == [], r)
    p.evaluate("()=>{ const t=D.tx.find(t=>/LOHN TEST/.test(t.n)); t.nt='Notiz'; t.c='_inc'; t.tags=['x']; calc(); }"); check('G3 Kategorie, Notiz und Labels bleiben frei', p.evaluate("()=>zgCheck()") == [])
    n = p.evaluate("()=>D.tx.length"); p.evaluate("()=>HT.hand('2026-11-15','12.50','pf')"); p.wait_for_timeout(500); check('G4a Nach der ersten Frage folgt die Rückfrage zum geprüften Monat', p.evaluate("()=>document.querySelector('#dlg').open") and 'Geprüfter Monat' in p.inner_text('#dlgbody')); p.evaluate("()=>HT.shut()")
    p.evaluate("()=>{ S.view='start'; render(); }"); p.wait_for_timeout(250); check('G4 Neue Buchung im geprüften Monat: App meldet Konto, Monat, Betrag und Tag', p.is_visible('#zghint') and '−12.50' in p.inner_text('#zghint') and '15.' in p.inner_text('#zghint'), p.inner_text('#main')[:200])
    if shot: p.screenshot(path=shot + '2.png')
    p.click('#zghint [data-act=zgopen]'); p.wait_for_timeout(150); p.click('#dlg [data-dlg=undo]'); p.wait_for_timeout(250); check('G5 Rückgängig stellt den geprüften Monat wieder her', p.evaluate("()=>[D.tx.length,zgCheck().length]") == [n, 0], p.evaluate("()=>[D.tx.length,zgCheck()]"))
    p.evaluate("()=>{ txDialog(D.tx.find(t=>/LOHN TEST/.test(t.n))); }"); p.wait_for_timeout(80); p.fill('#fa', '4700'); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(400)
    check('G6 Betrag im geprüften Monat geändert: sofortige Rückfrage', p.evaluate("()=>document.querySelector('#dlg').open") and 'Geprüfter Monat' in p.inner_text('#dlgbody'), p.inner_text('#dlgbody')[:200]); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(200); check('G7 «So übernehmen» gilt danach als geprüft', p.evaluate("()=>zgCheck().length") == 0)
    p.evaluate("()=>{ D.tx=D.tx.filter(t=>!/TESTTANKE/.test(t.n)); D.savedAt='x'; render(); }"); p.wait_for_timeout(200); check('G8 Still verschwundene Buchung wird gemeldet (auch bei der zweiten Karte)', '1 Buchung weniger' in p.inner_text('#zghint'))
    neu(); p.evaluate("()=>{ zgSet('pf','2026-11',0); zgSet('kk','2026-11',0); zgSet(K2,'2026-11',0); }"); [up(F[i][1], a) for i, a in enumerate(('pf', 'kk'))]; up(F[2][1], p.evaluate("()=>K2")); check('G9 Alle Dateien nochmals hochgeladen: geprüfte Monate bleiben unberührt', p.evaluate("()=>zgCheck()") == [], p.evaluate("()=>zgCheck()"))
    # --- camt.053
    def camt(rows, start, iban='CH0009000000000000001', a='2026-11-20', b_='2026-12-22', pend=(), other='', details=True):
        c = lambda x: f'<Amt Ccy="CHF">{abs(x)/100:.2f}</Amt><CdtDbtInd>{"DBIT" if x < 0 else "CRDT"}</CdtDbtInd>'; bal = lambda cd, x, d: f'<Bal><Tp><CdOrPrtry><Cd>{cd}</Cd></CdOrPrtry></Tp>{c(x)}<Dt><Dt>{d}</Dt></Dt></Bal>'
        n = lambda d, t, x, s: f'<Ntry>{c(x)}<Sts>{s}</Sts><BookgDt><Dt>{d}</Dt></BookgDt><ValDt><Dt>{d}</Dt></ValDt><AddtlNtryInf>{t}</AddtlNtryInf>' + (f'<NtryDtls><TxDtls><RltdPties><{"Cdtr" if x < 0 else "Dbtr"}><Nm>Testpartner</Nm></{"Cdtr" if x < 0 else "Dbtr"}></RltdPties><RmtInf><Ustrd>Testzweck</Ustrd></RmtInf></TxDtls></NtryDtls>' if details else '') + '</Ntry>'
        return f'<?xml version="1.0" encoding="UTF-8"?><Document xmlns="urn:iso:std:iso:20022:tech:xsd:camt.053.001.08"><BkToCstmrStmt><Stmt><Acct><Id><IBAN>{iban}</IBAN></Id><Ccy>CHF</Ccy></Acct>{bal("OPBD", start, a)}{bal("CLBD", start + sum(x for _, _, x in rows), b_)}{"".join(n(*x, "BOOK") for x in rows)}{"".join(n(*x, "PDNG") for x in pend)}</Stmt>{other}</BkToCstmrStmt></Document>'
    s0 = 312345 - sum(x for _, _, x in P); X = camt(P, s0)
    r = p.evaluate("(x)=>{ const a=bxParse('a.xml',x); return [a.key,a.list.length,Math.round(a.endSaldo*100),a.list.map(q=>Math.round(q.saldo*100)),a.name]; }", X); csvk = p.evaluate("(x)=>bxParse('a.csv',x).key", F[0][1])
    sal = []; s = s0; [sal.append(s := s + x) for _, _, x in P]; check('C1 camt.053: alle Zeilen, Kontostand nach jeder Zeile, gleiches Konto wie bei CSV', r[0] == csvk and r[1] == 10 and r[2] == 312345 and r[3] == sal, (r, sal))
    neu(); v = val(); n = p.evaluate("()=>D.tx.length"); up(X, 'pf'); check('C2 Nach CSV dasselbe als XML: nichts doppelt, Kontostand gleich', p.evaluate("()=>D.tx.length") == n and val() == v, (n, p.evaluate("()=>D.tx.length"), v, val()))
    r = p.evaluate("()=>{ calc(); const M=stMap(['pf']); return D.tx.filter(t=>t.bkd?.pf).map(t=>!!M.get(t.id+'|pf')?.ok); }"); check('C3 Danach ist jeder Kontostand mit der Bank verglichen (✓), auch bei PostFinance', len(r) == 10 and all(r), r)
    up(F[0][1], 'pf'); check('C4 Und wieder CSV: nichts doppelt', p.evaluate("()=>D.tx.length") == n and val() == v, p.evaluate("()=>D.tx.length"))
    fresh('2026-12-22'); r = p.evaluate("(x)=>{ const P=bxBuild([bxParse('a.xml',x)]); const r=nbRun(P,[{a:P.accs[0],id:'pf',v:null}],[]); return [r.res[0].ok,Math.round(r.res[0].now*100),r.res[0].good,r.res[0].s]; }", X); check('C5 Neuaufbau mit XML: Stand kommt aus der Datei, alle Saldi gleich', r == [True, 312345, 10, 10], r)
    p.evaluate("()=>maKontoDialog('2026-11')"); p.wait_for_timeout(60); check('C6 Monatsabschluss: Stand laut Bankdatei ist schon ausgefüllt', p.evaluate("()=>Math.round(parseNum(document.querySelector('[data-makonto=pf]').value)*100)") == end(P, 312345), p.evaluate("()=>document.querySelector('[data-makonto=pf]').value")); p.evaluate("()=>HT.shut()")
    fresh('2026-12-22'); up(camt(P, s0, pend=[('2026-12-22', 'Offen', -999)]), 'pf'); check('C7 Vorgemerkte Buchung zählt nicht zum Schlussstand der Datei', p.evaluate("()=>D.tx.filter(t=>t.pend).length") == 1, val())
    r = p.evaluate("(x)=>[bxParse('a.xml',x),bxParse('a.xml','<?xml version=\"1.0\"?><Document><BkToCstmrStmt><Stmt>'),bxParse('b.xml','<html>x</html>')].map(a=>a?a.list.length:null)", X.replace('2026-12-11</Dt></BookgDt><ValDt><Dt>2026-12-11', '2026-02-31</Dt></BookgDt><ValDt><Dt>2026-02-31')); check('C8 Beschädigte Dateien: keine erfundenen Buchungen', r == [9, None, None], r)
    import zipfile, io; zb = io.BytesIO(); z = zipfile.ZipFile(zb, 'w', zipfile.ZIP_DEFLATED); z.writestr('auszug/a.xml', camt(P[:6], s0, b_='2026-12-02')); z.writestr('auszug/b.xml', camt(P[6:], s0 + sum(x for _, _, x in P[:6]), a='2026-12-02')); z.writestr('liesmich.pdf', 'x'); z.close()
    r = p.evaluate("async(b)=>{ const f=await zipOpen([new File([new Uint8Array(b)],'t.zip')]); const P=bxBuild(await Promise.all(f.map(async x=>bxParse(x.name,await bkReadFile(x))))); return [f.length,P.accs.length,P.accs[0].list.length,Math.round(P.accs[0].endSaldo*100)]; }", list(zb.getvalue())); check('C9 ZIP mit mehreren Auszügen: ein Konto, alle Zeilen, letzter Schlussstand', r == [2, 1, 10, 312345], r)
    # --- Kontoverlauf
    neu(); p.evaluate("()=>{ D.tx.push({id:'o1',d:'2026-10-10',c:'_offen',a:20,sa:-20,n:'Alt',src:'wallet',imp:true,bacc:'pf',acc:'pf'}); calc(); S.view='kverlauf'; S.kvAcc='pf'; S.kvPer='mon'; S.kvYm='2026-11'; render(); }"); p.wait_for_timeout(150)
    t = p.inner_text('#main'); l = p.evaluate("()=>[...document.querySelectorAll('.kvchart path')].map(x=>x.getAttribute('class'))"); check('V1 Verlauf: vor den Bankdateien gestrichelt und als geschätzt angeschrieben', 'geschätzt' in t and 'l est' in l and 'ca. ' in t, (l, t[:300]))
    if shot: p.screenshot(path=shot + '3.png', full_page=True)
    p.evaluate("()=>{ S.kvYm='2026-12'; render(); }"); p.wait_for_timeout(100); l = p.evaluate("()=>[...document.querySelectorAll('.kvchart path')].map(x=>x.getAttribute('class'))"); check('V2 Verlauf im belegten Zeitraum: keine geschätzte Linie', 'l est' not in l, l)
    for per in ('90', 'all'): p.evaluate("(x)=>{ S.kvPer=x; render(); }", per); p.wait_for_timeout(80); check(f'V3 Zeitraum {per}: zeichnet', 'geschätzt' in p.inner_text('#main') and p.locator('.kvchart svg').count() >= 1)
    w = p.evaluate("()=>document.documentElement.scrollWidth"); check('Handy: nichts ragt über den Rand', w <= 390, w); check('Keine Skriptfehler', not errs, errs[:3]); b.close()

    # --- Wöchentliche Sicherung (Android nachgebildet)
    src = open('tests/funktionen_test.py', encoding='utf-8').read(); STUB = src.split('STUB = """', 1)[1].split('"""', 1)[0]
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); ctx.add_init_script(STUB)
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort()); p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 11, 30, 19, 0, 0)); p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(JS); p.evaluate(SEED, None); files = lambda: p.evaluate("()=>Object.keys(window.__files).filter(k=>k.startsWith('Finanzen/')).map(k=>k.slice(9)).sort()")
    p.evaluate("async()=>{ S.locked=false; for(const k in window.__files) delete window.__files[k]; D.snapAt=null; D.snapYm=null; await monthSnap(true); }"); check('S1 Sicherung der Woche (Datum = Montag)', files() == ['Finanzen_2026-11-30.enc.json'], files())
    p.evaluate("async()=>{ await monthSnap(false); }"); check('S2 In derselben Woche nicht nochmals', len(files()) == 1)
    for i in range(1, 21):
        clock(day(i)); p.evaluate("async()=>{ await monthSnap(false); }")
    check('S2b Drei Wochen lang täglich geöffnet: eine Sicherung pro Woche', files() == ['Finanzen_2026-11-30.enc.json', 'Finanzen_2026-12-07.enc.json', 'Finanzen_2026-12-14.enc.json'], files())
    p.evaluate("()=>{ window.__files['Finanzen/Finanzen_2026-06.enc.json']='alt'; }")
    for i in range(27, 27 + 7 * 56, 7):
        clock(day(i)); p.evaluate("async()=>{ await monthSnap(false); }")
    r = files(); w = [x for x in r if len(x) == 28]; check('S3 Nach über einem Jahr: 53 Wochen bleiben, die älteste wird ersetzt', len(w) == 53 and 'Finanzen_2026-11-30.enc.json' not in w and w[-1] == 'Finanzen_2028-01-10.enc.json', (len(w), w[:2], w[-2:]))
    n = p.evaluate("()=>D.tx.length"); p.evaluate("(x)=>{ const P=bxBuild([bxParse('a.csv',x)]), X=fiPlan(P,{[P.accs[0].key]:'pf'},{}); fiApply(P,X,false); }", pf(P)); p.wait_for_timeout(300); r = [x for x in files() if 'vor-hochladen' in x]; check('S4 Vor dem Hochladen: Sicherung des bisherigen Stands', len(r) == 1 and p.evaluate("()=>D.tx.length") > n, files())
    k = p.evaluate("async(f)=>{ window.confirm=()=>true; await monthRestore(f); return D.tx.length; }", r[0]) if r else -1; check('S5 Diese Sicherung lässt sich wiederherstellen', k == n, (k, n))
    l = p.evaluate("()=>monthList().then(L=>L.map(snapLabel))"); check('S6 Liste verständlich beschriftet, neuester Stand zuoberst', l[0].startswith('Woche ab') or 'vor dem Hochladen' in l[0] and any('vor dem Hochladen' in x for x in l), l[:4])
    v = p.evaluate("async()=>{ await monthSnap(true); return bkVerify(false); }"); check('S7 Prüfung der Sicherung weiterhin in Ordnung', v['ok'] is True, v)
    h = p.evaluate("()=>{ D.settings.archKeyNoted=true; D.settings.bkHideUntil=null; D.backupAt=null; const a=backupNag(); D.backupAt=new Date().toISOString(); return [a,backupNag()]; }"); check('S8 Monatlich Hinweis auf die Kopie ausserhalb des Handys, danach Ruhe', 'ausserhalb' in h[0] and h[1] == '', h)
    check('Keine Skriptfehler (Android)', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
