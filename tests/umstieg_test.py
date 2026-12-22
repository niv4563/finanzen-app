#!/usr/bin/env python3
"""Umstieg von Wallet (2.2.0): ein ganzer Monat nur mit dieser App, durch die Oberfläche.
Eine unabhängig gerechnete «Bank» (in Rappen) ist der Massstab: nach jedem Schritt muss jedes Konto auf den Rappen stimmen.
Nur erfundene Testdaten. Aufruf: python3 tests/umstieg_test.py www → Exit-Code 0 = alles in Ordnung"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime, tempfile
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
def upload(p, f, acc, stand=None):
    p.evaluate("()=>{ const d=document.querySelector('#dlg'); if(d&&d.open) d.close(); bkUpDialog(); }"); p.wait_for_timeout(300)
    p.evaluate("(a)=>{ document.querySelector('#bkacc').value=a; }", acc); p.set_input_files('#bkfile', f); p.wait_for_timeout(500)
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(900)
    for _ in range(6):
        if not p.evaluate("()=>document.querySelector('#dlg')?.open"): break
        if p.evaluate("()=>(document.querySelector('#dlg h3')?.textContent||'').startsWith('Import fertig')"):
            p.wait_for_timeout(400); r = p.evaluate("()=>document.querySelector('#dlgbody').innerText")
            return r
        p.evaluate("(a)=>document.querySelectorAll('#dlg select').forEach(s=>{ if([...s.options].some(o=>o.value===a)) s.value=a; })", acc)
        if stand is not None and p.query_selector('#isbox [data-isacc]'): p.fill('#isbox [data-isacc]', stand); stand = None
        p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(900)
    return p.evaluate("()=>document.querySelector('#dlg')?.innerText||''")
def hand(p, d, a, frm, to=None):
    p.evaluate("()=>{ const g=document.querySelector('#dlg'); if(g&&g.open) g.close(); txDialog(null); }"); p.wait_for_timeout(200)
    if to: p.click('.ttype [data-tt=tr]')
    p.fill('#fa', str(a)); p.fill('#fd', d); p.select_option('#fk', frm)
    if to: p.select_option('#fto', to)
    else: p.evaluate("()=>{ const s=document.querySelector('#fc'); s.value=[...s.options].find(o=>o.value&&o.value!=='_inc'&&!o.value.startsWith('_')).value; }")
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(250); return p.evaluate("()=>D.tx.at(-1).id")

de = lambda d: '.'.join(reversed(d.split('-')))
def pf(name, rows):   # PostFinance-ähnlich: neueste zuoberst, ohne Kontostand, mit leeren Zeilen
    L = ['Datum von:;="01.11.2026"','Datum bis:;="31.12.2026"','Kategorie:;="Alle"','Konto:;="CH0000000000000000001"','Währung:;="CHF"','','Datum;Bewegungstyp;Avisierungstext;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie','']
    for d, t, r in sorted(rows, reverse=True): L.append(f'{de(d)};Buchung;"{t}";{r/100 if r>0 else ""};{r/100 if r<0 else ""};;')
    open(f'{tmp}/{name}', 'w', encoding='utf-8-sig').write('\n'.join(L)+'\n\n\nDisclaimer:\nTesttext.\n'); return f'{tmp}/{name}'
def ubs(name, rows, end):  # UBS-ähnlich: mit Saldo pro Buchung und Schlusssaldo
    L = ['Kontonummer:;0000 00000000.01;','IBAN:;CH00 0000 0000 0000 0000 2;','Von:;2026-12-01;','Bis:;2026-12-31;','Anfangssaldo:;0.00;',f'Schlusssaldo:;{end/100:.2f};','Bewertet in:;CHF;',f'Anzahl Transaktionen in diesem Zeitraum:;{len(rows)};','','Abschlussdatum;Abschlusszeit;Buchungsdatum;Valutadatum;Währung;Belastung;Gutschrift;Einzelbetrag;Saldo;Transaktions-Nr.;Beschreibung1;Beschreibung2;Beschreibung3;Fussnoten;']
    s = end
    for k, (d, t, r) in enumerate(sorted(rows, reverse=True)): L.append(f'{d};;{d};{d};CHF;{f"{r/100:.2f}" if r<0 else ""};{f"{r/100:.2f}" if r>0 else ""};;{s/100:.2f};T{name}{k};"{t}";"";"";;'); s -= r
    open(f'{tmp}/{name}', 'w', encoding='utf-8-sig').write('\n'.join(L)+'\n'); return f'{tmp}/{name}'
bank = {'pf': 250000, 'sp': 800000, 'bar': 20000}      # Stand am 30.11. abends, in Rappen
def book(acc, rows): bank[acc] += sum(r for _, _, r in rows); return rows
rap = lambda p: p.evaluate("()=>Object.fromEntries(D.accounts.map(a=>[a.id, Math.round(accValRaw(a)*100)]))")
def same(p, name):
    r = rap(p); check(name, all(r.get(k) == v for k, v in bank.items()), {'App': r, 'Bank': bank})
def clock(p, d): p.clock.set_system_time(datetime.datetime.fromisoformat(d+'T19:00:00')); p.evaluate("()=>{ const g=document.querySelector('#dlg'); if(g&&g.open) g.close(); calc(); render(); }")
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 11, 30, 19, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500)
    p.evaluate("""()=>{ D=blank(); (D.flags??={}).cls1=true; const acc=(id,name,grp)=>({id,name,kind:'asset',grp,cur:'CHF',rate:0,startYm:'2026-01',start:0,out:0,outM:{},abos:false});
      const m=D.accounts.find(a=>a.id==='pf'); if(m) Object.assign(m,{name:'Testkonto Privat',start:0,startYm:'2026-01'}); else D.accounts.push(acc('pf','Testkonto Privat','alltag'));
      D.accounts=D.accounts.filter(a=>a.id==='pf'||a.main); D.accounts.push(acc('sp','Testkonto Sparen','sparen'),acc('bar','Bargeld','alltag'));
      calc(); S.view='start'; render(); }""")
    # Umstiegstag: bei allen Konten den echten Stand eintragen
    p.evaluate("()=>{ for(const [k,v] of [['pf',2500],['sp',8000],['bar',200]]) ksApply(k,v,'2026-11-30'); calc(); save(); render(); }")
    same(p, 'U1 Umstiegstag: eingetragene Stände gelten genau')
    clock(p, '2026-12-05')
    h1 = hand(p, '2026-12-03', 12.35, 'bar'); hand(p, '2026-12-05', 7.8, 'bar'); bank['bar'] -= 1235 + 780
    same(p, 'U2 Barzahlungen von Hand')
    clock(p, '2026-12-10')
    a1 = book('pf', [('2026-12-01','LASTSCHRIFT TESTMIETE',-145000),('2026-12-04','KAUF TESTLADEN A',-4215),('2026-12-04','KAUF TESTLADEN A',-4215),('2026-12-09','KAUF TESTKIOSK',-990)])
    upload(p, pf('a1.csv', a1), 'pf'); same(p, 'U3 Erste Datei: vier Buchungen, davon zwei echte gleiche Käufe am selben Tag')
    clock(p, '2026-12-16')
    a2 = book('pf', [('2026-12-10','KAUF TESTLADEN B',-6105),('2026-12-15','ÜBERTRAG AUF TESTKONTO SPAREN',-50000),('2026-12-16','BARGELDBEZUG',-10000)])
    upload(p, pf('a2.csv', a1[2:] + a2), 'pf'); same(p, 'U4 Zweite Datei mit überlappendem Zeitraum: nur das Neue zählt')
    upload(p, pf('a2b.csv', a1[2:] + a2), 'pf'); same(p, 'U5 Gleiche Datei nochmals: keine Veränderung')
    s1 = book('sp', [('2026-12-15','ÜBERTRAG VON TESTKONTO PRIVAT',50000),('2026-12-15','ZINS',123)])
    upload(p, ubs('s1.csv', s1, bank['sp']), 'sp'); same(p, 'U6 Sparkonto mit Kontostand in der Datei; Übertrag nicht doppelt')
    p.evaluate("()=>{ const d=document.querySelector('#dlg'); if(d.open) d.close(); }")
    hand(p, '2026-12-16', 100, 'pf', 'bar'); bank['bar'] += 10000
    r = rap(p); check('U7 Bargeldbezug: Bargeld +100', r['bar'] == bank['bar'], r)
    q = p.evaluate("()=>document.querySelector('#dlg').open && document.querySelector('#dlgbody').innerText"); check('U7b App fragt: steht schon in der Bankdatei, dieselbe Zahlung?', q and 'dieselbe Zahlung' in q and 'BARGELDBEZUG' in q, q)
    p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300); r = rap(p)
    check('U8 Bargeldbezug steht schon in der Bankdatei: Privatkonto wird nicht zweimal belastet', r['pf'] == bank['pf'], (r, bank))
    upload(p, pf('a2c.csv', a1[2:] + a2), 'pf'); same2 = rap(p); check('U8b Datei danach nochmals: Bezug wird als schon da erkannt', same2['pf'] == bank['pf'], same2)
    p.evaluate("(i)=>{ const t=D.tx.find(x=>x.id===i); markDel(i); D.tx=D.tx.filter(x=>x!==t); calc(); save(); }", h1); bank['bar'] += 1235
    r = rap(p); check('U9 Barzahlung gelöscht: Bargeld geht zurück', r['bar'] == bank['bar'], r)
    clock(p, '2026-12-24')
    late = book('pf', [('2026-12-14','NACHGEREICHT TESTPRAXIS',-8000)]); a3 = book('pf', [('2026-12-23','GUTSCHRIFT TESTFIRMA LOHN',510000)])
    r0 = rap(p)['pf']; upload(p, pf('a3.csv', a2 + late + a3), 'pf'); r1 = rap(p)['pf']
    check('U10 Lohn und eine nachgereichte frühere Buchung: genau +5020.00', r1 - r0 == 502000, (r0, r1))
    bez = book('pf', [('2026-12-24','BARGELDBEZUG',-6000)]); bank['bar'] += 6000
    hand(p, '2026-12-24', 60, 'pf', 'bar'); upload(p, pf('a4.csv', a3 + bez), 'pf')
    same(p, 'U10b Umgekehrt: Bezug zuerst von Hand, dann Bankdatei: zählt einmal, alle Konten stimmen')
    kauf = book('pf', [('2026-12-24','KAUF TESTLADEN C',-1590)]); upload(p, pf('a5.csv', a3 + bez + kauf), 'pf')
    hand(p, '2026-12-24', 15.9, 'pf'); p.click('#dlg [data-dlg=ok]'); p.wait_for_timeout(300); same(p, 'U10c Ausgabe von Hand, die schon in der Bankdatei steht: zählt einmal')
    k2 = book('pf', [('2026-12-24','ZWEITER KAUF',-1590)]); hand(p, '2026-12-24', 15.9, 'pf'); p.click('#dlg [data-dlg=cancel]'); p.wait_for_timeout(300); same(p, 'U10d «Nein, zwei Zahlungen»: beide zählen')
    clock(p, '2026-12-28'); u1 = book('pf', [('2026-12-28','DAUERAUFTRAG TESTSPAREN',-25000)]); u2 = book('sp', [('2026-12-28','GUTSCHRIFT TESTPERSON',25000)])
    hand(p, '2026-12-28', 250, 'pf', 'sp')
    m = p.evaluate("()=>{ const u=new Set(), f=(a,sa,n)=>{ const m=fiMatch(a,{d:'2026-12-28',sa,text:n},u); if(m) u.add(m.id); return !!m; }; return [f('pf',-250,'DAUERAUFTRAG TESTSPAREN'), f('sp',250,'GUTSCHRIFT TESTPERSON'), f('pf',-250,'DAUERAUFTRAG TESTSPAREN')]; }")
    check('U10e Übertrag von Hand passt je einmal auf beide Bankdateien, eine zweite gleiche Zeile ist neu', m == [True, True, False], m)
    upload(p, pf('a6.csv', u1), 'pf'); upload(p, ubs('s2.csv', u2, bank['sp']), 'sp'); same(p, 'U10f Übertrag von Hand, danach beide Bankdateien: alle Konten stimmen')
    k = p.evaluate("()=>D.tx.filter(t=>!t.imp&&isTr(t)).map(t=>[t.acc,t.toAcc,t.ta])"); check('U10g Eigene Überträge behalten beide Konten und den Betrag', ['pf','bar',100] in k and ['pf','bar',60] in k and ['pf','sp',250] in k, k)
    before = rap(p); p.evaluate("async()=>{ const s=JSON.stringify(D); D=migrate(JSON.parse(s)); calc(); render(); }"); check('U11 Speichern und neu laden: gleiche Stände', rap(p) == before, (before, rap(p)))
    p.evaluate("()=>{ D.settings.x=1; for(let i=0;i<5;i++) calc(); }"); check('U12 Mehrfach neu rechnen: gleiche Stände', rap(p) == before)
    p.evaluate("()=>{ S.view='daten'; render(); }"); p.wait_for_timeout(400); t = p.evaluate("()=>document.querySelector('#wlready')?.innerText||''")
    check('U13 Umstiegsliste nennt pro Konto den nächsten Schritt', 'Konten bereit' in t, t); print('      ' + t.replace('\n', ' | ')[:700])
    check('U14 Keine Skriptfehler', not errs, errs[:3])
    b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
