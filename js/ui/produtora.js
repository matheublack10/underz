/* UNDERZ — PRODUTORA: a tela. Resumo e seis portas (artistas, projetos, funcionários, loja, ranking, calendário).
 * Tudo que não é uma dessas seis abre dentro da ficha ou numa janela, na hora em que faz sentido.
 * Nenhuma regra mora aqui: a tela lê e chama UZ.Prod e UZ.ProdIA. Faixa a faixa é a tela de projetos da carreira.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S(), P = () => UZ.Prod, IA = () => UZ.ProdIA, D = UZ.DATA.prod;
  const CU = UZ.CareerUI, { act, rosto, barra, passo, decide, dias } = CU.pa, pc = CU.pc;
  const curto = pc.curto, pl = pc.pl, hoje = () => S().time.day;
  const nomes = (l) => l.map(UZ.Chars.name).join(', ');
  const cx = () => U.money(Math.floor(P().pd().caixa));
  const estilo = (c) => (c.art.style ? pc.estilo(c.art.style) : '');
  const popN = (c) => Math.round(P().popDe(c));
  const trava = (t) => h('small.pd-trava', icon('cadeado'), t);
  /** botão de ação com preço e motivo do bloqueio à vista */
  const acao = (t, sub, bloq, go, cls) => h('button.pd-acao' + (bloq ? '.off' : '') + (cls ? '.' + cls : ''), { 'aria-disabled': bloq ? 'true' : null, onclick: () => (bloq ? UI.toast(bloq, 'bad') : go()) }, h('b', t), bloq ? trava(bloq) : sub ? h('small', sub) : null);
  /** na ficha de alguém, o motivo dispensa repetir o nome */
  const semNome = (t, c) => (t && t.startsWith(c.nome + ' ') ? maius(t.slice(c.nome.length + 1)) : t);
  const maius = (t) => t[0].toUpperCase() + t.slice(1);
  const caro = (v) => (P().pode(v) ? null : `O caixa não cobre ${U.money(v)}.`);
  const ops = (rot, l, at, go) => h('div.pd-ops', { role: 'radiogroup', 'aria-label': rot }, h('span', rot), h('div', l.map(([v, t]) => h('button' + (v === at ? '.on' : ''), { type: 'button', role: 'radio', 'aria-checked': String(v === at), onclick: () => go(v) }, t))));

  const SEC = [['artistas', 'Artistas', 'user'], ['projetos', 'Projetos', 'disco'], ['funcionarios', 'Funcionários', 'chat'], ['loja', 'Loja', 'loja'], ['ranking', 'Ranking', 'trofeu'], ['calendario', 'Calendário', 'cal']];

  const ProdUI = {
    panel: null,
    /** quanta coisa espera uma decisão sua */
    avisos() {
      const pd = P().pd(); if (!pd) return 0;
      return ProdUI.nProj() + ProdUI.nArt();
    },
    nProj: () => P().ativos().filter((p) => p.status === 'producao' && !p.auto && pc.resumo(p).tom === 'agora').length,
    nArt: () => Object.values(P().pd().contratos).filter((k) => k.fim - hoje() <= 30 || k.sat < 30).length,
    open(sec) {
      if (!P().minha()) return CU.open('produtora');
      if (ProdUI.panel && UI.stack.includes(ProdUI.panel)) { if (sec) ProdUI.vai(sec); return; }
      ProdUI.panel = UI.open({
        title: 'Produtora', cls: 'pd-ov', raw: true, sec: sec || null, sub: null,
        lista: (el) => ProdUI.projetos(el, ProdUI.panel),
        equipe: ProdUI.equipe, gente: ProdUI.gente, extras: ProdUI.extras, festa: ProdUI.festa,
        render: (el, panel) => {
          if (!P().minha()) { setTimeout(() => UI.close(panel)); return; }
          const corpo = h('main.pd-corpo');
          el.append(h('div.pd.cheio' + (panel.sec ? '.dentro' : ''), ProdUI.lado(panel), corpo));
          const s = panel.sec || 'artistas', t = SEC.find((x) => x[0] === s);
          if (!(s === 'projetos' && panel.sub && panel.sub !== 'hist')) corpo.append(h('header.pd-cab', h('button.pd-volta', { 'aria-label': 'Voltar para a produtora', onclick: () => ProdUI.vai(null) }, icon('back')), h('h2.disp', panel.sub === 'hist' ? 'Histórico' : t[1])));
          ProdUI[s](corpo, panel);
        },
      });
    },
    vai(sec, sub) { const p = ProdUI.panel; p.sec = sec; p.sub = sub || null; UI.troca(p.el); p.draw(); },
    projeto(pid) { ProdUI.open(); ProdUI.vai('projetos', pid); },

    // ===================== RESUMO =====================
    lado(panel) {
      const o = P().minha(), pd = o.pd, K = UZ.CFG.PROD.xp, r = P().resumo(), de = K[pd.nivel - 1], ate = K[pd.nivel], nA = ProdUI.nArt(), nP = ProdUI.nProj();
      const av = { artistas: nA, projetos: nP }, din = (k, v, c) => h('button' + (c ? '.' + c : ''), { onclick: ProdUI.contas }, h('span', k), h('b.mono', U.money(Math.round(v))));
      return h('aside.pd-lado',
        h('div.pd-topo', h('button.btn.icon-btn', { 'aria-label': 'Fechar', onclick: () => UI.close(panel) }, icon('back')), h('h1.disp', o.nome)),
        h('div.pd-nivel', h('span', 'Nível'), h('b', String(pd.nivel)), h('div', UI.bar(ate ? pd.xp - de : 1, ate ? ate - de : 1), h('small.mono', ate ? `${U.full(pd.xp)} / ${U.full(ate)} XP` : `${U.full(pd.xp)} XP, nível máximo`))),
        h('div.pd-caixa' + (pd.caixa < 0 ? '.ruim' : ''), h('span', 'Saldo'), h('b.mono', U.money(Math.floor(pd.caixa))), h('div', h('button', { onclick: () => ProdUI.dinheiro('aporte') }, 'Colocar'), h('button', { onclick: () => ProdUI.dinheiro('retirada') }, 'Retirar'))),
        h('div.pd-mes', { 'aria-label': 'Últimos 30 dias' }, din('Receitas', r.entra), din('Despesas', r.sai), din(r.lucro < 0 ? 'Prejuízo' : 'Lucro', Math.abs(r.lucro), r.lucro < 0 ? 'ruim' : 'ok')),
        h('p.pd-vagas', 'Artistas', h('b.mono', `${o.roster.length}/${P().limArt()}`)),
        h('nav.pd-nav', { 'aria-label': 'Produtora' }, SEC.map(([id, t, ic]) => h('button' + ((panel.sec || 'artistas') === id ? '.on' : ''), { 'aria-current': panel.sec === id ? 'page' : null, onclick: () => ProdUI.vai(id) }, icon(ic), h('span', t), av[id] ? h('i.badge', av[id]) : null))));
    },
    dinheiro(modo) {
      const poe = modo === 'aporte', teto = Math.max(0, Math.floor(poe ? S().player.money : P().pd().caixa));
      let v = Math.min(teto, poe ? 5000 : 2000);
      UI.modal((box, close) => {
        const c = passo('Valor (R$)', { id: 'pdv', v, min: 0, pulo: 1000, on: (x) => { v = x; } });
        const por = (f) => () => { v = Math.floor(teto * f); c.inp.value = String(v); };
        box.append(pc.topo(poe ? 'Colocar dinheiro' : 'Retirar dinheiro', poe ? `Sai da sua conta: você tem ${U.money(teto)}.` : `Vai para a sua conta. O caixa tem ${U.money(teto)}, e as contas fixas do mês são ${U.money(P().custos().total)}.`, close), c,
          h('div.pd-atalho', [[0.25, '25%'], [0.5, 'Metade'], [1, 'Tudo']].map(([f, t]) => h('button.btn.sm.ghost', { onclick: por(f) }, t))),
          h('div.prj-pe', h('button.btn.ghost', { onclick: close }, 'Cancelar'), h('button.btn.red', { onclick: () => { const r = P()[modo](v); if (r.ok) close(); act(r); } }, poe ? 'Colocar no caixa' : 'Retirar')));
      }, { cls: 'prj-modal' });
    },
    /** de onde veio e para onde foi */
    contas() {
      const NOME = { shows: 'Shows', streaming: 'Streams', eventos: 'Eventos', servicos: 'Serviços', projetos: 'Projetos', producao: 'Produção', clipe: 'Clipes', divulgacao: 'Divulgação', artistas: 'Artistas', adiantamentos: 'Adiantamentos', salarios: 'Salários', aluguel: 'Aluguel e contas', manutencao: 'Manutenção', equipamento: 'Equipamentos', estrutura: 'Obras', venda: 'Vendas de equipamento', multas: 'Multas', licenciamento: 'Licenciamento', patrocinio: 'Patrocínio' };
      const r = P().resumo(), l = Object.entries(r.por).sort((a, b) => b[1] - a[1]), c = P().custos();
      UI.modal((box, close) => {
        const lin = ([k, v]) => h('div', h('dt', NOME[k] || maius(k)), h('dd' + (v < 0 ? '.bad' : '.good'), U.money(v)));
        const col = (t, x) => h('div', h('h3', t), x.length ? h('dl.aco-efeitos', x.map(lin)) : h('p.small', 'Nada nos últimos 30 dias.'));
        box.append(pc.topo('Últimos 30 dias', `Contas fixas por mês: ${c.l.map(([k, v]) => `${k.toLowerCase()} ${U.money(v)}`).join(', ')}.`, close),
          h('div.pd-duas', col('Entrou', l.filter((x) => x[1] > 0)), col('Saiu', l.filter((x) => x[1] < 0).reverse())),
          h('div.prj-pe', h('button.prj-link.perigo', { onclick: () => { close(); ProdUI.encerra(); } }, 'Encerrar a produtora')));
      }, { cls: 'prj-modal.prj-largo.aco-modal' });
    },
    encerra() {
      const o = P().minha();
      decide('Encerrar a produtora?', 'Sem volta.', [['Artistas liberados', String(o.roster.length), o.roster.length ? 'bad' : ''], ['Projetos cancelados', String(P().ativos().length), P().ativos().length ? 'bad' : ''], ['Caixa', U.money(Math.floor(o.pd.caixa)), o.pd.caixa < 0 ? 'bad' : 'good']], () => act(P().fecha()), 'Encerrar', true);
    },

    // ===================== ARTISTAS =====================
    artistas(el, panel) {
      const o = P().minha(), pd = o.pd, lim = P().limArt(), itens = o.roster.map((id) => {
        const c = S().chars[id], k = pd.contratos[id];
        return { id, linha: [rosto(c, 'mini'), h('span.grow', h('b', c.nome), h('span.pd-sat' + (k.sat < 38 ? '.ruim' : k.sat < 55 ? '.meio' : ''), { role: 'img', 'aria-label': `Satisfação ${Math.round(k.sat)}%` }, h('i', { style: { width: Math.round(k.sat) + '%' } }))), UI.hearts(UZ.Rel.level(id))] };
      });
      itens.push({ id: 'mais', cls: 'pd-mais', linha: [icon('plus'), h('b.grow', 'Artistas'), h('span.fim.mono', `${o.roster.length}/${lim}`)] });
      el.append(UI.mestre('pd-art', { itens, volta: 'Artistas', ficha: (id) => (id === 'mais' ? ProdUI.procura() : ProdUI.artista(id, panel)) }));
    },
    procura() {
      const o = P().minha(), lim = P().limArt();
      if (o.roster.length >= lim) return h('div.pd-vazio', icon('cadeado'), h('h3', `Elenco cheio: ${o.roster.length} de ${lim}`), h('p', o.pd.nivel < 10 ? `Suba para o nível ${o.pd.nivel + 1} para ter mais 2 vagas, ou libere alguém do elenco.` : 'É o máximo que uma produtora comporta. Libere alguém para abrir vaga.'));
      const l = P().prospectos();
      if (!l.length) return h('p.pd-nada', 'Ninguém à vista este mês. Conheça gente nos rolês, nas batalhas e no Socialgram.');
      return UI.paginas('pd-prosp', l.map(({ c, via, lv }) => {
        const e = P().estima(c), bl = P().travaContrato(c);
        return h('button.pd-gente' + (bl ? '.off' : ''), { 'aria-disabled': bl ? 'true' : null, onclick: () => (bl ? UI.toast(bl, 'bad') : ProdUI.negocia(c)) }, rosto(c, 'mini'),
          h('span.grow', h('b', c.nome), h('small', [estilo(c), via].filter(Boolean).join(', ')), bl ? trava(bl) : null),
          h('span.pd-gn', h('b.mono', U.num(c.art.fans)), h('small', 'fãs')), h('span.pd-gn', h('b.mono', e ? `${e[0]} a ${e[1]}` : '?'), h('small', 'potencial')), lv ? UI.hearts(lv) : null);
      }), { cls: 'pd-lista' });
    },
    artista(id, panel) {
      const c = S().chars[id], a = c.art, pr = P(), k = pr.contrato(id), d = hoje(), e = pr.estima(c), v = pr.precoTreino(c), es = (chave, n) => { const w = pr.espera(k, chave, n); return w ? `Espere ${dias(w)}.` : null; };
      const folga = k.folga > d ? `De folga até ${curto(k.folga)}.` : null, energia = UZ.Time.hasEnergy(1) ? null : 'Sem energia hoje.', pj = pr.ativos().find((p) => p.artistas.includes(id)), sh = pr.pd().shows.filter((x) => x.char === id).sort((x, y) => x.d - y.d)[0];
      const por = pr.baseSat(id).l.sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, 4);
      return h('div.pd-ficha',
        h('header', rosto(c), h('div', h('h3.disp', c.nome), h('p', `${estilo(c)}, ${UZ.Chars.tierName(c).toLowerCase()}`), UI.hearts(UZ.Rel.level(id)))),
        h('div.pd-humor', h('b', pr.humor(id)), h('span.pd-pq', por.map(([t, x]) => h('span' + (x > 0 ? '.mais' : '.menos'), t)))),
        UI.nums([['Fãs', U.num(a.fans)], ['Habilidade', Math.round(a.skill)], e ? ['Potencial', `${e[0]}-${e[1]}`] : null, ['Cansaço', Math.round(k.cans) + '%', k.cans > 65 ? 'ruim' : ''], ['Investido', U.money(Math.round(k.total))], ['Rendeu', U.money(Math.round(k.rec)), k.rec >= k.total ? 'ok' : '']]),
        folga || pj || sh ? h('p.pd-agora', folga ? h('span', icon('moon'), folga) : null, pj ? h('button.prj-link', { onclick: () => ProdUI.vai('projetos', pj.id) }, icon('disco'), pj.title) : null, sh ? h('span', icon('show'), `Show ${curto(sh.d)}, ${UZ.World.poi(sh.poi).nome}`) : null) : null,
        h('div.pd-acoes',
          acao('Criar projeto', 'Single, EP, álbum ou SET', semNome(pr.travaProjeto([id]), c), () => ProdUI.criar({ id })),
          acao('Treinar', U.money(v), es('dTreino', 21) || caro(v), () => act(pr.treina(id))),
          acao('Divulgar', 'Campanha para ganhar público', es('dPromo', 14) || caro(200), () => ProdUI.divulga(c)),
          acao('Buscar show', '1 de energia', folga || es('dBusca', 14) || energia, () => act(pr.buscaShow(id))),
          acao('Conversar', '1 de energia', es('dConv', 10) || energia, () => act(pr.conversa(id))),
          acao('Dar folga', '14 dias', folga || (k.cans < 25 ? 'Está descansado(a).' : null), () => act(pr.folga(id))),
          acao('Estratégia', D.focos[k.foco], es('dFoco', 20), () => ProdUI.foco(c, k)),
          acao('Contrato', `Até ${U.fmtDate(k.fim)}`, null, () => ProdUI.contrato(c, k), k.fim - d <= 30 ? 'urge' : '')));
    },
    divulga(c) {
      const teto = Math.floor(Math.min(P().pd().caixa, 40000) / 100) * 100; let v = Math.min(teto, 800);
      UI.modal((box, close) => {
        const out = h('b.mono'), ga = h('b.mono'), upd = () => { const g = P().ganhoCampanha(c, v); out.textContent = U.money(v); ga.textContent = `${U.num(Math.round(g * 0.8))} a ${U.num(Math.round(g * 1.2))}`; };
        upd();
        box.append(pc.topo('Divulgar ' + c.nome, 'Quanto maior a verba, menos cada real rende.', close),
          h('input.prj-larga', { type: 'range', min: 200, max: Math.max(200, teto), step: 100, value: v, 'aria-label': 'Verba', style: `--v:${(v / teto) * 100}%`, oninput: (e) => { v = +e.target.value; e.target.style.setProperty('--v', (v / teto) * 100 + '%'); upd(); } }),
          h('dl.aco-efeitos', h('div', h('dt', 'Verba'), h('dd', out)), h('div', h('dt', 'Novos fãs'), h('dd', ga))),
          h('div.prj-pe', h('button.btn.ghost', { onclick: close }, 'Cancelar'), h('button.btn.red', { onclick: () => { close(); act(P().divulga(c.id, v)); } }, 'Lançar campanha')));
      }, { cls: 'prj-modal.aco-modal' });
    },
    foco(c, k) {
      const TX = { equilibrio: 'Um pouco de tudo', som: 'Evolui mais rápido, faz menos barulho', palco: 'Mais convites de show, cansa mais', redes: 'Público cresce entre lançamentos' };
      UI.modal((box, close) => box.append(pc.topo('Estratégia de ' + c.nome, k.aut ? 'O contrato dá liberdade: pode ouvir e não topar.' : null, close),
        h('div.pd-acoes', Object.entries(D.focos).map(([f, t]) => acao(t, TX[f], null, () => { close(); act(P().aconselha(c.id, f)); }, f === k.foco ? 'on' : '')))), { cls: 'prj-modal' });
    },
    termos: (t) => [['Fica com a produtora', Math.round(t.fatia * 100) + '%'], ['Investimento prometido', U.money(t.inv) + '/mês'], ['Decisões criativas', D.aut[t.aut]], ['Direitos das músicas', D.dir[t.dir]], ['Multa de rescisão', D.mul[t.mul]]],
    contrato(c, k) {
      const pr = P(), w = Math.max(0, (k.negDia || k.ini) + 30 - hoje()), cedo = w && k.fim - hoje() > 25;
      UI.modal((box, close) => box.append(pc.topo('Contrato de ' + c.nome, `De ${U.fmtDate(k.ini)} a ${U.fmtDate(k.fim)}.`, close),
        h('dl.aco-efeitos', ProdUI.termos(k).concat([['Investido neste mês', U.money(Math.round(k.mes))]]).map(([a, b]) => h('div', h('dt', a), h('dd', b)))),
        h('div.pd-acoes', acao(k.fim - hoje() <= 60 ? 'Renovar' : 'Renegociar', 'Conta a partir de hoje', cedo ? `Mexeram nele há pouco. Espere ${dias(w)}.` : null, () => { close(); ProdUI.negocia(c, k); }),
          acao('Rescindir', `Multa de ${U.money(pr.multa(c.id))}`, caro(pr.multa(c.id)), () => { close(); decide(`Dispensar ${c.nome}?`, 'O contrato acaba hoje.', [['Multa', U.money(pr.multa(c.id)), 'bad'], ['Músicas já lançadas', ['Param de render para a casa', 'Rendem metade', 'Continuam rendendo'][k.dir]]], () => act(pr.rescinde(c.id)), 'Rescindir', true); }, 'perigo'))), { cls: 'prj-modal.aco-modal' });
    },
    /** mesa de negociação: você propõe, o artista aceita, recusa ou devolve com mudanças */
    negocia(c, k) {
      const pr = P(), t = k ? { adv: Math.round(pr.padrao(c).adv * 0.6 / 100) * 100, meses: k.meses, fatia: k.fatia, inv: k.inv, aut: k.aut, dir: k.dir, mul: k.mul } : pr.proposta(c);
      let fala = null, novo = null;
      UI.modal((box, close) => {
        const manda = () => {
          const r = pr.negocia(c.id, t); if (!r.ok) return UI.toast(r.msg, 'bad');
          if (r.st === 'contra') { novo = Object.keys(r.contra).filter((x) => r.contra[x] !== t[x]); Object.assign(t, r.contra); fala = `${c.nome} devolveu com mudanças. Aceite como está ou ajuste e proponha de novo.`; draw(); UI.refresh(); return; }
          close(); UI.res({ ok: r.st === 'aceita', msg: r.msg }); UZ.Game.save();
        };
        const m = (x) => (novo && novo.includes(x) ? '.mudou' : '');
        const draw = () => {
          const e = pr.estima(c);
          box.replaceChildren(pc.topo(k ? 'Novo contrato' : 'Proposta de contrato', null, close),
            h('div.pd-neg-c', rosto(c), h('div', h('b', c.nome), h('small', `${U.num(c.art.fans)} fãs, popularidade ${popN(c)}, habilidade ${Math.round(c.art.skill)}${e ? `, potencial ${e[0]} a ${e[1]}` : ''}`), UI.hearts(UZ.Rel.level(c.id)))),
            fala ? h('p.pd-fala', fala) : '',
            h('div.pd-neg', h('div' + m('adv'), passo('Adiantamento (R$)', { id: 'adv', v: t.adv, min: 0, pulo: 200, on: (v) => { t.adv = Math.max(0, Math.round(v)); } })), h('div' + m('fatia'), passo('Parte da produtora (%)', { id: 'fat', v: Math.round(t.fatia * 100), min: 5, pulo: 1, on: (v) => { t.fatia = U.clamp(Math.round(v), 5, 60) / 100; } })),
              h('div' + m('inv'), passo('Investimento por mês (R$)', { id: 'inv', v: t.inv, min: 0, pulo: 50, on: (v) => { t.inv = Math.max(0, Math.round(v)); } })),
              h('div' + m('meses'), ops('Duração', [6, 12, 18, 24].map((x) => [x, x + ' meses']), t.meses, (v) => { t.meses = v; draw(); })), h('div' + m('aut'), ops('Decisões criativas', [[0, 'Você'], [1, 'Os dois'], [2, 'Artista']], t.aut, (v) => { t.aut = v; draw(); })),
              h('div' + m('dir'), ops('Direitos das músicas', [[0, 'Do artista'], [1, 'Divididos'], [2, 'Da casa']], t.dir, (v) => { t.dir = v; draw(); })), h('div' + m('mul'), ops('Multa de rescisão', D.mul.map((x, i) => [i, x]), t.mul, (v) => { t.mul = v; draw(); }))),
            h('div.prj-pe', h('p.small', `Caixa: ${cx()}`), h('button.btn.ghost', { onclick: close }, 'Desistir'), h('button.btn.red', { onclick: manda }, novo ? 'Fechar assim' : 'Propor')));
        };
        draw();
      }, { cls: 'prj-modal.prj-largo' });
    },

    // ===================== PROJETOS =====================
    projetos(el, panel) {
      if (panel.sub === 'hist') return ProdUI.historico(el);
      if (panel.sub && UZ.Music.proj(panel.sub)) return CU.project(el, panel, panel.sub);
      panel.sub = null;
      const l = P().ativos().sort((a, b) => (a.releaseDay || 1e9) - (b.releaseDay || 1e9) || a.created - b.created), sv = P().pd().servicos, tr = P().travaProjeto([]);
      el.append(h('div.pd-botoes', h('button.btn.red' + (tr ? '.off' : ''), { onclick: () => (tr ? UI.toast(tr, 'bad') : ProdUI.criar({})) }, icon('plus'), 'Criar projeto'), h('button.btn', { onclick: () => ProdUI.vai('projetos', 'hist') }, 'Histórico'), h('span.mono', `${P().ocupando()}/${P().capProj()} em produção`)));
      if (!l.length && !sv.length) return el.append(h('p.pd-nada', P().minha().roster.length ? 'Nenhum projeto em andamento.' : 'Contrate um artista para começar o primeiro projeto.'));
      el.append(UI.paginas('pd-proj', l.map((pj) => {
        const r = pc.resumo(pj), falta = P().esperaConvite(pj), pr = pj.tracks.filter((t) => UZ.Music.trackStage(t) === 'pronta').length;
        return h('div.prj', h('button.prj-disco', { onclick: () => pc.abrir(panel, pj.id) }, CU.capa(pj, 'm'),
          h('span.prj-disco-t', h('span.prj-nome.disp', pj.title), h('span.prj-meta', `${pc.tipo(pj.type)}, ${nomes(pj.artistas)}`),
            pj.auto && pj.status === 'producao' ? h('span.prj-passo', icon('clock'), 'Com a equipe') : h('span.prj-passo.' + (falta ? 'espera' : r.tom), icon(falta ? 'clock' : { data: 'cal', agora: 'seta', espera: 'clock' }[r.tom]), falta ? `Esperando ${pl(falta, 'resposta', 'respostas')}` : r.txt),
            h('span.prj-prog', pj.status === 'agendado' ? null : pc.barra(UZ.Music.projectProgress(pj)), h('span.mono', `${pj.status === 'agendado' ? '' : pc.contagem(pj, pr) + ', '}investido ${U.money(Math.round(pj.spent))}`)))));
      }).concat(sv.map((x) => h('div.pd-serv', icon(D.servicos[x.tipo].tipo === 'som' ? 'sound' : 'camera'), h('span.grow', h('b', `${D.servicos[x.tipo].nome} para ${x.cliente}`), h('small', `Serviço, entrega ${pc.falta(x.due)}`)), h('b.mono', U.money(x.valor)),
        h('button.prj-link.perigo', { onclick: () => decide('Cancelar o serviço?', x.cliente, [['Multa', U.money(Math.round(x.valor * 0.15)), 'bad'], ['Custo já pago', U.money(x.custo), 'bad']], () => act(P().cancelaServico(x.id)), 'Cancelar serviço', true) }, 'Cancelar')))), { cls: 'prj-lista' }));
    },
    historico(el) {
      const l = Object.values(S().prodProjects).filter((p) => p.status === 'lancado').sort((a, b) => b.releaseDay - a.releaseDay);
      el.append(h('button.prj-volta', { onclick: () => ProdUI.vai('projetos') }, icon('back'), 'Projetos em andamento'));
      if (!l.length) return el.append(h('p.pd-nada', 'Nada lançado ainda.'));
      el.append(h('div.pd-hist-cab', { 'aria-hidden': 'true' }, ['Projeto', 'Reproduções', 'Receita', 'Lucro'].map((x) => h('span', x))), UI.paginas('pd-hist', l.map((p) => { const rec = Math.round(p.rec || 0), lu = rec - Math.round(p.spent); return h('div.pd-hist', CU.capa(p, 'p'), h('span.grow', h('b', p.title), h('small', nomes(p.artistas))), h('span.mono', { 'data-r': 'Reproduções' }, U.num(p.tot || 0)), h('span.mono', { 'data-r': 'Receita' }, U.money(rec)), h('span.mono' + (lu < 0 ? '.bad' : '.good'), { 'data-r': 'Lucro' }, U.money(lu))); }), { cls: 'pd-lista' }));
    },
    /** formato, quem participa e, no SET, quem vem de fora e em que ordem. Depois segue na ficha comum de projeto */
    criar(o) {
      const pr = P(), casa = pr.minha(), st = { type: o.type || 'single', ids: o.id ? [o.id] : [], fora: [], titulo: '' }; let q = '';
      const series = [...new Map(Object.values(S().prodProjects).filter((p) => p.type === 'set' && p.status === 'lancado').sort((a, b) => a.releaseDay - b.releaseDay).map((p) => { const b = p.title.replace(/\s*Vol\.? ?\d+$/i, ''); return [b, p]; })).entries()].slice(-3);
      const prox = (b) => { let n = 1; Object.values(S().prodProjects).forEach((p) => { if (p.title.replace(/\s*Vol\.? ?\d+$/i, '') === b && p.status !== 'cancelado') { const m = p.title.match(/Vol\.? ?(\d+)$/i); n = Math.max(n, m ? +m[1] : 1); } }); return `${b} Vol. ${n + 1}`; };
      UI.modal((box, close) => {
        const draw = () => {
          const set = st.type === 'set', todos = st.ids.concat(st.fora), tem = (id) => todos.includes(id);
          const poe = (id, fora) => { const l = fora ? st.fora : st.ids; if (!set) st.ids = [id]; else if (l.includes(id)) l.splice(l.indexOf(id), 1); else if (todos.length >= 8) return UI.toast('Oito é o máximo num SET.', 'bad'); else l.push(id); draw(); };
          const lin = (c, fora, x) => { const bl = fora ? null : semNome(pr.travaProjeto([c.id]), c); return h('button.pd-gente' + (tem(c.id) ? '.on' : '') + (bl ? '.off' : ''), { 'aria-pressed': String(tem(c.id)), onclick: () => (bl ? UI.toast(bl, 'bad') : poe(c.id, fora)) }, rosto(c, 'mini'), h('span.grow', h('b', c.nome), h('small', fora ? [c.art.labelId && S().orgs[c.art.labelId] ? S().orgs[c.art.labelId].nome : 'Independente', U.num(c.art.fans) + ' fãs'].join(', ') : `${estilo(c)}, habilidade ${Math.round(c.art.skill)}`), bl ? trava(bl) : null), fora ? h('span.pd-gn', h('b.mono', U.money(pr.cacheSet(c))), h('small', 'cachê')) : null, set && tem(c.id) ? h('i.badge', todos.indexOf(c.id) + 1) : null); };
          const dentro = casa.roster.map((id) => S().chars[id]).sort((a, b) => !!pr.travaProjeto([a.id]) - !!pr.travaProjeto([b.id])), fora = set ? pr.convidaveis().sort((a, b) => (b.c.art.labelId === o.org) - (a.c.art.labelId === o.org)).filter((x) => !q || x.c.nome.toLowerCase().includes(q)).map((x) => x.c) : [];
          const alt = () => Math.max(190, innerHeight * 0.9 - (innerWidth < 641 ? 400 : 360));
          const de = h('div.pd-duas' + (set ? '' : '.uma'), h('div', h('h3', set ? 'Do elenco' : 'Artista'), dentro.length ? UI.paginas('pd-cr-a', dentro.map((c) => lin(c)), { cls: 'pd-lista', alt }) : h('p.small', 'Ninguém no elenco.')),
            set ? h('div', h('h3', 'De fora'), fora.length ? UI.paginas('pd-cr-f', fora.map((c) => lin(c, true)), { cls: 'pd-lista', alt }) : h('p.small', 'Ninguém disponível agora.')) : null);
          const cust = U.sum(st.fora, (id) => pr.cacheSet(S().chars[id])), qm = set && todos.length > 1 ? pr.quimica(todos) : 0;
          box.replaceChildren(pc.topo('Criar projeto', set ? (todos.length > 1 ? `${todos.length} artistas, clima ${qm > 0.35 ? 'ótimo' : qm > 0 ? 'bom' : qm > -0.2 ? 'neutro' : 'pesado'}${cust ? `, cachês de ${U.money(cust)}` : ''}. A ordem do toque é a ordem dos versos.` : 'Escolha três ou mais, na ordem dos versos.') : null, close),
            h('div.pd-tipos', { role: 'radiogroup', 'aria-label': 'Formato' }, ['single', 'ep', 'album', 'set'].map((t) => h('button' + (t === st.type ? '.on' : ''), { role: 'radio', 'aria-checked': String(t === st.type), onclick: () => { st.type = t; if (t !== 'set') { st.ids = st.ids.slice(0, 1); st.fora = []; } draw(); } }, h('b.disp', pc.tipo(t))))),
            set && series.length ? h('div.pd-serie', h('span', 'Continuar série'), series.map(([b]) => h('button' + (st.titulo === prox(b) ? '.on' : ''), { onclick: () => { st.titulo = st.titulo === prox(b) ? '' : prox(b); draw(); } }, prox(b)))) : '', de,
            h('div.prj-pe', h('button.btn.ghost', { onclick: close }, 'Cancelar'), h('button.btn.red' + (st.ids.length && (!set || todos.length > 2) ? '' : '.off'), { onclick: () => {
              if (!st.ids.length) return UI.toast(set ? 'Precisa de pelo menos um artista seu.' : 'Escolha o artista.', 'bad'); if (set && todos.length < 3) return UI.toast('Um SET precisa de três ou mais artistas.', 'bad');
              close(); CU.newProject(ProdUI.panel, { type: st.type, ids: st.ids, fora: st.fora, titulo: st.titulo, style: S().chars[st.ids[0]].art.style || 'trap', pronto: (pj) => ProdUI.projeto(pj.id) });
            } }, 'Continuar')));
        };
        draw();
      }, { cls: 'prj-modal.prj-largo' });
    },
    // ---------- encaixes na tela de projeto ----------
    equipe(pj, act2) {
      if (pj.status !== 'producao') return null;
      if (pj.auto) return h('div.pd-auto', h('b', `A equipe está tocando, no plano ${pj.auto}.`), h('button.prj-link', { onclick: () => act2(P().setAuto(pj.id, null)) }, 'Assumir o projeto'));
      return h('button.prj-link', { onclick: () => {
        const bl = P().capAuto() ? null : 'Precisa de um produtor musical ou de um diretor executivo.';
        if (bl) return UI.toast(bl, 'bad');
        UI.modal((box, close) => box.append(pc.topo('Deixar com a equipe', 'Eles tocam do ponto em que está até o lançamento.', close), h('div.pd-acoes', acao('Enxuto', 'Feito em casa, até 10% do caixa livre', null, () => { close(); act2(P().setAuto(pj.id, 'enxuto')); }), acao('Caprichado', 'Profissionais de fora e clipe, até 28% do caixa livre', null, () => { close(); act2(P().setAuto(pj.id, 'caprichado')); }))), { cls: 'prj-modal' });
      } }, icon('seta'), 'Deixar com a equipe');
    },
    gente(pj, act2) {
      const l = pj.artistas.concat(Object.keys(pj.conv || {}).filter((x) => pj.conv[x].st === 'nao')), w = pj.pesos || {};
      return h('div.prj', UI.paginas('pd-gente-' + pj.id, l.map((id, i) => {
        const c = S().chars[id], v = pj.conv && pj.conv[id], fora = v && v.st === 'nao', n2 = v ? Math.round(v.fee * 1.7 / 50) * 50 : 0;
        return h('div.pd-gente' + (fora ? '.off' : ''), rosto(c, 'mini'), h('span.grow', h('b', `${fora ? '' : i + 1 + '. '}${c.nome}`), h('small', v ? { espera: `Convite enviado, cachê de ${U.money(v.fee)}`, sim: `Confirmado, cachê de ${U.money(v.fee)}`, nao: 'Não topou' }[v.st] : 'Do elenco')),
          w[id] ? h('span.pd-gn', h('b.mono', String(w[id]).replace('.', ',') + 'x'), h('small', 'peso')) : null,
          fora && !v.dobro && pj.status === 'producao' && pj.tracks.every((t) => t.vocal == null) ? h('button.btn.sm', { onclick: () => act2(P().reconvida(pj.id, id)) }, `Oferecer ${U.money(n2)}`) : null,
          !fora && i && pj.status === 'producao' ? h('button.btn.sm.ghost', { 'aria-label': `Subir ${c.nome} na ordem`, onclick: () => { P().sobe(pj.id, id); UI.refresh(); } }, 'Subir') : null);
      }), { cls: 'pd-lista' }));
    },
    extras(pj, act2, linha) {
      return Object.entries(D.pecas).filter(([, x]) => !x.grande || pj.type === 'album' || pj.type === 'set' || pj.type === 'ep').map(([k, x]) => {
        const f = (pj.pecas || {})[k], p = P().precoPeca(k), ok = f && f.due <= hoje();
        return linha(!!ok, x.nome, f ? (ok ? `Qualidade ${f.q}.` : `Em produção até ${curto(f.due)}.`) : x.ganho, f ? null : h('button.btn.sm' + (P().pode(p.v) ? '' : '.off'), { onclick: () => act2(P().fazPeca(pj.id, k)) }, `Fazer por ${U.money(p.v)}`));
      });
    },
    festa(pj) {
      const F = P().festas, at = pj.festa || 0;
      return h('div.pd-festa', h('h3', 'Evento de lançamento'), h('div.pd-acoes', F.map((f, i) => (f ? acao(f.nome, `${U.money(f.custo)}, perto de ${U.full(P().publicoFesta(pj, i))} pessoas`, i === at ? null : caro(f.custo - (F[at] ? F[at].custo : 0)), () => { act(P().poeFesta(pj.id, i)); }, i === at ? 'on' : '') : acao('Sem evento', 'Só nas plataformas', null, () => act(P().poeFesta(pj.id, 0)), at ? '' : 'on')))));
    },

    // ===================== FUNCIONÁRIOS =====================
    funcionarios(el) {
      const pd = P().pd(), lim = P().limFunc(), itens = pd.func.map((f) => ({ id: f.id, linha: [h('span.pd-ic', icon(D.func[f.role].icon)), h('span.grow', h('b', f.nome), h('small', D.func[f.role].nome)), h('span.fim', Math.round(f.skill))] }));
      itens.push({ id: 'mais', cls: 'pd-mais', linha: [icon('plus'), h('b.grow', 'Contratar'), h('span.fim.mono', `${pd.func.length}/${lim}`)] });
      el.append(UI.mestre('pd-func', { itens, volta: 'Funcionários', ficha: (id) => {
        if (id === 'mais') {
          if (pd.func.length >= lim) return h('div.pd-vazio', icon('cadeado'), h('h3', `Equipe cheia: ${pd.func.length} de ${lim}`), h('p', 'Sobe junto com o nível da produtora.'));
          return UI.paginas('pd-vagas', P().vagas().map((f) => { const F = D.func[f.role], bl = caro(f.sal); return h('div.pd-gente', h('span.pd-ic', icon(F.icon)), h('span.grow', h('b', f.nome), h('small', `${F.nome}, ${pl(f.exp, 'ano', 'anos')} de estrada`), h('small.pd-faz', F.faz)), h('span.pd-gn', h('b.mono', Math.round(f.skill)), h('small', 'habilidade')), h('button.btn.sm' + (bl ? '.off' : ''), { onclick: () => (bl ? UI.toast(bl, 'bad') : act(P().contrataFunc(f.id))) }, h('span', 'Contratar', h('small', `${U.money(f.sal)}/mês`)))); }), { cls: 'pd-lista' });
        }
        const f = pd.func.find((x) => x.id === id), F = D.func[f.role], au = pd.auto;
        const liga = (k, t) => h('label.pd-liga', h('input', { type: 'checkbox', checked: au[k], onchange: (e) => { au[k] = e.target.checked; UZ.Game.save(); } }), t);
        return h('div.pd-ficha', h('header', h('span.pd-ic.g', icon(F.icon)), h('div', h('h3.disp', f.nome), h('p', F.nome))), h('p', F.faz + '.'),
          UI.nums([['Habilidade', Math.round(f.skill)], ['Experiência', pl(f.exp, 'ano', 'anos')], ['Dá conta de', pl(P().limite(f), 'artista', 'artistas')], ['Salário', U.money(f.sal)], ['Humor', f.moral >= 65 ? 'Bem' : f.moral >= 40 ? 'Morno' : 'Quer sair', f.moral < 40 ? 'ruim' : '']]),
          f.role === 'executivo' ? h('div.pd-pref', h('h3', 'O que pode decidir sozinho'), liga('treino', 'Treinar o elenco'), liga('folga', 'Dar folga a quem está no limite'), liga('renova', 'Renovar contratos'), passo('Limite de gasto por mês (R$)', { id: 'teto', v: au.teto, min: 0, pulo: 500, on: (v) => { au.teto = Math.max(0, v); } })) : null,
          h('button.prj-link.perigo', { onclick: () => decide(`Demitir ${f.nome}?`, F.nome, [['Acerto', U.money(Math.round(f.sal * 0.5)), 'bad']], () => act(P().demite(f.id)), 'Demitir', true) }, 'Demitir'));
      } }));
    },

    // ===================== LOJA =====================
    loja(el) {
      const pd = P().pd();
      const linha = (ic, nome, sub, tem, nv, preco, compra, extra) => {
        const alto = pd.nivel < nv, falta = !tem && !alto && !P().pode(preco);
        return h('div.pd-item' + (tem ? '.tem' : alto ? '.off' : ''), h('span.pd-ic', icon(ic)), h('span.grow', h('b', nome), sub), h('span.pd-dir', tem ? h('span.pd-seu', icon('check'), tem) : null, extra,
          compra ? (alto ? h('span.pd-nv', icon('cadeado'), 'Nível ' + nv) : h('button.btn.sm' + (falta ? '.off' : ''), { onclick: () => (falta ? UI.toast(`Faltam ${U.money(preco - Math.floor(pd.caixa))} no caixa.`, 'bad') : compra()) }, U.money(preco))) : null));
      };
      const equip = () => UI.paginas('pd-eq', Object.entries(D.cats).flatMap(([k, c]) => [h('h3.pd-cat.pag-cola', c.nome, h('small', c.ben))].concat(D.equip.filter((e) => e.cat === k).map((e) => {
        const tem = pd.equip.includes(e.id);
        return linha(c.icon, e.nome, h('small', 'Qualidade ', h('b.mono', e.q)), tem ? 'Seu' : null, e.nv, e.preco, tem ? null : () => act(P().compraEquip(e.id)), tem ? h('button.prj-link', { onclick: () => UI.ask(`Vender ${e.nome}?`, `Volta ${U.money(Math.round(e.preco * UZ.CFG.PROD.venda))} para o caixa.`, () => act(P().vendeEquip(e.id)), { yes: 'Vender' }) }, 'Vender') : null);
      }))), { cls: 'pd-lista' });
      const estr = () => UI.paginas('pd-es', D.estr.map((e) => {
        const l = pd.estr.filter((x) => x.id === e.id), obra = l.find((x) => x.pronto > hoje()), n = l.length;
        return linha(e.icon, e.nome, [h('small', e.ben), h('small', `Obra de ${e.dias} dias, manutenção ${U.money(e.man)}/mês`)], n ? (obra ? `Em obra até ${curto(obra.pronto)}` : e.max > 1 ? `${n} de ${e.max}` : 'Pronta') : null, P().nivelEstr(e.id), P().precoEstr(e.id), n < e.max ? () => act(P().constroi(e.id)) : null);
      }), { cls: 'pd-lista' });
      el.append(UI.abas('pd-loja', [{ id: 'eq', t: 'Equipamentos', render: equip }, { id: 'es', t: 'Estrutura', render: estr }]));
    },

    // ===================== RANKING =====================
    ranking(el) {
      const eu = P().minha();
      el.append(UI.paginas('pd-rank', IA().lista().map((o) => {
        const meu = o.id === eu.id, r = meu ? 0 : IA().rel(eu.id, o.id);
        const l = [h('b.pd-pos.mono', o.pd.pos), h('b.grow', o.nome), meu ? h('span.pd-voce', 'Você') : ProdUI.relBar(r)];
        return meu ? h('div.pd-rk.meu', l) : h('button.pd-rk', { onclick: () => ProdUI.outra(o) }, l);
      }), { cls: 'pd-lista.pd-rank' }));
    },
    relBar: (r) => h('span.pd-rel' + (r < 0 ? '.neg' : ''), { role: 'img', 'aria-label': `Relação: ${IA().faixa(r)}` }, h('i', { style: { width: Math.abs(r) / 2 + '%' } })),
    outra(o) {
      const eu = P().minha(), r = IA().rel(eu.id, o.id), m = IA().mem(eu.id, o.id), cf = IA().comigo(o.id), al = IA().aliadas(eu.id, o.id);
      UI.modal((box, close) => {
        const faz = (id, arg) => { const x = IA().fazer(o.id, id, arg); close(); UI.res({ ok: x.ok && x.bom !== false, msg: x.msg }); UZ.Game.save(); if (UI.stack.includes(ProdUI.panel) && P().minha()) ProdUI.outra(o); };
        const lista = (t, sub, l) => { close(); UI.modal((b, c2) => b.append(pc.topo(t, sub, c2), l.length ? UI.paginas('pd-esc', l.map((f) => f(c2)), { cls: 'pd-lista', alt: () => innerHeight * 0.9 - 260 }) : h('p.small', 'Ninguém disponível.')), { cls: 'prj-modal' }); };
        const go = { set: () => { close(); ProdUI.criar({ type: 'set', org: o.id }); }, romper: () => { close(); decide(`Romper com ${o.nome}?`, 'Acordos e aliança acabam agora.', [['Relação', 'Cai bastante', 'bad']], () => faz('romper'), 'Romper', true); },
          passe: () => lista(`Elenco da ${o.nome}`, `Caixa: ${cx()}. Além do passe, o artista pede adiantamento.`, IA().transferiveis(o).map(({ c, v }) => (c2) => h('button.pd-gente' + (P().pode(v) ? '' : '.off'), { onclick: () => { if (!P().pode(v)) return UI.toast(caro(v), 'bad'); c2(); faz('passe', c.id); } }, rosto(c, 'mini'), h('span.grow', h('b', c.nome), h('small', `${estilo(c)}, ${U.num(c.art.fans)} fãs`)), h('span.pd-gn', h('b.mono', U.money(v)), h('small', 'passe'))))),
          contratar: () => lista('Clipe para qual projeto?', null, P().ativos().filter((p) => !p.clip).map((p) => (c2) => h('button.pd-gente', { onclick: () => { c2(); faz('contratar', p.id); } }, CU.capa(p, 'p'), h('span.grow', h('b', p.title), h('small', nomes(p.artistas)))))) };
        box.append(pc.topo(o.nome, null, close), h('div.pd-faixa', h('b', al ? 'Aliada' : IA().faixa(r)), ProdUI.relBar(r)), cf ? h('p.pd-fala', `Em conflito: ${cf.causa}`) : '',
          m.length ? h('ul.pd-mem', m.slice(0, 3).map((x) => h('li' + (x.v < 0 ? '.menos' : '.mais'), h('span', x.t), h('small', U.since(x.d))))) : '',
          h('div.pd-acoes', IA().acoes(o).map((a) => acao(a.t, a.d, a.bloq, go[a.id] || (() => faz(a.id)), a.id === 'romper' ? 'perigo' : ''))));
      }, { cls: 'prj-modal.prj-largo' });
    },

    // ===================== CALENDÁRIO =====================
    calendario(el) {
      const l = P().calendario();
      if (!l.length) return el.append(h('p.pd-nada', 'Nada marcado. Lançamentos, gravações e shows aparecem aqui sozinhos.'));
      el.append(UI.paginas('pd-cal', l.map((x) => h('div.pd-cal', h('span.pd-dia', h('small', U.dname(x.d)), h('b.mono', String(U.dom(x.d)).padStart(2, '0')), h('small', U.mname(x.d))), icon(x.ic), h('span.grow', h('b', x.t), h('small', [x.q.length ? nomes(x.q) : null, x.s].filter(Boolean).join('. '))), h('span.fim', pc.falta(x.d)))), { cls: 'pd-lista' }));
    },
  };
  UZ.ProdUI = ProdUI;
})(typeof window !== 'undefined' ? window : globalThis);
