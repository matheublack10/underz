/* UNDERZ — ATTRIBUTE MANAGER
 * Cinco atributos primários + Influência derivada.
 *  - Popularidade: derivada da audiência acumulada (seguidores, escala log) + buzz
 *    temporário. Isso dá inércia natural: uma polêmica tira seguidores em %,
 *    mas não apaga a base consolidada.
 *  - Respeito: armazenado direto; volátil; ganhos decrescentes; perdas maiores
 *    para quem tem mais a perder.
 *  - Habilidade: armazenada; ganhos decrescentes; não cai sozinha.
 *  - Life Style: derivado do patrimônio (roupas com ganho decrescente por
 *    categoria e desgaste de moda, residência, veículos, marca própria).
 *  - Bem-estar: armazenado; desliza diariamente para uma linha de base
 *    calculada a partir das condições de vida (relações, casa, dinheiro,
 *    trabalho, cansaço, inimizades) e recebe impactos diretos de eventos.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;
  const C = () => UZ.CFG;

  const LABELS = { pop: 'Popularidade', resp: 'Respeito', skill: 'Habilidade', life: 'Life Style', well: 'Bem-estar', inf: 'Influência' };

  const Attr = {
    LABELS,

    popFromFans(fans, buzz = 0) {
      const A = C().ATTR;
      const base = A.popPerDecade * Math.log10(Math.max(1, fans) / A.popFansZero);
      return U.clamp(base + buzz * A.buzzWeight, 0, 100);
    },

    influence(a) {
      const w = C().ATTR.influenceWeights;
      return U.clamp(w.pop * a.pop + w.resp * a.resp + w.skill * a.skill + w.life * a.life + w.well * a.well, 0, 100);
    },

    // ---------- Life Style derivado ----------
    wardrobeScore(p, day) {
      const L = C().LIFE;
      const byCat = {};
      (p.wardrobe || []).forEach((w) => {
        const it = UZ.DATA.clothes.find((c) => c.id === w.itemId);
        if (!it) return;
        const age = day - w.day;
        const fresh = Math.max(L.freshnessFloor, 1 - age / L.freshnessDays);
        (byCat[it.cat] = byCat[it.cat] || []).push(it.ls * fresh);
      });
      let raw = 0;
      Object.values(byCat).forEach((vals) => {
        vals.sort((a, b) => b - a);
        vals.forEach((v, i) => { raw += v * (L.wardrobeWeights[i] || 0.02); });
      });
      return L.wardrobeCap * (1 - Math.exp(-raw / 30));
    },
    homeScore(p) {
      const h = UZ.Econ.home();
      return Math.min(C().LIFE.homeCap, h ? h.ls : 0) + Math.min(4, Math.max(0, (p.ownedHomes || []).length - 1) * 2);
    },
    vehicleScore(p) {
      const vals = (p.vehicles || []).map((v) => (UZ.DATA.vehicles.find((x) => x.id === v.id) || { ls: 0 }).ls).sort((a, b) => b - a);
      return Math.min(C().LIFE.vehicleCap, (vals[0] || 0) + (vals[1] || 0) * 0.2 + (vals[2] || 0) * 0.08);
    },
    lifeParts(p, day) {
      return {
        roupas: Attr.wardrobeScore(p, day),
        casa: Attr.homeScore(p),
        veiculos: Attr.vehicleScore(p),
        marca: p.brand ? Math.min(6, (p.brand.rep || 0) / 12) : 0,
        extra: p.lifeExtra || 0,
      };
    },

    // saturação de mercado: quanto maior a base, mais difícil crescer na mesma proporção
    fanSat(fans, npc) { const A = C().ATTR; return Math.pow(1 + fans / (npc ? A.npcFanSatScale : A.fanSatScale), -(npc ? A.npcFanSatExp : A.fanSatExp)) * Math.max(0.02, 1 - fans / A.marketCap); },

    // ---------- recálculo central ----------
    recalc() {
      const S = UZ.S(), p = S.player;
      const a = p.attrs;
      a.pop = Attr.popFromFans(p.fans, p.buzz);
      const lp = Attr.lifeParts(p, S.time.day);
      a.life = U.clamp(lp.roupas + lp.casa + lp.veiculos + lp.marca + lp.extra, 0, 100);
      a.resp = U.clamp(a.resp, 0, 100);
      a.skill = U.clamp(a.skill, 0, 100);
      a.well = U.clamp(a.well, 0, 100);
      a.inf = Attr.influence(a);
      p.fansMax = Math.max(p.fansMax || 0, p.fans);
      UZ.bus.emit('attrs', a);
      return a;
    },

    // registra deltas do dia (para feedback visual)
    _log(key, d, src) {
      if (!d || Math.abs(d) < 0.01) return;
      const S = UZ.S();
      (S.daily.deltas = S.daily.deltas || []).push({ k: key, d, src: src || '' });
      UZ.bus.emit('delta', { k: key, d, src });
    },

    /** Altera um atributo do jogador. Retorna a variação efetiva.
     * key: pop | resp | skill | well | fans | buzz
     */
    change(key, d, src) {
      if (!d) return 0;
      const S = UZ.S(), p = S.player, a = p.attrs, A = C().ATTR;
      let eff = d;
      if (key === 'resp') {
        if (d > 0) eff = d * Math.max(0.12, 1 - a.resp / A.respGainDamp);
        else eff = d * A.respLossScale(a.resp) * (p.persona.reservado > 30 ? 0.85 : 1);
        a.resp = U.clamp(a.resp + eff, 0, 100);
      } else if (key === 'skill') {
        if (d > 0) {
          // retornos decrescentes: nível atual + saturação de aprendizado recente
          p.learn = p.learn || 0;
          eff = d * Math.pow(Math.max(0.03, 1 - a.skill / A.skillCap), A.skillExp) / (1 + p.learn / A.learnSat);
          p.learn += d;
        }
        a.skill = U.clamp(a.skill + eff, 0, 100);
      } else if (key === 'well') {
        // alegrias rendem menos quando você já está bem acima da sua linha de base
        if (d > 0) {
          if (S.daily.wellBase == null) S.daily.wellBase = Attr.wellBaseline().total;
          eff = d * Math.max(A.wellGainFloor, 1 - Math.max(0, a.well - S.daily.wellBase) / A.wellGainRange);
        }
        a.well = U.clamp(a.well + eff, 0, 100);
      } else if (key === 'buzz') {
        p.buzz = U.clamp((p.buzz || 0) + d, -A.buzzMax, A.buzzMax);
      } else if (key === 'fans') {
        eff = d > 0 ? d * Attr.fanSat(p.fans) : Math.max(-p.fans + 50, d);
        p.fans = Math.max(50, p.fans + eff);
      } else if (key === 'pop') {
        // popularidade: metade vira buzz (efêmero), metade vira audiência (convertida pela escala log)
        const before = a.pop;
        const damp = d > 0 ? Math.max(0.25, 1 - before / 125) : 0.6; // inércia: quedas são amortecidas
        const dd = d * damp;
        p.buzz = U.clamp((p.buzz || 0) + (dd * 0.5) / A.buzzWeight, -A.buzzMax, A.buzzMax);
        // a parte que vira audiência é limitada: exposição pontual não multiplica uma base grande
        const mult = Math.pow(10, (dd * 0.5) / A.popPerDecade);
        let df = p.fans * (mult - 1);
        if (df > 0) df = Math.min(df * Attr.fanSat(p.fans), 400 + Math.sqrt(p.fans) * 8);
        p.fans = Math.max(50, p.fans + df);
        S.stats.fansPop = (S.stats.fansPop || 0) + df;
        Attr.recalc();
        eff = a.pop - before;
        Attr._log('pop', eff, src);
        return eff;
      }
      Attr.recalc();
      Attr._log(key, eff, src);
      return eff;
    },

    // aplica um pacote de efeitos { resp:+2, pop:-1, well:+3, skill:.., fans:.., buzz:.. }
    apply(fx, src) {
      if (!fx) return;
      ['pop', 'resp', 'skill', 'well', 'fans', 'buzz'].forEach((k) => { if (fx[k]) Attr.change(k, fx[k], src); });
    },

    // requisitos { pop, resp, skill, life, well, inf, money, fans }
    meets(req) {
      const S = UZ.S(), p = S.player, a = p.attrs;
      const missing = [];
      if (!req) return { ok: true, missing };
      for (const k of Object.keys(req)) {
        const need = req[k];
        if (need == null) continue;
        let have;
        if (k === 'money') have = p.money;
        else if (k === 'fans') have = p.fans;
        else if (a[k] != null) have = a[k];
        else continue;
        if (have < need) missing.push({ k, need, have });
      }
      return { ok: missing.length === 0, missing };
    },
    reqText(req) {
      return Object.keys(req || {}).filter((k) => req[k]).map((k) => `${LABELS[k] || k} ${k === 'money' ? U.money(req[k]) : req[k]}`).join(' · ');
    },

    // ---------- persona (imagem percebida emergente) ----------
    persona(key, d) {
      const p = UZ.S().player;
      if (!p.persona[key] && p.persona[key] !== 0) return;
      p.persona[key] = U.clamp(p.persona[key] + d, 0, 100);
    },
    topPersona(n = 2) {
      const p = UZ.S().player;
      return Object.keys(p.persona).map((k) => ({ k, v: p.persona[k] })).filter((x) => x.v >= 12).sort((a, b) => b.v - a.v).slice(0, n);
    },
    personaText() {
      const t = Attr.topPersona();
      if (!t.length) return 'Sem imagem definida';
      return t.map((x) => UZ.DATA.persona[x.k].nome).join(' · ');
    },

    // posição na cena (GDD p.5)
    profile() {
      const a = UZ.S().player.attrs;
      const hp = a.pop >= 45, hr = a.resp >= 50;
      if (a.pop < 22 && a.resp < 25) return { id: 'anonimo', nome: 'Anônimo', desc: 'Pouca relevância. Tudo por construir.' };
      if (hp && hr) return { id: 'referencia', nome: 'Referência', desc: 'Popular e respeitado.' };
      if (hp && !hr) return { id: 'polemico', nome: 'Fenômeno polêmico', desc: 'Conhecido, mas rejeitado por parte da cena.' };
      if (!hp && hr) return { id: 'cult', nome: 'Ícone cult', desc: 'Pouco conhecido, muito respeitado.' };
      return { id: 'ascensao', nome: 'Em ascensão', desc: 'Começando a ser notado.' };
    },

    // ---------- bem-estar: linha de base ----------
    wellBaseline() {
      const S = UZ.S(), p = S.player, W = C().WELL, day = S.time.day;
      const parts = [];
      parts.push({ l: 'Base', v: W.base });
      // vínculos
      const social = UZ.Rel.socialScore();
      parts.push({ l: 'Vínculos próximos', v: U.clamp((social - W.socialOffset) * W.socialMul, W.socialMin, W.socialMax) });
      const partner = UZ.Rel.partner();
      if (partner) {
        const lv = UZ.Rel.level(partner.id);
        parts.push({ l: 'Relacionamento amoroso', v: lv >= 4 ? W.partnerGood : lv >= 2 ? 2 : W.partnerBad });
      }
      const enemies = UZ.Rel.enemies(3).length;
      if (enemies) parts.push({ l: 'Inimizades', v: Math.max(W.enemyCap, enemies * W.enemyEach) });
      // casa
      const h = UZ.Econ.home();
      parts.push({ l: 'Conforto da casa', v: h ? h.comfort : 0 });
      // dinheiro
      const monthly = UZ.Econ.monthlyCosts().total;
      if (p.money < 0) parts.push({ l: 'Dívidas', v: Math.max(W.debtCap, W.debtBase + (p.money / 1000) * Math.abs(W.debtPer1000)) });
      else if (p.money < monthly * 0.6) parts.push({ l: 'Grana curta', v: W.tightMoney });
      else if (p.money > monthly * 6) parts.push({ l: 'Reserva financeira', v: W.comfortMoney });
      // trabalho
      if (p.job) { const j = UZ.DATA.jobs.find((x) => x.id === p.job.id); if (j) parts.push({ l: 'Estresse do trampo', v: -j.stress }); }
      const gest = UZ.Prod.sobrecarga(); // produtora grande sem equipe pesa em você
      if (gest) parts.push({ l: 'Correria da produtora', v: Math.max(-14, -gest * 1.4) });
      // cansaço
      if (p.fatigue > C().ATTR.fatigueStart) parts.push({ l: 'Sobrecarga', v: Math.max(W.fatigueCap, (p.fatigue - C().ATTR.fatigueStart) * W.fatiguePer) });
      if ((p.ritmo || 0) > W.ritmoDe) parts.push({ l: 'Agenda cheia', v: Math.max(W.ritmoTeto, (p.ritmo - W.ritmoDe) * W.ritmoPor) });
      // fama cobra: exposição, agenda e cobrança
      if (p.attrs.pop > W.famaDe) parts.push({ l: 'Pressão da fama', v: Math.max(W.famaTeto, (p.attrs.pop - W.famaDe) * W.famaPor) });
      // estados temporários (lesão, pós-polêmica, férias...)
      (p.moods || []).filter((m) => m.until > day).forEach((m) => parts.push({ l: m.l, v: m.v }));
      const total = U.clamp(U.sum(parts, (x) => x.v), 2, 98);
      return { total, parts };
    },
    addMood(label, v, days) {
      const S = UZ.S(), p = S.player;
      p.moods = (p.moods || []).filter((m) => m.until > S.time.day && m.l !== label);
      p.moods.push({ l: label, v, until: S.time.day + days });
    },

    // ---------- tick diário ----------
    dailyTick() {
      const S = UZ.S(), p = S.player, A = C().ATTR, day = S.time.day;
      p.learn = (p.learn || 0) * (1 - A.learnDecay);
      p.ritmo = (p.ritmo || 0) * C().WELL.ritmoCai;
      // bem-estar desliza para a linha de base
      const base = Attr.wellBaseline().total;
      S.daily.wellBase = base;
      p.attrs.well = U.clamp(p.attrs.well + (base - p.attrs.well) * A.wellDrift, 0, 100);
      // buzz decai
      p.buzz = (p.buzz || 0) * A.buzzDecay;
      if (Math.abs(p.buzz) < 0.05) p.buzz = 0;
      // churn de seguidores
      const la = p.last || {};
      const inactive = day - (la.release ?? -999) > 60 && day - (la.show ?? -999) > 30 && day - (la.post ?? -999) > 10;
      let churn = inactive ? A.churnInactive : A.churnBase;
      if (p.persona.engajado > 30) churn *= 0.7;
      churn *= 1 + p.fans / A.churnSizeScale; // bases enormes perdem mais gente em números absolutos
      p.fans = Math.max(50, p.fans * (1 - churn));
      // persona esmaece toda semana
      if (U.wd(day) === 1) Object.keys(p.persona).forEach((k) => { p.persona[k] *= A.personaDecayWeekly; });
      // moods expirados
      p.moods = (p.moods || []).filter((m) => m.until > day);
      Attr.recalc();
    },

    // snapshot semanal para gráficos
    snapshot() {
      const S = UZ.S(), p = S.player, a = p.attrs;
      S.history.push({ d: S.time.day, pop: U.round(a.pop, 1), resp: U.round(a.resp, 1), skill: U.round(a.skill, 1), life: U.round(a.life, 1), well: U.round(a.well, 1), inf: U.round(a.inf, 1), fans: Math.round(p.fans), money: Math.round(p.money) });
      if (S.history.length > 520) S.history.shift();
    },
  };

  UZ.Attr = Attr;
})(typeof window !== 'undefined' ? window : globalThis);
