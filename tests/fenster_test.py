#!/usr/bin/env python3
"""Zwei Fenster überschreiben sich nicht, Hochladen wird nachgeprüft, Verbindung nur über den Server (2.12.0).
Nur erfundene Testdaten. Aufruf: python3 tests/fenster_test.py www [Bild]"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime, re
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve(); shot = sys.argv[2] if len(sys.argv) > 2 else ''
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class TS(socketserver.ThreadingTCPServer): daemon_threads = True
srv = TS(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:600])
PW = 'Testwort am PC 7'; U = f'http://127.0.0.1:{port}/index.html'; T = datetime.date.today(); d = lambda n: (T - datetime.timedelta(days=n)).strftime('%d.%m.%Y')
def datei(z, iban='CH5604835012345678009'): return ('Kontonummer:;' + iban + '\nDatum;Buchungstext;Gutschrift in CHF;Lastschrift in CHF;Saldo in CHF\n' + '\n'.join(z)).encode()
ALLES = [f'{d(9 - i)};Testladen {i} Musterort;;{10 + i}.00;{1000 - sum(range(10, 11 + i))}.00' for i in range(6)]
with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': 1300, 'height': 900}, service_workers='block'); c.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort()); errs = []
    def tab(ctx=c):
        p = ctx.new_page(); p.on('pageerror', lambda e: errs.append(str(e.stack or e)[:500])); p.on('dialog', lambda x: x.accept()); p.goto(U); p.wait_for_timeout(700); return p
    def auf(p): p.fill('#pin', PW); p.click('#unlockf button'); p.wait_for_function('()=>!S.locked&&!!D', timeout=9000); p.evaluate("()=>{ S.abLater=true; }")
    ADD = "async(k)=>{ for(let i=0;i<5;i++) D.tx.push({id:k+i,d:todayIso(),c:'_offen',a:5,sa:-5,n:'Neu',imp:true,src:'bank',bacc:'pf',acc:'pf'}); calc(); await save(); }"; N = '()=>D?.tx.length??null'; IM = "()=>JSON.parse(localStorage.getItem(ENC_KEY)).ct.length"
    a = tab(); a.evaluate("async(p)=>{ D=blank(); (D.flags??={}).cls1=true; S.abLater=true; D.settings.acAuto=false; calc(); await pcOwnPw(p); localStorage.setItem(PC_SOLO,'1'); S.view='start'; render(); }", PW); a.evaluate(ADD, 'a')
    # --- Zwei Fenster
    z = tab(); auf(z); check('F1 Zweites Fenster hat den aktuellen Stand', z.evaluate(N) == 5); a.wait_for_timeout(200); check('F2 Erstes Fenster pausiert mit klarer Meldung', a.evaluate('()=>FT.zu&&!D') and 'anderen Fenster' in a.inner_text('#main'), a.inner_text('#main')[:200])
    if shot: a.screenshot(path=shot + '1.png')
    z.evaluate(ADD, 'b'); a.evaluate("async()=>{ save(); localStorage.setItem(ENC_KEY,'kaputt'); }"); check('F3 Pausiertes Fenster kann nichts überschreiben', z.evaluate("()=>localStorage.getItem(ENC_KEY)!=='kaputt'"))
    a.evaluate("()=>ftZurueck()"); a.wait_for_function('()=>!!D', timeout=5000); check('F4 Zurück ins erste Fenster: ohne Passwort, mit allen Buchungen', a.evaluate(N) == 10); z.wait_for_timeout(200); check('F5 Das andere pausiert', z.evaluate('()=>FT.zu'))
    # Schlafendes Fenster: bekommt keine Nachricht, wacht mit altem Stand auf und speichert
    a.evaluate("()=>{ FT.ch.onmessage=null; }"); z.evaluate("()=>ftZurueck()"); z.wait_for_function('()=>!!D', timeout=5000); z.evaluate(ADD, 'c'); check('F6 Schlafendes Fenster hält noch den alten Stand', a.evaluate(N) == 10); a.evaluate("async()=>{ await save(); }"); a.wait_for_timeout(300); check('F7 Es darf beim Aufwachen nicht speichern und pausiert', a.evaluate('()=>FT.zu')); z.reload(); z.wait_for_timeout(700); auf(z); check('F8 Nichts verloren (früher: alles weg)', z.evaluate(N) == 15, z.evaluate(N))
    # Zeit der App-Sperre abgelaufen: Passwort nötig
    a.evaluate("()=>{ FT.at=Date.now()-60*60000; return ftZurueck(); }"); a.wait_for_timeout(300); check('F9 Nach Ablauf der App-Sperre wieder mit Passwort', a.evaluate('()=>S.locked&&!D') and a.locator('#pin').count() == 1); auf(a); check('F10 … und mit allen Buchungen', a.evaluate(N) == 15)
    # Während des Speicherns gewechselt
    a.evaluate("(q)=>{ for(let i=0;i<5;i++) D.tx.push({id:q+i,d:todayIso(),c:'_offen',a:5,sa:-5,n:'Neu',imp:true,src:'bank',bacc:'pf',acc:'pf'}); save(); }", 'd'); z.evaluate("()=>ftZurueck()"); z.wait_for_function('()=>!S.locked&&!!D||S.locked&&!FT.zu', timeout=6000)
    if z.evaluate('()=>S.locked'): auf(z)
    check('F11 Wechsel mitten im Speichern: erst fertig, dann übergeben', z.evaluate(N) == 20, z.evaluate(N))
    z.evaluate("(q)=>{ D.tx.push({id:q,d:todayIso(),c:'_offen',a:5,sa:-5,n:'Neu',imp:true,src:'bank',bacc:'pf',acc:'pf'}); save(); lock(); }", 'e'); z.wait_for_timeout(500); auf(z); check('F12 Gesperrt gleich nach dem Speichern: Buchung ist da', z.evaluate(N) == 21, z.evaluate(N)); a.close()
    # --- Hochladen
    z.evaluate("()=>{ D.tx=[]; D.accounts=D.accounts.filter(a=>a.main||a.id==='rueck'); D.accMap={}; calc(); save(); S.view='start'; render(); }"); H = lambda: z.evaluate("()=>document.querySelector('#dlg').open?document.querySelector('#dlgbody h3').textContent:''")
    def hoch(*inhalt):
        z.evaluate("()=>{ const g=document.querySelector('#dlg'); if(g.open) g.close(); bkUpDialog(); }"); z.set_input_files('#bkfile', files=[{'name': f'konto{i}.csv', 'mimeType': 'text/csv', 'buffer': x} for i, x in enumerate(inhalt)]); z.wait_for_timeout(200); z.click('#dlg [data-dlg=ok]'); z.wait_for_timeout(500); return H()
    h = hoch(datei(ALLES[:4]), datei([f'{d(4)};Anderes Konto;;1.00;10.00'], 'CH9300762011623852957')); check('H1 Erstes Mal mit zwei Konten: Kontowahl', 'Kontoausz' in h, h); z.select_option('#fia1', '_nein'); z.select_option('#fia0', ''); z.click('#dlg [data-dlg=ok]'); z.wait_for_timeout(200); check('H2 Ohne Konto geht es nicht still weiter', 'Kontoausz' in H()); z.select_option('#fia0', 'pf'); z.click('#dlg [data-dlg=ok]'); z.wait_for_timeout(300); z.click('#dlg [data-dlg=ok]'); z.wait_for_function("()=>/und nachgeprüft\\./.test(document.querySelector('#fipruef')?.textContent||'')", timeout=8000); check('H3 Vier Buchungen, gespeichert und nachgeprüft', z.evaluate(N) == 4 and '4 Buchungen' in z.inner_text('#fipruef'), (z.evaluate(N), z.inner_text('#fipruef'))); check('H4 Sagt, dass das andere Gerät sie noch nicht sieht', 'Server' in z.inner_text('#fipruef'))
    if shot: z.screenshot(path=shot + '2.png')
    h = hoch(datei(ALLES)); check('H5 Beim nächsten Mal direkt zur Vorschau', h == 'Vorschau', h); check('H6 Anderes Konto wählbar', z.locator('#fiandere').count() == 1); z.click('#dlg [data-dlg=ok]'); z.wait_for_function("()=>/und nachgeprüft\\./.test(document.querySelector('#fipruef')?.textContent||'')", timeout=8000); check('H7 Nur die zwei fehlenden dazu', z.evaluate(N) == 6, z.evaluate(N)); z.reload(); z.wait_for_timeout(700); auf(z); check('H8 Nach Neuladen alles da', z.evaluate(N) == 6)
    z.evaluate("()=>{ window.SI=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(k===ENC_KEY) return; return SI.call(this,k,v); }; }"); hoch(datei(ALLES + [f'{d(1)};Testladen neu Musterort;;7.00;900.00'])); z.click('#dlg [data-dlg=ok]'); z.wait_for_timeout(1500); check('H9 Nicht gespeichert wird deutlich gemeldet', 'nicht gespeichert' in z.inner_text('#dlgbody'), z.inner_text('#dlgbody')[-200:]); z.evaluate("()=>{ Storage.prototype.setItem=SI; document.querySelector('#dlg').close(); }"); z.evaluate("async()=>{ await save(); }")
    z.evaluate("()=>{ D.accounts.push({id:'zw',name:'Zweites',kind:'asset',grp:'alltag',cur:'CHF',rate:0,startYm:TODAY,start:0,out:0,outM:{},abos:false}); calc(); bkUpDialog(); }"); z.set_input_files('#bkfile', files=[{'name': 'konto.csv', 'mimeType': 'text/csv', 'buffer': datei(ALLES)}]); z.wait_for_timeout(300); check('H9b Bekannte Datei stellt das Konto selbst ein', z.input_value('#bkacc') == 'pf'); z.select_option('#bkacc', 'zw'); z.click('#dlg [data-dlg=ok]'); z.wait_for_timeout(500); check('H9c Bewusst anderes Konto gewählt: wird nicht übergangen', 'Kontoausz' in H(), H()); z.evaluate("()=>document.querySelector('#dlg').close()")
    dt = z.evaluate_handle("(t)=>{ const x=new DataTransfer(); x.items.add(new File([t],'konto.csv',{type:'text/csv'})); return x; }", datei(ALLES + [f'{d(0)};Testladen heute Musterort;;3.00;890.00']).decode()); z.dispatch_event('#main', 'drop', {'dataTransfer': dt}); z.wait_for_timeout(700); check('H10 Datei auf die Seite ziehen öffnet die Vorschau', H() == 'Vorschau', H()); z.evaluate(f"()=>document.querySelector('#dlg').close()")
    # --- Liste: Filter verschweigt nichts (2.12.1)
    z.evaluate("()=>{ S.view='buchungen'; S.bper=perRange('y'); S.facc='zw'; render(); }"); t = z.inner_text('#lifilter'); check('L1 Filter auf anderem Konto: deutlicher Hinweis mit Anzahl', 'Zweites' in t and f'{z.evaluate(N)} Buchungen' in t, t)
    if shot: z.screenshot(path=shot + '5.png')
    z.click('[data-act=lialle]'); check('L2 «Alle zeigen» hebt ihn auf', z.locator('#lifilter').count() == 0 and z.input_value('#facc') == ''); z.evaluate("()=>{ S.facc='zw'; S.q='xyz'; render(); }"); hoch(datei(ALLES)); z.select_option('#fia0', 'pf') if z.locator('#fia0').count() else None
    for _ in range(3):
        if 'fertig' in H(): break
        z.click('#dlg [data-dlg=ok]'); z.wait_for_timeout(500)
    check('L3 Abschluss nennt den Zeitraum der Datei', 'In der Datei: 6 Buchungen' in z.inner_text('#fidatei'), H()); z.click('[data-act=lizeig]'); z.wait_for_timeout(200); t = z.inner_text('#main'); check('L4 «Buchungen ansehen» zeigt sie ohne Filter', z.evaluate("()=>document.querySelectorAll('#main [data-act=edittx],#main .wrow[data-id]').length") >= 6 and z.locator('#lifilter').count() == 0, t[:900]); z.evaluate("()=>{ S.facc='zw'; render(); }"); z.reload(); z.wait_for_timeout(700); auf(z); check('L5 Nach dem nächsten Öffnen kein alter Filter', not z.evaluate('()=>S.facc'))
    # --- Nur über den Server
    ALT = r'23:59|Mitternacht|Aufs Handy|Mit Handy anmelden|Weiteres Handy|anderen Handy verbinden|PC verbinden|Geräte verbinden|Datei vom PC'
    funde = z.evaluate("""async(re)=>{ const R=new RegExp(re), out=[]; for(const v of ['start','buchungen','konten','daten','pcverbinden','wallet','import','mehr']){ S.view=v; try{ render(); }catch(e){ out.push(v+': '+e.message); } await new Promise(r=>setTimeout(r,60)); const m=R.exec(document.querySelector('#main').innerText+document.querySelector('nav').innerText); if(m) out.push(v+': '+m[0]); const g=document.querySelector('#dlg'); if(g.open) g.close(); } return out; }""", ALT); check('S1 PC: kein alter Verbindungsweg mehr sichtbar', not funde, funde); z.evaluate("()=>{ S.view='pcverbinden'; render(); }"); t = z.inner_text('#main'); check('S2 Seite «Server» mit den zwei Wegen', 'Erstes Gerät verbinden' in t and 'Mit Code' in t, t[:300])
    if shot: z.screenshot(path=shot + '3.png')
    r = z.evaluate("async()=>{ try{ await pairSendNow('x'); return 'gesendet'; }catch(e){ return e.message; } }"); check('S3 Finanzdaten gehen nicht mehr per QR-Code hinaus', 'Server' in r, r)
    c2 = b.new_context(viewport={'width': 1300, 'height': 900}, service_workers='block'); c2.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort()); n = tab(c2); t = n.inner_text('#main'); check('S4 Erste Seite am PC: beginnen oder mit dem Server verbinden', 'Am PC beginnen' in t and re.search(r'Server', t) and not re.search(ALT, t), t[:700])
    if shot: n.screenshot(path=shot + '4.png')
    n.evaluate("async()=>{ D=blank(); (D.flags??={}).cls1=true; S.abLater=true; D.settings.acAuto=false; calc(); const p=b64u(crypto.getRandomValues(new Uint8Array(24))); await setPin(p); const m=new Date(); m.setHours(23,59,59); localStorage.setItem(DAY_KEY,JSON.stringify({p,until:m.toISOString()})); S.view='start'; render(); }"); check('S5 PC «nur für heute»: Warnung und Knopf für ein Passwort', n.locator('#svtag [data-act=pcspw]').count() == 1); n.click('#svtag button'); n.wait_for_selector('#nasp'); n.wait_for_timeout(100); n.fill('#nasp', PW); n.fill('#nasq', PW); n.click('#dlg [data-dlg=ok]'); n.wait_for_function("()=>!document.querySelector('#dlg').open", timeout=8000); n.reload(); n.wait_for_timeout(700); check('S6 Danach bleiben die Daten, mit eigenem Passwort', n.evaluate("()=>S.locked&&!JSON.parse(localStorage.getItem(DAY_KEY)).p")); auf(n)
    hy = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block'); hy.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort()); check('Keine Skriptfehler', not errs, errs[:3]); b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
