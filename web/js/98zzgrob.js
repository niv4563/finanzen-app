/* ---------- Grobe Änderungen bestätigen (2.9.0) ----------
   Wunsch des Besitzers (23.12.2026): «Bei groben Änderungen muss ich entweder auf Web oder App bestätigen.»
   Neustart, Neuaufbau, Wiederherstellen und das Hochladen von 100 oder mehr neuen Buchungen gelten erst nach einer Bestätigung auf dem
   Gerät, an dem du gerade bist: am Handy mit dem Fingerabdruck, sonst mit dem Passwort bzw. der PIN der App-Sperre. Eine Bestätigung
   genügt; das andere Gerät übernimmt den neuen Stand. Ein PC, der nur für heute verbunden ist, hat kein eigenes Passwort: dort genügt der Knopf. Ohne App-Sperre gibt es nichts zu prüfen – dann gilt der Knopf im Fenster davor. */
const grobTag = () => { try{ return !NATIVE && !!JSON.parse(localStorage.getItem(DAY_KEY) || '{}').p; }catch(e){ return false; } };
async function grobOk(titel, text){
  if(!CK) return true;
  if(NATIVE && bioOn()){ try{ await bioPlug().unlock({ data: localStorage.getItem(BIO_KEY), title: titel, subtitle: String(text).slice(0, 120) }); return true; }catch(e){ if(/cancel|abgebrochen/i.test((e?.code || '') + (e?.message || ''))) return false; } }   // Rückgabe wird verworfen
  return new Promise(ok => { let done = false; const tag = grobTag(), fin = v => { if(!done){ done = true; ok(v); } }; if($('#dlg')?.open) $('#dlg').close();
    setTimeout(() => { dialog(`<h3>${esc(titel)}: bitte bestätigen</h3><p class="small">${esc(text)}</p>${tag ? '' : `<label class="f">${NATIVE ? 'PIN der App-Sperre' : 'Dein Passwort'}<input id="grobpw" type="password" autocomplete="current-password"></label>`}<p class="small bad" id="grober" role="status"></p>
      <div class="acts"><button class="btn" data-dlg="cancel">Abbrechen</button><button class="btn pri" data-dlg="ok">Bestätigen</button></div>`,
      k => { if(k !== 'ok') return; if(tag){ fin(true); return; } const v = $('#grobpw')?.value || ''; (async () => { if(v && await verifyPin(v)){ fin(true); $('#dlg').close(); } else { const e = $('#grober'); if(e) e.textContent = 'Das stimmt nicht. Es wurde nichts verändert.'; } })(); return false; });
      $('#dlg').addEventListener('close', () => fin(false), { once: true }); $('#grobpw')?.focus(); }, 40); }); }
async function grobAsk(titel, text, run){ if(await grobOk(titel, text)) setTimeout(run, 40); else toastMsg('Nicht bestätigt. Es wurde nichts verändert.'); }
