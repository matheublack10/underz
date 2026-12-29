/* UNDERZ — CONFIGURAÇÕES (engrenagem do HUD): som, movimento, salvar, backup, ajuda e sair. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const UI = UZ.UI, h = UI.h, icon = UI.icon;
  const salvar = async () => { UZ.syncRng(); await UZ.Save.now(); };
  const Config = {
    calmo(v) { const r = document.documentElement; if (v) r.dataset.calmo = ''; else delete r.dataset.calmo; try { localStorage.setItem('underz.calmo', v ? '1' : '0'); } catch (e) { /* ok */ } },
    open() {
      UI.modal((box, close) => {
        // interruptor: muda no lugar, sem fechar a janela
        const chave = (nome, det, le, muda) => {
          const b = h('button.cfg-chave', { role: 'switch', onclick: () => { muda(!le()); pinta(); } },
            h('span', h('b', nome), h('small', det)), h('i.cfg-inter', { 'aria-hidden': 'true' }));
          const pinta = () => b.setAttribute('aria-checked', le() ? 'true' : 'false');
          pinta();
          return b;
        };
        const linha = (ic, t, fn) => h('button.cfg-linha', { onclick: fn }, icon(ic), h('span', t));
        box.append(
          h('header.cfg-cab', h('h2', 'Configurações'), h('button.cfg-x', { 'aria-label': 'Fechar', onclick: close })),
          h('div.cfg-chaves',
            chave('Som', 'Efeitos e batidas dos minigames', () => !UZ.Audio.muted, (v) => UZ.Audio.setMuted(!v)),
            chave('Reduzir animações', 'Telas trocam sem movimento', () => 'calmo' in document.documentElement.dataset, (v) => Config.calmo(v))),
          h('div.cfg-acoes',
            linha('save', 'Salvar agora', async () => { await salvar(); UI.toast('Campanha salva.', 'good'); close(); }),
            linha('send', 'Exportar campanha (código de backup)', () => { close(); UZ.Screens.exportModal(); }),
            linha('livro', 'Como jogar', () => { close(); UZ.HelpUI.open(); }),
            linha('out', 'Salvar e voltar ao menu inicial', () => UI.ask('Voltar ao menu?', 'Sua campanha é salva antes de sair. Dá para continuar depois pela tela inicial.', async () => { await salvar(); close(); UI.closeAll(); UZ.Screens.title(); }, { yes: 'Salvar e sair', no: 'Ficar' }))),
          h('p.cfg-nota', `Salvamento: ${UZ.Save.persistent ? 'automático neste navegador' : 'apenas nesta sessão; exporte o código para não perder'}.`));
      }, { cls: 'config' });
    },
  };
  UZ.ConfigUI = Config;
})(typeof window !== 'undefined' ? window : globalThis);
