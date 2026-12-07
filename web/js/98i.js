/* =====================================================================
   98i. STEUERN SCHÄTZEN (1.79)
   Neue Seite «Steuern» (Menü › Geld planen): schätzt Bundessteuer, Kantonssteuer, Gemeindesteuer
   und Kirchensteuer aus Einkommen, Abzügen, Wohnort, Zivilstand, Kindern und Konfession.
   • Grundlage: Tarife und Abzüge der direkten Bundessteuer 2026 (ESTV), Einkommenssteuertarif
     Kanton Aargau (§ 43 StG, geprüft am Beispiel des Kantons: Fr. 505'000 → 49'792 / 45'036),
     Steuerfüsse 2026 aller Aargauer Gemeinden (Kantonales Steueramt, Kanton 103 %).
   • Vorschläge aus den eigenen Daten (Budget-Einkommen, Säule 3a, Arbeitsweg, Weiterbildung,
     Spenden, Krankheitskosten, Kontostände) – jedes Feld lässt sich überschreiben.
   • Alles wird nur auf dem Gerät gerechnet. Keine Steuerberatung, keine Abfrage im Internet.
   ===================================================================== */
var TAX_YEAR = 2026;
var TAX = {
  dbst: {
    single: [[0,0,0],[15200,0,0.77],[33200,138.60,0.88],[43500,229.20,2.64],[58000,612,2.97],[76200,1152.50,5.94],[82100,1502.95,6.60],[108900,3271.75,8.80],[141500,6140.55,11],[185100,10936.55,13.20],[794000,91310,11.50]],
    married: [[0,0,0],[29700,0,1],[53400,237,2],[61300,395,3],[79100,929,4],[94900,1561,5],[108700,2251,6],[120600,2965,7],[130500,3658,8],[138400,4290,9],[144300,4821,10],[148300,5221,11],[150400,5452,12],[152400,5692,13],[941400,108261,11.50]],
    child: 263, fahrMax: 3300, verpf: 3200, bkMin: 2000, bkMax: 4000, nebMin: 800, nebMax: 2400, wbMax: 13000,
    vers: {s: 1800, sOhne: 2700, m: 3700, mOhne: 5550, kind: 700}, zweiMin: 8600, zweiMax: 14100,
    kindAbz: 6800, verhAbz: 2800, betrMax: 25800
  },
  ag: {
    bands: [[4300,0],[3800,1],[3900,2],[4200,3],[4300,4],[5200,5],[7400,6],[8600,7],[9600,8],[11800,8.5],[11700,9],[35300,9.5],[66300,10],[176300,10.5],[Infinity,11]],
    fuss: 103, fahrMax: 7000, verpf: 3200, bkMin: 2000, bkMax: 4000, nebMin: 800, nebMax: 2400, wbMax: 18000,
    vers: {s: 3800, m: 7600}, zweit: 600, kind: [9300, 10300, 12400], betrMax: 25000,
    klein: [[15000,12000],[20000,7500],[25000,3000],[30000,2000],[35000,1000]],
    vFrei: {s: 130000, m: 260000, kind: 16000}, vBands: [[107000,0.7],[107000,1.0],[107000,1.2],[107000,1.4],[Infinity,1.6]]
  }
};
// Gemeinde;Steuerfuss;ev.-ref.;röm.-kath.;christ-kath. (Verzeichnis 2026, Kantonales Steueramt Aargau)
var TAX_GEM = `Aarau;96;15;19;25|Aarburg;116;25;19;25|Abtwil (AG);113;17;20;25|Ammerswil (AG);127;18;19;25|Aristau;104;17;23;25|Arni (AG);83;14;13;20|Auenstein;93;20;19;23|Auw;103;17;19;25|Baden;89;18;19;20|Beinwil (Freiamt);98;17;26;25|Beinwil am See;99;18;17;25|Bellikon;89;20;18;20|Bergdietikon;84;17;17;20|Berikon;89;20;17;20|Besenbüren;113;17;27;25|Bettwil;102;16;22;25|Biberstein;99;15;19;25|Birmenstorf (AG);98;21;20;20|Birr;117;19;20;20|Birrhard;109;19;20;20|Birrwil;95;21;17;25|Boniswil;105;17;19;25|Boswil;101;17;20;25|Bottenwil;119;17;19;25|Böttstein;107;24;21;20|Bözberg;96;20;20;20|Böztal;114;23;25;22|Bremgarten (AG);104;20;23;20|Brittnau;114;21;18;25|Brugg (AG);97;16;20;20|Brunegg;105;19;19;25|Buchs (AG);118;20;19;25|Bünzen;110;17;27;25|Büttikon (AG);104;18;18;25|Buttwil;102;17;21;25|Densbüren;117;23;19;25|Dietwil;104;17;23;25|Dintikon;98;18;18;23|Dottikon;92;18;20;25|Döttingen;102;24;21;20|Dürrenäsch;118;23;19;25|Eggenwil;106;20;18;20|Egliswil;105;17;19;25|Ehrendingen;113;18;19;20|Eiken;111;20;15;22|Endingen;111;19;24;20|Ennetbaden;92;18;19;20|Erlinsbach (AG);89;20;19;25|Fahrwangen;118;16;15;25|Fischbach-Göslikon;109;20;23;20|Fisibach;115;16;22;20|Fislisbach;109;20;19;20|Freienwil;114;18;21;20|Frick;102;20;22;22|Full-Reuenthal;122;22;21;20|Gansingen;120;23;24;22|Gebenstorf;105;21;20;20|Geltwil;50;17;21;25|Gipf-Oberfrick;97;20;22;22|Gontenschwil;117;21;17;25|Gränichen;111;20;19;25|Habsburg;82;18;20;20|Hägglingen;114;18;20;25|Hallwil;126;17;19;25|Hausen (AG);110;18;20;20|Hellikon;120;22;22;28|Hendschiken;125;17;19;25|Herznach-Ueken;110;20;20;22|Hirschthal;100;17;19;25|Holderbank (AG);106;18;19;25|Holziken;106;17;19;25|Hunzenschwil;102;19;19;25|Islisberg;98;14;13;20|Jonen;83;14;19;20|Kaiseraugst;50;16;18;25|Kaisten;102;23;24;22|Kallern;97;17;20;25|Killwangen;105;21;20;20|Kirchleerau;123;23;19;25|Klingnau;114;24;21;20|Koblenz;118;22;25;20|Kölliken;119;21;19;25|Künten;104;20;18;20|Küttigen;105;15;19;25|Laufenburg;108;23;24;22|Leibstadt;102;22;20;20|Leimbach (AG);122;19;17;25|Lengnau (AG);103;19;21;20|Lenzburg;105;17;19;25|Leuggern;107;23;21;20|Leutwil;121;23;19;25|Lupfig;110;19;20;20|Magden;95;16;18;20|Mägenwil;113;20;22;20|Mandach;117;23;21;22|Meisterschwanden;60;16;15;25|Mellikon;127;23;25;20|Mellingen;110;20;21;20|Menziken;118;19;17;25|Merenschwand;96;17;18;25|Mettauertal;109;23;24;22|Möhlin;112;18;20;22|Mönthal;115;20;20;20|Moosleerau;123;23;19;25|Möriken-Wildegg;94;18;19;25|Muhen;112;21;19;25|Mühlau;117;17;22;25|Mülligen;109;18;20;20|Mumpf;116;16;20;26|Münchwilen (AG);113;16;15;22|Murgenthal;118;23;19;25|Muri (AG);106;17;21;25|Neuenhof;112;18;20;20|Niederlenz;117;20;19;25|Niederrohrdorf;97;20;18;20|Niederwil (AG);103;20;19;20|Oberentfelden;113;19;19;25|Oberhof;126;20;24;22|Oberkulm;119;19;17;25|Oberlunkhofen;74;14;13;20|Obermumpf;122;16;24;26|Oberrohrdorf;85;20;18;20|Oberrüti;119;17;21;25|Obersiggenthal;110;18;19;20|Oberwil-Lieli;48;20;15;20|Oeschgen;114;20;25;22|Oftringen;113;22;19;25|Olsberg;92;16;18;20|Othmarsingen;102;17;19;25|Reinach (AG);115;19;17;25|Reitnau;122;23;19;25|Remetschwil;92;20;18;20|Remigen;98;16;20;20|Rheinfelden;90;16;18;25|Riniken;122;19;20;20|Rothrist;110;18;19;25|Rottenschwil;99;14;13;25|Rudolfstetten-Friedlisberg;99;20;17;20|Rüfenach (AG);123;16;20;20|Rupperswil;99;20;19;25|Safenwil;115;21;18;25|Sarmenstorf;105;16;23;25|Schafisheim;99;20;19;25|Schinznach;110;19;20;20|Schlossrued;120;25;19;25|Schmiedrued;120;25;19;25|Schneisingen;115;9;20;20|Schöftland;103;17;19;25|Schupfart;110;20;22;26|Schwaderloch;123;23;25;22|Seengen;72;17;15;25|Seon;108;19;19;25|Siglistorf;121;9;20;20|Sins;98;17;20;25|Sisseln (AG);80;16;15;22|Spreitenbach;100;21;19;20|Staffelbach;119;17;19;25|Staufen;87;20;19;25|Stein (AG);88;16;16;22|Stetten (AG);105;20;18;20|Strengelbach;103;18;18;25|Suhr;112;19;19;25|Tägerig;125;20;23;20|Tegerfelden;107;19;24;20|Teufenthal (AG);122;19;17;25|Thalheim (AG);109;22;20;20|Uerkheim;123;21;19;25|Uezwil;106;18;23;25|Unterentfelden;113;22;19;25|Unterkulm;115;19;17;25|Unterlunkhofen;74;14;13;20|Untersiggenthal;105;18;19;20|Veltheim (AG);105;19;20;20|Villigen;87;16;20;20|Villmergen;102;18;18;25|Vordemwald;118;18;18;25|Wallbach;95;16;21;26|Waltenschwil;106;18;20;25|Wegenstetten;118;22;22;28|Wettingen;95;18;19;20|Widen;75;20;18;20|Wiliberg;109;23;19;25|Windisch;115;18;20;20|Wittnau;119;20;24;22|Wohlen (AG);116;18;17;25|Wohlenschwil;116;20;22;20|Wölflinswil;125;20;24;22|Würenlingen;100;16;20;20|Würenlos;97;17;16;20|Zeihen;114;23;25;22|Zeiningen;112;22;19;28|Zetzwil;118;21;17;25|Zofingen;99;18;18;25|Zufikon;79;20;20;20|Zurzach;115;23;25;20|Zuzgen;115;22;25;28`
  .split('|').map(s => { const [n, f, r, k, c] = s.split(';'); return {n, f:+f, r:+r, k:+k, c:+c}; });
