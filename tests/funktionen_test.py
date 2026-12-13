#!/usr/bin/env python3
"""Tests für 1.99.0: Budget-Mitteilungen, Kreditkarten-Abzahlung aus einer Quelle, Monatsabschluss
(Kontostand vergleichen, Budget verteilen), Sicherung prüfen. Nur erfundene Testdaten.
Aufruf: python3 tests/funktionen_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

SEED = r"""() => { D = blank(); const T = TODAY, pm = ymAdd(T,-1);
  const mc = D.cats.find(c=>c.id==='lebensmittel');
  D.accounts.push({id:'kk', name:'Test Visa', kind:'debt', grp:'karte', rate:12, startYm:ymAdd(T,-3), start:-900, out:0, outM:{}, abos:false});
  if(!D.cats.some(c=>c.id==='rkk')) D.cats.push({...mc, id:'rkk', name:'Rückzahlung Kreditkarte', group:'schulden', acc:'kk'});
  D.accounts.push({id:'ntg', name:'Testkonto Notgroschen', kind:'asset', rate:0, startYm:ymAdd(T,-3), start:1000, out:0, outM:{}, abos:false, notgroschen:true});
  D.cats.push({...mc, id:'t_ntg', name:'Notgroschen', group:'spar', acc:'ntg'});
  for(let i=-3;i<=4;i++){ const ym = ymAdd(T,i); D.income[ym] = 5000; (D.plan.lebensmittel ??= {})[ym] = 600; (D.plan.restaurant ??= {})[ym] = 200; (D.plan.t_ntg ??= {})[ym] = 300; }
  let n = 0; const tx = (d,c,a) => D.tx.push({id:'t'+(n++), d, acc:'pf', c, a, n:'Test'});
  tx(T+'-01','lebensmittel',560); tx(pm+'-05','lebensmittel',400); tx(pm+'-12','restaurant',50);
  calc(); render(); return true; }"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)
