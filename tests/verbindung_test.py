#!/usr/bin/env python3
"""Tests für 1.99.9: PC ↔ Handy verbinden – über den Übertragungsdienst und, wenn dieser blockiert, per Übertragungsdatei.
Zwei getrennte Browser (PC = Web, Handy = App-Nachbildung), Dienst ntfy.sh lokal nachgebildet. Nur erfundene Daten.
Aufruf: python3 tests/verbindung_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime, json, re, itertools
from urllib.parse import urlparse, parse_qs
from playwright.sync_api import sync_playwright
sys.path.insert(0, str(pathlib.Path(__file__).parent))

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{port}'
NATIVE_STUB = re.search(r'NATIVE_STUB = """(.*?)"""', open(pathlib.Path(__file__).parent / 'e2e_test.py').read(), re.S).group(1)

# ---- nachgebildeter Dienst ntfy.sh ----
RELAY = {'topics': {}, 'files': {}, 'blocked': False}
ids = itertools.count(1)
CORS = {'Access-Control-Allow-Origin': '*'}
def relay(route):
    req = route.request; u = urlparse(req.url); path = u.path.strip('/')
    if req.method == 'OPTIONS': return route.fulfill(status=204, headers={**CORS, 'Access-Control-Allow-Methods': 'GET,POST,PUT', 'Access-Control-Allow-Headers': '*'})
    if req.method in ('POST', 'PUT'):
        if RELAY['blocked']: return route.abort()          # wie im echten Netz: Browser meldet «Failed to fetch»
        q = parse_qs(u.query); body = req.post_data or ''
        msg = {'id': str(next(ids)), 'event': 'message', 'time': 0}
        if 'filename' in q:
            fid = str(next(ids)); RELAY['files'][fid] = body; msg['message'] = q.get('message', [''])[0]; msg['attachment'] = {'url': f'https://ntfy.sh/file/{fid}.txt'}
        else: msg['message'] = body
        RELAY['topics'].setdefault(path, []).append(msg)
        return route.fulfill(status=200, headers=CORS, body=json.dumps(msg))
    if path.startswith('file/'):
        return route.fulfill(status=200, headers=CORS, body=RELAY['files'].get(path[5:].split('.')[0], ''))
    if path.endswith('/json'):
        t = path[:-5]; return route.fulfill(status=200, headers=CORS, body='\n'.join(json.dumps(m) for m in RELAY['topics'].get(t, [])))
    return route.fulfill(status=404, headers=CORS, body='')

def context(b, native):
    ctx = b.new_context(viewport={'width': 412 if native else 1280, 'height': 900}, service_workers='block', accept_downloads=True)
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else (relay(r) if 'ntfy.sh' in r.request.url else r.abort()))
    if native: ctx.add_init_script(NATIVE_STUB)
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.on('dialog', lambda d: d.accept())
    p.clock.install(time=datetime.datetime(2026, 6, 15, 10, 0, 0)); p.goto(BASE + '/index.html'); p.wait_for_timeout(1500); p.evaluate('()=>{ QR_DATEN=true; render(); }')      # alter Übertragungsweg: seit 2.12.0 in der App abgeschaltet
    return ctx, p, errs

PHONE_SEED = """() => { D = blank(); for(let i=0;i<40;i++) D.tx.push({id:'v'+i, d:'2026-06-'+String(1+i%14).padStart(2,'0'), c:D.cats[0].id, a:10+i, n:'Testladen '+i});
  S.locked = false; calc(); render(); if($('#dlg').open) $('#dlg').close(); window.__file = null; nativeSave = async (n, t) => { window.__file = t; }; return D.tx.length; }"""
PC_QR = """async () => { await bkLoadScript('vendor/qrcode.js'); const q0 = window.qrcode; window.qrcode = (...a) => { const o = q0(...a); const ad = o.addData.bind(o); o.addData = t => { window.__qr = t; return ad(t); }; return o; };
  window.__qr = null; webPairShow(); for(let i=0;i<50 && !window.__qr;i++) await new Promise(r=>setTimeout(r,100)); return window.__qr; }"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:300])