var TAX_KONF = [['keine','keine / andere'],['r','evangelisch-reformiert'],['k','römisch-katholisch'],['c','christkatholisch']];
var TAX_ZIV = [['ledig','ledig, geschieden oder verwitwet'],['verh','verheiratet / eingetragene Partnerschaft'],['allein','alleinerziehend (Kinder im Haushalt)']];
TITLES.steuern = 'Steuern';
(() => { const s = NAV4.find(x=>x[0]==='Geld planen'); if(s && !s[1].some(i=>i[0]==='steuern')){ const i = s[1].findIndex(x=>x[0]==='plan'); s[1].splice(i>=0 ? i+1 : 0, 0, ['steuern', ICON.bill, 'Steuern']); }
  if(TABS[0] && !TABS[0][3].includes('steuern')) TABS[0][3].push('steuern'); })();

var TX = () => (D.settings.tax ??= {});
var txClamp = (v, a, b) => Math.max(a, Math.min(b, v));
var txFloor100 = v => Math.max(0, Math.floor(v/100)*100);

/* ---------- Vorschläge aus den eigenen Daten ---------- */
function taxAuto(){
  const y = TAX_YEAR, ms = Array.from({length:12}, (_,i) => y + '-' + String(i+1).padStart(2,'0'));
  let lohn = ms.reduce((s,m) => s + (C.m?.[m]?.incPlan || 0), 0), lohnSrc = 'Einkommen im Budget ' + y;
  if(lohn < 1000){ const last = Array.from({length:12}, (_,i) => ymAdd(TODAY, -1-i)); lohn = last.reduce((s,m) => s + Math.max(0, C.ist?._inc?.[m] || 0), 0); lohnSrc = 'erhaltenes Einkommen der letzten 12 Monate'; }
  let A = {}; try{ A = abzYear(y); }catch(e){}
  let verm = 0; try{ verm = D.accounts.filter(a => !a.archived && accGrp(a) !== 'vorsorge').reduce((s,a) => { const v = toChf(accBal(a), accCur(a)); return s + (v || 0); }, 0); }catch(e){}
  return { lohn: Math.round(lohn/100)*100, lohnSrc, p3a: Math.round(A.p3a?.sum || 0), fahr: Math.round(A.weg?.sum || 0), wb: Math.round(A.wb?.sum || 0),
    sp: Math.round(A.sp?.sum || 0), kh: Math.round(A.kh?.sum || 0), verm: Math.max(0, Math.round(verm/1000)*1000) };
}
// Wert eines Feldes: eigene Eingabe, sonst Vorschlag
function txv(k, auto){ const t = TX(); return t[k] !== undefined && t[k] !== '' ? +t[k] || 0 : (auto?.[k] ?? 0); }

