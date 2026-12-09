/* =====================================================================
   99zzzzzzzzz. VERSION 1.89.0 – NUR DEUTSCHE BEGRIFFE
   • Weitere englische Wörter in der Oberfläche werden ersetzt (z. B. Cashflow, Streaming, Shopping,
     Fast-Food, Wellness, Software, Cockpit, Take-away, offline).
   • Auch Hinweistexte beim Darüberfahren, Platzhalter in Eingabefeldern, Diagramm-Beschriftungen und
     Bildschirmleser-Texte werden übersetzt – nicht nur sichtbarer Text.
   • Kategorienamen, die Wallet englisch liefert, erscheinen deutsch, auch wenn sie bei älteren
     Daten noch englisch gespeichert sind (z. B. «Shopping» → «Einkaufen»).
   ===================================================================== */
DE_WORDS.push(
  [/Cashflow-Vergleich/g, 'Vergleich Geldfluss'], [/\bCashflows?\b/g, 'Geldfluss'],
  [/Abos & Streaming/g, 'Abos (Musik, Filme, Zeitung)'], [/TV, Streaming/g, 'Fernsehen, Filme & Musik'], [/Streaming-Dienste/g, 'Film- und Musikdienste'], [/\bStreaming\b/g, 'Filme & Musik'],
  [/Restaurant, Fast-Food/g, 'Restaurant, Imbiss'], [/\bFast-Food\b/g, 'Imbiss'], [/\bTake-away\b/gi, 'zum Mitnehmen'],
  [/\bShopping\b/g, 'Einkaufen'], [/Wellness, Schönheit/g, 'Wohlbefinden, Schönheit'], [/\bWellness\b/g, 'Wohlbefinden'],
  [/Software, Apps, Spiele/g, 'Programme, Apps, Spiele'], [/\bSoftware\b/g, 'Programme'], [/Kommunikation, PC/g, 'Kommunikation, Computer'],
  [/Velo-\/E-Bike-Service/g, 'Velo-/E-Bike-Wartung'], [/\bService\b/g, 'Wartung'],
  [/Cockpit & Stufen/g, 'Übersicht & Stufen'], [/Cockpit mit/g, 'Übersicht mit'], [/\bCockpit\b/g, 'Übersicht'],
  [/Nutze den Check oben/g, 'Nutze die Prüfung oben'], [/\bCheck\b/g, 'Prüfung'],
  [/Kein Kurs \(offline\?\)/g, 'Kein Kurs (keine Internetverbindung?)'], [/\boffline\b/g, 'ohne Internetverbindung'], [/\bOffline\b/g, 'Ohne Internetverbindung'],
  [/Daten & Backup/g, 'Daten & Sicherung'], [/Backup-Passwort/g, 'Sicherungs-Passwort'], [/Sicherung-Passwort/g, 'Sicherungs-Passwort'],
  [/\bFood & Drinks?\b/g, 'Essen & Trinken'], [/\bGroceries\b/g, 'Lebensmittel'], [/\bHealth and beauty\b/gi, 'Gesundheit und Schönheit'],
  [/\bLife & Entertainment\b/gi, 'Leben & Unterhaltung'], [/\bFinancial expenses\b/gi, 'Finanzausgaben'], [/\bTransportation\b/g, 'Transport'], [/\bHousing\b/g, 'Wohnen'],
  [/\bIncome\b/g, 'Einkommen'], [/\bOthers?\b/g, 'Sonstiges'], [/\bInvestments\b/g, 'Investitionen'], [/\bVehicle\b/g, 'Fahrzeug'], [/\bCommunication, PC\b/g, 'Kommunikation, Computer'],
);
// Englische Kategorienamen aus älteren Wallet-Daten: Anzeige über die bestehende Übersetzung
(function(){ try{ for(const [en, de] of Object.entries(DE_CAT)){ if(!en || en===de.toLowerCase() || en.length < 4) continue;
  const re = new RegExp('(^|[^A-Za-zÄÖÜäöü])' + en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?=$|[^A-Za-zÄÖÜäöü])', 'gi');
  DE_WORDS.push([re, (m, p) => p + de]); } }catch(e){ console.warn(e); } })();
// GitHub-Abgleich: die Knopfnamen auf GitHub sind englisch und bleiben so, damit man sie findet
var DE_KEEP = /Developer settings|Personal access tokens|Fine-grained tokens|Generate new token|Only select repositories|Contents|Read and write|Repository access|web\.budgetbakers\.com|github\.io|Premium/;
deWords = function(root){
  if(!root || !root.nodeType) return;
  const skip = el => !el || el.closest('script,style,textarea,input[type="text"],[contenteditable="true"],.nodeutsch');
  if(!deWords.q || deWords.n !== DE_WORDS.length){ deWords.q = new RegExp(DE_WORDS.map(([r])=>'(?:'+r.source+')').join('|'), 'i'); deWords.n = DE_WORDS.length; }
  const fix = v => { if(!v || !deWords.q.test(v) || DE_KEEP.test(v)) return v; let o = v; for(const [a,b] of DE_WORDS){ a.lastIndex = 0; o = o.replace(a, b); } return o; };
  const any = v => /[A-Za-z]{3}/.test(v);
  const texts = [];
  if(root.nodeType === 3){ if(!skip(root.parentElement)) texts.push(root); }
  else { const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => skip(n.parentElement) ? NodeFilter.FILTER_REJECT : any(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_SKIP}); while(tw.nextNode()) texts.push(tw.currentNode); }
  for(const n of texts){ const v = fix(n.nodeValue); if(v !== n.nodeValue) n.nodeValue = v; }
  if(root.nodeType === 1){ const els = [root, ...root.querySelectorAll('[title],[placeholder],[aria-label],[data-tip],[data-label]')];
    for(const el of els) for(const at of ['title','placeholder','aria-label','data-tip','data-label']){ const v = el.getAttribute?.(at); if(v && any(v)){ const w = fix(v); if(w !== v) el.setAttribute(at, w); } } }
};
setTimeout(()=>deWords(document.body), 0);
