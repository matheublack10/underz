/* UNDERZ — ORQUESTRADOR
 * Cria campanhas, liga os temporizadores aos sistemas, executa compromissos
 * do calendário (com ou sem minigame), resolve confrontos, avalia a semana
 * de estreia dos lançamentos, acompanha metas e cuida do autosave.
 * A interface só conversa com o jogo por aqui e pelos managers.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  // ---------- temporizadores serializáveis ----------
  const T = UZ.Time;
  T.register('beatDelivered', (a) => UZ.Music.beatDelivered(a));
  T.register('mixDelivered', (a) => UZ.Music.mixDelivered(a));
  T.register('featReply', (a) => UZ.Music.featReply(a));
  T.register('featDelivered', (a) => UZ.Music.featDelivered(a));
  T.register('clipDelivered', (a) => UZ.Music.clipDelivered(a));
  T.register('mobJoinReply', (a) => UZ.Mob.joinReply(a));
  T.register('demoReply', (a) => UZ.Career.demoReply(a));
  T.register('npcFeatRelease', (a) => UZ.Career.npcFeatRelease(a));
  T.register('pdConvite', (a) => UZ.Prod.convite(a));
  T.register('pdLetra', (a) => UZ.Prod.letraPronta(a));
  T.register('pdOnda', (a) => UZ.Prod.onda(a));
  T.register('pdSemana', (a) => UZ.Prod.semana(a));
  T.register('eventFollow', (a) => UZ.Events.trigger(a.id, a.ctx || {}, true));
  T.register('releaseWeekReview', (a) => Game.releaseWeekReview(a));
  T.register('healed', () => UZ.Media.note('sistema', 'Você se recuperou da lesão.', { tone: 'good' }));

  // metas de carreira: guiam o começo sem impor um caminho
  const GOALS = [
    { id: 'g_letra', t: 'Escrever sua primeira letra', chk: (S) => Object.values(S.projects).some((p) => p.tracks.some((t) => t.lyr != null)), r: { well: 3 } },
    { id: 'g_batalha', t: 'Participar de uma batalha de rima', chk: (S) => (S.stats.batalhas || 0) >= 1, r: { resp: 1 } },
    { id: 'g_single', t: 'Lançar seu primeiro single', chk: (S) => (S.stats.lancamentos || 0) >= 1, r: { fans: 60 } },
    { id: 'g_1k', t: 'Chegar a 1.000 seguidores', chk: (S) => S.player.fans >= 1000, r: { well: 4 } },
    { id: 'g_openmic', t: 'Se apresentar num open mic', chk: (S) => (S.stats.openmics || 0) >= 1, r: { skill: 0.5 } },
    { id: 'g_show', t: 'Fazer o primeiro show pago', chk: (S) => (S.stats.shows || 0) >= 1, r: { resp: 1 } },
    { id: 'g_titulo', t: 'Ganhar uma batalha', chk: (S) => (S.stats.titulos || 0) >= 1, r: { well: 4 } },
    { id: 'g_5k', t: 'Chegar a 5.000 seguidores', chk: (S) => S.player.fans >= 5000, r: { well: 4 } },
    { id: 'g_ep', t: 'Lançar um EP ou álbum', chk: (S) => Object.values(S.projects).some((p) => p.status === 'lancado' && p.type !== 'single'), r: { resp: 1.5 } },
    { id: 'g_clipe', t: 'Lançar um projeto com videoclipe', chk: (S) => Object.values(S.projects).some((p) => p.status === 'lancado' && p.clip && p.clip.status === 'pronto'), r: { fans: 150 } },
    { id: 'g_parada', t: 'Entrar na parada Musicton SP', chk: (S) => !!S.flags.firstChart, r: { well: 5 } },
    { id: 'g_mob', t: 'Fazer parte de uma MOB', chk: (S) => !!S.player.mobId, r: { well: 3 } },
    { id: 'g_casa', t: 'Sair da casa da família', chk: (S) => S.player.homeId !== 'h_familia', r: { well: 4 } },
    { id: 'g_contrato', t: 'Assinar um contrato (ou recusar um com convicção)', chk: (S) => (S.stats.contratos || 0) >= 1 || S.offers.some((o) => o.kind === 'label' && o.status === 'recusada'), r: { resp: 1 } },
    { id: 'g_25k', t: 'Chegar a 25.000 seguidores', chk: (S) => S.player.fans >= 25000, r: { well: 5 } },
    { id: 'g_estadual', t: 'Vencer uma batalha estadual ou maior', chk: (S) => (S.stats.titulosGrandes || 0) >= 1, r: { resp: 2 } },
    { id: 'g_evento', t: 'Produzir seu próprio evento', chk: (S) => (S.stats.eventos || 0) >= 1, r: { resp: 1 } },
    { id: 'g_festival', t: 'Tocar num festival', chk: (S) => (S.stats.festivais || 0) >= 1, r: { fans: 400 } },
    { id: 'g_100k', t: 'Chegar a 100.000 seguidores', chk: (S) => S.player.fans >= 100000, r: { well: 6 } },
    { id: 'g_premio', t: 'Ganhar um Prêmio Underz da Cena', chk: (S) => (S.stats.premios || 0) >= 1, r: { well: 6 } },
    { id: 'g_negocio', t: 'Abrir uma marca ou produtora', chk: (S) => !!S.player.brand || !!UZ.Econ.myProdutora(), r: { resp: 1 } },
    { id: 'g_imovel', t: 'Comprar um imóvel', chk: (S) => (S.player.ownedHomes || []).length >= 1, r: { well: 6 } },
    { id: 'g_1m', t: 'Chegar a 1 milhão de seguidores', chk: (S) => S.player.fans >= 1e6, r: { well: 8 } },
    // depois do milhão: o que separa quem estourou de quem fica na história
    { id: 'g_numero1', t: 'Chegar ao #1 da parada', chk: (S) => (S.stats.numero1 || 0) >= 1, r: { resp: 2 } },
    { id: 'g_20mil', t: 'Cantar para 20 mil pessoas numa noite', chk: (S) => (S.stats.maiorPublico || 0) >= 20000, r: { well: 6 } },
    { id: 'g_nacional', t: 'Vencer a Final Nacional de batalha', chk: (S) => (S.stats.titulosNacionais || 0) >= 1, r: { resp: 4 } },
    { id: 'g_classico', t: 'Lançar um EP ou álbum com média 90 de qualidade', chk: (S) => Object.values(S.projects).some((p) => p.status === 'lancado' && p.type !== 'single' && p.songIds.length && U.avg(p.songIds.map((k) => S.songs[k]).filter(Boolean), (s) => s.q) >= 90), r: { resp: 3 } },
    { id: 'g_amor', t: 'Completar um ano de namoro', chk: (S) => { const x = UZ.Rel.partner(); return !!x && S.time.day - (x.r.since ?? S.time.day) >= 365; }, r: { well: 6 } },
    { id: 'g_elenco', t: 'Ter 3 artistas na sua produtora', chk: () => { const x = UZ.Econ.myProdutora(); return !!x && x.roster.length >= 3; }, r: { resp: 2 } },
    { id: 'g_200m', t: 'Somar 200 milhões de streams', chk: (S) => (S.stats.streams || 0) >= 2e8, r: { fans: 5000 } },
    { id: 'g_10premios', t: 'Juntar 10 Prêmios Underz da Cena', chk: (S) => (S.stats.premios || 0) >= 10, r: { resp: 3 } },
    { id: 'g_mansao', t: 'Comprar um imóvel de mais de R$ 2 milhões', chk: (S) => (S.player.ownedHomes || []).some((x) => x.price >= 2e6), r: { well: 6 } },
    { id: 'g_3m', t: 'Chegar a 3 milhões de seguidores', chk: (S) => S.player.fans >= 3e6, r: { well: 8 } },
    { id: 'g_topo', t: 'Ser o artista mais seguido da cena', chk: (S) => S.player.fans >= 1e6 && UZ.Chars.activeArtists().every((c) => c.art.fans < S.player.fans), r: { resp: 5 } },
  ];

  const Game = {
    GOALS,

    // ======================= NOVA CAMPANHA =======================
    /** o: { nome, artName, g, look, origin, style, zone, seed } */
    newCampaign(o) {
      const C = UZ.CFG.START;
      const S = UZ.blankState();
      const seed = (o.seed >>> 0) || ((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0);
      S.meta.seed = seed;
      S.meta.id = 'c' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
      S.meta.rng = seed; // setState restaura o RNG a partir de meta.rng
      UZ.setState(S);
      UZ.RNG.seed(seed);
      const O = UZ.DATA.origins[o.origin] || UZ.DATA.origins.batalha;
      const parts = (o.nome || 'Fulano da Silva').trim().split(/\s+/);
      const sur = parts.length > 1 ? parts[parts.length - 1] : U.pick(UZ.DATA.names.sur);
      S.player = {
        id: 'player', nome: o.nome || 'Fulano da Silva', artName: (o.artName || 'MC Anônimo').slice(0, 24), g: o.g || 'm', sur, romPref: ['m', 'f', 'a'].includes(o.romPref) ? o.romPref : 'a',
        zone: o.zone || 'leste', origin: o.origin || 'batalha', style: o.style || 'boombap', look: o.look || UZ.Chars.randLook(o.g || 'm'),
        attrs: { pop: 0, resp: C.respect + O.resp, skill: C.skillBase + O.skill, life: 0, well: C.well, inf: 0 },
        fans: Math.max(80, C.fans + O.fans), buzz: 0, money: C.money + O.money,
        energy: 4, energyMax: 4, fatigue: 0,
        persona: { polemico: 0, reservado: 0, engajado: 0, extravagante: 0, comercial: 0, experimental: 0 },
        wardrobe: [], homeId: 'h_familia', ownedHomes: [], vehicles: [], gear: [], job: null, labelDeal: null, mobId: null, brand: null, manager: null,
        heat: 0, last: { release: null, show: null, post: 0 }, royaltyPending: 0, flags: {}, moods: [], studied: 0, awards: [], giftBeats: [],
        beatmaker: O.flag === 'beatmaker',
      };
      S.ledger = [];
      UZ.Econ.tx(0, 'outros', 'Início da carreira', 'start');
      // roupas de quem está começando
      ['c01', 'c07', 'c15', 'c20'].forEach((id) => S.player.wardrobe.push({ uid: U.uid('w'), itemId: id, day: -U.ri(120, 400) }));
      if (O.flag === 'beatmaker') S.player.gear.push('sg_mic');

      UZ.Chars.generateWorld();
      const fam = UZ.Chars.makeFamily(sur);
      const friends = UZ.Chars.makeFriends(S.player.origin);
      UZ.ProdIA.garante();
      UZ.World.tick(0);
      UZ.Music.rollTrends(0);
      UZ.Music.yearStart(0);
      UZ.Music.weeklyCharts(0);
      UZ.Attr.recalc();
      T.morning();
      UZ.Attr.recalc();
      for (let k = 0; k < 3; k++) UZ.Media.dailyFeed(0);

      // primeiras mensagens: o mundo já está em movimento
      const mae = fam.find((c) => c.sub === 'mãe');
      UZ.Media.zap(mae.id, `Filho(a), boa sorte nessa da música. Mas não esquece de se alimentar, hein. ❤`, false, true, { k: 'familia' });
      const bm = friends.find((c) => c.pro);
      if (bm) UZ.Media.zap(bm.id, `Salve, ${S.player.artName}! Tenho uns beats aqui. Quando começar um som, me chama que eu faço de graça (no meu tempo, né kkk).`, false, true, { k: 'musica' });
      const bf = friends.find((c) => c.battleFriend);
      const bev = bf && UZ.World.upcomingEvents(7).find((e) => e.kind === 'batalha' && (e.tier || 0) === 0 && e.day > 0);
      if (bf && bev) UZ.Media.zap(bf.id, `${U.fala(bev.day)[0].toUpperCase() + U.fala(bev.day).slice(1)} tem ${bev.nome} ${U.noNa(UZ.World.poi(bev.poi).nome)}. Bora se inscrever junto? Eu te encontro lá.`, false, true, { k: 'convite', inv: { ev: bev.id, st: 'pendente' } });
      UZ.Media.post({ author: 'player', text: `Nova fase. ${S.player.artName} na pista. Quem tá comigo? 🎤`, kind: 'dia' });
      UZ.Media.note('sistema', 'Bem-vindo(a) ao UNDERZ. Abra SUA CARREIRA para começar seu primeiro som, ou a CIDADE para batalhas e rolês. Quando a energia acabar, toque em Avançar dia.', { tone: 'good' });
      S.flags.goals = {};
      return S;
    },

    // ======================= COMPROMISSOS =======================
    MG: { show: 'rhythm', evento: 'rhythm', batalha: 'battle', confronto: 'fight' },
    entry(id) { return UZ.S().cal.find((e) => e.id === id); },
    /** o que a interface precisa saber para executar o compromisso */
    canDo(id) {
      const S = UZ.S(), e = Game.entry(id);
      if (!e || e.status !== 'pendente') return { ok: false, msg: 'Compromisso indisponível.' };
      if (e.day !== S.time.day) return { ok: false, msg: e.day > S.time.day ? `Só pode ser feito em ${U.fmtDate(e.day)}.` : 'A data já passou.' };
      if (e.auto) return { ok: false, msg: 'Acontece automaticamente.' };
      if (S.player.energy < (e.energy || 0)) return { ok: false, msg: `Precisa de ${e.energy} de energia (você tem ${S.player.energy}). Falte no trampo ou descanse menos antes.` };
      return { ok: true, mg: Game.MG[e.kind] || null, e };
    },
    /** gasta a energia e marca o compromisso como em andamento */
    begin(id) {
      const chk = Game.canDo(id);
      if (!chk.ok) return chk;
      const e = chk.e;
      if (e.energy) T.spend(e.energy, e.title);
      e.status = 'andamento';
      if (e.where) UZ.Econ.payFare(e.title);
      let setup = null;
      if (e.kind === 'batalha') setup = { opponents: UZ.Career.battleOpponents(e.data.tier || 0), tier: e.data.tier || 0 };
      if (e.kind === 'show') setup = { tier: e.data.tier, crowd: e.data.crowd, venue: UZ.World.poi(e.where).nome, songs: (e.data.prep || {}).set, eq: (e.data.prep || {}).eq };
      if (e.kind === 'evento') { const ev = UZ.S().ownEvents.find((x) => x.id === e.ref); setup = { tier: 2, crowd: ev ? ev.expected : 100, venue: UZ.World.poi(e.where).nome, songs: ev && ev.set, eq: ev && ev.eq }; }
      if (e.kind === 'confronto') setup = Object.assign({}, e.data);
      return { ok: true, mg: chk.mg, e, setup };
    },
    /** resultado do minigame (ou null = automático) */
    complete(id, result) {
      const S = UZ.S(), e = Game.entry(id);
      if (!e || e.status !== 'andamento') return { ok: false, msg: 'Nada a concluir.' };
      e.status = 'feito'; if (!['role', 'premiacao'].includes(e.kind)) S.player.ritmo = (S.player.ritmo || 0) + (['openmic', 'batalha'].includes(e.kind) ? 0.5 : 1); // agenda cheia pesa no bem-estar
      let out;
      switch (e.kind) {
        case 'show': {
          const auto = result == null;
          const r = UZ.Career.resolveShow(e, auto ? null : result.perf, auto);
          if (e.data.tier >= 4) S.stats.festivais = (S.stats.festivais || 0) + 1;
          out = { ok: true, msg: `${r.txt} Nota ${r.final}.${r.fee ? ' Cachê ' + U.money(r.fee) + '.' : ''}`, r };
          e.res = { txt: `Nota ${Math.round(r.final)}${r.fee ? ' • cachê ' + U.money(r.fee) : ''}`, good: r.final >= 66, bad: r.final < 46 };
          break;
        }
        case 'batalha': {
          const res = result || Game.autoBattle(e);
          const r = UZ.Career.resolveBattle(e, res);
          if (res.champion) S.flags.lastBattleWin = S.time.day;
          e.res = Game.battleLabel(res);
          ((e.data && e.data.with) || []).forEach((cid) => { if (S.chars[cid]) { UZ.Rel.change(cid, UZ.CFG.REL.roleGain * 1.3, 'Batalha juntos'); UZ.Rel.markSeen(cid); } });
          if ((e.data && e.data.with || []).length) r.msg += ' ' + e.data.with.map(UZ.Chars.name).join(', ') + ' estava lá com você.';
          if (res.champion && (e.data.tier || 0) >= 3) S.stats.titulosNacionais = (S.stats.titulosNacionais || 0) + 1;
          if (res.champion && (e.data.tier || 0) >= 2) S.stats.titulosGrandes = (S.stats.titulosGrandes || 0) + 1;
          out = { ok: true, msg: r.msg, r };
          break;
        }
        case 'gravacao': out = UZ.Music.doRecording(e); break;
        case 'feat': out = UZ.Career.doFeat(e); break;
        case 'publicidade': out = UZ.Career.doAd(e); break;
        case 'evento': out = UZ.Career.doEvent(e, result ? result.perf : null); if (out && out.ok) e.res = { txt: `${out.att}/${out.cap} pessoas • ${U.money(out.profit)}`, good: out.profit > 0, bad: out.profit < 0 }; break;
        case 'premiacao': {
          const won = UZ.Music.ceremony(e.ref, true);
          UZ.Attr.change('resp', 0.5, 'Presença na premiação');
          UZ.Attr.change('well', won.length ? 6 : -1, 'Premiação');
          const c = UZ.Chars.activeArtists().filter((x) => x.art.tier <= 2);
          if (c.length) { const m = U.pick(c); UZ.Rel.ensure(m.id, 0.5); }
          out = { ok: true, msg: won.length ? `Você venceu: ${won.join(', ')}!` : 'Não foi dessa vez, mas você circulou entre os grandes e fez contatos.' };
          e.res = won.length ? { txt: 'Venceu: ' + won.join(', '), good: true } : { txt: 'Não levou prêmio' };
          break;
        }
        case 'confronto': out = Game.resolveFight(e.data, result || Game.autoFight(e.data)); break;
        case 'role': {
          out = UZ.World.attend(e.ref, { paid: true, with: (e.data && e.data.with) || [] });
          const rev = S.cityEvents.find((x) => x.id === e.ref);
          e.res = rev && rev.done ? { txt: rev.done.txt, bad: rev.done.bad } : { txt: 'Ficou na porta sem grana', bad: true };
          break;
        }
        default: out = { ok: true, msg: 'Feito.' };
      }
      if (!e.res && out) e.res = { txt: out.ok === false ? 'Não rolou' : 'Feito' };
      // o evento da cidade ligado a esse compromisso fica marcado como concluído
      const cev = S.cityEvents.find((x) => x.id === e.ref || (x.own && x.own === e.ref));
      if (cev && !cev.done) cev.done = Object.assign({ kind: e.kind }, e.res);
      if (cev) S.daily.attended = (S.daily.attended || []).concat(cev.id);
      UZ.Attr.recalc();
      Game.checkGoals();
      UZ.bus.emit('cal', e);
      Game.save();
      return out;
    },
    /** onde você parou numa batalha de 3 rodadas */
    battleLabel(res) {
      const won = (res.rounds || []).filter(Boolean).length;
      if (res.champion) return { txt: 'Campeã(o)! Venceu as 3 rodadas 🏆', good: true, won };
      return { txt: ['Perdeu na 1ª rodada', 'Caiu na semifinal (venceu 1 rodada)', 'Vice: perdeu na final'][Math.min(2, won)], bad: won === 0, won };
    },
    /** executa direto (sem minigame) — usado pelo simulador e pelo botão "resolver rápido" */
    quick(id) {
      const b = Game.begin(id);
      if (!b.ok) return b;
      return Game.complete(id, null);
    },
    abort(id) {
      const e = Game.entry(id);
      if (e && e.status === 'andamento') return Game.complete(id, null);
      return { ok: false };
    },
    autoBattle(e) {
      const p = UZ.S().player, opp = UZ.Career.battleOpponents(e.data.tier || 0);
      const rounds = [];
      const met = [];
      for (const o of opp) {
        const me = p.attrs.skill * 0.8 + p.attrs.resp * 0.1 + U.rf(-14, 14) + (p.attrs.well < 30 ? -5 : 0);
        const win = me > o.lvl + U.rf(-6, 6);
        rounds.push(win);
        met.push({ nome: o.nome, g: o.g, respect: U.chance(0.75) });
        if (!win) break;
      }
      return { rounds, champion: rounds.length === 3 && rounds.every(Boolean), met };
    },

    // ======================= CONFRONTOS =======================
    autoFight(ctx) {
      const p = UZ.S().player, c = UZ.S().chars[ctx.npc];
      const me = 45 + (p.gymStreak || 0) * 0.5 + p.attrs.well * 0.2 + U.rf(-25, 25);
      const them = 45 + (c && c.traits ? c.traits.temper * 20 : 10) + U.rf(-25, 25);
      return { win: me >= them, margin: U.clamp((me - them) / 40, -1, 1), fled: false };
    },
    /** ctx: {npc, public, startedBy:'player'|'npc', reason}; r: {win, margin -1..1, fled} */
    resolveFight(ctx, r) {
      const S = UZ.S(), p = S.player, c = S.chars[ctx.npc];
      const nome = c ? c.nome : 'o rival';
      const out = [];
      S.stats.brigas = (S.stats.brigas || 0) + 1;
      if (r.fled) {
        UZ.Attr.change('resp', -2, 'Correu da briga');
        UZ.Attr.change('well', 1, 'Saiu inteiro(a)');
        return { ok: true, msg: `Você saiu de cena antes de piorar. Inteiro(a), mas a história vai circular.` };
      }
      const startedByMe = ctx.startedBy === 'player';
      if (r.win) {
        // vencer não é automaticamente bom: depende de quem começou e de onde foi
        const dr = startedByMe ? (ctx.public ? 0.5 : 1) : 2.5 + Math.max(0, r.margin) * 1.5;
        UZ.Attr.change('resp', dr, 'Confronto');
        UZ.Attr.change('well', -2, 'Adrenalina e arrependimento');
        UZ.Attr.persona('polemico', 3);
        out.push(startedByMe ? `Você levou a melhor contra ${nome}, mas foi você quem foi atrás.` : `${nome} veio pra cima e você se defendeu bem.`);
      } else {
        UZ.Attr.change('resp', startedByMe ? -3.5 : -1.5, 'Confronto');
        UZ.Attr.change('well', -7, 'Apanhou');
        UZ.Attr.persona('polemico', 2);
        if (U.chance(0.45 + Math.max(0, -r.margin) * 0.3)) {
          const days = U.ri(3, 9);
          p.injuredUntil = S.time.day + days;
          UZ.Econ.tx(-U.ri(80, 400), 'saude', 'Farmácia e consulta');
          T.after(days, 'healed', {});
          out.push(`Você se machucou: menos energia por ${days} dias.`);
        }
        out.push(`${nome} levou a melhor.`);
      }
      if (c) UZ.Rel.change(c.id, r.win && !startedByMe && U.chance(0.3) ? 0.6 : -1.2, 'Confronto', { hostile: true, silent: true });
      // consequências públicas
      if (ctx.public) {
        if (U.chance(0.3)) { const fine = U.ri(600, 2500); UZ.Econ.tx(-fine, 'multa', 'Advogado e acordo (briga em público)'); out.push(`Processo por lesão corporal: ${U.money(fine)} em advogado e acordo.`); }
        if (p.attrs.pop > 15) {
          UZ.Attr.change('buzz', 4, 'Vídeo da briga');
          UZ.Media.post({ author: 'fofoca', text: `VÍDEO: ${p.artName} e ${nome} saíram na mão${ctx.reason ? ' por causa de ' + ctx.reason : ''}. Quem tá certo(a)?`, kind: 'polemica' });
          if (p.attrs.inf > 25) UZ.Media.news('polemica', `${p.artName} se envolve em briga com ${nome}`, 'Vídeo circula nas redes.', { minInf: 25 });
        }
        if (p.labelDeal) { UZ.Media.note('carreira', `${S.orgs[p.labelDeal.labelId].nome} não gostou nada do vídeo da briga.`, { tone: 'bad' }); p.labelDeal.marketing = Math.max(0.8, p.labelDeal.marketing - 0.1); }
        Object.values(S.orgs).filter((o) => o.type === 'brand' && U.chance(0.5)).forEach((b) => { S.flags['brandBan_' + b.id] = S.time.day + 90; });
      }
      // família e parceiro(a) reagem
      const par = UZ.Rel.partner();
      if (par && U.chance(0.6)) { UZ.Rel.change(par.id, -0.5, 'Preocupação com a briga', { silent: true }); UZ.Media.zap(par.id, 'Briga? Sério? Você podia ter se machucado feio.', false, true, { k: 'briga' }); }
      const mae = UZ.Rel.contacts().find((x) => x.c.sub === 'mãe');
      if (mae && ctx.public && U.chance(0.5)) UZ.Media.zap(mae.id, 'Vi um vídeo seu brigando. Não te criei pra isso.', false, true, { k: 'briga' });
      UZ.Attr.recalc();
      return { ok: true, msg: out.join(' ') };
    },
    /** escolha de evento que pede minigame vira um compromisso imediato */
    eventMinigame(mg) {
      const S = UZ.S();
      if (mg.type !== 'fight') return null;
      const e = T.addCommitment({ day: S.time.day, kind: 'confronto', title: `Confronto com ${UZ.Chars.name(mg.npc)}`, ref: mg.npc, data: mg, energy: 0, important: true });
      e.status = 'andamento';
      return e;
    },

    // ======================= SEMANA DE ESTREIA =======================
    releaseWeekReview({ pid }) {
      const S = UZ.S(), p = S.player, pj = S.projects[pid];
      if (!pj || !pj.songIds) return;
      const songs = pj.songIds.map((id) => S.songs[id]).filter(Boolean);
      const streams = Math.round(U.sum(songs, (s) => s.tot));
      const lead = songs[0];
      const expected = Math.max(150, p.fans * 0.9 * (pj.type === 'single' ? 1 : 1.6) + UZ.CFG.MUSIC.promoEfeito(pj.promo || 0) * 2);
      pj.week1 = streams;
      UZ.Media.note('musicton', `"${pj.title}": ${U.num(streams)} streams na primeira semana.`, { tone: streams >= expected ? 'good' : 'info' });
      if (streams >= expected * 1.7) {
        UZ.Events.trigger('lancamento_sucesso', { title: pj.title, streams, sid: lead.id }, true);
        if (!p.labelDeal && U.chance(0.35)) UZ.Career.labelScout(S.time.day);
      } else if (streams <= expected * 0.45) {
        UZ.Events.trigger('lancamento_flop', { title: pj.title, streams, sid: lead.id }, true);
      }
    },

    // ======================= METAS =======================
    checkGoals() {
      const S = UZ.S();
      if (!S || !S.player) return;
      S.flags.goals = S.flags.goals || {};
      GOALS.forEach((g) => {
        if (S.flags.goals[g.id]) return;
        let ok = false;
        try { ok = g.chk(S); } catch (e) { ok = false; }
        if (ok) {
          S.flags.goals[g.id] = S.time.day;
          const r = UZ.EX.fx(g.r, 'Meta');
          UZ.Media.note('sistema', `Meta cumprida: ${g.t}${r ? ' (' + r + ')' : ''}`, { tone: 'good' });
          UZ.bus.emit('goal', g);
        }
      });
    },
    goalsView(n = 4) {
      const S = UZ.S(), done = S.flags.goals || {};
      return GOALS.filter((g) => !done[g.id]).slice(0, n);
    },

    // ======================= AVANÇO DO TEMPO =======================
    /** pendências que impedem ou deveriam alertar antes de avançar */
    blockers() {
      const S = UZ.S();
      return {
        pending: S.pending.length,
        today: T.today().filter((e) => !e.auto && e.status === 'pendente'),
        running: S.cal.filter((e) => e.status === 'andamento'),
      };
    },
    /** mode: 'day' | 'next' | 'routine' ; opt.days para rotina */
    advance(mode, opt = {}) {
      const S = UZ.S();
      const b = Game.blockers();
      if (b.pending) return { ok: false, blocked: 'decisao', msg: 'Resolva as decisões pendentes antes de avançar.' };
      b.running.forEach((e) => Game.complete(e.id, null));
      if (b.today.length && !opt.force) return { ok: false, blocked: 'compromisso', msg: 'Você tem compromisso hoje.', list: b.today };
      let res;
      const before = { money: S.player.money, fans: S.player.fans, day: S.time.day, teto: S.player.energyMax };
      if (mode === 'next') res = T.advanceUntilNext(opt.max || 60);
      else if (mode === 'routine') res = T.runRoutine(opt.days || 7);
      else { if (S.time.routine && opt.useRoutine) UZ.World.runRoutineToday(); res = { days: 1, res: T.advanceDay() }; }
      UZ.Attr.recalc();
      Game.checkGoals();
      Game.save();
      return { ok: true, days: res.days, reasons: res.res.reasons, delta: { money: S.player.money - before.money, fans: Math.round(S.player.fans - before.fans), teto: S.player.energyMax < before.teto ? T.motivoTeto(before.teto) : null } };
    },

    // ======================= SALVAR =======================
    save() { if (UZ.Save && UZ.Save.auto) { UZ.syncRng(); UZ.Save.auto(); } },
    async load(id) {
      const s = await UZ.Save.load(id);
      if (!s) return false;
      UZ.setState(s);
      const S = UZ.S();
      if (!S.flags.romanceV2) {
        S.flags.romanceV2 = true;
        const fr = UZ.Rel.contacts().filter((x) => x.c.role === 'amigo').map((x) => x.c);
        if (!fr.some((c) => c.romanceable && UZ.Chars.likes(c))) UZ.Chars.romanceFriends(fr);
      }
      // romance só entre adultos: desfaz o que campanhas antigas tenham criado
      Object.values(S.chars).forEach((c) => { if (c.age < 18 && c.romanceable) { c.romanceable = false; const r = S.rel[c.id]; if (r && r.dating) r.dating = false; } });
      // cobrança por corre que ficou na fila de quem nunca fez ou já parou
      if (UZ.Corre.dias() > 1) S.pending = S.pending.filter((x) => (UZ.Events.get(x.id) || {}).tag !== 'corre');
      UZ.Attr.recalc();
      return true;
    },

    // resumo para o painel de carreira
    summary() {
      const S = UZ.S(), p = S.player;
      return {
        dias: S.time.day, anos: U.round(S.time.day / 365, 1), lancamentos: S.stats.lancamentos || 0, faixas: S.stats.faixas || 0,
        shows: S.stats.shows || 0, batalhas: S.stats.batalhas || 0, titulos: S.stats.titulos || 0, premios: S.stats.premios || 0,
        streams: Math.round(U.sum(UZ.Music.playerSongs(), (s) => s.tot)), patrimonio: UZ.Econ.netWorth(), pico: Math.round(p.fansMax || p.fans),
        numero1: S.stats.numero1 || 0, feats: S.stats.feats || 0, eventos: S.stats.eventos || 0, profile: UZ.Attr.profile(),
      };
    },
  };

  UZ.Game = Game;
})(typeof window !== 'undefined' ? window : globalThis);
