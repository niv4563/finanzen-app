/*
 * LifePilot-Client für Fach-Apps (Browser/WebView und Node ≥ 22). Keine Abhängigkeiten.
 * Massgebende Kopie: lifepilot/clients/lifepilot-client.js – in die Apps unverändert kopieren.
 *
 *  - Geräteschlüssel ECDSA P-256 mit NICHT exportierbarem privatem Schlüssel (IndexedDB) – §25, §48
 *  - signierte Anfragen an Hub und Security Center (gleiches Format wie services/common)
 *  - Sicherheitsstatus (ADR-0006, Entscheid Systeminhaber 22.12.2026):
 *      App GESPERRT bei bestätigtem Lockdown, fehlender Freigabe oder gesperrtem Gerät – der zuletzt bestätigte
 *      Zustand bleibt auch offline gültig (Neustart, kein Netz).
 *      Status länger als 5 min NICHT PRÜFBAR (NAS/Netz weg): App bleibt nutzbar, nur der Austausch über den Hub pausiert.
 *  - Nachrichten über den Hub senden/abholen (§7, §24)
 * Standardmässig AUS: ohne Konfiguration und ohne beim Bauen erlaubte Serveradresse passiert nichts.
 */
(function(root){
  'use strict';
  const STATUS_MAX_AGE_MS = 5 * 60 * 1000;
  const te = new TextEncoder();
  const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  const b64u = buf => { let s = ''; for(const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const uuid = () => crypto.randomUUID();

  /* ---------- Speicher (Browser: IndexedDB + localStorage; Tests: Speicherobjekt) ---------- */
  function browserStore(name){
    const open = () => new Promise((res, rej) => { const r = indexedDB.open('lifepilot-' + name, 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
    const tx = async (mode, fn) => { const db = await open(); return new Promise((res, rej) => { const t = db.transaction('kv', mode); const r = fn(t.objectStore('kv')); t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error); }); };
    return {
      getKey: () => tx('readonly', s => s.get('keypair')),
      setKey: kp => tx('readwrite', s => s.put(kp, 'keypair')),
      delKey: () => tx('readwrite', s => s.delete('keypair')),
      get: k => { try{ return JSON.parse(localStorage.getItem('lifepilot-' + name + '-' + k)); }catch(e){ return null; } },
      set: (k, v) => { try{ localStorage.setItem('lifepilot-' + name + '-' + k, JSON.stringify(v)); }catch(e){} },
    };
  }
  function memoryStore(){ const m = new Map(); let kp = null; return { getKey: async () => kp, setKey: async k => { kp = k; }, delKey: async () => { kp = null; }, get: k => m.has(k) ? JSON.parse(m.get(k)) : null, set: (k, v) => m.set(k, JSON.stringify(v)) }; }

  /**
   * @param {object} o
   * @param {string} o.app            'finanzen' | 'menupilot'
   * @param {string[]} o.allowedOrigins  beim Bauen erlaubte Serveradressen (CSP); andere werden abgelehnt
   * @param {object} [o.store]        Speicher (Standard: Browser)
   * @param {function} [o.now]
   * @param {function} [o.onLock]     (gesperrt:boolean, grund:string) => void
   */
  function createClient({ app, allowedOrigins = [], store, now = () => Date.now(), onLock = () => {} }){
    store = store || browserStore(app);
    const cfg = () => store.get('cfg') || {};
    const st = () => store.get('status') || { state: null, epoch: 0, okAt: 0, released: [] };
    let locked = null;

    const okOrigin = u => { try{ const o = new URL(u).origin; return allowedOrigins.includes(o) && (o.startsWith('https://') || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(o)); }catch(e){ return false; } };
    const enabled = () => { const c = cfg(); return !!(c.enabled && c.keyId && okOrigin(c.hub) && okOrigin(c.sc)); };

    async function keypair(){
      let kp = await store.getKey();
      if(!kp){ kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign', 'verify']); await store.setKey(kp); }
      return kp;
    }
    async function publicJwk(){ const j = await crypto.subtle.exportKey('jwk', (await keypair()).publicKey); return { kty: j.kty, crv: j.crv, x: j.x, y: j.y }; }

    async function signedFetch(base, method, path, obj){
      const c = cfg(); if(!okOrigin(base)) throw Object.assign(new Error('origin_not_allowed'), { code: 'origin_not_allowed' });
      const body = obj === undefined ? '' : JSON.stringify(obj);
      const time = String(now()), nonce = uuid();
      const canon = [method, path.split('?')[0], time, nonce, hex(await crypto.subtle.digest('SHA-256', te.encode(body)))].join('\n');
      const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, (await keypair()).privateKey, te.encode(canon));   // P1363 (r||s)
      const r = await fetch(base.replace(/\/$/, '') + path, { method, body: body || undefined, headers: { 'content-type': 'application/json',
        'x-lp-key': c.keyId, 'x-lp-time': time, 'x-lp-nonce': nonce, 'x-lp-sig': b64u(sig) } });
      const txt = await r.text(); let data = null; try{ data = txt ? JSON.parse(txt) : null; }catch(e){}
      if(!r.ok) throw Object.assign(new Error(data?.error?.code || 'http_' + r.status), { code: data?.error?.code || 'http_' + r.status, status: r.status });
      return data;
    }

    function setLocked(v, why){ if(locked !== v){ locked = v; try{ onLock(v, why); }catch(e){} } }

    /** Zuletzt bestätigter harter Sperrgrund (gilt auch offline) oder null. */
    function hardLock(){
      if(store.get('blocked')) return 'device_blocked';
      const s = st(); if(!s.state) return null;
      if(s.state !== 'NORMAL') return 'lockdown';
      if(!(Array.isArray(s.released) && s.released.includes(app))) return 'not_released';
      return null;
    }
    const fresh = () => { const s = st(); return !!(s.okAt && now() - s.okAt <= STATUS_MAX_AGE_MS); };
    /** Austausch über den Hub nur mit frisch bestätigtem Status (≤ 5 min) und ohne harte Sperre. */
    const exchangeAllowed = () => enabled() && !hardLock() && fresh();

    /** Sicherheitsstatus prüfen. Gibt {locked, reason} zurück. locked = ganze App gesperrt. */
    async function checkStatus(){
      if(!enabled()){ setLocked(false, 'off'); return { locked: false, reason: 'off' }; }
      try{
        const s = await signedFetch(cfg().sc, 'GET', '/v1/status');
        const prev = st();
        if(!(s.epoch >= prev.epoch)) throw Object.assign(new Error('epoch_rollback'), { code: 'epoch_rollback' });   // Server darf nicht zurückfallen
        const ok = s.state === 'NORMAL' && Array.isArray(s.released) && s.released.includes(app);
        store.set('blocked', false);
        store.set('status', { state: s.state, epoch: s.epoch, released: s.released, okAt: ok ? now() : 0 });
        const reason = ok ? 'ok' : (s.state !== 'NORMAL' ? 'lockdown' : 'not_released');
        setLocked(!ok, reason); return { locked: !ok, reason };
      }catch(e){
        if(e.code === 'unauthenticated'){ store.set('blocked', true); setLocked(true, 'device_blocked'); return { locked: true, reason: 'device_blocked' }; }
        const hard = hardLock();
        if(hard){ setLocked(true, hard); return { locked: true, reason: hard }; }
        // Nicht prüfbar: App bleibt nutzbar, Austausch pausiert nach Ablauf der Frist
        const reason = fresh() ? 'offline_grace' : 'unverifiable';
        setLocked(false, reason); return { locked: false, reason };
      }
    }
    /** Beim Start: nur ein zuletzt BESTÄTIGTER Sperrgrund sperrt die App (ohne Netz). Gibt den Grund oder false zurück. */
    function initialLock(){
      if(!enabled()) return false;
      return hardLock() || false;
    }

    function envelope(type, target, payload, purpose){
      const t = now();
      return { message_id: uuid(), correlation_id: uuid(), causation_id: null, source_application: app, target_application: target,
        message_type: type, schema_version: type.split('.').pop(), data_version: 1, created_at: new Date(t).toISOString(),
        expires_at: new Date(t + 24 * 3600e3).toISOString(), purpose, security_epoch: st().epoch, payload };
    }
    async function send(type, target, payload, purpose){
      if(!enabled()) throw Object.assign(new Error('off'), { code: 'off' });
      if(locked || hardLock()) throw Object.assign(new Error('locked'), { code: 'locked' });
      if(!fresh()) throw Object.assign(new Error('unverifiable'), { code: 'unverifiable' });   // Austausch pausiert
      return signedFetch(cfg().hub, 'POST', '/v1/messages', envelope(type, target, payload, purpose));
    }
    /** Abholen; handler(msg) muss true liefern, damit quittiert wird (Empfänger prüft selbst, Kontrollstufe 3). */
    async function receive(handler){
      if(!exchangeAllowed() || locked) return 0;
      const r = await signedFetch(cfg().hub, 'GET', '/v1/inbox');
      const done = [];
      for(const m of r.messages || []){ try{ if(await handler(m)) done.push(m.message_id); }catch(e){} }
      if(done.length) await signedFetch(cfg().hub, 'POST', '/v1/inbox/ack', { message_ids: done });
      return done.length;
    }
    function configure({ hub, sc, keyId, enabled: en }){
      if(en && (!okOrigin(hub) || !okOrigin(sc))) throw Object.assign(new Error('origin_not_allowed'), { code: 'origin_not_allowed' });
      if(en && !/^[a-z0-9-]{3,64}$/.test(keyId || '')) throw Object.assign(new Error('invalid_key_id'), { code: 'invalid_key_id' });
      store.set('cfg', { hub, sc, keyId, enabled: !!en });
      if(!en) setLocked(false, 'off');
    }
    async function resetKey(){ await store.delKey(); store.set('status', null); store.set('blocked', false); }
    return { app, enabled, cfg, configure, publicJwk, checkStatus, initialLock, exchangeAllowed, send, receive, isLocked: () => !!locked, status: st, resetKey, _okOrigin: okOrigin };
  }

  /** Lebensmittelbudget aus Plan und Ausgaben (Rappen). Identisch zur Logik in packages/finanzen-adapter. Fehlt etwas → null (nichts senden). */
  function foodBudgetPayload({ period_start, period_end, budget_minor, spent_minor, as_of }){
    if(![budget_minor, spent_minor].every(Number.isSafeInteger) || budget_minor <= 0) return null;
    const remaining = budget_minor - spent_minor;
    const status = remaining < 0 ? 'ueberschritten' : remaining * 5 < budget_minor ? 'knapp' : 'ok';
    const daysLeft = Math.max(1, Math.round((Date.parse(period_end) - Date.parse(as_of.slice(0, 10))) / 864e5) + 1);
    return { period_start, period_end, currency: 'CHF', budget_minor, remaining_minor: remaining,
      week_budget_minor: Math.floor(Math.max(0, remaining) * Math.min(7, daysLeft) / daysLeft), status, as_of };
  }

  const api = { createClient, memoryStore, foodBudgetPayload, STATUS_MAX_AGE_MS };
  if(typeof module !== 'undefined' && module.exports) module.exports = api; else root.LifePilot = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
