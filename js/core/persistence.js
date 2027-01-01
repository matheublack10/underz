/* UNDERZ — Persistência de campanhas.
 * Interface única (UZ.Save) sobre adaptadores intercambiáveis:
 *   IndexedDB (preferido) -> localStorage -> memória (último recurso).
 * O Safari pode derrubar o IndexedDB com a página aberta: se um lugar falha, o save reconecta,
 * tenta de novo e passa para o próximo. Ao abrir, vale sempre a cópia mais recente.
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

  const prazo = (p, ms, nome) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error('timeout ' + nome)), ms); p.then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); }); });

  const IDBAdapter = {
    name: 'indexeddb', db: null,
    init() {
      this.solta();
      return prazo(new Promise((res, rej) => {
        if (typeof indexedDB === 'undefined') return rej(new Error('sem indexedDB'));
        let req;
        try { req = indexedDB.open(DB_NAME, 1); } catch (e) { return rej(e); }
        req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }); };
        req.onsuccess = () => {
          const db = req.result; this.db = db;
          db.onclose = () => { if (this.db === db) this.db = null; };
          db.onversionchange = () => db.close();
          res();
        };
        req.onerror = () => rej(req.error);
        req.onblocked = () => rej(new Error('idb bloqueado'));
      }), 4000, 'idb');
    },
    solta() { try { if (this.db) this.db.close(); } catch (e) { /* já caiu */ } this.db = null; },
    /** uma operação completa; se a conexão caiu, reabre e tenta mais uma vez */
    async faz(mode, op) {
      const uma = () => prazo(new Promise((res, rej) => {
        const t = this.db.transaction(STORE, mode), req = op(t.objectStore(STORE));
        t.oncomplete = () => res(req.result);
        t.onerror = () => rej(t.error || req.error); t.onabort = () => rej(t.error || req.error || new Error('idb interrompido'));
      }), 6000, 'idb');
      if (!this.db) await this.init();
      try { return await uma(); } catch (e) { await this.init(); return uma(); }
    },
    async list() { return (await this.faz('readonly', (o) => o.getAll())).map((r) => r.meta); },
    async load(id) { const r = await this.faz('readonly', (o) => o.get(id)); return r ? r.data : null; },
    async put(meta, data) { await this.faz('readwrite', (o) => o.put({ id: meta.id, meta, data })); },
    async remove(id) { await this.faz('readwrite', (o) => o.delete(id)); },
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

  /** o banco abre mas pode recusar gravar: escreve e apaga um registro do tamanho de um save, na mesma operação */
  const SONDA = 600000; // letras
  const sonda = () => IDBAdapter.faz('readwrite', (o) => { o.put({ id: '_sonda', meta: { id: '_sonda', savedAt: 0 }, data: 'x'.repeat(SONDA) }); return o.delete('_sonda'); });

  /** navegador embutido em outro aplicativo (WhatsApp, Instagram...): guarda os dados separado do Safari/Chrome e pode apagar tudo */
  function interno() {
    const ua = navigator.userAgent || '', app = [[/WhatsApp/i, 'WhatsApp'], [/Instagram/i, 'Instagram'], [/FBAN|FBAV|FB_IAB|Messenger/i, 'Facebook'], [/TikTok|musical_ly|BytedanceWebview/i, 'TikTok'], [/Telegram/i, 'Telegram'], [/Twitter/i, 'X'], [/Snapchat/i, 'Snapchat'], [/Line\//i, 'Line']].find((x) => x[0].test(ua));
    if (app) return app[1];
    if (G.claude) return null; // página do artefato
    if (/; wv\)/.test(ua)) return 'outro aplicativo';
    const ios = /iPhone|iPad|iPod/.test(ua);
    return ios && /AppleWebKit/.test(ua) && !/Safari\//.test(ua) && !navigator.standalone ? 'outro aplicativo' : null;
  }

  const LUGARES = [IDBAdapter, LSAdapter, MemAdapter];
  let adapter = null;
  /** todas as cópias que dá para ler, da mais nova para a mais velha */
  async function copias() {
    const l = await Promise.all(LUGARES.map(async (a) => { try { return (await a.list()).map((meta) => ({ a, meta })); } catch (e) { return []; } }));
    return l.flat().sort((x, y) => y.meta.savedAt - x.meta.savedAt);
  }
  /** grava no primeiro lugar que aceitar */
  async function grava(meta, data) {
    let erro = null;
    for (const a of LUGARES) {
      try { await a.put(meta, data); } catch (e) { erro = e; console.warn('Save: ' + a.name + ' falhou', e); continue; }
      adapter = a;
      // a cópia de reserva ficou velha: libera o espaço
      if (a !== LSAdapter && a !== MemAdapter) { try { if (LSAdapter.idx().some((m) => m.id === meta.id)) await LSAdapter.remove(meta.id); } catch (e) { /* ok */ } }
      if (a === MemAdapter) throw erro || new Error('sem armazenamento');
      return;
    }
  }
  let saving = false, again = false, timer = null;

  UZ.Save = {
    get adapterName() { return adapter ? adapter.name : '—'; },
    get persistent() { return adapter && adapter.name !== 'memoria'; },
    interno,
    registerAdapter(a) { LUGARES.unshift(a); adapter = a; },
    async init() {
      try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* opcional */ }
      for (const a of LUGARES) {
        try { await a.init(); if (a === IDBAdapter) await sonda(); adapter = a; return a.name; } catch (e) { /* tenta o próximo */ }
      }
    },
    metaOf(S) {
      const p = S.player;
      return {
        id: S.meta.id, nome: p.artName, day: S.time.day, money: Math.round(p.money),
        fans: Math.round(p.fans), savedAt: Date.now(), createdAt: S.meta.createdAt, version: S.meta.version,
        look: Object.assign({}, p.look, { roupas: Object.assign({}, p.look.roupas, UZ.Visual.roupasDo(p)) }), // capa e lista de campanhas já com a roupa do dia
      };
    },
    async list() { const vistos = new Set(); return (await copias()).filter((c) => !vistos.has(c.meta.id) && vistos.add(c.meta.id)).map((c) => c.meta); },
    async load(id) {
      for (const c of await copias()) {
        if (c.meta.id !== id) continue;
        try { const data = await c.a.load(id); if (data) return UZ.Save.migrate(data); } catch (e) { console.warn('Save: cópia ilegível em ' + c.a.name, e); }
      }
      return null;
    },
    async remove(id) { for (const c of await copias()) if (c.meta.id === id) await c.a.remove(id); },
    // salva imediatamente (encadeia se já houver um salvamento em curso)
    async now() {
      const S = UZ.S(); if (!S || !S.player) return;
      if (saving) { again = true; return; }
      saving = true;
      try {
        UZ.syncRng();
        S.meta.savedAt = Date.now();
        await grava(UZ.Save.metaOf(S), S);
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
      if (data.meta.version < 2) {
        // v2: plays da semana que nunca saíam da conta, preço pago na roupa (os de luxo subiram) e designers reajustados
        Object.values(data.songs || {}).forEach((s) => { if (Array.isArray(s.d7)) s.w = s.d7.reduce((a, b) => a + (b || 0), 0); });
        const era = { c24: 6900, c31: 9800, c32: 28000, c35: 18500, c36: 64000, c46: 16000 };
        ((data.player && data.player.wardrobe) || []).forEach((w) => { if (w.price == null && era[w.itemId]) w.price = era[w.itemId]; });
        Object.values(data.chars || {}).forEach((c) => { const n = c.pro && c.pro.role === 'designer' && UZ.DATA.pros.find((x) => x.role === 'designer' && x.nome === c.nome); if (n) { c.pro.skill = n.skill; c.pro.price = n.price; } });
        data.meta.version = 2;
      }
      if (data.meta.version < 3) {
        // v3: o mesmo MC de batalha aparecia várias vezes nos contatos; fica só a relação mais forte de cada um
        const rel = data.rel || {}, zap = data.zap || {}, por = {};
        Object.keys(rel).forEach((id) => { const c = (data.chars || {})[id]; if (c && c.role === 'artista_batalha') (por[c.nome] = por[c.nome] || []).push(id); });
        Object.values(por).forEach((ids) => ids.sort((a, b) => !!rel[b].dating - !!rel[a].dating || Math.abs(rel[b].aff) - Math.abs(rel[a].aff)).slice(1).forEach((id) => { if (!rel[id].dating && !rel[id].ex && !(zap[id] && (zap[id].length || (zap[id].msgs || []).length))) delete rel[id]; }));
        data.meta.version = 3;
      }
      if (data.meta.version < 4) {
        // v4: a produtora ganhou caixa, nível, contratos, equipe e estrutura
        UZ.Prod.migra(data);
        data.pending = (data.pending || []).filter((x) => x.id !== 'produtora_aumento');
        data.meta.version = 4;
      }
      if (data.meta.version < 5) { UZ.YouClip.migra(data); data.meta.version = 5; } // v5: YouClip
      if (data.meta.version < 6) { UZ.Visual.migra(data); data.meta.version = 6; } // v6: avatares novos
      if (data.meta.version < 7 && data.player) {
        // v7: só existem as 7 casas do jogo, todas de aluguel. Cada morada antiga vira a mais próxima e imóvel comprado volta em dinheiro pelo preço pago
        const p = data.player, VIRA = { h_republica: 'h_barraco', h_kit_leste: 'h_kitnet', h_kit_centro: 'h_kitnet', h_apto_norte: 'h_goma', h_apto_sul: 'h_goma', h_casa_leste: 'h_goma', h_apto_compra: 'h_goma', h_studio_oeste: 'h_foda', h_varanda: 'h_foda', h_sobrado: 'h_foda', h_loft: 'h_foda', h_cob_aluguel: 'h_casarao', h_alto: 'h_casarao', h_cobertura: 'h_mansao', h_mansao: 'h_mansao' };
        p.homeId = VIRA[p.homeId] || 'h_familia';
        const volta = (p.ownedHomes || []).reduce((a, o) => a + (o.price || 0), 0);
        if (volta) { p.money += volta; (data.ledger = data.ledger || []).unshift({ id: 'v7_imoveis', d: data.time.day, v: volta, c: 'venda', desc: 'Imóveis devolvidos pelo preço pago' }); }
        delete p.ownedHomes;
        data.meta.version = 7;
      }
      if (data.meta.version < 8 && data.player) {
        // v8: o home studio saiu do jogo. O equipamento comprado volta em dinheiro (o microfone de quem nasceu Rato de estúdio era de graça)
        const p = data.player, PAGO = { sg_mic: p.beatmaker ? 0 : 420, sg_int: 590, sg_fone: 350, sg_midi: 1100, sg_acust: 1800, sg_monit: 4900, sg_valv: 7900 };
        const volta = (p.gear || []).reduce((a, id) => a + (PAGO[id] || 0), 0);
        if (volta) { p.money += volta; (data.ledger = data.ledger || []).unshift({ id: 'v8_estudio', d: data.time.day, v: volta, c: 'venda', desc: 'Equipamento do home studio devolvido pelo preço pago' }); }
        delete p.gear; delete p.studioXp;
        data.pending = (data.pending || []).filter((x) => x.id !== 'equipamento_roubado');
        data.meta.version = 8;
      }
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
