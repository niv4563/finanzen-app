#!/usr/bin/env python3
"""Tests für 1.99.9: Sichtbarkeit – Menü deckend, alle Texte in allen Ansichten lesbar (Hell/Dunkel, PC/Handy). Nur erfundene Daten.
Aufruf: python3 tests/sichtbar_test.py www → Exit-Code 0 = alles in Ordnung
"""
import sys, threading, functools, http.server, socketserver, pathlib, datetime, re, json
from playwright.sync_api import sync_playwright
root = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'www').resolve()
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv = socketserver.TCPServer(('127.0.0.1',0), functools.partial(Q, directory=str(root))); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
views = sorted(set(re.findall(r'data-go="([a-z0-9]+)"', open(root/'app.js').read())))
JS = r"""(where)=>{
 const parse=c=>{ const m=c.match(/rgba?\(([^)]+)\)/); if(!m) return null; const a=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return {r:a[0],g:a[1],b:a[2],a:a.length>3?a[3]:1}; };
 const lum=c=>{ const f=v=>{v/=255; return v<=0.03928?v/12.92:Math.pow((v+0.055)/1.055,2.4)}; return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b); };
 const blend=(top,bot)=>({r:top.r*top.a+bot.r*(1-top.a), g:top.g*top.a+bot.g*(1-top.a), b:top.b*top.a+bot.b*(1-top.a), a:1});
 const bgOf=el=>{ const st=[]; let e=el; while(e && e.nodeType===1){ const cs=getComputedStyle(e); if(cs.backgroundImage!=='none' && !/gradient/.test(cs.backgroundImage)) return null; const c=parse(cs.backgroundColor); if(c && c.a>0) st.push(c); if(c && c.a>=0.99) break; e=e.parentElement; }
   let bg={r:255,g:255,b:255,a:1}; const body=parse(getComputedStyle(document.body).backgroundColor); if(body&&body.a>0) bg=body; for(let i=st.length-1;i>=0;i--) bg=blend(st[i],bg); return bg; };
 const out=[]; const seen=new Set();
 const W=innerWidth,H=innerHeight;
 for(const el of document.querySelectorAll('body *')){ if(!el.childNodes.length) continue; const txt=[...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent.trim()).join(' ').trim(); if(!txt) continue;
   const r=el.getBoundingClientRect(); if(r.width<2||r.height<2||r.bottom<0||r.top>H*3) continue; const cs=getComputedStyle(el); if(cs.visibility==='hidden'||+cs.opacity<0.1||el.disabled||el.closest('[disabled]')) continue;
   let op=1, e=el; while(e){ op*=+getComputedStyle(e).opacity; e=e.parentElement; } if(op<0.1) continue;
   const fg=parse(cs.color); const bg=bgOf(el); if(!fg||!bg) continue; const f=blend({...fg,a:fg.a*op},bg);
   const L1=lum(f),L2=lum(bg), cr=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05); const big=parseFloat(cs.fontSize)>=18.5||(parseFloat(cs.fontSize)>=14&&+cs.fontWeight>=700); const need=big?3:4.5;
   if(cr<need){ const k=txt.slice(0,40)+'|'+Math.round(cr*10); if(seen.has(k)) continue; seen.add(k); out.push({t:txt.slice(0,50), cr:Math.round(cr*100)/100, need, fs:cs.fontSize, cls:(el.className&&el.className.baseVal===undefined?el.className:'').toString().slice(0,40), tag:el.tagName}); } }
 // durchsichtige feste Ebenen (Menü, Dialoge, Blätter)
 const trans=[]; for(const el of document.querySelectorAll('nav, dialog[open], .psheet, .sheet, .menu, .pop, .dropdown, #toast, .toast')){ const cs=getComputedStyle(el); const r=el.getBoundingClientRect(); if(r.width<10||cs.display==='none'||cs.visibility==='hidden') continue; if((cs.position==='fixed'||el.tagName==='DIALOG') ){ const c=parse(cs.backgroundColor); if(!c||c.a<0.95) trans.push((el.id||el.tagName)+'.'+String(el.className).slice(0,30)+' bg='+cs.backgroundColor); } }
 return {low:out.slice(0,40), nlow:out.length, trans};
}"""

fails = []; passed = 0
def check(name, cond, detail=''):
    global passed
    if cond: passed += 1; print('  ok  ', name)
    else: fails.append(name); print('FEHLER', name, str(detail)[:400])
with sync_playwright() as pw:
  b = pw.chromium.launch()
  for scheme in ['light','dark']:
   for (w,h,tag) in [(1280,860,'PC'),(390,844,'Handy')]:
    ctx = b.new_context(viewport={'width':w,'height':h}, service_workers='block', color_scheme=scheme)
    ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{port}') else r.abort())
    p = ctx.new_page(); errs = []; p.on('pageerror', lambda e: errs.append(str(e)))
    p.clock.install(time=datetime.datetime(2026,12,15,10,0,0)); p.goto(f'http://127.0.0.1:{port}/index.html'); p.wait_for_timeout(1200)
    p.evaluate("""()=>{ D=blank(); D.tx.push({id:'a',d:'2026-12-10',c:'_offen',a:12,sa:-12,n:'Testladen',imp:true,src:'bank',bacc:'pf',acc:'pf'},{id:'b',d:'2026-12-11',c:D.cats[0].id,a:30,n:'Testmarkt'}); calc(); render(); if($('#dlg').open) $('#dlg').close(); }""")
    low = {}
    for v in views + ['_drawer','_dialog']:
      if v=='_drawer': p.evaluate("()=>{ S.view='start'; render(); drawer(true); }")
      elif v=='_dialog': p.evaluate("()=>{ drawer(false); txDialog(null); }")
      else: p.evaluate("(v)=>{ S.view=v; render(); scrollTo(0,0); }", v)
      p.wait_for_timeout(600); r = p.evaluate(JS, v)
      if r['nlow'] or r['trans']: low[v] = [x['t'] + ' (' + str(x['cr']) + ')' for x in r['low'][:3]] + r['trans']
    p.evaluate("()=>{ S.view='budget'; render(); drawer(true); }"); p.wait_for_timeout(300)
    bg = p.evaluate("()=>getComputedStyle(document.querySelector('nav.side')).backgroundColor")
    check(f'S1 {tag} {scheme}: Menü links deckend (nicht durchsichtig)', bg not in ('rgba(0, 0, 0, 0)', 'transparent') and not bg.startswith('rgba') , bg)
    check(f'S2 {tag} {scheme}: alle Texte in {len(views)} Ansichten, Menü und Dialog gut lesbar', not low, low)
    check(f'S3 {tag} {scheme}: keine JavaScript-Fehler', not errs, errs[:2])
    ctx.close()
  b.close()
print(f'\n{passed} bestanden, {len(fails)} fehlgeschlagen')
sys.exit(1 if fails else 0)
