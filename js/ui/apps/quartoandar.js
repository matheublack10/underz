/* UNDERZ — app do celular: Quarto Andar (aluguel de casas). As casas estão em js/data/catalog.js; a foto é a mesma do ambiente. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, act = Phone.act, L = UZ.Lojas;

  const foto = (hm) => h('span.qan-casa', h('img', { src: UZ.Ambiente.CENAS[hm.scene], alt: '', draggable: 'false' }));
  const dado = (l, ...v) => h('div', h('dt', l), h('dd', ...v));
  const simMudar = (hm) => L.simula((p) => { p.money -= hm.rent * 2; p.homeId = hm.id; });
  /** aviso quando as roupas não cabem no lugar novo */
  const aperto = (hm) => { const n = UZ.Econ.guarda().tem; return n > hm.roupas && `No guarda-roupa cabem ${hm.roupas} peças e você tem ${n}. Nada se perde, mas você só compra roupa de novo quando abrir vaga.`; };
  const acaba = (cur) => cur.kind === 'aluguel' && `O aluguel de ${cur.nome} acaba.`;

  function alugar(hm) {
    const cur = UZ.Econ.home();
    L.confirma({
      titulo: 'Alugar?', nome: hm.nome, arte: foto(hm), sim: simMudar(hm), botao: `Alugar por ${U.money(hm.rent)}/mês`,
      notas: [
        `Entrada de ${U.money(hm.rent * 2)} agora (2 aluguéis). Ela não volta quando você sai.`,
        `Aluguel de ${U.money(hm.rent)} todo dia ${UZ.CFG.ECON.billsDay}.`,
        hm.estudio && `Com o estúdio, toda música sua lançada enquanto você mora lá ganha ${hm.estudio} pontos de qualidade.`,
        'A mudança é na hora.', acaba(cur), aperto(hm),
        `Com dívida maior que ${U.money(-UZ.CFG.ECON.evictionDebt)}, você corre risco de despejo.`,
      ],
      ok: () => act(UZ.Econ.rentHome(hm.id)),
    });
  }
  function voltar(hm) {
    L.confirma({
      titulo: 'Voltar para a casa dos seus pais?', nome: hm.nome, arte: foto(hm), sim: simMudar(hm), botao: 'Voltar para casa',
      notas: ['Economiza muito, mas pesa na independência e no estilo.', acaba(UZ.Econ.home()), aperto(hm)],
      ok: () => act(UZ.Econ.moveTo(hm.id)),
    });
  }

  function botao(hm, aqui) {
    if (aqui) return h('p.qan-selo', icon('casa'), 'Você mora aqui');
    const E = UZ.Econ, falta = hm.rent * 2 - S().player.money, off = (fn, t, p) => h('button.btn.off', { onclick: () => act(fn()) }, h('span', t, h('small', p)));
    if (hm.kind === 'familia') {
      const aceita = UZ.Rel.contacts().some((x) => x.c.role === 'familia' && (x.c.sub === 'mãe' || x.c.sub === 'pai') && x.lv >= 2);
      if (!aceita) return off(() => E.moveTo(hm.id), 'Eles não aceitam agora', 'melhore a relação com seus pais');
    } else if (falta > 0) return off(() => E.rentHome(hm.id), L.falta(falta), 'para pagar a entrada');
    if (E.semVaga(hm)) return off(() => (hm.kind === 'familia' ? E.moveTo(hm.id) : E.rentHome(hm.id)), 'Seus carros não cabem', 'venda no MyCar antes');
    return h('button.btn', { onclick: () => (hm.kind === 'familia' ? voltar : alugar)(hm) }, hm.kind === 'familia' ? 'Voltar para casa' : 'Alugar');
  }
  function anuncio(hm) {
    const aqui = UZ.Econ.home().id === hm.id, { antes, depois } = simMudar(hm), muda = depois.life - antes.life;
    return h('article.qan-anuncio' + (aqui ? '.aqui' : ''), foto(hm),
      h('div.qan-topo', h('h3', hm.nome), h('p.qan-preco', hm.rent ? [h('b', U.money(hm.rent)), 'por mês'] : h('b', 'Sem aluguel'))),
      h('p.qan-desc', hm.desc),
      h('dl.qan-dados',
        dado('Conforto', h('b', hm.comfort), ' de 10'),
        dado('Life Style', aqui ? h('b', '+' + hm.ls) : h('b' + (muda >= 0 ? '.good' : '.bad'), L.s1(muda))),
        dado('Garagem', hm.vagas ? [h('b', hm.vagas), hm.vagas === 1 ? ' carro' : ' carros'] : 'não tem'),
        dado('Roupas', h('b', hm.roupas), ' peças'),
        dado('Festa', h('b', hm.festa), ' pessoas'),
        dado('Estúdio', hm.estudio ? [h('b', '+' + hm.estudio), ' na música'] : 'não tem')),
      h('div.qan-bts', botao(hm, aqui)));
  }

  APPS.quartoandar = {
    render(b) {
      const cur = UZ.Econ.home(), casas = UZ.DATA.homes.filter((x) => x.kind === 'aluguel');
      // a casa dos pais não se aluga: só aparece para quem saiu de lá e quer voltar
      if (cur.kind !== 'familia') casas.push(UZ.DATA.homes[0]);
      b.append(UI.paginas('fone-qan', casas.map(anuncio), { cls: 'qan-lista' }));
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
