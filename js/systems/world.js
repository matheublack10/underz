/* UNDERZ — WORLD MANAGER
 * Mapa, regiões, locais, agenda cultural da cidade (Rolê10), atividades do
 * mundo real, circulação de NPCs nos rolês, rotinas e o "corre" ilícito
 * fictício (mecânica abstrata de risco: renda x calor x consequências).
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;
  const EC = () => UZ.CFG.ENERGY.cost;

  const poi = (id) => UZ.DATA.pois.find((x) => x.id === id);

  const World = {
    poi,
    poisOf(type) { return UZ.DATA.pois.filter((x) => x.type === type); },

    // ======================= AGENDA DA CIDADE =======================
    tick(day) {
      const S = UZ.S();
      S.cityEvents = S.cityEvents.filter((e) => e.day >= day - 1);
      // campanha começada antes dos rolês reais: completa os dias que já estavam sorteados
      if (!S.flags.rolesReais) { if (S.cityGenUntil != null) for (let d = day + 1; d <= S.cityGenUntil; d++) World.genReais(d, true); S.flags.rolesReais = true; }
      const last = S.cityGenUntil == null ? day - 1 : S.cityGenUntil;
      for (let d = last + 1; d <= day + UZ.CFG.WORLD.cityEventsAhead; d++) World.genDay(d);
      S.cityGenUntil = day + UZ.CFG.WORLD.cityEventsAhead;
      World.illicitTick(day);
    },
    /** ruas, Vale e Virada Cultural. velha = dia sorteado por uma versão anterior, sem as batalhas do metrô */
    genReais(d, velha) {
      const S = UZ.S(), wd = U.wd(d), dom = U.dom(d);
      const add = (o) => S.cityEvents.push(Object.assign({ id: U.uid('ce'), day: d, price: 0, artists: [] }, o));
      const gente = (n, a, b) => U.sample(UZ.Chars.activeArtists().filter((c) => c.art.tier >= a && c.art.tier <= b), n).map((c) => c.id);
      if (velha) UZ.DATA.weeklyBattles.filter((b) => b.real && b.wd === wd).forEach((b) => add({ kind: 'batalha', nome: b.nome, poi: b.poi, tier: 0 }));
      // Virada Cultural: terceiro sábado de maio e o domingo seguinte
      const virada = U.month(d) === 4 && ((wd === 6 && dom >= 15 && dom <= 21) || (wd === 0 && dom >= 16 && dom <= 22));
      if (virada) add({ kind: 'festival', nome: 'Virada Cultural', poi: 'p_vale', artists: gente(2, 0, 1).concat(gente(3, 1, 3)) });
      UZ.DATA.roleRua.filter((r) => r.wd.includes(wd) && !(virada && r.poi === 'p_vale') && U.chance(r.ch)).forEach((r) => add({ kind: 'festa', nome: U.pick(r.nomes), poi: r.poi, artists: gente(U.ri(1, 2), 2, 4) }));
    },
    genDay(d) {
      World.genReais(d);
      const S = UZ.S(), wd = U.wd(d), dom = U.dom(d), mon = U.month(d);
      const add = (o) => S.cityEvents.push(Object.assign({ id: U.uid('ce'), day: d, price: 0, artists: [] }, o));
      UZ.DATA.weeklyBattles.filter((b) => b.wd === wd).forEach((b) => add({ kind: 'batalha', nome: b.nome, poi: b.poi, tier: 0 }));
      UZ.DATA.weeklyOpenMics.filter((b) => b.wd === wd).forEach((b) => add({ kind: 'openmic', nome: b.nome, poi: b.poi }));
      // seletiva mensal: primeiro sábado
      if (wd === 6 && dom <= 7) add({ kind: 'batalha', nome: 'Seletiva Regional de Rima', poi: U.pick(['l_praca', 's_praca', 'p_se']), tier: 1 });
      // estadual trimestral: segundo sábado de mar/jun/set/dez
      if (wd === 6 && dom > 7 && dom <= 14 && [2, 5, 8, 11].includes(mon)) add({ kind: 'batalha', nome: 'Estadual de Rima', poi: U.pick(['p_teatrao', 'p_vale']), tier: 2 });
      // final nacional: terceiro sábado de novembro
      if (wd === 6 && dom > 14 && dom <= 21 && mon === 10) add({ kind: 'batalha', nome: 'Final Nacional SP', poi: 'o_estadio', tier: 3 });
      const arts = UZ.Chars.activeArtists();
      const pickArts = (n, minT, maxT) => U.sample(arts.filter((c) => c.art.tier >= minT && c.art.tier <= maxT), n).map((c) => c.id);
      // festas de fim de semana
      if (wd === 5 || wd === 6) {
        const n = U.ri(1, 3);
        for (let k = 0; k < n; k++) {
          const v = U.pick(UZ.DATA.pois.filter((x) => x.type === 'galpao' || (x.type === 'casa_show' && x.tier <= 2)));
          const mob = U.chance(0.4) ? U.pick(UZ.Mob.all().filter((m) => m.owner !== 'player')) : null;
          add({ kind: 'festa', nome: mob ? `Festa da ${mob.nome}` : U.pick(['Baile Concreto', 'Noite Quebrada', 'Sexta Pesada', 'Pista Suja', 'Festa Garoa', 'Underground Social Club', 'Bass Raiz']), poi: v.id, price: U.pick([0, 15, 20, 30, 40]), artists: mob ? mob.members.slice(0, 3) : pickArts(U.ri(1, 3), 2, 4), mob: mob ? mob.id : null });
        }
      }
      // shows de NPCs em casas de show
      for (let k = U.chance(wd >= 4 || wd === 0 ? 0.7 : 0.25) ? (wd >= 5 && U.chance(0.4) ? 2 : 1) : 0; k > 0; k--) {
        const v = U.pick(UZ.DATA.pois.filter((x) => x.type === 'casa_show' && x.tier <= 4 && !S.cityEvents.some((e) => e.day === d && e.poi === x.id)));
        const head = pickArts(1, v.tier >= 4 ? 0 : v.tier >= 3 ? 1 : 2, v.tier >= 4 ? 1 : v.tier >= 3 ? 2 : 3);
        if (head.length) add({ kind: 'show', nome: `${UZ.Chars.name(head[0])} ao vivo`, poi: v.id, price: v.tier * 25, artists: head.concat(pickArts(1, 3, 4)) });
      }
      // festival mensal (último sábado)
      if (wd === 6 && dom > U.daysInMonth(d) - 7) {
        add({ kind: 'festival', nome: U.pick(['Festival Periferia Viva', 'Garoa Fest', 'Concreto Sound', 'Festival Leste Vive', 'Rima & Raiz Fest']), poi: U.pick(['l_festival', 'o_estadio', 'p_teatrao', 'p_vale', 's_interlagos', 'n_anhembi']), price: U.pick([60, 90, 120]), artists: pickArts(2, 0, 1).concat(pickArts(3, 1, 3)) });
      }
      // encontros de networking
      if (wd === 2 && U.chance(0.6)) add({ kind: 'encontro', nome: U.pick(['Encontro de Beatmakers', 'Feira de Rap Independente', 'Roda de Conversa: Mercado da Música', 'Mostra de Clipes']), poi: U.pick(['p_casarao', 'n_cultural', 'o_escola', 's_cultural', 'p_ccsp', 'p_rock', 'o_sesc', 'n_ccj', 'l_penha', 'l_tiradentes', 's_mboi']), price: 0, artists: pickArts(2, 2, 4) });
    },
    /** marca um rolê futuro (ou de hoje) na agenda, com quem topou ir junto */
    scheduleRole(evId, withIds = []) {
      const S = UZ.S(), ev = S.cityEvents.find((e) => e.id === evId);
      if (!ev || ev.day < S.time.day) return { ok: false, msg: 'Esse rolê já passou.' };
      const cur = S.cal.find((x) => x.ref === evId && x.status === 'pendente');
      if (cur) { cur.data.with = Array.from(new Set((cur.data.with || []).concat(withIds))); UZ.bus.emit('cal', cur); return { ok: true, msg: 'Companhia adicionada ao rolê.', e: cur }; }
      if (S.cal.some((x) => x.kind === 'role' && x.day === ev.day && x.status === 'pendente')) return { ok: false, msg: 'Você já tem um rolê marcado nesse dia.' };
      const e = UZ.Time.addCommitment({ day: ev.day, kind: 'role', title: ev.nome, ref: ev.id, where: ev.poi, energy: World.roleCost(ev), data: { with: withIds.slice(), price: ev.price || 0 } });
      return { ok: true, msg: `${ev.nome} marcado na agenda (${U.fmtDate(ev.day, { short: true })}).`, e };
    },
    eventsOn(day) { return UZ.S().cityEvents.filter((e) => e.day === day).sort((a, b) => a.kind.localeCompare(b.kind)); },
    upcomingEvents(days = 14) { const S = UZ.S(); return S.cityEvents.filter((e) => e.day >= S.time.day && e.day <= S.time.day + days).sort((a, b) => a.day - b.day); },

    // ======================= MAPA =======================
    markers() {
      const S = UZ.S(), day = S.time.day;
      const ev = World.eventsOn(day);
      const soon = World.upcomingEvents(7);
      const cal = S.cal.filter((e) => e.status === 'pendente' && e.where && e.day - day <= 7 && e.day >= day);
      return UZ.DATA.pois.map((x) => {
        const today = ev.filter((e) => e.poi === x.id);
        const next = soon.filter((e) => e.poi === x.id && e.day > day);
        const mine = cal.filter((e) => e.where === x.id);
        return { poi: x, today, next, mine, hot: today.length > 0 || mine.some((e) => e.day === day) };
      });
    },

    // ======================= ATIVIDADES =======================
    // bicos do dia (renovam diariamente)
    gigsToday() {
      const S = UZ.S(), p = S.player;
      if (!S.daily.gigs) {
        const avail = UZ.DATA.gigs.filter((g) => {
          if (g.needs === 'vehicle' && !UZ.Econ.hasVehicle(true)) return false;
          if (g.req && g.req.studio && UZ.Econ.studioLevel() < g.req.studio) return false;
          if (g.req && !UZ.Attr.meets({ skill: g.req.skill, resp: g.req.resp, life: g.req.life }).ok) return false;
          return true;
        });
        S.daily.gigs = U.sample(avail, U.ri(2, 4)).map((g) => ({ id: g.id, pay: U.ri(...g.pay), done: false }));
      }
      return S.daily.gigs;
    },
    doGig(gid) {
      const S = UZ.S(), g = World.gigsToday().find((x) => x.id === gid);
      if (!g || g.done) return { ok: false, msg: 'Esse bico já foi feito hoje.' };
      const def = UZ.DATA.gigs.find((x) => x.id === gid);
      if (!UZ.Time.spend(def.energy, def.nome)) return { ok: false, msg: 'Sem energia.' };
      g.done = true;
      UZ.Econ.payFare('bico');
      UZ.Econ.tx(g.pay, 'bico', def.nome);
      if (def.well) UZ.Attr.change('well', def.well, def.nome);
      let extra = '';
      if (def.contacts && U.chance(0.3)) { const c = UZ.Chars.makeStranger('contato'); UZ.Rel.ensure(c.id, 0.6); extra = ` Você conheceu ${c.nome} (${c.sub}).`; }
      if (gid === 'g_oficina') UZ.Attr.change('resp', 0.4, 'Oficina em escola');
      if (gid === 'g_freela_beat' || gid === 'g_freela_mix') UZ.Attr.change('skill', 0.15, 'Freela');
      S.stats.bicos = (S.stats.bicos || 0) + 1;
      return { ok: true, msg: `${def.nome}: +${U.money(g.pay)}.${extra}` };
    },
    study(sid) {
      const S = UZ.S(), p = S.player, st = UZ.DATA.study.find((x) => x.id === sid);
      if (st.price && !UZ.Econ.canAfford(st.price)) return { ok: false, msg: 'Sem grana para o curso.' };
      if ((S.daily.studied || 0) >= 2) return { ok: false, msg: 'Sua cabeça não absorve mais nada hoje.' };
      if (!UZ.Time.spend(st.energy, st.nome)) return { ok: false, msg: 'Sem energia.' };
      S.daily.studied = (S.daily.studied || 0) + 1;
      UZ.Econ.payFare('estudo');
      if (st.price) UZ.Econ.tx(-st.price, 'estudo', st.nome);
      const g = UZ.Attr.change('skill', st.skill * U.rf(0.85, 1.15), st.nome);
      p.studied = (p.studied || 0) + 1;
      if (st.studioXp) p.studioXp = (p.studioXp || 0) + st.studioXp;
      if (st.stage) p.stage = (p.stage || 0) + st.stage;
      if (U.chance(0.15)) { const c = UZ.Chars.makeStranger(U.pick(['pessoa', 'artista'])); UZ.Rel.ensure(c.id, 0.5); return { ok: true, msg: `${st.nome}: habilidade +${U.round(g, 2)}. Conheceu ${c.nome} na aula.` }; }
      return { ok: true, msg: `${st.nome}: habilidade +${U.round(g, 2)}.` };
    },
    practice() {
      const S = UZ.S();
      if (!UZ.Time.spend(EC().praticar, 'Praticar')) return { ok: false, msg: 'Sem energia.' };
      S.daily.practice = (S.daily.practice || 0) + 1;
      if (S.daily.practice > UZ.CFG.ENERGY.freeLimits.praticarComBeneficio) return { ok: true, msg: 'Você treinou, mas já estava saturado(a). Sem ganho hoje.' };
      const g = UZ.Attr.change('skill', U.rf(...UZ.CFG.CASA.treino), 'Prática');
      return { ok: true, msg: `Freestyle em cima de beats no quarto. Habilidade +${U.round(g, 2)}.` };
    },
    /** quanto o próximo descanso e a folga valem agora */
    ganhoDescanso() { return UZ.CFG.CASA.descansar[UZ.S().daily.rest || 0] || 0; },
    ganhoFolga() { const S = UZ.S(), C = UZ.CFG.CASA; return C.folga * S.player.energy * (S.daily.folga ? C.folgaRepetida : 1); },
    /** ganho médio do próximo treino em casa, já com a curva */
    ganhoTreino() { const p = UZ.S().player, A = UZ.CFG.ATTR, t = UZ.CFG.CASA.treino; return ((t[0] + t[1]) / 2) * Math.pow(Math.max(0.03, 1 - p.attrs.skill / A.skillCap), A.skillExp) / (1 + (p.learn || 0) / A.learnSat); },
    rest(full) {
      const S = UZ.S(), p = S.player;
      if (full) {
        const n = p.energy;
        if (n < 1) return { ok: false, msg: 'Sem energia para gastar com folga.' };
        const g = World.ganhoFolga();
        UZ.Time.spend(n, 'Folga');
        const v = UZ.Attr.change('well', g, 'Dia de folga');
        p.fatigue = 0; p.ritmo = (p.ritmo || 0) * 0.6; S.daily.folga = (S.daily.folga || 0) + 1;
        return { ok: true, msg: `Dia de folga: série, comida boa e sono. Bem-estar +${U.round(v, 1)} e cansaço zerado.` };
      }
      const g = World.ganhoDescanso();
      if (!g) return { ok: false, msg: 'Você já descansou o que dava hoje.' };
      if (!UZ.Time.spend(EC().descansar, 'Descansar')) return { ok: false, msg: 'Sem energia.' };
      const v = UZ.Attr.change('well', g, 'Descanso');
      S.daily.rest = (S.daily.rest || 0) + 1;
      p.fatigue = Math.max(0, (p.fatigue || 0) - 2);
      return { ok: true, msg: `Você descansou. Bem-estar +${U.round(v, 1)}.` };
    },
    park(poiId) {
      if (!UZ.Time.spend(EC().parque, 'Parque')) return { ok: false, msg: 'Sem energia.' };
      UZ.Econ.payFare('parque');
      UZ.Attr.change('well', 3.6, 'Parque');
      UZ.S().player.fatigue = Math.max(0, (UZ.S().player.fatigue || 0) - 1);
      let msg = `Caminhada no ${poi(poiId).nome}. Cabeça leve.`;
      if (U.chance(0.15)) { const c = UZ.Chars.makeStranger('pessoa'); UZ.Rel.ensure(c.id, 0.4); msg += ` Puxou papo com ${c.nome}.`; }
      return { ok: true, msg };
    },
    gym() {
      const S = UZ.S(), p = S.player;
      const price = p.academia ? 0 : 15;
      if (price && !UZ.Econ.canAfford(price)) return { ok: false, msg: 'Sem grana.' };
      if (!UZ.Time.spend(EC().academia, 'Academia')) return { ok: false, msg: 'Sem energia.' };
      UZ.Econ.payFare('academia');
      if (price) UZ.Econ.tx(-price, 'lazer', 'Diária da academia');
      UZ.Attr.change('well', 3, 'Treino');
      p.gymStreak = (p.gymStreak || 0) + 1;
      if (p.gymStreak % 4 === 0) UZ.Attr.addMood('Corpo em dia', 3, 14);
      return { ok: true, msg: 'Treino feito. Endorfina em alta.' };
    },
    toggleGymPlan() { const p = UZ.S().player; p.academia = !p.academia; return { ok: true, msg: p.academia ? 'Plano mensal da academia ativado (R$ 90/mês).' : 'Plano cancelado.' }; },

    // conhecer pessoas em um local
    meetPeople(poiId) {
      const S = UZ.S(), p = S.player;
      if ((S.daily.meet || 0) >= 2) return { ok: false, msg: 'Você já circulou bastante hoje.' };
      if (!UZ.Time.spend(EC().conhecer, 'Conhecer pessoas')) return { ok: false, msg: 'Sem energia.' };
      S.daily.meet = (S.daily.meet || 0) + 1;
      UZ.Econ.payFare('rolê');
      UZ.Econ.tx(-U.ri(15, 40), 'lazer', 'Consumo no rolê');
      const out = [];
      const n = U.chance(0.4 + p.attrs.life / 200) ? 2 : 1;
      for (let k = 0; k < n; k++) out.push(World.firstImpression(UZ.Chars.makeStranger()));
      UZ.Attr.change('well', 1.5, 'Rolê');
      return { ok: true, msg: out.join(' ') };
    },
    // primeira impressão: pode nascer amizade, indiferença ou antipatia
    firstImpression(c, bonus = 0) {
      const S = UZ.S(), p = S.player;
      if (c.palco && c.role === 'contato') return UZ.Equipe.apresenta(c); // contato de trabalho não estranha ninguém
      let score = U.rf(-0.6, 1) + bonus + (p.attrs.life - 20) / 120 + (p.attrs.pop - 20) / 150;
      if (c.traits.temper > 0.8) score -= 0.6;
      if (c.values === 'rua' && p.persona.extravagante > 40) score -= 0.3;
      if (c.values === 'consciente' && p.persona.engajado > 30) score += 0.3;
      UZ.Rel.ensure(c.id, 0);
      const desc = c.art ? `${c.nome} (artista, ${UZ.Chars.tierName(c)})` : `${c.nome} (${UZ.Equipe.papel(c) || c.sub || 'pessoa da cena'})`;
      if (score > 0.25) { UZ.Rel.change(c.id, U.rf(0.7, 1.4), 'Conheceram-se num rolê'); return `Você trocou ideia com ${desc}. Bateu bem.`; }
      if (score > -0.45) { UZ.Rel.change(c.id, 0.3, 'Conheceram-se num rolê', { silent: true }); return `Você conheceu ${desc}.`; }
      UZ.Rel.change(c.id, -U.rf(0.8, 1.6), 'Estranhamento no rolê', { hostile: true });
      if (c.traits.temper > 0.75 && U.chance(0.4)) UZ.Events.trigger('rixa_role', { npc: c.id });
      return `Rolou um estranhamento com ${desc}.`;
    },
    roleCost(ev) { return ev.kind === 'festival' ? EC().festival : EC().role; },
    /** opt.with: quem topou ir junto; opt.paid: energia e transporte já pagos (compromisso da agenda) */
    attend(evId, opt = {}) {
      const S = UZ.S(), p = S.player, ev = S.cityEvents.find((e) => e.id === evId);
      if (!ev || ev.day !== S.time.day) return { ok: false, msg: 'Esse rolê não é hoje.' };
      if (ev.own) return { ok: false, msg: 'Esse é o seu evento: realize pela agenda.' };
      if ((S.daily.attended || []).includes(evId) || ev.done) return { ok: false, msg: 'Você já foi nesse rolê.' };
      if (ev.kind === 'batalha' && S.cal.some((c) => c.ref === evId && c.status === 'pendente')) return { ok: false, msg: 'Você está inscrito(a): vá para batalhar.' };
      const cost = World.roleCost(ev);
      const out = [];
      const withIds = (opt.with || []).filter((id) => S.chars[id]);
      const metNow = new Set();
      let broke = false;
      if (ev.price && !UZ.Econ.canAfford(ev.price)) {
        if (!opt.paid) return { ok: false, msg: 'Sem grana para o ingresso.' };
        broke = true;
      }
      if (!opt.paid) {
        if (!UZ.Time.spend(cost, ev.nome)) return { ok: false, msg: 'Sem energia.' };
        UZ.Econ.payFare(ev.nome);
      }
      S.daily.attended = (S.daily.attended || []).concat(evId);
      if (broke) {
        // sem grana na hora: a noite fica pela calçada
        withIds.forEach((id) => { UZ.Rel.change(id, UZ.CFG.REL.roleGain * 0.5, 'Rolê na calçada'); UZ.Rel.markSeen(id); });
        UZ.Attr.change('well', 1, 'Rolê na calçada');
        return { ok: true, msg: `Sem grana pro ingresso do ${ev.nome}. ${withIds.length ? 'Vocês ficaram na porta trocando ideia.' : 'Você voltou pra casa.'}` };
      }
      if (ev.price) UZ.Econ.tx(-ev.price, 'lazer', 'Ingresso: ' + ev.nome);
      UZ.Attr.change('well', (ev.kind === 'festival' ? 5 : 3) + Math.min(2, withIds.length), 'Rolê');
      // companhia: quem topou ir junto
      withIds.forEach((id) => {
        const c = S.chars[id], r = UZ.Rel.get(id) || {};
        UZ.Rel.change(id, UZ.CFG.REL.roleGain * (r.dating ? 1.6 : 1.4), 'Rolê juntos');
        UZ.Rel.markSeen(id);
        if (U.chance(0.5)) UZ.Media.zap(id, UZ.Media.zapLine('juntos', UZ.Chars.get(id)), false, false, { k: 'juntos' });
        out.push(r.dating ? `Você e ${c.nome} curtiram a noite juntos.` : `${c.nome} foi com você.`);
        // quem é da cena te apresenta gente
        if ((c.art || c.pro) && (ev.artists || []).length && U.chance(0.5)) {
          const other = S.chars[U.pick(ev.artists.filter((a) => a !== id && a !== 'player'))];
          if (other && !UZ.Rel.get(other.id)) { metNow.add(other.id); out.push(`${c.nome} te apresentou alguém. ` + World.firstImpression(other, 0.35)); }
        }
      });
      if (!withIds.length) {
        // sozinho(a): às vezes encontra alguém conhecido por lá
        const f = UZ.Rel.friends(2).filter((x) => x.c.role === 'amigo' && !UZ.Rel.seenToday(x.id));
        if (f.length && U.chance(0.3)) { const x = U.pick(f); UZ.Rel.change(x.id, UZ.CFG.REL.roleGain * 0.5, 'Encontrou no rolê'); UZ.Rel.markSeen(x.id); out.push(`Encontrou ${x.c.nome} por lá.`); }
      }
      // networking com artistas presentes
      (ev.artists || []).forEach((aid) => {
        if (aid === 'player' || metNow.has(aid)) return;
        const c = S.chars[aid]; if (!c) return;
        const lv = UZ.Rel.level(aid);
        const ch = UZ.Rel.get(aid) ? 0.5 : 0.35 + p.attrs.pop / 250 + (ev.kind === 'encontro' ? 0.2 : 0);
        if (U.chance(ch)) {
          if (!UZ.Rel.get(aid)) out.push(World.firstImpression(c, 0.15));
          else { UZ.Rel.change(aid, 0.35, 'Encontrou no rolê'); out.push(`Trocou ideia com ${c.nome}.`); }
        }
      });
      out.push(...UZ.Equipe.foiNoRole(ev));
      const brisa = UZ.Itens.noRole() || {}; // o que você usou antes muda quem aparece
      if (brisa.amor && U.chance(0.95)) out.push(World.firstImpression(UZ.Chars.makeRomancePool(), 0.4));
      else if (U.chance(brisa.gente ? 0.85 : 0.45)) out.push(World.firstImpression(UZ.Chars.makeStranger(), brisa.gente ? 0.2 : 0));
      if (ev.mob && p.mobId === ev.mob) UZ.Rel.change(S.orgs[ev.mob].leader, 0.3, 'Presente na festa da MOB');
      if (ev.kind === 'encontro' && U.chance(0.5)) {
        const pro = U.pick(UZ.Chars.pros().filter((c) => !UZ.Rel.get(c.id)));
        if (pro) { UZ.Rel.ensure(pro.id, 0.8); out.push(`Conheceu ${pro.nome} (${pro.pro.role}).`); }
      }
      S.stats.roles = (S.stats.roles || 0) + 1;
      UZ.Events.maybe('role', { evId });
      if (!ev.done) ev.done = { kind: 'role', txt: (ev.kind === 'batalha' ? 'Você assistiu' : broke ? 'Ficou na porta sem grana' : 'Você foi') + (withIds.length ? ' com ' + withIds.map(UZ.Chars.name).join(', ') : ''), bad: broke };
      return { ok: true, msg: `${ev.nome}: ` + (out.join(' ') || 'Noite tranquila.') };
    },

    // ======================= CORRE ILÍCITO (abstrato) =======================
    corre() {
      const S = UZ.S(), p = S.player, I = UZ.CFG.ILLICIT;
      if ((S.daily.corre || 0) >= 1) return { ok: false, msg: 'Já deu por hoje. Não abusa.' };
      if (!UZ.Time.spend(EC().corre, 'Corre')) return { ok: false, msg: 'Sem energia.' };
      S.daily.corre = 1;
      const pay = Math.round(U.rf(...I.payout));
      p.heat = Math.min(100, (p.heat || 0) + U.rf(...I.heatGain) * (p.attrs.pop > 40 ? 1.3 : 1));
      UZ.Econ.tx(pay, 'ilicito', 'Corre por fora');
      UZ.Attr.change('well', -2.5, 'Tensão do corre');
      S.stats.corres = (S.stats.corres || 0) + 1; p.last.corre = S.time.day;
      World.contatoCorre();
      return { ok: true, msg: `Você fez um corre arriscado: +${U.money(pay)}. Calor: ${Math.round(p.heat)}/100. Quanto mais calor, maior o risco.` };
    },
    /** quem te apresenta os corres aparece no Zap depois do primeiro */
    contatoCorre() {
      const S = UZ.S();
      if (!S.flags.correContato) {
        S.flags.correContato = true;
        const c = UZ.Chars.make({ nome: 'Vulgo ' + U.pick(['Sombra', 'Fumaça', 'Neblina', 'Sossego']), role: 'contato', sub: 'contato do corre', g: 'm' });
        UZ.Rel.ensure(c.id, 1); S.flags.correNpc = c.id;
      }
    },
    illicitTick(day) {
      const S = UZ.S(), p = S.player, I = UZ.CFG.ILLICIT;
      if (!p.heat) return;
      const dias = UZ.Corre.dias(), parado = dias > I.esfria; // quem parou não é mais abordado nem cobrado em casa
      if (!parado && U.chance(p.heat * p.heat * I.bustK)) { UZ.Events.trigger('flagrante', {}); p.heat = Math.max(0, p.heat - 40); return; }
      p.heat = Math.max(0, p.heat - I.heatDecay * (parado ? 3 : 1));
      if (!parado && p.heat > 35 && S.time.day - dias > (S.flags.parouCorre ?? -1) && U.chance(0.02)) UZ.Events.trigger('familia_desconfia', {});
    },

    // ======================= ROTINA =======================
    routineActs: {
      bico: { nome: 'Fazer bicos', run: () => { const g = World.gigsToday().find((x) => !x.done && UZ.S().player.energy >= UZ.DATA.gigs.find((d) => d.id === x.id).energy); return g ? World.doGig(g.id) : { ok: false }; } },
      estudar: { nome: 'Estudar (grátis)', run: () => World.study('st_livre') },
      oficina: { nome: 'Oficina de rima (R$ 50)', run: () => World.study('st_oficina') },
      praticar: { nome: 'Praticar em casa', run: () => (UZ.S().daily.practice || 0) < 2 ? World.practice() : { ok: false } },
      descansar: { nome: 'Descansar', run: () => World.rest(false) },
      parque: { nome: 'Ir ao parque', run: () => World.park(World.nearest('parque')) },
      academia: { nome: 'Academia', run: () => World.gym() },
      familia: { nome: 'Visitar a família', run: () => { const f = UZ.Rel.contacts().filter((x) => x.c.role === 'familia' && x.lv >= 2).sort((a, b) => a.r.last - b.r.last)[0]; return f && UZ.Time.spend(EC().visitar) ? (UZ.Econ.payFare(), UZ.Rel.visit(f.id)) : { ok: false }; } },
      amigos: { nome: 'Encontrar amigos', run: () => { const f = UZ.Rel.contacts().filter((x) => x.c.role !== 'familia' && x.lv >= 2 && !x.r.dating).sort((a, b) => a.r.last - b.r.last)[0]; return f && UZ.Time.spend(EC().visitar) ? (UZ.Econ.payFare(), UZ.Rel.visit(f.id)) : { ok: false }; } },
      compor: { nome: 'Compor (projeto em andamento)', run: () => { const pj = Object.values(UZ.S().projects).find((x) => x.status === 'producao' && x.tracks.some((t) => t.lyr == null)); if (!pj) return { ok: false }; const t = pj.tracks.find((t) => t.lyr == null); return UZ.Music.writeLyrics(pj.id, t.id); } },
      role: { nome: 'Sair num rolê (se houver)', run: () => { const e = World.eventsOn(UZ.S().time.day).filter((e) => ['festa', 'encontro', 'show'].includes(e.kind) && !e.own && (e.price || 0) <= 40)[0]; return e ? World.attend(e.id) : { ok: false }; } },
      openmic: { nome: 'Open mic (se houver)', run: () => { const e = World.eventsOn(UZ.S().time.day).find((e) => e.kind === 'openmic'); return e ? World.doOpenMic(e.id, null) : { ok: false }; } },
    },
    nearest(type) { const p = UZ.S().player; const l = World.poisOf(type); return (l.find((x) => x.zone === p.zone) || l[0]).id; },
    setRoutine(r) { UZ.S().time.routine = r; },
    runRoutineToday() {
      const S = UZ.S(), r = S.time.routine;
      if (!r) return [];
      const acts = r[U.wd(S.time.day)] || [];
      const log = [];
      let guard = 0;
      for (const a of acts) {
        if (S.player.energy <= 0 || guard++ > 10) break;
        const def = World.routineActs[a];
        if (!def) continue;
        // repete a atividade enquanto houver energia e ela fizer sentido
        let rep = 0;
        while (S.player.energy > 0 && rep < 4) {
          const res = def.run();
          if (!res || !res.ok) break;
          log.push(res.msg); rep++;
          if (['familia', 'amigos', 'role', 'openmic', 'estudar', 'oficina', 'academia', 'parque'].includes(a)) break;
        }
      }
      return log;
    },

    doOpenMic(evId, perf, prep) {
      const S = UZ.S(), ev = S.cityEvents.find((e) => e.id === evId);
      if (!ev || ev.day !== S.time.day) return { ok: false, msg: 'Não é hoje.' };
      if ((S.daily.attended || []).includes(evId)) return { ok: false, msg: 'Você já se apresentou aqui hoje.' };
      if (!UZ.Time.spend(EC().show, 'Open mic')) return { ok: false, msg: 'Sem energia.' };
      S.daily.attended = (S.daily.attended || []).concat(evId);
      UZ.Econ.payFare('open mic');
      const r = UZ.Career.openMic(ev.poi, perf, perf == null, prep);
      const novos = UZ.Equipe.foiNoRole(ev);
      S.stats.openmics = (S.stats.openmics || 0) + 1;
      ev.done = { kind: 'openmic', txt: `Você cantou • nota ${Math.round(r.final)} • +${r.fans} seguidores`, good: r.final >= 66, bad: r.final < 46 };
      return { ok: true, msg: `Open mic no ${poi(ev.poi).nome}: nota ${r.final}. +${r.fans} seguidores. ${r.extra.concat(novos).join(' ')}`.trim(), r };
    },
  };

  UZ.World = World;
})(typeof window !== 'undefined' ? window : globalThis);
