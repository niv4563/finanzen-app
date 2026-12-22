#!/usr/bin/env python3
"""Kreditkarten und Konten aus Excel (2.6.1): zwei Karten, je eine Datei, erkannt an der Kartennummer.
Nur erfundene Testdaten. Aufruf: python3 tests/excel_test.py www"""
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
    import zipfile, io, csv, re, html
    def xlsx(sheets, refs=True, shared=True):
        """Excel-Datei ohne Fremdbibliothek: Tage als Zahl, Beträge als Zahl, Texte gemeinsam abgelegt – wie Excel es speichert."""
        ss = []; z0 = io.BytesIO(); z = zipfile.ZipFile(z0, 'w', zipfile.ZIP_DEFLATED); E = lambda s: html.escape(s, quote=False)
        def cell(v, c, r):
            a = f' r="{chr(65 + c)}{r}"' if refs else ''
            if isinstance(v, datetime.date): return f'<c{a} s="1"><v>{(v - datetime.date(1899, 12, 30)).days}</v></c>'
            if isinstance(v, (int, float)): return f'<c{a}><v>{v!r}</v></c>'
            if v == '': return '' if refs else f'<c{a}/>'
            if not shared: return f'<c{a} t="inlineStr"><is><t>{E(v)}</t></is></c>'
            ss.append(v); return f'<c{a} t="s"><v>{len(ss) - 1}</v></c>'
        for i, (n, rows) in enumerate(sheets, 1): z.writestr(f'xl/worksheets/sheet{i}.xml', '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>' + ''.join(f'<row r="{r}">' + ''.join(cell(v, c, r) for c, v in enumerate(row)) + '</row>' for r, row in enumerate(rows, 1)) + '</sheetData></worksheet>')
        z.writestr('xl/sharedStrings.xml', '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + ''.join(f'<si><t>{E(s)}</t></si>' for s in ss) + '</sst>')
        z.writestr('xl/workbook.xml', '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + ''.join(f'<sheet name="{n}" sheetId="{i}" r:id="rId{i}"/>' for i, (n, _) in enumerate(sheets, 1)) + '</sheets></workbook>')
        z.writestr('xl/_rels/workbook.xml.rels', '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' + ''.join(f'<Relationship Id="rId{i}" Target="worksheets/sheet{i}.xml"/>' for i in range(1, len(sheets) + 1)) + '</Relationships>'); z.close(); return list(z0.getvalue())
    def grid(txt):
        out = []
        for r in csv.reader(io.StringIO(txt.lstrip('\ufeff')), delimiter=';'):
            row = []
            for v in r:
                v = re.sub(r'^="(.*)"$', r'\1', v)
                if re.fullmatch(r'\d\d\.\d\d\.\d{4}', v): v = datetime.date(*map(int, reversed(v.split('.'))))
                elif re.fullmatch(r'-?\d+(\.\d+)?', v): v = float(v)
                row.append(v)
            out.append(row)
        return out
    same = lambda t: re.sub(r'Kartenkonto:;0000 0000 0000 \d{4}', 'Kartenkonto:;0000 0000 0000 9999', t)      # beide Karten hängen am selben Kartenkonto
    C1, C2 = same(karte(K1, '0001')), same(karte(K2, '0002')); X1, X2, XP = [xlsx([('Export', grid(t))]) for t in (C1, C2, pf(P))]
    def files(L): return p.evaluate("(L)=>{ window.FF=L.map(([n,b])=>new File([typeof b==='string'?b:new Uint8Array(b)],n)); }", L)
    parse = lambda L: (files(L), p.evaluate("async()=>{ const f=await zipOpen(FF); const P=bxBuild((await Promise.all(f.map(async x=>bxParse(x.name,await bkReadFile(x))))).filter(Boolean)); return P.accs.map(a=>[a.key,a.name,a.list.map(x=>[x.d,Math.round(x.sa*100),x.text])]); }"))[1]
    fresh('2026-12-22'); a = parse([('k1.csv', C1), ('k2.csv', C2), ('p.csv', pf(P))]); e = parse([('export.xlsx', X1), ('export (1).xlsx', X2), ('p.xlsx', XP)])
    check('X1 Excel liefert Zeile für Zeile dasselbe wie CSV (Tag, Betrag, Text, Konto)', a == e and [len(x[2]) for x in e] == [4, 4, 10], (a, e))
    check('X2 Zwei Karten am selben Kartenkonto: an der Kartennummer getrennt', [x[1] for x in e[:2]] == ['Kreditkarte …0001', 'Kreditkarte …0002'] and e[0][0] != e[1][0], [x[:2] for x in e])
    r = parse([('dokument', X1), ('dokument2.xlsm', xlsx([('A', grid(C2))], refs=False, shared=False))]); check('X3 Ohne Dateiendung, ohne Zellbezüge: gleich erkannt', [x[2] for x in r] == [x[2] for x in a[:2]], r)
    r = parse([('beide.xlsx', xlsx([('Info', [['Hallo']]), ('Karte A', grid(C1)), ('Karte B', grid(C2))]))]); check('X4 Beide Karten in einer Excel-Datei auf zwei Blättern: zwei Konten', [x[1] for x in r] == ['Kreditkarte …0001', 'Kreditkarte …0002'], r)
    r = parse([('roh.xlsx', xlsx([('T', [[l] for l in C1.lstrip('\ufeff').split('\n') if l])]))]); check('X5 CSV in Excel geöffnet, alles in einer Spalte: gelesen', len(r) == 1 and r[0][2] == a[0][2], r)
    nr = lambda s, l='Karte:': C1.replace('Karte:;XXXX XXXX XXXX 0001 PostFinance Visa Classic Card', f'{l};{s}')
    for i, (l, s) in enumerate([('Kartennummer', 'XXXX XXXX XXXX 0001'), ('Karten-Nr.', '4000 12** **** 0001'), ('Karte', '4000123412340001'), ('Karte:', '************0001'), ('Produkt', 'Visa XXXX-XXXX-XXXX-0001')]): r = parse([('a.csv', nr(s, l))]); check(f'X6.{i} Kartennummer «{l} {s}» erkannt', r[0][1] == 'Kreditkarte …0001', r[0][:2])
    ohne = lambda t: re.sub(r'Karte:;[^\n]*\n', '', t); r = parse([('a.csv', ohne(C1)), ('b.csv', ohne(C2))]); check('X7 Fehlt die Kartennummer: nie zwei Dateien still zusammengelegt', len(r) == 2, [x[:2] for x in r])
    r = parse([('t1.xlsx', X1), ('t2.xlsx', xlsx([('E', grid(same(karte(K1 + [('2026-12-15', 'NEU', -100)], '0001'))))]))]); check('X8 Zwei Dateien derselben Karte mit gemeinsamem Zeitraum: ein Konto, nichts doppelt', len(r) == 1 and len(r[0][2]) == 5, r)
    # Neuaufbau über die Oberfläche
    fresh('2026-12-22'); files([('export.xlsx', X1), ('export (1).xlsx', X2), ('konto.xlsx', XP)]); p.evaluate("async()=>{ HT.shut(); await nbRead(FF); }"); p.wait_for_timeout(200); t = p.inner_text('#dlgbody')
    check('N1 Neuaufbau: drei Excel-Dateien, beide Karten mit Nummer angeschrieben', '0001' in t and '0002' in t and p.locator('[data-nb]').count() == 3 and 'Nicht erkannt' not in t, t[:400])
    r = p.evaluate("()=>[...document.querySelectorAll('[data-nbacc]')].map(s=>s.value)"); check('N2 Jede Karte bekommt ein eigenes Konto', len(set(x for x in r if x != '_new')) == len([x for x in r if x != '_new']), r)
    r = p.evaluate("async()=>{ HT.shut(); const P=NB.P, V=[-15,-80,3123.45]; const r=nbRun(P,nbGuess(P).map((g,i)=>({a:g.a,id:g.id,v:V[i]})),[]); window.K2=r.res[1].id; window.K1=r.res[0].id; return r.res.map(x=>[x.ok,x.good]); }"); v = val(); ids = p.evaluate("()=>[K1,K2]")
    check('N3 Neuaufbau sauber, Kontostände je Karte richtig', all(x[0] for x in r) and [v[ids[0]], v[ids[1]], v['pf']] == [-1500, -8000, 312345], (r, v))
    lad = p.evaluate("()=>[K1,K2].map(k=>D.tx.filter(t=>t.bacc===k&&/LADUNG/.test(t.n)).map(t=>t.d).sort())"); check('N4 Jede Ladung auf der richtigen Karte', lad == [['2026-11-24', '2026-12-11'], ['2026-11-28', '2026-12-21']], lad)
    n = p.evaluate("()=>D.tx.length")
    # Später normal hochladen, falsches Konto gewählt
    XN = xlsx([('Export', grid(same(karte(K2 + [('2026-12-23', 'NEUKAUF', -1234)], '0002'))))]); clock('2026-12-23')
    def hoch(L, acc):
        files(L); p.evaluate("(acc)=>{ HT.shut(); bkUpRun(FF,acc); }", acc)
        for _ in range(12):
            p.wait_for_timeout(150); t = p.evaluate("()=>document.querySelector('#dlg').open?document.querySelector('#dlgbody').innerText:''")
            if t.startswith('Import fertig'): break
            if t: p.evaluate("()=>document.querySelector('#dlg [data-dlg=ok]')?.click()")
        p.evaluate("()=>HT.shut()"); return t
    t = hoch([('export.xlsx', X1), ('export (1).xlsx', XN)], 'pf'); w = val(); check('H1 Beide Karten normal als Excel hochgeladen, falsches Konto gewählt: trotzdem jede auf ihre Karte, nur Neues', w[ids[0]] == v[ids[0]] and w[ids[1]] == v[ids[1]] - 1234 and w['pf'] == v['pf'] and p.evaluate("()=>D.tx.length") == n + 1, (v, w, t[:200]))
    t = hoch([('k1.csv', C1), ('k2.csv', same(karte(K2 + [('2026-12-23', 'NEUKAUF', -1234)], '0002')))], 'pf'); check('H2 Dasselbe danach als CSV: nichts doppelt', val() == w and p.evaluate("()=>D.tx.length") == n + 1, (w, val()))
    # Kein Bankauszug
    r = p.evaluate("async(b)=>{ const f=new File([new Uint8Array(b)],'budget.xlsx'); const o=await zipOpen([f]); return o.length===1&&o[0]===f; }", xlsx([('Budget', [['Position', 'Jan', 'Feb', 'Mär', 'Apr'], ['Miete', 1500.0, 1500.0, 1500.0, 1500.0]])])); check('B1 Budget-Excel bleibt unverändert', r)
    files([('alt.xls', [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1] + [0] * 600)]); p.evaluate("()=>nbRead(FF)"); p.wait_for_timeout(150); t = p.inner_text('#dlgbody'); check('B2 Altes Excel-Format: klare Anweisung', '.xlsx speichern' in t, t); p.evaluate("()=>HT.shut()")
    p.evaluate("()=>{ nbOpen(); }"); p.wait_for_timeout(150); check('B3 Dateiauswahl lässt Excel zu', '.xlsx' in (p.get_attribute('#nbfile', 'accept') or ''))
    check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
