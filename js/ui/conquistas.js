/* UNDERZ — CONQUISTAS (estrela do HUD): metas da carreira como parede de adesivos, cumpridas e por cumprir. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const IC = { g_letra: 'livro', g_batalha: 'mic', g_single: 'disco', g_1k: 'user', g_openmic: 'mic', g_show: 'show', g_titulo: 'coroa', g_5k: 'users', g_ep: 'disco', g_clipe: 'camera', g_parada: 'chart', g_mob: 'users', g_casa: 'casa', g_contrato: 'selo', g_25k: 'fogo', g_estadual: 'trofeu', g_evento: 'ticket', g_festival: 'show', g_100k: 'fogo', g_premio: 'trofeu', g_negocio: 'marca', g_imovel: 'chave', g_1m: 'coroa', g_numero1: 'chart', g_20mil: 'show', g_nacional: 'trofeu', g_classico: 'disco', g_amor: 'heart', g_elenco: 'users', g_200m: 'fogo', g_10premios: 'trofeu', g_mansao: 'chave', g_3m: 'fogo', g_topo: 'coroa' };
  const FAS = { g_1k: 1e3, g_5k: 5e3, g_25k: 25e3, g_100k: 1e5, g_1m: 1e6, g_3m: 3e6 };
  const LBL = { well: 'bem-estar', resp: 'respeito', skill: 'habilidade', pop: 'popularidade', fans: 'seguidores' };
  const premio = (g) => Object.keys(g.r || {}).map((k) => `+${String(g.r[k]).replace('.', ',')} ${LBL[k] || k}`).join(', ');

  const Conq = {
    open() { UI.open({ title: 'Conquistas', cls: 'conquistas-ov', render: (el, panel) => Conq.render(el, panel) }); },
    render(el) {
      const st = S(), done = st.flags.goals || {}, T = UZ.Game.GOALS;
      const feitas = T.filter((g) => done[g.id] != null).sort((a, b) => done[a.id] - done[b.id]);
      const prox = UZ.Game.goalsView(3).filter((g) => done[g.id] == null), depois = T.filter((g) => done[g.id] == null && !prox.includes(g));
      const ad = (g, i, cls) => h('li.cqt-ad' + (cls === 'on' ? '.on.v' + (i % 4) : cls ? '.' + cls : ''), icon(IC[g.id] || 'star', 'ic'), h('b', g.t),
        cls === 'on' ? h('span.cqt-dia.mono', U.fmtDate(done[g.id])) : cls && FAS[g.id] ? h('span.cqt-fio', { role: 'img', 'aria-label': `${U.full(st.player.fans)} de ${U.full(FAS[g.id])}` }, h('i', { style: { transform: `scaleX(${U.clamp(st.player.fans / FAS[g.id], 0.01, 1)})` } })) : null,
        h('span.cqt-r', premio(g)));
      const muro = (chave, l) => () => UI.paginas('cqt-' + chave, l, { tag: 'ul', cls: 'cqt-muro' }), pr = st.player.awards || [], falta = prox.length + depois.length;
      el.append(Conq.placar(feitas, T), UI.abas('conquistas', [
        falta ? { id: 'falta', t: 'Por fazer', n: falta, render: muro('falta', [...prox.map((g, i) => ad(g, i, 'mira')), ...depois.map((g, i) => ad(g, i, ''))]) } : null,
        feitas.length ? { id: 'feitas', t: 'Feitas', n: feitas.length, render: muro('feitas', feitas.slice().reverse().map((g, i) => ad(g, i, 'on'))) } : null,
        pr.length ? { id: 'premios', t: UZ.DATA.awardsName, n: pr.length, render: () => Conq.premios(pr) } : null]));
    },

    placar(feitas, T) {
      const n = feitas.length, t = T.length;
      return h('section.cqt-placar', h('div.cqt-n.mono', n, h('small', 'de ' + t)), h('div.cqt-tubo', { role: 'img', 'aria-label': `${n} de ${t} conquistas` }, T.map((_, i) => h('i' + (i < n ? '.on' : '')))));
    },

    premios(l) {
      // "2028 — MC de Batalha do Ano" agrupado por categoria
      const por = {};
      l.forEach((a) => { const [ano, ...n] = String(a).split(' — '); const k = n.join(' — ') || a; (por[k] = por[k] || []).push(n.length ? ano : ''); });
      return UI.paginas('cqt-premios', Object.entries(por).sort((a, b) => b[1].length - a[1].length).map(([n, anos]) => h('li', icon('trofeu', 'ic'), h('div', h('h3', n), h('p.mono', anos.filter(Boolean).join(', '))), anos.length > 1 ? h('span.cqt-x.mono', anos.length + 'x') : null)), { tag: 'ul', cls: 'cqt-premios' });
    },
  };
  UZ.ConquistasUI = Conq;
})(typeof window !== 'undefined' ? window : globalThis);
