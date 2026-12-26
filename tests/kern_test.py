#!/usr/bin/env python3
"""Konsistenz- und Regressionstests für den zentralen Kern (ab 1.97).

Nur ERFUNDENE Testdaten mit bekanntem Soll-Ergebnis. Geprüft wird, dass dieselbe Kennzahl
auf allen Seiten gleich ist und an der richtigen Stelle (echter Kontostand) berechnet wird.
Aufruf: python3 tests/kern_test.py www   → Exit-Code 0 = alles in Ordnung
"""
import os, sys, threading, functools, http.server, socketserver, json, pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = socketserver.TCPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()

# Erfundene Ausgangslage. Alle Stände sind «heute» aus Wallet gemeldet.
SEED = r"""(o) => {
  D = blank(); const today = todayIso(), T = TODAY, pm = ymAdd(T,-1), at = new Date(Date.now()-3600e3).toISOString();
  const acc = x => D.accounts.push(Object.assign({kind:'asset',rate:0,startYm:ymAdd(T,-3),start:0,out:0,outM:{},abos:false}, x));
  D.accounts.forEach(a=>a.startYm = ymAdd(T,-3));
  acc({id:'eig', name:'Testkonto Eigenheim', grp:'sparen'});
  acc({id:'kk', name:'Test Visa', kind:'debt', grp:'karte', rate:12, billDay:+o.billDay, dueDay:+o.dueDay});
  acc({id:'kr', name:'Test Privatkredit', kind:'debt', grp:'karte', rate:8});
  D.bal = {pf:{v:o.pf, d:today, at, src:'wallet'}, spar:{v:o.spar, d:today, at, src:'wallet'}, eig:{v:o.eig, d:today, at, src:'wallet'},
           kk:{v:o.kk, d:today, at, src:'wallet'}, kr:{v:o.kr, d:today, at, src:'wallet'}};
  let n = 0; const tx = (d, acc, c, a, x={}) => D.tx.push(Object.assign({id:'t'+(n++), d, acc, c, a, n:'Test', created:at.replace(/T.*/,'T00:00:00Z')}, x));
  for(const t of o.tx) tx(t[0], t[1], t[2], t[3], t[4]||{});
  for(let i=-3;i<=6;i++){ const ym = ymAdd(T,i); D.income[ym] = 5000; (D.plan.miete ??= {})[ym] = 1500; (D.plan.lebensmittel ??= {})[ym] = 500; (D.plan.sparen ??= {})[ym] = 400; }
  if(o.rueck){ D.yearly.push({id:'y1', name:'Testversicherung', amount:1200, month:+ymAdd(T,6).slice(5), mode:'verteilt', from:ymAdd(T,-5), cat:'rueck'}); D.settings.rueckAcc = 'spar'; }
  _ntgC.k = null; calc(); render(); return true;
}"""

