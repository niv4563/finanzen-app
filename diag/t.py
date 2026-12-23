import tempfile, http.server, socketserver, threading
from playwright.sync_api import sync_playwright
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(s): s.send_response(200); s.send_header('Content-Type','text/html'); s.end_headers(); s.wfile.write(b'<p>x')
    def log_message(s,*a): pass
srv=socketserver.TCPServer(('127.0.0.1',0),H); threading.Thread(target=srv.serve_forever,daemon=True).start(); U=f'http://127.0.0.1:{srv.server_address[1]}/'
JS='''window.kv=(m,v)=>new Promise((ok,no)=>{ const r=indexedDB.open('o',1); r.onupgradeneeded=()=>r.result.createObjectStore('kv'); r.onsuccess=()=>{ const t=r.result.transaction('kv','readwrite'), s=t.objectStore('kv'), q=m==='get'?s.get('d'):s.put(v,'d'); t.oncomplete=()=>{ const x=q.result; r.result.close(); ok(x); }; t.onerror=t.onabort=()=>no(t.error||q.error); }; });1'''
S=[('ablegen',"async()=>{ const r=await navigator.storage.getDirectory(); const d=await r.getDirectoryHandle('s',{create:true}); const f=await d.getFileHandle('a',{create:true}); const w=await f.createWritable(); await w.write('x'); await w.close(); await kv('put',d); return 1; }"),('NEU',None),
('holen',"async()=>{ window.d=await kv('get'); return d.name; }"),('fragen',"async()=>d.queryPermission({mode:'readwrite'})"),('liste',"async()=>{ let n=0; for await(const k of d.keys()) n++; return n; }"),('schreiben',"async()=>{ const f=await d.getFileHandle('b',{create:true}); const w=await f.createWritable(); await w.write('y'); await w.close(); return (await f.getFile()).size; }")]
def lauf(name,machen):
    print('==',name,flush=True)
    with sync_playwright() as pw:
        for ohne in ('','fragen'):
            c,zu=machen(pw)
            try:
                p=c.new_page(); p.goto(U); p.evaluate(JS)
                for n,j in S:
                    if n==ohne and ohne: continue
                    if n=='NEU': p.reload(); p.evaluate(JS); continue
                    try: print('  ',ohne and 'ohne fragen' or 'alles',n,p.evaluate(j),flush=True)
                    except Exception as e: print('  ',ohne and 'ohne fragen' or 'alles',n,'ABSTURZ/FEHLER',str(e).split('\n')[0][:140],flush=True); break
            finally:
                try: zu()
                except Exception: pass
def privat(pw): b=pw.chromium.launch(channel='chromium'); return b.new_context(),b.close
def normal(pw): c=pw.chromium.launch_persistent_context(tempfile.mkdtemp(),channel='chromium'); return c,c.close
def chrome(pw): c=pw.chromium.launch_persistent_context(tempfile.mkdtemp(),channel='chrome'); return c,c.close
for n,f in (('Testfenster (privat)',privat),('normales Profil',normal),('Google Chrome, normales Profil',chrome)):
    try: lauf(n,f)
    except Exception as e: print('nicht moeglich:',str(e)[:200])
