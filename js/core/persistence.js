/* UNDERZ — Persistência de campanhas.
 * Interface única (UZ.Save) sobre adaptadores intercambiáveis:
 *   IndexedDB (preferido) -> localStorage -> memória (último recurso).
 * Um adaptador remoto (servidor/nuvem) pode ser registrado no futuro com
 * UZ.Save.registerAdapter(adapter) sem alterar o resto do jogo.
 * Cada adaptador implementa: init(), list(), load(id), put(meta, data), remove(id).
 */
(function (G) {
  // arredonda decimais longos ao serializar em texto (save menor, sem efeito na jogabilidade)
  const compact = (k, v) => (typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v);
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const DB_NAME = 'underz', STORE = 'campaigns', LS_PREFIX = 'underz.save.', LS_INDEX = 'underz.index';

  const IDBAdapter = {
    name: 'indexeddb', db: null,
    init() {
      return new Promise((res, rej) => {
        if (typeof indexedDB === 'undefined') return rej(new Error('sem indexedDB'));
        let req;
        try { req = indexedDB.open(DB_NAME, 1); } catch (e) { return rej(e); }
        req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }); };
        req.onsuccess = () => { this.db = req.result; res(); };
        req.onerror = () => rej(req.error);
        setTimeout(() => rej(new Error('timeout idb')), 4000);
      });
    },
    tx(mode) { return this.db.transaction(STORE, mode).objectStore(STORE); },
    p(req) { return new Promise((res, rej) => { req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error); }); },
    async list() { const all = await this.p(this.tx('readonly').getAll()); return all.map((r) => r.meta); },
    async load(id) { const r = await this.p(this.tx('readonly').get(id)); return r ? r.data : null; },
    async put(meta, data) { await this.p(this.tx('readwrite').put({ id: meta.id, meta, data })); },
    async remove(id) { await this.p(this.tx('readwrite').delete(id)); },
  };

  const LSAdapter = {
    name: 'localstorage',
    async init() { localStorage.setItem('underz.test', '1'); localStorage.removeItem('underz.test'); },
    idx() { try { return JSON.parse(localStorage.getItem(LS_INDEX) || '[]'); } catch (e) { return []; } },
    async list() { return this.idx(); },
    async load(id) { const s = localStorage.getItem(LS_PREFIX + id); return s ? JSON.parse(s) : null; },
    async put(meta, data) {
      localStorage.setItem(LS_PREFIX + meta.id, JSON.stringify(data, compact));
      const idx = this.idx().filter((m) => m.id !== meta.id); idx.push(meta);
      localStorage.setItem(LS_INDEX, JSON.stringify(idx));
    },
    async remove(id) {
      localStorage.removeItem(LS_PREFIX + id);
      localStorage.setItem(LS_INDEX, JSON.stringify(this.idx().filter((m) => m.id !== id)));
    },
  };

  const MemAdapter = {
    name: 'memoria', mem: {},
    async init() {},
    async list() { return Object.values(this.mem).map((r) => r.meta); },
    async load(id) { return this.mem[id] ? JSON.parse(this.mem[id].data) : null; },
    async put(meta, data) { this.mem[meta.id] = { meta, data: JSON.stringify(data) }; },
    async remove(id) { delete this.mem[id]; },
  };

  let adapter = null;
  let saving = false, again = false, timer = null;

  UZ.Save = {
    get adapterName() { return adapter ? adapter.name : '—'; },
    get persistent() { return adapter && adapter.name !== 'memoria'; },
    registerAdapter(a) { adapter = a; },
    async init() {
      for (const a of [IDBAdapter, LSAdapter, MemAdapter]) {
        try { await a.init(); adapter = a; return a.name; } catch (e) { /* tenta o próximo */ }
      }
    },
    metaOf(S) {
      const p = S.player;
      return {
        id: S.meta.id, nome: p.artName, day: S.time.day, money: Math.round(p.money),
        fans: Math.round(p.fans), savedAt: Date.now(), createdAt: S.meta.createdAt, version: S.meta.version,
        look: p.look,
      };
    },
    async list() { const l = await adapter.list(); return l.sort((a, b) => b.savedAt - a.savedAt); },
    async load(id) {
      const data = await adapter.load(id);
      if (!data) return null;
      return UZ.Save.migrate(data);
    },
    async remove(id) { await adapter.remove(id); },
    // salva imediatamente (encadeia se já houver um salvamento em curso)
    async now() {
      const S = UZ.S(); if (!S || !S.player) return;
      if (saving) { again = true; return; }
      saving = true;
      try {
        UZ.syncRng();
        S.meta.savedAt = Date.now();
        await adapter.put(UZ.Save.metaOf(S), S);
        UZ.bus.emit('saved', { at: S.meta.savedAt });
      } catch (e) {
        console.error('Falha ao salvar', e);
        UZ.bus.emit('saveError', e);
      } finally {
        saving = false;
        if (again) { again = false; UZ.Save.now(); }
      }
    },
    // salvamento automático com debounce
    auto(ms = 600) { clearTimeout(timer); timer = setTimeout(() => UZ.Save.now(), ms); },
    // migrações de versões futuras do save
    migrate(data) {
      if (!data.meta) throw new Error('save inválido');
      data.meta.version = data.meta.version || 1;
      // exemplo de migração: if (data.meta.version < 2) { ...; data.meta.version = 2; }
      const blank = UZ.blankState();
      for (const k of Object.keys(blank)) if (data[k] === undefined) data[k] = blank[k];
      return data;
    },
    // exportar / importar como texto (o navegador do artefato bloqueia downloads)
    exportCode(S) {
      UZ.syncRng();
      const json = JSON.stringify(S, compact);
      return 'UNDERZ1:' + btoa(unescape(encodeURIComponent(json)));
    },
    importCode(code) {
      code = String(code || '').trim();
      if (!code.startsWith('UNDERZ1:')) throw new Error('Código de save inválido.');
      const json = decodeURIComponent(escape(atob(code.slice(8))));
      const data = UZ.Save.migrate(JSON.parse(json));
      data.meta.id = 'c' + Date.now().toString(36);
      return data;
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
