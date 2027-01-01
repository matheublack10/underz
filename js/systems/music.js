/* UNDERZ — MUSIC MANAGER (produção, obras, discografia, streams, paradas, prêmios)
 *
 * Produção de cada faixa: LETRA -> BEAT -> GRAVAÇÃO -> MIX (+ feat opcional).
 * Projeto: capa, clipe e divulgação opcionais; data de lançamento agendada.
 *
 * QUALIDADE (habilidade, profissionais, estúdio) e SUCESSO COMERCIAL
 * (alcance = seguidores, marketing, feats, MOB, clipe, tendência, chiclete,
 * sorte) são variáveis diferentes. Um disco excelente pode vender pouco; uma
 * faixa mediana pode viralizar.
 *
 * Musicton e SUA CARREIRA leem estes mesmos registros.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;
  const M = () => UZ.CFG.MUSIC;

  const Music = {
    // ---------- utilidades ----------
    /** projeto por id: os seus ou os da sua produtora (pj.org) */
    proj(pid) { const S = UZ.S(); return S.projects[pid] || (S.prodProjects || {})[pid]; },
    /** quem paga o projeto tem o dinheiro? */
    pode(pj, v) { return pj && pj.org ? UZ.Prod.pode(v) : UZ.Econ.canAfford(v); },
    /** semSaldo: aviso certo para cada bolso */
    semSaldo(pj) { return pj && pj.org ? 'O caixa da produtora não cobre.' : 'Saldo insuficiente.'; },
    /** números de quem assina o projeto: você ou os artistas da produtora */
    perfil(pj) { const a = UZ.S().player.attrs; return pj && pj.org ? UZ.Prod.perfil(pj) : a; },
    /** nomes que você já usou em músicas, faixas e projetos */
    usados() {
      const S = UZ.S(), x = new Set();
      Object.values(S.songs).forEach((s) => { if (s.a === 'player') x.add(s.t); });
      Object.values(S.projects).concat(Object.values(S.prodProjects || {})).forEach((p) => { x.add(p.title); if (p.misterio) x.add(p.misterio.nome); p.tracks.forEach((t) => x.add(t.title)); });
      return x;
    },
    /** nomes que já estão rodando na cena: ninguém lança música igual à do mês */
    emAlta(day) {
      const x = Music.usados();
      Object.values(UZ.S().songs).forEach((s) => { if (day - s.r < 120) x.add(s.t); });
      return x;
    },
    /** o nome pedido, ou ele numerado se você já lançou um igual */
    livre(nome) {
      const x = Music.usados(); let n = 2, t = nome;
      while (x.has(t)) t = `${nome} Vol. ${n++}`;
      return t;
    },
    title(x = Music.usados()) {
      const W = UZ.DATA.songWords; let t;
      for (let i = 0; i < 40; i++) { t = U.chance(0.45) ? U.pick(W.solo) : U.pick(W.a) + ' ' + U.pick(W.b); if (!x.has(t)) break; }
      return t;
    },
    projectTitle() {
      const x = Music.usados(), l = UZ.DATA.projectWords.filter((t) => !x.has(t));
      return l.length ? U.pick(l) : Music.title(x);
    },
    artistObj(id) {
      const S = UZ.S();
      if (id === 'player') { const p = S.player; return { fans: p.fans, resp: p.attrs.resp, buzz: p.buzz || 0, skill: p.attrs.skill }; }
      const c = S.chars[id]; return c && c.art ? c.art : null;
    },
    trendMult(style, theme) {
      const T = UZ.S().trends;
      return (T.genre[style] || 1) * (T.theme[theme] || 1);
    },
    appeal(s) { return (0.35 + s.q * 0.0065) * (0.55 + s.h * 0.009) * Music.trendMult(s.st, s.th); },
    songsOf(artistId) { return Object.values(UZ.S().songs).filter((s) => s.a === artistId || (s.f || []).includes(artistId)); },
    playerSongs() { return Object.values(UZ.S().songs).filter((s) => s.a === 'player').sort((a, b) => b.r - a.r); },
    monthlyListeners(artistId) {
      const songs = Object.values(UZ.S().songs).filter((s) => s.a === artistId);
      return Math.round(U.sum(songs, (s) => s.w) * 4.3 / 2.6);
    },

    // ======================= PROJETOS DO JOGADOR =======================
    createProject(type, title, theme, style, nTracks, casa) {
      const S = UZ.S();
      const lim = M().tracks[type];
      nTracks = U.clamp(Math.round(nTracks || lim[0]), lim[0], lim[1]);
      const id = U.uid('pj');
      const tracks = [], x = Music.usados(); x.add(title);
      for (let i = 0; i < nTracks; i++) { const t = Music.newTrack(type === 'single' || type === 'set' ? title : Music.title(x)); x.add(t.title); tracks.push(t); }
      const pj = {
        id, type, title: (title || Music.projectTitle()).slice(0, 40), theme, style, status: 'producao', created: S.time.day,
        tracks, cover: null, clip: null, promo: 0, releaseDay: null, songIds: [], target: null, spent: 0,
      };
      if (casa) return (S.prodProjects[id] = Object.assign(pj, casa, { rec: 0, tot: 0, mk: 0, sessoes: [] }));
      S.projects[id] = pj;
      S.stats.projetos = (S.stats.projetos || 0) + 1;
      return pj;
    },
    newTrack(title) { return { id: U.uid('tk'), title: title || Music.title(), lyr: null, lyrTries: 0, beat: null, vocal: null, mix: null, feat: null }; },
    cancelProject(pid) {
      const pj = Music.proj(pid);
      if (!pj || pj.status === 'lancado') return { ok: false };
      pj.status = 'cancelado';
      UZ.S().cal.filter((e) => e.ref === pid && e.status === 'pendente').forEach((e) => { e.status = 'cancelado'; });
      return { ok: true, msg: 'Projeto arquivado.' };
    },
    findTrack(pid, tid) { const pj = Music.proj(pid); return pj ? pj.tracks.find((t) => t.id === tid) : null; },
    trackStage(t) {
      if (t.lyr == null) return 'letra';
      if (!t.beat || t.beat.status !== 'pronto') return 'beat';
      if (t.vocal == null) return 'gravacao';
      if (!t.mix || t.mix.status !== 'pronto') return 'mix';
      if (t.feat && (t.feat.status === 'proposto' || t.feat.status === 'aceito')) return 'feat';
      return 'pronta';
    },
    projectReady(pj) { return pj.tracks.every((t) => Music.trackStage(t) === 'pronta'); },
    projectProgress(pj) {
      const st = { letra: 0, beat: 1, gravacao: 2, mix: 3, feat: 3.5, pronta: 4 };
      return U.avg(pj.tracks, (t) => st[Music.trackStage(t)]) / 4;
    },
    spend(pj, v, cat, desc) { if (pj.org) UZ.Prod.tx(-v, 'projetos', `${desc} (${pj.title})`); else UZ.Econ.tx(-v, cat, desc, U.uid('pr')); pj.spent += v; },

    // ---------- LETRA ----------
    writeLyrics(pid, tid) {
      const S = UZ.S(), p = S.player, pj = Music.proj(pid), t = Music.findTrack(pid, tid);
      if (pj.org) return UZ.Prod.escreve(pj, [tid]);
      if (!UZ.Time.spend(UZ.CFG.ENERGY.cost.compor, 'Compor')) return { ok: false, msg: 'Sem energia.' };
      const th = UZ.DATA.themes[pj.theme];
      let q = p.attrs.skill * 0.85 + U.rf(-6, 11) + 6;
      if (pj.theme === 'rua' && p.origin === 'batalha') q += 3;
      if (pj.theme === 'diss' && !pj.target) q -= 6;
      q = U.clamp(q - t.lyrTries * 1.5, 5, 98);
      const old = t.lyr;
      t.lyr = Math.max(t.lyr || 0, Math.round(q));
      t.lyrTries++;
      UZ.Attr.change('skill', 0.12, 'Escrita');
      if (th && th.persona) UZ.Attr.persona(th.persona, 0.6);
      return { ok: true, msg: old == null ? `Letra de "${t.title}" escrita (qualidade ${t.lyr}).` : `Você reescreveu "${t.title}". Qualidade: ${old} → ${t.lyr}.` };
    },

    // ---------- BEAT ----------
    beatSelf(pid, tid) {
      const p = UZ.S().player, pj = Music.proj(pid), t = Music.findTrack(pid, tid);
      if (pj.org) return UZ.Prod.beatCasa(pj, [tid]);
      if (!UZ.Time.spend(UZ.CFG.ENERGY.cost.beatProprio, 'Produzir beat')) return { ok: false, msg: 'Sem energia.' };
      const q = Math.round(U.clamp(M().selfBeatQ(p.attrs.skill) + U.rf(-5, 6) + (p.origin === 'estudio' ? 6 : 0), 5, 95));
      t.beat = { src: 'self', q, status: 'pronto' };
      UZ.Attr.change('skill', 0.08, 'Produção');
      return { ok: true, msg: `Beat próprio pronto (qualidade ${q}).` };
    },
    beatInternet(pid, tid) {
      const pj = Music.proj(pid), t = Music.findTrack(pid, tid);
      const price = M().internetBeatPrice;
      if (!Music.pode(pj, price)) return { ok: false, msg: Music.semSaldo(pj) };
      Music.spend(pj, price, 'producao', 'Licença de beat (internet)');
      const q = Math.round(U.rf(...M().internetBeatQ));
      t.beat = { src: 'net', q, status: 'pronto' };
      return { ok: true, msg: `Licença de beat comprada (qualidade ${q}). Barato, mas genérico.` };
    },
    /** com que nome o projeto bate na porta de um profissional: na produtora vale o melhor entre você, os artistas dele e a casa */
    cartaz(pj) {
      const S = UZ.S(), a = Music.perfil(pj); if (!pj || !pj.org) return a;
      const eu = S.player.attrs, l = (pj.artistas || []).map((id) => S.chars[id]).filter((x) => x && x.art), casa = UZ.Prod.pd().nivel * 7;
      return { pop: Math.max(a.pop, eu.pop, casa, ...l.map((x) => UZ.Chars.artistPop(x))), resp: Math.max(a.resp, eu.resp, ...l.map((x) => x.art.resp)) };
    },
    proAvailable(c, pj) {
      const pr = c.pro, a = Music.cartaz(pj), pop = a.pop, seu = pj && pj.org ? ' Nem você nem o elenco do projeto chegaram lá.' : '';
      if (!pr) return { ok: false };
      if (UZ.Rel.level(c.id) <= -2) return { ok: false, msg: `${c.nome} não quer trabalhar com você.` };
      if (pr.minPop && pop < pr.minPop) return { ok: false, msg: `Só trabalha com quem tem popularidade ${pr.minPop}+.${seu}` };
      if (pr.minResp && a.resp < pr.minResp) return { ok: false, msg: `Só trabalha com quem tem respeito ${pr.minResp}+.${seu}` };
      return { ok: true };
    },
    proPrice(c) {
      const lv = UZ.Rel.level(c.id);
      return Math.round(c.pro.price * (1 - Math.max(0, lv) * 0.05));
    },
    beatOrder(pid, tid, proId) {
      const S = UZ.S(), pj = Music.proj(pid), t = Music.findTrack(pid, tid), c = S.chars[proId];
      const av = Music.proAvailable(c, pj); if (!av.ok) return av;
      const price = c.pro.friend && !pj.org ? 0 : Music.proPrice(c);
      if (price && !Music.pode(pj, price)) return { ok: false, msg: Music.semSaldo(pj) };
      if (price) Music.spend(pj, price, 'profissionais', `Beat de ${c.nome}`);
      const styleFit = (c.pro.styles || []).includes(pj.style) ? 4 : -3;
      const due = S.time.day + (c.pro.friend ? U.ri(4, 10) : U.ri(2, 6));
      t.beat = { src: 'pro', proId, q: Math.round(U.clamp(c.pro.skill + styleFit + U.rf(-5, 5), 10, 98)), status: 'encomendado', due, price };
      UZ.Rel.ensure(proId, 0);
      UZ.Rel.change(proId, pj.org ? 0.06 : 0.25, 'Encomendou beat');
      UZ.Time.after(due - S.time.day, 'beatDelivered', { pid, tid });
      if (!pj.org) UZ.Media.zap(proId, U.pick(['Fechado! Te mando o beat em breve.', 'Bora! Já tô com uma ideia pra essa.', 'Recebido. Entrego no prazo.']), false);
      return { ok: true, msg: `${c.nome} vai entregar o beat até ${U.fmtDate(due, { short: true })}.` };
    },
    beatDelivered({ pid, tid }) {
      const S = UZ.S(), pj = Music.proj(pid), t = Music.findTrack(pid, tid);
      if (!pj || !t || !t.beat || t.beat.status !== 'encomendado' || pj.status === 'cancelado') return;
      if (pj.org) { t.beat.status = 'pronto'; return; }
      const c = S.chars[t.beat.proId];
      // chance de o produtor abandonar o projeto (evento narrativo)
      const risk = c.pro.friend ? 0.07 : 0.025;
      if (U.chance(risk) && !S.flags['abandono_' + pid]) {
        S.flags['abandono_' + pid] = true;
        UZ.Events.trigger('produtor_abandona', { npc: c.id, pid, tid });
        return;
      }
      t.beat.status = 'pronto';
      UZ.Media.zap(c.id, `Beat de "${t.title}" pronto. Ficou pesado 🔥`, false, true);
      UZ.Media.note('carreira', `Beat de "${t.title}" entregue por ${c.nome} (qualidade ${t.beat.q}).`, { tone: 'good' });
    },

    // beat ganhado de presente (evento) guardado para usar quando quiser
    beatGift(pid, tid, idx) {
      const p = UZ.S().player, t = Music.findTrack(pid, tid), g = (p.giftBeats || [])[idx];
      if (!t || !g) return { ok: false };
      t.beat = { src: 'gift', q: g.q, status: 'pronto', from: g.from };
      p.giftBeats.splice(idx, 1);
      return { ok: true, msg: 'Beat de presente aplicado (qualidade ' + g.q + ').' };
    },

    // ---------- GRAVAÇÃO ----------
    recordableTracks(pj) { return pj.tracks.filter((t) => t.lyr != null && t.beat && t.beat.status === 'pronto' && t.vocal == null); },
    recordHome(pid, tids) {
      const S = UZ.S(), p = S.player, pj = Music.proj(pid);
      tids = tids.slice(0, M().tracksPerSession);
      if (!tids.length) return { ok: false, msg: 'Nenhuma faixa pronta para gravar.' };
      if (!UZ.Time.spend(UZ.CFG.ENERGY.cost.gravacao, 'Gravar no celular')) return { ok: false, msg: 'Sem energia.' };
      tids.forEach((tid) => {
        const t = Music.findTrack(pid, tid);
        t.vocal = Math.round(U.clamp(M().selfVocalQ(p.attrs.skill) + U.rf(-5, 5), 5, 95));
        t.recAt = 'home';
      });
      UZ.Attr.change('skill', 0.15, 'Gravação');
      return { ok: true, msg: `Gravou ${tids.length} faixa(s) no celular. Num estúdio a voz sai melhor.` };
    },
    studios(pj) {
      const S = UZ.S(), p = S.player;
      const list = UZ.DATA.pois.filter((x) => x.type === 'estudio').map((x) => ({ id: x.id, nome: x.nome, q: x.studio.q, price: x.studio.price, zone: x.zone }));
      const deal = p.labelDeal && S.orgs[p.labelDeal.labelId];
      if (deal && !(pj && pj.org)) list.unshift({ id: 'label', nome: 'Estúdio do contrato (' + deal.nome + ')', q: deal.studioQ || 70, price: 0, zone: 'oeste' });
      const pr = UZ.Econ.myProdutora();
      if (pr) list.unshift({ id: 'produtora', nome: 'Estúdio da sua produtora', q: UZ.Prod.tec().voz, price: 0, zone: p.zone });
      return list;
    },
    scheduleRecording(pid, tids, studioId, day) {
      const S = UZ.S(), pj = Music.proj(pid);
      const st = Music.studios().find((x) => x.id === studioId);
      tids = tids.slice(0, M().tracksPerSession);
      if (!st || !tids.length) return { ok: false, msg: 'Escolha estúdio e faixas.' };
      if (day <= S.time.day) return { ok: false, msg: 'Sessões precisam ser agendadas a partir de amanhã.' };
      if (pj.org) return UZ.Prod.grava(pj, tids, st, day);
      if (UZ.Time.busyDay(day)) return { ok: false, msg: 'Você já tem compromisso nesse dia.' };
      if (st.price && !Music.pode(pj, st.price)) return { ok: false, msg: Music.semSaldo(pj) };
      if (st.price) Music.spend(pj, st.price, 'producao', `Diária de estúdio: ${st.nome}`);
      tids.forEach((tid) => { Music.findTrack(pid, tid).booked = true; });
      UZ.Time.addCommitment({ day, kind: 'gravacao', title: `Gravação: ${pj.title}`, ref: pid, data: { tids, studioId, q: st.q, nome: st.nome }, energy: UZ.CFG.ENERGY.cost.gravacao, where: studioId });
      return { ok: true, msg: `Sessão marcada no ${st.nome} para ${U.fmtDate(day)}.` };
    },
    doRecording(entry) {
      const S = UZ.S(), p = S.player, pj = Music.proj(entry.ref);
      if (!pj) return { ok: false };
      const { tids, q } = entry.data;
      const perfBonus = p.attrs.well > 60 ? 2 : p.attrs.well < 30 ? -4 : 0;
      const out = [];
      tids.forEach((tid) => {
        const t = Music.findTrack(pj.id, tid); if (!t) return;
        t.vocal = Math.round(U.clamp(p.attrs.skill * 0.72 + q * 0.32 + perfBonus + U.rf(-5, 6), 5, 98));
        t.booked = false; t.recAt = entry.data.studioId;
        out.push(`${t.title}: ${t.vocal}`);
      });
      UZ.Attr.change('skill', 0.3, 'Sessão de estúdio');
      S.stats.sessoes = (S.stats.sessoes || 0) + 1;
      return { ok: true, msg: 'Sessão concluída. Voz gravada — ' + out.join(' · ') };
    },

    // ---------- MIX ----------
    mixSelf(pid, tid) {
      const p = UZ.S().player, pj = Music.proj(pid), t = Music.findTrack(pid, tid);
      if (pj.org) return UZ.Prod.mixCasa(pj, [tid]);
      if (!UZ.Time.spend(UZ.CFG.ENERGY.cost.mixProprio, 'Mixar')) return { ok: false, msg: 'Sem energia.' };
      const q = Math.round(U.clamp(M().selfMixQ(p.attrs.skill) + U.rf(-4, 5), 5, 92));
      t.mix = { src: 'self', q, status: 'pronto' };
      return { ok: true, msg: `Mix pronta (qualidade ${q}).` };
    },
    mixOrder(pid, tid, proId) {
      const S = UZ.S(), pj = Music.proj(pid), t = Music.findTrack(pid, tid), c = S.chars[proId];
      const av = Music.proAvailable(c, pj); if (!av.ok) return av;
      const price = Music.proPrice(c);
      if (!Music.pode(pj, price)) return { ok: false, msg: Music.semSaldo(pj) };
      Music.spend(pj, price, 'profissionais', `Mix de ${c.nome}`);
      const due = S.time.day + U.ri(2, M().mixDays.pro + 1);
      t.mix = { src: 'pro', proId, q: Math.round(U.clamp(c.pro.skill + U.rf(-4, 4), 10, 98)), status: 'encomendado', due };
      UZ.Rel.ensure(proId, 0); UZ.Rel.change(proId, pj.org ? 0.05 : 0.2, 'Contratou mix');
      UZ.Time.after(due - S.time.day, 'mixDelivered', { pid, tid });
      return { ok: true, msg: `${c.nome} entrega a mix até ${U.fmtDate(due, { short: true })}.` };
    },
    mixDelivered({ pid, tid }) {
      const t = Music.findTrack(pid, tid);
      if (!t || !t.mix || t.mix.status !== 'encomendado') return;
      t.mix.status = 'pronto';
      if (Music.proj(pid).org) return;
      UZ.Media.note('carreira', `Mix de "${t.title}" entregue (qualidade ${t.mix.q}).`, { tone: 'good' });
    },
    mixAllSelf(pid) {
      const pj = Music.proj(pid);
      const ts = pj.tracks.filter((t) => t.vocal != null && !t.mix);
      if (!ts.length) return { ok: false, msg: 'Nada para mixar.' };
      return Music.mixSelf(pid, ts[0].id);
    },

    // ---------- FEAT ----------
    featRequirements(c) {
      const pop = UZ.Chars.artistPop(c);
      return { pop: Math.max(0, Math.round(pop - 22)), resp: Math.max(0, Math.round(c.art.resp - 25)) };
    },
    featFee(c, pj) {
      const lv = UZ.Rel.level(c.id);
      if (lv >= 3) return 0;
      const inf = UZ.Chars.artistInf(c);
      const pinf = Music.perfil(pj).inf;
      if (inf <= pinf + 4) return 0;
      return Math.round(UZ.CFG.SHOWS.feeBase(inf) * 0.6 / 50) * 50;
    },
    featPropose(pid, tid, artistId) {
      const S = UZ.S(), pj = Music.proj(pid), t = Music.findTrack(pid, tid), c = S.chars[artistId];
      if (!c || !c.art) return { ok: false };
      if (t.feat && t.feat.status !== 'recusado') return { ok: false, msg: 'Essa faixa já tem feat em andamento.' };
      if (UZ.Rel.level(artistId) <= -2) return { ok: false, msg: `${c.nome} é seu rival. Nem adianta.` };
      if (pj.org && pj.artistas.includes(artistId)) return { ok: false, msg: `${c.nome} já está no projeto.` };
      const fee = Music.featFee(c, pj);
      if (fee && !Music.pode(pj, fee)) return { ok: false, msg: `${c.nome} cobra ${U.money(fee)} pelo verso.` };
      t.feat = { id: artistId, status: 'proposto', fee };
      UZ.Rel.ensure(artistId, 0);
      UZ.Time.after(U.ri(1, 4), 'featReply', { pid, tid });
      return { ok: true, msg: `Proposta enviada para ${c.nome}${fee ? ` (cachê pedido: ${U.money(fee)})` : ''}. Resposta pelo Zap.` };
    },
    featReply({ pid, tid }) {
      const S = UZ.S(), pj = Music.proj(pid), a = Music.perfil(pj), t = Music.findTrack(pid, tid);
      if (!t || !t.feat || t.feat.status !== 'proposto' || (pj.org && !UZ.Prod.minha())) return;
      const c = S.chars[t.feat.id];
      const req = Music.featRequirements(c);
      const lv = UZ.Rel.level(c.id);
      let chance = 0.35 + lv * 0.12 + (a.pop - req.pop) / 60 + (a.resp - req.resp) / 70;
      if (t.feat.fee) chance += 0.25;
      if (c.art.rivals.some((r) => UZ.Rel.level(r) >= 3)) chance -= 0.1;
      if (c.art.mobId && c.art.mobId === S.player.mobId) chance += 0.3;
      if (pj.org && c.art.labelId === pj.org) chance += 0.5;
      chance = U.clamp(chance, 0.04, 0.95);
      if (U.chance(chance)) {
        if (t.feat.fee) { if (!Music.pode(pj, t.feat.fee)) { t.feat.status = 'recusado'; UZ.Media.zap(c.id, 'Fechou o feat, mas o pix não caiu. Deixa pra próxima.', false); return; } Music.spend(pj, t.feat.fee, 'profissionais', `Cachê de feat: ${c.nome}`); }
        t.feat.status = 'aceito';
        const due = U.ri(3, 7);
        t.feat.due = S.time.day + due;
        UZ.Time.after(due, 'featDelivered', { pid, tid });
        UZ.Rel.change(c.id, pj.org ? 0.2 : 0.5, 'Aceitou feat');
        UZ.Media.zap(c.id, U.pick(['Bora! Manda o beat que eu escrevo.', 'Fechado. Vai ser pesado.', 'Tô dentro. Semana que vem mando meu verso.']), false, true);
      } else {
        t.feat.status = 'recusado';
        UZ.Media.zap(c.id, U.pick(['Agora não vai rolar, tô focado(a) no meu projeto.', 'Não é a minha vibe, mas boa sorte!', 'Tô sem agenda, desculpa.']), false, true);
      }
    },
    featDelivered({ pid, tid }) {
      const S = UZ.S(), t = Music.findTrack(pid, tid);
      if (!t || !t.feat || t.feat.status !== 'aceito') return;
      const c = S.chars[t.feat.id];
      t.feat.status = 'gravado';
      t.feat.q = Math.round(U.clamp(c.art.skill + U.rf(-6, 6), 10, 99));
      UZ.Media.note('carreira', `${c.nome} mandou o verso de "${t.title}".`, { tone: 'good' });
    },
    dropFeat(pid, tid) { const t = Music.findTrack(pid, tid); if (t) t.feat = null; return { ok: true }; },

    // ---------- CAPA / CLIPE / DIVULGAÇÃO ----------
    coverSelf(pid) {
      const p = UZ.S().player, pj = Music.proj(pid);
      if (pj.org) { const f = UZ.Prod.tec().foto; pj.cover = { src: f ? 'casa' : 'self', q: Math.round(U.clamp(f || M().capaCelular.base + UZ.Prod.perfil(pj).life * M().capaCelular.life, 5, 97) + U.rf(-3, 4)) }; return { ok: true, msg: `Capa pronta (qualidade ${pj.cover.q}).` }; }
      pj.cover = { src: 'self', q: Math.round(U.clamp(M().capaCelular.base + p.attrs.life * M().capaCelular.life + U.rf(...M().capaCelular.varia), 5, M().capaCelular.teto)) };
      return { ok: true, msg: `Capa feita no celular (qualidade ${pj.cover.q}).` };
    },
    coverOrder(pid, proId) {
      const S = UZ.S(), pj = Music.proj(pid), c = S.chars[proId];
      const price = Music.proPrice(c);
      if (!Music.pode(pj, price)) return { ok: false, msg: Music.semSaldo(pj) };
      Music.spend(pj, price, 'profissionais', `Capa: ${c.nome}`);
      pj.cover = { src: 'pro', proId, q: Math.round(c.pro.skill + U.rf(-3, 5)) };
      UZ.Rel.ensure(proId, 0); UZ.Rel.change(proId, 0.2, 'Fez sua capa');
      return { ok: true, msg: `${c.nome} fez a capa (qualidade ${pj.cover.q}).` };
    },
    clipSelf(pid) {
      const p = UZ.S().player, pj = Music.proj(pid);
      if (pj.org) return UZ.Prod.clipeCasa(pj);
      if (!UZ.Time.spend(UZ.CFG.ENERGY.cost.clipe, 'Gravar clipe')) return { ok: false, msg: 'Sem energia.' };
      pj.clip = { src: 'self', q: Math.round(U.clamp(12 + p.attrs.life * 0.3 + p.attrs.skill * 0.15 + U.rf(-4, 8), 5, 55)), status: 'pronto' };
      return { ok: true, msg: `Clipe gravado no celular com os parceiros (qualidade ${pj.clip.q}).` };
    },
    clipOrder(pid, proId) {
      const S = UZ.S(), pj = Music.proj(pid), c = S.chars[proId];
      const av = Music.proAvailable(c, pj); if (!av.ok) return av;
      const price = Music.proPrice(c);
      if (!Music.pode(pj, price)) return { ok: false, msg: Music.semSaldo(pj) };
      Music.spend(pj, price, 'clipe', `Clipe: ${c.nome}`);
      const due = S.time.day + U.ri(6, 16);
      pj.clip = { src: 'pro', proId, q: Math.round(U.clamp(c.pro.skill + U.rf(-5, 5), 10, 99)), status: 'produzindo', due };
      UZ.Rel.ensure(proId, 0); UZ.Rel.change(proId, 0.25, 'Contratou clipe');
      UZ.Time.after(due - S.time.day, 'clipDelivered', { pid });
      return { ok: true, msg: `${c.nome} entrega o clipe até ${U.fmtDate(due, { short: true })}.` };
    },
    clipDelivered({ pid }) {
      const pj = Music.proj(pid);
      if (!pj || !pj.clip || pj.clip.status !== 'produzindo') return;
      pj.clip.status = 'pronto';
      // clipe entregue após o lançamento: dá um novo impulso
      if (pj.status === 'lancado') {
        const s = UZ.S().songs[pj.songIds[0]];
        if (s) { s.pk *= 1 + pj.clip.q / 260; s.clip = pj.clip.q; s.r2 = UZ.S().time.day; UZ.YouClip.publica(s, pj.clip.q); }
        UZ.Media.post({ author: pj.org ? pj.artista : 'player', text: `Clipe de "${pj.title}" no ar no YouClip!`, kind: 'divulgacao' });
      }
      UZ.Media.note('carreira', `Clipe de "${pj.title}" pronto (qualidade ${pj.clip.q}).`, { tone: 'good' });
    },
    setPromo(pid, v) { const pj = Music.proj(pid); pj.promo = Math.max(0, Math.round(v)); return { ok: true }; },
    setTarget(pid, artistId) { Music.proj(pid).target = artistId; },

    // ---------- AGENDAR LANÇAMENTO ----------
    scheduleRelease(pid, day) {
      const S = UZ.S(), pj = Music.proj(pid);
      if (!Music.projectReady(pj)) return { ok: false, msg: 'Todas as faixas precisam estar prontas.' };
      if (day <= S.time.day) return { ok: false, msg: 'Agende a partir de amanhã.' };
      if (pj.promo && !Music.pode(pj, pj.promo)) return { ok: false, msg: 'Saldo insuficiente para a divulgação escolhida.' };
      if (pj.org) {
        const f = UZ.Prod.festas[pj.festa || 0], falta = f ? f.custo - (pj.festaPaga || 0) : 0;
        if (falta > 0 && !UZ.Prod.pode(falta + pj.promo)) return { ok: false, msg: 'O caixa não cobre a divulgação e a festa juntas.' };
        if (falta > 0) { Music.spend(pj, falta, 'eventos', `${f.nome} de lançamento`); pj.festaPaga = f.custo; }
        pj.releaseDay = day; pj.status = 'agendado';
        return { ok: true, msg: `"${pj.title}" sai em ${U.fmtDate(day)}.` };
      }
      S.cal.filter((e) => e.ref === pid && e.kind === 'lancamento' && e.status === 'pendente').forEach((e) => { e.status = 'cancelado'; });
      pj.releaseDay = day; pj.status = 'agendado';
      UZ.Time.addCommitment({ day, kind: 'lancamento', title: `Lançamento: ${pj.title}`, ref: pid, energy: 0, auto: true });
      return { ok: true, msg: `"${pj.title}" sai em ${U.fmtDate(day)}. Divulgue antes!` };
    },

    // ---------- LANÇAMENTO (idempotente) ----------
    release(pid) {
      const S = UZ.S(), p = S.player, pj = Music.proj(pid);
      if (!pj || pj.status === 'lancado' || pj.status === 'cancelado') return null;
      if (pj.org && !Music.projectReady(pj)) { pj.status = 'producao'; pj.releaseDay = null; return null; } // voltou para o estúdio depois de agendado
      if (pj.org) return Music.releaseCasa(pj);
      const misterio = !!pj.misterio; if (misterio) UZ.Itens.revela(pj);
      pj.status = 'lancado'; pj.releaseDay = S.time.day;
      if (pj.promo) {
        if (p.money - pj.promo < UZ.CFG.ECON.creditLimit) pj.promo = Math.max(0, Math.floor(p.money - UZ.CFG.ECON.creditLimit));
        if (pj.promo) UZ.Econ.tx(-pj.promo, 'divulgacao', `Divulgação: ${pj.title}`, 'promo_' + pid);
      }
      const deal = p.labelDeal ? S.orgs[p.labelDeal.labelId] : null;
      const typeF = { single: 1, ep: 0.72, album: 0.58 }[pj.type];
      const sameStyle = true;
      const coverF = pj.cover ? pj.cover.q / 900 : -0.03;
      const songs = [];
      pj.tracks.forEach((t, i) => {
        const w = M().weights;
        let q = w.beat * t.beat.q + w.lyrics * t.lyr + w.vocal * t.vocal + w.mix * t.mix.q;
        if (t.feat && t.feat.status === 'gravado') q += (t.feat.q - q) * 0.18 + 2;
        if (pj.type === 'album' && sameStyle) q += 1.5;
        q = Math.round(U.clamp(q + Music.estudioCasa(pj) + U.gauss(0, 3), 1, 99));
        const th = UZ.DATA.themes[pj.theme];
        let h = U.gauss(50, 14) + th.hook + (t.beat.q - 50) * 0.2;
        if (pj.theme === 'diss' && pj.target) h += 8;
        h = Math.round(U.clamp(h, 5, 99));
        const feats = t.feat && t.feat.status === 'gravado' ? [t.feat.id] : [];
        const lead = i === 0;
        const s = Music.makeSong({
          t: t.title, a: 'player', f: feats, p: pid, q, h, th: pj.theme, st: pj.style, r: S.time.day,
          lb: deal ? deal.id : null, share: deal ? (p.labelDeal.share || deal.share) : 1,
          mkt: deal ? deal.marketing : 1, promo: lead ? pj.promo : pj.promo * 0.15, typeF: lead ? Math.max(typeF, 0.85) : typeF,
          clip: lead && pj.clip && pj.clip.status === 'pronto' ? pj.clip.q : 0, coverF, alb: pj.type !== 'single', target: pj.target,
        });
        songs.push(s);
      });
      pj.songIds = songs.map((s) => s.id);
      pj.q = Math.round(U.avg(songs, (s) => s.q));
      // efeitos sobre atributos
      const expected = 30 + p.attrs.resp * 0.45;
      const th = UZ.DATA.themes[pj.theme];
      let dr = U.clamp((pj.q - expected) / 9, -4, 5) * th.resp * ({ single: 1, ep: 1.25, album: 1.6 }[pj.type]);
      if (p.persona.experimental > 30 && dr > 0) dr *= 1.2;
      if (p.persona.comercial > 40 && dr > 0) dr *= 0.8;
      if (pj.theme === 'ostentacao' && p.attrs.life < 35) { dr -= 2; UZ.Media.post({ author: 'fofoca', text: `${p.artName} cantando ostentação morando de favor? A internet não perdoa 😂`, tags: ['polemica'] }); }
      if (pj.theme === 'diss' && !pj.target) dr -= 1;
      UZ.Attr.change('resp', dr, 'Recepção de ' + pj.title);
      UZ.Attr.change('buzz', { single: 2.5, ep: 4, album: 6 }[pj.type], 'Lançamento');
      if (th.persona) UZ.Attr.persona(th.persona, pj.type === 'album' ? 5 : 3);
      if (pj.style === 'experimental') UZ.Attr.persona('experimental', 3);
      p.last.release = S.time.day;
      S.stats.lancamentos = (S.stats.lancamentos || 0) + 1;
      S.stats.faixas = (S.stats.faixas || 0) + songs.length;
      if (pj.type === 'album') S.stats.albuns = (S.stats.albuns || 0) + 1;
      // obrigações contratuais
      if (p.labelDeal) p.labelDeal.delivered = (p.labelDeal.delivered || 0) + (pj.type === 'single' ? 1 : 2);
      // diss contra alguém
      if (pj.theme === 'diss' && pj.target) {
        UZ.Rel.change(pj.target, -1.5, 'Diss track', { hostile: true });
        UZ.Events.trigger('diss_repercussao', { npc: pj.target, pid });
      }
      if (misterio) { const fim = UZ.Itens.destino(pj, songs[0]); UZ.Events.trigger('misterio_saiu', { nome: pj.title, tema: UZ.DATA.themes[pj.theme].nome.toLowerCase(), estilo: UZ.DATA.styles[pj.style].nome, q: pj.q, fim }, true); }
      UZ.bus.emit('release', { project: pj, songs });
      return pj;
    },

    /** estúdio da casa onde você mora: soma na qualidade final das suas músicas. Projeto da produtora usa o estúdio dela */
    estudioCasa(pj) { return pj && pj.org ? 0 : UZ.Econ.home().estudio || 0; },

    /** lançamento de um projeto da produtora: mesma conta de qualidade, quem canta é o elenco */
    releaseCasa(pj) {
      const S = UZ.S(), P = UZ.Prod, o = P.minha(), c = S.chars[pj.artista], w = M().weights, th = UZ.DATA.themes[pj.theme];
      if (!o || !c || !c.art) { pj.status = 'cancelado'; return null; }
      pj.status = 'lancado'; pj.releaseDay = S.time.day;
      pj.promo = Math.round(U.clamp(pj.promo || 0, 0, Math.max(0, o.pd.caixa))); if (pj.promo) Music.spend(pj, pj.promo, 'divulgacao', 'Divulgação');
      const set = pj.type === 'set', typeF = { single: 1, ep: 0.72, album: 0.58, set: 1 }[pj.type], quim = set ? P.quimica(pj.artistas) : 0;
      if (set) pj.pesos = P.pesos(pj);
      const casa = pj.artistas.filter((x) => o.roster.includes(x)), pe = U.sum(casa, (x) => o.pd.contratos[x].fatia) / pj.artistas.length;
      const ens = (pj.pecas || {}).ensaio, coverF = (pj.cover ? pj.cover.q / 900 : -0.03) + (ens && ens.due <= S.time.day ? ens.q / 600 : 0);
      const songs = pj.tracks.map((t, i) => {
        const lead = i === 0, temF = t.feat && t.feat.status === 'gravado';
        let q = w.beat * t.beat.q + w.lyrics * t.lyr + w.vocal * t.vocal + w.mix * t.mix.q + (pj.type === 'album' ? 1.5 : 0) + quim * 6;
        if (temF) q += (t.feat.q - q) * 0.18 + 2;
        q = Math.round(U.clamp(q + U.gauss(0, 3), 1, 99));
        const h = Math.round(U.clamp(U.gauss(50, 14) + th.hook + (t.beat.q - 50) * 0.2 + (set ? 4 + quim * 5 : 0), 5, 99));
        const s = Music.makeSong({ t: t.title, a: pj.artista, f: set ? pj.artistas.filter((x) => x !== pj.artista) : temF ? [t.feat.id] : [], p: pj.id, q, h, th: pj.theme, st: pj.style, r: S.time.day, lb: o.id, share: 1,
          mkt: P.mkt(), promo: lead ? pj.promo : pj.promo * 0.15, typeF: lead ? Math.max(typeF, 0.85) : typeF, clip: lead && pj.clip && pj.clip.status === 'pronto' ? pj.clip.q : 0, coverF, alb: pj.type === 'ep' || pj.type === 'album', featK: set ? 0.42 : 0 });
        s.pe = U.round(pe, 3); if (set) s.ps = pj.pesos;
        return s;
      });
      pj.songIds = songs.map((s) => s.id); pj.q = Math.round(U.avg(songs, (s) => s.q));
      P.lancou(pj, songs);
      return pj;
    },

    makeSong(o) {
      const S = UZ.S();
      const id = o.id || U.uid('sg');
      const A = Music.artistObj(o.a);
      const resp = A ? A.resp : 30, fans = A ? A.fans : 500, buzz = A ? A.buzz || 0 : 0;
      const fansReach = fans * M().fanReach * (0.6 + resp / 250) * (1 + Math.max(0, buzz) / 30) * (o.typeF || 1);
      const featFans = U.sum((o.f || []).map((fid) => Music.artistObj(fid)).filter(Boolean), (x) => x.fans) * (o.featK || 0.12);
      let mob = 0;
      if (o.a === 'player' && S.player.mobId) mob = UZ.Mob.fansOf(S.orgs[S.player.mobId]) * 0.01;
      const promo = M().promoEfeito(o.promo || 0) * M().promoPerReal / 5;
      const clipF = 1 + (o.clip || 0) / 100 * M().clipBoost * 1.6;
      const base = fansReach + featFans + mob + promo;
      const pk = base * (o.mkt || 1) * clipF * (1 + (o.coverF || 0));
      const ext = base > 0 ? U.clamp((featFans + mob + promo + fansReach * 0.12) / base, 0.05, 0.95) : 0.5;
      const s = {
        id, t: o.t, a: o.a, f: o.f || [], p: o.p || null, q: o.q, h: o.h, th: o.th, st: o.st, r: o.r,
        tot: 0, d7: [0, 0, 0, 0, 0, 0, 0], w: 0, y: 0, pk: Math.round(pk), ext, vir: null, rad: null, best: 0,
        lb: o.lb || null, share: o.share == null ? 1 : o.share, clip: o.clip || 0, alb: !!o.alb, target: o.target || null,
      };
      if (o.a === 'player') s.hist = [];
      // chance de entrar na playlist editorial "Radar" (qualidade alta)
      if (o.q >= M().radarMinQ && U.chance(M().radarChance * (0.5 + (o.q - 70) / 30) * (o.a === 'player' && S.player.persona.experimental > 30 ? 1.25 : 1))) {
        s.rad = { s: o.r + U.ri(1, 5), u: o.r + 20, a: Math.round(U.rf(1500, 6000) * Math.pow(o.q / 80, 2)) };
      }
      S.songs[id] = s;
      if (s.clip) UZ.YouClip.publica(s, s.clip); // com clipe pronto, ele entra sozinho no YouClip
      return s;
    },

    // ======================= LANÇAMENTOS DE NPC =======================
    npcRelease(c, opt = {}) {
      const S = UZ.S(), a = c.art, day = opt.day != null ? opt.day : S.time.day;
      const themesByValue = { rua: ['rua', 'rua', 'introspectivo'], consciente: ['consciente', 'rua'], comercial: ['amor', 'festa', 'ostentacao'], festa: ['festa', 'festa', 'ostentacao'], arte: ['experimental', 'introspectivo'] };
      const theme = opt.theme || U.pick(themesByValue[c.values] || ['rua']);
      const th = UZ.DATA.themes[theme];
      const q = Math.round(U.clamp(U.gauss(a.skill * 0.92 + 6, 7), 5, 98));
      const h = Math.round(U.clamp(U.gauss(50, 14) + th.hook, 5, 99));
      const alb = a.tier <= 2 && U.chance(0.14);
      const feats = [];
      if (a.allies.length && U.chance(0.28)) { const al = S.chars[U.pick(a.allies)]; if (al && al.art && al.art.status === 'ativo') feats.push(al.id); }
      const lab = a.labelId ? S.orgs[a.labelId] : null;
      const s = Music.makeSong({ t: Music.title(Music.emAlta(day)), a: c.id, f: feats, q, h, th: theme, st: a.style, r: day, lb: a.labelId, mkt: lab ? lab.marketing : 1, promo: lab && lab.owner !== 'player' ? a.fans * 0.05 : 0, typeF: 1, alb, target: opt.target || null });
      a.songs++; a.lastRelease = Math.max(a.lastRelease, day);
      if (opt.silent) {
        const age = S.time.day - day;
        s.tot = Math.round(s.pk * Music.appeal(s) * U.rf(5, 9) + a.fans * 0.03 * Math.max(0, age));
        s.rad = null;
        UZ.YouClip.npc(s, c, true);
        return s;
      }
      UZ.YouClip.npc(s, c);
      // recepção
      a.resp = U.clamp(a.resp + U.clamp((q - (30 + a.resp * 0.45)) / 15, -2, 2.5), 0, 99);
      a.buzz = (a.buzz || 0) + (alb ? 5 : 2);
      UZ.bus.emit('npcRelease', { c, song: s, alb });
      return s;
    },

    // ======================= SIMULAÇÃO DIÁRIA DE STREAMS =======================
    tick(day) {
      const S = UZ.S(), p = S.player, Mc = M();
      const songs = Object.values(S.songs);
      // peso de catálogo por artista
      const W = {};
      songs.forEach((s) => {
        if (day - s.r >= 14) { s._cw = Music.appeal(s) * Math.pow(s.q / 60, 1.5); W[s.a] = (W[s.a] || 0) + s._cw; }
        else s._cw = 0;
      });
      const idx = ((day % 7) + 7) % 7;
      let playerStreams = 0, playerRoy = 0;
      const prod = UZ.Econ.myProdutora();
      songs.forEach((s) => {
        const A = Music.artistObj(s.a);
        if (!A) return;
        const age = day - s.r;
        if (age < 0) return;
        const ap = Music.appeal(s);
        const launch = s.pk * Math.pow(Mc.decay, age) * ap;
        let disc = 0;
        if (age < 45) disc = Mc.discoveryBase * Math.pow(Math.max(0, (s.q - 35) / 30), 2) * (0.6 + s.h / 100) * (1 - age / 45);
        let rad = 0;
        if (s.rad && day >= s.rad.s && day < s.rad.u) rad = s.rad.a * (1 - (day - s.rad.s) / (s.rad.u - s.rad.s + 1));
        let vir = 0;
        if (s.vir) {
          if (day < s.vir.u) vir = (3000 + A.fans * 0.12) * s.vir.m * Math.pow(0.86, day - s.vir.s);
          else s.vir = null;
        } else if (age < 60 && day > 0) {
          const pv = Mc.viralDaily * Math.pow(s.h / 55, 3) * (1 + Math.max(0, A.buzz || 0) / 20);
          if (U.chance(pv)) Music.goViral(s, day, false);
        }
        const cat = W[s.a] ? A.fans * 0.045 * (s._cw / W[s.a]) : 0;
        const tot = Math.max(0, Math.round((launch + disc + rad + vir + cat) * U.rf(0.86, 1.14)));
        const newL = launch * s.ext + disc + rad + vir;
        // conversão de ouvintes novos em seguidores
        const conv = newL * Mc.fanConv * Math.pow(s.q / 60, 0.8) * (0.6 + A.resp / 150) * UZ.Attr.fanSat(A.fans, s.a !== 'player');
        if (s.a === 'player') {
          const fg = conv * (p.persona.engajado > 30 ? 1.2 : 1);
          p.fans += fg;
          S.stats.fansStreams = (S.stats.fansStreams || 0) + fg;
          playerStreams += tot;
          const roy = tot * UZ.CFG.ECON.royaltyPerStream * s.share;
          playerRoy += roy;
          s.hist.push(tot); if (s.hist.length > 120) s.hist.shift();
        } else {
          A.fans += s.ps ? conv * 0.6 * (s.ps[s.a] || 1) : conv;
          if (prod && s.lb === prod.id) UZ.Prod.stream(s, tot);
        }
        // feats também ganham alguns ouvintes
        (s.f || []).forEach((fid) => {
          const F = Music.artistObj(fid);
          if (F && conv > 0) { if (fid === 'player') { const fg = conv * 0.35 * UZ.Attr.fanSat(p.fans) / Math.max(0.05, UZ.Attr.fanSat(A.fans, s.a !== 'player')); p.fans += fg; S.stats.fansFeats = (S.stats.fansFeats || 0) + fg; } else F.fans += conv * (s.ps ? 0.45 * (s.ps[fid] || 1) : 0.35); }
          if (fid === 'player') { playerStreams += tot * 0.0; }
        });
        s.w += tot - s.d7[idx]; s.d7[idx] = tot; s.y = tot; s.tot += tot;
      });
      p.royaltyPending = (p.royaltyPending || 0) + playerRoy;
      S.stats.streams = (S.stats.streams || 0) + playerStreams;
      S.daily.streams = playerStreams;
      // músicas antigas podem voltar (semanal)
      if (U.wd(day) === 3) songs.forEach((s) => {
        if (day - s.r > 120 && !s.vir && U.chance(Mc.revivalWeekly * Math.pow(s.h / 60, 2) * (s.q / 60))) Music.goViral(s, day, true);
      });
      // arquivar obras antigas e irrelevantes de NPCs
      if (U.dom(day) === 2) songs.forEach((s) => {
        const own = S.chars[s.a];
        const gone = own && own.art && own.art.status === 'aposentado';
        if (s.a !== 'player' && !(s.f || []).includes('player') && ((day - s.r > 240 && s.w < 150) || (gone && day - s.r > 90))) {
          const c = S.chars[s.a]; if (c && c.art) c.art.catalog += s.tot;
          delete S.songs[s.id];
        }
      });
      if (U.wd(day) === 1) Music.weeklyCharts(day);
      if (U.month(day) === UZ.CFG.WORLD.awardsMonth && U.dom(day) === 10) Music.nominate(day);
      if (U.month(day) === 0 && U.dom(day) === 1) Music.yearStart(day);
    },
    goViral(s, day, revival) {
      s.vir = { s: day, u: day + U.ri(7, 14), m: U.rf(1.5, 7) * (revival ? 0.8 : 1) };
      const A = Music.artistObj(s.a);
      if (A) A.buzz = Math.min(25, (A.buzz || 0) + 8);
      UZ.bus.emit('viral', { song: s, revival });
    },

    // ======================= PARADAS SEMANAIS =======================
    weeklyCharts(day) {
      const S = UZ.S();
      const prevPos = {};
      (S.charts.week || []).forEach((e) => { prevPos[e.sid] = e.pos; });
      const top = Object.values(S.songs).filter((s) => s.w > 0).sort((a, b) => b.w - a.w).slice(0, UZ.CFG.WORLD.chartSize);
      S.charts.week = top.map((s, i) => ({ sid: s.id, pos: i + 1, prev: prevPos[s.id] || 0, w: s.w }));
      top.forEach((s, i) => { s.best = s.best ? Math.min(s.best, i + 1) : i + 1; });
      // artistas por ouvintes mensais
      const ml = {};
      Object.values(S.songs).forEach((s) => { ml[s.a] = (ml[s.a] || 0) + s.w; });
      S.charts.artists = Object.keys(ml).map((a) => ({ a, ml: Math.round(ml[a] * 4.3 / 2.6) })).sort((x, y) => y.ml - x.ml).slice(0, 30);
      S.charts.lastWeek = day;
      // tendências mudam a cada ~2 meses
      if (!S.trends.until || day >= S.trends.until) Music.rollTrends(day);
      UZ.bus.emit('charts', S.charts);
    },
    rollTrends(day) {
      const S = UZ.S();
      const g = {}; Object.keys(UZ.DATA.styles).forEach((k) => { g[k] = U.round(U.rf(0.85, 1.12), 2); });
      const hot = U.pick(Object.keys(g)); g[hot] = U.round(U.rf(1.22, 1.38), 2);
      const t = {}; Object.keys(UZ.DATA.themes).forEach((k) => { t[k] = U.round(U.rf(0.9, 1.08), 2); });
      const hotT = U.pick(Object.keys(t).filter((k) => k !== 'diss')); t[hotT] = U.round(U.rf(1.15, 1.28), 2);
      S.trends = { genre: g, theme: t, hotGenre: hot, hotTheme: hotT, until: day + U.ri(50, 75) };
      UZ.Media.trendNews(hot, hotT);
    },

    // ======================= PREMIAÇÃO ANUAL =======================
    yearStart(day) {
      const S = UZ.S();
      S.yearStart = { day, fans: {} };
      UZ.Chars.artists().forEach((c) => { S.yearStart.fans[c.id] = c.art.fans; });
      S.yearStart.fans.player = S.player.fans;
      S.stats.battleYear = 0;
    },
    nominate(day) {
      const S = UZ.S(), p = S.player, y0 = U.year(day);
      const yearSongs = Object.values(S.songs).filter((s) => U.year(s.r) === y0 && s.r >= 0 || (U.year(s.r) === y0));
      const scoreSong = (s) => s.q * 0.7 + Math.log10(1 + s.tot) * 6 + U.rf(-4, 4);
      const pick4 = (arr, f) => arr.map((x) => ({ x, sc: f(x) })).sort((a, b) => b.sc - a.sc).slice(0, 4);
      const cats = [];
      cats.push({ id: 'single', nome: 'Single do Ano', noms: pick4(yearSongs.filter((s) => !s.alb), scoreSong).map((o) => ({ who: o.x.a, ref: o.x.id, label: `"${o.x.t}"`, sc: o.sc })) });
      cats.push({ id: 'album', nome: 'Álbum do Ano', noms: pick4(yearSongs.filter((s) => s.alb), (s) => s.q * 0.9 + Math.log10(1 + s.tot) * 4 + U.rf(-3, 3)).map((o) => ({ who: o.x.a, ref: o.x.id, label: o.x.a === 'player' && S.projects[o.x.p] ? S.projects[o.x.p].title : `"${o.x.t}"`, sc: o.sc })) });
      cats.push({ id: 'clipe', nome: 'Clipe do Ano', noms: pick4(yearSongs.filter((s) => s.clip > 0 || (s.a !== 'player' && s.q > 60)), (s) => (s.clip || s.q * 0.8) + U.rf(-6, 6)).map((o) => ({ who: o.x.a, ref: o.x.id, label: `"${o.x.t}"`, sc: o.sc })) });
      // artistas
      const people = UZ.Chars.activeArtists().map((c) => ({ id: c.id, inf: UZ.Chars.artistInf(c), grow: (c.art.fans + 1) / ((S.yearStart && S.yearStart.fans[c.id]) || c.art.fans * 0.9 + 1), young: c.art.born > -1 || c.art.tier >= 3 }));
      people.push({ id: 'player', inf: p.attrs.inf, grow: (p.fans + 1) / (((S.yearStart && S.yearStart.fans.player) || 500) + 1), young: true });
      cats.push({ id: 'artista', nome: 'Artista do Ano', noms: pick4(people, (x) => x.inf + U.rf(-3, 3)).map((o) => ({ who: o.x.id, sc: o.sc })) });
      cats.push({ id: 'revelacao', nome: 'Revelação', noms: pick4(people.filter((x) => x.young && x.inf < 55), (x) => Math.log2(x.grow) * 12 + x.inf * 0.4 + U.rf(-3, 3)).map((o) => ({ who: o.x.id, sc: o.sc })) });
      const bw = S.stats.battleYear || 0;
      const mcs = [{ who: 'player', sc: bw * 6 + p.attrs.skill * 0.3 }].concat(UZ.Chars.activeArtists().filter((c) => c.art.battle > 40).map((c) => ({ who: c.id, sc: c.art.battle * 0.6 + U.rf(0, 20) })));
      cats.push({ id: 'batalha', nome: 'MC de Batalha do Ano', noms: mcs.sort((a, b) => b.sc - a.sc).slice(0, 4) });
      const award = { year: y0, day, cats, done: false };
      S.awards.push(award);
      const mine = cats.filter((c) => c.noms.some((n) => n.who === 'player'));
      UZ.Media.news('premio', `${UZ.DATA.awardsName} ${y0}: saem os indicados`, cats.map((c) => c.nome + ': ' + c.noms.map((n) => UZ.Chars.name(n.who)).join(', ')).join(' | '));
      UZ.Time.addCommitment({ day: day + 10, kind: 'premiacao', title: `${UZ.DATA.awardsName} ${y0}`, ref: y0, energy: 1, optional: true, where: 'p_teatrao' });
      if (mine.length) UZ.Events.trigger('indicacao_premio', { cats: mine.map((c) => c.nome).join(', ') });
    },
    ceremony(year, attended) {
      const S = UZ.S(), p = S.player;
      const aw = S.awards.find((a) => a.year === year);
      if (!aw || aw.done) return [];
      aw.done = true;
      const won = [];
      aw.cats.forEach((c) => {
        if (!c.noms.length) return;
        const w = c.noms.map((n) => ({ n, r: n.sc + U.rf(-6, 6) + (n.who === 'player' && attended ? 2 : 0) })).sort((a, b) => b.r - a.r)[0].n;
        c.winner = w.who;
        if (w.who === 'player') won.push(c.nome);
        else { const ch = S.chars[w.who]; if (ch && ch.art) { ch.art.awards.push(year + ' ' + c.nome); ch.art.resp = Math.min(99, ch.art.resp + 3); ch.art.buzz = (ch.art.buzz || 0) + 6; } }
      });
      UZ.Media.news('premio', `${UZ.DATA.awardsName} ${year}: os vencedores`, aw.cats.filter((c) => c.winner).map((c) => `${c.nome}: ${UZ.Chars.name(c.winner)}`).join(' · '));
      if (won.length) {
        p.awards = (p.awards || []).concat(won.map((w) => year + ' — ' + w));
        UZ.Attr.change('resp', 4 * won.length, 'Prêmio');
        UZ.Attr.change('pop', 3 * won.length, 'Prêmio');
        S.stats.premios = (S.stats.premios || 0) + won.length;
      }
      return won;
    },
  };

  UZ.Music = Music;
})(typeof window !== 'undefined' ? window : globalThis);
