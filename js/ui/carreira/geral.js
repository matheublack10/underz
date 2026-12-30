/* UNDERZ — SUA CARREIRA: visão geral e finanças */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const CareerUI = UZ.CareerUI;

  /** nome artístico em até 2 linhas equilibradas; n = letras da linha mais longa (o CSS calcula o corpo da letra) */
  function linhasDoNome(nome) {
    const w = nome.trim().split(/\s+/);
    let best = [nome.trim()], n = best[0].length;
    if (n > 7) for (let i = 1; i < w.length; i++) {
      const l = [w.slice(0, i).join(' '), w.slice(i).join(' ')], m = Math.max(l[0].length, l[1].length);
      if (m < n) { best = l; n = m; }
    }
    return { linhas: best, n: Math.max(n, 4) };
  }

  Object.assign(CareerUI, {
    // ===================== VISÃO GERAL =====================
    t_geral(el) {
      const st = S(), p = st.player, sm = UZ.Game.summary(), nome = linhasDoNome(p.artName);
      const hist = st.history, antes = hist.length > 4 ? hist[hist.length - 5].fans : null, dif = antes == null ? null : Math.round(p.fans - antes);
      el.append(h('div.ger.cheio',
        h('header.car-capa', h('div.car-capa-fundo'),
          h('div.car-foto', { html: UZ.Art.avatar(p.look, UZ.Art.outfit(p)) }),
          h('div.car-quem',
            h('div.car-nome-cx', h('h2.car-nome', { 'aria-label': p.artName, style: '--n:' + nome.n }, nome.linhas.map((l) => h('span', l)))),
            h('b.stamp', sm.profile.nome),
            h('p.car-origem', [UZ.DATA.styles[p.style].nome, UZ.DATA.zones[p.zone].nome].map((x) => h('span', x))))),
        h('section.car-fas',
          h('div.car-fas-topo', h('div', h('b.car-num', U.full(p.fans)), h('span.car-fas-rot.disp', 'seguidores')),
            dif == null ? null : h('span.car-dif' + (dif < 0 ? '.bad' : dif > 0 ? '.good' : ''), (dif > 0 ? '+' : dif < 0 ? '−' : '') + U.full(Math.abs(dif)), h('small', 'em 4 semanas'))),
          CareerUI.historyChart()),
        UI.nums([['Streams', U.num(sm.streams)], ['Ouvintes por mês', U.num(UZ.Music.monthlyListeners('player'))], ['Lançamentos', sm.lancamentos], ['Feats', sm.feats],
          ['Shows', sm.shows], ['Batalhas', sm.batalhas], ['Títulos', sm.titulos], ['Nº 1 na parada', sm.numero1]], 'ger-nums')));
    },

    historyChart() {
      const st = S(), hist = st.history.slice(-52).map((x) => ({ d: x.d, fans: x.fans }));
      if (hist.length && hist[hist.length - 1].d < st.time.day) hist.push({ d: st.time.day, fans: Math.round(st.player.fans) });
      if (hist.length < 2) return h('p.car-graf-vazio.muted', 'O gráfico de seguidores aparece depois das primeiras semanas de carreira.');
      const v = hist.map((x) => x.fans), max = Math.max(...v), min = Math.min(...v), d0 = hist[0].d, dn = hist[hist.length - 1].d;
      const X = (x) => ((x.d - d0) / Math.max(1, dn - d0)) * 100, Y = (x) => 96 - ((x.fans - min) / Math.max(1, max - min)) * 88;
      const data = (d) => U.fmtDate(d);
      const linha = hist.map((x) => `${U.round(X(x), 2)},${U.round(Y(x), 2)}`).join(' ');
      const dica = h('div.car-dica', { 'aria-live': 'polite' }), cur = h('div.car-cursor', h('i')), n = hist.length;
      let at = n - 1;
      const mostra = (i) => {
        at = U.clamp(i, 0, n - 1); const x = hist[at];
        area.style.setProperty('--x', X(x) + '%'); area.style.setProperty('--y', Y(x) + '%'); area.style.setProperty('--dx', -X(x) + '%');
        dica.replaceChildren(h('b', U.full(x.fans)), h('span', data(x.d))); area.classList.add('lendo');
      };
      const some = () => area.classList.remove('lendo');
      const ache = (e) => { const r = area.getBoundingClientRect(), t = d0 + ((e.clientX - r.left) / r.width) * (dn - d0); let m = 0; hist.forEach((x, i) => { if (Math.abs(x.d - t) < Math.abs(hist[m].d - t)) m = i; }); mostra(m); };
      const area = h('div.car-graf-area', {
        tabindex: '0', role: 'img', 'aria-label': `Seguidores de ${data(d0)} a ${data(dn)}: mínimo ${U.full(min)}, máximo ${U.full(max)}, agora ${U.full(v[n - 1])}. Use as setas para ler cada semana.`,
        html: `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polygon points="0,100 ${linha} 100,100"/><polyline points="${linha}"/></svg>`,
        onpointermove: ache, onpointerdown: ache, onpointerleave: (e) => { if (e.pointerType === 'mouse') some(); }, onblur: some,
        onkeydown: (e) => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); mostra(area.classList.contains('lendo') ? at + k : n - 1); } },
      }, cur, dica);
      return h('figure.car-graf', h('div.car-eixo.mono', h('span', U.num(max)), h('span', U.num(min))), area,
        h('figcaption.mono', h('span', data(d0)), h('span.meio', `últimas ${Math.max(1, Math.round((dn - d0) / 7))} semanas`), h('span', 'hoje')));
    },

    // ===================== FINANÇAS =====================
    t_financas(el, panel) {
      const st = S(), p = st.player, mc = UZ.Econ.monthlyCosts(), E = UZ.CFG.ECON, neg = p.money < 0;
      const cat = (c) => UZ.Econ.CAT[c] || c;
      const mov = (v) => h('b.car-val' + (v > 0 ? '.good' : ''), (v > 0 ? '+ ' : v < 0 ? '− ' : '') + U.money(Math.abs(v)));
      const barras = (chave, cls, pares, max) => UI.paginas(chave, pares.map(([k, v]) => h('div', h('span', k), h('b.mono', U.money(v)), h('i', { 'aria-hidden': 'true' }, h('u', { style: { width: U.round((v / Math.max(1, max)) * 100, 2) + '%' } })))), { cls: 'car-barras.' + cls });
      const uso = neg ? Math.min(1, p.money / E.creditLimit) : 0;

      const meses = () => {
        const soma = Object.keys(st.ledgerMonthly).sort().slice(-6).map((k) => { const m = st.ledgerMonthly[k]; return { k, m, tin: U.sum(Object.values(m.in)), tout: U.sum(Object.values(m.out)) }; });
        if (!soma.length) return UI.empty('Nenhuma movimentação ainda.');
        const teto = Math.max(1, ...soma.flatMap((x) => [x.tin, x.tout])), at = soma.find((x) => x.k === panel.mesFin) || soma[soma.length - 1];
        const mes = (k) => +k.slice(5) - 1, ord = (o) => Object.entries(o).sort((x, y) => y[1] - x[1]).map(([c, v]) => [cat(c), v]);
        const ent = ord(at.m.in), sai = ord(at.m.out), mx = Math.max(1, ...ent.concat(sai).map((x) => x[1]));
        const lado = (cls, nome, v, l) => h('div', h('p.car-leg.' + cls, nome, h('b.mono', U.money(v))), l.length ? barras('fin-' + cls + at.k, cls, l, mx) : h('p.muted', 'Nada.'));
        return [h('div.car-colunas', soma.map((x) => h('button' + (x === at ? '.on' : ''), { 'aria-pressed': x === at ? 'true' : 'false', 'aria-label': `${U.monthName(mes(x.k))} de ${x.k.slice(0, 4)}: entrou ${U.money(x.tin)}, saiu ${U.money(x.tout)}`, onclick: () => { panel.mesFin = x.k; panel.draw(); } },
          h('span.car-col', h('i.ent', { style: { height: (x.tin / teto) * 100 + '%' } }), h('i.sai', { style: { height: (x.tout / teto) * 100 + '%' } })),
          h('b', U.monthShort(mes(x.k)))))),
        h('div.car-balanco', h('h4', `${U.monthName(mes(at.k))} de ${at.k.slice(0, 4)}`), mov(at.tin - at.tout)),
        h('div.car-duo', lado('ent', 'Entrou', at.tin, ent), lado('sai', 'Saiu', at.tout, sai))];
      };
      const custos = () => { const cp = mc.parts.map((x) => [x.l, x.v]); return [h('div.car-balanco', h('h4', 'Todo mês'), h('b.car-val', U.money(mc.total))), barras('fin-custos', 'sai', cp, Math.max(...cp.map((x) => x[1])))]; };
      const extrato = () => st.ledger.length ? UI.paginas('fin-ext', st.ledger.slice(0, 60).map((t) => h('div.car-mov', h('span.q.mono', U.fmtDate(t.d, { short: true })), h('span.d', t.desc), mov(t.v))), { cls: 'car-extrato' }) : UI.empty('Nenhuma movimentação ainda.');

      el.append(h('div.fin.cheio',
        h('section.car-saldo' + (neg ? '.neg' : ''),
          h('div', h('h3.car-tit', 'Saldo'), h('b.car-num', U.money(p.money))),
          neg ? h('div.car-divida', h('div.car-uso', { role: 'img', 'aria-label': `${Math.round(uso * 100)}% do limite usado` }, h('i', { style: { transform: `scaleX(${uso})` } })),
            h('div.car-uso-leg.mono', h('span', Math.round(uso * 100) + '% do cheque especial'), h('span', `juros no dia 1: ${U.money(Math.abs(Math.round(Math.max(p.money, E.interestCap) * E.overdraftInterest)))}`))) : null,
          UI.nums([['Patrimônio', U.money(UZ.Econ.netWorth())], ['Royalties, dia 15', U.money(Math.round(p.royaltyPending || 0))], UZ.YouClip.canal().estado === 'ativo' ? ['YouClip, dia ' + UZ.CFG.YOUCLIP.dia, U.money(Math.floor(UZ.YouClip.canal().pend))] : null, ['Limite do cheque especial', U.money(Math.abs(E.creditLimit))],
            p.labelDeal && p.labelDeal.recoup > 0 ? ['Falta à gravadora', U.money(Math.round(p.labelDeal.recoup))] : null])),
        UI.abas('financas', [{ id: 'mes', t: 'Mês a mês', render: meses }, { id: 'custos', t: 'Custos fixos', render: custos }, { id: 'extrato', t: 'Extrato', render: extrato }])));
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
