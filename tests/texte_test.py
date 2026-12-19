#!/usr/bin/env python3
"""Tests für 1.99.13: Texte aus Bankdateien übernehmen (Empfänger/Zahler, Kontonummer, Buchungstext, weitere Information). Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/texte_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""() => { D = blank();
  D.accounts.push({id:'pk', name:'Testkonto', kind:'asset', grp:'alltag', cur:'CHF', rate:0, startYm:'2026-01', start:0, out:0, outM:{}, abos:false});
  D.accMap = {'id:PF1':'pk'}; D.settings.acAuto = false;
  const mk = (id, d, sa, n, extra) => Object.assign({id, d, sa, a:Math.abs(sa), c:'_offen', n, imp:1, src:'wallet', acc:'pk', bacc:'pk'}, extra||{});
  D.tx.push(mk('w1','2026-06-10',-42.5,'Testmarkt'), mk('w2','2026-06-11',2500,'Lohn'), mk('w3','2026-06-12',-9,'Kiosk',{pe:'Mein Kiosk'}), mk('w4','2026-06-13',-15,'Bäckerei',{pe:'Baeckerei', pa:1}));
  calc(); render(); return true; }"""
PL = """() => ({accs:[{key:'id:PF1', name:'PF', cur:'CHF', art:'Konto', bank:'Test', list:[
  {d:'2026-06-10', sa:-42.5, text:'Kauf/Dienstleistung vom 10.06.2026 Testmarkt Aarau', raw:'Kauf/Dienstleistung vom 10.06.2026 Karten Nr. 1234 Testmarkt Aarau Mitteilungen: Wocheneinkauf', cat:'', saldo:NaN},
  {d:'2026-06-11', sa:2500, text:'Gutschrift Beispiel AG', raw:'Gutschrift CH93 0076 2011 6238 5295 7 Auftraggeber: Beispiel AG Mitteilungen: Lohn Juni', cat:'', saldo:NaN},
  {d:'2026-06-12', sa:-9, text:'Kiosk Sued', raw:'Kauf/Dienstleistung vom 12.06.2026 Kiosk Sued', cat:'', saldo:NaN},
  {d:'2026-06-13', sa:-15, text:'Baeckerei Nord', raw:'Kauf/Dienstleistung vom 13.06.2026 Baeckerei Nord Zuerich', cat:'', saldo:NaN},
  {d:'2026-06-14', sa:-120, text:'Zahlung Dauerauftrag · Konto 12-345678-9 · Miete Juni', parts:['Zahlung Dauerauftrag; Empfänger Vermieter Muster', 'Konto 12-345678-9', 'Zahlungsgrund: Miete Juni'], raw:'x', cat:'', saldo:NaN}]}], rec:[]})"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)

def fresh(p):
    p.evaluate(SEED); p.evaluate("()=>{ if($('#dlg').open) $('#dlg').close(); }")
def run_apply(p, flag):
    return p.evaluate("([pl, flag])=>{ const P = eval(pl)(); const X = fiPlan(P, {'id:PF1':'pk'}, {}); if(flag !== null) S.ttOn = flag; fiApply(P, X, false); if($('#dlg').open) $('#dlg').close();"
                      " const g = id => D.tx.find(t=>t.id===id); return {n:D.tx.length, texte:X.texte, w1:g('w1'), w2:g('w2'), w3:g('w3'), w4:g('w4'), neu:D.tx.filter(t=>t.fi)}; }", [PL, flag])

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); fresh(p)

    f = p.evaluate("([pl])=>{ const P = eval(pl)(); return P.accs[0].list.map(x=>txFields(x)); }", [PL])
    check('T1 Buchungstext und weitere Information werden getrennt (Mitteilungen = weitere Information)', f[0]['bt'].startswith('Kauf/Dienstleistung') and 'Wocheneinkauf' in f[0]['wi'] and 'Wocheneinkauf' not in f[0]['bt'], f[0])
    check('T2 Zahler und IBAN aus «Auftraggeber:» und der Kontonummer', f[1]['pe'] == 'Beispiel AG' and f[1]['kn'] == 'CH9300762011623852957', f[1])
    check('T3 Händler ohne Stichwort wird aus dem Text abgeleitet', f[2]['pe'].lower().startswith('kiosk'), f[2])
    check('T4 Aufteilung der Spalten (UBS): Empfänger, Kontonummer, Zahlungsgrund', f[4]['pe'].startswith('Vermieter Muster') and f[4]['kn'] == '12-345678-9' and 'Miete Juni' in f[4]['wi'], f[4])

    r = run_apply(p, None)
    w = r
    check('T5 Vorschau zählt: bei 4 bestehenden Buchungen fehlt etwas', r['texte'] == 4, r['texte'])
    check('T6 Bestehende Buchung bekommt fehlende Texte (Wallet-Eintrag ← Bankzeile)', w['w1'].get('bt', '').startswith('Kauf/Dienstleistung') and 'Wocheneinkauf' in w['w1'].get('wi', '') and w['w1'].get('pe', '').lower().startswith('testmarkt'), w['w1'])
    check('T7 Zahler und IBAN beim Lohn ergänzt', w['w2'].get('pe') == 'Beispiel AG' and w['w2'].get('kn') == 'CH9300762011623852957', w['w2'])
    check('T8 Von Hand eingegebener Empfänger wird nie überschrieben', w['w3']['pe'] == 'Mein Kiosk' and w['w3'].get('bt'), w['w3'])
    check('T9 Automatisch erkannter Empfänger darf durch den genaueren aus der Datei ersetzt werden', w['w4']['pe'].lower().startswith('baeckerei') and w['w4']['pe'] != 'Baeckerei' or w['w4']['pe'] == 'Baeckerei Nord', w['w4'])
    check('T10 Die eine wirklich neue Zeile wird als Buchung angelegt, mit allen Texten', r['n'] == 5 and len(r['neu']) == 1 and r['neu'][0]['kn'] == '12-345678-9' and r['neu'][0]['pe'].startswith('Vermieter'), r['neu'])
    check('T11 Beträge bleiben unverändert (nur Texte ergänzt)', abs(w['w1']['sa'] + 42.5) < .001 and abs(w['w2']['sa'] - 2500) < .001)
    r2 = run_apply(p, None)
    check('T12 Dieselbe Datei nochmals: nichts Neues, keine Doppelten', r2['n'] == 5 and r2['texte'] == 0, (r2['n'], r2['texte']))

    fresh(p); r3 = run_apply(p, False)
    check('T13 Option aus: bestehende Buchungen bleiben unverändert', not r3['w1'].get('bt') and not r3['w2'].get('kn') and r3['n'] == 5, r3['w1'])

    # Vorschau-Dialog: Wahlmöglichkeit sichtbar
    fresh(p)
    p.evaluate("([pl])=>{ const P = eval(pl)(); fiPreview(P, {'id:PF1':'pk'}, {}); }", [PL]); p.wait_for_timeout(300)
    txt = p.evaluate("()=>document.getElementById('dlgbody').innerText")
    check('T14 Vorschau zeigt die Wahl «Fehlende Texte ergänzen» mit Anzahl', p.evaluate("()=>!!document.getElementById('fit')") and 'bestehenden Buchungen fehlt' in txt, txt[-300:])
    p.uncheck('#fit'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(500)
    if p.evaluate("()=>$('#dlg').open"): p.evaluate("()=>$('#dlg').close()")
    check('T15 Haken weg → keine Texte in bestehende Buchungen übernommen', p.evaluate("()=>!D.tx.find(t=>t.id==='w1').bt"))

    # Buchungsdialog zeigt und speichert die Bankangaben
    fresh(p); run_apply(p, None)
    p.evaluate("()=>txDialog(D.tx.find(t=>t.id==='w2'))"); p.wait_for_timeout(300)
    vals = p.evaluate("()=>({kn:document.getElementById('bdkn').value, bt:document.getElementById('bdbt').value, wi:document.getElementById('bdwi').value})")
    check('T16 Buchungsdialog zeigt Kontonummer, Buchungstext und weitere Information', vals['kn'] == 'CH9300762011623852957' and vals['bt'] and 'Lohn' in vals['wi'], vals)
    p.fill('#bdwi', 'Lohn Juni, Nachzahlung'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(300)
    check('T17 Geänderte weitere Information wird gespeichert', p.evaluate("()=>D.tx.find(t=>t.id==='w2').wi") == 'Lohn Juni, Nachzahlung')
    body = p.evaluate("()=>{ for(const v of ['buchungen','konten','start']){ S.view=v; render(); } return document.body.innerText; }")
    check('T18 Keine unfertigen Werte im Bildschirm', not any(w in body for w in ['NaN', 'undefined']), body[:200])
    check('T19 Keine JavaScript-Fehler', not errs, errs)
    b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen'); sys.exit(1 if fails else 0)
