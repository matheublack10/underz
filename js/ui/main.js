/* UNDERZ — inicialização: persistência, tema, retomada após recarga
 * (snapshot do ambiente de artefato), notificações com som e tela inicial.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const UI = UZ.UI;

  // preferência de movimento reduzido (Configurações)
  function calmo() { try { if (localStorage.getItem('underz.calmo') === '1') document.documentElement.dataset.calmo = ''; } catch (e) { /* ok */ } }

  // som e toast para notificações importantes
  UZ.bus.on('note', (n) => {
    if (!n || !UZ.S() || !UZ.S().player) return;
    if (n.tone === 'good' && n.app !== 'zap') UZ.Audio.sfx('good');
    if (n.tone === 'bad') UZ.Audio.sfx('bad');
  });
  let lastCash = 0;
  UZ.bus.on('money', (d) => { const n = Date.now(); if (d && d.v > 0 && d.cat !== 'outros' && n - lastCash > 1500 && UZ.S() && UZ.S().player) { lastCash = n; UZ.Audio.sfx('cash'); } });
  // avisa uma vez, não a cada salvamento; volta a valer se o save funcionar e cair de novo
  let avisou = false;
  UZ.bus.on('saved', () => { avisou = false; });
  UZ.bus.on('saveError', () => { if (avisou) return; avisou = true; UI.toast('Este navegador não está guardando sua campanha. Abra o jogo no Safari ou no Chrome, numa aba normal. Para não perder, exporte o código na engrenagem.', 'bad'); });

  // destrava o áudio no primeiro toque (política dos navegadores)
  const unlock = () => { UZ.Audio.init(); document.removeEventListener('pointerdown', unlock); document.removeEventListener('keydown', unlock); };
  document.addEventListener('pointerdown', unlock);
  document.addEventListener('keydown', unlock);

  // salva ao esconder a aba
  document.addEventListener('visibilitychange', () => { if (document.hidden && UZ.S() && UZ.S().player) UZ.Save.now(); });

  async function start(hot) {
    calmo();
    await UZ.Save.init();
    // recarga a quente do artefato: retoma a campanha aberta
    if (hot && hot.campaign) {
      try { if (await UZ.Game.load(hot.campaign)) return UZ.Hub.mount(); } catch (e) { /* cai na tela inicial */ }
    }
    UZ.Screens.title();
    UZ.Screens.avisoNavegador();
  }

  const hotApi = G.claude && G.claude.hot;
  if (hotApi && hotApi.snapshot) hotApi.snapshot(() => ({ campaign: UZ.S() && UZ.S().player ? UZ.S().meta.id : null }));
  if (hotApi && hotApi.ready) hotApi.ready(start); else start((hotApi && hotApi.data) || {});
})(typeof window !== 'undefined' ? window : globalThis);
