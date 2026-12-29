/* UNDERZ — app do celular: socialgram
 * O feed varia o desenho pelo que o post é: fala de pessoa, cartaz de página, disco (música citada) e o seu. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, st = Phone.state, act = Phone.act;

  const LIM = () => UZ.CFG.ENERGY.freeLimits.posts;
  const restam = () => Math.max(0, LIM() - (S().daily.posts || 0));
  const arroba = (n) => '@' + n.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  const TIPO_IC = { dia: 'camera', divulgacao: 'disco', bastidores: 'estudio', opiniao: 'chat', polemica: 'flame', ostentacao: 'coroa', fas: 'heart', arte: 'eye', sumir: 'moon' };
  const icone = (k) => (UZ.Social.TIPOS[k] || {}).icon || TIPO_IC[k] || (k === 'treta' ? 'flame' : 'camera');
  const PAG = { agenda: ['ticket', 'Agenda'], loja: ['loja', 'Loja'], tendencia: ['chart', 'Tendência'], viral: ['chart', 'Viral'], critica: ['star', 'Crítica'], batalha: ['trofeu', 'Batalha'] };
  const RESP = [['educado', 'Educado', 'Ganha um pouco de respeito'], ['humor', 'Com humor', 'Ganha buzz e respeito'], ['agressivo', 'Rebater haters', 'Mais buzz, menos respeito']];
  const RESP_FEITA = { educado: 'Você respondeu com educação', humor: 'Você respondeu com humor', agressivo: 'Você rebateu os haters' };

  const medidor = () => h('span.soc-cota', { role: 'img', 'aria-label': `Sobram ${restam()} de ${LIM()} posts com efeito hoje` }, Array.from({ length: LIM() }, (_, i) => h('i' + (i < restam() ? '.on' : ''))));
  const nums = (x) => h('div.soc-nums.mono', h('span', icon('heart'), U.num(x.likes), h('span.sr', ' curtidas')), h('span', icon('chat'), x.comments.length, h('span.sr', ' comentários')));

  // ---------------- SOCIALGRAM ----------------
  APPS.socialgram = {
    tabs: () => [{ id: 'feed', label: 'Feed' }, { id: 'conhecidos', label: 'Conhecidos' }, { id: 'perfil', label: 'Seu perfil' }, { id: 'postar', label: 'Postar' }],
    render(b) {
      const s = S();
      s.notes.forEach((n) => { if (n.app === 'socialgram') n.read = true; });
      if (st.tab === 'postar') return APPS.socialgram.postar(b);
      if (st.tab === 'perfil') return APPS.socialgram.perfil(b);
      let feed = s.feed;
      if (st.tab === 'conhecidos') feed = s.feed.filter((x) => x.author !== 'player' && UZ.Rel.get(x.author));
      feed = feed.slice(0, 24);
      if (!feed.length) return b.append(UI.empty(st.tab === 'conhecidos' ? 'Ninguém que você conhece postou ainda.' : 'Feed vazio.'));
      b.append(UI.paginas('fone-soc-' + st.tab, feed.map((x) => APPS.socialgram.post(x, true)), { cls: 'soc-feed' }));
    },

    // ---------- seu perfil ----------
    perfil(b) {
      const s = S(), p = s.player, mine = s.feed.filter((x) => x.author === 'player'), aberto = mine.find((x) => x.id === st.opt.post);
      if (aberto) return b.append(h('button.mes-volta.soc-volta', { onclick: () => { st.opt.post = null; Phone.redraw(); } }, icon('back'), 'Seus posts'), UI.paginas('fone-soc-post', [APPS.socialgram.post(aberto, true)]));
      b.append(h('section.soc-perfil',
        h('div.soc-retrato', { html: UZ.Art.avatar(p.look, UZ.Art.outfit(p)), 'aria-hidden': 'true' }),
        h('div.soc-id', h('h2', p.artName), h('span.soc-arroba', arroba(p.artName), s.flags.verificado ? h('span.chip.ink', icon('selo'), 'Verificado') : null), h('p', UZ.Attr.personaText() || 'Imagem em construção')),
        h('dl.soc-placar', h('div', h('dt', 'seguidores'), h('dd.mono', U.num(p.fans))), h('div', h('dt', mine.length === 1 ? 'post' : 'posts'), h('dd.mono', mine.length)))));
      if (!mine.length) return b.append(UI.empty('Nenhum post ainda.'));
      b.append(UI.paginas('fone-soc-perfil', mine.slice(0, 30).map((x) => {
        const so = x.song && s.songs[x.song];
        return h('button.soc-tijolo' + (so ? '.som' : '') + (APPS.socialgram.podeResponder(x) ? '.responde' : ''), { onclick: () => { st.opt.post = x.id; Phone.redraw(); } },
          so ? UI.cover(so.id || so.t, so.t) : h('span.soc-tijolo-ic', icon(icone(x.kind))), so ? h('b.soc-tijolo-som', so.t) : null, h('span.soc-tijolo-t', x.text), h('span.soc-tijolo-n.mono', h('span', icon('heart'), U.num(x.likes)), h('span', APPS.socialgram.podeResponder(x) ? 'responder' : U.since(x.d))));
      }), { cls: 'soc-grade' }));
    },

    medidor, restam,
    podeResponder: (x) => x.author === 'player' && !x.replied && S().time.day - x.d <= 3 && x.comments.length > 0,

    /** um post inteiro */
    post(x, mineTab) {
      const s = S(), me = x.author === 'player', c = s.chars[x.author], so = x.song && s.songs[x.song];
      const pagina = !me && !c && x.author !== 'fan', pg = pagina && (PAG[x.kind] || ['news', x.author === 'fofoca' ? 'Fofoca' : 'Página']);
      const nome = x.name || 'perfil', irMusicton = c && c.art ? () => Phone.go('musicton', { artist: c.id }) : null;
      const cara = me ? { html: UZ.Art.avatar(s.player.look, UZ.Art.outfit(s.player)) } : c && c.look ? { html: UZ.Art.avatar(c.look) } : null;
      const quem = [h('span.soc-cara' + (pagina ? '.pgn' : ''), Object.assign({ 'aria-hidden': 'true' }, cara || {}), cara ? null : pagina ? icon(pg[0]) : nome.replace(/^@/, '').slice(0, 1)),
        h('span.soc-nome', h('b', nome), h('small', me ? 'você' : c && c.art ? UZ.Chars.tierName(c) : pagina ? pg[1] : c ? (UZ.Rel.get(c.id) && c.role !== 'pessoa' ? c.sub || c.role : c.sub || '') : 'fã'))];
      const curto = x.text.length <= 42 && !so && !pagina && !x.midia;
      const el = h('article.soc-post' + (me ? '.meu' : '') + (pagina ? '.cartaz' + ({ agenda: '.agenda', loja: '.loja' }[x.kind] || '') : '') + (so ? '.disco' : '') + (curto ? '.curto' : '') + (['diss', 'indireta', 'polemica', 'treta', 'falarmal', 'expor'].includes(x.kind) ? '.treta' : ''),
        h('header', irMusicton ? h('button.soc-quem', { onclick: irMusicton, 'aria-label': nome + ', ver no Musicton' }, quem) : h('div.soc-quem', quem), mineTab ? h('span.soc-quando.mono', U.since(x.d)) : null),
        x.midia ? APPS.socialgram.foto(x.kind, x.target) : null, h('p.soc-txt', x.text));
      if (so) {
        const de = so.a === 'player' ? s.player.artName : UZ.Chars.name(so.a), dono = so.a !== 'player' && s.chars[so.a];
        const dentro = [h('span.soc-vinil', { 'aria-hidden': 'true' }), UI.cover(so.id || so.t, so.t), h('span.soc-faixa', h('b', so.t), h('small', de)), dono ? h('span.soc-ouvir', icon('play')) : null];
        el.append(dono ? h('button.soc-som', { onclick: () => Phone.go('musicton', { artist: so.a }), 'aria-label': `${so.t}, de ${de}. Ver no Musicton` }, dentro) : h('div.soc-som', dentro));
      }
      if (me) el.append(nums(x));
      if (x.comments.length) el.append(h('ul.soc-coment', x.comments.slice(0, me || x.comentei ? 3 : 1).map((t) => (typeof t === 'string' ? h('li', t) : h('li' + (t.eu ? '.eu' : t.friend ? '.amigo' : '') + (me && t.k === 'ruim' ? '.hater' : ''), h('b', t.who), ' ', t.t)))));
      if (!me) el.append(APPS.socialgram.conversa(x));
      if (APPS.socialgram.podeResponder(x)) {
        const sem = (s.daily.posts || 0) >= LIM();
        el.append(h('div.soc-resp', h('h4', 'Responder os comentários'), sem ? h('p', 'Sem efeito extra: posts do dia já usados.') : null,
          h('div', RESP.map(([t, l, d]) => h('button.soc-rbtn' + (t === 'agressivo' ? '.perigo' : ''), { onclick: () => { x.replied = t; act(UZ.Media.reply(x.id, t)); Phone.redraw(); } }, h('b', l), h('small', d))))));
      } else if (me && x.replied) el.append(h('p.soc-feito', icon('check'), RESP_FEITA[x.replied] || 'Respondido'));
      return el;
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