/* ---------- Rechnen ---------- */
function dbstTarif(x, married){ const T = married ? TAX.dbst.married : TAX.dbst.single; let row = T[0];
  for(const r of T) if(x >= r[0]) row = r; return row[1] + Math.floor((x - row[0])/100) * row[2]; }
function agEinfach(x){ let t = 0, r = x; for(const [w,p] of TAX.ag.bands){ const s = Math.min(r, w); t += s*p/100; r -= s; if(r <= 0) break; } return t; }
function agTarif(x, tarifB){ if(x <= 0) return 0; if(!tarifB) return Math.round(agEinfach(x)); const h = x/2; return Math.round(agEinfach(h)/h*x); }
function agVerm(x){ let t = 0, r = x; for(const [w,p] of TAX.ag.vBands){ const s = Math.min(r, w); t += s*p/1000; r -= s; if(r <= 0) break; } return t; }

function taxCalc(){
  const t = TX(), au = taxAuto(), v = k => txv(k, au);
  const ziv = t.ziv || 'ledig', verh = ziv === 'verh', tarifB = ziv !== 'ledig';
  const gem = TAX_GEM.find(g => g.n === (t.gem || 'Aarburg')) || TAX_GEM.find(g => g.n === 'Aarburg');
  const k14 = +t.k14 || 0, k18 = +t.k18 || 0, kAus = +t.kAus || 0, kids = k14 + k18 + kAus;
  const bvg = t.bvg !== false;
  const lohn1 = v('lohn'), lohn2 = verh ? (+t.lohn2 || 0) : 0, neb = +t.neb || 0, uebr = +t.uebr || 0;
  const pers = [{l: lohn1, fahr: v('fahr'), verpf: t.verpf !== false}, ...(verh && lohn2 > 0 ? [{l: lohn2, fahr: +t.fahr2 || 0, verpf: t.verpf2 !== false}] : [])];
  const einkommen = lohn1 + lohn2 + neb + uebr;
  const p3a = v('p3a'), bvgE = +t.bvgE || 0, wb = v('wb'), sp = v('sp'), kh = v('kh'), betr = +t.betr || 0, schuld = +t.schuld || 0, unterh = +t.unterh || 0;

  const level = (L, isBund) => {
    const rows = [], add = (l, x) => { x = Math.round(x); if(x) rows.push([l, x]); return x; };
    let bk = 0;
    pers.forEach((p, i) => { if(!p.l) return; const w = pers.length > 1 ? (i ? ' Partner/in' : ' du') : '';
      bk += add('Arbeitsweg' + w, Math.min(p.fahr, L.fahrMax));
      if(p.verpf) bk += add('Auswärtige Verpflegung' + w, L.verpf);
      bk += add('Übrige Berufskosten (3 %)' + w, txClamp(p.l*0.03, L.bkMin, L.bkMax)); });
    if(neb > 0) bk += add('Nebenerwerb (20 %)', txClamp(neb*0.2, L.nebMin, Math.min(L.nebMax, neb)));
    let ab = bk;
    ab += add('Säule 3a', p3a); ab += add('Einkauf Pensionskasse', bvgE);
    ab += add('Weiterbildung', Math.min(wb, L.wbMax)); ab += add('Schuldzinsen', schuld); ab += add('Unterhaltsbeiträge', unterh);
    const vers = isBund ? (verh ? (bvg ? L.vers.m : L.vers.mOhne) : (bvg ? L.vers.s : L.vers.sOhne)) + kids*L.vers.kind : (verh ? L.vers.m : L.vers.s);
    ab += add('Versicherungen & Sparzinsen (Pauschale)', vers);
    if(verh && pers.length > 1){ const lo = Math.min(lohn1, lohn2);
      ab += add('Zweiverdienerabzug', isBund ? Math.min(lo, txClamp(lo*0.5, L.zweiMin, L.zweiMax)) : L.zweit); }
    if(betr) ab += add('Kinderbetreuung durch Dritte', Math.min(betr, L.betrMax * Math.max(1, k14)));
    let rein = einkommen - ab;
    const khA = Math.max(0, kh - rein*0.05); ab += add('Krankheitskosten (über 5 %)', khA); rein -= khA;
    const spA = sp >= 100 ? Math.min(sp, Math.max(0, rein)*0.2) : 0; ab += add('Spenden', spA); rein -= spA;
    let soz = 0; const sozRows = [], sadd = (l, x) => { x = Math.round(x); if(x){ sozRows.push([l, x]); soz += x; } };
    if(isBund){ sadd('Kinderabzug', kids*L.kindAbz); if(verh) sadd('Verheiratetenabzug', L.verhAbz); }
    else { sadd('Kinderabzug', k14*L.kind[0] + k18*L.kind[1] + kAus*L.kind[2]);
      const before = rein - soz, kl = L.klein.find(([lim]) => before < lim); if(kl) sadd('Zusätzlicher Sozialabzug (tiefes Einkommen)', kl[1]); }
    const steuerbar = txFloor100(rein - soz);
    return {rows, sozRows, ab, soz, rein: Math.round(rein), steuerbar};
  };

  const B = level(TAX.dbst, true), K = level(TAX.ag, false);
  let bund = dbstTarif(B.steuerbar, tarifB) - (tarifB ? kids*TAX.dbst.child : 0); bund = bund < 25 ? 0 : Math.round(bund);
  const einf = agTarif(K.steuerbar, tarifB);
  const kf = k => k && k !== 'keine' ? gem[k] : 0;
  const kfac = !verh ? kf(t.konf) : 0.5*kf(t.konf) + 0.5*kf(t.konf2);           // Ehepaar: je halber Anteil
  const share = kfac > 0 ? 1 : 0, kfuss = kfac;
  const vermRein = v('verm'), vFrei = (verh ? TAX.ag.vFrei.m : TAX.ag.vFrei.s) + kids*TAX.ag.vFrei.kind;
  const vermSt = Math.max(0, Math.floor((vermRein - vFrei)/1000)*1000), vEinf = Math.round(agVerm(vermSt));
  const kanton = Math.round(einf * TAX.ag.fuss/100), gemeinde = Math.round(einf * gem.f/100), kirche = Math.round(einf * kfac/100);
  const vKanton = Math.round(vEinf * TAX.ag.fuss/100), vGem = Math.round(vEinf * gem.f/100), vKirche = Math.round(vEinf * kfac/100);
  const total = bund + kanton + gemeinde + kirche + vKanton + vGem + vKirche;
  return {au, gem, ziv, verh, tarifB, kids, einkommen, B, K, bund, einf, kanton, gemeinde, kirche, kfuss, share, vermRein, vFrei, vermSt, vEinf, vKanton, vGem, vKirche, total};
}

