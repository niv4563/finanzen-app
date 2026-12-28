#!/usr/bin/env python3
"""Gemeinsamer Speicher auf dem NAS (2.7.0): zwei echte Browser, der echte Dienst aus nas/server.js, HTTPS wie im Betrieb.
Nur erfundene Testdaten. Aufruf: python3 tests/nas_test.py www [Bild]"""
import sys, threading, functools, http.server, socketserver, pathlib, subprocess, tempfile, time, json, re, os, socket, urllib.request, urllib.error, random, signal
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve(); shot = sys.argv[2] if len(sys.argv) > 2 else ''; REPO = pathlib.Path(__file__).resolve().parent.parent
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
class TS(socketserver.ThreadingTCPServer): daemon_threads = True
srv = TS(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]; threading.Thread(target=srv.serve_forever, daemon=True).start()
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name, flush=True)
    else: fails.append(name); print('FEHLER', name, str(detail)[:700], flush=True)
def frei():
    s = socket.socket(); s.bind(('127.0.0.1', 0)); n = s.getsockname()[1]; s.close(); return n
T = pathlib.Path(tempfile.mkdtemp()); DATEN = T / 'daten'; NP, TP = frei(), frei(); HOST = 'finanzen.test-netz.ts.net'; ORI = f'http://127.0.0.1:{port}'
subprocess.run(['openssl', 'req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-keyout', str(T/'k.pem'), '-out', str(T/'c.pem'), '-days', '2', '-subj', '/CN=' + HOST], check=True, capture_output=True)
(T/'tls.js').write_text("""const fs=require('fs'),h=require('http');require('https').createServer({key:fs.readFileSync(process.argv[2]),cert:fs.readFileSync(process.argv[3])},(q,a)=>{const r=h.request({host:'127.0.0.1',port:+process.argv[4],path:q.url,method:q.method,headers:q.headers},x=>{a.writeHead(x.statusCode,x.headers);x.pipe(a)});r.on('error',()=>a.destroy());a.on('close',()=>r.destroy());q.pipe(r)}).listen(+process.argv[5],'127.0.0.1')""")
tls = subprocess.Popen(['node', str(T/'tls.js'), str(T/'k.pem'), str(T/'c.pem'), str(NP), str(TP)])
nas = None; log = ''
def start(**env):
    global nas, log
    nas = subprocess.Popen(['node', str(REPO/'nas/server.js')], env={**os.environ, 'DATEN': str(DATEN), 'PORT': str(NP), 'HERKUNFT': ORI, 'WARTEN': '3', **env}, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True); log = ''
    while 'bereit' not in log:
        l = nas.stdout.readline(); log += l
        if not l: raise SystemExit('Dienst startet nicht: ' + log)
    threading.Thread(target=lambda p: [None for _ in p.stdout], args=(nas,), daemon=True).start()
def stop(hart=False): nas.send_signal(signal.SIGKILL if hart else signal.SIGTERM); nas.wait(10)
def roh(p, m='GET', b=None, h={}):
    q = urllib.request.Request(f'http://127.0.0.1:{NP}{p}', method=m, data=json.dumps(b).encode() if b is not None else None, headers={'Content-Type': 'application/json', **h})
    try:
        with urllib.request.urlopen(q, timeout=10) as r: return r.status, dict(r.headers), r.read().decode()
    except urllib.error.HTTPError as e: return e.code, dict(e.headers), e.read().decode()
SEED = """()=>{ D=blank(); (D.flags??={}).cls1=true; S.abLater=true; D.settings.acAuto=false; const acc=(id,name,grp)=>({id,name,kind:'asset',grp,cur:'CHF',rate:0,startYm:'2026-01',start:0,out:0,outM:{},abos:false});
  D.accounts=D.accounts.filter(a=>a.main); D.accounts.push(acc('pk','Testkonto','alltag'),acc('sp','Testsparen','sparen')); const c=D.cats.find(c=>!c.id.startsWith('_')).id, d=n=>dAdd(todayIso(),-n);
  for(let i=0;i<60;i++) D.tx.push({id:'t'+i,d:d(3+i%50),c,a:10+i,sa:-(10+i),n:'Testladen '+i,imp:true,src:'bank',bacc:'pk',acc:'pk'}); calc(); S.view='start'; render(); ksApply('pk',5000,todayIso()); ksApply('sp',900,todayIso()); calc(); save(); render(); }"""
