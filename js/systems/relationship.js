/* UNDERZ — RELATIONSHIP MANAGER
 * Afinidade única por personagem, de -5 a +5:
 *   +1..+5 corações (Simpatia, Afinidade, Confiança, Cumplicidade, Vínculo máximo)
 *   -1..-5 capetinhas (Antipatia, Desavença, Conflito, Hostilidade, Guerra declarada)
 *   Os nomes falam do laço, não de quem é a pessoa: servem para mãe, namoro, artista ou vizinho.
 * Negligência só esfria até o neutro; cruzar para o negativo exige conflito
 * (ou o evento "ex-amigo ressentido", que é uma escolha narrativa).
 * Também administra MOBs (coletivos) do jogador e de NPCs.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;
  const R = () => UZ.CFG.REL;

  const POS = ['Neutro', 'Simpatia', 'Afinidade', 'Confiança', 'Cumplicidade', 'Vínculo máximo'];
  const NEG = ['Neutro', 'Antipatia', 'Desavença', 'Conflito', 'Hostilidade', 'Guerra declarada'];

  const Rel = {
    POS, NEG,
    get: (id) => UZ.S().rel[id] || null,
    ensure(id, aff = 0, opt = {}) {
      const S = UZ.S();
      if (!S.rel[id]) {
        S.rel[id] = { aff, met: S.time.day, last: S.time.day, mem: [], dating: false, ex: false, maxAff: Math.max(0, aff), flags: {} };
        const c = S.chars[id];
        if (c) c.met = true;
        if (!opt.silent) UZ.Media.note('zap', `Novo contato no Zap: ${UZ.Chars.name(id)}`, { char: id });
        UZ.bus.emit('contact', id);
      }
      return S.rel[id];
    },
    level(id) {
      const r = Rel.get(id); if (!r) return 0;
      return r.aff >= 0 ? Math.floor(r.aff + 1e-9) : -Math.floor(-r.aff + 1e-9);
    },
    label(lv) { return lv >= 0 ? POS[Math.min(5, lv)] : NEG[Math.min(5, -lv)]; },
    remember(id, text, v) {
      const r = Rel.get(id); if (!r) return;
      r.mem.unshift({ d: UZ.S().time.day, t: text, v: U.round(v, 2) });
      if (r.mem.length > 12) r.mem.length = 12;
    },
    /** altera afinidade. opt.hostile permite cruzar do neutro para o negativo. */
    change(id, d, why, opt = {}) {
      const r = Rel.ensure(id, 0, { silent: !!opt.silent });
      const before = Rel.level(id);
      if (d > 0 && r.aff > 0) d *= R().ganhoPorNivel[Math.min(4, Math.floor(r.aff))];
      let aff = r.aff + d;
      if (d < 0 && r.aff >= 0 && aff < 0 && !opt.hostile) aff = 0;
      r.aff = U.clamp(aff, -5, 5);
      r.maxAff = Math.max(r.maxAff, r.aff);
      if (opt.contact !== false && d > 0) r.last = UZ.S().time.day;
      if (why) Rel.remember(id, why, d);
      const after = Rel.level(id);
      if (after !== before && !opt.silent) {
        const up = after > before;
        const name = UZ.Chars.name(id);
        UZ.Media.note('zap', `${name}: ${Rel.label(before)} → ${Rel.label(after)}`, { char: id, tone: up ? 'good' : 'bad' });
        if (r.dating && after < 2) Rel.breakUp(id, 'A relação esfriou demais.');
      }
      UZ.bus.emit('rel', { id, before, after });
      return after;
    },
    touch(id) { const r = Rel.get(id); if (r) r.last = UZ.S().time.day; },

    contacts() {
      const S = UZ.S();
      return Object.keys(S.rel).map((id) => ({ id, c: S.chars[id], r: S.rel[id], lv: Rel.level(id) })).filter((x) => x.c);
    },
    partner() {
      const S = UZ.S();
      const id = Object.keys(S.rel).find((k) => S.rel[k].dating);
      return id ? { id, c: S.chars[id], r: S.rel[id] } : null;
    },
    enemies(min = 1) { return Rel.contacts().filter((x) => x.lv <= -min); },
    friends(min = 3) { return Rel.contacts().filter((x) => x.lv >= min); },
    socialScore() {
      const S = UZ.S(), day = S.time.day;
      const vals = Rel.contacts().filter((x) => x.r.aff > 0 && x.c.role !== 'contato').map((x) => {
        const since = day - x.r.last;
        const rec = since <= 14 ? 1 : Math.max(0.3, 1 - (since - 14) / 60);
        return Math.min(5, x.r.aff) * rec * (x.r.dating ? 1.3 : 1);
      }).sort((a, b) => b - a);
      return U.sum(vals.slice(0, UZ.CFG.WELL.socialTop));
    },

    canVisit(id) { return Rel.level(id) >= R().visitMin; },
    canAskOut(id) {
      const c = UZ.Chars.get(id), r = Rel.get(id);
      return !!(c && r && c.romanceable && c.age >= 18 && c.role !== 'familia' && Rel.level(id) >= R().datingMin && Rel.clima(id) >= R().climaMin && Rel.paquera(id) >= R().paqueraDias && !r.dating && !Rel.partner());
    },
    /** o que falta para poder flertar (null = pode; false = nem se aplica: família e menores) */
    travaFlerte(id) {
      const c = UZ.Chars.get(id);
      if (!c || c.role === 'familia' || c.age < 18) return false;
      if (Rel.isRomantic(id)) return Rel.level(id) >= 1 ? null : 'Precisa de 1 coração';
      return c.romanceable ? 'Fora do interesse que você escolheu na criação' : 'Só quer amizade';
    },
    isRomantic(id) { const c = UZ.Chars.get(id); const r = UZ.S().rel[id]; return !!(c && c.romanceable && c.age >= 18 && c.role !== 'familia' && (UZ.Chars.likes(c) || (r && (r.dating || r.ex)))); },

    // ---------- interações ----------
    // compatibilidade de personalidade: influencia ganhos
    match(c, tone) {
      const t = c.traits || {};
      if (tone === 'zoeira') return t.humor > 0.55 ? 1.4 : t.temper > 0.7 ? -0.6 : 0.6;
      if (tone === 'apoio') return 0.9 + (t.loyalty || 0.5) * 0.5;
      if (tone === 'musica') return c.art || c.pro ? 1.4 : 0.5;
      return 1;
    },
    /** já trocaram mensagem hoje? (1 conversa por pessoa por dia) */
    talkedToday(id) { const d = UZ.S().daily; return !!(d.msg && d.msg[id]); },
    /** já se viram pessoalmente hoje? (visita, encontro ou rolê juntos) */
    seenToday(id) { const d = UZ.S().daily; return !!(d.seen && d.seen[id]); },
    markSeen(id) { const d = UZ.S().daily; d.seen = d.seen || {}; d.seen[id] = true; },
    /** dias desde o primeiro clima (saves antigos sem a data já contam como cumpridos) */
    paquera(id) { const r = Rel.get(id); return !Rel.clima(id) ? 0 : r.flags.climaDesde == null ? R().paqueraDias : UZ.S().time.day - r.flags.climaDesde; },
    /** rolou um clima: conta e guarda a data do primeiro */
    rolouClima(id) { const r = Rel.get(id), f = (r.flags = r.flags || {}); if (!f.clima) f.climaDesde = UZ.S().time.day; f.clima = (f.clima || 0) + 1; },
    clima(id) { const r = Rel.get(id); return (r && r.flags && r.flags.clima) || 0; },
    /** química: o quanto essa pessoa se interessa por você (fixa por pessoa + seu momento) */
    chem(id) {
      const c = UZ.Chars.get(id);
      if (c.chem == null) c.chem = U.round(U.rf(0.15, 1), 2);
      return c.chem;
    },
    attraction(id) {
      const p = UZ.S().player, a = p.attrs, c = UZ.Chars.get(id), r = Rel.get(id) || {};
      let v = Rel.chem(id) * 0.6 + 0.12 + a.life / 260 + a.pop / 420 + (a.well - 50) / 400 + Math.min(3, (r.flags && r.flags.clima) || 0) * 0.04;
      if (c.values === 'consciente' && p.persona.polemico > 40) v -= 0.12;
      if (c.values === 'comercial' && a.life > 35) v += 0.06;
      return U.clamp(v, 0.05, 0.92);
    },
    /** como está o clima romântico (texto para a interface) */
    romanceHint(id) {
      const c = UZ.Chars.get(id), r = Rel.get(id) || {}, lv = Rel.level(id);
      if (!Rel.isRomantic(id)) return null;
      if (r.dating) return 'Namorando';
      if (r.ex) return 'Ex';
      if (lv < 1) return 'Pode rolar romance';
      const cl = (r.flags && r.flags.clima) || 0;
      if (cl >= 3) return 'Clima forte entre vocês';
      if (cl >= 1) return 'Rolou um clima';
      return 'Pode rolar romance';
    },
    /** flertar: conta como a conversa do dia. Pode rolar clima, ser ignorado ou dar ruim */
    flirt(id) {
      const S = UZ.S(), c = UZ.Chars.get(id), r = Rel.ensure(id), lv = Rel.level(id);
      if (!Rel.isRomantic(id)) return { ok: false, msg: `Com ${c.nome} é só amizade.` };
      if (lv < 1) return { ok: false, msg: 'Vocês ainda nem se conhecem direito (precisa de 1 coração).' };
      const d = S.daily; d.msg = d.msg || {}; d.msgCount = d.msgCount || 0;
      d.msg[id] = true; d.msgCount++;
      const C = UZ.DATA.conv, cx = UZ.Media.ctx(c);
      const partner = Rel.partner();
      let out;
      if (r.dating) {
        const t = U.pick(C.flertePar);
        UZ.Media.zap(id, U.tpl(t.me, cx), true);
        UZ.Media.zap(id, UZ.Media.flavor(c, U.tpl(t.q, cx), 'q'), false);
        Rel.change(id, R().msgGain * 1.3, null, { silent: true });
        out = { ok: true, gain: R().msgGain * 1.3, msg: `${c.nome} adorou.` };
      } else {
        const ch = Rel.attraction(id) - (lv < 2 ? 0.12 : 0);
        const roll = U.r();
        const md = roll < ch ? 'q' : roll < ch + 0.3 ? 'n' : 'f';
        const recent = (S.zap[id] || []).filter((m) => m.me).slice(-5).map((m) => m.t);
        const pool = C.flerte.filter((t) => !recent.includes(U.tpl(t.me, cx)));
        const t = U.pick(pool.length ? pool : C.flerte);
        UZ.Media.zap(id, U.tpl(t.me, cx), true);
        UZ.Media.zap(id, UZ.Media.flavor(c, U.tpl(t[md], cx), md, true), false);
        r.flags = r.flags || {};
        let gain = 0;
        if (md === 'q') { gain = 0.16; Rel.rolouClima(id); Rel.change(id, gain, 'Rolou um clima'); UZ.Attr.change('well', 1.5, 'Flerte correspondido'); }
        else if (md === 'n') { gain = 0.03; Rel.change(id, gain, null, { silent: true }); }
        else { gain = -0.12; Rel.change(id, gain, 'Flerte sem graça'); UZ.Attr.change('well', -1, 'Levou um fora'); }
        out = { ok: true, gain, mood: md, msg: md === 'q' ? `Rolou um clima com ${c.nome}.` : md === 'n' ? `${c.nome} desconversou.` : `${c.nome} cortou o flerte.` };
      }
      // flertar com outra pessoa estando num namoro tem risco
      if (partner && partner.id !== id && U.chance(0.2)) {
        Rel.change(partner.id, -1.2, 'Viu você flertando com outra pessoa', { hostile: true });
        UZ.Attr.change('well', -4, 'Ciúmes');
        UZ.Media.zap(partner.id, UZ.Media.zapLine('flagra', partner.c), false, true, { k: 'flagra' });
        out.msg += ` ${partner.c.nome} descobriu o flerte.`;
      }
      Rel.touch(id);
      return out;
    },
    /** uma conversa por dia com cada pessoa. tone: papo, zoeira, apoio, musica ou 'responder' */
    /** chance de um artista visualizar e não responder: popularidade dele contra a sua, menos a intimidade */
    ignora(id) {
      const c = UZ.Chars.get(id), lv = Rel.level(id), r = Rel.get(id) || {};
      if (!c.art || c.role === 'familia' || lv >= 4 || r.dating) return 0;
      return U.clamp(0.16 + (UZ.Chars.artistPop(c) - UZ.S().player.attrs.pop) / 65 - Math.max(0, lv) * 0.1 + (lv < 0 ? 0.25 : 0), 0, 0.88);
    },
    message(id, tone = 'papo', i) {
      const S = UZ.S(), c = UZ.Chars.get(id);
      Rel.ensure(id);
      const d = S.daily;
      d.msg = d.msg || {}; d.msgCount = d.msgCount || 0;
      const pend = UZ.Media.pendingFrom(id), resp = tone === 'responder';
      if (resp && !pend) return { ok: false, msg: 'Não tem mensagem pendente.' };
      // responder de novo no mesmo dia continua a conversa, sem render de novo
      if (resp && d.msg[id]) {
        const ex = UZ.Media.replyTo(id, pend, i, 0); pend.msg.answered = true;
        UZ.Media.zap(id, ex.me, true); UZ.Media.zap(id, ex.reply, false);
        return { ok: true, gain: 0, segue: true, reply: ex.reply };
      }
      if (d.msg[id]) return { ok: false, msg: `Vocês já conversaram hoje. Amanhã tem mais assunto com ${c.nome}.` };
      if (d.msgCount >= UZ.CFG.ENERGY.freeLimits.mensagens) return { ok: false, msg: 'Chega de celular por hoje. Amanhã você responde o resto.' };
      if (tone === 'flerte') return Rel.flirt(id);
      const lv = Rel.level(id);
      let gain;
      // artista grande nem sempre responde quem está começando
      const muda = pend && !resp ? 'Mudando de assunto... ' : ''; // deixou a pergunta da pessoa no ar
      if (!resp && U.chance(Rel.ignora(id))) {
        d.msg[id] = true; d.msgCount++;
        UZ.Media.zap(id, muda + UZ.Media.convo(id, tone, 0).me, true, false, { visto: 1 });
        return { ok: true, gain: 0, ignorou: true };
      }
      if (lv >= 0) gain = R().msgGain * (resp ? 1.25 : Rel.match(c, tone)) * (lv >= 4 ? 0.6 : 1);
      else gain = tone === 'apoio' ? 0.05 : -0.1;
      d.msg[id] = true; d.msgCount++;
      const ex = resp ? UZ.Media.replyTo(id, pend, i, gain) : UZ.Media.convo(id, tone, gain);
      if (pend) pend.msg.answered = true;
      UZ.Media.zap(id, muda + ex.me, true);
      UZ.Media.zap(id, ex.reply, false);
      if (gain) Rel.change(id, gain, null, { silent: gain > 0 });
      Rel.touch(id);
      return { ok: true, gain, reply: ex.reply };
    },

    // ---------- rolês com companhia ----------
    /** chance de alguém topar um rolê com você */
    inviteChance(id, ev) {
      const c = UZ.Chars.get(id), r = Rel.get(id) || {}, lv = Rel.level(id);
      if (lv < 0) return 0.03;
      let ch = [0.12, 0.3, 0.48, 0.62, 0.76, 0.88][Math.max(0, Math.min(5, lv))];
      if (r.dating) ch += 0.12;
      const parent = c.role === 'familia' && (c.sub === 'mãe' || c.sub === 'pai');
      if (parent && ev.kind !== 'encontro') ch -= 0.45;
      if (ev.price >= 60 && c.traits) ch -= (1 - c.traits.generosity) * 0.15;
      if (ev.kind === 'batalha' && !c.battleFriend && !c.art) ch -= 0.2;
      if (c.art && ev.kind === 'encontro') ch += 0.1;
      if (c.traits) ch += (c.traits.loyalty - 0.5) * 0.15;
      return U.clamp(ch, 0.03, 0.95);
    },
    /** convida alguém para um rolê da cidade; resposta vem no Zap na hora */
    inviteTo(id, ev) {
      const S = UZ.S(), c = UZ.Chars.get(id), C = UZ.DATA.conv;
      S.daily.invited = S.daily.invited || {};
      if (S.daily.invited[id]) return { ok: false, msg: `Você já chamou ${c.nome} pra um rolê hoje.` };
      S.daily.invited[id] = true;
      const cx = UZ.Media.ctx(c, { e: ev.nome, v: UZ.World.poi(ev.poi).nome, nv: U.noNa(UZ.World.poi(ev.poi).nome), d: U.fala(ev.day) });
      UZ.Media.zap(id, U.tpl(C.inviteMe, cx), true);
      const performer = (ev.artists || []).includes(id);
      if (U.chance(Rel.ignora(id) * 0.8)) { const th = S.zap[id]; th[th.length - 1].visto = 1; return { ok: true, yes: false, ignorou: true, text: '', nome: c.nome }; }
      const yes = performer || U.chance(Rel.inviteChance(id, ev));
      const parent = c.role === 'familia' && (c.sub === 'mãe' || c.sub === 'pai');
      const ans = performer ? U.pick(C.yesPerformer) : yes ? U.pick(C.yes) : Rel.level(id) < 0 ? U.pick(C.noCold) : parent ? U.pick(C.noParent) : U.tpl(U.pick(C.no.filter((x) => UZ.Media.vale(x[1], c, { hoje: ev.day === S.time.day, pago: ev.price > 0 })))[0], cx);
      UZ.Media.zap(id, UZ.Media.flavor(c, ans, yes ? 'q' : 'n', yes), false);
      Rel.touch(id);
      return { ok: true, yes, performer, text: ans, nome: c.nome };
    },
    /** NPC te convidou: aceitar marca na agenda; recusar responde no Zap */
    answerInvite(id, accept) {
      const S = UZ.S(), c = UZ.Chars.get(id), C = UZ.DATA.conv;
      const msg = (S.zap[id] || []).slice().reverse().find((m) => m.inv && m.inv.st === 'pendente');
      if (!msg) return { ok: false, msg: 'Esse convite não está mais de pé.' };
      const ev = S.cityEvents.find((e) => e.id === msg.inv.ev);
      if (!ev || ev.day < S.time.day) { msg.inv.st = 'expirado'; return { ok: false, msg: 'O rolê já passou.' }; }
      if (!accept) {
        msg.inv.st = 'recusado';
        UZ.Media.zap(id, U.pick(C.declineMe), true);
        UZ.Media.zap(id, U.pick(C.declineNpc[UZ.Media.mood(id, 0)]), false);
        Rel.touch(id);
        if (c.traits && c.traits.jealousy > 0.7 && U.chance(0.3)) Rel.change(id, -0.15, 'Recusou o convite');
        return { ok: true, msg: `Você recusou o convite de ${c.nome}.` };
      }
      let r;
      if (ev.kind === 'batalha') {
        r = UZ.Career.enterBattle(ev.id);
        if (!r.ok) return r;
        const e = S.cal.find((x) => x.ref === ev.id && x.status === 'pendente');
        if (e) e.data.with = [id];
      } else {
        r = UZ.World.scheduleRole(ev.id, [id]);
        if (!r.ok) return r;
      }
      msg.inv.st = 'aceito';
      UZ.Media.zap(id, U.pick(C.acceptMe), true);
      UZ.Media.zap(id, UZ.Media.flavor(c, U.pick(C.acceptNpc), 'q', true), false);
      Rel.touch(id);
      return { ok: true, msg: `Combinado: ${ev.nome} com ${c.nome}, ${U.fmtDate(ev.day, { short: true })}. Está na sua agenda.` };
    },
    pendingInvite(id) {
      const S = UZ.S();
      const msg = (S.zap[id] || []).slice().reverse().find((m) => m.inv && m.inv.st === 'pendente');
      if (!msg) return null;
      const ev = S.cityEvents.find((e) => e.id === msg.inv.ev);
      if (!ev || ev.day < S.time.day) { msg.inv.st = 'expirado'; return null; }
      return { msg, ev };
    },
    /** chamar alguém para a sua casa: a pessoa pode recusar (não gasta energia); se vier, vale como visita */
    chamarCasa(id) {
      const S = UZ.S(), c = UZ.Chars.get(id), d = S.daily, F = UZ.DATA.conv.casa;
      if (Rel.seenToday(id)) return { ok: false, msg: `Você e ${c.nome} já se viram hoje.` };
      if ((d.casa || {})[id]) return { ok: false, msg: `${c.nome} já respondeu hoje. Tenta amanhã.` };
      if (!UZ.Time.hasEnergy(UZ.CFG.ENERGY.cost.visitar)) return { ok: false, msg: 'Sem energia.' };
      d.casa = Object.assign({}, d.casa, { [id]: true });
      const mora = c.role === 'familia' && S.player.homeId === 'h_familia', lv = Rel.level(id);
      UZ.Media.zap(id, U.pick(mora ? F.meMora : F.me), true); Rel.touch(id);
      if (!mora && U.chance(Rel.ignora(id) * 0.8)) { const th = S.zap[id]; th[th.length - 1].visto = 1; return { ok: true, veio: false, ignorou: true, text: '' }; }
      const veio = U.chance(mora ? 0.95 : Rel.inviteChance(id, { kind: 'encontro', price: 0 })), text = U.pick(mora ? (veio ? F.simMora : F.naoMora) : veio ? F.sim : lv < 0 ? F.frio : F.nao);
      UZ.Media.zap(id, text, false); UZ.Media.zapRead(id);
      if (!veio) return { ok: true, veio: false, text };
      UZ.Time.spend(UZ.CFG.ENERGY.cost.visitar, `${c.nome} em casa`);
      return Object.assign(Rel.tempoJunto(id, `${c.nome} em casa`), { veio: true, text });
    },
    visit(id) {
      if (!Rel.canVisit(id)) return { ok: false, msg: 'Visitas só a partir de 2 corações.' };
      return Rel.tempoJunto(id, 'Visita a ' + UZ.Chars.get(id).nome);
    },
    /** uma tarde com a pessoa, na casa dela ou na sua */
    tempoJunto(id, fonte) {
      const S = UZ.S(), c = UZ.Chars.get(id);
      const r = Rel.get(id);
      Rel.markSeen(id);
      const fam = c.role === 'familia';
      let gain = R().visitGain * (fam ? 0.8 : 1) * (S.time.day - r.last > 20 ? 1.3 : 1);
      Rel.change(id, gain, 'Visita');
      UZ.Attr.change('well', fam ? U.rf(3, 5) : U.rf(2, 4), fonte);
      let extra = '';
      if (fam && S.player.money < 200 && U.chance(0.5)) {
        const v = U.ri(80, 250);
        UZ.Econ.tx(v, 'familia', `${c.nome} ajudou com uma grana`);
        extra = ` ${c.nome} te deu ${U.money(v)} "pra ajudar".`;
      }
      if (c.battleFriend && U.chance(0.5)) { UZ.Attr.change('skill', 0.4, 'Treino de freestyle'); extra += ' Rolou um treino de freestyle.'; }
      return { ok: true, msg: `Você passou um tempo com ${c.nome}.${extra}` };
    },
    askOut(id) {
      const S = UZ.S(), c = UZ.Chars.get(id), r = Rel.get(id), p = S.player;
      if (!Rel.canAskOut(id)) return { ok: false, msg: `Pedido de namoro exige ${R().datingMin} corações, clima entre vocês, ${R().paqueraDias} dias de paquera e ninguém comprometido.` };
      let chance = 0.35 + (r.aff - R().datingMin) * 0.25 + (c.traits.loyalty - 0.5) * 0.2 + (Rel.attraction(id) - 0.45) * 0.5 + Math.min(5, Rel.clima(id)) * 0.05;
      if (c.values === 'consciente' && p.persona.polemico > 40) chance -= 0.2;
      if (c.values === 'comercial' && p.attrs.life > 40) chance += 0.1;
      if (p.money < 0) chance -= 0.1;
      chance = U.clamp(chance + U.rf(-0.1, 0.25), 0.15, 0.92);
      if (U.chance(chance)) {
        r.dating = true; r.since = S.time.day;
        UZ.Attr.change('well', 9, 'Namoro começou');
        UZ.Media.post({ author: 'player', text: `Oficial ❤ com ${c.nome}.`, kind: 'vida' });
        UZ.Media.zap(id, 'SIM!! ❤', false);
        S.stats.namoros = (S.stats.namoros || 0) + 1;
        return { ok: true, accepted: true, msg: `${c.nome} aceitou! Vocês estão namorando.` };
      }
      Rel.change(id, -0.6, 'Pedido recusado');
      r.flags = r.flags || {}; r.flags.clima = Math.max(0, (r.flags.clima || 0) - 1);
      UZ.Attr.change('well', -5, 'Pedido recusado');
      UZ.Media.zap(id, U.pick(['Gosto muito de você, mas não quero namorar agora.', 'Acho melhor a gente continuar assim...', 'Não tô pronta(o) pra isso.']), false);
      return { ok: true, accepted: false, msg: `${c.nome} recusou o pedido. Pode tentar de novo no futuro.` };
    },
    breakUp(id, why) {
      const r = Rel.get(id); if (!r || !r.dating) return;
      r.dating = false; r.ex = true;
      Rel.change(id, -1.8, why || 'Término', { hostile: r.aff < 2.5 });
      UZ.Attr.change('well', -7, 'Término');
      UZ.Media.note('zap', `Fim do namoro com ${UZ.Chars.name(id)}.`, { char: id, tone: 'bad', imp: true });
    },
    apologize(id) {
      const S = UZ.S(), c = UZ.Chars.get(id), r = Rel.get(id);
      if (!r) return { ok: false };
      if (r.flags.apol && S.time.day - r.flags.apol < 7) return { ok: false, msg: 'Você já tentou se desculpar esta semana.' };
      r.flags.apol = S.time.day;
      const grudge = r.mem.filter((m) => m.v < 0 && S.time.day - m.d < 60).length;
      const chance = U.clamp(0.55 + c.traits.loyalty * 0.25 - c.traits.temper * 0.3 - grudge * 0.08, 0.1, 0.9);
      if (U.chance(chance)) {
        Rel.change(id, 1.1, 'Aceitou desculpas', { contact: true });
        UZ.Attr.change('well', 3, 'Paz feita');
        UZ.Media.zap(id, U.pick(['Tá certo. Página virada.', 'Valeu por falar. Tamo de boa.', 'Demorou, mas aceito.']), false);
        return { ok: true, msg: `${c.nome} aceitou suas desculpas.` };
      }
      UZ.Media.zap(id, U.pick(['Agora não.', 'Desculpa não resolve tudo.', 'Visualizado.']), false);
      return { ok: true, msg: `${c.nome} não quis papo.` };
    },
    provoke(id) {
      const c = UZ.Chars.get(id);
      Rel.change(id, -1.2, 'Provocação', { hostile: true });
      UZ.Attr.persona('polemico', 3);
      UZ.Attr.change('buzz', 1.2, 'Provocação');
      if (c.art) UZ.Attr.change('resp', U.chance(0.5) ? 0.6 : -0.8, 'Provocação pública');
      UZ.Media.post({ author: 'player', text: `Tem gente que fala muito e entrega pouco. Né, ${c.nome}?`, kind: 'indireta', target: id });
      return { ok: true, msg: `Você provocou ${c.nome} publicamente.` };
    },
    askMoney(id) {
      const S = UZ.S(), c = UZ.Chars.get(id), r = Rel.get(id);
      if (c.role !== 'familia' && Rel.level(id) < 4) return { ok: false, msg: 'Fora da família, só com 4 corações.' };
      if (r.flags.loan && S.time.day - r.flags.loan < UZ.CFG.ECON.familyLoanCooldown) return { ok: false, msg: `${c.nome} já te ajudou recentemente.` };
      if (Rel.level(id) < 3) return { ok: false, msg: 'Vocês não estão próximos o suficiente.' };
      r.flags.loan = S.time.day;
      const v = Math.round(U.rf(300, 1400) * (0.5 + c.traits.generosity));
      UZ.Econ.tx(v, 'familia', `Ajuda de ${c.nome}`);
      Rel.change(id, c.traits.generosity > 0.6 ? -0.1 : -0.45, 'Pediu dinheiro');
      UZ.Media.zap(id, U.pick([`Mandei ${U.money(v)}. Se cuida.`, `Tá aí ${U.money(v)}. Mas vê se organiza isso, hein.`, `Pix de ${U.money(v)} feito. Juízo.`]), false);
      return { ok: true, msg: `${c.nome} te ajudou com ${U.money(v)}.` };
    },

    // ---------- tick diário ----------
    tick(day) {
      const S = UZ.S();
      Rel.contacts().forEach(({ id, c, r }) => {
        const lv = Rel.level(id);
        if (r.aff > 0 && c.role !== 'contato') {
          const grace = r.dating ? R().partnerNeglectGrace : R().neglectGrace[Math.max(1, Math.min(5, lv))] || 40;
          const since = day - r.last;
          if (since > grace) {
            const before = r.aff;
            r.aff = Math.max(0, r.aff - R().neglectRate * (r.dating ? 2.2 : lv >= 4 ? R().neglectPerto : 1) * (c.role === 'familia' ? 0.5 : 1));
            if (Math.floor(before) !== Math.floor(r.aff)) {
              UZ.Media.note('zap', `${c.nome} está se afastando (${Rel.label(Rel.level(id))}).`, { char: id, tone: 'bad' });
              if (r.dating && Rel.level(id) < 3) UZ.Events.trigger('parceiro_negligenciado', { npc: id });
              else if (lv >= 3) UZ.Events.trigger('amigo_negligenciado', { npc: id });
            }
            if (r.aff === 0 && before > 0 && r.maxAff >= 3 && c.role !== 'familia' && U.chance(R().hostileFlipChance)) {
              UZ.Events.trigger('ex_amigo_critica', { npc: id });
            }
          }
        } else if (r.aff < 0 && r.aff > -3 && day - r.last > 60) {
          r.aff = Math.min(0, r.aff + 0.004); // desavenças pequenas esfriam com o tempo
        }
      });
      // iniciativa dos NPCs (não esperam passivamente)
      if (U.chance(0.55)) Rel.npcInitiative(day);
      UZ.Mob.tick(day);
    },
    npcInitiative(day) {
      const list = Rel.contacts().filter((x) => x.c.role !== 'contato');
      const x = U.pickW(list, (x) => (x.lv >= 3 ? 3 : x.lv <= -1 ? 2 + -x.lv : 0.5));
      if (!x) return;
      const { id, c, lv, r } = x;
      if (lv <= -1) {
        // o nível da inimizade decide o tipo de ataque; o temperamento decide se ele age
        if (U.chance(0.12 + (c.traits ? c.traits.temper : 0.5) * 0.22)) {
          const lvl = Math.min(5, -lv);
          if (!UZ.Events.trigger('rival_lv' + lvl, { npc: id }) && lvl > 1) UZ.Events.trigger('rival_lv' + (lvl - 1), { npc: id });
        }
      } else if (lv >= 2) {
        const S = UZ.S(), p = S.player;
        if (Rel.pendingInvite(id)) return;
        const parent = c.role === 'familia' && (c.sub === 'mãe' || c.sub === 'pai');
        const kinds = [['oi', 2]], mora = parent && p.homeId === 'h_familia';
        if (parent) kinds.push(['familia', 4]);
        if (mora) kinds.push(['mora', 3]);
        if (c.role === 'familia' && !parent) kinds.push(['irmao', 3]);
        if (parent && p.money < 0) kinds.push(['conselho', 3]);
        if (r.dating) kinds.push(['amor', 5]);
        if (!r.dating && !Rel.partner() && Rel.isRomantic(id) && lv >= 3 && ((r.flags && r.flags.clima) || 0) >= 1) kinds.push(['flerte', 1 + Rel.attraction(id) * 3]);
        if (c.art || c.pro) kinds.push(['musica', 3]);
        if (!parent && (c.art || c.role === 'amigo' || c.role === 'pessoa')) kinds.push(['fofoca', 1.2]);
        if (p.last && p.last.show != null && day - p.last.show <= 2) kinds.push(['show', 3]);
        if (!parent) kinds.push(['convite', r.dating ? 3 : 2.5]);
        const k = U.pickW(kinds, (x) => x[1])[0];
        if (k === 'convite') {
          const want = c.battleFriend ? ['batalha', 'festa', 'show'] : c.art ? ['show', 'festa', 'encontro', 'festival'] : ['festa', 'show', 'festival'];
          const evs = UZ.World.upcomingEvents(6).filter((e) => e.day > day && !e.own && want.includes(e.kind) && (e.kind !== 'batalha' || (e.tier || 0) === 0) && !S.cal.some((x) => x.ref === e.id && x.status === 'pendente'));
          const ev = U.pick(evs);
          if (ev) {
            const cx = UZ.Media.ctx(c, { e: ev.nome, v: UZ.World.poi(ev.poi).nome, nv: U.noNa(UZ.World.poi(ev.poi).nome), d: U.fala(ev.day) });
            const text = UZ.Media.flavor(c, U.tpl(UZ.DATA.conv.inviteNpc[ev.kind], cx), 'q');
            UZ.Media.zap(id, text, false, true, { k: 'convite', inv: { ev: ev.id, st: 'pendente' } });
            return;
          }
        }
        const kk = k === 'convite' ? 'oi' : k;
        UZ.Media.zap(id, UZ.Media.zapLine(kk, c), false, true, { k: kk });
      }
    },
  };

  // ======================= MOBs =======================
  const Mob = {
    mine() { const p = UZ.S().player; return p.mobId ? UZ.S().orgs[p.mobId] : null; },
    all() { return Object.values(UZ.S().orgs).filter((o) => o.type === 'mob' && !o.disbanded); },
    members(m) { return (m.members || []).map((id) => UZ.S().chars[id]).filter(Boolean); },
    fansOf(m) { return U.sum(Mob.members(m), (c) => (c.art ? c.art.fans : 0)) + (UZ.S().player.mobId === m.id ? UZ.S().player.fans : 0); },

    requestJoin(mobId) {
      const S = UZ.S(), p = S.player, m = S.orgs[mobId];
      if (p.mobId) return { ok: false, msg: 'Você já faz parte de uma MOB. Saia antes.' };
      const chk = UZ.Attr.meets({ pop: m.req.pop, resp: m.req.resp });
      if (!chk.ok) return { ok: false, msg: 'A MOB exige: ' + UZ.Attr.reqText(m.req) };
      if (S.daily.mobReq) return { ok: false, msg: 'Você já mandou um pedido hoje.' };
      S.daily.mobReq = true;
      UZ.Time.after(U.ri(1, 3), 'mobJoinReply', { mobId });
      if (m.leader) UZ.Rel.ensure(m.leader, 0);
      return { ok: true, msg: `Pedido enviado ao(à) líder ${m.leader ? UZ.Chars.name(m.leader) : 'da MOB'}. Aguarde resposta no Zap.` };
    },
    joinReply({ mobId }) {
      const S = UZ.S(), p = S.player, m = S.orgs[mobId];
      if (!m || p.mobId) return;
      const lv = m.leader ? Rel.level(m.leader) : 0;
      let chance = 0.45 + lv * 0.12 + (p.attrs.resp - m.req.resp) / 100 + (m.vibe === 'comercial' ? (p.attrs.pop - m.req.pop) / 80 : 0);
      if (lv <= -1) chance = 0.02;
      const ok = U.chance(U.clamp(chance, 0.05, 0.95));
      if (m.leader) UZ.Media.zap(m.leader, ok ? `Bem-vindo(a) à ${m.nome}! Sexta tem reunião no galpão.` : `Ainda não é a hora pra ${m.nome}. Continua no corre.`, false);
      if (ok) Mob.join(mobId);
      else UZ.Media.note('carreira', `${m.nome} recusou seu pedido.`, { tone: 'bad' });
    },
    join(mobId) {
      const S = UZ.S(), p = S.player, m = S.orgs[mobId];
      p.mobId = mobId; m.playerJoined = S.time.day;
      UZ.Attr.change('resp', 2 + m.rep / 25, 'Entrou na ' + m.nome);
      UZ.Attr.change('fans', Math.round(Math.min(Mob.fansOf(m) * 0.003, p.fans * 0.15 + 150)), 'Divulgação da MOB');
      Mob.members(m).forEach((c) => Rel.ensure(c.id, 0.8, { silent: true }));
      UZ.Media.news('mob', `${p.artName} é o novo nome da ${m.nome}`, `O coletivo ${m.nome} anunciou ${p.artName} como integrante.`);
      UZ.Media.note('carreira', `Você agora é da ${m.nome}.`, { tone: 'good', imp: true });
      S.stats.mobs = (S.stats.mobs || 0) + 1;
    },
    leave() {
      const S = UZ.S(), p = S.player, m = Mob.mine();
      if (!m) return { ok: false };
      if (m.owner === 'player') return { ok: false, msg: 'Você fundou essa MOB. Use "Encerrar MOB".' };
      p.mobId = null;
      if (m.leader) Rel.change(m.leader, -1.2, 'Saiu da MOB', { hostile: true });
      UZ.Attr.change('resp', -1, 'Saiu da MOB');
      UZ.Media.news('mob', `${p.artName} deixa a ${m.nome}`, 'A saída pegou parte do público de surpresa.');
      return { ok: true, msg: `Você saiu da ${m.nome}.` };
    },
    create(nome, vibe) {
      const S = UZ.S(), p = S.player, B = UZ.CFG.BIZ.mob;
      if (p.mobId) return { ok: false, msg: 'Saia da sua MOB atual primeiro.' };
      const chk = UZ.Attr.meets(B.req);
      if (!chk.ok) return { ok: false, msg: 'Para fundar uma MOB: ' + UZ.Attr.reqText(B.req) };
      if (!UZ.Econ.canAfford(B.cost)) return { ok: false, msg: 'Custo de fundação (identidade, ensaio, festa de lançamento): ' + U.money(B.cost) };
      nome = (nome || '').trim().slice(0, 28);
      if (nome.length < 3) return { ok: false, msg: 'Dê um nome com pelo menos 3 letras.' };
      UZ.Econ.tx(-B.cost, 'negocios', 'Fundação da MOB ' + nome);
      const id = U.uid('mb');
      S.orgs[id] = { id, type: 'mob', nome, zone: p.zone, vibe: vibe || 'rua', req: { pop: 0, resp: 0 }, desc: 'MOB fundada por ' + p.artName, members: [], leader: 'player', owner: 'player', rep: 25, founded: S.time.day };
      p.mobId = id;
      UZ.Attr.change('resp', 1.5, 'Fundou uma MOB');
      UZ.Media.news('mob', `${p.artName} funda a MOB ${nome}`, 'Novo coletivo na área. Quem vai colar?');
      S.stats.mobFounded = true;
      return { ok: true, msg: `A ${nome} nasceu. Convide integrantes pelo Zap ou pela aba MOB.` };
    },
    invite(charId) {
      const S = UZ.S(), p = S.player, m = Mob.mine(), c = S.chars[charId];
      if (!m || m.owner !== 'player') return { ok: false, msg: 'Você não lidera uma MOB.' };
      if (m.members.includes(charId)) return { ok: false, msg: 'Já faz parte.' };
      if (Rel.level(charId) < 2) return { ok: false, msg: 'Precisa de pelo menos 2 corações.' };
      if (S.daily['mobinv_' + charId]) return { ok: false, msg: 'Já convidou hoje.' };
      S.daily['mobinv_' + charId] = true;
      const theirPop = c.art ? UZ.Chars.artistPop(c) : 10;
      let chance = 0.35 + Rel.level(charId) * 0.1 + (p.attrs.pop - theirPop) / 60 + (m.rep - 40) / 100;
      if (c.art && c.art.mobId) chance -= 0.35;
      chance = U.clamp(chance, 0.05, 0.92);
      if (U.chance(chance)) {
        if (c.art && c.art.mobId) { const old = S.orgs[c.art.mobId]; if (old) old.members = old.members.filter((x) => x !== charId); }
        if (c.art) c.art.mobId = m.id;
        m.members.push(charId);
        Rel.change(charId, 0.3, 'Entrou na sua MOB');
        UZ.Media.zap(charId, `Tô dentro da ${m.nome}! Bora fazer barulho.`, false);
        if (c.art) UZ.Media.news('mob', `${c.nome} fecha com a ${m.nome}`, `O coletivo de ${p.artName} ganha reforço.`);
        return { ok: true, msg: `${c.nome} entrou na ${m.nome}!` };
      }
      UZ.Media.zap(charId, U.pick(['Agora não dá, mas valeu pelo convite.', 'Tô focado(a) no meu solo.', 'Vou pensar com carinho.']), false);
      return { ok: true, msg: `${c.nome} não aceitou agora.` };
    },
    kick(charId) {
      const S = UZ.S(), m = Mob.mine(), c = S.chars[charId];
      if (!m || m.owner !== 'player') return { ok: false };
      m.members = m.members.filter((x) => x !== charId);
      if (c.art) c.art.mobId = null;
      Rel.change(charId, -2.2, 'Expulso(a) da MOB', { hostile: true });
      UZ.Media.news('mob', `${c.nome} está fora da ${m.nome}`, 'Clima tenso nos bastidores.');
      return { ok: true, msg: `${c.nome} saiu da MOB.` };
    },
    disband() {
      const S = UZ.S(), m = Mob.mine();
      if (!m || m.owner !== 'player') return { ok: false };
      Mob.members(m).forEach((c) => { if (c.art) c.art.mobId = null; Rel.change(c.id, -0.8, 'MOB encerrada'); });
      m.disbanded = true; m.members = []; S.player.mobId = null;
      UZ.Media.news('mob', `Fim da ${m.nome}`, `${S.player.artName} encerrou o coletivo.`);
      return { ok: true, msg: 'MOB encerrada.' };
    },
    tick(day) {
      const S = UZ.S(), p = S.player, m = Mob.mine();
      if (!m || U.dom(day) !== 1) return;
      // benefício mensal: divulgação cruzada
      const cross = Math.round(Math.min(Mob.fansOf(m) * 0.0015, p.fans * 0.012 + 80));
      if (cross > 0) UZ.Attr.change('fans', cross, 'Divulgação cruzada da MOB');
      if (m.owner === 'player') {
        // reputação acompanha o desempenho dos integrantes
        m.rep = U.clamp(m.rep * 0.9 + (p.attrs.resp * 0.6 + U.avg(Mob.members(m).filter((c) => c.art), (c) => c.art.resp) * 0.4) * 0.1, 0, 100);
        // ego e tensões
        Mob.members(m).forEach((c) => {
          if (c.art && c.art.fans > p.fans * 1.6 && U.chance(0.25)) UZ.Events.trigger('mob_ego', { npc: c.id });
          else if (Rel.level(c.id) <= 0 && U.chance(0.3)) UZ.Events.trigger('mob_membro_sai', { npc: c.id });
        });
      } else if (m.leader && Rel.level(m.leader) < 0 && U.chance(0.3)) {
        UZ.Events.trigger('mob_expulsao', { npc: m.leader });
      }
    },
  };

  UZ.Rel = Rel;
  UZ.Mob = Mob;
})(typeof window !== 'undefined' ? window : globalThis);