/* ---------- Seite ---------- */
var txIn = (k, l, val, auto, hint) => `<label class="f">${l}<input data-tx="${k}" inputmode="decimal" value="${TX()[k] !== undefined && TX()[k] !== '' ? esc(String(TX()[k])) : ''}" placeholder="${auto != null ? chf0(auto) : '0'}">${hint ? `<span class="small muted">${hint}</span>` : ''}</label>`;
var txSel = (k, l, opts, cur) => `<label class="f">${l}<select data-tx="${k}">${opts.map(([v, n]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
var txChk = (k, l, on) => `<label class="chk" style="margin:4px 0"><input type="checkbox" data-tx="${k}" ${on ? 'checked' : ''}> ${l}</label>`;

function taxResHtml(R){
  const row = (l, x, cls='') => `<div class="row ${cls}" style="padding:3px 0"><span class="sp">${l}</span><b class="num">CHF ${chf0(x)}</b></div>`;
  const pct = R.einkommen > 0 ? (R.total / R.einkommen * 100) : 0;
  return `<div class="row"><div class="sp"><span class="small muted">Geschätzte Steuern ${TAX_YEAR}</span><div style="font-size:1.6em;font-weight:700" class="num">CHF ${chf0(R.total)}</div>
      <span class="small muted">pro Monat zurücklegen: <b>CHF ${chf0(Math.ceil(R.total/12/10)*10)}</b>${R.einkommen > 0 ? ` · ${pct.toFixed(1).replace('.', ',')} % des Einkommens` : ''}</span></div></div>
    <div style="margin-top:8px">
      ${row('Direkte Bundessteuer', R.bund)}
      ${row(`Kantonssteuer Aargau (${TAX.ag.fuss} %)`, R.kanton)}
      ${row(`Gemeindesteuer ${esc(R.gem.n)} (${R.gem.f} %)`, R.gemeinde)}
      ${R.share ? row(`Kirchensteuer (${String(Math.round(R.kfuss*10)/10).replace('.', ',')} %)`, R.kirche) : ''}
      ${R.vEinf ? row('Vermögenssteuer Kanton, Gemeinde' + (R.share ? ', Kirche' : ''), R.vKanton + R.vGem + R.vKirche) : ''}
    </div>
    <div class="row" style="gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn sm" data-act="taxtoplan">Als Rückstellung in «Mein Plan» übernehmen</button></div>`;
}
function taxCalcHtml(R){
  const tbl = (title, L, extra) => `<div class="card" style="box-shadow:none;border:1px solid var(--line,#ddd);margin:6px 0"><h4 style="margin:0 0 4px">${title}</h4>
    <div class="row small"><span class="sp">Einkommen</span><span class="num">${chf0(R.einkommen)}</span></div>
    ${L.rows.map(([l, x]) => `<div class="row small"><span class="sp">− ${esc(l)}</span><span class="num">${chf0(x)}</span></div>`).join('')}
    <div class="row small"><b class="sp">Reineinkommen</b><b class="num">${chf0(L.rein)}</b></div>
    ${L.sozRows.map(([l, x]) => `<div class="row small"><span class="sp">− ${esc(l)}</span><span class="num">${chf0(x)}</span></div>`).join('')}
    <div class="row small"><b class="sp">Steuerbares Einkommen</b><b class="num">${chf0(L.steuerbar)}</b></div>${extra}</div>`;
  return tbl('Direkte Bundessteuer', R.B, `<div class="row small"><span class="sp">Tarif ${R.tarifB ? 'Verheiratete/Familien' : 'Alleinstehende'}${R.tarifB && R.kids ? `, − CHF ${TAX.dbst.child} pro Kind` : ''}</span><b class="num">${chf0(R.bund)}</b></div>`)
    + tbl('Kanton, Gemeinde, Kirche', R.K, `<div class="row small"><span class="sp">Einfache Steuer (Tarif ${R.tarifB ? 'B' : 'A'})</span><b class="num">${chf0(R.einf)}</b></div>
      <div class="row small"><span class="sp">× ${TAX.ag.fuss} % Kanton · ${R.gem.f} % Gemeinde${R.share ? ` · ${String(Math.round(R.kfuss*10)/10).replace('.', ',')} % Kirche` : ''}</span><b class="num">${chf0(R.kanton + R.gemeinde + R.kirche)}</b></div>
      ${R.vermRein ? `<div class="row small"><span class="sp">Vermögen ${chf0(R.vermRein)} − steuerfrei ${chf0(R.vFrei)} = steuerbar ${chf0(R.vermSt)}</span><b class="num">${chf0(R.vKanton + R.vGem + R.vKirche)}</b></div>` : ''}`);
}

function vSteuern(){
  const t = TX(), R = taxCalc(), au = R.au, verh = R.verh;
  return `<p class="sub">Schätzung von Bundes-, Kantons-, Gemeinde- und Kirchensteuer aus deinem Einkommen und deinen Abzügen. Leere Felder nehmen den grauen Vorschlag aus deinen Daten.</p>
    <div class="card" id="txres">${taxResHtml(R)}</div>
    <div class="card mt"><h3 style="margin:0 0 6px">Persönliche Angaben</h3>
      ${txSel('gem', 'Wohnort (Stand 31. Dezember)', TAX_GEM.map(g => [g.n, g.n]), R.gem.n)}
      ${txSel('ziv', 'Zivilstand', TAX_ZIV, R.ziv)}
      ${txSel('konf', verh ? 'Konfession (du)' : 'Konfession', TAX_KONF, t.konf || 'keine')}
      ${verh ? txSel('konf2', 'Konfession Partner/in', TAX_KONF, t.konf2 || 'keine') : ''}
      <div class="grid g2" style="gap:0 12px">${txIn('k14', 'Kinder unter 14', 0, 0)}${txIn('k18', 'Kinder 14–17', 0, 0)}</div>
      ${txIn('kAus', 'Volljährige Kinder in Ausbildung', 0, 0)}
      <p class="small muted" style="margin:4px 0 0">Gerechnet wird mit Wohnsitz im Kanton Aargau. Andere Kantone haben eigene Tarife.</p></div>
    <div class="card mt"><h3 style="margin:0 0 6px">Einkommen pro Jahr</h3>
      ${txIn('lohn', verh ? 'Nettolohn du (Lohnausweis Ziffer 11)' : 'Nettolohn (Lohnausweis Ziffer 11)', 0, au.lohn, 'Vorschlag: ' + esc(au.lohnSrc) + '. Nach Abzug von AHV, ALV und Pensionskasse, inkl. 13. Monatslohn.')}
      ${verh ? txIn('lohn2', 'Nettolohn Partner/in', 0, 0) : ''}
      ${txIn('neb', 'Nebenerwerb', 0, 0)}${txIn('uebr', 'Übrige Einkünfte (z. B. Zinsen, Renten)', 0, 0)}
      ${txChk('bvg', 'Ich bin bei einer Pensionskasse versichert', t.bvg !== false)}</div>
    <div class="card mt"><h3 style="margin:0 0 6px">Abzüge pro Jahr</h3>
      ${txIn('fahr', 'Arbeitsweg (ÖV-Abo oder Auto)', 0, au.fahr, `Aus deinen Buchungen. Max. CHF ${chf0(TAX.dbst.fahrMax)} beim Bund, CHF ${chf0(TAX.ag.fahrMax)} im Aargau.`)}
      ${txChk('verpf', 'Auswärtige Verpflegung ohne Kantine (CHF 3\'200)', t.verpf !== false)}
      ${verh && (+t.lohn2 || 0) > 0 ? txIn('fahr2', 'Arbeitsweg Partner/in', 0, 0) + txChk('verpf2', 'Verpflegung Partner/in (CHF 3\'200)', t.verpf2 !== false) : ''}
      ${txIn('p3a', 'Säule 3a', 0, au.p3a, `Aus deinen Buchungen. Maximum ${TAX_YEAR}: CHF ${chf0(P3A_MAX)}.`)}
      ${txIn('bvgE', 'Einkauf Pensionskasse', 0, 0)}
      ${txIn('wb', 'Weiterbildung', 0, au.wb, 'Aus deinen Buchungen (Kurse, CAS, Fachbücher).')}
      ${txIn('kh', 'Krankheitskosten selbst bezahlt', 0, au.kh, 'Nur der Teil über 5 % des Reineinkommens zählt. Prämien gehören nicht dazu.')}
      ${txIn('sp', 'Spenden', 0, au.sp, 'Ab CHF 100, an steuerbefreite Organisationen.')}
      ${txIn('schuld', 'Schuldzinsen (z. B. Hypothek, Kredit)', 0, 0)}
      ${R.kids ? txIn('betr', 'Kinderbetreuung durch Dritte', 0, 0) : ''}
      ${txIn('unterh', 'Unterhaltsbeiträge (Alimente)', 0, 0)}
      <p class="small muted" style="margin:4px 0 0">Automatisch eingerechnet: Pauschale für Versicherungsprämien und Sparzinsen, übrige Berufskosten (3 %), Zweiverdiener-, Kinder- und Sozialabzüge.</p></div>
    <div class="card mt"><h3 style="margin:0 0 6px">Vermögen am 31. Dezember</h3>
      ${txIn('verm', 'Reinvermögen (Guthaben minus Schulden)', 0, au.verm, 'Vorschlag aus deinen Konten ohne Säule 3a und Vorsorge. Steuerfrei bis CHF ' + chf0(R.vFrei) + '.')}</div>
    <details class="card mt"><summary><b>So wird gerechnet</b></summary><div id="txcalc">${taxCalcHtml(R)}</div></details>
    <p class="small muted">Grundlage: Tarife und Abzüge der direkten Bundessteuer ${TAX_YEAR}, Einkommenssteuertarif und Steuerfüsse ${TAX_YEAR} des Kantons Aargau (Kanton ${TAX.ag.fuss} %). Ab 2027 gilt im Aargau ein neuer Tarif (Volksabstimmung vom 29. November 2026); er ist hier noch nicht eingerechnet. Feuerwehrersatzabgabe nicht enthalten. Schätzung ohne Gewähr, keine Steuerberatung – verbindlich ist die Veranlagung. Genauer rechnet der Steuerrechner des Kantons Aargau.</p>`;
}
CUSTOM_V.steuern = vSteuern;
render = (prev => function(){ prev.apply(this, arguments);
  try{ if(D && !S.locked && S.view === 'steuern'){ const h1 = $('header h1'); if(h1) h1.textContent = 'Steuern'; } }catch(e){} })(render);

/* ---------- Bedienung ---------- */
function taxRefresh(){ try{ const R = taxCalc(); const a = $('#txres'), b = $('#txcalc'); if(a) a.innerHTML = taxResHtml(R); if(b) b.innerHTML = taxCalcHtml(R); }catch(e){ console.error(e); } }
document.addEventListener('input', e => { const el = e.target.closest?.('[data-tx]'); if(!el || !D || el.type === 'checkbox' || el.tagName === 'SELECT') return;
  const k = el.dataset.tx, raw = el.value.trim(); if(raw === '') delete TX()[k]; else { const n = parseNum(raw); if(!isNaN(n) && n >= 0) TX()[k] = Math.round(n); }
  taxRefresh(); clearTimeout(S._txSave); S._txSave = setTimeout(() => save(), 800); }, true);
document.addEventListener('change', e => { const el = e.target.closest?.('[data-tx]'); if(!el || !D) return;
  const k = el.dataset.tx;
  if(el.type === 'checkbox') TX()[k] = el.checked;
  else if(el.tagName === 'SELECT') TX()[k] = el.value;
  else if(!['k14','k18','kAus','lohn2'].includes(k)) return;          // Zahlen: schon beim Tippen übernommen
  save(); const y = scrollY; render(); scrollTo(0, y); }, true);
document.addEventListener('click', e => { const a = e.target.closest('[data-act="taxtoplan"]'); if(!a || !D) return; e.stopPropagation(); e.preventDefault();
  const R = taxCalc(), v = Math.round(R.total/100)*100; if(!(v > 0)){ toastMsg('Noch keine Steuern geschätzt.'); return; }
  PL().taxEst = v; save(); toastMsg(`CHF ${chf0(v)} pro Jahr in «Mein Plan» übernommen`); }, true);