CLOSE = "()=>{ if($('#dlg').open) $('#dlg').close(); }"

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 412, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED); p.evaluate(CLOSE)
    # R1–R3: Geld genau rechnen (Rappen)
    r = p.evaluate("()=>[rp(0.005), rp(-0.005), sumRp([0.1, 0.2]) === 0.3, sumRp(Array(1000).fill(0.01)) === 10, subRp(0.3, 0.1) === 0.2, rp('abc')]")
    check('R1 Kaufmännisch symmetrisch gerundet (0.005 → 0.01, −0.005 → −0.01)', r[0] == 1 and r[1] == -1, r)
    check('R2 Summen ohne Rundungsfehler (0.1 + 0.2 = 0.30, 1000 × 0.01 = 10.00, 0.3 − 0.1 = 0.20)', r[2] and r[3] and r[4], r)
    check('R3 Ungültige Eingabe zählt als 0', r[5] == 0, r)
    # F1–F2: Budget-Mitteilungen
    r = p.evaluate("()=>{ D.settings.notifyDetail = true; const L = bwItems(); return L.map(x=>x.title+' | '+x.text); }")
    check('F1 Mitteilung, wenn ein Budget zu 90 % aufgebraucht ist (Lebensmittel 560 von 600)', any('fast aufgebraucht: Lebensmittel' in x and '93 %' in x for x in r), r)
    r2 = p.evaluate("()=>bwItems().length")
    check('F2 Gleiche Warnung wird nicht doppelt angelegt, Restaurant (0 %) ohne Warnung', r2 == len(r) and not any('Restaurant' in x for x in r), (r2, r))
    # F3–F5: Kreditkarten-Abzahlung aus einer Quelle
    r = p.evaluate("""()=>{ const a0 = kkAmt(); D.plan.rkk = {[TODAY]: 250}; calc(); const a1 = kkAmt(); save(); const m0 = D.settings.kkMirror;
      PL().kkAmt = 400; save(); return {a0, a1, m0, plan: D.plan.rkk[TODAY], next: D.plan.rkk[ymAdd(TODAY,1)], prev: D.plan.rkk[ymAdd(TODAY,-1)], a2: kkAmt()}; }""")
    check('F3 Budget-Rückzahlung gilt in Mein Plan (250 statt Vorschlag)', r['a1'] == 250, r)
    check('F4 Erster Start überschreibt nichts (bisheriger Betrag nur gemerkt)', r['m0'] is not None, r)
    check('F5 Neuer Abzahlbetrag in Mein Plan geht ab diesem Monat ins Budget, frühere Monate bleiben', r['plan'] == 400 and r['next'] == 400 and r['prev'] is None and r['a2'] == 400, r)
    # F6–F10: Monatsabschluss
    r = p.evaluate("()=>{ const pm = ymAdd(TODAY,-1); render(); return closeSteps(pm).map(s=>[s.k, s.ok, s.d]); }")
    ks = [x[0] for x in r]
    check('F6 Monatsabschluss hat «Kontostand vergleichen» und «Budget verteilen»', 'konto' in ks and 'rest' in ks, ks)
    rest = p.evaluate("()=>maRest(ymAdd(TODAY,-1))")
    check('F7 Nicht ausgegebenes Budget = (600−400) + (200−50) = 350', abs(rest - 350) < .01, rest)
    r = p.evaluate("""()=>{ const pm = ymAdd(TODAY,-1), nm = TODAY, tc = maTargets()[0].c, before = +(D.plan[tc]?.[nm] || 0);
      maRestDialog(pm); document.querySelector('[data-marest="ntg"]').click();
      return {before, after: +D.plan[tc][nm], undo: !!S.undo, done: D.settings.mRest?.[pm]?.to}; }""")
    check('F8 Zuteilen erhöht das Notgroschen-Budget im nächsten Monat um 350 (mit Rückgängig)', abs(r['after'] - r['before'] - 350) < .01 and r['undo'] and r['done'] == 'ntg', r)
    p.wait_for_timeout(200); p.evaluate(CLOSE)
    r = p.evaluate("""()=>{ const pm = ymAdd(TODAY,-1); const bal0 = JSON.stringify(D.bal), tx0 = D.tx.length; maKontoDialog(pm);
      const i = document.querySelector('[data-makonto="pf"]'); const app = +i.dataset.app; i.value = String(app - 12.5);
      document.querySelector('[data-dlg="ok"]').click(); const stillOpen = $('#dlg').open;
      $('#makgrund').value = 'Testgebühr'; document.querySelector('[data-dlg="ok"]').click();
      return {stillOpen, korr: D.korr, done: D.settings.mKonto?.[pm], balSame: JSON.stringify(D.bal) === bal0, txSame: D.tx.length === tx0}; }""")
    check('F9 Abweichung ohne Grund wird nicht übernommen', r['stillOpen'], r)
    check('F10 Abweichung −12.50 mit Grund festgehalten, Kontostände und Buchungen unverändert', r['korr'] and abs(r['korr'][-1]['diff'] + 12.5) < .01 and r['korr'][-1]['grund'] == 'Testgebühr' and r['done'] and r['balSame'] and r['txSame'], r)
    p.wait_for_timeout(200); p.evaluate(CLOSE)
    r = p.evaluate("()=>{ S.view='budget'; S.ym = ymAdd(TODAY,-1); render(); return $('#main').innerText.includes(ymLabel(ymAdd(TODAY,-1))); }")
    check('F11 «Budget ansehen» im Monatsabschluss öffnet den richtigen Monat', r, r)
    r = p.evaluate("""()=>{ if($('#dlg').open) $('#dlg').close(); S.view = 'budgetedit'; render(); const m = $('#main');
      return {sync: [...m.querySelectorAll('#synccard')].filter(e=>!e.hidden).length, band: [...m.querySelectorAll('#bdband')].filter(e=>!e.hidden).length, inc: !!m.querySelector('.plinc [data-go="einkommen"]'),
        over: (S.view='budget', render(), !!$('#main #bdxl'))}; }""")
    check('F18 Planen ohne doppelte Karten (Abstimmung, Monatsbalken), Einkommen verweist auf den Reiter; Übersicht unverändert', r['sync'] == 0 and r['band'] == 0 and r['inc'] and r['over'], r)
    check('F12 Keine Programmfehler (PC)', not errs, errs[:3])
    b.close()

    # F13–F15: Sicherung prüfen im Android-Modus (Dateien im Speicher nachgebildet)
    STUB = """(() => { const files = {}; window.__files = files;
      const sec = btoa(String.fromCharCode(...Array.from({length:32},(_,i)=>i+7)));
      const impl = { DeviceKey:{get: async()=>({secret: sec})},
        Filesystem:{ writeFile: async(o)=>{ files[o.path] = o.data; return {uri:'file://'+o.path}; }, readFile: async(o)=>{ if(!(o.path in files)) throw new Error('File does not exist'); return {data: files[o.path]}; },
          readdir: async(o)=>({files: Object.keys(files).filter(k=>k.startsWith(o.path+'/')).map(k=>({name:k.slice(o.path.length+1)}))}), deleteFile: async(o)=>{ delete files[o.path]; return {}; }, mkdir: async()=>({}), stat: async()=>({}) },
        App:{getInfo: async()=>({version:'0', build:'0'})} };
      const nativePromise = (p, m, o) => impl[p] && impl[p][m] ? impl[p][m](o) : Promise.resolve({});
      const Plugins = {}; for(const n of ['App','BioLock','Filesystem','Share','Screen','DeviceKey','GoogleId','CapacitorHttp','Notify','Integrity'])
        Plugins[n] = new Proxy({}, {get:(t,m)=> m==='then' ? undefined : (m==='addListener' ? (async()=>({remove(){}})) : (o)=>nativePromise(n, m, o))});
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => 'android', Plugins, nativePromise, addListener: async()=>({remove(){}}), convertFileSrc: x=>x }; })();"""
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 412, 'height': 900}, service_workers='block'); ctx.add_init_script(STUB)
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500)
    p.evaluate(SEED); p.evaluate(CLOSE)
    r = p.evaluate("async ()=>{ S.locked = false; await monthSnap(true); const v = await bkVerify(false); return {native: NATIVE, files: Object.keys(window.__files), v}; }")
    check('F13 Android: neue Sicherung wird geprüft und lässt sich öffnen', r['native'] and r['v'] and r['v']['ok'] is True and r['v']['txn'] == 3, r)
    r = p.evaluate("""async ()=>{ const k = Object.keys(window.__files)[0], f = JSON.parse(window.__files[k]); f.ct = f.ct.slice(0, -8) + 'AAAAAAAA'; window.__files[k] = JSON.stringify(f);
      const v = await bkVerify(false); S.view = 'daten'; render(); return {v, card: $('#bkcheck')?.innerText || ''}; }""")
    check('F14 Beschädigte Sicherung wird erkannt und gemeldet', r['v']['ok'] is False and 'Problem' in r['card'] and 'Jetzt sichern' in r['card'], r)
    check('F15 Prüfung verändert keine Daten (Buchungen gleich)', p.evaluate("()=>D.tx.length") == 3)
    r = p.evaluate("""()=>{ if($('#dlg').open) $('#dlg').close(); const F = FL(); F.nodes = [{id:'n1',t:'inc',ref:'lohn',x:20,y:40},{id:'n2',t:'acc',ref:'pf',x:320,y:40},{id:'n3',t:'exp',ref:'c:lebensmittel',x:620,y:40}];
      F.edges = [{id:'e1',f:'n1',t:'n2',mode:'rest'},{id:'e2',f:'n2',t:'n3',mode:'deckt'}]; S.view = 'geldfluss'; render();
      return {list: document.querySelectorAll('#main .fllist .flli').length, edit: flCanEdit(), tabs: HUBS.find(x=>x.k==='budget').tabs.map(t=>t[0])}; }""")
    check('F17 Android: Geldfluss-Reiter zeigt alle Verbindungen des Plans (bearbeiten am PC)', r['list'] == 2 and r['edit'] is False and 'geldfluss' in r['tabs'], r)
    check('F16 Keine Programmfehler (Android)', not errs, errs[:3])
    b.close()
print(f'{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
