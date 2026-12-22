/* ---------- Bankdateien aus Excel (2.6.1) ----------
   Kreditkarten-Auszüge kommen oft als Excel, pro Karte eine Datei. Bisher las der Neuaufbau kein Excel, und beim normalen
   Hochladen ging die Kartennummer im Kopf der Datei verloren: Beide Karten landeten im gewählten Konto. Jetzt wird jedes Blatt,
   das ein Bankauszug (oder der Wallet-Export) ist, in dieselbe Form wie die CSV-Datei gebracht und läuft durch dieselbe Erkennung.
   Die Karte wird an den letzten vier Ziffern der Kartennummer erkannt. Budget-Tabellen bleiben, was sie sind. */
const xlQ = v => /[;"\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
const xlDay = v => { const n = +v, s = Math.round((n % 1) * 86400), z = x => String(x).padStart(2, '0'); return bkSerial(n) + (s ? ` ${z(Math.floor(s / 3600))}:${z(Math.floor(s / 60) % 60)}:${z(s % 60)}` : ''); };
function xlCsv(sheet){
  let R = (sheet.rows || []).map(r => Array.from(r || [], c => c == null || (typeof c === 'number' && !isFinite(c)) ? '' : String(c)));
  const full = R.filter(r => r.some(c => c.trim())); if(!full.length) return '';
  // CSV in Excel geöffnet, ohne aufzuteilen: alles steht in der ersten Spalte
  if(full.filter(r => r.filter(c => c.trim()).length === 1 && (r[0].match(/;/g) || []).length >= 3).length > full.length / 2) return full.map(r => r[0]).join('\n');
  // Datumsspalten: Excel speichert Tage als Zahl
  const isD = h => /datum|^date|abschluss|valuta/i.test(String(h).trim()) && !/saldo/i.test(h), hi = R.findIndex(r => r.length >= 4 && r.some(isD) && r.filter(c => c.trim()).length >= 4);
  if(hi >= 0){ const D0 = R[hi].map((h, i) => isD(h) ? i : -1).filter(i => i >= 0); for(const r of R.slice(hi + 1)) for(const i of D0) if(/^\d{5}(\.\d+)?$/.test((r[i] || '').trim()) && +r[i] > 20000 && +r[i] < 80000) r[i] = xlDay(r[i]); }
  const w = Math.max(...R.map(r => r.length)); return R.map(r => Array.from({ length: w }, (_, i) => xlQ(r[i] || '')).join(';')).join('\n'); }
const xlBank = (n, t) => { const bad = ZU.bad; try{ return !!(t && (nwParse(t) || bxParse(n, t))); }catch(e){ return false; } finally { ZU.bad = bad; } };
// Datei → Liste von Dateien, die der Bank-Import versteht; Unbekanntes bleibt unverändert
async function xlOpen(f){
  const h = new Uint8Array(await f.slice(0, 8).arrayBuffer()), nm = f.name || 'Datei', base = nm.replace(/\.[^.]+$/, '');
  if(h[0] === 0x50 && h[1] === 0x4B){ const keep = S._xlSheets; let L; try{ L = await xlsxRead(await f.arrayBuffer()); }catch(e){ return [f]; } finally { S._xlSheets = keep; }
    const out = L.map((s, i) => ({ t: xlCsv(s), n: base + (L.length > 1 ? ' ' + (s.name || i + 1) : '') + '.csv' })).filter(x => xlBank(x.n, x.t)).map(x => new File([x.t], x.n, { type: 'text/csv' })); return out.length ? out : [f]; }
  if(/\.xls[xm]?$/i.test(nm) && h[0] !== 0xD0){ const t = await bkReadFile(f); if(xlBank(nm, t)) return [new File([t], base + '.csv', { type: 'text/csv' })]; }   // Text mit der Endung .xls
  return [f]; }
zipOpen = (prev => async function(files){ const out = []; for(const f of await prev(files)) out.push(...await xlOpen(f)); return out; })(zipOpen);
const xlOld = async f => { try{ const h = new Uint8Array(await f.slice(0, 2).arrayBuffer()); return h[0] === 0xD0 && h[1] === 0xCF; }catch(e){ return false; } };
