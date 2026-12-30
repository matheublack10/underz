/* UNDERZ — Estado central e barramento de eventos.
 * Existe UM único objeto de estado por campanha (UZ.S()). Nenhum aplicativo
 * guarda cópia própria: todas as telas leem daqui através dos sistemas.
 * Os sistemas comunicam acontecimentos de domínio pelo barramento (UZ.bus),
 * e outros sistemas (mídia, relações, eventos) reagem a eles.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  let S = null;

  UZ.S = () => S;
  UZ.setState = (s) => {
    S = s;
    if (s && s.meta && s.meta.rng != null) UZ.RNG.s = s.meta.rng;
  };

  // ----- barramento -----
  const subs = {};
  UZ.bus = {
    on(evt, fn) { (subs[evt] = subs[evt] || []).push(fn); return () => this.off(evt, fn); },
    off(evt, fn) { subs[evt] = (subs[evt] || []).filter((f) => f !== fn); },
    emit(evt, data) {
      (subs[evt] || []).forEach((fn) => {
        try { fn(data); } catch (e) { console.error('[bus]', evt, e); }
      });
      (subs['*'] || []).forEach((fn) => { try { fn(evt, data); } catch (e) { console.error(e); } });
    },
  };

  // grava o estado do RNG no save antes de persistir
  UZ.syncRng = () => { if (S) S.meta.rng = UZ.RNG.s; };

  // estado vazio de uma campanha
  UZ.blankState = function () {
    return {
      meta: { id: null, version: UZ.CFG.SAVE_VERSION, createdAt: Date.now(), savedAt: 0, seed: 0, rng: 0, nextId: 1, mode: 'custom' },
      time: { day: 0, routine: null, autoRunning: false },
      player: null,
      chars: {},
      rel: {},
      orgs: {},
      songs: {},
      projects: {},
      cena: { rel: {}, mem: {}, conf: [], al: {} }, // produtoras: relações, motivos, brigas e alianças
      prodProjects: {}, // projetos da sua produtora: mesma forma dos seus, com org e artistas
      cal: [],
      cityEvents: [],
      offers: [],
      pending: [],
      notes: [],
      feed: [],
      news: [],
      zap: {},
      ledger: [],
      ledgerMonthly: {},
      txIds: {},
      eventLog: {},
      charts: { week: [], artists: [], lastWeek: -1, history: {} },
      awards: [],
      canal: UZ.YouClip ? UZ.YouClip.vazio() : {}, // seu canal no YouClip
      trends: { genre: {}, theme: {}, label: '' },
      history: [],
      stats: {},
      flags: {},
      daily: {},
      timers: [],
      venueRep: {},
      ownEvents: [],
      eventHistory: [],
      yearStart: null,
      cityGenUntil: -1,
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);
