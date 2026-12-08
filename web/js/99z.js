/* =====================================================================
   99z. SEITENAUFBAU ABSICHERN (1.79.2)
   Wirft der Aufbau einer Seite einen Fehler, bleibt die Fläche nicht leer: Der Startschutz (00guard)
   zeigt die Meldung mit «Nochmals versuchen» und «Zur Startseite». Muss als letztes Skript laufen,
   damit alle früheren Erweiterungen von render() mit abgesichert sind.
   ===================================================================== */
render = (prev => function(){
  try{ return prev.apply(this, arguments); }
  catch(e){
    console.error(e);
    try{ window.__guardRec && window.__guardRec('Seite «' + (S && S.view) + '»: ' + (e && (e.stack || e.message) || e)); }catch(x){}
    try{ window.__guardShow && window.__guardShow(true); }catch(x){}
  }
})(render);