with sync_playwright() as pw:
    b = pw.chromium.launch()
    # ---------- 1. Dienst erreichbar ----------
    pcx, pc, pcerr = context(b, False); phx, ph, pherr = context(b, True)
    n = ph.evaluate(PHONE_SEED)
    qr = pc.evaluate(PC_QR)
    check('V1 PC zeigt QR-Code mit Anmelde-Code', bool(qr) and 'fq2.fa' in qr, qr)
    r = ph.evaluate("async (qr) => { pairDialog(); await pairSendNow(pairExtract(qr)); return $('#qrs')?.innerText || ''; }", qr)
    check('V2 Handy sendet über den Dienst', 'Fertig' in r, r)
    pc.wait_for_timeout(4000)
    r = pc.evaluate("() => ({n: D?.tx?.length || 0, locked: !!S.locked, open: $('#dlg').open && !!$('#pairqr'), dlg: $('#dlg').open ? $('#dlg').innerText.slice(0,120) : ''})")
    check('V3 PC ist verbunden und hat alle Buchungen vom Handy', r['n'] == n and not r['locked'] and not r['open'], r)
    pcx.close()

    # ---------- 2. Dienst blockiert → Übertragungsdatei ----------
    RELAY['blocked'] = True
    pcx, pc, pcerr = context(b, False)
    qr = pc.evaluate(PC_QR)
    r = ph.evaluate("async (qr) => { pairDialog(); await pairSendNow(pairExtract(qr)); return $('#qrs')?.innerText || ''; }", qr)
    check('V4 Handy erklärt verständlich, dass der Dienst nicht erreichbar ist (kein «Failed to fetch»)', 'nicht erreichbar' in r and 'Failed to fetch' not in r and 'Übertragungsdatei senden' in r, r)
    ph.click('[data-act="xfshare"]'); ph.wait_for_timeout(800)
    f = ph.evaluate("() => window.__file")
    check('V5 Übertragungsdatei erstellt und verschlüsselt (keine Buchungstexte lesbar)', bool(f) and f.startswith('FINANZEN-UEBERTRAGUNG-1') and 'Testladen' not in f, (f or '')[:80])
    pc.wait_for_timeout(4500)
    t = pc.evaluate("() => $('#qrs')?.innerText || ''")
    check('V6 PC wartet weiter und zeigt keinen rohen Fehler', 'Failed to fetch' not in t and t != '', t)
    pc.set_input_files('#xffile', files=[{'name': 'Finanzen-zum-PC.txt', 'mimeType': 'text/plain', 'buffer': f.encode()}]); pc.wait_for_timeout(2500)
    r = pc.evaluate("() => ({n: D?.tx?.length || 0, locked: !!S.locked, open: $('#dlg').open && !!$('#pairqr'), dlg: $('#dlg').open ? $('#dlg').innerText.slice(0,120) : ''})")
    check('V7 PC öffnet die Datei und ist verbunden mit allen Buchungen', r['n'] == n and not r['locked'] and not r['open'], r)
    check('V7b Geheime Schlüssel des Handys gehen nicht an den PC (nur der eine Rückweg-Schlüssel)', pc.evaluate("() => !D._xr && typeof D._xrPc === 'string'"))
    # ---------- Rückweg: PC-Änderungen als Datei ans Handy ----------
    pc.evaluate("() => { if($('#dlg').open) $('#dlg').close(); D.tx.push({id:'pcneu', d:'2026-06-14', c:D.cats[0].id, a:77, n:'Testkauf am PC'}); calc(); save(); }")
    ph.evaluate("() => { D.tx.push({id:'phneu', d:'2026-06-14', c:D.cats[0].id, a:5, n:'Testkaffee am Handy'}); calc(); save(); }")
    pc.evaluate("() => pcSendShow()"); pc.wait_for_timeout(1500)
    check('V10 PC bietet «Als Datei ans Handy» an', pc.evaluate("() => !!$('[data-act=\"xfbackdl\"]')"))
    with pc.expect_download() as dl: pc.click('[data-act="xfbackdl"]')
    back = open(dl.value.path(), encoding='utf-8').read()
    check('V11 Datei ans Handy ist verschlüsselt', back.startswith('FINANZEN-ZUM-HANDY-1') and 'Testkauf' not in back, back[:60])
    ph.evaluate("() => { if($('#dlg').open) $('#dlg').close(); S.view='pcverbinden'; render(); }"); ph.wait_for_timeout(400)
    ph.set_input_files('#xfbackfile', files=[{'name': 'Finanzen-zum-Handy.txt', 'mimeType': 'text/plain', 'buffer': back.encode()}]); ph.wait_for_timeout(1500)
    r = ph.evaluate("() => ({pc: D.tx.some(t=>t.id==='pcneu'), ph: D.tx.some(t=>t.id==='phneu'), st: $('#xfbackst')?.innerText || '', n: D.tx.length})")
    check('V12 Handy übernimmt PC-Änderung, eigene Änderung bleibt (keine Doppelten)', r['pc'] and r['ph'] and r['n'] == n + 2 and 'Fertig' in r['st'], r)
    pc.click('[data-act="xfbackok"]'); pc.wait_for_timeout(500)
    check('V13 PC: nach «Handy hat übernommen» keine Warnung «nur auf diesem PC» mehr', pc.evaluate("() => !pcDirty()"))
    # ---------- Rückweg zweimal hintereinander, PC ist der Neuere (Prüfer-Fund) ----------
    pc.evaluate("() => { D.tx.push({id:'pcneu2', d:'2026-06-14', c:D.cats[0].id, a:11, n:'Zweiter Kauf am PC'}); D.savedAt = new Date(Date.now()+60000).toISOString(); calc(); save(); }")
    pc.evaluate("() => pcSendShow()"); pc.wait_for_timeout(1200)
    with pc.expect_download() as dl2: pc.click('[data-act="xfbackdl"]')
    back2 = open(dl2.value.path(), encoding='utf-8').read()
    ph.evaluate("() => { if($('#dlg').open) $('#dlg').close(); S.view='pcverbinden'; render(); }"); ph.wait_for_timeout(300)
    ph.set_input_files('#xfbackfile', files=[{'name': 'zwei.txt', 'mimeType': 'text/plain', 'buffer': back2.encode()}]); ph.wait_for_timeout(1500)
    r = ph.evaluate("() => ({ok: D.tx.some(t=>t.id==='pcneu2'), xr: (D._xr||[]).length, st: $('#xfbackst')?.innerText||''})")
    check('V14 Zweite Datei vom PC wird übernommen, Rückweg-Schlüssel bleibt erhalten', r['ok'] and r['xr'] >= 1, r)
    ph.set_input_files('#xfbackfile', files=[{'name': 'zwei.txt', 'mimeType': 'text/plain', 'buffer': back2.encode()}]); ph.wait_for_timeout(800)
    check('V15 Dieselbe Datei nochmals wird abgewiesen (kein Wiederholen)', 'schon übernommen' in ph.evaluate("() => $('#xfbackst')?.innerText||''"))
    check('V16 Rückweg-Schlüssel stehen nicht in der Sicherungsdatei', pc.evaluate("() => { const j = JSON.stringify(D, (k,v)=>(k==='_p'||k==='_xr'||k==='_xrPc')?undefined:v); return !j.includes(D._xrPc); }"))
    pcx.close()

    # ---------- 3. Datei gehört zu einem anderen PC-Fenster ----------
    pcx, pc, pcerr2 = context(b, False)
    pc.evaluate(PC_QR)
    pc.set_input_files('#xffile', files=[{'name': 'Finanzen-zum-PC.txt', 'mimeType': 'text/plain', 'buffer': f.encode()}]); pc.wait_for_timeout(1200)
    t = pc.evaluate("() => ({t: $('#qrs')?.innerText || '', n: D?.tx?.length || 0})")
    check('V8 Fremde Datei wird abgewiesen, keine Daten übernommen', 'anderen Anmelde-Fenster' in t['t'] and t['n'] == 0, t)
    t = pc.evaluate("async () => { const p = document.createElement('p'); p.textContent = 'Fehler: TypeError: Failed to fetch'; document.body.appendChild(p); await new Promise(r=>setTimeout(r,50)); return p.textContent; }")
    check('V9 Rohe Meldung «Failed to fetch» erscheint nirgends mehr', 'Failed to fetch' not in t and 'keine Verbindung' in t, t)
    check('Keine JavaScript-Fehler', not (pcerr + pherr + pcerr2), (pcerr + pherr + pcerr2)[:3])
    b.close()

print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
