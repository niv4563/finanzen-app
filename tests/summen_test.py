#!/usr/bin/env python3
"""Tests für 2.0.2: drei Stufen «Verfügbar» (Konten, die zählen), «Reserve» (alle ausser Säule 3a und Invest)
und «Gesamtvermögen» (alles, nur unter Analyse › Gesamtvermögen nach Fingerabdruck bzw. Windows Hello).
Nur erfundene Testdaten. Datum fest 15.06.2026.
Aufruf: python3 tests/summen_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
# Erfunden: Konto 1000, Karte −200, Bargeld 50 (zählen) · Sparkonto 4000, Notgroschen 2500 (zählen nicht) · Säule 3a 9000, Depot 3000 (gebunden)
SEED = r"""() => { D = blank();
  const acc = (id, name, grp, start, extra) => Object.assign({id, name, kind:'asset', grp, cur:'CHF', rate:0, startYm:'2026-01', start, out:0, outM:{}, abos:false}, extra||{});
  D.accounts.push(acc('ko','Testkonto','alltag',1000), acc('kk','Testkarte','karte',0,{kind:'debt'}), acc('ba','Bargeld','alltag',50),
    acc('sp','Sparkonto','sparen',4000), acc('re','Notgroschen','sparen',2500), acc('s3','Säule 3a','vorsorge',9000), acc('iv','Depot','invest',3000));
  D.tx.push({id:'t1', d:'2026-06-03', a:200, c:'lebensmittel', acc:'kk', n:'Einkauf'});
  D.statsPref = {ko:true, kk:true, ba:true, sp:false, re:false, s3:false, iv:false}; statsPrefApply();
  calc(); return true; }"""
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:300])
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://localhost:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0))
    p.goto(f'http://localhost:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
    close = "()=>{ const d=document.querySelector('#dlg'); if(d && d.open) d.close(); }"
    p.evaluate(close); p.evaluate("()=>{ S.view='start'; S.stab='konten'; render(); }"); p.wait_for_timeout(400); p.evaluate(close)
    s = p.evaluate("()=>({av:availSum(), rs:reserveSum(), avn:availAccs().map(a=>a.id), rsn:reserveAccs().map(a=>a.id)})")
    check('S1 Verfügbar = Konten, die zählen: 1000 − 200 + 50 = 850', abs(s['av'] - 850) < .005 and {'ko', 'kk', 'ba'} <= set(s['avn']) and not {'sp', 're', 's3'} & set(s['avn']), s)
    check('S2 Reserve = alle ausser Säule 3a und Invest: 850 + 4000 + 2500 = 7350', abs(s['rs'] - 7350) < .005 and 's3' not in s['rsn'] and 'iv' not in s['rsn'] and 'sp' in s['rsn'], s)
    t = p.evaluate("()=>[...document.querySelectorAll('#main .htiles .ht.all')].map(e=>[e.dataset.id, e.innerText, e.dataset.act])")
    check('S3 Erste Zeile: «Verfügbar» 850.00 und «Reserve» verdeckt (Fingerabdruck)', len(t) == 2 and t[0][0] == 'all' and 'Verfügbar' in t[0][1] and '850.00' in t[0][1] and t[1][0] == 'res' and '•••••' in t[1][1] and "7'350" not in t[1][1] and t[1][2] == 'l2open', t)
    tl = p.evaluate("()=>[...document.querySelectorAll('#main .htiles .ht')].map(e=>e.innerText).join('|')")
    check('S3b Keine Kachel für Säule 3a und Depot; Sparkonto ohne Betrag', 'Säule 3a' not in tl and 'Depot' not in tl and "9'000" not in tl and "4'000" not in tl and "2'500" not in tl, tl)
    lay = p.evaluate("()=>{ const L=[...document.querySelectorAll('#main .htiles .ht')].map(e=>e.getBoundingClientRect()); return {row1:L[0].top===L[1].top, row2:L[2].top>L[0].top+10, wide:L[0].width>L[2].width*1.6}; }")
    check('S3c Verfügbar und Reserve auf einer Zeile, Konten darunter', lay['row1'] and lay['row2'] and lay['wide'], lay)
    nav = p.evaluate("()=>document.querySelector('#nav1 .dhead .small')?.textContent||''")
    check('S4 Menü oben zeigt «Verfügbar CHF 850»', nav.replace('\u2019', "'") == 'Verfügbar CHF 850', nav)
    g = p.evaluate("()=>document.querySelector('.hdash .hgauge.big')?.innerText||''")
    check('S5 Tachometer «Reserve» verdeckt, solange die Reserve zu ist', 'Reserve' in g and '•••' in g and 'Mt.' not in g, g)
    p.evaluate("()=>{ L2.open = true; render(); }"); p.wait_for_timeout(300); p.evaluate(close)
    t2 = p.evaluate("()=>({tiles:[...document.querySelectorAll('#main .htiles .ht')].map(e=>e.innerText).join('|'), g:document.querySelector('.hdash .hgauge.big')?.innerText||''})")
    check('S5b Nach dem Fingerabdruck: Reserve 7\'350.00, Sparkonto 4\'000.00, Tachometer mit Monaten (ohne Säule 3a, Invest)', "7'350.00" in t2['tiles'] and "4'000.00" in t2['tiles'] and 'Säule 3a' not in t2['tiles'] and 'Mt.' in t2['g'] and 'ohne Säule 3a, Invest' in t2['g'], t2)
    p.evaluate("()=>{ l3Hide(l3Locked); }"); p.wait_for_timeout(200)
    check('S5c Handy gesperrt: Reserve wieder verdeckt', not p.evaluate("()=>l2Vis()"))
    p.evaluate("()=>{ S.view='kverlauf'; S.kvAcc='res'; S.kvPer='mon'; render(); }"); p.wait_for_timeout(300); p.evaluate(close)
    k = p.evaluate("()=>({h:document.querySelector('header h1')?.textContent, top:document.querySelector('.kvhead')?.innerText||'', btn:!!document.querySelector('.kvhead [data-act=kvbal]'), on:document.querySelector('.kvacc .on')?.textContent, pick:document.querySelector('.kvacc')?.innerText||''})")
    check('S6 Kontoverlauf «Reserve»: Titel, Stand 7\'350.00, kein Knopf «Stand eintragen»', k['h'] == 'Reserve' and "7'350.00" in k['top'] and 'ohne Säule 3a' in k['top'] and not k['btn'] and k['on'] == 'Reserve' and 'Säule 3a' not in k['pick'] and 'Depot' not in k['pick'], k)
    d = p.evaluate("()=>{ const m = kvDaily(reserveAccs(), '2026-06-01', '2026-06-15'); return [m.get('2026-06-02'), m.get('2026-06-15')]; }")
    check('S7 Tagesstand Reserve: vor dem Einkauf 7550, heute 7350', d == [7550, 7350], d)
    one = p.evaluate("()=>{ const m = kvDaily([D.accounts.find(a=>a.id==='sp')], '2026-06-14', '2026-06-15'); return m.get('2026-06-15'); }")
    check('S8 Ausgeschaltetes Konto hat im Verlauf seinen echten Stand (4000, nicht 0)', one == 4000, one)
    p.evaluate("()=>{ S.view='statistik'; S.atab2='verm'; render(); }"); p.wait_for_timeout(400); p.evaluate(close)
    w = p.evaluate("()=>({tr:document.querySelector('.smtrend')?.innerText||'', we:document.querySelector('#wealth .wkpi')?.innerText||'', tab:document.querySelector('#wealth')?.innerText||''})")
    check('S9 Statistik › Vermögen: Verlauf 12 Monate mit Reserve und Verfügbar', '12 Monate' in w['tr'] and "7'350" in w['tr'] and '850' in w['tr'], w['tr'][:200])
    check('S10 Vermögenskarte zeigt Stufe 1 und 2, aber weder Säule 3a noch Depot', 'Verfügbar' in w['we'] and 'Reserve (ohne Säule 3a, Invest)' in w['we'] and "7'350.00" in w['we'] and "9'000" not in w['tab'] and 'Depot' not in w['tab'], w['tab'][:400])
    p.evaluate("()=>{ D.bal={}; S.view='statistik'; S.atab2='saldo'; render(); }"); p.wait_for_timeout(400); p.evaluate(close)
    kt = p.evaluate("()=>[...document.querySelectorAll('#main .xcard h3')].map(h=>h.closest('.xcard').innerText).find(t=>t.startsWith('Kontostandtrend'))||''")
    check('S11 Kontostandtrend ohne eingetragenen Stand ist nicht leer (Verlauf aus den Buchungen)', 'Tag für Tag' in kt and 'Trag bei deinen Konten' not in kt, kt[:200])
    p.evaluate("()=>{ S.view='konten'; render(); }"); p.wait_for_timeout(300); p.evaluate(close)
    ko = p.evaluate("()=>document.querySelector('#main')?.innerText||''")
    check('S12 Einstellungen › Konten erklären den Schalter, zeigen beide Summen, Säule 3a ohne Betrag', 'zählt zu «Verfügbar»' in ko and 'Reserve (ohne Säule 3a, Invest): CHF' in ko and 'Betrag nur unter Analyse › Gesamtvermögen' in ko and "9'000" not in ko, ko[:300])
    # Stufe 3: ohne Windows Hello / Fingerabdruck keine Beträge
    p.evaluate("()=>{ S.view='gesamt'; render(); }"); p.wait_for_timeout(600)
    g0 = p.evaluate("()=>({t:document.querySelector('#main')?.innerText||'', tab:HUBS.find(h=>h.k==='ana').tabs.map(t=>t[1])})")
    check('S15 Menü Analyse › Gesamtvermögen vorhanden; ohne Fingerabdruck keine Beträge, Hinweis zum Einrichten', 'Gesamtvermögen' in g0['tab'] and "9'000" not in g0['t'] and "19'350" not in g0['t'] and 'Windows Hello' in g0['t'], g0)
    # Mit (virtuellem) Windows Hello: öffnen
    cdp = ctx.new_cdp_session(p); cdp.send('WebAuthn.enable')
    cdp.send('WebAuthn.addVirtualAuthenticator', {'options': {'protocol': 'ctap2', 'transport': 'internal', 'hasResidentKey': False, 'hasUserVerification': True, 'isUserVerified': True, 'automaticPresenceSimulation': True}})
    p.evaluate("()=>{ S.view='start'; render(); S.view='gesamt'; render(); }"); p.wait_for_timeout(1500)
    g1 = p.evaluate("()=>({t:document.querySelector('#main')?.innerText||'', open:l3Open(), key:!!localStorage.getItem(WA_KEY)})")
    check('S16 Nach Windows Hello: Gesamtvermögen 19\'350.00 mit drei Stufen und Säule 3a', g1['open'] and g1['key'] and "19'350.00" in g1['t'] and 'Säule 3a' in g1['t'] and 'Depot' in g1['t'] and 'Die drei Stufen' in g1['t'], g1['t'][:300])
    p.evaluate("()=>{ S.view='start'; render(); }"); p.wait_for_timeout(300)
    g2 = p.evaluate("()=>({open:l3Open(), t:[...document.querySelectorAll('#main .htiles .ht')].map(e=>e.innerText).join('|')})")
    check('S17 Seite verlassen: bleibt offen, Startseite zeigt jetzt die Säule-3a-Kachel', g2['open'] and 'Säule 3a' in g2['t'] and "9'000" in g2['t'], g2)
    p.evaluate("()=>{ S.view='statistik'; S.atab2='verm'; render(); }"); p.wait_for_timeout(300)
    g2b = p.evaluate("()=>document.querySelector('#wealth')?.innerText||''")
    check('S17b Offen: Vermögenskarte mit Säule 3a, Depot und «Gesamtvermögen (alles)» 19\'350.00', 'Säule 3a' in g2b and 'Depot' in g2b and 'Gesamtvermögen (alles)' in g2b and "19'350.00" in g2b, g2b[:300])
    # PC: Fenster länger als 2 Minuten im Hintergrund (z. B. PC gesperrt) → verdeckt
    p.evaluate("()=>{ S.view='start'; render(); L3.hidAt = Date.now() - 130000; document.dispatchEvent(new Event('visibilitychange')); }"); p.wait_for_timeout(300)
    g3 = p.evaluate("()=>({open:l3Open(), t:document.querySelector('#main')?.innerText||'', tl:[...document.querySelectorAll('#main .htiles .ht')].map(e=>e.innerText).join('|')})")
    check('S18 Nach dem Sperren wieder verdeckt: Startseite ohne Säule 3a', not g3['open'] and "9'000" not in g3['t'] and 'Säule 3a' not in g3['tl'], [l for l in g3['t'].split(chr(10)) if '3a' in l or '9.000' in l or "9'000" in l] + [g3['open']])
    p.evaluate("()=>{ S.view='gesamt'; render(); }"); p.wait_for_timeout(1500)
    p.evaluate("()=>{ L3.hidAt = Date.now() - 30000; document.dispatchEvent(new Event('visibilitychange')); }"); p.wait_for_timeout(200)
    g4 = p.evaluate("()=>l3Open()")
    check('S18c Kurz im Hintergrund (30 s) bleibt offen', g4, g4)
    p.click('[data-act=l3close]'); p.wait_for_timeout(300)
    g5 = p.evaluate("()=>({open:l3Open(), t:document.querySelector('#main')?.innerText||''})")
    check('S18d «Jetzt verdecken» verdeckt sofort und fragt nicht von selbst neu', not g5['open'] and "19'350" not in g5['t'] and 'öffnen' in g5['t'], g5['t'][:200])
    p.evaluate("()=>{ l3Show(); l3Hide(l3Locked); }"); p.wait_for_timeout(200)
    g6 = p.evaluate("()=>({open:l3Open(), t:document.querySelector('#main')?.innerText||''})")
    check('S18e Meldung «Handy gesperrt» verdeckt und sagt warum', not g6['open'] and 'Handy gesperrt' in g6['t'], g6['t'][:200])
    # PC: Kontenliste auf der Startseite ohne gebundene Konten
    p.set_viewport_size({'width': 1280, 'height': 900}); p.evaluate("()=>{ S.view='start'; render(); }"); p.wait_for_timeout(400); p.evaluate(close)
    pc = p.evaluate("()=>document.querySelector('#main')?.innerText||''")
    check('S18b PC-Startseite ohne Säule 3a und Depot', "9'000" not in pc and 'Depot' not in pc and 'Säule 3a' not in pc, pc[:300])
    p.set_viewport_size({'width': 390, 'height': 844})
    t0 = p.evaluate("""()=>{ for(let i=0;i<6000;i++) D.tx.push({id:'x'+i, d:dAdd('2026-06-14', -(i%360)), a:5+(i%40), c:'lebensmittel', acc:['ko','kk','sp'][i%3], n:'Test '+i});
      calc(); S.view='start'; const a=performance.now(); render(); return performance.now()-a; }""")
    check('S19 Startseite mit 6000 Buchungen schnell (unter 400 ms)', t0 < 400, round(t0))
    check('S20 Keine Skriptfehler', not errs, errs[:3])
    b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler')
sys.exit(1 if fails else 0)
