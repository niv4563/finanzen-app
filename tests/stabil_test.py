#!/usr/bin/env python3
"""Tests für 2.1.0 «Stabilität»: Notgroschen-Ziel aus echten Ausgaben, Rückstellung im Lohntag-Plan,
Monatsabschluss mit doppelten Buchungen und Rückstellungen, Seite Planen › Stabilität, Prognose mit Stufe 2.
Nur erfundene Testdaten. Aufruf: python3 tests/stabil_test.py www → Exit-Code 0 = alles in Ordnung"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
# Erfunden: Lohn 6000 am 25., Ausgaben ~3000/Monat über 8 Monate; Säule 3a 9000 (gebunden); Jahreskosten Steuern 2400, Serafe 335
SEED = r"""() => { D = blank();
  const acc = (id, name, grp, start, extra) => Object.assign({id, name, kind:'asset', grp, cur:'CHF', rate:0, startYm:'2026-01', start, out:0, outM:{}, abos:false}, extra||{});
  D.accounts.push(acc('ko','Testkonto','alltag',2000,{main:true}), acc('sp','Sparkonto','sparen',8000), acc('s3','Säule 3a','vorsorge',9000));
  let id = 0; for(let m = 1; m <= 12; m++){ const ym = '2026-' + String(m).padStart(2,'0');
    D.tx.push({id:'l'+m, d: ym + '-25', a:-6000, c:'_inc', acc:'ko', n:'Lohn Testfirma'});
    for(let k = 0; k < 10; k++) D.tx.push({id:'t'+(id++), d: ym + '-' + String(2 + k*2).padStart(2,'0'), a:300, c:'lebensmittel', acc:'ko', n:'Einkauf ' + k}); }
  D.yearly = [{id:'y1', name:'Steuern', amount:2400, month:3, cat:'', mode:'verteilt', from:'2026-01'}, {id:'y2', name:'Serafe', amount:335, month:4, cat:'', mode:'verteilt', from:'2026-01'}];
  try{ ensureRueck(); }catch(e){}
  D.statsPref = {ko:true, sp:false, s3:false}; statsPrefApply(); calc(); return true; }"""
fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:400])
with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 390, 'height': 844}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026, 12, 15, 10, 0, 0))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500); p.evaluate(SEED)
    close = "()=>{ const d=document.querySelector('#dlg'); if(d && d.open) d.close(); }"
    p.evaluate(close); p.evaluate("()=>{ S.view='start'; render(); }"); p.wait_for_timeout(300); p.evaluate(close)
    r = p.evaluate("()=>({avg:avgOut(6), tgt:stTarget(), ntg:ntgInfo().tgt, rz:C.reserveZiel})")
    exp = max(1000, round(r['avg'] * 3 / 100) * 100)
    check('T1 Notgroschen-Ziel = 3 × Ø echte Ausgaben (alle Monate, Fixkosten gedeckt), überall gleich', r['avg'] > 2000 and r['tgt'] == exp and r['ntg'] == exp and r['rz'] == exp, r)
    p.evaluate("()=>{ D.settings.notMonate = 6; calc(); }")
    r6 = p.evaluate("()=>({tgt:stTarget(), ntg:ntgInfo().tgt})")
    check('T2 Monate aus den Regeln werden übernommen (6 Monate)', r6['tgt'] == max(1000, round(r['avg'] * 6 / 100) * 100) and r6['ntg'] == r6['tgt'], r6)
    p.evaluate("()=>{ D.settings.notMonate = 3; calc(); S.view='ziele'; render(); }"); p.wait_for_timeout(200)
    z = p.evaluate("()=>document.querySelector('#main')?.innerText||''")
    check('T3 Ziele & Reserve erklärt das Ziel mit den echten Ausgaben', 'Reserve-Ziel = 3 ×' in z and ('Ø Ausgaben über alle' in z or 'Fixkosten pro Monat' in z), z[:300])
    it = p.evaluate("()=>({L:ltItems().map(x=>({k:x.k, v:x.v})), exp:Math.ceil(D.yearly.filter(y=>y.mode==='verteilt').reduce((s,y)=>s+y.amount,0)/12/10)*10})")
    ks = [x['k'] for x in it['L']]; rv = next((x['v'] for x in it['L'] if x['k'] == 'rueck'), 0)
    check('T4 Lohntag-Plan enthält die Rückstellung (Jahreskosten / 12) und Steuern nicht doppelt', 'rueck' in ks and rv == it['exp'] and rv >= 230 and 'tax' not in ks, it)
    st = p.evaluate("()=>closeSteps('2026-11').map(s=>s.k)")
    check('T5 Monatsabschluss prüft doppelte Buchungen und Rückstellungen', 'dup' in st and 'rueck' in st, st)
    p.evaluate("()=>{ window._df = dupFind; dupFind = () => [{dup:{}, keep:{}}]; }")
    d = p.evaluate("()=>{ const s = closeSteps('2026-11').find(s=>s.k==='dup'); return {ok:s.ok, d:s.d, n:stDup()}; }")
    check('T6 Doppelte Buchung wird im Abschluss gemeldet', d['n'] >= 1 and not d['ok'], d)
    p.evaluate("()=>{ dupFind = window._df; S.view='stabil'; render(); }"); p.wait_for_timeout(300); p.evaluate(close)
    v = p.evaluate("()=>({rows:document.querySelectorAll('#main .strow').length, t:document.querySelector('#main')?.innerText||'', tab:HUBS.find(h=>h.k==='plan').tabs.map(t=>t[1])})")
    check('T7 Planen › Stabilität: Reiter vorhanden, fünf Prüfpunkte mit nächstem Schritt', 'Stabilität' in v['tab'] and v['rows'] == 5 and 'von 5' in v['t'] and 'Reserve für Notfälle' in v['t'], v['t'][:300])
    check('T8 Stabilität zeigt keinen Betrag von Säule 3a', "9'000" not in v['t'], v['t'][:300])
    p.evaluate("()=>{ S.view='start'; render(); }"); p.wait_for_timeout(300); p.evaluate(close)
    sm = p.evaluate("()=>document.querySelector('#main .stmini')?.innerText||''")
    check('T9 Startseite: kurze Karte «Stabilität» mit nächstem Schritt', 'Stabilität' in sm and '/5' in sm, sm)
    p.evaluate("()=>{ S.view='prognose'; render(); }"); p.wait_for_timeout(500); p.evaluate(close)
    pg = p.evaluate("()=>document.querySelector('#main')?.innerText||''")
    check('T10 Prognose: «Reserve (Stufe 2)» statt Nettovermögen, Langfrist-Prognose verdeckt', 'Reserve (Stufe 2) Ende' in pg and 'Nettovermögen Ende' not in pg and 'Fingerabdruck' in pg, pg[:500])
    p.evaluate("()=>{ l3Show(); S.view='prognose'; render(); }"); p.wait_for_timeout(500)
    pg2 = p.evaluate("()=>document.querySelector('#main')?.innerText||''")
    check('T11 Nach dem Fingerabdruck: Nettovermögen wieder sichtbar', 'Nettovermögen Ende' in pg2 and 'Reserve (Stufe 2) Ende' in pg2, pg2[:300])
    check('T12 Keine Skriptfehler', not errs, errs[:3])
    b.close()
print(f'\n{passed} bestanden, {len(fails)} Fehler')
sys.exit(1 if fails else 0)
