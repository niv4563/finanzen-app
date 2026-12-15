#!/usr/bin/env python3
"""Tests für 1.99.3: Korrekturen aus der Rechen- und Anzeigeprüfung und Design 2.0.
Nur erfundene Testdaten. Datum fest auf den 13. Dezember 2026.
Aufruf: python3 tests/rechnen_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""() => { D = blank(); D.cats.push({id:'tkino', name:'Testkino', group:'freizeit', acc:null});
  for(let i = -3; i <= 3; i++){ const ym = ymAdd(TODAY, i); D.income[ym] = 5000; (D.plan.lebensmittel ??= {})[ym] = 600; }
  D.tx.push({id:'a1', d:'2026-12-02', c:'lebensmittel', a:40.10, n:'Testladen', acc:'pf'}, {id:'a2', d:'2026-12-03', c:'lebensmittel', a:20.20, n:'Testladen', acc:'pf'},
    {id:'a3', d:'2026-12-04', c:'weg_geloescht', a:12.30, n:'Alte Kategorie', acc:'pf'}, {id:'a4', d:'2026-11-25', c:'_inc', a:5000, n:'Lohn Testfirma', acc:'pf'});
  D.pend = [{id:'p1', d:'2026-12-25', c:'_inc', a:5000, n:'Lohn Testfirma (vorgemerkt)'}, {id:'p2', d:'2026-12-20', c:'lebensmittel', a:80, n:'Testladen vorgemerkt'}];
  calc(); render(); return true; }"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 12, 13, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED); p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")

    r = p.evaluate("()=>{ const u = upcoming(35).filter(x=>x.sub==='vorgemerkt').map(x=>x.n+':'+x.v); const e = fcEvents('2026-12-31').list.filter(x=>x.sub==='vorgemerkt').map(x=>x.n+':'+x.v+':'+x.k); return {u, e, est: fcEvents('2026-12-31').list.some(x=>/geschätzt/.test(x.n))}; }")
    check('K1 Vorgemerkter Lohn ist Einnahme (negatives v), vorgemerkte Ausgabe bleibt Ausgabe', 'Lohn Testfirma (vorgemerkt):-5000' in r['u'] and 'Testladen vorgemerkt:80' in r['u'], r)
    check('K2 «Bis zum Lohn»: vorgemerkter Lohn zählt als Einnahme, kein zusätzlicher geschätzter Lohn', 'Lohn Testfirma (vorgemerkt):-5000:inc' in r['e'] and not r['est'], r)
    p.evaluate("()=>{ S.view='buchungen'; render(); }"); p.wait_for_timeout(300)
    t = p.evaluate("()=>$('.pendbox')?.innerText || ''")
    check('K3 Vorgemerkt-Liste: Lohn mit «+», Ausgabe mit «−»', "(+5'000.00)" in t and '(−80.00)' in t, t)
    r = p.evaluate("()=>[bkName(undefined), bkName('_offen'), bkName('lebensmittel'), bkName(BK_TRANSFER)]")
    check('K4 Unbekannte Kategorie heisst nicht «undefined»', r == ['Ohne Kategorie', 'Ohne Kategorie', 'Lebensmittel', 'Übertrag (eigenes Konto)'], r)
    p.evaluate("()=>{ S.view='start'; render(); }"); p.wait_for_timeout(300)
    check('K5 Keine Anzeige «undefined» auf Start, Buchungen, Budget, Analyse', all('undefined' not in p.evaluate(f"()=>{{ S.view='{v}'; render(); return $('#main').innerText; }}") for v in ['start', 'buchungen', 'budget', 'analyse']))
    r = p.evaluate("()=>({tag: typeof CI.tag, food: !!catIcon({c:'lebensmittel'}), html: [...document.querySelectorAll('.wic svg')].filter(s=>/undefined/.test(s.innerHTML)).length})")
    check('K6 Kategorie-Symbole vorhanden (früher leere Kreise, weil eine zweite Symboltabelle die erste überschrieb)', r['tag'] == 'string' and r['food'] and r['html'] == 0, r)
    r = p.evaluate("()=>{ S.view='buchungen'; render(); return [...document.querySelectorAll('.wic svg')].filter(s=>/undefined/.test(s.innerHTML)).length; }")
    check('K7 Buchungsliste ohne leere Symbole', r == 0, r)
    r = p.evaluate("()=>({bd: BD_SEC.map(x=>x.c), cat: CAT_COL.slice(0,3)})")
    check('K8 Gruppenfarben überall gleich (Budget-Balken = Gruppen-Farben)', r['bd'] == ['var(--fix)', 'var(--frei)', 'var(--spar)'] and r['cat'] == ['#2F6DB5', '#C9632F', '#1E9A72'], r)
    r = p.evaluate("()=>[sumRp([0.1, 0.2]), sumRp([40.10, 20.20, 12.30]), subRp(0.3, 0.1)]")
    check('K9 Rappen-Summen genau (0.1 + 0.2 = 0.30; 40.10 + 20.20 + 12.30 = 72.60)', r == [0.3, 72.6, 0.2], r)
    r = p.evaluate("()=>{ S.view='buchungen'; render(); return $('#main').innerText; }")
    check('K10 Monatsausgaben in Buchungen = Summe der Buchungen (72.60)', "72.60" in r, r[:300])
    r = p.evaluate("()=>getComputedStyle(document.body).fontFamily")
    check('K11 Neue Schrift aktiv (lokal, kein Internet)', 'Finanzen Sans' in r, r)
    r = p.evaluate("async ()=>{ await document.fonts.ready; return [...document.fonts].filter(f=>/Finanzen/.test(f.family) && f.status==='loaded').length; }")
    check('K12 Schriftdateien werden aus der App geladen', r >= 1, r)
    # K13–K17: Kontostand – übernommene Buchungen werden eingerechnet (1.99.7)
    r = p.evaluate("""()=>{ const A = id => D.accounts.find(a=>a.id===id); D.accounts.push({id:'te', name:'Testkonto EUR', kind:'asset', cur:'EUR', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false});
      D.fx = {manual:{EUR:0.95}}; delete D.bal; D.tx = [];
      const pf = A('pf'); pf.start = 1000; pf.startYm = '2026-11';
      D.tx.push({id:'m1', d:'2026-11-10', c:'lebensmittel', a:100, n:'Testladen', acc:'pf'}, {id:'b1', d:'2026-12-02', c:'lebensmittel', a:30, sa:-30, n:'TESTBANK', src:'bank', imp:true, bacc:'pf', acc:'pf'});
      const ohne = accValRaw(pf);
      D.bal = {pf:{v:2000, d:'2026-12-05'}};
      D.tx.push({id:'b2', d:'2026-12-08', c:'lebensmittel', a:40, sa:-40, n:'TESTBANK 2', src:'bank', imp:true, bacc:'pf', acc:'pf'}, {id:'m2', d:'2026-12-09', c:'_inc', a:15, n:'Rückzahlung von Hand', acc:'pf'}, {id:'b0', d:'2026-12-04', c:'lebensmittel', a:99, sa:-99, n:'vor dem Stichtag', src:'bank', imp:true, bacc:'pf', acc:'pf'});
      const mit = accValRaw(pf);
      D.bal.pf = {v:500, d:'2026-12-05', src:'wallet', at:'2026-12-05T20:00:00Z'}; const wal = accValRaw(pf);
      D.bal.te = {v:100, d:'2026-12-01'}; D.tx.push({id:'e1', d:'2026-12-03', c:'restaurant', a:19, sa:-19, oa:-20, ocur:'EUR', n:'Testbistro', src:'bank', imp:true, bacc:'te', acc:'pf', fi:1}, {id:'e2', d:'2026-12-04', c:'restaurant', a:9.5, sa:-9.5, n:'Wallet-Buchung CHF', src:'wallet', imp:true, bacc:'te', acc:'pf'});
      const eur = accValRaw(A('te'));
      delete D.bal.pf; calc(); S.view='start'; S.stab='konten'; render(); const miss = !!document.querySelector('[data-id="pf"] .balmiss');
      return {ohne, mit, wal, eur, miss}; }""")
    check('K13 Ohne Stand: Startwert + Buchungen (1000 − 100 − 30 = 870), nicht mehr ein Planwert', r['ohne'] == 870, r)
    check('K14 Mit Stand aus Bankdatei/von Hand: Buchungen danach eingerechnet, auch von Hand (2000 − 40 + 15 = 1975), Buchung vor dem Stichtag nicht', r['mit'] == 1975, r)
    check('K15 Stand aus Wallet: Bankdatei-Buchungen danach eingerechnet, eigene wie bisher (500 − 40 + 15 = 475)', r['wal'] == 475, r)
    check('K16 Fremdwährung: Buchungen danach in EUR eingerechnet (100 − 20 − 9.50/0.95 = 70)', r['eur'] == 70, r)
    check('K17 Konto ohne Stand ist markiert («Stand eintragen»)', r['miss'], r)
    check('Keine JavaScript-Fehler', not errs, errs[:3])
    b.close()

print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
