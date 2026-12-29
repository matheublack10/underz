/* UNDERZ — app do celular: noticias (zine da cena, xerox preto no branco) */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, st = Phone.state;

  const CAT = { viral: 'Viral', parada: 'Parada', lancamento: 'Lançamento', treta: 'Treta', cena: 'Cena', tendencia: 'Tendência', premio: 'Prêmio', negocios: 'Negócios', evento: 'Evento', vida: 'Vida', polemica: 'Polêmica', show: 'Show', batalha: 'Batalha', mob: 'MOB' };
  const cat = (n) => CAT[n.cat] || n.cat;

  /** quem aparece na manchete: você ou o artista com o nome mais longo citado */
  function citado(n) {
    const s = S(), p = s.player;
    if (n.title.includes(p.artName)) return h('span.not-foto', { 'aria-hidden': 'true', html: UZ.Art.avatar(p.look, UZ.Art.outfit(p)) });
    const txt = n.title + ' ' + (n.body || '');
    let c = null;
    Object.values(s.chars).forEach((x) => { if (x.art && x.nome && txt.includes(x.nome) && (!c || x.nome.length > c.nome.length)) c = x; });
    return c ? h('span.not-foto', { 'aria-hidden': 'true', html: UZ.Art.avatar(c.look, {}) }) : null;
  }
  const linha = (n, dia) => h('div.not-linha', h('b', cat(n)), ` ${n.src}${dia ? ' • ' + U.fmtDate(n.d, { short: true }) : ''}`);

  // ---------------- NOTÍCIAS ----------------
  APPS.noticias = {
    tabs: () => [{ id: 'todas', label: 'Todas' }, { id: 'voce', label: 'Sobre você' }],
    render(b) {
      const s = S(), name = s.player.artName, hoje = s.time.day;
      s.notes.forEach((n) => { if (n.app === 'noticias') n.read = true; });
      const sobreMim = (n) => n.title.includes(name) || (n.body || '').includes(name);
      let list = s.news;
      if (st.tab === 'voce') list = list.filter(sobreMim);
      list = list.slice(0, 30);
      if (!list.length) return b.append(h('div.not-vazio', h('p.disp', st.tab === 'voce' ? 'Nenhuma linha' : 'Página em branco'), h('p', st.tab === 'voce' ? 'A imprensa ainda não fala de você.' : 'Sem notícias.')));

      // capa: a notícia mais nova; se saiu algo sobre você nos últimos 3 dias, você é a capa
      const capa = list.find((n) => hoje - n.d <= 3 && sobreMim(n)) || list[0];
      const resto = list.filter((n) => n !== capa);
      const marca = (n) => (st.tab !== 'voce' && sobreMim(n) ? '.eu' : '');
      const foto = citado(capa);
      b.append(UI.paginas('fone-not-' + st.tab, [h('article.not-capa' + marca(capa) + (foto ? '' : '.sem-foto'), foto,
        h('div.not-capa-txt', linha(capa, true), h('h3', capa.title), capa.body ? h('p', capa.body) : null)),
        resto.map((n) => h('article.not-media' + marca(n), citado(n), h('div', linha(n, true), h('h4', n.title), n.body ? h('p', n.body) : null)))], { cls: 'not-pag' }));
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
