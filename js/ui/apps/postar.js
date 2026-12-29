/* UNDERZ — Socialgram: postar (mídia, texto, treta), a foto do post e a conversa nos posts dos outros. Regras em js/systems/social.js. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S(), So = UZ.Social;
  const Phone = UZ.Phone, st = Phone.state, act = Phone.act, A = Phone.APPS.socialgram;
  const VIDEO = ['trailer', 'skill', 'expor', 'clipe'];
  const cara = (id) => { const s = S(), eu = id === 'player', c = s.chars[id]; return { html: UZ.Art.avatar(eu ? s.player.look : c.look, eu ? UZ.Art.outfit(s.player) : {}), 'aria-hidden': 'true' }; };
  const muda = (o) => { Object.assign(st.opt, o); Phone.redraw(); };
  const volta = (t, fn) => h('button.mes-volta.soc-volta', { onclick: fn }, icon('back'), t);
  const fim = (r) => { act(r); if (r.ok) { st.tab = 'perfil'; st.opt = r.post ? { post: r.post.id } : {}; } Phone.redraw(); };

  Object.assign(A, {
    /** a imagem do post: você (e quem mais aparece) num fundo de spray */
    foto(kind, alvo) {
      const T = So.TIPOS[kind]; if (!T || T.f !== 'midia') return null;
      const c = alvo && S().chars[alvo], dois = c && c.look && kind !== 'expor';
      return h('div.soc-foto.k-' + kind, { role: 'img', 'aria-label': T.nome }, icon(T.icon), h('span.soc-gente', kind === 'expor' && c ? h('i', cara(alvo)) : h('i', cara('player')), dois ? h('i', cara(alvo)) : null), VIDEO.includes(kind) ? h('b.soc-play', icon('play')) : null);
    },

    postar(b) {
      if (st.opt.novo) return A.compor(b);
      if (st.opt.treta) return A.treta(b);
      const f = st.opt.forma || 'midia', inim = So.gente('inimigo');
      b.append(h('div.soc-cotas', A.medidor(), h('span', A.restam() ? `${A.restam()} ${A.restam() === 1 ? 'post' : 'posts'} com efeito hoje` : 'Posts de hoje já usados')),
        h('div.soc-forma', { role: 'group', 'aria-label': 'Tipo de post' }, [['midia', 'Postar mídia', 'camera'], ['texto', 'Postar texto', 'chat']].map(([k, t, ic]) => h('button' + (f === k ? '.on' : ''), { 'aria-pressed': String(f === k), onclick: () => muda({ forma: k }) }, icon(ic), t))));
      if (inim.length) b.append(h('button.soc-treta', { onclick: () => muda({ treta: 1 }) }, icon('flame'), h('span', h('b', 'Começar treta'), h('small', inim.length === 1 ? `${inim[0].c.nome} não vai gostar` : `${inim.length} inimizades na lista`))));
      b.append(h('div.soc-op', Object.entries(So.TIPOS).filter(([, T]) => T.f === f).map(([k, T]) => {
        const trava = (T.trava && T.trava()) || (T.pega && ['gente', 'amigo'].includes(T.pega) && !So.gente(T.pega).length ? 'Você ainda não conhece ninguém para isso.' : null);
        return h('button.soc-tp' + (trava ? '.off' : '') + (T.perigo ? '.perigo' : ''), { 'aria-disabled': trava ? 'true' : null, onclick: () => (trava ? UI.toast(trava, 'bad') : muda({ novo: k, leg: 0 })) }, icon(trava ? 'cadeado' : T.icon), h('span', T.nome));
      })));
    },

    /** escolher uma pessoa. fala(x): texto do canto */
    pessoas(l, on, fala) {
      return h('div.soc-lista', Phone.corta(l).map((x) => h('button.soc-pes', { onclick: () => on(x.id) }, h('i', cara(x.id)), h('span', h('b', x.c.nome), h('small', x.c.art ? `${UZ.Chars.tierName(x.c)}, ${U.num(x.c.art.fans)} fãs` : x.c.sub || x.c.role)), fala ? h('em', fala(x)) : UI.hearts(x.lv))));
    },
    compor(b) {
      const o = st.opt, T = So.TIPOS[o.novo], s = S();
      const falta = T.pega && !o[{ som: 'som', album: 'album', tema: 'tema' }[T.pega] || 'alvo'];
      b.append(volta(falta || !T.pega ? 'Outros posts' : 'Trocar escolha', () => (falta || !T.pega ? muda({ novo: null, alvo: null, som: null, album: null, tema: null }) : muda({ alvo: null, som: null, album: null, tema: null }))), h('h3.soc-h', T.nome));
      if (falta) {
        if (T.pega === 'tema') return b.append(h('div.soc-op', Object.entries(So.TEMAS).map(([k, t]) => h('button.soc-tp', { onclick: () => muda({ tema: k, leg: 0 }) }, icon('chat'), h('span', t.nome)))));
        if (T.pega === 'som' || T.pega === 'album') return b.append(h('div.soc-lista', (T.pega === 'som' ? So.sons().map((x) => [x.id, x.t, `${U.num(x.w)} plays na semana`, x.id]) : So.albuns().map((p) => [p.id, p.title, `${{ ep: 'EP', album: 'Álbum' }[p.type] || 'Disco'}, ${p.songIds.length} faixas`, p.id])).map(([id, t, d, c]) => h('button.soc-pes', { onclick: () => muda({ [T.pega]: id, leg: 0 }) }, UI.cover(c, t), h('span', h('b', t), h('small', d))))));
        return b.append(A.pessoas(So.gente(T.pega), (id) => muda({ alvo: id, leg: 0 }), T.pega === 'artista' ? (x) => { const n = So.nota(x.id); return n > 0.6 ? 'Costuma responder' : n > 0.3 ? 'Talvez responda' : 'Difícil responder'; } : null));
      }
      const l = So.legendas(o.novo, o), al = o.album && s.projects[o.album], so = o.som ? s.songs[o.som] : al ? { id: al.id, t: al.title } : null;
      b.append(h('article.soc-post.meu.soc-prev', A.foto(o.novo, o.alvo), h('p.soc-txt', l[(o.leg || 0) % l.length]), so ? h('div.soc-som', UI.cover(so.id, so.t), h('span.soc-faixa', h('b', so.t))) : null),
        h('div.soc-vai', l.length > 1 ? h('button.btn.ghost', { onclick: () => muda({ leg: (o.leg || 0) + 1 }) }, 'Outra legenda') : null, h('button.btn.red', { onclick: () => fim(So.postar(o.novo, o)) }, icon('send'), 'Postar')));
    },
    treta(b) {
      const o = st.opt;
      b.append(volta(o.alvo ? 'Trocar alvo' : 'Outros posts', () => muda(o.alvo ? { alvo: null, como: null } : { treta: null })), h('h3.soc-h', o.alvo ? `Treta com ${S().chars[o.alvo].nome}` : 'Quem você quer atingir?'));
      if (!o.alvo) return b.append(A.pessoas(So.gente('inimigo'), (id) => muda({ alvo: id })));
      if (S().daily.treta) b.append(h('p.soc-trava', 'Você já arrumou uma treta hoje.'));
      b.append(h('div.soc-lista', Object.entries(So.TRETA).map(([k, T]) => h('button.soc-como', { onclick: () => fim(So.treta(o.alvo, k, S().time.day)) }, h('span', h('b', T.nome), h('small', T.diz)), h('span.soc-fogo', { role: 'img', 'aria-label': `Risco ${Math.round(T.risco * 100)}%` }, [0.1, 0.24, 0.4].map((n) => h('i' + (T.risco > n ? '.on' : ''))))))));
    },

    /** curtir e comentar o post dos outros */
    conversa(x) {
      const o = st.opt, aberto = o.com === x.id;
      return h('div.soc-inter',
        h('div.soc-bts', h('button' + (x.gostei ? '.on' : ''), { 'aria-pressed': String(!!x.gostei), onclick: () => { So.curtir(x.id); Phone.redraw(); } }, icon('heart'), U.num(x.likes), h('span.sr', ' curtidas. Curtir')),
          h('button' + (aberto ? '.on' : ''), { 'aria-expanded': String(aberto), disabled: !!x.comentei, onclick: () => muda({ com: aberto ? null : x.id }) }, icon('chat'), x.comments.length, h('span.sr', ' comentários. '), x.comentei ? 'Você comentou' : 'Comentar')),
        aberto && !x.comentei ? h('div.soc-coms', Object.entries(So.COMENTA).map(([k, C]) => h('button' + (k === 'ofender' ? '.perigo' : ''), { onclick: () => { const r = So.comentar(x.id, k); o.com = null; act(r); Phone.redraw(); } }, C.nome))) : null);
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
