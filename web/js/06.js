});
window.addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); window._installEvt=e; if(D && S.view==='daten' && !S.locked) render(); });
window.addEventListener('appinstalled', ()=>{ window._installEvt=null; try{ toastMsg('Als Windows-App installiert – im Startmenü unter «Finanzen»'); if(D && S.view==='daten') render(); }catch(e){} });
if(!NATIVE && 'serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(()=>{});

// «Jetzt installieren» (Windows-App): Angebot des Browsers zeigen; nach Annahme Knopf ausblenden
document.addEventListener('click', e=>{ const a = e.target.closest('[data-act="install"]'); if(!a) return; e.stopPropagation(); e.preventDefault();
  const ev = window._installEvt; if(!ev) return; ev.prompt(); ev.userChoice?.then(c=>{ if(c?.outcome==='accepted'){ window._installEvt = null; if(D) render(); } }).catch(()=>{}); }, true);
