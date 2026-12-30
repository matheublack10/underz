/* UNDERZ — TIME MANAGER
 * Calendário, energia diária, compromissos com data, temporizadores
 * (entregas de beat, respostas, etc.), rotinas e avanço do tempo.
 *
 * Avanço:
 *  - advanceDay(): encerra o dia e processa o seguinte (mundo, economia, etc.)
 *  - advanceUntilNext(): simula os dias intermediários até o próximo compromisso
 *  - runRoutine(n): executa a rotina programada por n dias
 * Ambos param quando surge decisão importante ou compromisso do dia.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  const handlers = {};

  const KIND = {
    show: { nome: 'Show', icon: 'show' }, batalha: { nome: 'Batalha', icon: 'mic' }, gravacao: { nome: 'Gravação', icon: 'estudio' },
    lancamento: { nome: 'Lançamento', icon: 'disco' }, feat: { nome: 'Feat', icon: 'feat' }, publicidade: { nome: 'Publicidade', icon: 'marca' },
    evento: { nome: 'Seu evento', icon: 'festa' }, premiacao: { nome: 'Premiação', icon: 'trofeu' }, confronto: { nome: 'Confronto', icon: 'soco' },
    encontro: { nome: 'Encontro', icon: 'coracao' }, role: { nome: 'Rolê', icon: 'festa' },
  };

  const Time = {
    KIND,
    register(name, fn) { handlers[name] = fn; },
    after(days, name, args) {
      const S = UZ.S();
      S.timers.push({ id: U.uid('tm'), day: S.time.day + Math.max(0, days), fn: name, args: args || {} });
    },
    runTimers(day) {
      const S = UZ.S();
      const due = S.timers.filter((t) => t.day <= day);
      S.timers = S.timers.filter((t) => t.day > day);
      due.forEach((t) => { const h = handlers[t.fn]; if (h) { try { h(t.args); } catch (e) { console.error('timer', t.fn, e); } } });
    },

    // ---------- energia ----------
    energyMax() { return UZ.CFG.ENERGY.max(UZ.S().player.attrs.well); },
    /** por que o máximo de barras mudou, em uma frase */
    motivoTeto(antes) {
      const p = UZ.S().player, w = Math.floor(p.attrs.well), caiu = p.energyMax < antes;
      const pior = UZ.Attr.wellBaseline().parts.filter((x) => x.v < 0).sort((a, b) => a.v - b.v)[0];
      return `Sua energia por dia ${caiu ? 'caiu' : 'subiu'} de ${antes} para ${p.energyMax}: bem-estar em ${w}.` + (caiu ? (pior ? ` O que mais pesa: ${pior.l.toLowerCase()}.` : '') + ` Com ${(p.energyMax - 1) * 20} ela volta a ${p.energyMax + 1}.` : '');
    },
    spend(n, label) {
      const S = UZ.S(), p = S.player;
      if (p.energy < n) return false;
      p.energy -= n;
      S.daily.used = (S.daily.used || 0) + n;
      UZ.bus.emit('energy', p.energy);
      return true;
    },
    hasEnergy(n) { return UZ.S().player.energy >= n; },

    // ---------- compromissos ----------
    addCommitment(o) {
      const S = UZ.S();
      const e = Object.assign({ id: U.uid('cm'), status: 'pendente', energy: 0, important: false, auto: false, optional: false }, o);
      S.cal.push(e);
      S.cal.sort((a, b) => a.day - b.day);
      UZ.bus.emit('cal', e);
      return e;
    },
    busyDay(day) { return UZ.S().cal.some((e) => e.day === day && e.status === 'pendente' && !e.auto && e.kind !== 'role'); },
    today() { const S = UZ.S(); return S.cal.filter((e) => e.day === S.time.day && e.status === 'pendente'); },
    upcoming(n = 8) { const S = UZ.S(); return S.cal.filter((e) => e.day >= S.time.day && e.status === 'pendente').slice(0, n); },
    nextCommitmentDay() {
      const S = UZ.S();
      const e = S.cal.find((x) => x.day > S.time.day && x.status === 'pendente' && !x.auto);
      return e ? e.day : null;
    },
    cancel(id) {
      const S = UZ.S(), e = S.cal.find((x) => x.id === id);
      if (!e || e.status !== 'pendente') return { ok: false };
      e.status = 'cancelado';
      Time.missPenalty(e, true);
      return { ok: true, msg: 'Compromisso desmarcado.' };
    },
    // consequências de faltar (ou desmarcar em cima da hora)
    missPenalty(e, cancelled) {
      const S = UZ.S(), p = S.player;
      const soft = cancelled && e.day - S.time.day >= 3 ? 0.4 : 1;
      switch (e.kind) {
        case 'show':
          UZ.Attr.change('resp', UZ.CFG.SHOWS.missRespect * soft, 'Furou um show');
          S.venueRep[e.where] = (S.venueRep[e.where] || 0) - 5 * soft;
          if (!cancelled) UZ.Media.news('polemica', `${p.artName} não aparece em show e público fica na mão`, 'A casa promete reembolso. A internet não perdoou.', { minInf: 0 });
          break;
        case 'batalha': UZ.Attr.change('resp', -0.5 * soft, 'Faltou na batalha'); break;
        case 'gravacao':
          (e.data.tids || []).forEach((tid) => { const t = UZ.Music.findTrack(e.ref, tid); if (t) t.booked = false; });
          break;
        case 'feat': UZ.Rel.change(e.data.artistId, -1.4 * soft, 'Furou o feat'); UZ.Attr.change('resp', -1 * soft, 'Furou feat'); break;
        case 'publicidade': S.flags['brandBan_' + e.data.brandId] = S.time.day + 240; UZ.Attr.change('resp', -0.5 * soft, 'Furou campanha'); break;
        case 'evento': {
          const ev = (S.ownEvents || []).find((x) => x.id === e.ref);
          if (ev) {
            ev.status = 'cancelado';
            UZ.Econ.tx(-Math.round(ev.sold * ev.price * 0.3), 'evento', 'Reembolsos e multas do evento cancelado', 'evcanc_' + ev.id);
            ev.lineup.forEach((x) => UZ.Rel.change(x.id, -1.5, 'Evento cancelado', { hostile: true }));
          }
          UZ.Attr.change('resp', -7 * soft, 'Evento cancelado');
          UZ.Media.news('polemica', `Evento de ${p.artName} é cancelado`, 'Quem comprou ingresso reclama nas redes.', { minInf: 0 });
          break;
        }
        case 'confronto': UZ.Attr.change('resp', -2.5, 'Não apareceu para o acerto'); UZ.Attr.change('well', 2, 'Evitou briga'); if (e.data.npc) UZ.Rel.change(e.data.npc, -0.5, 'Fugiu do acerto', { hostile: true }); break;
        case 'encontro': if (e.data && e.data.npc) UZ.Rel.change(e.data.npc, -1, 'Deu bolo'); break;
        case 'role':
          ((e.data && e.data.with) || []).forEach((id) => {
            UZ.Rel.change(id, cancelled && e.day - S.time.day >= 2 ? -0.2 : -0.8, cancelled ? 'Desmarcou o rolê' : 'Deu bolo no rolê');
            UZ.Media.zap(id, UZ.Media.zapLine(cancelled ? 'desmarcou' : 'bolo', UZ.Chars.get(id)), false, true, { k: cancelled ? 'desmarcou' : 'bolo' });
          });
          break;
        default: break;
      }
    },

    // ---------- avanço do dia ----------
    /** Encerra o dia atual e processa o próximo. Retorna {stop, reasons[]} */
    advanceDay() {
      const S = UZ.S(), p = S.player;
      const today = S.time.day;
      // 1) compromissos não cumpridos
      S.cal.filter((e) => e.day === today && e.status === 'pendente' && !e.auto).forEach((e) => {
        e.status = e.optional ? 'ignorado' : 'perdido';
        if (e.kind === 'premiacao') UZ.Music.ceremony(e.ref, false);
        else if (!e.optional) { Time.missPenalty(e, false); UZ.Media.note('agenda', `Você perdeu: ${e.title}`, { tone: 'bad' }); }
      });
      // 2) cansaço e descanso implícito
      const used = S.daily.used || 0, max = p.energyMax || 4;
      if (used >= max && max > 0) p.fatigue = (p.fatigue || 0) + 1;
      else if (used <= max - 2) p.fatigue = Math.max(0, (p.fatigue || 0) - 1.5);
      else p.fatigue = Math.max(0, (p.fatigue || 0) - 0.5);
      if (p.energy > 0) UZ.Attr.change('well', Math.min(2, p.energy * 0.5), 'Tempo livre');
      // 3) novo dia
      S.time.day++;
      const day = S.time.day;
      S.daily = {};
      UZ.Econ.tick(day);
      UZ.Music.tick(day);
      UZ.YouClip.tick(day);
      UZ.Chars.tick(day);
      UZ.Rel.tick(day);
      UZ.World.tick(day);
      UZ.Media.dailyFeed(day);
      UZ.Career.tick(day);
      UZ.Prod.tick(day);
      UZ.Itens.tick(day);
      UZ.Larica.tick(day);
      UZ.Media.varre();
      Time.runTimers(day);
      // lançamentos agendados para hoje saem automaticamente
      S.cal.filter((e) => e.day === day && e.status === 'pendente' && e.auto).forEach((e) => {
        if (e.kind === 'lancamento') { UZ.Music.release(e.ref); e.status = 'feito'; }
      });
      UZ.Attr.dailyTick();
      Time.morning();
      UZ.Events.daily(day);
      if (U.wd(day) === 0) UZ.Attr.snapshot();
      UZ.bus.emit('day', day);
      const reasons = [];
      if (S.pending.length) reasons.push('decisao');
      if (Time.today().some((e) => !e.auto)) reasons.push('compromisso');
      return { stop: reasons.length > 0, reasons };
    },
    morning() {
      const S = UZ.S(), p = S.player;
      const antes = p.energyMax;
      p.energyMax = Time.energyMax();
      if (antes && antes !== p.energyMax) UZ.Media.note('sistema', Time.motivoTeto(antes), { tone: p.energyMax < antes ? 'bad' : 'good', chave: 'teto', go: 'bem' });
      p.energy = p.energyMax;
      S.daily.jobReserved = 0;
      const j = UZ.Econ.job();
      if (j && !U.isWeekend(S.time.day) && !(p.injuredUntil > S.time.day && false)) {
        const r = Math.min(p.energy, j.energy);
        p.energy -= r;
        S.daily.jobReserved = r;
        S.daily.used = r;
        p.job.worked = (p.job.worked || 0) + 1;
      }
      if (p.injuredUntil > S.time.day) { p.energy = Math.max(0, p.energy - 1); S.daily.injured = true; }
      UZ.Itens.ressaca();
    },
    // faltar no trabalho hoje (recupera a energia, mas registra falta)
    skipWork() {
      const S = UZ.S(), p = S.player, j = UZ.Econ.job();
      if (!j || !S.daily.jobReserved) return { ok: false, msg: 'Hoje não é dia de trampo.' };
      p.energy += S.daily.jobReserved;
      S.daily.used -= S.daily.jobReserved;
      S.daily.jobReserved = 0;
      p.job.worked = Math.max(0, p.job.worked - 1);
      p.job.abs = (p.job.abs || []).filter((d) => S.time.day - d < 30).concat(S.time.day);
      const n = p.job.abs.length;
      if (n >= 5) { const r = UZ.Econ.quitJob(true); return { ok: true, msg: 'Faltas demais. ' + r.msg }; }
      if (n >= 3) p.job.warned = (p.job.warned || 0) + 1;
      if (n >= 3) UZ.Events.trigger('advertencia_trampo', { n });
      return { ok: true, msg: `Você faltou no trampo (${n} falta(s) em 30 dias). Energia recuperada.` };
    },

    advanceUntilNext(maxDays = 60) {
      const S = UZ.S();
      const target = Time.nextCommitmentDay();
      let n = 0, res = { stop: false, reasons: [] };
      while (n < maxDays) {
        if (S.time.routine) UZ.World.runRoutineToday();
        res = Time.advanceDay(); n++;
        if (res.stop) break;
        if (target != null && S.time.day >= target) break;
      }
      return { days: n, res };
    },
    runRoutine(days) {
      let n = 0, res = { stop: false, reasons: [] };
      while (n < days) {
        UZ.World.runRoutineToday();
        res = Time.advanceDay(); n++;
        if (res.stop) break;
      }
      return { days: n, res };
    },
  };

  UZ.Time = Time;
})(typeof window !== 'undefined' ? window : globalThis);
