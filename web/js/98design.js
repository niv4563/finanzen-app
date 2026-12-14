/* ---------- Design 2.0 «ruhig & edel» (1.99.3) – Teil im Programm ----------
   Diagrammfarben: geprüfte Palette (Farbsehschwäche-sicher, Nachbarfarben gut unterscheidbar),
   etwas gedeckter als bisher; im dunklen Modus die passenden Stufen. Statusleiste hell. */
var DESIGN_COL = {light:['#2F6DB5','#C9632F','#1E9A72','#C8960F','#C9709A','#3A7D2C','#6656C4','#C04A48'],
  dark:['#3987e5','#d95926','#199e70','#c98500','#d55181','#0ca30c','#9085e9','#e66767']};
(() => { try{ const dark = matchMedia('(prefers-color-scheme: dark)').matches; CAT_COL.splice(0, CAT_COL.length, ...DESIGN_COL[dark ? 'dark' : 'light']);
  const m = document.querySelector('meta[name="theme-color"]'); if(m) m.content = dark ? '#181E22' : '#FFFFFF'; }catch(e){ console.warn(e); } })();
// Gruppenfarben überall gleich (vorher: Fixe Ausgaben grün im Budget-Balken, aber blau bei «Fixkosten»)
(() => { try{ const map = {fix:'var(--fix)', pers:'var(--frei)', spar:'var(--spar)', ein:'var(--gold)', konto:'var(--muted)'};
  for(const arr of [typeof BD_SEC !== 'undefined' && BD_SEC, typeof GRP_DEF !== 'undefined' && GRP_DEF, typeof BF_G !== 'undefined' && BF_G]) if(arr) for(const g of arr) if(map[g.k]) g.c = map[g.k];
  if(typeof GRP_COL !== 'undefined') GRP_COL.splice(0, 4, 'var(--fix)', 'var(--frei)', 'var(--spar)', 'var(--gold)');
}catch(e){ console.warn(e); } })();
// Gruppenfarben auch für Listen, die erst später (99er-Dateien) definiert werden: beim Zeichnen nachziehen
render = (prev => function(){ try{ if(typeof BD_SEC !== 'undefined' && !BD_SEC._d){ const map = {fix:'var(--fix)', pers:'var(--frei)', spar:'var(--spar)', ein:'var(--gold)', konto:'var(--muted)'};
  for(const arr of [BD_SEC, typeof GRP_DEF !== 'undefined' && GRP_DEF, typeof BF_G !== 'undefined' && BF_G]) if(arr) for(const g of arr) if(map[g.k]) g.c = map[g.k]; BD_SEC._d = 1; } }catch(e){}
  return prev.apply(this, arguments); })(render);
