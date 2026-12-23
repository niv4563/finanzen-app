#!/usr/bin/env python3
"""Tests für 1.99.4: Funktionen wie Wallet – Rechner im Betrag, Vorlagen, Duplizieren, Beleg, Bestätigen,
mehrere Buchungen auf einmal, Garantien. Nur erfundene Testdaten. Datum fest auf den 13. Dezember 2026.
Aufruf: python3 tests/wallet_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime, base64
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""() => { D = blank(); D.cats.push({id:'tcafe', name:'Testcafé', group:'freizeit', acc:null});
  D.tx.push({id:'w1', d:'2026-12-10', c:'lebensmittel', a:42.50, n:'Testladen', acc:'pf', tags:['test']},
            {id:'w2', d:'2026-12-11', c:'_offen', a:9.80, n:'Testbäcker', acc:'pf'},
            {id:'w3', d:'2026-12-12', c:'_offen', a:4.20, n:'Testkiosk', acc:'pf'});
  calc(); render(); return true; }"""
# 1×1-Pixel-PNG (erfunden) als Beleg
PNG = base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==')

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)
CLOSE = "()=>{ if($('#dlg').open) $('#dlg').close(); }"

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 12, 13, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED); p.evaluate(CLOSE)

    # W1 Rechner
    p.evaluate("()=>txDialog(null)"); p.wait_for_timeout(200)
    p.fill('#fa', '12.50+8.20'); p.wait_for_timeout(100)
    check('W1 Rechner: Vorschau «= 20.70» beim Tippen', '= 20.70' in p.evaluate("()=>$('#facalc')?.textContent || ''"))
    p.select_option('#fc', 'tcafe'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(300)
    r = p.evaluate("()=>{ const t = D.tx.find(x=>x.c==='tcafe'); return t && t.a; }")
    check('W2 Rechner: gespeichert wird das Ergebnis 20.70', r == 20.7, r)

    # W3–W4 Vorlage
    p.evaluate("()=>txDialog(D.tx.find(t=>t.id==='w1'))"); p.wait_for_timeout(200)
    p.click('[data-wlact="tpl"]'); p.wait_for_timeout(100); p.evaluate(CLOSE)
    check('W3 «Als Vorlage» speichert Kategorie, Betrag, Konto, Labels', p.evaluate("()=>{ const v=D.tpl[0]; return v && v.c==='lebensmittel' && v.a===42.5 && v.tags[0]==='test'; }"))
    p.evaluate("()=>txDialog(null)"); p.wait_for_timeout(200)
    p.click('[data-wltpl]'); p.wait_for_timeout(300)
    r = p.evaluate("()=>({fa:$('#fa').value, fc:$('#fc').value, tags:$('#ftags')?.value, head:$('#dlgbody h3').textContent})")
    check('W4 Neue Buchung aus Vorlage: alles ausgefüllt', r['fc'] == 'lebensmittel' and r['fa'] in ('42.50', "42.50") and 'test' in (r['tags'] or '') and 'Neue' in r['head'], r)
    n0 = p.evaluate("()=>D.tx.length"); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(300)
    check('W5 Vorlage gespeichert = neue Buchung mit heutigem Datum', p.evaluate("()=>D.tx.length") == n0 + 1 and p.evaluate("()=>D.tx.at(-1).d") == '2026-12-13')

    # W6 Duplizieren
    p.evaluate("()=>txDialog(D.tx.find(t=>t.id==='w1'))"); p.wait_for_timeout(200)
    p.click('[data-wlact="dup"]'); p.wait_for_timeout(300)
    r = p.evaluate("()=>({head:$('#dlgbody h3').textContent, fa:$('#fa').value, fd:$('#fd').value, fn:$('#fn').value})")
    check('W6 Duplizieren öffnet neue Buchung mit gleichen Angaben und heutigem Datum', 'Neue' in r['head'] and r['fa'] == '42.50' and r['fd'] == '2026-12-13' and r['fn'] == 'Testladen', r)
    p.evaluate(CLOSE)

    # W7 Bestätigen, W8 Beleg
    p.evaluate("()=>txDialog(D.tx.find(t=>t.id==='w2'))"); p.wait_for_timeout(200)
    p.click('[data-wlact="ok"]'); p.wait_for_timeout(100)
    check('W7 Bestätigen setzt ✓', p.evaluate("()=>D.tx.find(t=>t.id==='w2').ok===1"))
    with p.expect_file_chooser() as fc: p.click('[data-wlact="att"]')
    fc.value.set_files(files=[{'name': 'beleg.png', 'mimeType': 'image/png', 'buffer': PNG}]); p.wait_for_timeout(800)
    check('W8 Beleg anhängen: Bild verkleinert als JPEG gespeichert', p.evaluate("async()=>{ const x=belParts(D.att?.w2)[0]; if(!x?.id) return false; const u=await belBytes(x); return u[0]===255&&u[1]===216; }"))
    p.evaluate(CLOSE); p.evaluate("()=>{ S.view='buchungen'; render(); }"); p.wait_for_timeout(300)
    t = p.evaluate("()=>[...document.querySelectorAll('#main [data-id=\"w2\"] .wlmark')].map(x=>x.textContent).join('')")
    check('W9 Liste zeigt ✓ und 📎', '✓' in t and '📎' in t, t)

    # W10–W13 Mehrere auf einmal
    p.click('#wlselbtn'); p.wait_for_timeout(300)
    p.click('#main [data-id="w2"]'); p.click('#main [data-id="w3"]'); p.wait_for_timeout(200)
    check('W10 Auswahl: Klick wählt aus statt zu öffnen', not p.evaluate("()=>$('#dlg').open") and '2 ausgewählt' in p.evaluate("()=>$('#wlselbar')?.innerText || ''"))
    p.click('[data-wlbulk="cat"]'); p.wait_for_timeout(200); p.select_option('#wlbv', 'tcafe'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(400)
    check('W11 Kategorie für beide gesetzt', p.evaluate("()=>['w2','w3'].every(id=>D.tx.find(t=>t.id===id).c==='tcafe')"))
    p.click('#main [data-id="w3"]'); p.wait_for_timeout(100); p.click('[data-wlbulk="arch"]'); p.wait_for_timeout(300)
    r = p.evaluate("()=>({gone:!D.tx.some(t=>t.id==='w3'), arch:(D.txArchiv||[]).some(t=>t.id==='w3' && t.archWhy==='von-hand'), undo:!!S.undo})")
    check('W12 Archivieren: aus der Liste, im Archiv, Rückgängig möglich', r['gone'] and r['arch'] and r['undo'], r)
    p.click('#wlselbar [data-act="wlsel"]'); p.wait_for_timeout(300)
    check('W13 Auswahl beenden: Leiste weg', not p.evaluate("()=>!!$('#wlselbar')"))

    # W14–W16 Garantien
    p.evaluate("()=>{ S.view='kaufen'; render(); }"); p.wait_for_timeout(300)
    check('W14 Karte «Garantien» bei Kaufen', p.evaluate("()=>!!$('#garcard')"))
    p.click('#garcard [data-act="garnew"]'); p.wait_for_timeout(200)
    p.fill('#gn', 'Testgerät'); p.fill('#gk', '2025-02-01'); p.fill('#gm', '24'); p.fill('#gp', '499'); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(300)
    r = p.evaluate("()=>({end: wlGarEnd(D.gar[0]), card: $('#garcard').innerText, n: notifyItems().filter(x=>x.id>=2000 && x.id<2100).map(x=>new Date(x.at).toISOString().slice(0,10))})")
    check('W15 Garantie bis 01.02.2027, in der Liste', r['end'] == '2027-02-01' and 'Testgerät' in r['card'], r)
    check('W16 Erinnerungen 30 Tage vorher und am Ablauftag', r['n'] == ['2027-01-02', '2027-02-01'], r)
    p.evaluate("()=>txDialog(D.tx.find(t=>t.id==='w1'))"); p.wait_for_timeout(200); p.click('[data-wlact="gar"]'); p.wait_for_timeout(300)
    check('W17 Garantie aus einer Buchung: Name, Datum, Preis übernommen', p.evaluate("()=>$('#gn').value==='Testladen' && $('#gk').value==='2026-12-10' && $('#gp').value==='42.50'"))
    p.evaluate(CLOSE)
    # W18–W19 Ohne Wallet arbeiten
    p.evaluate("()=>{ D.tx.push({id:'b1', d:'2026-12-01', c:'lebensmittel', a:10, sa:-10, n:'Testbank', src:'bank', imp:true, bacc:'pf', acc:'pf'}); D.bal = {pf:{v:1000, d:'2026-12-01'}}; S.view='daten'; render(); }"); p.wait_for_timeout(300)
    t = p.evaluate("()=>$('#wlready')?.innerText || ''")
    check('W18 Karte «Ohne Wallet arbeiten»: Privatkonto aktuell', 'Ohne Wallet arbeiten' in t and '✓ aktuell' in t, t)
    r = p.evaluate("()=>notifyItems().filter(x=>x.id===2100).map(x=>new Date(x.at).toISOString().slice(0,10))")
    check('W19 Erinnerung «Kontoauszüge hochladen» am 1. des nächsten Monats', r == ['2027-01-01'] or r == ['2026-12-31'], r)
    # W20 Wallet abschliessen
    p.evaluate("()=>{ S.view='daten'; render(); }"); p.wait_for_timeout(300)
    p.click('[data-act="wldone"]'); p.wait_for_timeout(200); p.click('#dlg [data-dlg="ok"]'); p.wait_for_timeout(300)
    check('W20 Wallet abschliessen: Datum festgehalten, Hinweis sichtbar', p.evaluate("()=>D.settings.walletDone==='2026-12-13' && /Wallet abgeschlossen/.test($('#wldone')?.innerText||'')"))
    check('Keine JavaScript-Fehler', not errs, errs[:3])
    b.close()

print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
