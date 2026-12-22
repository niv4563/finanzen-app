#!/usr/bin/env python3
"""Kontoübertrag (2.3.0): Steht ein Übertrag nur in der Datei eines Kontos, wird das andere Konto automatisch mitgebucht –
und nie doppelt, wenn dessen Datei später kommt. Nur erfundene Testdaten. Aufruf: python3 tests/uebertrag_test.py www [Monate] [Startwert]"""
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
N = int(sys.argv[2]) if len(sys.argv) > 2 else 8; FIRST = int(sys.argv[3]) if len(sys.argv) > 3 else 1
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
    A = [('2026-12-11', LAD + '11.12.2026', -5000), ('2026-12-14', 'KAUF TESTLADEN', -2000), ('2026-12-21', LAD + '21.12.2026', -25000)]
    fresh(); t = up(pf(A), 'pf'); v = val()
    check('T1 Kreditkartenladung nur in der Kontodatei: Karte wird mitgebucht (+300)', v['pf'] == 468000 and v['kk'] == 0, v)
    check('T2 Abschluss sagt es, mit Konto, Betrag und Datum', '2 Überträge auch auf dem anderen Konto' in t and 'Testkarte Visa' in t, t)
    r = p.evaluate("()=>D.tx.filter(t=>t.bacc==='kk').map(t=>[isTr(t),t.a,t.c==='_inc'])"); check('T3 Zählt weder als Einnahme noch als Ausgabe', r == [[True, 0, False]] * 2, r)
    up(pf(A), 'pf'); check('T4 Gleiche Datei nochmals: nichts doppelt', val() == v and n_kk() == 2, (val(), n_kk()))
    K = [('2026-12-10', 'TESTSHOP', -4000), ('2026-12-11', ONL, 5000), ('2026-12-20', 'TESTSHOP B', -1500), ('2026-12-21', ONL, 25000)]
    up(karte(K), 'kk'); v = val(); check('T5 Kartendatei danach: Ladungen sind schon da, nur die Käufe kommen dazu', v['kk'] == -5500 and n_kk() == 4 and v['pf'] == 468000, (v, n_kk()))
    r = p.evaluate("()=>D.tx.filter(t=>t.gg).map(t=>[t.n,!!t.bkd?.kk])"); check('T6 Gegenbuchung trägt jetzt Text und Ausweis der Bank', len(r) == 2 and all('ONLINE LADUNG' in x[0] and x[1] for x in r), r)
    fresh(); up(karte(K), 'kk'); v = val(); check('T7 Umgekehrt: zuerst die Kartendatei – das Konto wird belastet (sobald es bekannt ist)', v['kk'] == -5500, v)
    up(pf(A), 'pf'); v = val(); check('T8 Danach die Kontodatei: jede Ladung zählt auf beiden Konten genau einmal', v['kk'] == -5500 and v['pf'] == 468000, v)
    # Umbuchung mit IBAN eines eigenen Kontos, Bank nennt eine Ausgaben-Kategorie
    fresh(); up(pf([('2026-12-21', 'LASTSCHRIFT TESTBANK AG TESTSTRASSE 1 CH0000000000000000002 TEST PERSON MIETE', -120000)]), 'pf'); v = val()
    check('T9 IBAN eines eigenen Kontos im Text: Haushaltkonto erhält den Betrag', v['pf'] == 380000 and v['hh'] == 220000, v)
    up(pf([('2026-12-21', 'LASTSCHRIFT FREMDE FIRMA CH1100000000000000099 RECHNUNG', -7000)]), 'pf'); w = val(); check('T10 Fremde IBAN: kein anderes Konto berührt', w['hh'] == v['hh'] and w['kk'] == v['kk'] and w['sp'] == v['sp'], w)
    # Rückgängig, Löschen
    fresh(); up(pf(A), 'pf'); p.evaluate("()=>{ const t=D.tx.find(t=>/21.12.2026/.test(t.n)&&t.bacc==='pf'); markDel(t.id); D.tx=D.tx.filter(x=>x!==t); calc(); save(); }"); v = val()
    check('T11 Ladung auf dem Konto gelöscht: Karte geht mit zurück', v['kk'] == -25000, v)
    p.evaluate("()=>{ const t=D.tx.find(t=>t.gg); markDel(t.id); D.tx=D.tx.filter(x=>x!==t); calc(); save(); render(); }"); v = val(); check('T12 Gegenbuchung selbst gelöscht: wird nicht wieder angelegt', v['kk'] == -30000, v)
    # Eingetragener Stand neuer als die Ladung
    fresh(st='2026-12-21'); p.evaluate("()=>{ D.bal.pf.d='2026-11-30'; }"); p.evaluate("()=>HT.shut()")
    t = up(pf(A[:2]), 'pf'); v = val(); check('T13 Eingetragener Kartenstand ist neuer als die Ladung: bleibt, App fragt nach', v['kk'] == -30000 and 'Zählt noch nicht' in t and 'dazurechnen' in t, (v, t))
    # Von Hand erfasst
    fresh(); q = p.evaluate("([d,a,f,t,s])=>HT.hand(d,a,f,t,s)", ['2026-12-21', 250, 'pf', 'kk', True]); up(pf(A), 'pf'); v = val(); check('T14 Ladung schon von Hand als Übertrag erfasst: zählt trotzdem nur einmal', v['kk'] == 0 and v['pf'] == 468000, v)
    # Unklarer Übertrag: einmal wählen, gemerkt
    fresh(); U = [('2026-12-15', 'KONTOÜBERTRAG AUFTRAG TESTZWECK', -30000)]; p.evaluate("([t,a])=>HT.up(t,a)", [pf(U), 'pf']); p.evaluate("()=>{ const t=D.tx.at(-1); t.c=BK_TRANSFER; t.a=0; calc(); save(); S.view='buchungen'; render(); }"); p.wait_for_timeout(200)
    check('T15 Unklares Konto: App rät nicht, Hinweis unter Buchungen', val()['sp'] == 800000 and p.locator('#ghint').is_visible())
    p.click('[data-act=ggask]'); p.wait_for_timeout(200)
    if len(sys.argv) > 4: p.screenshot(path=sys.argv[4])
    p.select_option('.ggask select', 'sp'); p.wait_for_timeout(200); v = val(); p.click('#dlg [data-dlg=ok]'); check('T16 Konto gewählt: sofort auf beiden Konten gebucht', v['sp'] == 830000, v)
    clock('2026-12-28'); up(pf(U + [('2026-12-28', 'KONTOÜBERTRAG AUFTRAG TESTZWECK', -10000)]), 'pf'); v = val(); check('T17 Nächster gleicher Übertrag: automatisch, ohne Frage', v['sp'] == 840000, v)
    # Zufallsmonate: Konto + Karte, Dateien in beliebiger Reihenfolge
    def month(seed):
        R = random.Random(seed); fresh('2026-11-30'); P, C, kp, kc, log = [], [], 0, 0, []
        for n in range(1, 29):
            d = day(n); clock(d)
            for _ in range(R.choice([0, 1, 1, 2])): P.append((d, *R.choice([('KAUF TESTKAFFEE', -450), ('KAUF TESTLADEN', -1200), ('GUTSCHRIFT TESTPERSON', 5000)])))
            for _ in range(R.choice([0, 0, 1, 2])): C.append((d, *R.choice([('TESTSHOP', -450), ('TESTSHOP', -5000), ('GUTSCHRIFT TESTSHOP', 5000), ('TESTTANKE', -6120)])))
            for _ in range(2 if R.random() < .05 else 1):
                if R.random() < .3: x = R.choice([5000, 25000]); P.append((d, LAD + de(d), -x)); C.append((d, ONL, x))
            todo = [k for k, q in (('pf', .35), ('kk', .2)) if R.random() < q]; R.shuffle(todo)
            for k in todo:
                ab = day(max(1, n - 12 - R.randint(0, 5)))
                if k == 'pf': up(pf([x for x in P if x[0] >= ab] if kp and P and kp >= n - 12 else P), 'pf') if P else None; kp = n if P else kp
                else: up(karte(C), 'kk') if C else None; kc = n if C else kc
                log.append(f'{d} {k}'); v = val()
                seen = lambda L, k0: sum(r for dd, t, r in L if dd <= day(k0)) if k0 else 0
                load = lambda lo, hi: sum(r for dd, t, r in C if t == ONL and day(lo) < dd <= day(hi)) if hi > lo else 0
                wk = -30000 + seen(C, kc) + load(kc, kp); wp = 500000 + seen(P, kp) - (load(kp, kc) if p.evaluate("()=>Object.keys(D.accMap).some(k=>/09000/.test(k))") else 0)
                if v['kk'] != wk: return f'Startwert {seed}: Karte App {v["kk"]} Bank {wk} | ' + ' / '.join(log[-6:])
                if kp and v['pf'] != wp: return f'Startwert {seed}: Konto App {v["pf"]} Bank {wp} | ' + ' / '.join(log[-6:])
        up(pf(P), 'pf'); up(karte(C), 'kk'); v = val(); w = (500000 + sum(x[2] for x in P), -30000 + sum(x[2] for x in C)); n = p.evaluate("()=>[D.tx.filter(t=>t.bacc==='pf').length,D.tx.filter(t=>t.bacc==='kk').length]")
        return None if (v['pf'], v['kk']) == w and n == [len(P), len(C)] else f'Startwert {seed} Schluss: {v} statt {w}, Anzahl {n} statt {[len(P), len(C)]}'
    for s in range(FIRST, FIRST + N): e = month(s); check(f'Monat {s}: Konto und Karte nach jeder Datei auf den Rappen, nichts doppelt', not e, e)
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
