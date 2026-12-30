/* UNDERZ — MEDIA MANAGER
 * Socialgram (feed, posts, comentários), Notícias (visão editorial), Zap
 * (mensagens) e notificações. Tudo o que aparece aqui é gerado a partir de
 * acontecimentos reais da simulação (lançamentos, paradas, shows, brigas...).
 * Um mesmo acontecimento produz manifestações coerentes em vários apps.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  const FAN_NICKS = ['@quebrada.sound', '@rimafina_', '@ouvinte.leste', '@trapzinho011', '@vinil.e.cafe', '@garoa.beats', '@sul.raiz', '@mina.do.rap', '@cria.da.norte', '@fone.no.ouvido', '@boombap.eterno', '@drill.sp', '@ruido.bom', '@playlist.da.vez', '@rap.critico', '@fofoca.da.cena', '@mc.na.laje', '@bonde.do.grave'];
  const PAGES = ['Cena Paulista', 'Rap na Veia', 'Hype SP', 'Underground Diário', 'Fofoca da Cena'];

  const CV = () => UZ.DATA.conv;
  let banco = null; // mensagens dos NPCs viradas em padrões, montado na primeira consulta
  // apelido de fã gerado (variedade grande sem lista fixa)
  const fanNick = () => (U.chance(0.35) ? U.pick(FAN_NICKS) : '@' + U.pick(CV().nickA) + U.pick(CV().nickB));
  // como o jogador chama/é chamado pela família
  const famWord = (c) => ({ 'mãe': 'mãe', pai: 'pai' }[c.sub] || c.nome.split(' ')[0]);
  const rel = (id) => UZ.Rel.get(id);

  const COMMENTS = {
    bom: ['Pesado demais 🔥', 'Esse(a) é diferente', 'Respeita a trajetória!', 'Tô no repeat', 'Merece mais visibilidade', 'Que flow!', 'Underground forte', 'Orgulho da quebrada', 'Chegou pra ficar'],
    neutro: ['Quem é?', 'Hmm, ok', 'Manda mais som', 'Tá evoluindo', 'Primeira vez que vejo', 'Kkkkk', 'Cadê o clipe?'],
    ruim: ['Forçado demais', 'Mais um(a) querendo hype', 'Fake', 'Ninguém liga', 'Flopou kkkk', 'Saudade de quando era real', 'Vendeu a alma'],
  };

  const Media = {
    // ---------- notificações ----------
    note(app, text, opt = {}) {
      const S = UZ.S();
      if (!S) return;
      // a mesma pessoa (ou o mesmo assunto) ocupa uma linha só enquanto não for lida
      const chave = opt.chave || (opt.char && !opt.imp ? app + ':' + opt.char : null), i = chave ? S.notes.findIndex((n) => !n.read && !n.imp && (n.chave || (n.char ? n.app + ':' + n.char : null)) === chave) : -1;
      const q = i >= 0 ? (S.notes.splice(i, 1)[0].q || 1) + 1 : 1;
      S.notes.unshift({ id: U.uid('n'), d: S.time.day, app, text, tone: opt.tone || 'info', read: false, offer: opt.offer || null, char: opt.char || null, chave, q: opt.chave ? 1 : q, imp: opt.imp ? 1 : 0, go: opt.go || null });
      if (S.notes.length > 160) S.notes.length = 160;
      UZ.bus.emit('note', S.notes[0]);
    },
    /** proposta aberta, falta em compromisso, avisos do sistema e o que veio marcado: não somem rápido */
    importante(n) { return !!(n.imp || n.offer || n.app === 'agenda' || n.app === 'sistema'); },
    /** todo dia: junta repetidas, dá baixa no que venceu e joga fora o que já foi lido há tempo */
    varre() {
      const S = UZ.S(), C = UZ.CFG.NOTAS, dia = S.time.day, vistos = {};
      S.notes = S.notes.filter((n) => {
        const idade = dia - n.d, k = !n.read && !Media.importante(n) && n.char ? n.app + ':' + n.char : null;
        if (n.offer) { const o = (S.offers || []).find((x) => x.id === n.offer); if (!o || o.status !== 'aberta') n.read = true; }
        if (!n.read && idade > (Media.importante(n) ? C.importante : C.expira[n.app] || C.expira.padrao)) n.read = true;
        if (k && !n.read) { if (vistos[k]) { vistos[k].q = (vistos[k].q || 1) + (n.q || 1); return false; } vistos[k] = n; }
        return !(n.read && idade > C.guarda);
      });
    },
    unread() { return UZ.S().notes.filter((n) => !n.read).length; },

    // ---------- zap ----------
    zap(id, text, me, npcInit, extra) {
      const S = UZ.S();
      const th = (S.zap[id] = S.zap[id] || []);
      th.push(Object.assign({ d: S.time.day, me: !!me, t: text, u: !me }, extra || {}));
      if (th.length > 40) th.splice(0, th.length - 40);
      if (!me && npcInit) Media.note('zap', `${UZ.Chars.name(id)}: ${text}`, { char: id });
      UZ.bus.emit('zap', id);
    },
    zapUnread(id) { const th = UZ.S().zap[id] || []; return th.filter((m) => m.u).length; },
    zapRead(id) { (UZ.S().zap[id] || []).forEach((m) => { m.u = false; }); },
    /** contexto de placeholders para um NPC */
    ctx(c, more) {
      const S = UZ.S(), p = S.player;
      const arts = (UZ.Chars.activeArtists ? UZ.Chars.activeArtists() : []).filter((x) => !c || x.id !== c.id);
      const xa = arts.length ? U.pick(arts) : null, xb = arts.length > 1 ? U.pick(arts.filter((x) => x !== xa)) : null;
      const a = xa ? xa.nome : 'alguém', b = xb ? xb.nome : 'outra pessoa';
      return Object.assign({ p: p.artName, pn: (p.nome || p.artName).split(' ')[0], n: c ? c.nome : '', f: c ? famWord(c) : '', a, b, z: UZ.DATA.zones[p.zone] ? UZ.DATA.zones[p.zone].nome : 'quebrada' }, more || {});
    },
    /** a frase cabe agora? regras separadas por espaço: longe/mora (família), som, show, post, sumiu, anonimo, antigo, trampo, c1..c5 (corações); 'nunca' = só o sistema manda */
    vale(se, c, mais) {
      if (!se) return true;
      const S = UZ.S(), p = S.player, dia = S.time.day, u = p.last || {}, th = (c && S.zap[c.id]) || [];
      const mora = !!c && c.role === 'familia' && p.homeId === 'h_familia';
      const tem = Object.assign({
        nunca: false, longe: !mora, mora, som: UZ.Music.playerSongs().length > 0, show: u.show != null, post: u.post > 0 && dia - u.post <= 5,
        sumiu: !th.length || dia - th[th.length - 1].d >= 7, anonimo: p.attrs.pop < 50, antigo: !!c && (c.role === 'amigo' || c.role === 'familia'),
        trampo: !!c && !c.art && (c.role === 'amigo' || c.sub === 'fã da cena'), estuda: !!c && c.sub === 'estudante', artista: !!c && !!c.art,
        comum: !!c && !(c.art && c.art.fans > 50000),
      }, mais);
      return se.split(' ').every((k) => (/^c\d$/.test(k) ? !!c && UZ.Rel.level(c.id) >= +k[1] : tem[k]));
    },
    zapLine(kind, c) {
      const L = (CV().npc[kind] || CV().npc.oi).filter((x) => Media.vale(x.se, c));
      // não repete o que essa pessoa mandou nas últimas mensagens
      const recent = c ? (UZ.S().zap[c.id] || []).slice(-8).map((x) => x.t) : [];
      const cx = Media.ctx(c), opts = L.map((x) => U.tpl(x.t, cx)).filter((t) => !recent.includes(t));
      return opts.length ? U.pick(opts) : U.tpl((L[0] || CV().npc.oi[2]).t, cx);
    },
    /** tempero de personalidade: riso só em conversa leve (leve = true), coração só com quem é próximo */
    flavor(c, text, mood, leve) {
      const t = (c && c.traits) || {};
      if (/\?$/.test(text)) return text;
      if (leve && mood !== 'f' && t.humor > 0.62 && !/k{3,}|haha|[😂❤]/iu.test(text) && U.chance(0.45)) return text + U.pick([' kkkk', ' KKKKK', ' 😂', ' kkkkkkk']);
      const r = c && rel(c.id);
      if (mood === 'q' && c && (c.role === 'familia' || (r && r.dating)) && t.generosity > 0.7 && !/❤|k{3,}/i.test(text) && U.chance(0.25)) text += ' ❤';
      return text;
    },
    /** clima da conversa: q (próximo), n (neutro), f (frio) */
    mood(id, gain) {
      const lv = UZ.Rel.level(id);
      if (gain < 0 || lv < 0) return 'f';
      return lv >= 3 ? 'q' : 'n';
    },
    /** escolhe um tópico coerente com quem é a pessoa, o tom e o que está acontecendo */
    topic(id, tone) {
      const S = UZ.S(), p = S.player, c = UZ.Chars.get(id), r = rel(id) || {};
      const C = CV(), pool = [];
      const add = (list, w = 1) => (list || []).forEach((t) => { if (Media.vale(C.quando[t.me], c)) pool.push({ t, w }); });
      const parent = c.role === 'familia' && (c.sub === 'mãe' || c.sub === 'pai');
      const sibling = c.role === 'familia' && !parent;
      if (r.dating) add(C.partner[tone], 3);
      if (parent) add(C.family[tone], 3);
      if (sibling) { add(C.sibling[tone], 2);  }
      if (c.pro && tone === 'musica') add(C.pro.musica, 3);
      if (c.art && tone === 'musica') add(C.artist.musica, 3);
      if (c.battleFriend && tone === 'musica') add(C.battle.musica, 3);
      if (!parent) add(C.topics[tone], r.dating || c.pro ? 0.4 : 1);
      // contexto real da carreira/vida
      const mine = UZ.Music.playerSongs()[0];
      if (tone === 'musica' && mine && S.time.day - mine.r <= 21) { pool.push({ t: mine.q < 42 && UZ.Rel.level(id) >= 3 ? C.ctx.meuLancamentoFraco : C.ctx.meuLancamento, w: 4, ctx: { s: mine.t } }); }
      if (tone === 'musica' && c.art) {
        const theirs = Object.values(S.songs).filter((s) => s.a === id && S.time.day - s.r <= 21).sort((x, y) => y.r - x.r)[0];
        if (theirs) pool.push({ t: C.ctx.lancamentoDele, w: 4, ctx: { s: theirs.t } });
      }
      if (tone === 'papo' && p.last && p.last.show != null && S.time.day - p.last.show <= 5) pool.push({ t: C.ctx.showRecente, w: 2 });
      if ((tone === 'apoio' || tone === 'papo') && p.money < 0 && (c.role === 'familia' || UZ.Rel.level(id) >= 3)) pool.push({ t: C.ctx.dividas, w: 2 });
      if (tone === 'papo' && S.flags.lastBattleWin != null && S.time.day - S.flags.lastBattleWin <= 3) pool.push({ t: C.ctx.batalhaVenceu, w: 3 });
      // evita repetir o mesmo assunto recente com a mesma pessoa
      const recent = (S.zap[id] || []).filter((m) => m.me).slice(-4).map((m) => m.t);
      let cand = pool.filter((x) => !recent.some((t) => t.endsWith(U.tpl(x.t.me, Media.ctx(c, x.ctx)))));
      if (!cand.length) cand = pool;
      const pick = U.pickW(cand, (x) => x.w) || { t: C.topics.papo[0] };
      return { t: pick.t, ctx: pick.ctx };
    },
    /** monta a troca de mensagens: sua fala + resposta coerente com o assunto */
    convo(id, tone, gain) {
      const c = UZ.Chars.get(id);
      const md = Media.mood(id, gain);
      const { t, ctx } = Media.topic(id, tone);
      const cx = Media.ctx(c, ctx);
      const me = U.tpl(t.me, cx);
      const reply = Media.flavor(c, U.tpl(t[md] && t[md].length ? t[md] : t.n, cx), md, tone === 'zoeira');
      return { me, reply, mood: md };
    },
    /** acha no banco a mensagem que a pessoa mandou: { ops: suas respostas, cx, segue } (null = não pede resposta) */
    achaFala(m) {
      const C = CV();
      if (!banco) {
        const re = (t) => new RegExp('^' + t.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\w+)\}/g, '(.+?)') + '$'), nomes = (t) => (t.match(/\{\w+\}/g) || []).map((x) => x.slice(1, -1));
        banco = Object.values(C.npc).flat().map((x) => ({ re: re(x.t), nomes: nomes(x.t), ops: x.ops }));
        Object.entries(C.segue).forEach(([t, ops]) => banco.push({ re: re(t), nomes: nomes(t), ops, segue: true }));
      }
      for (const x of banco) { const r = x.re.exec(m.t); if (r) { const cx = {}; x.nomes.forEach((n, i) => { cx[n] = r[i + 1]; }); return { ops: x.ops, segue: !!x.segue, cx }; } }
      return m.k && (C.npc[m.k] || C.geral) && m.k !== 'convite' ? { ops: C.geral, cx: {} } : null;
    },
    /** última mensagem da pessoa ainda sem resposta (até 4 dias; pergunta no fim da conversa, só no mesmo dia) */
    pendingFrom(id) {
      const S = UZ.S(), th = S.zap[id] || [], last = th[th.length - 1];
      if (!last || last.me || last.inv || last.answered || S.time.day - last.d > 4) return null;
      const f = Media.achaFala(last);
      return f && !(f.segue && last.d !== S.time.day) ? Object.assign(f, { msg: last }) : null;
    },
    /** o que você pode responder à mensagem pendente */
    respostas(id) { const c = UZ.Chars.get(id), p = Media.pendingFrom(id); return p ? p.ops.map((o) => U.tpl(o.me, Media.ctx(c, p.cx))) : []; },
    /** você escolhe a resposta i (sem i, sorteia) e a pessoa reage a ela */
    replyTo(id, pend, i, gain) {
      const c = UZ.Chars.get(id), md = Media.mood(id, gain), o = pend.ops[i] || U.pick(pend.ops), cx = Media.ctx(c, pend.cx);
      return { me: U.tpl(o.me, cx), reply: md === 'f' ? U.pick(['Ok.', 'Tá.', 'Sei.']) : Media.flavor(c, U.tpl(o.re, cx), md), mood: md };
    },

    // ---------- Socialgram ----------
    authorName(a) {
      if (a === 'player') return UZ.S().player.artName;
      if (a === 'fofoca') return 'Fofoca da Cena';
      if (a === 'fan') return fanNick();
      if (a && a.startsWith && a.startsWith('page:')) return a.slice(5);
      return UZ.Chars.name(a);
    },
    post(o) {
      const S = UZ.S(), p = S.player;
      const post = Object.assign({ id: U.uid('po'), d: S.time.day, likes: 0, comments: [], kind: 'geral', tags: [] }, o);
      post.name = Media.authorName(post.author);
      if (post.author === 'player') {
        post.likes = Math.round(p.fans * U.rf(0.03, 0.09) * (1 + Math.max(0, p.buzz) / 25) + U.ri(3, 20));
        post.comments = Media.genComments(post);
      } else if (post.author !== 'fan' && S.chars[post.author] && S.chars[post.author].art) {
        post.likes = Math.round(S.chars[post.author].art.fans * U.rf(0.02, 0.07));
      } else if (S.chars[post.author]) post.likes = U.ri(4, 140);
      else post.likes = U.ri(40, 4000);
      if (post.author !== 'player' && !post.comments.length) post.comments = Media.npcComments(post);
      S.feed.unshift(post);
      if (S.feed.length > 220) S.feed.length = 220;
      UZ.bus.emit('feed', post);
      return post;
    },
    genComments(post) {
      const S = UZ.S(), p = S.player, a = p.attrs;
      const n = U.ri(2, 4);
      const out = [];
      for (let i = 0; i < n; i++) {
        let good = 0.35 + a.resp / 160 - p.persona.polemico / 300, bad = 0.12 + p.persona.polemico / 250 + (a.pop > 45 ? 0.08 : 0) + (post.kind === 'ostentacao' && a.life < 30 ? 0.25 : 0);
        const r = U.r();
        const kind = r < good ? 'bom' : r < good + bad ? 'ruim' : 'neutro';
        const t = U.pick(COMMENTS[kind]);
        if (!out.some((x) => x.t === t)) out.push({ who: fanNick(), t, k: kind });
      }
      // gente que você conhece também comenta
      const fr = UZ.Rel.friends(2).filter((x) => x.c.role !== 'contato');
      if (fr.length && U.chance(0.45)) { const x = U.pick(fr); out.unshift({ who: x.c.nome, t: U.pick(CV().comments.amigo), k: 'bom', friend: x.id }); }
      return out;
    },
    npcComments(post) {
      const n = U.ri(0, 3), out = [];
      U.sample(CV().comments.geral, n).forEach((t) => out.push({ who: fanNick(), t, k: 'neutro' }));
      const c = UZ.S().chars[post.author];
      if (c && !c.art) {
        const fr = UZ.Rel.contacts().filter((x) => x.id !== post.author && x.c.role !== 'contato' && x.lv >= 1 && (x.c.role === c.role || x.c.zone === c.zone));
        if (fr.length && U.chance(0.5)) { const x = U.pick(fr); out.unshift({ who: x.c.nome, t: U.pick(CV().comments.amigo), k: 'bom' }); }
      }
      return out;
    },
    /** posts do dia: artistas, gente que você conhece, fãs, páginas, lojas e casas */
    dailyFeed(day) {
      const S = UZ.S(), F = CV().feed;
      const arts = UZ.Chars.activeArtists();
      if (!arts.length) return;
      const evs = UZ.World.upcomingEvents(6).filter((e) => !e.own && ['festa', 'show', 'festival', 'encontro', 'batalha', 'openmic'].includes(e.kind));
      const evCtx = (e) => ({ e: e.nome, v: UZ.World.poi(e.poi).nome, nv: U.noNa(UZ.World.poi(e.poi).nome), d: U.fala(e.day), pr: e.price ? U.money(e.price) : 'grátis' });
      const known = UZ.Rel.contacts().filter((x) => x.c.role !== 'contato');
      const n = U.ri(4, 8);
      for (let i = 0; i < n; i++) {
        const roll = U.r();
        try {
          if (roll < 0.36) {
            // artista (os conhecidos e os maiores aparecem mais)
            const c = U.pickW(arts, (a) => (UZ.Rel.get(a.id) ? 4 : 1) * (1 + Math.log10(1 + a.art.fans) / 2));
            const myEv = evs.find((e) => (e.artists || []).includes(c.id));
            let kind = U.pick(['artista_dia', 'artista_dia', 'artista_estudio', 'artista_opiniao', 'artista_pergunta', 'artista_tbt']);
            const cx = Media.ctx(c);
            if (myEv && U.chance(0.7)) { kind = 'artista_show'; Object.assign(cx, evCtx(myEv)); }
            Media.post({ author: c.id, text: U.tpl(F[kind], cx), kind: kind === 'artista_opiniao' ? 'opiniao' : 'dia' });
          } else if (roll < 0.58 && known.length) {
            // gente que você conhece (amigos, família, pessoas da cena)
            const x = U.pick(known.filter((k) => !k.c.art) .length ? known.filter((k) => !k.c.art) : known);
            const cx = Media.ctx(x.c);
            const ev = U.pick(evs.filter((e) => ['festa', 'show', 'festival'].includes(e.kind)));
            if (ev) Object.assign(cx, evCtx(ev));
            const list = x.c.role === 'familia' && (x.c.sub === 'mãe' || x.c.sub === 'pai') ? F.familia : F.pessoa.filter((t) => ev || !t.includes('{e}'));
            Media.post({ author: x.id, text: U.tpl(list, cx), kind: 'vida' });
          } else if (roll < 0.74) {
            const a = U.pickW(arts, (z) => z.art.fans), b = U.pick(arts);
            const so = Object.values(S.songs).filter((s) => s.a === a.id).sort((x, y) => y.r - x.r)[0];
            Media.post({ author: 'fan', text: U.tpl(F.fan, { a: a.nome, b: b.nome, s: so ? so.t : 'aquele som' }), kind: 'fan' });
          } else if (roll < 0.86) {
            const page = U.pick(CV().pages);
            const top = (S.charts.week || []).slice(0, 3).map((e) => S.songs[e.sid]).filter(Boolean);
            const a = U.pick(arts.filter((z) => z.art.tier <= 3).length ? arts.filter((z) => z.art.tier <= 3) : arts), b = U.pick(arts);
            let list = page === 'Memes do Rap SP' ? F.meme : F.enquete;
            const cx = { a: a.nome, b: b.nome };
            if (page !== 'Memes do Rap SP' && top.length === 3 && U.chance(0.4)) { list = F.ranking; Object.assign(cx, { s1: top[0].t, s2: top[1].t, s3: top[2].t, a: UZ.Chars.name(top[0].a) }); }
            Media.post({ author: 'page:' + page, text: U.tpl(list, cx), kind: 'pagina' });
          } else if (roll < 0.93 && evs.length) {
            const e = U.pick(evs);
            Media.post({ author: 'page:' + (UZ.World.poi(e.poi).real ? 'Cena Paulista' : UZ.World.poi(e.poi).nome), text: U.tpl(F.agenda, evCtx(e)), kind: 'agenda' });
          } else {
            const t = U.tpl(F.loja, Media.ctx(null));
            Media.post({ author: 'page:' + (t.includes('Quarto Andar') ? 'Quarto Andar' : t.includes('MyCar') ? 'MyCar' : 'PicadilhaStore'), text: t, kind: 'loja' });
          }
        } catch (e) { /* um post a menos não quebra o dia */ }
      }
    },
    POST_TYPES: {
      dia: { nome: 'Cotidiano', desc: 'Foto do dia a dia. Mantém o público por perto.', persona: null, fans: 1, buzz: 0.3 },
      divulgacao: { nome: 'Divulgar lançamento', desc: 'Empurra seu último som. Sem som lançado, não faz sentido.', persona: 'comercial', fans: 1.2, buzz: 0.8, needSong: true },
      bastidores: { nome: 'Bastidores do estúdio', desc: 'Mostra o processo. Gera expectativa para o próximo projeto.', persona: 'engajado', fans: 1.3, buzz: 0.6, needProject: true },
      opiniao: { nome: 'Opinião sobre a cena', desc: 'Posicionamento. Pode gerar respeito... ou treta.', persona: 'engajado', fans: 1.1, buzz: 1.5 },
      polemica: { nome: 'Falar o que pensa (sem filtro)', desc: 'Engajamento alto, risco alto.', persona: 'polemico', fans: 1.6, buzz: 3 },
      ostentacao: { nome: 'Ostentação', desc: 'Exibe roupas, carro, casa. Exige Life Style para não virar piada.', persona: 'extravagante', fans: 1.3, buzz: 1.5 },
      fas: { nome: 'Agradecer aos fãs', desc: 'Responde comentários e fortalece a base.', persona: 'engajado', fans: 0.8, buzz: 0.2, retention: true },
      arte: { nome: 'Arte experimental', desc: 'Um trecho estranho e bonito. Divide opiniões.', persona: 'experimental', fans: 0.9, buzz: 0.8 },
      sumir: { nome: 'Post enigmático (sumir um tempo)', desc: 'Reservado. Diminui hate e aumenta a curiosidade.', persona: 'reservado', fans: 0.4, buzz: 1 },
    },
    playerPost(kind, extra = {}) {
      const S = UZ.S(), p = S.player, T = Media.POST_TYPES[kind];
      const lim = UZ.CFG.ENERGY.freeLimits.posts;
      S.daily.posts = (S.daily.posts || 0) + 1;
      const useful = S.daily.posts <= lim;
      const latest = UZ.Music.playerSongs()[0];
      if (T.needSong && !latest) return { ok: false, msg: 'Você ainda não lançou nada.' };
      const proj = Object.values(S.projects).find((x) => x.status === 'producao' || x.status === 'agendado');
      if (T.needProject && !proj) return { ok: false, msg: 'Nenhum projeto em produção para mostrar.' };
      const texts = {
        dia: ['Mais um dia de corre. Seguimos.', 'Café, caderno e beat. Rotina.', 'A quebrada em dia de sol é outra coisa.', 'Quem tá comigo desde o começo sabe.'],
        divulgacao: [`"${latest ? latest.t : ''}" tá no Musicton. Dá o play e compartilha!`, `Já ouviu "${latest ? latest.t : ''}"? Link na bio.`],
        bastidores: [`Gravando "${proj ? proj.title : ''}". Vem coisa pesada.`, 'Madrugada no estúdio. Esse projeto tá diferente.'],
        opiniao: ['A cena precisa valorizar quem tá começando. Simples assim.', 'Rap é compromisso com a verdade. Não é só número.', 'Shows na periferia deveriam pagar o mesmo que no centro.'],
        polemica: ['Metade da cena tá copiando a outra metade. Falei.', 'Tem muito artista grande que não aguenta 5 minutos numa batalha.', 'Prêmio da cena é marmelada e todo mundo sabe.'],
        ostentacao: ['Trabalhei pra isso. Não pedi licença.', 'Nova peça no armário. Quem pode, pode.', 'Do busão lotado pra isso aqui. Deus é bom.'],
        fas: ['Li todos os comentários. Obrigado(a) por cada play ❤', 'Sem vocês eu não sou nada. Tamo junto!', 'Respondendo todo mundo hoje!'],
        arte: ['Isso aqui não é pra todo mundo. 🌀', 'Um ruído que virou música. Ou o contrário.', 'Testando um som novo. Diz aí.'],
        sumir: ['...', 'Volto quando for a hora.', '🌑'],
      };
      const post = Media.post({ author: 'player', text: extra.text || U.pick(texts[kind]), kind, song: kind === 'divulgacao' && latest ? latest.id : null });
      p.last.post = S.time.day;
      S.stats.posts = (S.stats.posts || 0) + 1;
      if (!useful) return { ok: true, msg: 'Postado. (Você já postou bastante hoje: sem efeito extra, e o público começa a cansar.)', post, fx: false };
      // efeitos
      const a = p.attrs;
      // crescimento sublinear: posts mantêm o público perto, mas não multiplicam seguidores
      const dim = [1, 0.5, 0.25][S.daily.posts - 1] || 0.2;
      UZ.Attr.change('fans', Math.round((Math.pow(p.fans, 0.55) * 0.04 * T.fans * (1 + Math.max(0, p.buzz) / 40) + U.ri(1, 5)) * dim), 'Post');
      UZ.Attr.change('buzz', T.buzz * dim, 'Post');
      if (T.persona) UZ.Attr.persona(T.persona, 1.6);
      if (kind === 'divulgacao' && latest && !S.daily['promo_' + latest.id]) { S.daily['promo_' + latest.id] = 1; latest.pk = Math.round(latest.pk * 1.03 + 15); UZ.Social.empurra(latest, dim); }
      if (kind === 'opiniao') UZ.Attr.change('resp', U.chance(0.6 + a.skill / 300) ? 0.5 : -0.6, 'Opinião');
      if (kind === 'polemica') {
        const good = U.chance(0.35 + a.resp / 250);
        UZ.Attr.change('resp', good ? 0.8 : -2.2, 'Polêmica');
        if (U.chance(0.35)) UZ.Events.trigger('polemica_repercute', {});
      }
      if (kind === 'ostentacao') { if (a.life < 25) UZ.Attr.change('resp', -1.5, 'Ostentação sem lastro'); else UZ.Attr.change('pop', 0.4, 'Ostentação'); }
      if (kind === 'fas') { UZ.Attr.change('well', 1, 'Carinho dos fãs'); }
      if (kind === 'sumir') { p.buzz = Math.max(p.buzz, 2); }
      if (kind === 'arte') UZ.Attr.change('resp', U.chance(0.5) ? 0.4 : -0.2, 'Arte experimental');
      return { ok: true, msg: `Postado: ${post.likes} curtidas.`, post, fx: true };
    },
    reply(postId, tone) {
      // responder um comentário/hater: mesmo limite de posts
      const S = UZ.S();
      S.daily.posts = (S.daily.posts || 0) + 1;
      if (S.daily.posts > UZ.CFG.ENERGY.freeLimits.posts) return { ok: true, msg: 'Respondido (sem efeito extra hoje).' };
      if (tone === 'humor') { UZ.Attr.change('buzz', 1, 'Resposta'); UZ.Attr.change('resp', 0.3, 'Resposta com humor'); }
      else if (tone === 'agressivo') { UZ.Attr.change('buzz', 2, 'Treta'); UZ.Attr.change('resp', -0.8, 'Bateu boca'); UZ.Attr.persona('polemico', 2); }
      else { UZ.Attr.change('resp', 0.2, 'Resposta educada'); UZ.Attr.persona('engajado', 1); }
      return { ok: true, msg: 'Resposta publicada.' };
    },

    // ---------- Notícias ----------
    news(cat, title, body, opt = {}) {
      const S = UZ.S();
      // a cobertura sobre o jogador depende da influência dele
      if (opt.minInf != null && S.player && title.includes(S.player.artName) && S.player.attrs.inf < opt.minInf) return null;
      const n = { id: U.uid('nw'), d: S.time.day, cat, title, body, src: U.pick(PAGES) };
      S.news.unshift(n);
      if (S.news.length > 160) S.news.length = 160;
      if (S.player && title.includes(S.player.artName)) {
        Media.note('noticias', title, { tone: cat === 'polemica' ? 'bad' : 'good' });
        S.stats.manchetes = (S.stats.manchetes || 0) + 1;
      }
      UZ.bus.emit('news', n);
      return n;
    },
    // forma como a mídia descreve o jogador depende da imagem e influência
    playerDescriptor() {
      const p = UZ.S().player, prof = UZ.Attr.profile().id, top = UZ.Attr.topPersona(1)[0];
      if (prof === 'referencia') return U.pick(['o nome do momento', 'uma das maiores vozes da cena', 'referência do rap paulista']);
      if (prof === 'polemico' || (top && top.k === 'polemico')) return U.pick(['o(a) polêmico(a)', 'quem vive causando', 'o(a) artista que divide opiniões']);
      if (prof === 'cult') return U.pick(['o(a) queridinho(a) do underground', 'nome cultuado da cena', 'artista de culto']);
      if (p.attrs.inf < 20) return U.pick(['o(a) novato(a)', 'o(a) iniciante', 'um nome novo']);
      return U.pick(['o(a) artista em ascensão', 'a promessa da cena', 'o(a) MC que tá crescendo']);
    },
    npcNews(kind, c, ctx = {}) {
      const S = UZ.S(), tier = c.art ? c.art.tier : 4;
      const big = tier <= 1;
      const T = {
        retorno: [`${c.nome} volta do hiato`, 'Fãs comemoram o retorno.'],
        revelacao: [`Conheça ${c.nome}, nova aposta da cena`, `Com som ${UZ.DATA.styles[c.art.style].nome.toLowerCase()}, ${c.nome} começa a chamar atenção.`],
        assinatura: [`${c.nome} assina com a ${ctx.label}`, 'Novo capítulo na carreira.'],
        saiuLabel: [`${c.nome} deixa a ${ctx.label}`, 'Fim de contrato ou treta nos bastidores?'],
        entrouMob: [`${c.nome} agora é da ${ctx.mob}`, 'O coletivo ganha força.'],
        saiuMob: [`${c.nome} sai da ${ctx.mob}`, 'Bastidores agitados.'],
        hiato: [`${c.nome} anuncia pausa na carreira`, 'Saúde mental em primeiro lugar, disse.'],
        diss: [`${c.nome} solta diss contra ${ctx.alvo}`, 'A internet já escolheu um lado.'],
        paz: [`${c.nome} e ${ctx.alvo} fazem as pazes`, 'Foto juntos selou a reconciliação.'],
      }[kind];
      if (!T) return;
      if (['revelacao', 'diss', 'paz', 'assinatura'].includes(kind) || big || U.chance(0.35)) Media.news(kind === 'diss' ? 'treta' : 'cena', T[0], T[1]);
      if (kind === 'diss') Media.post({ author: c.id, text: `Recado dado. Quem sabe, sabe. #${ctx.alvo.replace(/\s/g, '')}`, kind: 'diss' });
    },
    npcFeed(kind, c, ctx = {}) {
      if (kind === 'indireta') Media.post({ author: c.id, text: U.pick(['Tem gente que só sabe falar...', 'Cuidado com quem bate palma pra você.', 'Fala de mim mas não lança nada kkkk', 'Respeito se conquista. Não se compra.']), kind: 'indireta' });
    },
    trendNews(g, t) {
      const gn = UZ.DATA.styles[g].nome, tn = UZ.DATA.themes[t].nome;
      Media.news('tendencia', `${gn} domina as playlists da temporada`, `Curadores apontam também alta de músicas com tema "${tn}".`);
      Media.post({ author: 'page:Hype SP', text: `TENDÊNCIA: ${gn} tá em alta e o público quer ${tn.toLowerCase()}. Quem vai aproveitar?`, kind: 'tendencia' });
    },

    // ---------- repercussões ----------
    showRepercussion(entry, reac, final) {
      const S = UZ.S(), p = S.player, v = UZ.World.poi(entry.where);
      if (reac === 'explodiu') {
        Media.post({ author: 'fan', text: `O show de ${p.artName} ${U.noNa(v.nome)} foi surreal 🔥🔥`, kind: 'show' });
        Media.news('show', `${p.artName} faz show marcante ${U.noNa(v.nome)}`, `Público saiu falando de ${Media.playerDescriptor()}.`, { minInf: 15 });
      } else if (reac === 'vaiou') {
        Media.post({ author: 'fofoca', text: `Clima pesado no show de ${p.artName}. Teve vaia 😬`, kind: 'polemica' });
      }
    },
    battleRepercussion(entry, champ) {
      const p = UZ.S().player;
      Media.post({ author: 'page:Rap na Veia', text: `${p.artName} levou a ${entry.title}! Vídeo das finais no ar.`, kind: 'batalha' });
      if (entry.data.tier >= 1) Media.news('batalha', `${p.artName} vence a ${entry.title}`, 'Punchlines que já viraram meme.');
    },
  };

  // ---------- reações a acontecimentos ----------
  UZ.bus.on('release', ({ project: pj, songs }) => {
    const S = UZ.S(), p = S.player;
    const lead = songs[0];
    Media.post({ author: 'player', text: `${{ single: 'Single', ep: 'EP', album: 'Álbum' }[pj.type]} "${pj.title}" disponível no Musicton! ${songs.length > 1 ? songs.length + ' faixas.' : ''}`, kind: 'lancamento', song: lead.id });
    if (pj.q >= 70) Media.post({ author: 'page:Underground Diário', text: `"${pj.title}" de ${p.artName} é ${pj.q >= 80 ? 'um dos melhores lançamentos do ano' : 'um trabalho muito acima da média'}.`, kind: 'critica' });
    else if (pj.q < 40) Media.post({ author: 'fan', text: `Ouvi o som novo do(a) ${p.artName}... esperava mais.`, kind: 'critica' });
    UZ.Rel.friends(3).filter((x) => x.c.role !== 'contato').slice(0, 3).forEach((x) => Media.zap(x.id, Media.zapLine('parabens', x.c), false, true, { k: 'parabens' }));
    (lead.f || []).forEach((fid) => { const c = S.chars[fid]; if (c) Media.post({ author: fid, text: `Meu verso em "${lead.t}" com ${p.artName} tá no ar!`, kind: 'lancamento', song: lead.id }); });
    if (pj.type === 'album' || p.attrs.inf >= 30) Media.news('lancamento', `${p.artName} lança ${{ single: 'o single', ep: 'o EP', album: 'o álbum' }[pj.type]} "${pj.title}"`, pj.q >= 70 ? 'Crítica elogia a produção.' : pj.q < 40 ? 'Recepção dividida.' : 'Fãs já comentam as faixas.');
    UZ.Time.after(7, 'releaseWeekReview', { pid: pj.id });
  });
  UZ.bus.on('npcRelease', ({ c, song, alb }) => {
    if (c.art.tier <= 3 || U.chance(0.3)) Media.post({ author: c.id, text: alb ? `ÁLBUM NOVO NO AR. Foram meses nisso. Ouçam do começo ao fim.` : U.pick([`"${song.t}" disponível agora!`, `Som novo: "${song.t}". Dá o play.`, `"${song.t}" saiu. Comenta aí o que achou.`]), kind: 'lancamento', song: song.id });
    if (c.art.tier <= 1 || alb) Media.news('lancamento', `${c.nome} lança ${alb ? 'álbum' : 'single'} "${song.t}"`, `${UZ.Chars.tierName(c)} da cena volta às plataformas.`);
  });
  UZ.bus.on('viral', ({ song, revival }) => {
    const S = UZ.S();
    const name = UZ.Chars.name(song.a);
    Media.post({ author: 'page:Hype SP', text: revival ? `"${song.t}" de ${name} voltou a bombar do nada 📈` : `"${song.t}" de ${name} viralizou! Todo mundo usando nos vídeos.`, kind: 'viral', song: song.id });
    Media.news('viral', revival ? `Música antiga de ${name} volta às paradas` : `"${song.t}" vira febre nas redes`, revival ? `Lançada em ${U.year(song.r)}, a faixa ganhou nova vida.` : 'O trecho virou trend.');
    if (song.a === 'player') UZ.Events.trigger(revival ? 'musica_antiga_volta' : 'viralizou', { sid: song.id });
  });
  UZ.bus.on('charts', (ch) => {
    const S = UZ.S(), p = S.player;
    const top = ch.week[0];
    if (top) { const s = S.songs[top.sid]; if (s) Media.news('parada', `"${s.t}" lidera a parada Musicton SP`, `${UZ.Chars.name(s.a)} segue no topo com ${U.num(top.w)} streams na semana.`); }
    ch.week.filter((e) => S.songs[e.sid] && S.songs[e.sid].a === 'player').forEach((e) => {
      const s = S.songs[e.sid];
      if (!e.prev) {
        Media.note('musicton', `"${s.t}" entrou na parada na posição #${e.pos}!`, { tone: 'good' });
        if (!S.flags.firstChart) { S.flags.firstChart = true; UZ.Attr.change('resp', 1.5, 'Primeira vez na parada'); Media.news('parada', `${p.artName} estreia na parada Musicton SP`, `"${s.t}" aparece em #${e.pos}.`); }
      }
      if (e.pos === 1 && e.prev !== 1) { Media.news('parada', `${p.artName} chega ao #1 com "${s.t}"`, 'Feito histórico na carreira.'); UZ.Attr.change('pop', 3, '#1 na parada'); S.stats.numero1 = (S.stats.numero1 || 0) + 1; }
    });
  });

  UZ.Media = Media;
})(typeof window !== 'undefined' ? window : globalThis);
