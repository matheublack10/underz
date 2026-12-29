/* UNDERZ — app do celular: musicton (parada, artistas e busca) */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, st = Phone.state;

  // ---------------- peças ----------------
  const minha = (so) => so.a === 'player' || (so.f || []).includes('player');
  const quem = (so) => [UZ.Chars.name(so.a)].concat((so.f || []).map(UZ.Chars.name)).join(' feat. ');
  const estilo = (id) => (UZ.DATA.styles[id] ? UZ.DATA.styles[id].nome : '');
  const posNaParada = (id) => (S().charts.week || []).find((e) => e.sid === id);

  /** capa gerada + tratamento gráfico; faixas do mesmo disco dividem a mesma arte */
  function capa(so, cls) {
    const chave = so.p || so.id;
    const el = UI.cover(chave, so.t);
    let x = 7; for (const c of String(chave)) x = (x * 33 + c.charCodeAt(0)) >>> 0;
    el.classList.add('mus-capa', 'mus-arte' + (x % 5));
    if (cls) el.classList.add(cls);
    el.setAttribute('aria-hidden', 'true');
    return el;
  }
  function retrato(id, cls) {
    const c = S().chars[id], p = S().player;
    const eu = id === 'player';
    if (!eu && !c) return null;
    return h('span.mus-retrato' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true', html: UZ.Art.avatar(eu ? p.look : c.look, eu ? UZ.Art.outfit(p) : {}) });
  }
  function abrirArtista(id) {
    if (id === 'player') { st.tab = 'voce'; st.opt = {}; return Phone.redraw(); }
    st.opt = { artist: id };
    Phone.redraw();
  }
  function variacao(e) {
    if (!e.prev) return h('span.mus-mv.novo', 'Novo');
    const mv = e.prev - e.pos;
    if (!mv) return h('span.mus-mv', h('span.sr', 'manteve a posição'), h('span', { 'aria-hidden': 'true' }, '='));
    return h('span.mus-mv' + (mv > 0 ? '.sobe' : '.desce'), h('span.sr', mv > 0 ? 'subiu' : 'desceu'), Math.abs(mv));
  }
  function onda(hist) {
    const v = (hist || []).slice(-30);
    if (v.length < 2) return null;
    const max = Math.max(1, ...v);
    const pts = v.map((n, i) => `${((i / (v.length - 1)) * 100).toFixed(1)},${(30 - (n / max) * 27).toFixed(1)}`).join(' ');
    return h('span.mus-onda', { html: `<svg viewBox="0 0 100 31" preserveAspectRatio="none" role="img" aria-label="Streams por dia, últimos ${v.length} dias"><polygon points="0,31 ${pts} 100,31"/><polyline points="${pts}"/></svg>` });
  }
  const numero = (v, rot) => h('div', h('b', v), h('span', rot));

  /** linha de catálogo: todos os números da faixa */
  function faixa(so, opt = {}) {
    const pos = posNaParada(so.id);
    const eu = minha(so);
    return h('div.mus-faixa' + (opt.dest ? '.dest' : '') + (opt.marca && eu ? '.sua' : ''),
      capa(so),
      h('div.mus-txt',
        h('b.mus-nome', so.t),
        opt.solo && !(so.f || []).length && so.a === opt.solo ? null : h('span.mus-art', quem(so)),
        h('span.mus-info', h('span', `${U.num(so.w)}/semana •`), ' ', h('span', `qualidade ${so.q} •`), ' ', h('span', `refrão ${so.h}`)),
        pos || so.vir || so.rad ? h('span.mus-selos',
          pos ? h('span.chip.red', `#${pos.pos} na parada`) : null,
          so.vir ? h('span.chip.ink', 'Viral') : null,
          so.rad ? h('span.chip', 'Playlist Radar') : null) : null),
      h('div.mus-tot', h('b', U.num(so.tot)), h('span', 'streams')),
      eu ? onda(so.hist) : null);
  }


  // ---------------- MUSICTON ----------------
  APPS.musicton = {
    titulo: () => 'Musicton',
    tabs: () => [{ id: 'parada', label: 'Top 50' }, { id: 'voce', label: 'Você' }, { id: 'artistas', label: 'Artistas' }, { id: 'buscar', label: 'Buscar' }],
    render(b) {
      S().notes.forEach((n) => { if (n.app === 'musicton') n.read = true; });
      if (st.opt.artist) return APPS.musicton.artist(b, st.opt.artist);
      ({ parada, voce, artistas, buscar })[st.tab](b);
    },
    artist(b, id) {
      const s = S(), c = s.chars[id];
      if (!c || !c.art) return b.append(UI.empty('Artista não encontrado.'));
      const a = c.art;
      const vinculos = [a.mobId && s.orgs[a.mobId] ? 'MOB: ' + s.orgs[a.mobId].nome : null, a.labelId && s.orgs[a.labelId] ? 'Contrato: ' + s.orgs[a.labelId].nome : 'Independente', a.status !== 'ativo' ? 'Aposentado(a)' : null].filter(Boolean);
      const songs = UZ.Music.songsOf(id).sort((x, y) => y.tot - x.tot).slice(0, 12);
      b.append(
        h('header.mus-perfil', retrato(id, 'grande'),
          h('div.mus-perfil-txt',
            h('span.chip.ink', UZ.Chars.tierName(c)),
            h('h3.disp', c.nome),
            h('p', [estilo(a.style), UZ.DATA.zones[c.zone] ? UZ.DATA.zones[c.zone].nome : ''].filter(Boolean).join(' • ')),
            h('p.mus-vinc', vinculos.join(' • ')))),
        h('div.mus-numeros',
          numero(U.num(UZ.Music.monthlyListeners(id)), 'ouvintes por mês'),
          numero(U.num(a.fans), 'fãs')));
      if (!songs.length) return b.append(UI.empty('Sem lançamentos no catálogo.'));
      b.append(UI.paginas('fone-sub-mus', songs.map((so) => faixa(so, { solo: id, marca: true })), { cls: 'mus-lista' }));
    },
  };

  // ---------------- TOP 50 ----------------
  function parada(b) {
    const s = S(), sem = (s.charts.week || []).slice(0, 50).filter((e) => s.songs[e.sid]);
    if (!sem.length) return b.append(h('div.mus-vazio', h('b.disp', { 'aria-hidden': 'true' }, '50'), h('p.lead', 'A primeira parada sai na segunda-feira.')));
    const [um, ...resto] = sem, so = s.songs[um.sid];
    b.append(UI.paginas('fone-mus-top', [
      h('button.mus-topo' + (minha(so) ? '.sua' : ''), { onclick: () => abrirArtista(so.a) },
        capa(so, 'mus-capa-g'),
        h('span.mus-um', { 'aria-hidden': 'true' }, '1'),
        h('span.mus-topo-txt',
          h('span.sr', '1º lugar: '),
          h('span.mus-topo-nome', so.t),
          h('span.mus-topo-art', quem(so)),
          h('span.mus-topo-num', h('b', U.num(um.w)), ' na semana', variacao(um)))),
      resto.map((e) => {
        const x = s.songs[e.sid];
        return h('button.mus-pos' + (e.pos <= 3 ? '.podio' : e.pos <= 10 ? '.dez' : '') + (minha(x) ? '.sua' : ''), { onclick: () => abrirArtista(x.a) },
          h('span.mus-n', e.pos), capa(x),
          h('span.mus-txt', h('b.mus-nome', x.t), h('span.mus-art', quem(x))),
          h('span.mus-dir', h('b', U.num(e.w)), variacao(e)));
      })], { cls: 'mus-rank' }));
  }

  // ---------------- ARTISTAS ----------------
  function artistas(b) {
    const l = S().charts.artists || [];
    if (!l.length) return b.append(UI.empty('Sem artistas no ranking por enquanto.'));
    const max = Math.max(1, l[0].ml);
    b.append(UI.paginas('fone-mus-art', l.map((x, i) => h('button.mus-ouv' + (x.a === 'player' ? '.sua' : '') + (i === 0 ? '.lider' : ''), { onclick: () => abrirArtista(x.a) },
      h('span.mus-n', i + 1), retrato(x.a),
      h('span.mus-txt', h('b.mus-nome', UZ.Chars.name(x.a)), h('span.mus-medida', { 'aria-hidden': 'true' }, h('i', { style: { transform: `scaleX(${Math.max(0.01, x.ml / max).toFixed(3)})` } }))),
      h('span.mus-dir', h('b', U.num(x.ml)), h('small', 'ouvintes/mês')))), { cls: 'mus-rank' }));
  }

  // ---------------- VOCÊ ----------------
  function voce(b) {
    const s = S(), songs = UZ.Music.playerSongs(), discos = UZ.Social.albuns();
    const disco = st.opt.disco && s.projects[st.opt.disco], capaD = (p, cls) => capa({ p: p.id, id: p.id, t: p.title }, cls), de = (p) => p.songIds.map((id) => s.songs[id]).filter(Boolean);
    if (disco) {
      const l = de(disco);
      return b.append(h('button.mes-volta.soc-volta', { onclick: () => { st.opt = {}; Phone.redraw(); } }, icon('back'), 'Seus lançamentos'),
        h('header.mus-disco', capaD(disco, 'mus-capa-g'), h('div', h('span', { ep: 'EP', album: 'Álbum' }[disco.type] || 'Disco'), h('h3.disp', disco.title), h('p', U.fmtDate(disco.releaseDay)), h('b.mono', U.num(U.sum(l, (x) => x.tot)) + ' streams'))),
        h('div.mus-lista', l.map((so) => faixa(so, { solo: 'player' }))));
    }
    const pos = songs.map((x) => posNaParada(x.id)).filter(Boolean).sort((x, y) => x.pos - y.pos)[0], best = songs.map((x) => x.best).filter(Boolean).sort((x, y) => x - y)[0];
    b.append(h('div.mus-voce', h('b.mus-voce-n', U.num(UZ.Music.monthlyListeners('player'))), h('span', 'ouvintes por mês'), h('span.mus-voce-nome', s.player.artName)),
      h('div.mus-numeros', numero(U.num(U.sum(songs, (x) => x.tot)), 'streams no total'), numero(U.num(U.sum(songs, (x) => x.w)), 'nesta semana'), numero(pos ? '#' + pos.pos : 'Fora', 'na parada agora'), best ? numero('#' + best, 'melhor posição') : null, numero(U.money(Math.round(s.player.royaltyPending || 0)), 'a receber dia 15')));
    if (!songs.length) return b.append(UI.empty('Você ainda não lançou nada.'));
    if (discos.length) b.append(h('h4.mus-tit', 'EPs e álbuns'), h('div.mus-discos', discos.map((p) => h('button', { onclick: () => { st.opt = { disco: p.id }; Phone.redraw(); } }, capaD(p), h('b', p.title), h('small', `${{ ep: 'EP', album: 'Álbum' }[p.type] || 'Disco'}, ${p.songIds.length} faixas`), h('small', U.num(U.sum(de(p), (x) => x.tot)) + ' streams')))));
    b.append(h('h4.mus-tit', 'Músicas', h('span.mono', songs.length)), h('div.mus-lista', Phone.corta(songs.slice().sort((x, y) => y.w - x.w)).map((so) => faixa(so, { solo: 'player' }))));
  }

  // ---------------- BUSCAR ----------------
  function buscar(b) {
    const s = S(), q = st.opt.q || '';
    b.append(h('input.mus-busca', { type: 'search', 'data-foco': 'musicton', 'aria-label': 'Buscar artista ou música', placeholder: 'Artista ou música', value: q, oninput: (e) => { st.opt.q = e.target.value; clearTimeout(APPS.musicton._t); APPS.musicton._t = setTimeout(Phone.redraw, 300); } }));
    if (q.length < 2) return b.append(h('p.mus-nota', 'Digite pelo menos 2 letras.'));
    const ql = q.toLowerCase();
    const gente = UZ.Chars.activeArtists().filter((c) => c.nome.toLowerCase().includes(ql)).slice(0, 12);
    const sons = Object.values(s.songs).filter((so) => so.t.toLowerCase().includes(ql)).slice(0, 12);
    const achados = [gente.length ? h('h4.mus-tit.pag-cola', 'Artistas') : null, gente.map((c) => h('button.mus-ouv.achado', { onclick: () => abrirArtista(c.id) },
      retrato(c.id), h('span.mus-txt', h('b.mus-nome', c.nome), h('span.mus-art', `${UZ.Chars.tierName(c)} • ${U.num(c.art.fans)} fãs`)), icon('back', 'mus-seta'))),
      sons.length ? h('h4.mus-tit.pag-cola', 'Músicas') : null, sons.map((so) => faixa(so, { marca: true }))];
    if (gente.length || sons.length) b.append(UI.paginas('fone-mus-busca-' + ql, achados, { cls: 'mus-rank' }));
    if (!gente.length && !sons.length) b.append(UI.empty(`Nada encontrado para "${q}".`));
  }
})(typeof window !== 'undefined' ? window : globalThis);
