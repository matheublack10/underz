/* UNDERZ — TRAMPOS: emprego fixo (ficha de ponto), bicos do dia (cartazes de poste) e vagas (classificados). */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const act = (r) => { UZ.WorldUI.act(r); if (S().pending.length) UZ.Hub.checkPending(); return r; };
  const barras = (n) => `${n} ${n === 1 ? 'barra' : 'barras'}`;
  const num = (v) => String(U.round(v, 1)).replace('.', ',').replace('-', '−');
  const raios = (n) => h('span.trp-raios', { 'aria-hidden': 'true' }, Array.from({ length: n }, () => icon('bolt')));

  /** requisitos que faltam, com o que você tem hoje */
  function falta(j) {
    const p = S().player, r = j.req || {}, l = [];
    if (r.vehicle && !UZ.Econ.hasVehicle(true)) l.push('Falta um veículo com motor');
    if (r.study && (p.studied || 0) < r.study) l.push(`Falta estudo: ${p.studied || 0} de ${r.study} concluídos`);
    UZ.Attr.meets({ skill: r.skill, resp: r.resp, life: r.life }).missing.forEach((m) => l.push(`Falta ${UZ.Attr.LABELS[m.k]}: ${Math.floor(m.have)} de ${m.need}`));
    return l;
  }

  const Tr = {
    open() { UI.open({ title: 'Trampos', cls: 'trampos-ov', meta: () => [h('span', { style: `--letras:${U.money(S().player.money).length}` }, U.money(S().player.money)), h('br'), h('span.trp-en', `${S().player.energy} de ${S().player.energyMax} de energia`)], render: (el, panel) => Tr.render(el, panel) }); },
    render(el) {
      const j = UZ.Econ.job(), evs = S().ownEvents || [], vend = evs.filter((e) => e.status === 'vendendo').length, C = UZ.CareerUI;
      el.append(UI.abas('trampos', [{ id: 'bicos', t: 'Bicos de hoje', render: Tr.bicos }, j ? { id: 'emprego', t: 'Emprego', render: () => Tr.emprego(j) } : { id: 'vagas', t: 'Vagas', render: Tr.vagas },
        { id: 'evento', t: 'Criar evento', render: () => C.criarEvento() }, evs.length ? { id: 'seus', t: 'Seus eventos', n: vend || null, render: () => C.meusEventos(evs) } : null, { id: 'corres', t: 'Corres', render: Tr.corres }]));
    },

    // ---------- emprego fixo ----------
    emprego(j) {
      const st = S(), p = st.player, hoje = st.time.day, res = st.daily.jobReserved || 0;
      const faltas = (p.job.abs || []).filter((d) => hoje - d < 30).length;
      const dias = p.job.worked || 0;
      return h('section.trp-emp',
        h('div.trp-emp-a',
          h('h2.disp', j.nome),
          h('div.trp-sal.mono', U.money(j.salario), h('small', ' por mês')),
          h('p.small', `Cai no dia ${UZ.CFG.ECON.salaryDay}. ${dias} ${dias === 1 ? 'dia trabalhado' : 'dias trabalhados'} desde o último.`)),
        h('div.trp-emp-b',
          h('dl.trp-ficha',
            h('div', h('dt', 'Energia por dia útil'), h('dd', raios(j.energy), barras(j.energy))),
            h('div', h('dt', 'Peso no bem-estar'), h('dd', `−${j.stress} na linha de base`)),
            h('div', h('dt', 'Benefício'), h('dd', j.perk || 'Nenhum')),
            h('div', h('dt', 'Advertências'), h('dd', p.job.warned || 0))),
          h('div.trp-ponto', h('b', `Faltas em 30 dias: ${faltas} de 5`),
            h('span.trp-furos', { 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((n) => h('i' + (n <= faltas ? '.on' : '')))),
            h('span.small', faltas >= 4 ? 'Mais uma falta e você está fora.' : 'Na 3ª vem advertência. Na 5ª, demissão.')),
          h('div.row-flex',
            res ? h('button.btn', { onclick: () => Tr.faltar(faltas, res) }, 'Faltar hoje') : h('p.small.trp-folga', U.isWeekend(hoje) ? 'Hoje não tem expediente.' : 'Hoje você já está livre.'),
            h('button.btn.ghost', { onclick: () => UI.ask('Pedir demissão?', 'Você recebe o acerto proporcional. As vagas voltam a aparecer aqui.', () => act(UZ.Econ.quitJob(false)), { danger: true, yes: 'Pedir demissão' }) }, 'Pedir demissão'))));
    },
    faltar(faltas, res) {
      const n = faltas + 1;
      const fim = n >= 5 ? 'É a quinta falta em 30 dias: você vai ser demitido.' : n >= 3 ? `É a ${n}ª falta em 30 dias: o gerente vai chamar você.` : `Fica registrada: ${n} de 5 faltas em 30 dias.`;
      UI.ask('Faltar hoje?', `Você recupera ${barras(res)} de energia e perde o pagamento do dia. ${fim}`, () => act(UZ.Time.skipWork()), { danger: n >= 3, yes: 'Faltar hoje' });
    },

    // ---------- bicos: cartazes ----------
    bicos() {
      const p = S().player, l = UZ.World.gigsToday(), fare = UZ.Econ.fare();
      return UI.paginas('bicos', l.map((g, i) => {
          const d = UZ.DATA.gigs.find((x) => x.id === g.id), semEn = !g.done && p.energy < d.energy;
          const well = d.well || 0;
          return h('article.trp-cartaz.c' + (i % 3) + (g.done ? '.feito' : ''),
            h('h3.disp', d.nome),
            h('div.trp-paga.mono', h('small', 'R$'), Math.round(g.pay)),
            h('ul.trp-info',
              h('li', raios(d.energy), `Gasta ${barras(d.energy)}`),
              well ? h('li', icon('heart'), `Bem-estar ${well > 0 ? 'até +' : ''}${num(well)}`) : null,
              fare ? h('li', icon('car'), `Condução ${U.money(fare)}`) : null,
              d.contacts ? h('li', icon('users'), 'Pode render um contato') : null),
            g.done ? h('div.trp-feito', h('b.disp', 'Feito')) :
              h('button.trp-rasga', { 'aria-label': `Fazer: ${d.nome}`, onclick: () => act(UZ.World.doGig(g.id)) }, h('span', semEn ? 'Sem energia' : 'Pegar esse bico')),
            h('div.trp-tiras', { 'aria-hidden': 'true' }, Array.from({ length: 7 }, (_, k) => h('i' + (g.done && (k === 2 || k === 3 || k === 5) ? '.fora' : ''))))); 
        }), { cls: 'trp-poste' });
    },

    // ---------- corres: dinheiro alto, risco alto ----------
    corres() {
      const K = UZ.Corre, p = S().player, calor = Math.round(p.heat || 0), v = K.custoBaixar();
      return [h('div.cor-topo', h('div.cor-medo', { role: 'img', 'aria-label': `Polícia de olho: ${calor} de 100` }, h('span', calor < 15 ? 'Ninguém está de olho em você' : calor < 45 ? 'Já ouviram falar de você' : calor < 75 ? 'Estão te procurando' : 'Vão te pegar'), h('i', { style: { transform: `scaleX(${calor / 100})` } })),
        h('button.btn' + (calor < 5 || p.money < v ? '.off' : ''), { onclick: () => act(K.baixar()) }, `Advogado: ${U.money(v)}`)),
        UI.paginas('corres', Object.entries(K.TIPOS).map(([k, C]) => { const t = K.trava(k), r = K.risco(k), preso = C.pe > K.feitos(); return h('button.cor-c' + (t ? '.off' : ''), { 'aria-disabled': t ? 'true' : null, onclick: () => (t ? UI.toast(t, 'bad') : UI.ask(C.nome + '?', `Risco de dar errado: ${Math.round(r * 100)}%. Se cair, você perde dinheiro, bem-estar e pode ser detido.`, () => { const x = K.fazer(k); if (x.bad) x.ok = false; act(x); UI.refresh(); }, { yes: 'Ir', danger: true })) },
          icon(preso ? 'cadeado' : C.icon), h('b.disp', C.nome), h('span.cor-paga.mono', preso ? t : `${U.money(C.paga[0])} a ${U.money(C.paga[1])}`), h('span.cor-pe', raios(C.en), h('em', `${Math.round(r * 100)}% de risco`))); }), { cls: 'cor-lista' })];
    },

    // ---------- vagas ----------
    vagas() {
      const usadas = S().daily.applied || 0, C = UZ.CFG.ENERGY.cost.procurarEmprego;
      const l = UZ.DATA.jobs.map((x) => ({ x, ok: UZ.Econ.jobReqOk(x), f: falta(x) }));
      const linha = ({ x, ok, f }) => h('div.trp-vaga' + (ok.ok ? '' : '.fechada'),
        h('div.trp-v-sal.mono', U.money(x.salario)),
        h('div.trp-v-t', h('h4', x.nome), x.perk ? h('p', x.perk) : null, ok.ok ? null : h('p.trp-falta', icon('cadeado'), (f.length ? f.join('. ') : ok.msg))),
        h('div.trp-v-c', h('span', raios(x.energy), `${barras(x.energy)} por dia útil`), h('span', icon('heart'), `Linha de base −${x.stress}`)),
        h('button.btn.sm' + (ok.ok ? '' : '.off'), { 'aria-label': 'Entrevista: ' + x.nome, onclick: () => ok.ok ? act(UZ.Econ.applyJob(x.id)) : UI.toast(ok.msg, 'bad') }, 'Entrevista'));
      const abertas = l.filter((v) => v.ok.ok), nao = l.filter((v) => !v.ok.ok);
      return [h('p.trp-hoje', `Entrevistas hoje: ${usadas} de 3`, h('span', raios(C), `${barras(C)} cada`)),
        UI.paginas('vagas', [abertas.map(linha), nao.length ? h('h3.trp-sub.pag-cola', 'Ainda não te chamam') : null, nao.map(linha)], { cls: 'trp-lista' })];
    },
  };
  UZ.TramposUI = Tr;
})(typeof window !== 'undefined' ? window : globalThis);
