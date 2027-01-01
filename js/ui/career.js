/* UNDERZ — SUA CARREIRA: visão geral, projetos (criação e produção faixa a
 * faixa), discografia, propostas, gravadoras e produtora, MOB, negócios e
 * equipe. Tudo aqui chama os managers; nada é guardado na tela.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const TYPE = { single: 'Single', ep: 'EP', album: 'Álbum' };
  const STAGE = { letra: 'Letra', beat: 'Beat', gravacao: 'Gravação', mix: 'Mix', feat: 'Feat', pronta: 'Pronta' };
  const where = (id) => { const p = UZ.World.poi(id); return p ? p.nome : id === 'label' ? 'Estúdio do contrato' : id === 'produtora' ? 'Estúdio da produtora' : id === 'home' ? 'Celular' : '—'; };
  UI.whereName = where;

  const CareerUI = {
    panel: null,
    open(tab) {
      if (CareerUI.panel && UI.stack.includes(CareerUI.panel)) { if (tab) CareerUI.panel.tab = tab; CareerUI.panel.draw(); return; }
      CareerUI.panel = UI.open({
        title: 'Sua carreira', cls: 'carreira-ov',
        meta: () => (CareerUI.panel && CareerUI.panel.tab === 'financas' ? '' : U.money(Math.round(S().player.money))),
        tabs: () => [
          { id: 'geral', label: 'Visão geral' },
          { id: 'mob', label: UZ.Mob.mine() ? 'Sua MOB' : 'MOB' },
          { id: 'projetos', label: 'Projetos', badge: Object.values(S().projects).filter((p) => p.status === 'producao').length || null },
          { id: 'disco', label: 'Discografia' },
          { id: 'propostas', label: 'Propostas', badge: UZ.Career.offers().length || null },
          { id: 'selos', label: 'Gravadoras' },
          { id: 'produtora', label: 'Produtora', badge: UZ.ProdUI.avisos() || null },
          { id: 'negocios', label: 'Marca' },
          { id: 'equipe', label: 'Equipe' },
          { id: 'financas', label: 'Finanças' },
        ],
        tab: tab || 'geral',
        render: (el, panel) => {
          // a produtora aberta tem tela própria: a aba é a porta
          if (panel.tab === 'produtora' && UZ.Prod.minha()) { panel.tab = panel._antes || 'geral'; panel.draw(); return UZ.ProdUI.open(); }
          panel._antes = panel.tab;
          CareerUI.casca(panel); (CareerUI['t_' + panel.tab] || CareerUI.t_geral)(el, panel);
        },
      });
    },
    /** abre direto na tela de um projeto */
    projeto(pid) { CareerUI.open('projetos'); CareerUI.panel.sub = pid; CareerUI.panel.draw(); },
    /** junta cabeçalho e abas numa coluna (PC) ou faixa rolável (celular) e mantém a aba ativa à vista */
    casca(panel) {
      const el = panel.el, tabs = el.querySelector('.tabs');
      if (!tabs) return;
      const mais = h('button.car-mais', { 'aria-label': 'Ver mais abas', tabindex: '-1', onclick: () => tabs.scrollBy({ left: tabs.clientWidth * 0.7, behavior: 'smooth' }) }, icon('back'));
      const faixa = h('div.car-faixa');
      el.prepend(h('div.car-lado', el.querySelector('.ph'), faixa));
      faixa.append(tabs, mais);
      const medir = () => {
        panel._tx = tabs.scrollLeft;
        faixa.classList.toggle('tem-antes', tabs.scrollLeft > 6);
        faixa.classList.toggle('tem-mais', tabs.scrollLeft + tabs.clientWidth < tabs.scrollWidth - 6);
      };
      tabs.addEventListener('scroll', medir, { passive: true });
      const on = tabs.querySelector('.tab.on');
      tabs.scrollLeft = panel._tx || 0;
      const nova = panel._aba !== panel.tab;
      if (nova) panel._quando = Date.now();
      // redesenho no meio da rolagem animada: termina de levar a aba ativa ao centro
      if (on && (nova || Date.now() - panel._quando < 900)) {
        const calmo = document.documentElement.hasAttribute('data-calmo') || matchMedia('(prefers-reduced-motion: reduce)').matches;
        const x = on.offsetLeft - (tabs.clientWidth - on.offsetWidth) / 2;
        tabs.scrollTo({ left: x, behavior: nova && panel._aba && !calmo ? 'smooth' : 'auto' });
      }
      // PC com janela baixa: a coluna rola na vertical
      if (on && tabs.scrollHeight > tabs.clientHeight + 4) tabs.scrollTop = on.offsetTop - tabs.clientHeight / 2;
      // a troca de aba recria os botões: devolve o foco para quem navega por teclado
      if (on && panel._aba && panel._aba !== panel.tab && document.activeElement === document.body) on.focus({ preventScroll: true });
      panel._aba = panel.tab;
      medir();
    },
  };

  UZ.CareerUI = CareerUI;
})(typeof window !== 'undefined' ? window : globalThis);
