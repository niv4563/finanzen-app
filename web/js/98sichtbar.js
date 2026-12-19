/* ---------- Sichtbarkeit sichern (1.99.9) ----------
   Viele ältere Teile setzen feste Farben (z. B. weisse Schrift auf einer Akzentfarbe). Im dunklen Modus sind
   Akzentfarben hell – dann wird weisse Schrift unlesbar. Nach jedem Zeichnen prüft die App deshalb sichtbare Texte:
   Ist der Kontrast zum tatsächlichen Hintergrund zu schwach (unter 4.5 : 1, grosse Schrift 3 : 1), wird die
   Schriftfarbe schrittweise Richtung Schwarz oder Weiss verschoben, bis sie gut lesbar ist. Farbton bleibt erhalten. */
var VIS = {busy:false, t:null, n:0};
function visParse(c){ const m = /rgba?\(([^)]+)\)/.exec(c || ''); if(!m) return null; const a = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return {r:a[0], g:a[1], b:a[2], a:a.length > 3 ? a[3] : 1}; }
function visLum(c){ const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); }
var visCr = (a, b) => { const x = visLum(a), y = visLum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
var visMix = (a, b, t) => ({r:a.r + (b.r - a.r) * t, g:a.g + (b.g - a.g) * t, b:a.b + (b.b - a.b) * t, a:1});
var visOver = (top, bot) => ({r:top.r * top.a + bot.r * (1 - top.a), g:top.g * top.a + bot.g * (1 - top.a), b:top.b * top.a + bot.b * (1 - top.a), a:1});
function visBg(el){ const st = []; let e = el;
  while(e && e.nodeType === 1){ const cs = getComputedStyle(e); if(cs.backgroundImage !== 'none' && !/gradient/.test(cs.backgroundImage)) return null;
    const c = visParse(cs.backgroundColor); if(c && c.a > 0) st.push(c); if(c && c.a >= 0.99) break; e = e.parentElement; }
  let bg = visParse(getComputedStyle(document.documentElement).backgroundColor) || {r:255, g:255, b:255, a:1}; if(bg.a < 1) bg = {r:255, g:255, b:255, a:1};
  for(let i = st.length - 1; i >= 0; i--) bg = visOver(st[i], bg); return bg; }
function visFix(root){
  let n = 0; const H = innerHeight * 4;
  for(const el of (root || document.body).querySelectorAll('*')){
    if(el.dataset.vis === '1' || el.closest('svg,canvas,.novis')) continue;
    let own = false; for(const k of el.childNodes) if(k.nodeType === 3 && k.textContent.trim()){ own = true; break; } if(!own) continue;
    const r = el.getBoundingClientRect(); if(r.width < 1 || r.height < 1 || r.top > H) continue;
    const cs = getComputedStyle(el); if(cs.visibility === 'hidden' || el.disabled || el.closest('[disabled]')) continue;
    let op = 1; for(let e = el; e && e.nodeType === 1; e = e.parentElement) op *= +getComputedStyle(e).opacity; if(op < 0.2) continue;
    const fg = visParse(cs.color), bg = visBg(el); if(!fg || !bg) continue;
    const f = visOver({...fg, a:fg.a * op}, bg), need = (parseFloat(cs.fontSize) >= 18.5 || (parseFloat(cs.fontSize) >= 14 && +cs.fontWeight >= 700)) ? 3 : 4.5;
    if(visCr(f, bg) >= need) continue;
    const toward = visLum(bg) > 0.18 ? {r:16, g:22, b:26} : {r:255, g:255, b:255}; let best = null;
    // gewünschte sichtbare Farbe suchen, dann die Abschwächung (Deckkraft) herausrechnen
    const wrongSide = visLum(bg) > 0.18 ? visLum(f) > visLum(bg) : visLum(f) < visLum(bg);   // z. B. weiss auf hellem Grün → ganz umkehren
    if(wrongSide) best = toward; else for(let t = 0.15; t <= 1.001; t += 0.15){ const c = visMix(f, toward, Math.min(1, t)); if(visCr(c, bg) >= need){ best = c; break; } }
    if(!best) best = toward;
    if(op < 0.999){ const k = c => Math.max(0, Math.min(255, (c - (1 - op) * 0))); const raw = {r:(best.r - bg.r * (1 - op)) / op, g:(best.g - bg.g * (1 - op)) / op, b:(best.b - bg.b * (1 - op)) / op};
      best = {r:k(raw.r), g:k(raw.g), b:k(raw.b)}; }
    el.style.setProperty('color', `rgb(${Math.round(best.r)},${Math.round(best.g)},${Math.round(best.b)})`, 'important'); el.dataset.vis = '1'; n++; }
  // Bedienfelder ohne Namen (für Bildschirmleser): Platzhalter oder Spalten-/Zeilenkopf übernehmen
  for(const el of (root || document.body).querySelectorAll('input:not([type=hidden]):not([aria-label]),select:not([aria-label]),button:not([aria-label])')){
    if(el.title || el.closest('label') || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]'))) continue;
    if(el.tagName === 'BUTTON' && el.textContent.trim()) continue;
    let name = el.placeholder || '';
    if(!name){ const td = el.closest('td'), tr = el.closest('tr'); if(td && tr){ const th = td.closest('table')?.querySelector('thead tr')?.children[td.cellIndex]; name = [(tr.cells[0]?.textContent || '').trim(), (th?.textContent || '').trim()].filter(Boolean).join(' – '); } }
    if(!name && el.tagName === 'BUTTON') name = ({edittx:'Bearbeiten', del:'Löschen', close:'Schliessen', drawer:'Menü', prev:'Zurück', next:'Weiter'})[el.dataset.act] || '';
    if(name) el.setAttribute('aria-label', name.slice(0, 80)); }
  VIS.n += n; return n;
}
function visSoon(){ clearTimeout(VIS.t); VIS.t = setTimeout(() => { if(VIS.busy) return; VIS.busy = true;
  try{ const run = () => { try{ visFix(document.body); }catch(e){ console.warn(e); } VIS.busy = false; }; (window.requestIdleCallback || setTimeout)(run, {timeout:400}); }catch(e){ VIS.busy = false; } }, 60); }
render = (prev => function(){ const r = prev.apply(this, arguments); visSoon(); return r; })(render);
// Auch Teile, die ohne «render» neu gezeichnet werden (Unterreiter, Dialoge, nachgeladene Karten)
try{ new MutationObserver(ms => { if(ms.some(m => m.addedNodes.length)) visSoon(); }).observe(document.body, {childList:true, subtree:true}); }catch(e){}
if(typeof dialog === 'function') dialog = (prev => function(){ const r = prev.apply(this, arguments); visSoon(); return r; })(dialog);
// Wechsel Hell/Dunkel: frühere Anpassungen verwerfen und neu prüfen
try{ matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { document.querySelectorAll('[data-vis="1"]').forEach(e => { e.style.removeProperty('color'); delete e.dataset.vis; }); visSoon(); }); }catch(e){}
