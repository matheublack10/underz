/* UNDERZ — app do celular: youclip (clipes, canais, top 50 e anúncios do seu canal) */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon, Y = UZ.YouClip;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, st = Phone.state;

  const minha = (s) => s.a === 'player' || (s.f || []).includes('player');
  const quem = (s) => [UZ.Chars.name(s.a)].concat((s.f || []).map(UZ.Chars.name)).join(' feat. ');
  const semente = (t) => { let x = 7; for (const c of String(t)) x = (x * 33 + c.charCodeAt(0)) >>> 0; return x; };
  const tempo = (s) => { const d = Y.dur(s); return `${Math.floor(d / 60)}:${String(d % 60).padStart(2, '0')}`; };
  const ha = (d) => { const n = S().time.day - d, u = (v, a, b) => `há ${v} ${v === 1 ? a : b}`; return n < 1 ? 'hoje' : n < 30 ? u(n, 'dia', 'dias') : n < 365 ? u(Math.floor(n / 30), 'mês', 'meses') : u(Math.floor(n / 365), 'ano', 'anos'); };
  const views = (n) => `${U.num(n)} ${n === 1 ? 'visualização' : 'visualizações'}`;
  const rosto = (id) => { const c = S().chars[id], p = S().player; return id === 'player' ? UZ.Art.avatar(p.look, UZ.Art.outfit(p)) : c ? UZ.Art.avatar(c.look, {}) : ''; };
  const abre = (s) => { st.opt = { clip: s.id }; Phone.redraw(); };
  const canalDe = (id) => { if (id === 'player') { st.tab = 'canal'; st.opt = {}; } else st.opt = { artist: id }; Phone.redraw(); };
  const FUNDO = ['#aa1b85', '#2457d6', '#c4122f', '#0b7584', '#6a2bd1', '#0f7a4a', '#ee5a1c', '#544d5e'];
  const inscritos = (id) => { if (id === 'player') return Math.floor(Y.canal().subs); const c = S().chars[id]; return Math.round(c.art.fans * (0.45 + (semente(id) % 30) / 100)); };

  /** quadro do clipe: o artista em cena, com cor e enquadramento próprios de cada vídeo */
  function quadro(s, cls) {
    const x = semente(s.id), el = h('span.yc-quadro.yc-e' + (x % 4) + (cls ? '.' + cls : ''), { 'aria-hidden': 'true' },
      h('span.yc-luz'), h('span.yc-gente', { html: rosto(s.a) }), (s.f || []).length ? h('span.yc-gente.yc-feat', { html: rosto(s.f[0]) }) : null, h('span.yc-dur.mono', tempo(s)));
    el.style.setProperty('--luz', FUNDO[(x >>> 3) % FUNDO.length]);
    return el;
  }
  function linha(s, opt = {}) {
    return h('button.yc-linha' + (opt.pos && opt.pos <= 3 ? '.podio' : '') + (opt.marca !== false && minha(s) ? '.sua' : ''), { onclick: () => abre(s) },
      opt.pos ? h('span.yc-n', opt.pos) : null, quadro(s),
      h('span.yc-txt', h('b', s.t), opt.solo ? null : h('span', quem(s)), h('span', opt.semana ? `${U.num(opt.semana)} na semana` : views(s.yc.v)), opt.extra ? h('span.yc-extra', opt.extra) : null, opt.mv || null));
  }
  function movimento(e) {
    if (!e.prev) return h('span.mus-mv.novo', 'Novo');
    const d = e.prev - e.pos; if (!d) return null;
    return h('span.mus-mv' + (d > 0 ? '.sobe' : '.desce'), h('span.sr', d > 0 ? 'subiu' : 'desceu'), Math.abs(d));
  }

  APPS.youclip = {
    titulo: () => (st.opt.clip ? 'YouClip' : ''),
    tabs: () => [{ id: 'top', label: 'Top 50' }, { id: 'novos', label: 'Novos' }, { id: 'canal', label: 'Seu canal' }, { id: 'buscar', label: 'Buscar' }],
    render(b) {
      S().notes.forEach((n) => { if (n.app === 'youclip') n.read = true; });
      if (st.opt.clip) return assistir(b, S().songs[st.opt.clip]);
      if (st.opt.artist) return canalNpc(b, st.opt.artist);
      ({ top, novos, canal, buscar })[st.tab](b);
    },
  };

  // ---------------- TOP 50 ----------------
  function top(b) {
    const s = S(), l = (s.charts.clipes || []).filter((e) => s.songs[e.sid] && s.songs[e.sid].yc);
    if (!l.length) return b.append(h('div.mus-vazio', h('b.disp', { 'aria-hidden': 'true' }, '50'), h('p.lead', 'O primeiro top 50 sai na segunda-feira.')));
    b.append(UI.paginas('fone-yc-top', l.map((e) => linha(s.songs[e.sid], { pos: e.pos, semana: e.w, mv: movimento(e) })), { cls: 'yc-lista' }));
  }
  // ---------------- NOVOS ----------------
  function novos(b) {
    const d = S().time.day, l = Y.lista().filter((s) => d - s.yc.r <= 30).sort((x, y) => y.yc.r - x.yc.r || y.yc.v - x.yc.v).slice(0, 40);
    if (!l.length) return b.append(UI.empty('Nenhum clipe novo neste mês.'));
    b.append(UI.paginas('fone-yc-novos', l.map((s) => linha(s, { extra: ha(s.yc.r) })), { cls: 'yc-lista' }));
  }

  // ---------------- ASSISTIR ----------------
  const FALAS = {
    bom: ['Que fotografia é essa, meu Deus', 'Direção impecável. Parece filme.', 'Já vi umas dez vezes hoje', 'O plano da rua no final me arrepiou', 'Isso merecia estar no cinema', 'Cada segundo pensado. Respeito.', 'Mostrei pra minha mãe e ela pediu de novo'],
    medio: ['O som carrega o clipe', 'Gostei, mas queria ver mais cenas na rua', 'Simples e direto. Curti.', 'A parte do refrão ficou da hora', 'Quem veio pela batalha dá um salve', 'Bora bater a meta, família'],
    fraco: ['Gravado no celular, mas com vontade', 'O som é bom, o vídeo nem tanto', 'A luz sumiu no meio, foi de propósito?', 'Todo mundo começou de algum lugar', 'Vim pela música, fiquei pelo cachorro no fundo'],
  };
  const FAS = ['bia_da_leste', 'corre.certo', 'juninho_013', 'dona.neide', 'vinil_riscado', 'mc_ninguem', 'luz.da.laje', 'fitacassete', 'tata_rimas', 'ze.do.beat', 'noturna_sp', 'grave_no_talo'];
  function assistir(b, s) {
    if (!s || !s.yc) return b.append(UI.empty('Esse clipe saiu do ar.'));
    const x = semente(s.id), y = s.yc, eu = s.a === 'player', tela = quadro(s, 'grande');
    const toca = h('button.yc-player', { 'aria-label': `Tocar o clipe de ${s.t}`, 'aria-pressed': 'false', onclick: (e) => { const on = e.currentTarget.classList.toggle('tocando'); e.currentTarget.setAttribute('aria-pressed', on ? 'true' : 'false'); } },
      tela, h('span.yc-play', { 'aria-hidden': 'true' }), h('span.yc-barra', { 'aria-hidden': 'true' }, h('i')));
    toca.style.setProperty('--dur', Math.round(Y.dur(s) / 8) + 's');
    const pos = (S().charts.clipes || []).find((e) => e.sid === s.id), lk = Math.round(y.v * (0.025 + y.q / 2200));
    const falas = FALAS[y.q >= 65 ? 'bom' : y.q >= 38 ? 'medio' : 'fraco'], n = Math.min(3, Math.floor(Math.log10(1 + y.v)));
    const outros = Y.de(s.a).filter((o) => o.id !== s.id).concat(Y.lista().filter((o) => o.a !== s.a && o.st === s.st)).sort((p, q) => (q.a === s.a) - (p.a === s.a) || q.yc.w - p.yc.w).slice(0, 5);
    b.append(toca,
      h('div.yc-info', h('h3', s.t), h('p', `${views(y.v)}, ${ha(y.r)}`),
        h('div.yc-chips', h('span.chip', `${U.num(lk)} curtidas`), pos ? h('span.chip.red', `#${pos.pos} da semana`) : null)),
      h('button.yc-dono', { onclick: () => canalDe(s.a) }, h('span.mus-retrato', { 'aria-hidden': 'true', html: rosto(s.a) }), h('span.yc-txt', h('b', UZ.Chars.name(s.a)), h('span', `${U.num(inscritos(s.a))} inscritos`)), icon('back', 'mus-seta')));
    if (eu) b.append(h('div.mus-numeros', num(U.num(y.w), 'na semana'), num(y.q, 'qualidade do clipe'), Y.canal().estado === 'ativo' ? num(U.money(Y.rpm(s) * s.share), 'por mil visualizações') : null, y.g ? num(U.money(Math.round(y.g)), 'já rendeu') : null));
    if (n) b.append(h('h4.mus-tit', 'Comentários'), h('ul.yc-falas', Array.from({ length: n }, (_, i) => h('li', h('b', '@' + FAS[(x + i * 5) % FAS.length]), h('span', falas[(x + i * 2) % falas.length])))));
    if (outros.length) b.append(h('h4.mus-tit', 'Veja também'), h('div.yc-lista', outros.map((o) => linha(o))));
  }
  const num = (v, r) => h('div', h('b', v), h('span', r));

  // ---------------- CANAIS ----------------
  function canalNpc(b, id) {
    const c = S().chars[id]; if (!c || !c.art) return b.append(UI.empty('Canal não encontrado.'));
    const l = Y.de(id).sort((x, y) => y.yc.v - x.yc.v);
    b.append(h('header.mus-perfil', h('span.mus-retrato.grande', { 'aria-hidden': 'true', html: rosto(id) }), h('div.mus-perfil-txt', h('h3.disp', c.nome), h('p', `${U.num(inscritos(id))} inscritos`), h('p.mus-vinc', `${l.length} ${l.length === 1 ? 'clipe' : 'clipes'}, ${views(U.sum(l, (s) => s.yc.v))}`))),
      h('div.yc-acoes', h('button.btn.sm', { onclick: () => Phone.go('musicton', { artist: id }) }, 'Ouvir no Musicton')));
    b.append(l.length ? UI.paginas('fone-sub-yc', l.map((s) => linha(s, { solo: true, marca: true, extra: ha(s.yc.r) })), { cls: 'yc-lista' }) : UI.empty('Nenhum clipe no canal ainda.'));
  }
  function anuncios(c) {
    const K = UZ.CFG.YOUCLIP, R = K.req;
    if (c.estado === 'ativo') return h('section.yc-ads', h('h4', 'Anúncios'),
      h('div.mus-numeros', num(U.money(Math.floor(c.pend)), `a receber dia ${K.dia}`)),
      c.pend < K.minimo ? h('p', `O pagamento sai a partir de ${U.money(K.minimo)} acumulados.`) : null,
      h('div.yc-op', { role: 'group', 'aria-label': 'Quantidade de anúncios' }, K.anuncios.map((a, i) => h('button' + (c.ads === i ? '.on' : ''), { 'aria-pressed': c.ads === i ? 'true' : 'false', onclick: () => { Phone.act(Y.setAds(i)); Phone.redraw(); } }, h('b', a.nome), h('span', a.txt)))));
    if (c.estado === 'analise') return h('section.yc-ads', h('h4', 'Anúncios'), h('p', `Pedido em análise. A resposta sai em ${U.fmtDate(c.ate, { short: true })}.`));
    const meta = (nome, v, t) => h('div.yc-meta', h('span', nome), h('b.mono', `${U.num(Math.min(t, Math.floor(v)))} de ${U.num(t)}`), h('i', { 'aria-hidden': 'true' }, h('u', { style: { width: Math.min(100, (v / t) * 100).toFixed(1) + '%' } })));
    return h('section.yc-ads', h('h4', 'Ganhe com anúncios'), meta('Inscritos', c.subs, R.subs), meta('Horas assistidas', c.horas, R.horas),
      h('button.btn.red.block' + (Y.podePedir() ? '' : '.off'), { onclick: () => { Phone.act(Y.pedir()); Phone.redraw(); } }, 'Pedir anúncios'));
  }
  function canal(b) {
    const s = S(), c = Y.canal(), l = Y.de('player').sort((x, y) => y.yc.w - x.yc.w), pl = UZ.CFG.YOUCLIP.placas[c.placa - 1];
    b.append(h('div.mus-voce', h('b.mus-voce-n', U.num(Math.floor(c.subs))), h('span', 'inscritos'), h('span.mus-voce-nome', s.player.artName)),
      h('div.mus-numeros', num(U.num(c.total), 'visualizações no total'), num(U.num(U.sum(l, (x) => x.yc.w)), 'nesta semana'), pl ? num(pl.nome[0].toUpperCase() + pl.nome.slice(1), 'placa') : null),
      anuncios(c));
    if (!l.length) return b.append(h('p.mus-nota', 'Seu canal está vazio. Grave um clipe em um projeto e ele aparece aqui no lançamento.'));
    b.append(h('h4.mus-tit', 'Seus clipes', h('span.mono', l.length)), h('div.yc-lista', Phone.corta(l).map((x) => linha(x, { solo: true, marca: false, extra: x.yc.g ? `Rendeu ${U.money(Math.round(x.yc.g))}` : `${U.num(x.yc.w)} na semana` }))));
  }

  // ---------------- BUSCAR ----------------
  function buscar(b) {
    const q = st.opt.q || '';
    b.append(h('input.mus-busca', { type: 'search', 'data-foco': 'youclip', 'aria-label': 'Buscar canal ou clipe', placeholder: 'Canal ou clipe', value: q, oninput: (e) => { st.opt.q = e.target.value; clearTimeout(APPS.youclip._t); APPS.youclip._t = setTimeout(Phone.redraw, 300); } }));
    if (q.length < 2) return b.append(h('p.mus-nota', 'Digite pelo menos 2 letras.'));
    const ql = q.toLowerCase(), gente = UZ.Chars.activeArtists().filter((c) => c.nome.toLowerCase().includes(ql)).slice(0, 8), l = Y.lista().filter((s) => s.t.toLowerCase().includes(ql)).sort((x, y) => y.yc.v - x.yc.v).slice(0, 12);
    if (!gente.length && !l.length) return b.append(UI.empty(`Nada encontrado para "${q}".`));
    b.append(UI.paginas('fone-yc-busca-' + ql, [gente.length ? h('h4.mus-tit.pag-cola', 'Canais') : null, gente.map((c) => h('button.yc-dono', { onclick: () => canalDe(c.id) }, h('span.mus-retrato', { 'aria-hidden': 'true', html: rosto(c.id) }), h('span.yc-txt', h('b', c.nome), h('span', `${U.num(inscritos(c.id))} inscritos`)), icon('back', 'mus-seta'))),
      l.length ? h('h4.mus-tit.pag-cola', 'Clipes') : null, l.map((s) => linha(s))], { cls: 'yc-lista' }));
  }
})(typeof window !== 'undefined' ? window : globalThis);