CHECK = r"""() => {
  const T = TODAY, today = todayIso(), m = C.m[T], pm = ymAdd(T,-1), n = ntgCore(), K = debtCore();
  const lastPm = mEnd(pm);
  return {
    T, pm,
    bal: Object.fromEntries(D.accounts.map(a=>[a.id, balNow(a.id)])),
    accBal: Object.fromEntries(D.accounts.map(a=>[a.id, r2(accBal(a))])),
    accVal: Object.fromEntries(D.accounts.map(a=>[a.id, r2(accVal(a))])),
    balPmEnd: Object.fromEntries(D.accounts.map(a=>[a.id, balAt(a.id, lastPm)])),
    simPmEnd: Object.fromEntries(D.accounts.map(a=>[a.id, r2(C.m[pm]?.acc[a.id]?.end ?? NaN)])),
    simTStart: Object.fromEntries(D.accounts.map(a=>[a.id, r2(m.acc[a.id]?.start ?? NaN)])),
    monthFlow: Object.fromEntries(D.accounts.map(a=>[a.id, r2((kernFlows(a.id)||{})[T]||0)])),
    schulden: r2(m.schulden), kkTot: kkTot(), debtTotal: K.total, cardOpen: K.cardOpen,
    ntg: {held:n.held, eig:n.eigenheim, rueckDarauf:n.rueckDarauf, target:n.target, basis:n.basis},
    reserve: reserveInfo().amt, ntgInfo: ntgInfo().cur, coach: coachState().reserve,
    nextEnd: r2(C.m[ymAdd(T,1)].acc.pf.end), nextPlanMiete: C.m[ymAdd(T,1)].plan.miete,
  };
}"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, detail)
def near(a, b, tol=0.6):
    try: return abs(float(a) - float(b)) <= tol
    except Exception: return False

with sync_playwright() as pw:
    b = pw.chromium.launch(); ctx = b.new_context(viewport={'width': 1280, 'height': 900}, service_workers='block')
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1500)
    today = p.evaluate("todayIso()"); T = p.evaluate("TODAY"); pm = p.evaluate("ymAdd(TODAY,-1)")
    d = lambda k: p.evaluate(f"dAdd(todayIso(), {k})")
    pm10 = pm + '-10'

    # Fall A: Karte wird jeden Monat ganz bezahlt; offen ist nur, was seit der letzten Abrechnung gekauft wurde.
    print('A – Kreditkarte ganz bezahlt, Überträge, Rückerstattung, Einnahme, Sparen')
    bill = int(p.evaluate("+dAdd(todayIso(),-12).slice(8)")); due = int(p.evaluate("+dAdd(todayIso(),-2).slice(8)"))
    txA = [
        [d(-11), 'kk', 'lebensmittel', 180], [d(-5), 'kk', 'restaurant', 70],            # Käufe seit der Abrechnung = 250
        [d(-3), 'pf', None, 0, {'c': p.evaluate('BK_TRANSFER'), 'ta': 900, 'toAcc': 'kk'}],   # Abrechnung bezahlt (Übertrag)
        [d(-4), 'pf', '_inc', 5000],                                                      # Einnahme (Lohn)
        [d(-2), 'pf', None, 0, {'c': p.evaluate('BK_TRANSFER'), 'ta': 400, 'toAcc': 'spar'}],  # Einzahlung Sparkonto
        [d(-1), 'pf', 'lebensmittel', -25],                                               # Rückerstattung
        [pm10, 'pf', 'miete', 1500],
    ]
    p.evaluate(SEED, {'pf': 3200, 'spar': 6000, 'eig': 20000, 'kk': -250, 'kr': -4000, 'billDay': bill, 'dueDay': due, 'tx': txA, 'rueck': True})
    r = p.evaluate(CHECK)
    check('A1 Karte ganz bezahlt: keine Kartenschuld (kkTot = 0)', near(r['kkTot'], 0), r['kkTot'])
    check('A2 Offene Abrechnung wird als «offen» erkannt (250)', near(r['cardOpen'], 250), r['cardOpen'])
    check('A3 Schulden = nur Privatkredit 4000 (Dashboard/Prognose)', near(r['schulden'], -4000), r['schulden'])
    check('A4 Schulden-Übersicht gleich (debtCore)', near(r['debtTotal'], 4000), r['debtTotal'])
    for a in ['pf', 'spar', 'eig', 'kk', 'kr']:
        check(f'A5 {a}: accBal = accVal = echter Stand', near(r['accBal'][a], r['bal'][a]) and near(r['accVal'][a], r['bal'][a]), (r['bal'][a], r['accBal'][a], r['accVal'][a]))
        check(f'A6 {a}: Prognose startet am echten Monatsanfang', near(r['simTStart'][a], r['bal'][a] - r['monthFlow'][a]), (r['simTStart'][a], r['bal'][a], r['monthFlow'][a]))
        check(f'A7 {a}: Vormonat-Ende = echter Stand am Monatsende', near(r['simPmEnd'][a], r['balPmEnd'][a]), (r['simPmEnd'][a], r['balPmEnd'][a]))
    # Übertrag pf→spar 400 und Zahlung pf→kk 900 dürfen das Nettovermögen nicht verändern:
    flows = r['monthFlow']; net_tr = flows['pf'] + flows['spar'] + flows['kk']
    exp = sum((x[3] if x[2] == '_inc' else -x[3]) for x in txA if x[0].startswith(T) and x[2])   # nur echte Einnahmen/Ausgaben; Überträge zählen nicht
    check('A8 Überträge ändern das Nettovermögen nicht (nur echte Ein-/Ausgaben zählen)', near(net_tr, exp), (net_tr, exp))
    check('A9 Rückerstattung erhöht den Kontostand', p.evaluate("txDelta({acc:'pf',c:'lebensmittel',a:-25,d:todayIso()},'pf','wallet')") == 25)
    # Notgroschen: Sparkonto 6000 minus Rückstellung darauf, Eigenheim getrennt, überall gleich
    check('A10 Eigenheim getrennt vom Notgroschen (20000)', near(r['ntg']['eig'], 20000), r['ntg'])
    check('A11 Rückstellung wird vom Notgroschen abgezogen', r['ntg']['rueckDarauf'] > 0 and near(r['ntg']['held'], 6000 - r['ntg']['rueckDarauf']), r['ntg'])
    check('A12 Notgroschen identisch: Startseite/Berater, Mein Plan, Finanz-Coach', near(r['reserve'], r['ntg']['held']) and near(r['ntgInfo'], r['ntg']['held']) and near(r['coach'], r['ntg']['held']), (r['reserve'], r['ntgInfo'], r['coach']))
    check('A13 Notgroschen-Ziel aus nachvollziehbarer Grundlage', r['ntg']['target'] > 0 and r['ntg']['basis'] > 0, r['ntg'])
    # Budgetänderung wirkt automatisch auf Planung und Prognose
    p.evaluate("()=>{ D.plan.miete[ymAdd(TODAY,1)] += 100; calc(); }")
    r2 = p.evaluate(CHECK)
    check('A14 Budgetänderung: Plan nächster Monat +100', near(r2['nextPlanMiete'], r['nextPlanMiete'] + 100), (r['nextPlanMiete'], r2['nextPlanMiete']))
    check('A15 Budgetänderung: Kontostand-Prognose −100', near(r2['nextEnd'], r['nextEnd'] - 100), (r['nextEnd'], r2['nextEnd']))
    # Kontostand ändert sich → alles Abhängige folgt
    p.evaluate("()=>{ D.bal.spar.v += 1000; _ntgC.k=null; calc(); }")
    r3 = p.evaluate(CHECK)
    check('A16 Neuer Kontostand: Notgroschen +1000 überall', near(r3['reserve'], r['reserve'] + 1000) and near(r3['ntgInfo'], r3['reserve']) and near(r3['coach'], r3['reserve']), (r['reserve'], r3['reserve'], r3['ntgInfo'], r3['coach']))
    # Zweck ändern: Sparkonto als Eigenheim → nicht mehr Notgroschen (keine Doppelzählung)
    p.evaluate("()=>{ D.accounts.find(a=>a.id==='spar').zweck='eigenheim'; _ntgC.k=null; calc(); }")
    r4 = p.evaluate(CHECK)
    check('A17 Zweck «Eigenheim»: zählt nicht mehr als Notgroschen, nicht doppelt', near(r4['ntg']['held'], 0) and near(r4['ntg']['eig'], 20000 + r3['bal']['spar']), r4['ntg'])
    # Seiten öffnen ohne Programmfehler
    for v in ['home', 'konten', 'plan', 'berater', 'budget', 'prognose', 'daten']:
        e0 = len(errs); p.evaluate("v=>{ if($('#dlg').open) $('#dlg').close(); S.view=v; render(); }", v); p.wait_for_timeout(80)
        check(f'A18 Seite «{v}» ohne Fehler', len(errs) == e0, errs[-1:] )
    html = p.evaluate("()=>{ S.view='konten'; render(); return $('#main').innerText; }")
    check('A19 Konten: Karte als «keine Schuld» statt Schuld angezeigt', 'keine Schuld' in html, '')
    check('A20 Version nicht im Menü sichtbar', p.evaluate("()=>[...document.querySelectorAll('.ver')].every(e=>getComputedStyle(e).display==='none')"))
    check('A21 Version unter Daten & Sicherheit', p.evaluate("()=>{ S.view='daten'; render(); return $('#main').innerText.includes('Version'); }"))

    # Fall B: Abrechnung nach der Fälligkeit nicht ganz bezahlt → echte Kartenschuld
    print('B – Kreditkarte mit Rest nach der Fälligkeit')
    txB = [[d(-11), 'kk', 'lebensmittel', 300]]
    p.evaluate(SEED, {'pf': 1000, 'spar': 2000, 'eig': 0, 'kk': -2000, 'kr': 0, 'billDay': bill, 'dueDay': due, 'tx': txB, 'rueck': False})
    r = p.evaluate(CHECK)
    check('B1 Kartenschuld = 2000 − 300 (Rest der Abrechnung)', near(r['kkTot'], 1700), r['kkTot'])
    check('B2 Schulden überall gleich (Dashboard = Übersicht = Karte)', near(r['schulden'], -1700) and near(r['debtTotal'], 1700), (r['schulden'], r['debtTotal']))

    # Fall C: Karte und Kredit vollständig beglichen
    print('C – alles beglichen')
    p.evaluate(SEED, {'pf': 1000, 'spar': 2000, 'eig': 0, 'kk': 0, 'kr': 0, 'billDay': bill, 'dueDay': due, 'tx': [], 'rueck': False})
    r = p.evaluate(CHECK)
    check('C1 Beglichene Karte: keine Schuld', near(r['kkTot'], 0) and near(r['schulden'], 0) and near(r['debtTotal'], 0), (r['kkTot'], r['schulden'], r['debtTotal']))
    check('C2 Mein Plan: «Keine offene Kreditkarte»', p.evaluate("()=>{ S.view='plan'; render(); return /Keine offene Kreditkarte/.test($('#main').innerText); }"))

    # Fall D: fehlende Daten → keine erfundenen Werte
    print('D – fehlende Daten')
    p.evaluate("()=>{ D = blank(); D.income = {}; _ntgC.k=null; calc(); render(); }")
    n = p.evaluate("()=>ntgCore()")
    check('D1 Ohne Ausgaben und Budget: Ziel nicht berechnet (kein erfundener Wert)', n['target'] == 0 and not n['known'], n)
    check('D2 Konten-Seite sagt, warum das Ziel fehlt', p.evaluate("()=>{ S.view='konten'; render(); return /Ziel nicht berechenbar/.test($('#main').innerText); }"))
    y = p.evaluate("()=>({y:D.yearly.map(x=>x.name), s:(D.yearlySug||[]).map(x=>x.id)})")
    check('D3 Neue Daten: keine geschätzten Kosten im Budget, nur als Vorschlag', not any('Schätzung' in n for n in y['y']) and 'y_velo' in y['s'], y)
    p.evaluate("()=>{ D.yearly.push({id:'y_velo',name:'Velo-/E-Bike-Service (Schätzung)',amount:150,month:3,cat:'',mode:'verteilt',from:TODAY}); D.flags.kern197=false; calc(); }")
    y = p.evaluate("()=>({y:D.yearly.map(x=>x.id), s:(D.yearlySug||[]).map(x=>x.id)})")
    check('D4 Bestehende Daten: unveränderte Schätzung wird Vorschlag, nichts gelöscht', 'y_velo' not in y['y'] and 'y_velo' in y['s'], y)
    check('D5 Vorschlagskarte unter Jahreskosten sichtbar', p.evaluate("()=>/noch nicht im Budget/.test(rkTopfHtml(false))"))
    # Excel-Import: Einzelposition nicht in Sammelkategorie (Ursache «Mobile fehlt»)
    xp = p.evaluate("()=>[xlPartOf('Mobile','Testanbieter (Internet, TV & Mobile)'), xlPartOf('Internet,& TV','Testanbieter (Internet, TV & Mobile)'), xlPartOf('Fitness','Teststudio (Fitness)'), xlPartOf('Testanbieter','Testanbieter (Internet, TV & Mobile)')]")
    check('E1 «Mobile» kommt nicht in die Sammelkategorie «… (Internet, TV & Mobile)»', xp[0] is True and xp[1] is True, xp)
    check('E2 «Fitness» darf zu «Teststudio (Fitness)», der Anbietername zur Sammelkategorie', xp[2] is False and xp[3] is False, xp)
    # Fall F: alte Schulden aus einer Excel-Liste (ohne Buchungen) und eine selbst eingeplante Abzahlung
    print('F – nichts Altes aufwärmen')
    p.evaluate(SEED, {'pf': 1000, 'spar': 2000, 'eig': 0, 'kk': 0, 'kr': 0, 'billDay': bill, 'dueDay': due, 'tx': [], 'rueck': False})
    f = p.evaluate("""()=>{ D.accounts.push({id:'kx1', name:'Testschuld Familie', kind:'debt', grp:'karte', rate:0, startYm:TODAY, start:-1000, out:0, outM:{}, abos:false, liquid:false});
      D.accounts.push({id:'kx2', name:'Testkredit Anschaffung', kind:'debt', grp:'karte', rate:0, startYm:TODAY, start:-1750, out:0, outM:{}, abos:false, liquid:false});
      const K = PL(); K.kkAmt = 1150; K.kkAutoAt = todayIso(); D.flags.kern1972 = false; _ntgC.k=null; calc(); render();
      const g = typeof kkGuard==='function' ? kkGuard() : null;
      return {arch: D.accounts.filter(a=>a.id.startsWith('kx')).map(a=>!!a.archived), kkAmt: +PL().kkAmt||0, cards: kkAccs().map(a=>a.id), debt: debtCore().total, schulden: C.m[TODAY].schulden,
        auto: kkAutoRepay({rest:500, cover:0, open:500}), guardNames: g ? JSON.stringify(g).includes('Testschuld') : false }; }""")
    check('F1 Alte Schulden ohne Buchungen werden als abbezahlt archiviert (nicht gelöscht)', f['arch'] == [True, True], f)
    check('F2 Selbst eingeplante Abzahlung wird zurückgenommen', f['kkAmt'] == 0, f)
    check('F3 Kreditkarten-Wächter prüft nur echte Karten (keine Kredite, keine privaten Schulden)', f['cards'] == ['kk'] and not f['guardNames'], f)
    check('F4 Keine Schulden mehr angezeigt', near(f['debt'], 0) and near(f['schulden'], 0), f)
    check('F5 App plant keine Abzahlung mehr selbst ein', f['auto'] is False, f)
    check('F6 Alte Schulden komplett ausgeblendet (Konten, Startseite, Mein Plan)', p.evaluate("()=>['konten','home','plan'].every(v=>{ S.view=v; render(); return !/Testschuld|Testkredit Anschaffung/.test($('#main').innerText); })"))
    # Fall G: Budget genau wie die Excel-Tabelle (erfundene Tabelle)
    print('G – Budget wie die Excel-Tabelle')
    p.evaluate(SEED, {'pf': 1000, 'spar': 2000, 'eig': 0, 'kk': 0, 'kr': 0, 'billDay': bill, 'dueDay': due, 'tx': [], 'rueck': False})
    g = p.evaluate("""()=>{ const Y=ymAdd(TODAY,1).slice(0,4), ms=Array.from({length:12},(_,i)=>Y+'-'+String(i+1).padStart(2,'0')), all=v=>Object.fromEntries(ms.map(m=>[m,v]));
      const add=(id,name,group,x={})=>{ if(!D.cats.some(c=>c.id===id)) D.cats.push(Object.assign({id,name,group,acc:null},x)); return id; };
      add('tstudio','Teststudio (Fitness)','fix',{archived:true}); add('tgeb','Testgebühren Konto','fix'); add('ttopf','Testtopf Treffen','freizeit');
      D.plan.tgeb = all(122); D.plan.ttopf = all(100); (D.settings.xlMap ??= {})['Fitness'] = 'tgeb';
      const acc = D.accounts.find(a=>a.id==='spar'); add('t3a','Testvorsorge Säule 3a','spar',{acc:'spar'}); add('tdup','Übertrag '+acc.name,'spar'); D.plan.tdup = all(500);
      const pos = [{lab:'Miete',sec:'Fixe Ausgaben',vals:all(1500)},{lab:'Fitness',sec:'Fixe Ausgaben',vals:all(122)},{lab:'Mobile',sec:'Fixe Ausgaben',vals:Object.assign(all(34.9),{[ms[0]]:101.9})},
        {lab:'Lebensmittel',sec:'Persönliche Ausgaben',vals:all(600)},{lab:'Testvorsorge Säule 3a',sec:'Sparen / Anlegen',vals:all(0)}];
      const sel = [{sheet:Y, year:+Y, months:ms, pos}], mapping = pos.map(x=>({lab:x.lab, sec:x.sec, id:xlAuto3(x.lab, x.sec)})), map = {}; mapping.forEach(m=>map[m.lab]=m.id);
      const fit = map['Fitness']; D.flags.kern1973 = false;
      xlsxApply3(sel, ms[0], ms[11], map, mapping, {zero:true});
      if($('#dlg').open) $('#dlg').close(); S.view='budget'; S.ym=ms[0]; render();
      const rows=[...document.querySelectorAll('#bdxl tbody tr:not(.bdsec)')].map(r=>r.querySelector('th .bdcn')?.innerText).filter(Boolean);
      const mob=[...document.querySelectorAll('#bdxl tbody tr')].find(r=>/Mobile/.test(r.innerText))?.children[1]?.innerText;
      const r1 = {fit, fitName:D.cats.find(c=>c.id===fit)?.name, studioArch:!!D.cats.find(c=>c.id==='tstudio').archived, studioPlan:+(D.plan.tstudio?.[ms[3]]||0),
        topf:+(D.plan.ttopf?.[ms[3]]||0), geb:+(D.plan.tgeb?.[ms[3]]||0), dup:!!D.cats.find(c=>c.id==='tdup').archived, rows, mob};
      D.plan.miete[ms[2]] = 1600; calc(); render(); r1.diff = document.querySelectorAll('#bdxl td.xdiff').length; r1.hint = !!document.querySelector('[data-act="bdxlreset"]');
      document.querySelector('[data-act="bdxlreset"]')?.click(); r1.back = +D.plan.miete[ms[2]]; r1.diff2 = document.querySelectorAll('#bdxl td.xdiff').length;
      return r1; }""")
    check('G1 Veraltete gelernte Zuordnung wird nicht blind verwendet (Fitness → Fitness-Kategorie)', g['fit'] == 'tstudio', g)
    check('G2 Archivierte Kategorie mit Betrag in der Excel kommt zurück ins Budget', not g['studioArch'] and near(g['studioPlan'], 122), g)
    check('G3 Kategorien, die nicht in der Excel sind, stehen im Zeitraum auf 0', near(g['topf'], 0) and near(g['geb'], 0), g)
    check('G4 Doppelte Kategorie «Übertrag …» neben der Spar-Kategorie wird archiviert', g['dup'], g)
    check('G5 Tabelle: Zeilen und Namen wie in der Excel, Rappen sichtbar', [x for x in g['rows'] if not x.startswith('Rückstellung') and x != 'Internet & TV'][:4] == ['Miete', 'Fitness', 'Mobile', 'Lebensmittel'] and g['mob'] == '101.90', g)
    check('G6 Spätere Änderung ist markiert und lässt sich zurücksetzen', g['diff'] == 1 and g['hint'] and near(g['back'], 1500) and g['diff2'] == 0, g)
    # Fall H: «Internet & TV» und «Mobile» als eigene Zeilen
    print('H – Internet & TV und Mobile getrennt')
    p.evaluate(SEED, {'pf': 1000, 'spar': 2000, 'eig': 0, 'kk': 0, 'kr': 0, 'billDay': bill, 'dueDay': due, 'tx': [], 'rueck': False})
    h = p.evaluate("""()=>{ D.cats = D.cats.filter(c=>!/internet|mobile|handy|\\btv\\b/i.test(c.name)); D.flags.tel1974 = false; D.settings.bdPin = []; calc();
      const Y=ymAdd(TODAY,1).slice(0,4); S.view='budget'; S.ym=Y+'-01'; render();
      const rows0=[...document.querySelectorAll('#bdxl tbody th .bdcn')].map(e=>e.innerText);
      const net=D.cats.find(c=>c.name==='Internet & TV'), mob=D.cats.find(c=>c.name==='Mobile');
      // falsch gelernte Zuordnung: Internet & TV → Mobile
      (D.settings.xlMap ??= {})['Internet,& TV'] = mob.id; D.settings.xlMap['Mobile'] = mob.id;
      const ms=Array.from({length:12},(_,i)=>Y+'-'+String(i+1).padStart(2,'0')), all=v=>Object.fromEntries(ms.map(m=>[m,v]));
      const pos=[{lab:'Mobile',sec:'Fixe Ausgaben',vals:all(34.9)},{lab:'Internet,& TV',sec:'Fixe Ausgaben',vals:all(44.9)}], sel=[{sheet:Y,year:+Y,months:ms,pos}];
      S._xlSh={'Mobile':new Set([Y]),'Internet,& TV':new Set([Y])}; S._xlPre={[mob.id]:'Mobile',[net.id]:'Internet,& TV'}; S._xlTaken={}; S._xlUsed=null;
      const mapping=pos.map(x=>({lab:x.lab,sec:x.sec,id:xlAuto3(x.lab,x.sec)})), map={}; mapping.forEach(m=>map[m.lab]=m.id);
      xlsxApply3(sel, ms[0], ms[11], map, mapping, {zero:false}); if($('#dlg').open) $('#dlg').close();
      return {rows0, net:!!net, mob:!!mob, mapNet:map['Internet,& TV']===net.id, mapMob:map['Mobile']===mob.id, pNet:+(D.plan[net.id]?.[ms[2]]||0), pMob:+(D.plan[mob.id]?.[ms[2]]||0)}; }""")
    check('H1 Budget hat immer eine Zeile «Internet & TV» und eine Zeile «Mobile» (Fixe Ausgaben)', h['net'] and h['mob'] and 'Internet & TV' in h['rows0'] and 'Mobile' in h['rows0'], h)
    check('H2 Falsch gelernte Zuordnung: Internet & TV landet nicht mehr bei Mobile', h['mapNet'] and h['mapMob'] and near(h['pNet'], 44.9) and near(h['pMob'], 34.9), h)
    # Fall I: «Bis zum Lohn» – erwartete Einnahmen zählen, Sparüberträge sind keine Rechnung
    print('I – Bis zum Lohn')
    p.evaluate(SEED, {'pf': 1000, 'spar': 2000, 'eig': 0, 'kk': 0, 'kr': 0, 'billDay': bill, 'dueDay': due, 'tx': [], 'rueck': False})
    i = p.evaluate("""()=>{ const T=TODAY, today=todayIso(), dd=today.slice(8), tm=dAdd(today,1);
      D.tx.push({id:'lohn1', d:dAdd(today,-5), acc:'pf', c:'_inc', a:5000, n:'Testlohn'});
      for(const k of [-1,0,1]) D.income[ymAdd(T,k)] = 10000;
      D.plans = [{id:'pTr', name:'Testübertrag Sparen', type:'tr', acc:'pf', to:'spar', amount:3000, freq:'M', start:tm, day:+tm.slice(8)},
                 {id:'pMi', name:'Testmiete', type:'out', acc:'pf', cat:'miete', amount:500, freq:'M', start:tm, day:+tm.slice(8)}];
      calc(); const P = payCycle(); S.view='start'; render();
      return {pd:P.pd?.d, inc:P.sumInc, real:P.liquidReal, liq:P.liquid, pay:P.pay.map(x=>x.n), save:(P.saveTr||[]).map(x=>x.n), note:/erwartet bis zum Lohn/.test($('#main').innerText)}; }""")
    check('I1 Im Budget geplant, im Lohnzyklus erst teilweise eingegangen: nur der Rest zählt', near(i['inc'], 5000) and near(i['liq'], i['real'] + 5000), i)
    check('I2 Übertrag aufs eigene Sparkonto zählt nicht als Rechnung, Miete schon', 'Testübertrag Sparen' not in i['pay'] and 'Testübertrag Sparen' in i['save'] and 'Testmiete' in i['pay'], i)
    check('I3 Heute-Karte sagt, dass Erwartetes erst zählt, wenn es eingeht', i['note'], i)
    j = p.evaluate("""()=>{ const T=TODAY, today=todayIso(), pay=dAdd(today,20);
      D.tx = D.tx.filter(t=>t.id!=='lohn1'); D.cats.push({...D.cats.find(c=>c.id==='miete'), id:'wlohn', name:'Lohn', wparent:'Einkommen', archived:true});
      D.plans = [{id:'pIn', name:'Testlohn', type:'in', acc:'pf', amount:5000, freq:'M', start:pay, day:+pay.slice(8)}];
      D.tx.push({id:'lohn2', d:dAdd(today,-3), acc:'pf', c:'wlohn', imp:true, sa:5000, a:5000, n:'Lohn'});
      calc(); const a = payCycle().sumInc;
      D.tx.push({id:'lohn13', d:dAdd(today,-1), acc:'pf', c:'wlohn', imp:true, sa:5000, a:5000, n:'13. Monatslohn'});
      calc(); const b = payCycle().sumInc; return {a, b}; }""")
    check('I4 Lohn mit Wallet-Kategorie «Einkommen» zählt als eingegangen (keine doppelte Erwartung)', near(j['a'], 5000), j)
    check('I5 Budget-Einkommen ganz eingegangen: nichts mehr erwartet', near(j['b'], 0), j)
    # Fall J: nur das Alltagskonto zählt
    print('J – nur das Alltagskonto')
    p.evaluate(SEED, {'pf': 1000, 'spar': 2000, 'eig': 0, 'kk': 0, 'kr': 0, 'billDay': bill, 'dueDay': due, 'tx': [], 'rueck': False})
    k = p.evaluate("""()=>{ const at=new Date(Date.now()-3600e3).toISOString();
      D.accounts.push({id:'hh', name:'Testkonto Haushalt', kind:'asset', rate:0, startYm:ymAdd(TODAY,-3), start:0, out:0, outM:{}, abos:false, liquid:true});
      D.bal.hh = {v:5000, d:todayIso(), at, src:'wallet'}; D.accounts.find(a=>a.id==='spar').liquid = true; calc();
      const a = payCycle(); S.view='start'; render(); const note = /Gezählt: .*Konten wählen/.test($('#main').innerText);
      D.settings.dayAccs = [mainAcc().id, 'hh']; calc(); const b = payCycle();
      return {main: r2(accVal(mainAcc())), a: a.liquidReal, b: b.liquidReal, note}; }""")
    check('J1 «bis Lohn» zählt nur das Alltagskonto (kein Sparkonto, kein Haushaltkonto)', near(k['a'], k['main']), k)
    check('J2 Gewählte Konten zählen, Auswahl ist in der Heute-Karte sichtbar', near(k['b'], k['main'] + 5000) and k['note'], k)
    # Fall K: Geräte-Abgleich – gleicher Finanzwert auf zwei Geräten geändert (LifePilot KI-001)
    print('K – Abgleich zwischen Geräten')
    p.evaluate(SEED, {'pf': 1000, 'spar': 2000, 'eig': 0, 'kk': 0, 'kr': 0, 'billDay': bill, 'dueDay': due, 'tx': [['2026-01-05','pf','lebensmittel',-50],['2026-01-06','pf','lebensmittel',-20]], 'rueck': False})
    kk = p.evaluate("""()=>{ const T=TODAY, ym=ymAdd(T,1), cp=o=>JSON.parse(JSON.stringify(o));
      D.savedAt='2026-01-01T00:00:00Z'; D.sync={rev:1}; D._sb={...sbSnap(D), rev:1}; delete D.syncConf;
      const base=cp(D), loc=cp(D), rem=cp(D);
      // nur hier: Buchung t0 Betrag; nur dort: Buchung t1 Notiz -> beide behalten, kein Konflikt
      loc.tx.find(t=>t.id==='t0').a=-55; rem.tx.find(t=>t.id==='t1').n='Coop';
      // beide: gleicher Budgetwert, gleiche Buchung, Einstellung (kein Finanzwert)
      loc.plan.miete[ym]=1600; rem.plan.miete[ym]=1700;
      loc.tx.find(t=>t.id==='t1').c='miete'; rem.tx.find(t=>t.id==='t1').c='sparen';
      loc.settings.theme='hell'; rem.settings.theme='dunkel';
      loc.savedAt='2026-01-02T00:00:00Z'; rem.savedAt='2026-01-03T00:00:00Z';
      const out = mergeData(loc, syncPayload(rem));
      const t0=out.tx.find(t=>t.id==='t0'), t1=out.tx.find(t=>t.id==='t1');
      const ks=(out.syncConf||[]).map(c=>c.k).sort();
      const pc=(out.syncConf||[]).find(c=>c.k==='plan/miete/'+ym), plan0=+out.plan.miete[ym];
      D=out; calc(); const card=sbConfCard();
      const i=D.syncConf.findIndex(c=>c.k==='plan/miete/'+ym); const btn=document.createElement('button'); btn.dataset.act='sbtake'; btn.dataset.i=i; document.body.appendChild(btn); btn.click(); btn.remove();
      const afterTake=+D.plan.miete[ym], left=(D.syncConf||[]).length, pay=syncPayload(D);
      return {t0a:t0.a, t1n:t1.n, plan:plan0, ks, pcMine:pc&&pc.mine, pcTheirs:pc&&pc.theirs, pcKept:pc&&pc.kept, theme:out.settings.theme,
              card:/Budget «Miete»/.test(card) && /Andere Version übernehmen/.test(card), afterTake, left, payHas:'syncConf' in pay}; }""")
    check('K1 Nur auf einem Gerät geänderte Buchungen bleiben beide erhalten', near(kk['t0a'], -55) and kk['t1n'] == 'Coop', kk)
    check('K2 Gleicher Budgetwert auf beiden Geräten geändert: neuerer gilt, Konflikt wird mit beiden Werten gemeldet', near(kk['plan'], 1700) and near(kk['pcMine'] or 0, 1600) and near(kk['pcTheirs'] or 0, 1700) and kk['pcKept'] == 'theirs', kk)
    check('K3 Gleiche Buchung auf beiden Geräten geändert wird gemeldet; Einstellungen nicht', any(k.startswith('tx/#t1') for k in kk['ks']) and not any(k.startswith('settings') for k in kk['ks']) and kk['theme'] == 'dunkel', kk)
    check('K4 Konfliktkarte zeigt den Wert; «Andere Version übernehmen» setzt ihn', kk['card'] and near(kk['afterTake'], 1600) and kk['left'] == len(kk['ks']) - 1, kk)
    check('K5 Konfliktliste bleibt auf dem Gerät (wird nicht synchronisiert)', not kk['payHas'], kk)
    k6 = p.evaluate("""()=>{ const ym=ymAdd(TODAY,1), cp=o=>JSON.parse(JSON.stringify(o));
      delete D._sb; delete D.syncConf; D.savedAt='2026-01-01T00:00:00Z';
      const loc=cp(D), rem=cp(D); loc.plan.miete[ym]=1600; rem.plan.miete[ym]=1700; loc.tx[0].a=-11; rem.tx[0].a=-22;
      loc.savedAt='2026-01-02T00:00:00Z'; rem.savedAt='2026-01-03T00:00:00Z';
      const out=mergeData(loc, syncPayload(rem)), ks=(out.syncConf||[]).map(c=>c.k).sort();
      const fresh=cp(D); fresh.tx=[]; const out2=mergeData(fresh, syncPayload(rem));
      return {ks, plan:+out.plan.miete[ym], fresh:(out2.syncConf||[]).length}; }""")
    check('K6 Erster Abgleich ohne gemeinsamen Stand: abweichende Finanzwerte werden gemeldet', 'plan/miete/' + p.evaluate('ymAdd(TODAY,1)') in k6['ks'] and any(k.startswith('tx/#') for k in k6['ks']) and near(k6['plan'], 1700), k6)
    check('K7 Frisch eingerichtetes Gerät ohne Buchungen: keine Scheinkonflikte', k6['fresh'] == 0, k6)
    # Fall L: installierbare Windows-Version (PWA) – nur in der Web-Version
    print('L – Windows-App (installierbar)')
    info = p.evaluate("window.APP_BUILD")
    if info.get('channel') == 'web':
        man = json.loads((root / 'manifest.webmanifest').read_text(encoding='utf-8'))
        sizes = {}
        for ic in man['icons']:
            raw = (root / ic['src']).read_bytes()
            sizes[ic['src']] = (raw[:8] == b'\x89PNG\r\n\x1a\n', int.from_bytes(raw[16:20], 'big'), int.from_bytes(raw[20:24], 'big'))
        check('L1 Manifest: Name «Finanzen», eigenes Fenster, Symbole 192/512 als echte PNG', man['name'] == 'Finanzen' and man['display'] == 'standalone'
              and sizes.get('icon-192.png') == (True, 192, 192) and sizes.get('icon-512.png') == (True, 512, 512) and any(i.get('purpose') == 'maskable' for i in man['icons']), (man, sizes))
        html = (root / 'index.html').read_text(encoding='utf-8')
        check('L2 Seite verweist aufs Manifest, Sicherheitsregel erlaubt nur eigenes Manifest', '<link rel="manifest" href="manifest.webmanifest">' in html and "manifest-src 'self'" in html and "manifest-src 'none'" not in html, '')
        sw = (root / 'sw.js').read_text(encoding='utf-8')
        check('L3 Offline-Teil fasst nur eigene GET-Anfragen an (nie Wallet, GitHub, Google)', "req.method !== 'GET'" in sw and 'url.origin !== self.location.origin' in sw and '__CACHE__' not in sw, '')
        c2 = b.new_context(viewport={'width': 1280, 'height': 900})
        c2.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
        p2 = c2.new_page(); p2.goto(f'http://127.0.0.1:{port}/index.html')
        swok = p2.evaluate("() => Promise.race([navigator.serviceWorker.ready.then(r => !!r.active), new Promise(r => setTimeout(() => r(false), 8000))])")
        p2.wait_for_timeout(800)
        cdp = c2.new_cdp_session(p2); inst = cdp.send('Page.getInstallabilityErrors').get('installabilityErrors', [])
        check('L4 Browser meldet die App als installierbar (keine Hinderungsgründe)', swok and not inst, (swok, inst))
        cached = p2.evaluate("async () => { const out = []; for(const k of await caches.keys()){ const c = await caches.open(k); for(const r of await c.keys()) out.push(new URL(r.url).origin); } return out; }")
        check('L5 Zwischenspeicher enthält nur App-Dateien dieser Adresse', cached and all(o == f'http://127.0.0.1:{port}' for o in cached), cached)
        c2.close()
        card = p.evaluate("() => { if($('#dlg').open) $('#dlg').close(); S.view = 'daten'; render(); return $('#main').innerText; }")
        check('L6 Daten & Sicherheit zeigt «Als Windows-App installieren» mit Anleitung', 'Als Windows-App installieren' in card and 'Edge' in card, '')
    else:
        check('L0 Android-/iPhone-Build ohne Manifest und Offline-Teil', not (root / 'manifest.webmanifest').exists() and not (root / 'sw.js').exists(), '')

    # Alltagsbudget bis zum Lohn (Startseite) und Geldfluss-Automatik (1.99.0)
    print('N – Alltagsbudget bis zum Lohn, Geldfluss-Automatik')
    p.evaluate(r"""() => { if($('#dlg').open) $('#dlg').close();
      D = blank(); const T = TODAY, at = new Date().toISOString(), today = todayIso();
      D.accounts.forEach(a=>a.startYm = ymAdd(T,-13));
      D.accounts.push({id:'kk', name:'Test Visa', kind:'debt', grp:'karte', rate:12, startYm:ymAdd(T,-13), start:0, out:0, outM:{}, abos:false});
      D.cats.push({id:'steuern', name:'Steuern', group:'fix', acc:'spar'}, {id:'restaurant', name:'Restaurant & Take Away', group:'freizeit', acc:null}, {id:'haushalt', name:'Haushalt', group:'leben', acc:null});
      let n = 0; const tx = (d,acc,c,a,x={}) => D.tx.push(Object.assign({id:'n'+(n++), d, acc, c, a, n:'Test', created:at}, x));
      const imp = (d,acc,c,sa,t) => D.tx.push({id:'n'+(n++), d, acc, bacc:acc, c, a:Math.abs(sa), sa, imp:true, n:t, created:at});
      for(let i=-12;i<=12;i++){ const ym = ymAdd(T,i); D.income[ym] = 6000; const P = (c,v) => ((D.plan[c] ??= {})[ym] = v);
        P('miete',1500); P('lebensmittel',600); P('sparen',400); P('steuern',500); P('restaurant',250); P('haushalt',120); }
      for(let i=-12;i<=-1;i++){ const ym = ymAdd(T,i); tx(ym+'-25','pf','_inc',6000); tx(ym+'-02','pf','miete',1500); tx(ym+'-05','kk','lebensmittel',550);
        imp(ym+'-26','pf','_offen',-900,'Auftrag'); imp(ym+'-27','spar','_inc',900,'Gutschrift'); }
      tx(ymAdd(T,-4)+'-15','spar','steuern',6000);
      D.accMap = {'id:CH9300762011623852957':'spar'};
      calc();
      // seit dem letzten Lohn: heute gekauft, dazu ein unmarkierter Übertrag und ein Einkauf ohne Kategorie
      tx(today,'kk','lebensmittel',320); tx(today,'kk','restaurant',250); tx(today,'pf','haushalt',35);
      imp(today,'pf','_offen',-700,'Auftrag 77'); imp(today,'spar','_inc',700,'Gutschrift'); imp(today,'kk','_offen',-45,'Kiosk');
      calc(); _atC.clear(); return true; }""")
    L = p.evaluate("() => { const L = lbData(); return {rows:Object.fromEntries(L.rows.map(r=>[r.c.id,[r.plan,r.sp,r.rest]])), offen:L.offen, offenN:L.offenN, until:L.Y.until, from:L.Y.from}; }")
    check('N1 Alltags-Kategorien bis zum Lohn: Budget, ausgegeben und Rest', L['rows'].get('lebensmittel') == [600, 320, 280] and L['rows'].get('restaurant') == [250, 250, 0] and L['rows'].get('haushalt') == [120, 35, 85], L)
    check('N2 Fixe Kosten (Miete, Steuern) stehen nicht im Alltagsbudget', 'miete' not in L['rows'] and 'steuern' not in L['rows'], L['rows'])
    check('N3 Erkannter Übertrag ist keine Alltagsausgabe; nur der Kiosk-Einkauf ist «ohne Kategorie»', L['offenN'] == 1 and abs(L['offen'] - 45) < .01, L)
    e0 = len(errs)
    st = p.evaluate("() => { S.view = 'start'; render(); return $('#main .lbcard')?.innerText || ''; }")
    check('N4 Startseite zeigt «Alltagsbudget bis zum Lohn» mit Rest pro Kategorie', 'Alltagsbudget bis zum Lohn' in st and 'Lebensmittel' in st and 'CHF 280' in st and len(errs) == e0, st[:200])
    d = p.evaluate("""() => { const R = atDetect(ymAdd(TODAY,-12)+'-01', todayIso()); const w = {}; R.list.forEach(x => w[x.why] = (w[x.why]||0)+1); return {w, n:R.list.length}; }""")
    check('N5 Unmarkierte Überträge erkannt (Gegenbuchung)', d['w'].get('paar', 0) >= 12, d)
    ym = p.evaluate("ymAdd(TODAY,-2)")
    off = p.evaluate("ym => { D.settings.flAutoTr = false; return flTrMatrix(ym)['pf>spar'] || 0; }", ym)
    on = p.evaluate("ym => { D.settings.flAutoTr = true; return flTrMatrix(ym)['pf>spar'] || 0; }", ym)
    check('N6 Automatik ein: Übertrag zählt bei «effektiv» im Geldfluss (aus: 0, ein: 900)', off == 0 and abs(on - 900) < .01, (off, on))
    e0 = len(errs)
    g = p.evaluate("() => { flAuto(); S.view = 'geldfluss'; render(); $('[data-act=gfedit]').click(); return {btn:!!$('#main [data-act=flautom]'), cmp:$('#main .cmpcard')?.innerText || '', box:document.querySelectorAll('#main .fnode').length}; }")
    check('N7 Geldfluss: Kästchen wie bisher, dazu Knopf «Automatik» und Vergleich Bisher · Jetzt · Zukunft', g['btn'] and g['box'] > 2 and 'Bisher' in g['cmp'] and 'Zukunft' in g['cmp'] and len(errs) == e0, g)
    gs = p.evaluate(r"""() => { const R = cmpIst(); return {spar:Math.round(R.spar), inc:Math.round(R.inc)}; }""")
    check('N8 Bisher: Steuern vom Sparkonto zählen nicht als gespart (900 − 500 = 400)', gs['spar'] == 400 and gs['inc'] == 6000, gs)
    mk = p.evaluate("""() => { const R = atDetect(ymAdd(TODAY,-12)+'-01', todayIso()); const before = D.tx.filter(t=>isTr(t)).length; const n = atMark(R.list.filter(x=>x.o.imp || x.i?.imp));
      const after = D.tx.filter(t=>isTr(t)).length; render(); $('[data-act="undo"]')?.click(); const back = D.tx.filter(t=>isTr(t)).length; return {n, before, after, back, undo:!!S.undo}; }""")
    check('N9 Als Übertrag markieren – und Rückgängig stellt alles wieder her', mk['n'] >= 26 and mk['after'] == mk['before'] + mk['n'] and mk['back'] == mk['before'], mk)
    p.evaluate("() => { D.settings.flAutoTr = false; }")

    # Sammeldatei «Finanzen-Import» (1.99.0): mehrere Konten, schon Vorhandenes erkennen, Überträge, regelmässige Zahlungen
    print('P – Sammeldatei mit mehreren Konten')
    p.evaluate(r"""() => { if($('#dlg').open) $('#dlg').close();
      D = blank(); const at = new Date().toISOString();
      D.accounts[0].name = 'Testbank Privatkonto'; D.accounts[1].name = 'Testbank Sparkonto';
      D.accounts.push({id:'kk', name:'Test Visa', kind:'debt', grp:'karte', rate:12, startYm:'2026-01', start:0, out:0, outM:{}, abos:false});
      D.cats.push({id:'abos', name:'Abos & Kommunikation', group:'fix'});
      D.tx.push({id:'w1', d:'2026-11-12', acc:'pf', bacc:'pf', c:'_offen', a:40, sa:-40, imp:true, n:'TESTLADEN', created:at});            // schon da, ohne Kategorie
      D.tx.push({id:'w2', d:'2026-11-20', acc:'pf', bacc:'pf', c:'_offen', a:300, sa:-300, imp:true, n:'LADUNG KARTE', created:at});         // schon da, kein Übertrag
      calc(); return true; }""")
    FI = r"""async () => {
      const H = ['Datum','Betrag','Text','Kategorie','Übertrag','Gegenkonto','Saldo','Transaktions-Nr','Status','Hinweis'];
      const sh = (name, meta, rows) => ({name, rows:[['Finanzen-Import:','Konto'], ['Kontoname:', name], ...meta, ['Währung:','CHF'], [], H, ...rows]});
      const u8 = xlsxBuild([
        sh('Testbank Privatkonto', [['IBAN:','CH00 0000 0000 0000 0000 1']], [
          ['2026-11-12', -40, 'TESTLADEN', 'Lebensmittel', '', '', 960, '', '', ''],
          ['2026-11-20', -300, 'LADUNG KARTE', 'Übertrag', 'ja', 'Test Visa', 660, '', '', ''],
          ['2026-11-25', 5000, 'LOHN TESTFIRMA', 'Einnahmen', '', '', 5660, '', '', ''],
          ['2026-11-26', -500, 'SPAREN', 'Übertrag', 'ja', 'Testbank Sparkonto', 5160, '', '', ''],
          ['2026-11-28', -19.9, 'TESTSTREAM ABO', 'Abos & Kommunikation', '', '', 5140.1, '', '', '']]),
        sh('Testbank Sparkonto', [['IBAN:','CH00 0000 0000 0000 0000 2']], [['2026-11-26', 500, 'SPAREN', 'Übertrag', 'ja', 'Testbank Privatkonto', 1500, '', '', '']]),
        sh('Test Visa', [['Kartenkonto:','0000 1111 2222 3333']], [['2026-11-21', 300, 'LADUNG KARTENKONTO', 'Übertrag', 'ja', 'Testbank Privatkonto', '', '', '', ''], ['2026-11-22', -12.5, 'TESTCAFE', 'Restaurant', '', '', '', '', '', '']]),
        {name:'Regelmässig', rows:[['Finanzen-Import:','Regelmässig'], [], ['Name','Art','Von Konto','Nach Konto','Betrag','Rhythmus','Tag','Kategorie','Erkennen an','Zuletzt','Nächstes Mal'],
          ['Teststream', 'Zahlung', 'Testbank Privatkonto', '', 19.9, 'monatlich', 28, 'Abos & Kommunikation', 'teststream', '2026-11-28', '2026-12-28'],
          ['Sparen', 'Übertrag', 'Testbank Privatkonto', 'Testbank Sparkonto', 500, 'monatlich', 26, 'Übertrag', 'sparen', '2026-11-26', '2026-12-26']]}]);
      const sheets = (await xlsxRead(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength))).map(s => ({name:s.name, rows:(s.rows||[]).map(r => Array.from(r||[], c => c == null ? '' : c))}));
      const P = fiParse(sheets), accOf = {}, catOf = {};
      for(const a of P.accs) accOf[a.key] = fiGuessAcc(a);
      for(const c of ['Lebensmittel','Einnahmen','Abos & Kommunikation','Restaurant']) catOf[c] = fiGuessCat(c) || '_offen';
      const X = fiPlan(P, accOf, catOf); const n0 = D.tx.length; fiApply(P, X, true); if($('#dlg').open) $('#dlg').close();
      const X2 = fiPlan(P, accOf, catOf);
      const lad = D.tx.find(t => t.id === 'w2'), sp = D.tx.find(t => t.bacc === 'pf' && t.sa === -500), w1 = D.tx.find(t => t.id === 'w1');
      return {isFile:fiIsFile(sheets), accs:P.accs.map(a => [a.name, a.list.length, accOf[a.key]]), rec:P.rec.length, neu:X.neu, da:X.da, besser:X.besser, added:D.tx.length - n0,
        w1:w1.c, lad:[lad.c, lad.toAcc], sp:[sp?.c, sp?.toAcc], inc:catOf['Einnahmen'], plans:(D.plans||[]).filter(p => p.fi).map(p => [p.type, p.acc, p.to || '', p.freq]), neu2:X2.neu, rec2:X2.rec.filter(r => !r.exist).length,
        bal:D.bal.pf?.v, balSpar:D.bal.spar?.v}; }"""
    r = p.evaluate(FI)
    check('P1 Sammeldatei erkannt: 3 Konten über IBAN/Kartenkonto bzw. Namen zugeordnet, Blatt «Regelmässig»', r['isFile'] and [a[2] for a in r['accs']] == ['pf', 'spar', 'kk'] and r['rec'] == 2, r)
    check('P2 Schon Vorhandenes erkannt (gleiches Konto, Betrag, ±3 Tage) – nur Neues übernommen', r['da'] + r['besser'] == 2 and r['neu'] == 6 and r['added'] == 6, r)
    check('P3 Bestehende Buchungen verbessert: Kategorie gesetzt, Ladung als Übertrag auf die Karte', r['w1'] == 'lebensmittel' and r['lad'] == ['_transfer', 'kk'], r)
    check('P4 Übertrag zwischen eigenen Konten mit Gegenkonto (Privatkonto → Sparkonto)', r['sp'] == ['_transfer', 'spar'], r['sp'])
    check('P5 Regelmässige Zahlungen als geplante Zahlung bzw. Übertrag übernommen', sorted(r['plans']) == [['out', 'pf', '', 'M'], ['tr', 'pf', 'spar', 'M']], r['plans'])
    check('P6 Kontostand aus der Saldo-Spalte übernommen', abs((r['bal'] or 0) - 5140.1) < .01 and abs((r['balSpar'] or 0) - 1500) < .01, (r['bal'], r['balSpar']))
    check('P7 Zweites Hochladen derselben Datei: nichts doppelt', r['neu2'] == 0 and r['rec2'] == 0, r)
    # Fall Q: Datei-Import Einkaufskosten aus MenuPilot (kostenlose Verbindung ohne Server)
    print('Q – Datei-Import aus MenuPilot')
    p.evaluate(SEED, {'pf': 1000, 'spar': 2000, 'eig': 0, 'kk': 0, 'kr': 0, 'billDay': bill, 'dueDay': due, 'tx': [], 'rueck': False})
    ll = p.evaluate("""()=>{ const d=todayIso(), u=()=>crypto.randomUUID(), A=u(), B=u(), C=u();
      const file=(asOf, entries)=>JSON.stringify({totals:{}, lifepilot:{schema:'menu.food-costs.v1', as_of:asOf, period:{}, entries}});
      const e1={purchase_ref:A, kind:'planned', date:d, amount_minor:5200, currency:'CHF', budget_category:'lebensmittel', merchant:'Coop'};
      const e2={purchase_ref:B, kind:'actual', date:d, amount_minor:4785, currency:'CHF', budget_category:'lebensmittel', merchant:'Migros'};
      const n0=D.tx.length;
      const r1=lpImport(file('2027-01-10T10:00:00Z',[e1,e2])), r2=lpImport(file('2027-01-10T10:00:00Z',[e1,e2]));
      const bad=lpImport(file('2027-01-10T11:00:00Z',[{...e2,purchase_ref:u(),amount_minor:47.85},{...e2,purchase_ref:u(),kontostand:1},{...e2,purchase_ref:u(),date:'2027-02-30'},{...e2,purchase_ref:'x'}]));
      const older=lpImport(file('2027-01-09T10:00:00Z',[{...e2,amount_minor:9999}])), amtOld=D.lpCosts[B].amount_minor;
      const newer=lpImport(file('2027-01-11T10:00:00Z',[{...e2,amount_minor:4790}])), amtNew=D.lpCosts[B].amount_minor;
      const notMp=lpImport(JSON.stringify({hallo:1})), notJson=lpImport('kein json');
      D.tx.push({id:'bankL', d, acc:'pf', c:'lebensmittel', a:-23.4, n:'Bank'});
      lpImport(file('2027-01-12T10:00:00Z',[{purchase_ref:C, kind:'actual', date:d, amount_minor:2340, currency:'CHF', budget_category:'lebensmittel'}]));
      const m=lpMatch(D.lpCosts[C]).status;
      if($('#dlg').open) $('#dlg').close(); S.view='daten'; render(); const card=document.getElementById('lpcard')?.innerText||'';
      return {r1, r2, bad, older, amtOld, newer, amtNew, notMp:notMp.ok, notJson:notJson.ok, n:Object.keys(D.lpCosts).length, txAdded:D.tx.length-n0-1, m,
              card:/Datei von MenuPilot einlesen/.test(card) && /vorgemerkt, nicht gebucht/.test(card) && /mit Bankbuchung abgeglichen/.test(card)}; }""")
    check('Q1 Import legt Vormerkungen an, bucht nichts', ll['r1']['added'] == 2 and ll['txAdded'] == 0, ll)
    check('Q2 Gleiche Datei nochmals: keine Wirkung', ll['r2']['added'] == 0 and ll['r2']['same'] == 2, ll['r2'])
    check('Q3 Manipulierte Einträge (Gleitkomma, Finanzfeld, falsches Datum, falsche Referenz) werden verworfen', ll['bad']['invalid'] == 4 and ll['bad']['added'] == 0 and ll['n'] == 3, ll['bad'])
    check('Q4 Älterer Export überschreibt nicht, neuerer aktualisiert', ll['amtOld'] == 4785 and ll['amtNew'] == 4790, ll)
    check('Q5 Keine MenuPilot-Datei / kein JSON wird abgelehnt', not ll['notMp'] and not ll['notJson'], ll)
    check('Q6 Bank hat schon gebucht → abgeglichen', ll['m'] == 'matched_bank', ll['m'])
    check('Q7 Karte mit Import-Knopf sichtbar, auch ohne LifePilot-Server', ll['card'], ll)
    check('D6 Keine Programmfehler im ganzen Test', not errs, errs[:3])
    b.close()

print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
