#!/usr/bin/env python3
"""Kontostand einmal eintragen und Buchungen bearbeiten (2.4.0). Nur erfundene Testdaten.
Aufruf: python3 tests/einmal_test.py www → Exit-Code 0 = alles in Ordnung"""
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

def karte(rows):
    L = ['Kartenkonto:;0000 0000 0000 0001','Karte:;XXXX XXXX XXXX 0001 PostFinance Visa Classic Card','Karteninhaber:in:;TEST','Kategorie:;="Alle"','','Rechnungsperiode;Buchungsdatum;Einkaufsdatum;Buchungsdetails;Gutschrift in CHF;Lastschrift in CHF;Label;Kategorie']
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

    ok = lambda: (p.click('#dlg [data-dlg=ok]'), p.wait_for_timeout(300)); shot = sys.argv[2] if len(sys.argv) > 2 else ''
    N = ['2026-12-19', '2026-12-21', '2026-12-22']; W = [(N[0], 'KAUF TESTLADEN', -5000), (N[1], 'KAUF TESTLADEN B', -3000), (N[2], 'KAUF TESTKAFFEE', -450)]
    # --- Einmal fragen
    fresh('2026-12-22'); p.evaluate("()=>{ for(const k in D.bal) delete D.bal[k].ok; D.bal.sp={d:'2026-12-20',v:8000,src:'datei',ids:[]}; calc(); S.abLater=false; KE.asked=false; render(); }"); p.wait_for_timeout(1100)
    t = p.inner_text('#dlgbody') if p.evaluate("()=>document.querySelector('#dlg').open") else ''
    check('E1 App fragt beim Öffnen von selbst nach allen Kontoständen auf einmal', 'Wie viel ist jetzt' in t and all(x in t for x in ('Testkonto Privat', 'Testkarte Visa', 'Testkonto Haushalt')) and 'Nur dieses eine Mal' in t, t)
    if shot: p.screenshot(path=shot + '1.png')
    check('E2 Konto mit Stand aus der Bankdatei muss nicht eingetragen werden', p.evaluate("()=>!!document.querySelector('details #ab_sp')"))
    p.fill('#ab_pf', '4321.50'); p.fill('#ab_kk', '-123.45'); p.click('[data-keok=hh]'); ok(); v = val()
    check('E3 Alle Stände gelten sofort genau', (v['pf'], v['kk'], v['hh']) == (432150, -12345, 100000), v)
    p.evaluate("()=>{ KE.asked=false; render(); }"); p.wait_for_timeout(1100); check('E4 Beim nächsten Öffnen keine Frage, kein Hinweis', not p.evaluate("()=>document.querySelector('#dlg').open||!!document.querySelector('#abhint,#nfhint,#sshint')"))
    t = up(pf(W), 'pf'); v = val(); check('E5 Bankdatei der Woche danach: Stand bleibt genau, was das E-Banking zeigt', v['pf'] == 432150 and 'schon enthalten' in t, (v, t))
    p.evaluate("()=>{ HT.shut(); bkUpDialog(); document.querySelector('#bkacc').value='pf'; document.querySelector('#bkacc').dispatchEvent(new Event('change')); }"); check('E6 Hochladen fragt nicht mehr nach dem Kontostand', not p.is_visible('#bkbal')); p.evaluate("()=>HT.shut()")
    clock('2026-12-24'); W2 = W + [('2026-12-23', 'KAUF TESTLADEN', -2000), ('2026-12-24', 'LOHN TESTFIRMA', 500000)]; up(pf(W2), 'pf'); v = val(); check('E7 Zwei Tage später: jede neue Buchung zählt (+4980.00), ohne Frage', v['pf'] == 432150 + 498000, v)
    up(pf(W2), 'pf'); check('E8 Gleiche Datei nochmals: nichts ändert sich', val() == v, val())
    p.evaluate("()=>{ D=migrate(JSON.parse(JSON.stringify(D))); calc(); }"); check('E9 Speichern und Laden: gleich, weiterhin keine Frage', val() == v and p.evaluate("()=>abMissing().length") == 0)
    # Kreditkarte: Einkauf vor, Buchung nach dem Eintrag
    fresh('2026-12-22', '2026-12-22'); clock('2026-12-28'); K = karte([('2026-12-20', 'TESTSHOP', -1000), ('2026-12-21', 'TESTSHOP B', -2500)]).replace('x;21.12.2026;21.12.2026', 'x;24.12.2026;21.12.2026')
    up(K, 'kk'); v = val(); check('E10 Karte: massgebend ist der Buchungstag (gebucht am 24.12. zählt, am 20.12. nicht)', v['kk'] == -32500, v)
    # Doch nicht enthalten
    fresh('2026-12-22', '2026-12-22'); p.evaluate("([t,a])=>{ HT.shut(); return bkUpRun([new File([t],'t.csv')],a); }", [pf(W), 'pf'])
    for _ in range(6):
        p.wait_for_timeout(500)
        if p.query_selector('[data-act=isacount]'): break
        p.evaluate("()=>document.querySelector('#dlg [data-dlg=ok]')?.click()")
    p.click('[data-act=isacount]'); p.wait_for_timeout(200); check('E11 «Nicht enthalten – doch einrechnen»: alle drei zählen', val()['pf'] == 500000 - 8450, val()); p.evaluate("()=>HT.shut()")
    # Von Hand vor dem Stand
    fresh('2026-12-22', '2026-12-22'); p.evaluate("()=>txDialog(null)"); p.wait_for_timeout(200); p.fill('#fa', '20'); p.fill('#fd', '2026-12-20'); p.evaluate("()=>{ const s=document.querySelector('#fc'); s.value=[...s.options].find(o=>o.value&&!o.value.startsWith('_')).value; }"); ok()
    t = p.inner_text('#dlgbody'); ok(); check('E12 Frühere Zahlung von Hand: App fragt; «schon enthalten» lässt den Stand', 'schon abgezogen' in t and val()['pf'] == 500000, (t, val()))
    # --- Bearbeiten
    fresh('2026-12-22'); F = W + [(N[1], 'GUTSCHRIFT TESTPERSON', 7000), (N[1], LAD + '21.12.2026', -25000)]; up(pf(sorted(F)), 'pf'); v0 = val()
    p.evaluate("()=>{ HT.shut(); S.view='buchungen'; S.ym='2026-12'; S.facc=''; render(); }"); p.wait_for_timeout(300)
    def tap(rx, acc='pf'):
        i = p.evaluate("([rx,a])=>D.tx.find(t=>new RegExp(rx).test(t.n)&&t.bacc===a).id", [rx, acc]); p.evaluate("()=>{ HT.shut(); S.view='buchungen'; render(); }"); p.wait_for_timeout(150); p.click(f'#main .wrow[data-id="{i}"] .wmid'); p.wait_for_timeout(250); return i
    F_ = lambda: p.evaluate("()=>({view:S.view, open:document.querySelector('#dlg').open, ty:document.querySelector('.ttype .on')?.dataset.tt, a:document.querySelector('#fa')?.value, k:document.querySelector('#fk')?.value, to:document.querySelector('#fto')?.value, d:document.querySelector('#fd')?.value, n:document.querySelector('#fn')?.value, c:document.querySelector('#fc')?.value})")
    tap('TESTKAFFEE'); f = F_(); check('B1 Buchung ohne Kategorie antippen: öffnet die Buchung mit allen Angaben', f['open'] and f['view'] == 'buchungen' and f['ty'] == 'out' and f['a'] == '4.50' and f['k'] == 'pf' and f['d'] == N[2] and 'TESTKAFFEE' in f['n'] and f['c'] == '_offen', f)
    if shot: p.screenshot(path=shot + '2.png')
    ok(); check('B2 Speichern ohne Änderung ändert nichts', val() == v0, (val(), v0))
    tap('TESTPERSON'); f = F_(); check('B3 Gutschrift: Einnahme, 70.00', f['ty'] == 'in' and f['a'] == '70.00', f); p.evaluate("()=>HT.shut()")
    tap('LADUNG'); f = F_(); p.evaluate("()=>HT.shut()")
    tap('Übertrag|LADUNG', 'kk'); f = F_(); check('B4 Übertrag: Betrag 250.00, von Privat auf Karte', f['ty'] == 'tr' and f['a'] == '250.00' and f['k'] == 'pf' and f['to'] == 'kk', f); ok(); check('B5 Übertrag speichern ohne Änderung ändert nichts', val() == v0, (val(), v0))
    i = tap('TESTLADEN B'); cat = p.evaluate("()=>{ const s=document.querySelector('#fc'); return s.value=[...s.options].find(o=>o.value&&!o.value.startsWith('_')).value; }"); p.fill('#fa', '45.00'); p.fill('#fn', 'Mein Text'); ok(); v = val()
    r = p.evaluate("(i)=>{ const t=D.tx.find(t=>t.id===i); return [t.c,t.n,t.sa,t.a,t.bacc]; }", i); check('B6 Betrag 30 → 45, Kategorie und Text: gilt überall, Kontostand −15', r == [cat, 'Mein Text', -45, 45, 'pf'] and v['pf'] == v0['pf'] - 1500, (r, v, v0))
    n = p.evaluate("()=>D.tx.length"); up(pf(sorted(F)), 'pf'); check('B7 Datei danach nochmals: Anpassung bleibt, nichts doppelt', val() == v and p.evaluate("()=>D.tx.length") == n, (val(), v))
    tap('Mein Text'); p.select_option('#fk', 'hh'); p.fill('#fd', '2026-12-18'); ok(); w = val(); check('B8 Konto und Datum geändert: Betrag wandert auf das andere Konto', w['pf'] == v['pf'] + 4500 and w['hh'] == v['hh'] - 4500, (w, v))
    up(pf(sorted(F)), 'pf'); check('B9 Datei nochmals: auch verschobene Buchung wird erkannt', val() == w and p.evaluate("()=>D.tx.length") == n, (val(), w))
    tap('TESTPERSON'); p.evaluate("(c)=>{ document.querySelector('#fc').value=c; }", cat); ok(); r = p.evaluate("()=>{ const t=D.tx.find(t=>/TESTPERSON/.test(t.n)); return [t.c,t.sa,t.a]; }"); check('B10 Rückerstattung: Gutschrift mit Ausgaben-Kategorie bleibt Gutschrift', r == [cat, 70, -70] and val() == w, (r, val()))
    tap('LADEN$'); p.click('.ttype [data-tt=tr]'); p.select_option('#fto', 'sp'); ok(); x = val(); check('B11 Ausgabe zu Übertrag gemacht: Sparkonto erhält 50.00', x['sp'] == w['sp'] + 5000 and x['pf'] == w['pf'], (x, w))
    tap('LADUNG'); f = F_(); p.click('.ttype [data-tt=out]'); p.fill('#fa', '250'); ok(); p.evaluate("()=>render()")
    check('B12 Keine leeren Dialoge: jede Zeile der Liste öffnet mit Betrag und Datum', p.evaluate("""async()=>{ const bad=[]; for(const id of [...document.querySelectorAll('#main .wrow[data-id]')].map(e=>e.dataset.id)){ HT.shut(); document.querySelector(`#main .wrow[data-id="${id}"] .wmid`).click(); await zz(40); const a=document.querySelector('#fa')?.value; if(!document.querySelector('#dlg').open||!a||a==='0.00'||!document.querySelector('#fd').value||!document.querySelector('#fk').value) bad.push(id); } HT.shut(); return bad; }""") == [])
    p.evaluate("()=>txDialog(undefined)"); check('B13 Nicht mehr vorhandene Buchung: Meldung statt leerem Dialog', not p.evaluate("()=>document.querySelector('#dlg').open"))
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
