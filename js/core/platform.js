/* UNDERZ — Serviços de plataforma (pontos de extensão comerciais).
 * Nesta versão TUDO roda localmente e sem cobrança. Estes contratos existem
 * para que autenticação, armazenamento remoto, desbloqueio pago e afiliados
 * possam ser conectados depois sem tocar nos sistemas de jogo.
 *
 *  auth        -> currentUser(), signIn(), signOut()
 *  cloud       -> um adaptador para UZ.Save.registerAdapter (list/load/put/remove)
 *  entitlement -> hasFullVersion(), limits() — consultado antes de recursos pagos
 *  affiliates  -> attributeVisit(code) — registra a origem de uma visita
 *
 * Nenhuma interface comercial é exibida ao jogador nesta versão.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});

  UZ.Platform = {
    env: 'local',
    auth: {
      currentUser: () => ({ id: 'local', anon: true }),
      signIn: async () => { throw new Error('Autenticação não configurada nesta versão.'); },
      signOut: async () => {},
    },
    cloud: null, // ex.: { name:'nuvem', init, list, load, put, remove }
    entitlement: {
      hasFullVersion: () => true, // versão local: acesso completo
      limits: () => ({ maxCampaigns: Infinity }),
    },
    affiliates: {
      code: null,
      attributeVisit(code) { this.code = code || null; }, // apenas memória local
    },
  };

  // Registro de modos de início. 'real' (artistas reais autorizados) será
  // habilitado quando houver dados aprovados em UZ.DATA.realArtists.
  UZ.StartModes = {
    custom: { id: 'custom', nome: 'Criar artista', enabled: true },
    real: { id: 'real', nome: 'Artista real', enabled: false, requires: 'UZ.DATA.realArtists' },
  };
})(typeof window !== 'undefined' ? window : globalThis);