HELP = """()=>{ window.confirm=()=>true; window.alert=()=>{}; window.ADD=(id,a,o={})=>{ D.tx.push({id,d:todayIso(),c:D.cats.find(c=>!c.id.startsWith('_')).id,a,n:'Neu '+id,acc:'pk',tm:'23:59',...o}); calc(); save(); render(); };
  window.STAND=()=>({n:D.tx.length,pk:Math.round(accValRaw(D.accounts.find(a=>a.id==='pk'))*100),h:nasHash(syncPayload(D)),rev:D.sync?.rev,dirty:!!D.sync?.dirty,err:D.sync?.err||''}); }"""
try:
  start(); code = re.search(r'Einrichtcode: ([0-9A-Z-]+)', log)[1]
  with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--no-proxy-server', f'--host-resolver-rules=MAP {HOST}:443 127.0.0.1:{TP}'], env={k: v for k, v in os.environ.items() if 'proxy' not in k.lower()})
    def geraet(w, h):
        c = b.new_context(viewport={'width': w, 'height': h}, ignore_https_errors=True, service_workers='block'); c.route(re.compile(r'^https?://(?!127\.0\.0\.1|finanzen\.test-netz)'), lambda r: r.abort()); p = c.new_page(); p.errs = []; p.on('pageerror', lambda e: p.errs.append(str(e))); p.goto(ORI + '/index.html'); p.wait_for_timeout(1200); p.evaluate(HELP); return p
    A, B = geraet(390, 844), geraet(1280, 900); st = lambda p: p.evaluate('()=>STAND()')
    def bis(f, s=12):
        t = time.time()
        while time.time() - t < s:
            if f(): return round(time.time() - t, 1)
            A.wait_for_timeout(100)
        return None
    gleich = lambda: (lambda x, y: x['h'] == y['h'] and not x['dirty'] and not y['dirty'])(st(A), st(B)); shut = lambda p: p.evaluate("()=>{ const g=document.querySelector('#dlg'); if(g.open) g.close(); }")
    # --- Einrichten
    A.evaluate(SEED); shut(A); A.evaluate("()=>nasNewDialog()"); A.fill('#nash', HOST); A.fill('#nasc', code); A.fill('#nasp', '246810246810'); A.fill('#nasq', '246810246810'); A.click('#dlg [data-dlg=ok]'); A.wait_for_timeout(200); check('E1 Am PC ohne starkes Passwort kein gemeinsamer Speicher', 'Buchstaben' in A.inner_text('#nase') and not A.evaluate('()=>nasOn()||!!CK')); A.fill('#nasp', 'ab246810cdef'); A.fill('#nasq', 'ab246810cdef')
    A.fill('#nash', 'https://beispiel.ch'); A.fill('#nasc', code); A.click('#dlg [data-dlg=ok]'); A.wait_for_timeout(200); check('E2 Fremde Adresse wird abgelehnt', '.ts.net' in A.inner_text('#nase'))
    A.fill('#nash', f'https://{HOST}/'); A.fill('#nasc', 'AAAA-AAAA-AAAA-AAAA-AAAA'); A.click('#dlg [data-dlg=ok]'); A.wait_for_timeout(700); check('E3 Falscher Einrichtcode: klare Meldung, nichts verbunden', 'Einrichtcode falsch' in A.inner_text('#nase') and not A.evaluate('()=>nasOn()'), A.inner_text('#nase'))
    A.fill('#nasc', code.lower()); A.click('#dlg [data-dlg=ok]'); check('E4 Erstes Gerät verbunden, Daten auf dem NAS', bis(lambda: A.evaluate('()=>nasOn()&&D.sync?.rev>0&&!D.sync.dirty')) is not None, st(A)); a0 = st(A)
    raw = (DATEN/'stand.json').read_text(); alles = raw + (DATEN/'geraete.json').read_text(); tok = A.evaluate('()=>nasParse(SYNCCODE)')
    check('E5 Auf dem NAS steht nichts Lesbares: kein Text, kein Schlüssel, kein Zugang', not any(x in alles for x in ('Testladen', 'Testkonto', tok['k'], tok['t'].split('.')[1])), alles[:200])
    check('E6 Einrichtcode gilt nur einmal', roh('/v1/einrichten', 'POST', {'code': code.replace('-', '')})[0] == 403)
    A.evaluate('()=>nasInvite()'); A.wait_for_selector('#nascd', timeout=8000); c2 = A.inner_text('#nascd')
    if shot: A.screenshot(path=shot + '1.png')
    B.evaluate("()=>{ window.KLAR=[]; const f=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(/Testladen|Testkonto/.test(v)) KLAR.push(k); return f.apply(this,arguments); }; }")
    B.evaluate('()=>nasJoinDialog()'); B.fill('#nash', HOST); B.fill('#nasc', c2); B.fill('#nasp', '123456789012'); B.fill('#nasq', '123456789012'); B.click('#dlg [data-dlg=ok]'); B.wait_for_timeout(100); check('E7 PC: nur Ziffern als Passwort reichen nicht', 'Buchstaben' in B.inner_text('#nase'))
    B.fill('#nasp', 'erfundenes Testwort 7'); B.fill('#nasq', 'erfundenes Testwort 7'); 
    if shot: B.screenshot(path=shot + '2.png')
    B.click('#dlg [data-dlg=ok]'); check('E8 PC mit Code verbunden, gleicher Stand, gleicher Kontostand', bis(lambda: B.evaluate('()=>!!D&&nasOn()') and gleich()) is not None and st(B)['pk'] == a0['pk'], (st(A), B.evaluate('()=>!!D')))
    bis(lambda: B.evaluate('()=>!!localStorage.getItem(ENC_KEY)&&!document.querySelector("#dlg").open')); shut(A); shut(B); check('E9a Zu keinem Zeitpunkt Klartext geschrieben', B.evaluate('()=>KLAR.length') == 0, B.evaluate('()=>KLAR')); check('E9 PC-Daten verschlüsselt gespeichert, kein Klartext im Browser', B.evaluate("()=>{ const t=JSON.stringify({...localStorage}); return !t.includes('Testladen')&&!t.includes(nasParse(SYNCCODE).k)&&!!localStorage.getItem(ENC_KEY); }"))
    check('E10 Derselbe Code ein zweites Mal: abgelehnt', B.evaluate("async(c)=>{ const x=await nasDerive(nasNorm(c)); return nasCall({h:nasParse(SYNCCODE).h},'/v1/beitreten',{m:'POST',b:{id:x.id,beweis:x.beweis}}).then(()=>'ja',e=>e.s); }", c2) == 403)
    # --- PC per QR-Code (2.8.0): dritter Browser, Übertragungsdienst nachgebildet
    REL = {'m': {}, 'zu': False}; KO = {'Access-Control-Allow-Origin': '*'}
    def relay(r):
        q = r.request; t = q.url.split('ntfy.sh/')[1].split('?')[0]
        if REL['zu']: return r.abort()
        if q.method in ('POST', 'PUT'): REL['m'].setdefault(t, []).append({'id': str(len(REL['m'].get(t, []))), 'event': 'message', 'message': q.post_data or ''}); return r.fulfill(status=200, headers=KO, body='{}')
        return r.fulfill(status=200, headers=KO, body='\n'.join(json.dumps(m) for m in REL['m'].get(t[:-5], [])))
    A.context.route(re.compile(r'ntfy\.sh'), relay); PW = 'erfundenes Kennwort 8'
    QR = "async()=>{ await bkLoadScript('vendor/qrcode.js'); if(!window.QW){ QW=window.qrcode; window.qrcode=(...a)=>{ const o=QW(...a), f=o.addData.bind(o); o.addData=t=>{ window.QT=t; return f(t); }; return o; }; } window.QT=null; }"
    def scan(p, start):
        p.evaluate(QR); start(); p.wait_for_function('()=>window.QT'); qr = p.evaluate('()=>QT'); A.evaluate("(q)=>{ pairDialog(); return phonePairSend(q); }", qr); return qr
    C = geraet(1280, 900); C.context.route(re.compile(r'ntfy\.sh'), relay); C.evaluate("()=>{ window.KLAR=[]; const f=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){ if(/Testladen|Testkonto/.test(v)) KLAR.push(k); return f.apply(this,arguments); }; }")
    check('Q1 PC bietet auf der ersten Seite den QR-Code an', C.locator('[data-act=nasqr]').count() == 1); scan(C, lambda: C.click('[data-act=nasqr]')); check('Q2 Handy meldet: Passwort am PC wählen', 'Passwort' in A.inner_text('#qrs'), A.inner_text('#qrs'))
    C.wait_for_selector('#nasp', timeout=8000); C.wait_for_timeout(250); sent = json.dumps(REL['m']); check('Q3 Über den Übertragungsdienst gehen keine Finanzdaten: nur eine kleine, verschlüsselte Einladung', len(sent) < 1500 and not any(x in sent for x in ('Testladen', HOST, tok['k'])), len(sent)); check('Q4 PC fragt nur nach dem Passwort, nicht nach Adresse oder Code', C.locator('#nash').count() == 0 and C.locator('#nasc').count() == 0)
    if shot: C.screenshot(path=shot + '4.png')
    C.fill('#nasp', 'kurz'); C.fill('#nasq', 'kurz'); C.click('#dlg [data-dlg=ok]'); check('Q5 Kurzes Passwort wird abgelehnt', '12 Zeichen' in C.inner_text('#nase')); C.fill('#nasp', PW); C.fill('#nasq', PW + 'x'); C.click('#dlg [data-dlg=ok]'); check('Q6 Verschiedene Passwörter werden abgelehnt', 'nicht gleich' in C.inner_text('#nase'))
    C.fill('#nasq', PW); C.click('#dlg [data-dlg=ok]'); check('Q7 PC verbunden, gleicher Stand', bis(lambda: C.evaluate('()=>!!D&&nasOn()&&!document.querySelector("#dlg").open') and st(C)['h'] == st(A)['h']) is not None); C.wait_for_timeout(400); check('Q8 Nie Klartext im Browser', C.evaluate('()=>KLAR.length') == 0)
    # Ab jetzt ohne Handy: Handy aus, Übertragungsdienst aus, Browser neu gestartet
    shut(A); A.context.set_offline(True); REL['zu'] = True; C.reload(); C.wait_for_timeout(1300); C.evaluate(HELP); t = C.inner_text('#main'); check('Q9 Nach Neustart fragt der PC nach dem Passwort (nicht PIN, kein Handy)', C.evaluate('()=>S.locked&&!D') and 'Passwort' in t and 'PIN' not in t and C.get_attribute('#pin', 'placeholder') == 'Passwort' and C.get_attribute('#pin', 'inputmode') is None, t)
    if shot: C.screenshot(path=shot + '5.png')
    C.fill('#pin', 'falsches Kennwort'); C.click('#unlockf button'); C.wait_for_function("()=>/Falsches Passwort/.test(document.querySelector('#pinmsg')?.textContent||'')", timeout=8000); check('Q10 Falsches Passwort öffnet nichts', C.evaluate('()=>S.locked&&!D')); C.fill('#pin', PW); C.click('#unlockf button'); check('Q11 Richtiges Passwort öffnet, ganz ohne Handy', bis(lambda: C.evaluate('()=>!S.locked&&!!D&&nasOn()')) is not None)
    C.evaluate("()=>{ S.uAct=Date.now(); ADD('c1',4); }"); check('Q12 Buchung am PC kommt ohne Handy auf das NAS und den anderen PC', bis(lambda: B.evaluate("()=>D.tx.some(t=>t.id==='c1')")) is not None, st(C)); C.wait_for_timeout(300); check('Q13 Kein falscher Hinweis «nur auf diesem PC»', 'nur auf diesem PC' not in C.inner_text('#main') and not C.evaluate('()=>pcNeedsSend()'), (C.evaluate('()=>[pcNeedsSend(),pcDayMode(),pcDirty(),nasOn()]'), C.inner_text('#main')[:400]))
    A.context.set_offline(False); check('Q14 Handy wieder da: hat die Buchung vom PC', bis(lambda: A.evaluate("()=>D.tx.some(t=>t.id==='c1')"), 40) is not None)
    # Übertragungsdienst fällt aus: Datei statt Dienst; PC war vorher nur für heute verbunden
    C.evaluate("async()=>{ const d=JSON.parse(JSON.stringify(D)); document.querySelector('#dlg').open&&document.querySelector('#dlg').close(); const o=nasParse(SYNCCODE); await nasCall(o,'/v1/geraete/'+o.g,{m:'DELETE'}); nasHalt(); [PC_KEEP,NAS_PC].forEach(k=>localStorage.removeItem(k)); await webDataLogin(d,new Date(Date.now()+36e5).toISOString()); }"); C.wait_for_timeout(700); shut(C)
    C.evaluate(QR); C.evaluate('()=>{ webPairShow(); }'); C.wait_for_function('()=>window.QT'); qr = C.evaluate('()=>QT'); A.evaluate("(q)=>{ window.DATEI=null; pairDialog(); return phonePairSend(q); }", qr); f = A.evaluate('()=>xfFileText(S.xfLast)'); check('Q15 Dienst nicht erreichbar: Datei als Ausweg, auch darin keine Daten', 'Übertragungsdatei' in A.inner_text('#qrs') and len(f) < 1500 and HOST not in f, len(f))
    C.set_input_files('#xffile', files=[{'name': 'x.txt', 'mimeType': 'text/plain', 'buffer': f.encode()}]); C.wait_for_selector('#nasp', timeout=8000); C.wait_for_timeout(250); check('Q16 Vorhandene Daten am PC: wird vorher gesagt', 'ersetzt' in C.inner_text('#dlgbody')); C.fill('#nasp', PW); C.fill('#nasq', PW); C.click('#dlg [data-dlg=ok]'); bis(lambda: C.evaluate('()=>!!D&&nasOn()&&!document.querySelector("#dlg").open')); C.wait_for_timeout(400); C.reload(); C.wait_for_timeout(1200); C.fill('#pin', PW); C.click('#unlockf button'); check('Q17 Vorher nur für heute verbunden: danach gilt das eigene Passwort', bis(lambda: C.evaluate('()=>!S.locked&&!!D&&nasOn()')) is not None)
    shut(A); C.evaluate("()=>{ S.view='daten'; render(); }"); check('Q18 Keine Skriptfehler am neuen PC', not C.errs, C.errs[:2]); C.evaluate("async()=>{ const o=nasParse(SYNCCODE); nasHalt(); await nasCall(o,'/v1/geraete/'+o.g,{m:'DELETE'}); }"); C.context.close()
    A.evaluate("()=>{ markDel('c1'); D.tx=D.tx.filter(t=>t.id!=='c1'); calc(); save(); render(); }"); bis(gleich)
    # --- Tempo und Gleichstand
    A.wait_for_timeout(1500); r0 = st(A)['rev']; A.wait_for_timeout(5000); check('S1 Ohne Änderung kein Hin und Her zwischen den Geräten', st(A)['rev'] == r0 and st(B)['rev'] == r0, (r0, st(A), st(B)))
    A.evaluate("()=>ADD('a1',12.5)"); s = bis(lambda: st(B)['n'] == 61 and gleich()); check(f'S2 Handy → PC in {s} s', s is not None and s < 5, (s, st(A), st(B)))
    B.evaluate("()=>ADD('b1',7.25)"); s = bis(lambda: st(A)['n'] == 62 and gleich()); check(f'S3 PC → Handy in {s} s', s is not None and s < 5, (s, st(A), st(B)))
    check('S4 Kontostand auf beiden gleich und richtig', st(A)['pk'] == st(B)['pk'] == a0['pk'] - 1975, (a0, st(A), st(B)))
    A.evaluate("()=>{ const t=D.tx.find(t=>t.id==='a1'); t.nt='Notiz A'; markDel('t5'); D.tx=D.tx.filter(t=>t.id!=='t5'); calc(); save(); }"); bis(gleich); check('S5 Ändern und Löschen kommen an', B.evaluate("()=>[D.tx.find(t=>t.id==='a1')?.nt,D.tx.some(t=>t.id==='t5')]") == ['Notiz A', False])
    # --- Offline, gleichzeitig
    A.context.set_offline(True); A.evaluate("()=>ADD('a2',20)"); B.evaluate("()=>{ ADD('b2',30); ADD('b3',1.05); }"); A.wait_for_timeout(1500); check('O1 Ohne Verbindung weiterarbeiten, Anzeige ehrlich', A.evaluate("()=>D.sync.dirty&&nasState()[1].includes('warten')"), A.evaluate('()=>nasState()'))
    v = A.evaluate("async()=>{ let n=0; const o=save; save=function(){ n++; return o.apply(this,arguments); }; for(let i=0;i<3;i++){ clearTimeout(NAS.t); await nasSync(); } save=o; return [n, D.sync.dirty]; }"); check('O1b Server nicht erreichbar: Versuche speichern nicht alles neu, Änderung bleibt vorgemerkt', v == [0, True], v)
    A.context.set_offline(False); s = bis(gleich, 40); check(f'O2 Wieder online: beide Änderungen da ({s} s)', s is not None and st(A)['n'] == 64 and st(A)['pk'] == st(B)['pk'] == a0['pk'] - 1975 - 5105, (st(A), st(B), a0))
    for i in range(6): A.evaluate(f"()=>ADD('pa{i}',{i+1})"); B.evaluate(f"()=>ADD('pb{i}',{i+1})")
    s = bis(gleich, 30); check('O3 Zwölf Buchungen gleichzeitig auf beiden Geräten: keine verloren, keine doppelt', s is not None and st(A)['n'] == st(B)['n'] == 76, (st(A), st(B)))
    n = st(A)['n']; A.evaluate("()=>{ window.F0=window.fetch; window.fetch=async(u,o)=>{ const r=await F0(u,o); if(o?.method==='PUT'&&!window.X1){ window.X1=1; ADD('mitten',3); } return r; }; ADD('vor',2); }"); s = bis(lambda: st(B)['n'] == n + 2 and gleich(), 15); check('O4 Buchung während der Übertragung erfasst: kommt auch an', s is not None, (st(A), st(B))); A.evaluate('()=>{ window.fetch=F0; }')
    A.evaluate("()=>{ window.X2=0; window.fetch=async(u,o)=>{ const r=await F0(u,o); if(o?.method==='PUT'&&!X2){ X2=1; throw new TypeError('abgebrochen'); } return r; }; ADD('abbruch',4); }"); s = bis(lambda: gleich() and st(B)['n'] == n + 3, 25); check('O5 Antwort des NAS geht verloren: Buchung genau einmal', s is not None and B.evaluate("()=>D.tx.filter(t=>t.id==='abbruch').length") == 1, (s, st(A), st(B))); A.evaluate('()=>{ window.fetch=F0; }')
    n = st(A)['n']; A.evaluate("()=>{ window.X3=0; window.SV=save; save=async function(){ const r=SV.apply(this,arguments); if(S.noDirty&&!X3){ X3=1; ADD('imSpeichern',2); } return r; }; nasSync(); }"); s = bis(lambda: A.evaluate('()=>X3') == 1 and gleich() and st(B)['n'] == n + 1, 12); check('O6 Buchung genau beim Speichern nach dem Abgleich: wird trotzdem übertragen', s is not None, (n, st(A), st(B))); A.evaluate('()=>{ save=SV; }')
    # Konflikt: gleiche Buchung, verschiedene Beträge
    A.context.set_offline(True); A.evaluate("()=>{ D.tx.find(t=>t.id==='a1').a=99; calc(); save(); }"); A.wait_for_timeout(1100); B.evaluate("()=>{ D.tx.find(t=>t.id==='a1').a=55; calc(); save(); }"); B.wait_for_timeout(1500); A.context.set_offline(False); bis(gleich, 40)
    check('K1 Derselbe Betrag auf beiden Geräten verschieden geändert: App fragt nach', A.evaluate("()=>(D.syncConf||[]).some(c=>c.path[0]==='tx')"), A.evaluate("()=>D.syncConf")); check('K2 Beide Geräte zeigen trotzdem denselben Stand', gleich() and st(A)['pk'] == st(B)['pk'], (st(A), st(B)))
    if shot: A.evaluate("()=>{ S.view='daten'; render(); document.querySelector('#nascard')?.scrollIntoView(); }"); A.wait_for_timeout(300); A.screenshot(path=shot + '3.png')
    # Kontostand: beide führen denselben Stand nach
    g = A.evaluate("""()=>{ const m=(l,r,b)=>nasBal(b,l,r,true), b={d:'2026-12-20',v:100,at:'x',ok:1,late:{}}; return [m({...b,v:90,late:{p:-10}},{...b,v:95,late:{q:-5}},b).v, m({...b,d:'2026-12-22',v:70,at:'y'},{...b,v:95,late:{q:-5}},b).v, m({...b,d:'2026-12-21',v:70,at:'2026-12-21T1'},{...b,d:'2026-12-22',v:60,at:'2026-12-22T1'},b).v]; }"""); check('K3 Kontostand wird als Ganzes zusammengeführt', g == [85, 70, 60], g)
    A.context.set_offline(True); B.context.set_offline(True); row = "(id)=>{ D.tx.push({id,d:dAdd(todayIso(),-1),c:'_offen',a:44,sa:-44,n:'Bank doppelt',imp:true,src:'bank',bacc:'pk',acc:'pk',bkd:{pk:{d:'2026-12-21',v:-44,k:'q1',i:3}}}); calc(); save(); }"; A.evaluate(row, 'da'); B.evaluate(row, 'db'); A.context.set_offline(False); B.context.set_offline(False); s = bis(lambda: gleich() and A.evaluate("()=>D.tx.filter(t=>t.n==='Bank doppelt').length") == 1, 45); check('K4 Dieselbe Bankdatei auf beiden Geräten geladen: Zeile nur einmal', s is not None, (st(A), st(B)))
    # Offenes Fenster
    A.evaluate("()=>{ txDialog(D.tx.find(t=>t.id==='a2')); }"); A.wait_for_timeout(100); A.fill('#fa', '21'); B.evaluate("()=>ADD('waehrend',6)"); A.wait_for_timeout(3000); check('F1 Offenes Fenster: Eingabe bleibt stehen', A.input_value('#fa') == '21' and not A.evaluate("()=>D.tx.some(t=>t.id==='waehrend')")); A.click('#dlg [data-dlg=ok]'); A.wait_for_timeout(200); shut(A); s = bis(lambda: gleich() and A.evaluate("()=>D.tx.some(t=>t.id==='waehrend')&&D.tx.find(t=>t.id==='a2').a===21"), 20); check('F2 Danach gelten beide Änderungen', s is not None and B.evaluate("()=>D.tx.find(t=>t.id==='a2').a") == 21, (st(A), st(B)))
    # --- NAS-Ausfall
    stop(True); A.evaluate("()=>ADD('ohneNas',8)"); A.wait_for_timeout(1500); check('N1 NAS fällt hart aus: App läuft weiter und sagt es', 'nicht erreichbar' in A.evaluate('()=>nasState()[1]'), A.evaluate('()=>nasState()')); start(); check('N2 Kein neuer Einrichtcode nach Neustart', 'Einrichtcode' not in log); s = bis(lambda: gleich() and B.evaluate("()=>D.tx.some(t=>t.id==='ohneNas')"), 60); check(f'N3 NAS wieder da: von selbst abgeglichen ({s} s)', s is not None, (st(A), st(B)))
    alt = sorted((DATEN/'verlauf').glob('*.json')); check('N4 Frühere Stände liegen verschlüsselt auf dem NAS, begrenzt', 5 < len(alt) <= 21 and 'Testladen' not in alt[0].read_text(), len(alt))
    n = st(A)['n']; stop(); (DATEN/'stand.json').write_text(alt[-6].read_text()); start(); A.evaluate("()=>ADD('nachher',5)"); s = bis(lambda: gleich() and st(A)['n'] == n + 1, 60); check('N5 NAS aus alter Sicherung zurückgesetzt: nichts geht verloren', s is not None, (n, st(A), st(B)))
    x = json.loads((DATEN/'stand.json').read_text()); stop(); (DATEN/'stand.json').write_text(json.dumps({**x, 'rev': x['rev'] + 5})); start(); m = st(B)['n']; bis(lambda: 'nicht lesen' in B.evaluate('()=>nasState()[1]'), 45); check('N6 Alter Inhalt als «neuer» ausgegeben: wird erkannt, nichts geändert', 'nicht lesen' in B.evaluate('()=>nasState()[1]') and st(B)['n'] == m, B.evaluate('()=>nasState()')); stop(); (DATEN/'stand.json').write_text(json.dumps(x)); start(); s = bis(gleich, 60); check('N7 Danach wieder im Gleichstand', s is not None, (st(A), st(B)))
    # Netzwache: Netz-Container allein neu gestartet → Dienst beendet sich, Docker startet ihn im neuen Netz
    (T/'lo.js').write_text("require('os').networkInterfaces=()=>({lo:[{internal:true}]})"); (T/'eth.js').write_text("require('os').networkInterfaces=()=>({lo:[{internal:true}],eth0:[{internal:false}]})")
    def wache(m):
        d = T / ('w' + m); q = subprocess.Popen(['node', '-r', str(T/m), str(REPO/'nas/server.js')], env={**os.environ, 'DATEN': str(d), 'PORT': str(frei()), 'NETZWACHE': '1', 'NETZTAKT': '0.3'}, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try: return q.wait(4)
        except subprocess.TimeoutExpired: q.kill(); return 'läuft'
    check('N8 Netz verloren: Dienst beendet sich für den Neustart, sonst läuft er weiter', (wache('lo.js'), wache('eth.js')) == (1, 'läuft'))
    # --- Schutz des Dienstes
    code_, h, _ = roh('/v1/daten'); check('D1 Ohne Zugang keine Daten', code_ == 401 and 'Access-Control-Allow-Origin' not in h, (code_, h)); check('D2 Fremde Webseite abgewiesen', roh('/v1/daten', h={'Origin': 'https://boese.example'})[0] == 403)
    T0 = A.evaluate('()=>nasParse(SYNCCODE).t'); au = {'Authorization': 'Bearer ' + T0}; hd = json.loads(roh('/v1/neu?sofort=1', h=au)[2]); check('D3 Schreiben auf veralteten Stand: abgelehnt', roh('/v1/daten', 'PUT', {'iv': 'A' * 16, 'ct': 'AAAA'}, {**au, 'If-Match': f"{hd['ep']}:{hd['rev'] - 1}"})[0] == 409); check('D4 Unsinn wird nicht gespeichert', roh('/v1/daten', 'PUT', {'iv': '../x', 'ct': 1}, {**au, 'If-Match': f"{hd['ep']}:{hd['rev']}"})[0] == 400)
    check('D5 Pfade ausserhalb gibt es nicht', all(roh(q, h=au)[0] == 404 for q in ('/../geraete.json', '/v1/../../etc/passwd', '/geraete.json')))
    # Neustart auf einem Gerät (2.9.0): gilt überall als Ganzes, nichts Altes kommt zurück; Rückgängig ebenso
    A.context.set_offline(True); A.evaluate("()=>ADD('altesHandy',3)"); n = st(B)['n']
    B.evaluate("()=>{ const W=nwParse('account;category;currency;amount;ref_currency_amount;type;payment_type;note;date;transfer;payee;labels\\nTestkonto;Essen;CHF;-12.50;-12.50;Ausgaben;Bar;Neu A;2026-12-01 10:00:00;false;;\\nTestkonto;Essen;CHF;-7.50;-7.50;Ausgaben;Bar;Neu B;2026-12-02 10:00:00;false;;'); window.RR=nsRun(W,{Testkonto:'pk'},[{id:'pk',v:4321.05}],{cats:['Essen']}); render(); }")
    B.wait_for_timeout(2500); A.context.set_offline(False); s = bis(lambda: gleich() and st(A)['n'] == 2, 45); check(f'R1 Neustart am PC: Handy übernimmt ihn als Ganzes, auch mit eigenen Änderungen ({s} s)', s is not None and st(A)['pk'] == 432105, (st(A), st(B)))
    A.evaluate("()=>ADD('danach',1)"); s = bis(lambda: gleich() and st(B)['n'] == 3); check('R2 Danach läuft der Abgleich normal weiter', s is not None, (st(A), st(B)))
    B.evaluate("()=>{ nsDone(RR); }"); B.wait_for_timeout(100); B.click('#dlg [data-dlg=undo]'); s = bis(lambda: gleich() and st(A)['n'] == n, 45); check('R3 Rückgängig gilt ebenfalls auf beiden Geräten', s is not None, (n, st(A), st(B)))
    # Sperren
    dev = [g for g in json.loads(roh('/v1/geraete', h=au)[2]) if not g['ich']]; check('G1 Beide Geräte in der Liste', len(dev) == 1, dev); A.evaluate('()=>nasDevices()'); A.wait_for_selector('[data-act=nasrev]'); A.click('[data-act=nasrev]'); s = bis(lambda: 'gesperrt' in B.evaluate('()=>nasState()[1]'), 10); check('G2 Gerät sperren wirkt sofort', s is not None, B.evaluate('()=>nasState()')); shut(A); m = st(B)['n']; A.evaluate("()=>ADD('geheim',1)"); A.wait_for_timeout(2500); check('G3 Gesperrtes Gerät bekommt nichts Neues, behält aber seine Daten', st(B)['n'] == m)
    B.evaluate('()=>nasSync()'); q = [roh('/v1/daten', h={'Authorization': 'Bearer abcdefgh.' + 'x' * 43})[0] for _ in range(32)]; check('D6 Nach vielen Fehlversuchen gesperrt', q[-1] == 429, q[-3:])
    w = A.evaluate('()=>document.documentElement.scrollWidth'); check('Handy: nichts ragt über den Rand', w <= 390, w); check('Keine Skriptfehler', not A.errs and not B.errs, (A.errs[:2], B.errs[:2])); b.close()
finally:
    for x in (nas, tls):
        try: x.kill()
        except Exception: pass
print(f'\n{passed} bestanden, {len(fails)} Fehler'); sys.exit(1 if fails else 0)
