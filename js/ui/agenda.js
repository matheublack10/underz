/* UNDERZ — Calendário (compromissos por data) e editor de rotina semanal. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const WD = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const STATUS = { pendente: 'Marcado', andamento: 'Em andamento', feito: 'Feito', perdido: 'Perdeu', ignorado: 'Não foi' };
  const maiusc = (t) => t[0].toUpperCase() + t.slice(1);
  const kicon = (e) => icon((UZ.Time.KIND[e.kind] || { icon: 'cal' }).icon);
  const semEmoji = (t) => String(t).replace(/\s*\p{Extended_Pictographic}\uFE0F?/gu, '');
  // energia de cada atividade da rotina, lida da configuração do jogo (bico varia conforme o do dia)
  const gasto = (k) => {
    const C = UZ.CFG.ENERGY.cost, st = (id) => (UZ.DATA.study.find((x) => x.id === id) || {}).energy;
    return { estudar: st('st_livre'), oficina: st('st_oficina'), praticar: C.praticar, descansar: C.descansar, parque: C.parque, academia: C.academia, familia: C.visitar, amigos: C.visitar, compor: C.compor, role: C.role, openmic: C.show }[k];
  };
  const nomeAto = (a) => { const m = a.nome.match(/^(.*\S)\s*\(([^()]+)\)$/); return m ? [m[1], m[2]] : [a.nome, '']; };

  const AgendaUI = {
    offset: 0,
    open() {
      AgendaUI.offset = 0;
      UI.open({
        cls: 'agenda-ov',
        title: 'Calendário',
        meta: () => U.fmtDate(S().time.day),
        render: (el, panel) => AgendaUI.month(el, panel),
      });
    },
    month(el, panel) {
      const st = S(), today = st.time.day;
      // primeiro dia do mês exibido
      const base = U.date(today);
      const first = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth() + AgendaUI.offset, 1));
      const firstDay = Math.round((first - U.date(0)) / 864e5);
      const dim = U.daysInMonth(firstDay);
      const vai = (n) => () => { AgendaUI.offset = n ? AgendaUI.offset + n : 0; UI.troca(panel.el); panel.draw(); };

      const grid = h('div.age-mes', { role: 'group', 'aria-label': 'Dias do mês' });
      WD.forEach((d) => grid.append(h('b.age-sem', { 'aria-label': d }, d.slice(0, 3))));
      for (let d = 0; d < dim; d++) {
        const day = firstDay + d;
        const evs = st.cal.filter((e) => e.day === day && e.status !== 'cancelado');
        const city = day >= today ? UZ.World.eventsOn(day).filter((e) => ['batalha', 'festival'].includes(e.kind) && !evs.some((c) => c.ref === e.id)) : [];
        const cls = (day === today ? '.hoje' : day < today ? '.foi' : '') + (evs.length ? '.tem' : '');
        const rotulo = `${d + 1}, ${WD[U.wd(day)]}${day === today ? ', hoje' : ''}${evs.length ? ': ' + evs.map((e) => e.title).join(', ') : ''}${city.length ? `. Na cidade: ${city.map((e) => e.nome).join(', ')}` : ''}`;
        const cel = h('button.age-dia' + cls, { 'aria-label': rotulo, disabled: day < 0, onclick: () => AgendaUI.dayModal(day) },
          h('b.mono', d + 1),
          evs.slice(0, 2).map((e) => h('span.age-marca.s-' + e.status, kicon(e), h('i', e.title))),
          evs.length > 2 ? h('span.age-mais.mono', '+' + (evs.length - 2)) : null,
          city.length ? h('span.age-rua', city.slice(0, 3).map((e) => h('i.r-' + e.kind))) : null);
        if (!d) cel.style.gridColumnStart = first.getUTCDay() + 1;
        grid.append(cel);
      }
      const duo = h('div.age-duo.cheio'); el.append(duo);
      duo.append(h('section.age-cal',
        h('div.age-nav',
          h('button.age-seta.volta', { onclick: vai(-1), disabled: firstDay <= 0, 'aria-label': 'Mês anterior' }),
          h('h3', maiusc(U.monthName(first.getUTCMonth())), h('span.mono', first.getUTCFullYear())),
          h('button.btn.sm.ghost.age-volta', { onclick: vai(0), disabled: !AgendaUI.offset }, 'Hoje'),
          h('button.age-seta', { onclick: vai(1), 'aria-label': 'Próximo mês' })),
        grid,
        h('div.age-legenda', h('span', h('i.age-l-tem'), 'Compromisso seu'), h('span', h('i.r-batalha'), 'Batalha na cidade'), h('span', h('i.r-festival'), 'Festival'))));

      const prox = UZ.Time.upcoming(30);
      duo.append(h('section.age-prox', h('h3', 'Próximos compromissos'),
        prox.length ? UI.paginas('agenda-prox', prox.map((e) => UZ.Hub.commitItem(e, e.day === today && !e.auto)), { cls: 'age-lista' }) : UI.empty('Agenda livre.')));
    },
    dayModal(day) {
      const st = S(), hoje = day === st.time.day;
      UI.modal((box, close) => {
        const d = U.date(day);
        box.append(h('header.age-m-cab', h('b.mono', d.getUTCDate()), h('div', h('h2', WD[d.getUTCDay()]), h('span', `${maiusc(U.monthName(d.getUTCMonth()))} de ${d.getUTCFullYear()}, ${U.rel(st.time.day, day)}`))));
        const evs = st.cal.filter((e) => e.day === day && e.status !== 'cancelado');
        const city = UZ.World.eventsOn(day);
        if (!evs.length && !(city.length && day >= st.time.day)) box.append(h('p.lead', 'Nada marcado.'));
        if (evs.length) box.append(h('h3', 'Seus compromissos'), h('div.age-lista', evs.map((e) => (e.status === 'pendente' && day >= st.time.day
          ? UZ.Hub.commitItem(e, hoje && !e.auto, close)
          : h('div.age-comp.passou', h('div.age-info', h('b', kicon(e), e.title), e.res && e.res.txt ? h('span' + (e.res.good ? '.good' : e.res.bad ? '.bad' : ''), semEmoji(e.res.txt)) : null), h('span.chip' + (e.status === 'feito' ? '.done' : e.status === 'perdido' ? '.bad' : ''), STATUS[e.status] || e.status))))));
        if (city.length && day >= st.time.day) box.append(h('h3', 'Na cidade'), h('div.age-cidade', { onclick: (ev) => { const b = ev.target.closest('.btn'); if (b && !b.disabled && !b.classList.contains('off')) close(); } }, city.map((e) => UZ.WorldUI.eventRow(e, hoje, { lugar: true }))));
        box.append(h('div.age-m-pe', h('button.btn.ink.block', { onclick: close }, 'Fechar')));
      }, { cls: 'agenda-dia' });
    },

    // ---------- rotina ----------
    routine() {
      const st = S();
      const r = U.clone(st.time.routine || { 0: ['descansar', 'familia'], 1: ['compor', 'praticar'], 2: ['bico', 'estudar'], 3: ['compor', 'praticar'], 4: ['bico', 'oficina'], 5: ['role', 'descansar'], 6: ['openmic', 'amigos'] });
      const acts = UZ.World.routineActs, hj = U.wd(st.time.day);
      let sel = null;
      UI.modal((box, close) => {
        const rola = h('div.rot-rola');
        const salvar = () => { UZ.World.setRoutine(r); close(); };
        const draw = (foco) => {
          const y = rola.scrollTop;
          rola.replaceChildren();
          for (let w = 1; w <= 7; w++) {
            const d = w % 7, list = r[d] || (r[d] = []), aberto = sel === d;
            const dia = h('section.rot-dia' + (aberto ? '.on' : '') + (d === hj ? '.hoje' : ''),
              h('div.rot-nome', h('b.disp', WD[d].slice(0, 3), h('i', WD[d].slice(3))), d === hj ? h('span', 'hoje') : null),
              h('ol.rot-vagas', [0, 1, 2].map((i) => {
                const a = list[i], def = acts[a];
                if (a) return h('li', h('button.rot-ato', { 'aria-label': `Tirar ${def ? def.nome : a} de ${WD[d]}`, title: 'Tirar', onclick: () => { list.splice(i, 1); draw(d); } }, h('span', def ? nomeAto(def)[0] : a), icon('close')));
                if (i === list.length) return h('li', h('button.rot-mais', { 'data-dia': d, 'aria-expanded': aberto ? 'true' : 'false', 'aria-label': (aberto ? 'Fechar lista de ' : 'Adicionar em ') + WD[d], onclick: () => { sel = aberto ? null : d; draw(d); } }, icon(aberto ? 'close' : 'plus'), aberto ? 'Fechar' : 'Adicionar'));
                return h('li.rot-vazia', { 'aria-hidden': 'true' });
              })));
            if (aberto && list.length < 3) dia.append(h('div.rot-escolha', { role: 'group', 'aria-label': `Atividades para ${WD[d]}` }, Object.entries(acts).map(([k, a]) => {
              const [n, obs] = nomeAto(a), en = a.energy != null ? a.energy : gasto(k);
              const det = [en ? `${en} energia` : k === 'bico' ? 'energia varia' : '', obs].filter(Boolean).join(' • ');
              return h('button.rot-op', { onclick: () => { list.push(k); if (list.length >= 3) sel = null; draw(d); } }, h('b', n), det ? h('span', det) : null);
            })));
            rola.append(dia);
          }
          rola.scrollTop = y;
          if (foco != null) {
            const b = rola.querySelector(`.rot-mais[data-dia="${foco}"]`), on = rola.querySelector('.rot-dia.on');
            if (b) b.focus({ preventScroll: true });
            if (on) on.scrollIntoView({ block: 'nearest' });
          }
        };
        box.append(h('header.rot-cab', h('h2', 'Rotina semanal'), h('p', 'Até 3 atividades por dia. O avanço para se algo importante acontecer.')),
          rola,
          h('footer.rot-pe',
            h('button.btn.red', { onclick: () => { salvar(); AgendaUI.runRoutine(); } }, icon('loop'), 'Salvar e viver 7 dias'),
            h('button.btn', { onclick: () => { salvar(); UZ.Game.save(); UI.toast('Rotina salva.', 'good'); UI.refresh(); } }, 'Só salvar'),
            st.time.routine ? h('button.btn.ghost', { onclick: () => { UZ.World.setRoutine(null); close(); UI.refresh(); } }, 'Desligar rotina') : null,
            h('button.btn.ghost', { onclick: close }, 'Cancelar')));
        draw();
      }, { cls: 'rotina' });
    },
    runRoutine() {
      const st = S(), Hub = UZ.Hub;
      if (st.pending.length) return Hub.checkPending();
      const de = st.time.day, solta = Hub.segurar();
      const r = UZ.Game.advance('routine', { force: true, days: 7 });
      if (!r.ok) { solta(); return UI.toast(r.msg, 'bad'); }
      UZ.Audio.sfx('day');
      UI.refresh();
      Hub.passarDia(de, r, () => {
        const saldo = [];
        const poe = (n, v, t) => { if (v) saldo.push({ n, v: (v > 0 ? '+' : '') + t, bom: v > 0 }); };
        poe('Dinheiro', r.delta.money, U.money(r.delta.money)); poe('Seguidores', r.delta.fans, U.num(r.delta.fans));
        const porque = (r.reasons || []).map((x) => ({ decisao: 'uma decisão espera por você', compromisso: 'você tem compromisso hoje' }[x] || x));
        // decisões que surgiram esperam o resumo fechar (Hub.segurar continua valendo)
        UI.modal((box, close) => {
          box.append(h('div.res-topo', h('h2.res-selo', r.days === 1 ? '1 dia vivido' : `${r.days} dias vividos`)),
            h('div.res-corpo', h('h3', U.fmtDateLong(st.time.day)), porque.length ? h('p.lead', `Parou porque ${porque.join(' e ')}.`) : null, saldo.length ? Hub.saldoEl(saldo) : h('p.lead', 'Dinheiro e seguidores ficaram iguais.')),
            h('div.res-pe', h('button.btn.big.red.block', { onclick: close }, 'Continuar')));
        }, { cls: 'res.res-neutro', onClose: () => { solta(); Hub.checkPending(); } });
      });
    },
  };

  UZ.AgendaUI = AgendaUI;
})(typeof window !== 'undefined' ? window : globalThis);
