/* UNDERZ — MUSIC MANAGER (parte 2): oportunidades profissionais.
 * Convites de show, batalhas, gravadoras (demo, proposta, negociação,
 * contrato e obrigações), pedidos de feat de outros artistas, publicidade,
 * eventos próprios e empresário.
 * Toda oportunidade aceita vira compromisso com data no calendário.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  const Career = {
    // ---------- ofertas ----------
    offers(kind) { return UZ.S().offers.filter((o) => o.status === 'aberta' && (!kind || o.kind === kind)); },
    addOffer(kind, data, expDays, text) {
      const S = UZ.S();
      const o = { id: U.uid('of'), kind, day: S.time.day, exp: S.time.day + (expDays || 5), data, status: 'aberta', text };
      S.offers.unshift(o);
      if (S.offers.length > 80) S.offers.length = 80;
      UZ.Media.note('carreira', text, { offer: o.id, tone: 'good' });
      return o;
    },
    expireOffers(day) {
      UZ.S().offers.forEach((o) => { if (o.status === 'aberta' && day > o.exp) o.status = 'expirada'; });
    },
    decline(id) {
      const o = UZ.S().offers.find((x) => x.id === id);
      if (!o || o.status !== 'aberta') return { ok: false };
      o.status = 'recusada';
      if (o.kind === 'feat_req') UZ.Rel.change(o.data.artistId, -0.2, 'Recusou feat');
      return { ok: true, msg: 'Proposta recusada.' };
    },
    freeDay(from, min, max) {
      for (let t = 0; t < 20; t++) { const d = from + U.ri(min, max); if (!UZ.Time.busyDay(d)) return d; }
      return null;
    },

    // ======================= SHOWS =======================
    venuesForTier(tier) {
      if (tier <= 1) return UZ.DATA.pois.filter((x) => x.type === 'bar' || x.type === 'cultural');
      return UZ.DATA.pois.filter((x) => x.type === 'casa_show' && (x.tier === tier || (tier === 4 && x.tier >= 4 && x.tier < 5) || (tier === 5 && x.tier === 5)));
    },
    showFee(tier) {
      const S = UZ.S(), p = S.player, T = UZ.CFG.SHOWS.tiers[tier];
      let fee = UZ.CFG.SHOWS.feeBase(p.attrs.inf) * T.mult * U.rf(0.85, 1.15);
      if (p.manager) fee *= 1 + UZ.S().chars[p.manager].pro.price * 0.5;
      if (p.vehicles.some((v) => v.id === 'v10')) fee *= 1.08;
      return Math.round(Math.min(T.maxFee, fee) / 10) * 10;
    },
    eligibleTiers() {
      const a = UZ.S().player.attrs;
      return UZ.CFG.SHOWS.tiers.filter((t) => t.id > 0 && a.pop >= t.req.pop - 4 && a.resp >= t.req.resp - 6 && a.skill >= t.req.skill - 6);
    },
    generateShowInvites(day, boost = 1) {
      const S = UZ.S(), p = S.player;
      if (p.attrs.resp < 6) return; // respeito baixo demais fecha portas
      // agenda realista: poucos shows marcados ao mesmo tempo e festivais são raros
      const booked = S.cal.filter((e) => e.kind === 'show' && e.status === 'pendente');
      if (booked.length >= 4) return;
      const bigRecent = S.cal.filter((e) => e.kind === 'show' && e.data && e.data.tier >= 4 && Math.abs(e.day - day) < 35 && e.status !== 'cancelado').length + Career.offers('show').filter((o) => o.data.tier >= 4).length;
      const tiers = Career.eligibleTiers().filter((t) => t.id < 4 || bigRecent < 1);
      if (!tiers.length) return;
      let chance = UZ.CFG.SHOWS.inviteWeekly * boost * (p.manager ? 1.5 : 1) * (p.attrs.resp < 15 ? 0.5 : 1);
      const n = U.chance(chance) ? (U.chance(0.3 * boost) ? 2 : 1) : 0;
      for (let k = 0; k < n; k++) {
        const t = U.pickW(tiers, (t) => 1 + t.id * 0.6);
        const venue = U.pickW(Career.venuesForTier(t.id), (v) => 1 + (S.venueRep[v.id] || 0) * 0.2);
        if (!venue) continue;
        if ((S.venueRep[venue.id] || 0) < -3) continue; // casa queimada
        const date = Career.freeDay(day, 5, 18); if (date == null) continue;
        const fee = Career.showFee(t.id);
        const crowd = U.ri(...t.crowd);
        Career.addOffer('show', { tier: t.id, poi: venue.id, date, fee, crowd }, 4, `Convite: show ${U.noNa(venue.nome)} (${t.nome}) em ${U.fmtDate(date, { short: true })} — cachê ${U.money(fee)}`);
      }
    },
    acceptShow(id) {
      const S = UZ.S(), o = S.offers.find((x) => x.id === id);
      if (!o || o.status !== 'aberta') return { ok: false };
      if (UZ.Time.busyDay(o.data.date)) return { ok: false, msg: 'Você já tem compromisso nesse dia.' };
      o.status = 'aceita';
      const venue = UZ.DATA.pois.find((x) => x.id === o.data.poi);
      const T = UZ.CFG.SHOWS.tiers[o.data.tier];
      UZ.Time.addCommitment({ day: o.data.date, kind: 'show', title: `Show: ${venue.nome}`, ref: o.id, data: o.data, energy: o.data.tier >= 4 ? UZ.CFG.ENERGY.cost.festival : UZ.CFG.ENERGY.cost.show, where: venue.id, important: true });
      return { ok: true, msg: `Show confirmado no ${venue.nome} (${T.nome}).` };
    },
    /** perf 0..100 vindo do minigame (ou null = apresentação automática) */
    resolveShow(entry, perf, auto) {
      UZ.Itens.fimShow();
      const S = UZ.S(), p = S.player, d = entry.data, T = UZ.CFG.SHOWS.tiers[d.tier];
      const skill = p.attrs.skill;
      if (auto) perf = U.clamp(skill * 0.85 + U.rf(-12, 8), 5, 72);
      const prep = d.prep || { set: UZ.Palco.padrao(d.tier), eq: null }, av = UZ.Palco.avalia(entry, prep);
      const mod = d.prep ? av.mod : 0; // sem preparar, vale a equipe da casa e um repertório padrão
      const final = U.clamp(perf * 0.6 + skill * 0.4 + mod + (p.attrs.well < 30 ? -6 : 0), 0, 100);
      const reac = final >= 82 ? 'explodiu' : final >= 66 ? 'curtiu' : final >= 46 ? 'morno' : 'vaiou';
      const txt = { explodiu: 'A casa veio abaixo! Público cantando junto.', curtiu: 'Show sólido. O público curtiu.', morno: 'Show morno. Faltou energia.', vaiou: 'Noite difícil. Teve vaia.' }[reac];
      let fee = d.fee || 0;
      if (final >= 75 && fee) fee = Math.round(fee * (1 + (final - 75) / 100));
      if (fee) {
        let net = fee;
        if (p.manager) { const cut = Math.round(fee * S.chars[p.manager].pro.price); net -= cut; }
        UZ.Econ.tx(net, 'show', `Cachê: ${UZ.DATA.pois.find((x) => x.id === entry.where).nome}`, 'show_' + entry.id);
        // equipe: DJ, produção, transporte e camarim
        const crew = Math.round(fee * UZ.CFG.SHOWS.crewCost[d.tier] * (d.prep ? 0.35 : 1));
        if (crew) UZ.Econ.tx(-crew, 'show', d.prep ? 'Transporte e camarim' : 'Equipe do show (DJ, produção, transporte)', 'crew_' + entry.id);
      }
      const eq = d.prep ? UZ.Palco.custo(d.prep.eq, d.tier) : 0;
      if (eq) UZ.Econ.tx(-eq, 'show', 'Equipe contratada para o show', 'eq_' + entry.id);
      const conv = { explodiu: 0.08, curtiu: 0.04, morno: 0.015, vaiou: 0.003 }[reac];
      UZ.Attr.change('fans', Math.round((d.crowd || 50) * conv * (d.tier >= 4 ? 0.5 : 1) * U.rf(0.8, 1.2)), 'Público do show');
      UZ.Attr.change('buzz', { explodiu: 4, curtiu: 2, morno: 0.5, vaiou: -1 }[reac] * (1 + d.tier * 0.3), 'Show');
      const sg = U.clamp((final - 58) / 9, -3, 3) * (0.6 + d.tier * 0.2);
      UZ.Attr.change('resp', sg > 0 ? sg * Math.max(0.08, 1 - p.attrs.resp / (32 + d.tier * 14)) : sg, 'Show');
      UZ.Attr.change('skill', 0.25, 'Palco');
      UZ.Attr.change('well', reac === 'explodiu' ? 4 : reac === 'vaiou' ? -5 : 0, 'Show');
      S.venueRep[entry.where] = (S.venueRep[entry.where] || 0) + (final - 58) / 12;
      p.last.show = S.time.day;
      S.stats.shows = (S.stats.shows || 0) + 1;
      S.stats.bestShow = Math.max(S.stats.bestShow || 0, Math.round(final));
      if (d.tier >= 3 || reac === 'explodiu') UZ.Media.showRepercussion(entry, reac, final);
      // bons shows geram novos convites
      if (final >= 70) Career.generateShowInvites(S.time.day, 0.8);
      const extra = UZ.Palco.efeitos(av, reac, d.crowd || 50, d.tier);
      const notas = d.prep ? av.notas.map((n) => n[0] + '.') : [];
      S.stats.maiorPublico = Math.max(S.stats.maiorPublico || 0, d.crowd || 0);
      UZ.Events.maybe('show', { reac, casa: av.casa, tier: d.tier, crowd: d.crowd || 50, autoral: av.autoral, poi: entry.where });
      return { final: Math.round(final), reac, txt: [txt, ...notas, ...extra].join(' '), fee, eq };
    },
    // apresentação em open mic (sem cachê)
    openMic(poiId, perf, auto, prep) {
      UZ.Itens.fimShow();
      const eqc = prep ? UZ.Palco.custo(prep.eq, 0) : 0; if (eqc) UZ.Econ.tx(-eqc, 'show', 'Equipe contratada para o open mic', U.uid('eqom'));
      const S = UZ.S(), p = S.player;
      if (auto) perf = U.clamp(p.attrs.skill * 0.85 + U.rf(-12, 10), 5, 70);
      const av = UZ.Palco.avalia({ id: 'om' + poiId, day: S.time.day, data: { tier: 0 } }, prep || { set: UZ.Palco.padrao(0), eq: null });
      const final = U.clamp(perf * 0.6 + p.attrs.skill * 0.4 + (prep ? U.clamp(av.mod - 5, -6, 8) : 0), 0, 100);
      const fans = Math.round(U.rf(4, 14) * (final / 50));
      const extra = UZ.Palco.efeitos(av, final >= 70 ? 'curtiu' : final >= 46 ? 'morno' : 'vaiou', 45, 0);
      UZ.Attr.change('fans', fans, 'Open mic');
      const og = (final - 45) / 25;
      UZ.Attr.change('resp', og > 0 ? og * Math.max(0.05, 1 - p.attrs.resp / 28) : og * 0.5, 'Open mic');
      UZ.Attr.change('skill', 0.15, 'Open mic');
      p.last.show = S.time.day;
      S.venueRep[poiId] = (S.venueRep[poiId] || 0) + (final - 50) / 15;
      if (final >= 60 && U.chance(0.35)) Career.generateShowInvites(S.time.day, 1.3);
      UZ.Events.maybe('show', { reac: final >= 66 ? 'curtiu' : 'morno', casa: 'certo', tier: 0, crowd: 45, autoral: av.autoral, poi: poiId });
      return { final: Math.round(final), fans, extra };
    },

    // ======================= BATALHAS =======================
    battleTier(ev) { return UZ.CFG.BATTLES.tiers[ev.tier || 0]; },
    canEnterBattle(ev) {
      const S = UZ.S(), p = S.player, T = Career.battleTier(ev);
      if (T.req.resp && p.attrs.resp < T.req.resp) return { ok: false, msg: `Exige respeito ${T.req.resp}.` };
      if (T.req.wins && (S.stats.titulos || 0) < T.req.wins) return { ok: false, msg: `Exige ${T.req.wins} títulos de batalha.` };
      return { ok: true };
    },
    enterBattle(evId) {
      const S = UZ.S(), ev = S.cityEvents.find((e) => e.id === evId);
      if (!ev) return { ok: false };
      if (ev.done || S.cal.some((c) => c.ref === evId && (c.status === 'feito' || c.status === 'andamento'))) return { ok: false, msg: 'Você já participou dessa batalha.' };
      const chk = Career.canEnterBattle(ev); if (!chk.ok) return chk;
      if (S.cal.some((c) => c.ref === evId && c.status === 'pendente')) return { ok: false, msg: 'Você já está inscrito(a).' };
      if (UZ.Time.busyDay(ev.day)) return { ok: false, msg: 'Você já tem compromisso nesse dia.' };
      UZ.Time.addCommitment({ day: ev.day, kind: 'batalha', title: ev.nome, ref: evId, data: { tier: ev.tier || 0, poi: ev.poi }, energy: UZ.CFG.ENERGY.cost.batalha, where: ev.poi, important: true });
      return { ok: true, msg: `Inscrição feita: ${ev.nome} (${U.fmtDate(ev.day, { short: true })}).` };
    },
    battleOpponents(tier) {
      const T = UZ.CFG.BATTLES.tiers[tier];
      const pool = U.shuffle(UZ.DATA.battleMCs.slice());
      return [0, 1, 2].map((i) => {
        const b = pool[i];
        const lvl = Math.round(U.clamp(U.lerp(T.opp[0], T.opp[1], i / 2) + U.rf(-12, 12), 10, 98)); // uns MCs são bem mais duros que outros
        return { nome: b.nome, estilo: b.estilo, g: b.g, lvl };
      });
    },
    resolveBattle(entry, res) {
      // res: { rounds: [true/false...], champion: bool, crowd: 0..100 }
      const S = UZ.S(), p = S.player, T = UZ.CFG.BATTLES.tiers[entry.data.tier];
      const won = res.rounds.filter(Boolean).length;
      S.stats.batalhas = (S.stats.batalhas || 0) + 1;
      S.stats.roundsWon = (S.stats.roundsWon || 0) + won;
      const tierF = 1 + entry.data.tier * 0.7;
      // dominar a batalha da praça não te faz referência nacional: cada nível tem um teto de respeito
      const ceil = Math.max(0.06, 1 - p.attrs.resp / (30 + entry.data.tier * 22));
      let msg;
      if (res.champion) {
        const prize = U.ri(...T.prize);
        UZ.Econ.tx(prize, 'batalha', `Prêmio: ${entry.title}`, 'bat_' + entry.id);
        UZ.Attr.change('resp', 3.2 * tierF * ceil, 'Título de batalha');
        UZ.Attr.change('fans', Math.round(U.rf(60, 160) * tierF * tierF * (0.3 + ceil * 0.7)), 'Vídeo da final');
        UZ.Attr.change('buzz', 3 * tierF, 'Campeão(ã)');
        UZ.Attr.change('well', 5, 'Vitória');
        S.stats.titulos = (S.stats.titulos || 0) + 1;
        S.stats.battleYear = (S.stats.battleYear || 0) + 1;
        msg = `CAMPEÃ(O)! Prêmio de ${U.money(prize)}.`;
        UZ.Media.battleRepercussion(entry, true);
        if (entry.data.tier >= 1 || U.chance(0.3)) Career.generateShowInvites(S.time.day, 1.2);
      } else {
        UZ.Attr.change('resp', won >= 2 ? 1 * tierF * ceil : won === 1 ? 0.3 * ceil : -0.4, 'Batalha');
        UZ.Attr.change('fans', Math.round(won * U.rf(10, 40) * tierF), 'Batalha');
        UZ.Attr.change('well', won === 0 ? -3 : 0, 'Batalha');
        msg = won >= 2 ? 'Vice-campeã(o)! Caiu na final.' : won === 1 ? 'Passou de fase, mas caiu na semi.' : 'Eliminado(a) logo na primeira.';
      }
      UZ.Attr.change('skill', 0.12 + won * 0.08, 'Experiência de batalha');
      p.last.show = S.time.day;
      // conhecer adversários
      (res.met || []).forEach((m) => {
        const c = UZ.Chars.make({ nome: m.nome, g: m.g, role: 'artista_batalha', sub: 'MC de batalha', age: U.ri(17, 28) });
        UZ.Rel.ensure(c.id, 0, { silent: true });
        UZ.Rel.change(c.id, m.respect ? 0.8 : -0.6, m.respect ? 'Batalha respeitosa' : 'Rixa na batalha', { hostile: !m.respect, silent: true });
      });
      UZ.Events.maybe('batalha', { won, champion: !!res.champion, tier: entry.data.tier, poi: entry.where, rival: (res.met || []).length ? res.met[res.met.length - 1].nome : null });
      return { msg, won };
    },

    // ======================= GRAVADORAS =======================
    labelsList() { return Object.values(UZ.S().orgs).filter((o) => o.type === 'label' && o.owner !== 'player' && !o.closed); },
    sendDemo(labelId) {
      const S = UZ.S(), p = S.player, l = S.orgs[labelId];
      if (p.labelDeal) return { ok: false, msg: 'Você já tem contrato.' };
      const cd = (p.demoSent || {})[labelId];
      if (cd && S.time.day - cd < 45) return { ok: false, msg: `Aguarde ${45 - (S.time.day - cd)} dias para mandar outro material para ${l.nome}.` };
      const released = UZ.Music.playerSongs().length;
      if (!released) return { ok: false, msg: 'Lance pelo menos uma música antes de mandar material.' };
      p.demoSent = p.demoSent || {}; p.demoSent[labelId] = S.time.day;
      UZ.Time.after(U.ri(3, 9), 'demoReply', { labelId });
      return { ok: true, msg: `Material enviado para ${l.nome}. Resposta em alguns dias.` };
    },
    demoReply({ labelId }) {
      const S = UZ.S(), p = S.player, l = S.orgs[labelId];
      if (p.labelDeal) return;
      const a = p.attrs;
      const best = Math.max(0, ...UZ.Music.playerSongs().map((s) => s.q));
      const gap = Math.min(a.pop - l.req.pop, a.resp - l.req.resp, a.skill - l.req.skill);
      const vibeBonus = (l.vibe === 'arte' && p.persona.experimental > 25) || (l.vibe === 'consciente' && p.persona.engajado > 25) || (l.vibe === 'comercial' && p.persona.comercial > 25) ? 6 : 0;
      const score = gap + vibeBonus + (best - 60) / 4 + U.rf(-6, 6);
      if (score >= -3) Career.labelOffer(labelId);
      else UZ.Media.note('carreira', `${l.nome}: "Curtimos, mas ainda não é o momento. Continue lançando." (${UZ.Attr.reqText(l.req)})`, { tone: 'bad' });
    },
    labelOffer(labelId) {
      const S = UZ.S(), p = S.player, l = S.orgs[labelId];
      const lev = Career.leverage(l);
      const terms = {
        advance: Math.round(U.lerp(l.advance[0], l.advance[1], U.clamp(0.3 + lev * 0.5, 0, 1)) / 500) * 500,
        share: U.round(U.clamp(l.share + lev * 0.04, 0.12, 0.8), 2),
        obligation: l.obligation, months: l.months, marketing: l.marketing, control: l.control,
      };
      return Career.addOffer('label', { labelId, terms, patience: 3, counters: 0 }, 10, `${l.nome} quer te contratar! Proposta: adiantamento ${U.money(terms.advance)}, ${Math.round(terms.share * 100)}% dos royalties para você.`);
    },
    leverage(l) {
      const a = UZ.S().player.attrs;
      return U.clamp(((a.pop - l.req.pop) + (a.resp - l.req.resp) + (a.skill - l.req.skill)) / 45, -0.5, 1);
    },
    counter(offerId, what) {
      const S = UZ.S(), o = S.offers.find((x) => x.id === offerId);
      if (!o || o.status !== 'aberta') return { ok: false };
      const l = S.orgs[o.data.labelId], t = o.data.terms;
      const lev = Career.leverage(l);
      const chance = U.clamp(0.4 + lev * 0.45 - o.data.counters * 0.12, 0.06, 0.88);
      o.data.counters++;
      if (U.chance(chance)) {
        if (what === 'advance') t.advance = Math.round(t.advance * U.rf(1.15, 1.3) / 500) * 500;
        if (what === 'share') t.share = U.round(Math.min(0.85, t.share + U.rf(0.04, 0.07)), 2);
        if (what === 'obligation') t.obligation = Math.max(1, t.obligation - 1);
        if (what === 'control') t.control = U.round(Math.max(0, t.control - 0.15), 2);
        return { ok: true, msg: `${l.nome} topou o ajuste.` };
      }
      o.data.patience--;
      if (o.data.patience <= 0) { o.status = 'recusada'; return { ok: true, msg: `${l.nome} perdeu a paciência e retirou a proposta.` }; }
      return { ok: true, msg: `${l.nome} não aceitou. Paciência restante: ${o.data.patience}.` };
    },
    signLabel(offerId) {
      const S = UZ.S(), p = S.player, o = S.offers.find((x) => x.id === offerId);
      if (!o || o.status !== 'aberta' || p.labelDeal) return { ok: false };
      const l = S.orgs[o.data.labelId], t = o.data.terms;
      o.status = 'aceita';
      p.labelDeal = { labelId: l.id, start: S.time.day, end: S.time.day + t.months * 30, advance: t.advance, recoup: t.advance, share: t.share, obligation: t.obligation, delivered: 0, control: t.control, marketing: t.marketing };
      l.roster.push('player');
      if (t.advance) UZ.Econ.tx(t.advance, 'adiantamento', `Adiantamento: ${l.nome}`, 'adv_' + offerId);
      UZ.Attr.change('pop', 2 + t.marketing, 'Contrato');
      UZ.Attr.change('resp', l.kind === 'gravadora' ? -1 : 1.5, 'Contrato com ' + l.nome);
      if (l.kind === 'gravadora') UZ.Attr.persona('comercial', 6);
      S.stats.contratos = (S.stats.contratos || 0) + 1;
      UZ.Media.news('negocios', `${p.artName} assina com a ${l.nome}`, `Contrato de ${t.months} meses. A cena comenta.`);
      return { ok: true, msg: `Contrato assinado com ${l.nome}!` };
    },
    breakContract() {
      const S = UZ.S(), p = S.player, d = p.labelDeal;
      if (!d) return { ok: false };
      const l = S.orgs[d.labelId];
      const fine = Math.round(d.recoup + d.advance * 0.2);
      if (p.money < fine) return { ok: false, msg: `Multa rescisória: ${U.money(fine)}.` };
      UZ.Econ.tx(-fine, 'multa', 'Rescisão: ' + l.nome, 'resc_' + S.time.day);
      Career.endDeal('rescisão');
      UZ.Attr.change('resp', 1, 'Independência');
      return { ok: true, msg: `Contrato rescindido. Você está independente de novo.` };
    },
    endDeal(why) {
      const S = UZ.S(), p = S.player, d = p.labelDeal;
      if (!d) return;
      const l = S.orgs[d.labelId];
      if (l) l.roster = l.roster.filter((x) => x !== 'player');
      p.labelDeal = null;
      UZ.Media.news('negocios', `${p.artName} e ${l ? l.nome : 'a gravadora'} encerram parceria`, `Motivo: ${why}.`);
    },
    dealTick(day) {
      const S = UZ.S(), p = S.player, d = p.labelDeal;
      if (!d) return;
      // a cada 120 dias, confere entregas
      const el = day - d.start;
      if (el > 0 && el % 120 === 0) {
        const expected = Math.floor((el / 365) * d.obligation);
        if (d.delivered < expected) UZ.Events.trigger('gravadora_cobra', { labelId: d.labelId });
      }
      if (day >= d.end) UZ.Events.trigger('contrato_fim', { labelId: d.labelId });
    },

    // ======================= FEATS PEDIDOS AO JOGADOR =======================
    generateFeatRequests(day) {
      const S = UZ.S(), p = S.player;
      if (p.attrs.pop < 15 && p.attrs.resp < 25) return;
      const cand = UZ.Chars.activeArtists().filter((c) => {
        const pop = UZ.Chars.artistPop(c);
        return Math.abs(pop - p.attrs.pop) < 18 && UZ.Rel.level(c.id) >= 0 && !c.art.rivals.includes('player');
      });
      if (!cand.length || !U.chance(0.45)) return;
      const c = U.pickW(cand, (c) => 1 + Math.max(0, UZ.Rel.level(c.id)) * 2);
      const theirPop = UZ.Chars.artistPop(c);
      const pays = theirPop < p.attrs.pop - 3 ? Math.round(UZ.CFG.SHOWS.feeBase(p.attrs.inf) * 0.4 / 10) * 10 : 0;
      const date = Career.freeDay(day, 3, 12); if (date == null) return;
      Career.addOffer('feat_req', { artistId: c.id, fee: pays, date }, 5, `${c.nome} quer você num feat${pays ? ` (paga ${U.money(pays)})` : ' (sem cachê, mas expõe você ao público dele(a))'}.`);
      UZ.Rel.ensure(c.id, 0);
    },
    acceptFeatReq(id) {
      const S = UZ.S(), o = S.offers.find((x) => x.id === id);
      if (!o || o.status !== 'aberta') return { ok: false };
      if (UZ.Time.busyDay(o.data.date)) return { ok: false, msg: 'Você já tem compromisso nesse dia.' };
      o.status = 'aceita';
      UZ.Time.addCommitment({ day: o.data.date, kind: 'feat', title: `Gravar feat com ${UZ.Chars.name(o.data.artistId)}`, ref: o.id, data: o.data, energy: UZ.CFG.ENERGY.cost.gravacao, where: 's_estudio', important: true });
      return { ok: true, msg: 'Feat confirmado. Grave na data marcada.' };
    },
    doFeat(entry) {
      const S = UZ.S(), p = S.player, c = S.chars[entry.data.artistId];
      if (entry.data.fee) UZ.Econ.tx(entry.data.fee, 'show', `Cachê de feat: ${c.nome}`, 'featpay_' + entry.id);
      UZ.Rel.change(c.id, 0.9, 'Gravaram juntos');
      UZ.Attr.change('skill', 0.25, 'Feat');
      // a música sai em alguns dias com o jogador como participação
      UZ.Time.after(U.ri(4, 12), 'npcFeatRelease', { artistId: c.id });
      S.stats.feats = (S.stats.feats || 0) + 1;
      return { ok: true, msg: `Verso gravado com ${c.nome}. A faixa sai em breve.` };
    },
    npcFeatRelease({ artistId }) {
      const S = UZ.S(), c = S.chars[artistId], p = S.player;
      if (!c || !c.art) return;
      const s = UZ.Music.npcRelease(c, { day: S.time.day });
      s.f = (s.f || []).concat('player');
      s.q = Math.round(U.clamp(s.q + (p.attrs.skill - c.art.skill) * 0.15, 5, 98));
      s.pk += p.fans * 0.12;
      UZ.Media.post({ author: c.id, text: `"${s.t}" feat. ${p.artName} já tá no Musicton!`, kind: 'lancamento', song: s.id });
      p.last.release = S.time.day;
    },

    // ======================= PUBLICIDADE =======================
    generateAds(day) {
      const S = UZ.S(), p = S.player;
      const brands = Object.values(S.orgs).filter((o) => o.type === 'brand' && !(S.flags['brandBan_' + o.id] > day));
      brands.forEach((b) => {
        if (!UZ.Attr.meets(b.req).ok) return;
        let ch = 0.18 * (p.persona.comercial > 25 ? 1.4 : 1) * (p.persona.polemico > 35 ? 0.55 : 1) * (p.attrs.resp < 20 ? 0.5 : 1);
        if (!U.chance(ch)) return;
        const fee = Math.round(b.fee * (1 + p.attrs.inf / 40) * U.rf(0.85, 1.25) / 50) * 50;
        const date = Career.freeDay(day, 4, 14); if (date == null) return;
        Career.addOffer('ad', { brandId: b.id, fee, date }, 6, `${b.nome} (${b.seg}) quer você numa campanha: ${U.money(fee)}.`);
      });
    },
    acceptAd(id) {
      const S = UZ.S(), o = S.offers.find((x) => x.id === id);
      if (!o || o.status !== 'aberta') return { ok: false };
      if (UZ.Time.busyDay(o.data.date)) return { ok: false, msg: 'Você já tem compromisso nesse dia.' };
      o.status = 'aceita';
      const b = S.orgs[o.data.brandId];
      UZ.Time.addCommitment({ day: o.data.date, kind: 'publicidade', title: `Campanha ${b.nome}`, ref: o.id, data: o.data, energy: UZ.CFG.ENERGY.cost.publicidade, where: 'o_shopping', important: true });
      return { ok: true, msg: `Campanha com ${b.nome} agendada.` };
    },
    doAd(entry) {
      const S = UZ.S(), p = S.player, b = S.orgs[entry.data.brandId];
      UZ.Econ.tx(entry.data.fee, 'publicidade', `Campanha: ${b.nome}`, 'ad_' + entry.id);
      UZ.Attr.persona('comercial', 4);
      UZ.Attr.change('pop', 1 + b.fee / 6000, 'Campanha publicitária');
      const top = UZ.Attr.topPersona(1)[0];
      const clash = b.conflict.some((c) => (top && ((c === 'consciente' && top.k === 'engajado') || (c === 'experimental' && top.k === 'experimental'))));
      let msg = `Campanha gravada para ${b.nome}. ${U.money(entry.data.fee)} na conta.`;
      if (clash) {
        UZ.Attr.change('resp', -3, 'Publicidade incoerente');
        UZ.Media.post({ author: 'fan', text: `${p.artName} fazendo propaganda de ${b.nome}? Logo você? Decepcionado(a).`, tags: ['critica'] });
        msg += ' Parte do público achou incoerente com a sua imagem.';
      } else if (b.vibe === 'rua' && p.attrs.resp > 40) UZ.Attr.change('resp', 0.5, 'Parceria coerente');
      S.stats.publis = (S.stats.publis || 0) + 1;
      return { ok: true, msg };
    },

    // ======================= EVENTOS PRÓPRIOS =======================
    eventVenues() { return UZ.DATA.pois.filter((x) => x.rent && x.cap); },
    eventForecast(o) {
      const S = UZ.S(), p = S.player;
      const v = UZ.DATA.pois.find((x) => x.id === o.poi);
      const lineupFans = U.sum((o.lineup || []).map((id) => S.chars[id]).filter(Boolean), (c) => c.art ? c.art.fans : 0);
      const draw = p.fans * 0.004 + lineupFans * 0.0022 + 20;
      const promoF = Math.sqrt(1 + (o.promo || 0) / 800);
      const priceF = Math.pow(30 / Math.max(5, o.price), 0.85);
      const wd = U.wd(o.day);
      const dayF = wd === 5 || wd === 6 ? 1.3 : wd === 0 ? 1 : 0.6;
      const compet = Math.pow(0.88, S.cityEvents.filter((e) => e.day === o.day && e.kind !== 'batalha').length);
      const estr = 1 + Math.min(0.42, U.sum((o.lineup || []).map((id) => S.chars[id]).filter((c) => c && !c.art && c.pro), (c) => c.pro.skill / 700) + UZ.Palco.qualidade(o.eq) * 0.008 + U.sum(o.serv || [], (k) => UZ.Palco.SERVICOS[k].conf) * 0.012);
      const exp = Math.min(v.cap, Math.round(estr * draw * promoF * priceF * dayF * compet * (0.7 + p.attrs.resp / 200)));
      return { exp, cap: v.cap };
    },
    /** porte do local, na mesma escala dos shows: define o preço da equipe técnica */
    eventTier(v) { return v.cap <= 200 ? 1 : v.cap <= 500 ? 2 : v.cap <= 1500 ? 3 : 4; },
    /** quanto cada serviço deixa por pessoa e no total */
    servicos(serv, att, fama) {
      let entra = 0, sai = 0;
      (serv || []).forEach((k) => { const x = UZ.Palco.SERVICOS[k]; entra += att * x.vende * (k === 'quiosque' ? U.clamp(0.6 + (fama || 0) / 40, 0.6, 2.6) : 1); sai += att * x.custo; });
      return { entra: Math.round(entra), sai: Math.round(sai) };
    },
    /** quem dá para contratar: conhecidos sem inimizade, artistas do seu tamanho e DJs */
    atracoes() {
      const pop = UZ.S().player.attrs.pop, ok = (c) => UZ.Rel.level(c.id) >= 0;
      const art = UZ.Chars.activeArtists().filter((c) => ok(c) && (UZ.Rel.get(c.id) || UZ.Chars.artistPop(c) < pop + 22)).sort((a, b) => UZ.Rel.level(b.id) - UZ.Rel.level(a.id) || b.art.fans - a.art.fans).slice(0, 60);
      return { art, dj: UZ.Chars.pros('dj').filter(ok).sort((a, b) => b.pro.skill - a.pro.skill) };
    },
    lineupFee(c) {
      if (!c.art) return Math.round((80 + Math.pow(c.pro.skill, 2) / 7) * (1 - Math.max(0, UZ.Rel.level(c.id)) * 0.08) / 10) * 10;
      const lv = UZ.Rel.level(c.id);
      const inMob = c.art.mobId && c.art.mobId === UZ.S().player.mobId;
      const fee = UZ.CFG.SHOWS.feeBase(UZ.Chars.artistInf(c)) * (inMob ? 0.4 : 1) * (1 - Math.max(0, lv) * 0.08);
      return Math.round(fee / 10) * 10;
    },
    createEvent(o) {
      const S = UZ.S(), p = S.player, v = UZ.DATA.pois.find((x) => x.id === o.poi);
      if (!v) return { ok: false, msg: 'Escolha um local.' };
      if (o.day < S.time.day + UZ.CFG.BIZ.event.minLead) return { ok: false, msg: `Eventos precisam de pelo menos ${UZ.CFG.BIZ.event.minLead} dias de antecedência.` };
      if (UZ.Time.busyDay(o.day)) return { ok: false, msg: 'Você já tem compromisso nesse dia.' };
      if (v.tier >= 4 && p.attrs.inf < 45) return { ok: false, msg: 'Esse palco só aluga para quem tem influência 45+.' };
      const tv = Career.eventTier(v), eqv = UZ.Palco.custo(o.eq, tv), monta = U.sum(o.serv || [], (k) => UZ.Palco.SERVICOS[k].monta);
      const deposit = Math.round(v.rent * 0.5) + (o.promo || 0) + monta;
      if (p.money < deposit) return { ok: false, msg: `Precisa de ${U.money(deposit)} agora (metade do aluguel, divulgação e montagem dos serviços).` };
      // line-up: cada artista convidado responde
      const lineup = [], refused = [];
      (o.lineup || []).forEach((id) => {
        const c = S.chars[id];
        const lv = UZ.Rel.level(id);
        const ch = U.clamp(0.5 + lv * 0.12 + (p.attrs.pop - (c.art ? UZ.Chars.artistPop(c) : 10)) / 60, 0.05, 0.95);
        if (lv > -2 && U.chance(ch)) lineup.push({ id, fee: Career.lineupFee(c) }); else refused.push(c.nome);
      });
      UZ.Econ.tx(-deposit, 'evento', `Sinal do local + divulgação: ${o.nome}`, U.uid('evd'));
      const id = U.uid('ev');
      const ev = { id, nome: (o.nome || 'Festa ' + p.artName).slice(0, 36), poi: v.id, day: o.day, price: o.price, promo: o.promo || 0, lineup, eq: o.eq || {}, serv: o.serv || null, eqCusto: eqv, rentLeft: v.rent - Math.round(v.rent * 0.5), sold: 0, created: S.time.day, status: 'vendendo' };
      const fc = Career.eventForecast({ poi: v.id, day: o.day, price: o.price, promo: o.promo, lineup: lineup.map((x) => x.id), eq: o.eq, serv: o.serv });
      ev.expected = fc.exp;
      S.ownEvents = S.ownEvents || [];
      S.ownEvents.push(ev);
      S.cityEvents.push({ id: 'ce_' + id, day: o.day, kind: 'festa', nome: ev.nome, poi: v.id, own: id, price: o.price, artists: lineup.map((x) => x.id).filter((x) => S.chars[x].art).concat('player') });
      UZ.Time.addCommitment({ day: o.day, kind: 'evento', title: `Seu evento: ${ev.nome}`, ref: id, energy: UZ.CFG.ENERGY.cost.eventoProprio, where: v.id, important: true });
      UZ.Media.post({ author: 'player', text: `${ev.nome} • ${U.fmtDate(o.day, { short: true })} • ${v.nome}. Line-up: ${[p.artName].concat(lineup.map((x) => S.chars[x.id].nome)).join(', ')}. Ingressos ${U.money(o.price)}.`, kind: 'divulgacao' });
      return { ok: true, msg: `Evento criado! Público esperado ~${fc.exp}/${fc.cap}.${refused.length ? ' Recusaram: ' + refused.join(', ') + '.' : ''}` };
    },
    eventsTick(day) {
      const S = UZ.S();
      (S.ownEvents || []).filter((e) => e.status === 'vendendo').forEach((e) => {
        const total = Math.max(1, e.day - e.created);
        const curve = Math.pow((day - e.created) / total, 1.6);
        e.sold = Math.min(e.expected * 1.3, Math.round(e.expected * curve * U.rf(0.85, 1.15)));
        if (e.day - day === 3 && e.sold < e.expected * 0.35 && !e.warned) { e.warned = true; UZ.Events.trigger('evento_vende_pouco', { evId: e.id }); }
      });
    },
    doEvent(entry, perf) {
      UZ.Itens.fimShow();
      const S = UZ.S(), p = S.player, e = S.ownEvents.find((x) => x.id === entry.ref);
      if (!e) return { ok: false };
      const v = UZ.DATA.pois.find((x) => x.id === e.poi);
      const att = Math.min(v.cap, Math.round(e.expected * U.rf(0.8, 1.2) * (e.boost || 1)));
      const tickets = att * e.price;
      const sv = e.serv ? Career.servicos(e.serv, att, p.attrs.pop) : null;
      const bar = sv ? Math.round(sv.entra * U.rf(0.85, 1.2)) : Math.round(att * U.rf(10, 22));
      const fees = U.sum(e.lineup, (x) => x.fee);
      UZ.Econ.tx(tickets + bar, 'evento', `Bilheteria e vendas: ${e.nome} (${att} pessoas)`, 'evin_' + e.id);
      const extraC = (e.eqCusto || 0) + (sv ? sv.sai : 0), monta = U.sum(e.serv || [], (k) => UZ.Palco.SERVICOS[k].monta);
      UZ.Econ.tx(-(e.rentLeft + fees + extraC + Math.round(att * 4)), 'evento', `Restante do local, cachês e equipe: ${e.nome}`, 'evout_' + e.id);
      const cost = Math.round(v.rent + e.promo + fees + extraC + monta + att * 4);
      const profit = tickets + bar - cost;
      e.status = 'realizado'; e.att = att; e.profit = profit;
      const fill = att / v.cap;
      const conf = U.sum(e.serv || [], (k) => UZ.Palco.SERVICOS[k].conf), tec = UZ.Palco.qualidade(e.eq);
      const pr = { set: e.set || UZ.Palco.padrao(2), eq: e.eq }, av = UZ.Palco.avalia({ id: entry.id, day: entry.day, data: { tier: 2 } }, pr);
      const final = U.clamp((perf != null ? perf * 0.6 + p.attrs.skill * 0.4 : p.attrs.skill * 0.85) + Math.min(10, tec * 0.4) + conf * 0.5, 0, 100);
      const extra = UZ.Palco.efeitos(av, final >= 82 ? 'explodiu' : final >= 62 ? 'curtiu' : 'morno', att, 2);
      UZ.Attr.change('fans', Math.round(att * (0.05 + final / 1000)), 'Seu evento');
      UZ.Attr.change('resp', (fill - 0.5) * 4 + (final - 60) / 20, 'Seu evento');
      UZ.Attr.change('buzz', fill * 5, 'Seu evento');
      UZ.Attr.change('well', profit >= 0 ? 4 : -6, 'Resultado do evento');
      e.lineup.forEach((x) => UZ.Rel.change(x.id, 0.5, 'Tocou no seu evento'));
      if (p.mobId) { const m = S.orgs[p.mobId]; if (m.owner === 'player') m.rep = Math.min(100, m.rep + fill * 4); }
      S.stats.eventos = (S.stats.eventos || 0) + 1;
      p.last.show = S.time.day;
      UZ.Media.news('evento', fill > 0.9 ? `${e.nome} lota o ${v.nome}` : fill < 0.4 ? `${e.nome} tem público abaixo do esperado` : `${e.nome} movimenta o ${v.nome}`, `${att} pessoas. ${profit >= 0 ? 'Saldo positivo para a produção.' : 'Prejuízo para a produção.'}`, { minInf: 10 });
      UZ.Events.maybe('meuevento', { evNome: e.nome, att, fill, poi: v.id, seg: (e.serv || []).length });
      return { ok: true, att, cap: v.cap, profit, msg: `${att}/${v.cap} pessoas. Resultado: ${U.money(profit)}. ${extra.join(' ')}`.trim() };
    },

    // ======================= EMPRESÁRIO =======================
    hireManager(proId) {
      const S = UZ.S(), p = S.player, c = S.chars[proId];
      const av = UZ.Music.proAvailable(c); if (!av.ok) return av;
      if (UZ.Rel.level(proId) < 1 && c.pro.minPop) return { ok: false, msg: 'Precisa conhecer melhor (1 coração).' };
      p.manager = proId;
      UZ.Rel.ensure(proId, 0); UZ.Rel.change(proId, 0.4, 'Contratou como empresário(a)');
      return { ok: true, msg: `${c.nome} agora cuida da sua agenda (comissão de ${Math.round(c.pro.price * 100)}% dos cachês).` };
    },
    fireManager() { const p = UZ.S().player; if (!p.manager) return { ok: false }; UZ.Rel.change(p.manager, -1, 'Demitido(a)'); p.manager = null; return { ok: true, msg: 'Empresário(a) dispensado(a).' }; },

    // ---------- tick ----------
    tick(day) {
      Career.expireOffers(day);
      Career.eventsTick(day);
      Career.dealTick(day);
      if (U.wd(day) === 1) Career.generateShowInvites(day);
      if (U.wd(day) === 4) Career.generateFeatRequests(day);
      if (U.dom(day) === 20) Career.generateAds(day);
      if (U.dom(day) === 8) Career.labelScout(day);
    },
    labelScout(day) {
      const S = UZ.S(), p = S.player;
      if (p.labelDeal || Career.offers('label').length) return;
      const ok = Career.labelsList().filter((l) => p.attrs.pop >= l.req.pop + 4 && p.attrs.resp >= l.req.resp && p.attrs.skill >= l.req.skill - 4);
      if (ok.length && U.chance(0.35)) Career.labelOffer(U.pick(ok).id);
    },
  };

  UZ.Career = Career;
})(typeof window !== 'undefined' ? window : globalThis);
