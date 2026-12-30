/* UNDERZ — app do celular: Quarto Andar (moradia) */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, st = Phone.state, act = Phone.act, L = UZ.Lojas;

  // ---------------- FACHADAS (320 x 150, chão em y=136) ----------------
  // .f = parede, .j = janela dos outros, .m = a sua parte do prédio, .v = vizinhança, .t = traço
  const r = (c, x, y, w, a) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${a}"/>`;
  const p = (c, d) => `<path class="${c}" d="${d}"/>`;
  const RUA = r('f', 0, 136, 320, 3);
  const VIZ = (e, d) => p('v', `M0 136V${e}H34V${e + 18}H70V136ZM320 136V${d}H282V${d + 22}H246V136Z`);
  const ANTENA = (x, y) => p('t', `M${x} ${y}V${y - 16}M${x - 6} ${y - 12}H${x + 6}M${x - 4} ${y - 7}H${x + 4}`);
  const ARVORE = (x, y, t = 1) => p('v', `M${x - 2} ${y}V${y - 18 * t}L${x - 14 * t} ${y - 20 * t} ${x - 9 * t} ${y - 40 * t} ${x + 8 * t} ${y - 44 * t} ${x + 15 * t} ${y - 24 * t} ${x + 2} ${y - 18 * t}V${y}Z`);
  /** prédio com grade de janelas; minhas = lista "andar,coluna" */
  function predio(x, y, w, andares, cols, minhas, jw = 0.56) {
    const alt = 136 - y, pa = (alt - 22) / andares, pc = (w - 12) / cols;
    let o = r('f', x, y, w, alt);
    for (let a = 0; a < andares; a++) for (let c = 0; c < cols; c++) o += r(minhas.includes(a + ',' + c) ? 'm' : 'j', (x + 6 + pc * c + pc * (1 - jw) / 2).toFixed(1), (y + 8 + pa * a).toFixed(1), (pc * jw).toFixed(1), (pa * 0.6).toFixed(1));
    return o + r('j', x + w / 2 - 8, 120, 16, 16);
  }
  const linha = (a, cols) => cols.map((c) => a + ',' + c);
  const FACHADAS = {
    familia: VIZ(84, 72) + ARVORE(232, 136, 0.8) + r('f', 92, 74, 116, 62) + p('f', 'M84 66H216V75H84ZM166 42H196V66H166Z') + r('m', 104, 90, 30, 20) + r('j', 148, 92, 20, 44) + r('j', 178, 90, 20, 20) + p('t', 'M92 66V52M112 66V52M132 66V52M88 54H150') + p('v', 'M98 54L106 54 108 64 96 64ZM118 54L128 54 128 66 118 66Z'),
    republica: VIZ(58, 44) + predio(86, 34, 148, 3, 6, ['1,4'], 0.6) + r('f', 80, 28, 160, 7) + ANTENA(104, 28) + ANTENA(122, 28),
    kitnet: VIZ(70, 40) + predio(98, 8, 124, 7, 7, ['2,5']) + r('f', 112, 1, 28, 8) + ANTENA(196, 8),
    apto: VIZ(62, 78) + ARVORE(248, 136) + predio(94, 20, 118, 5, 4, linha(2, [2, 3]), 0.62) + r('f', 88, 14, 130, 7) + p('t', 'M156 76H212M156 76V84M212 76V84') + ARVORE(76, 136, 0.7),
    loft: VIZ(76, 60) + p('f', 'M58 136V56L92 30V56L126 30V56L160 30V56L194 30V56L228 30V56H262V136Z') + p('m', 'M72 68H112V108H72ZM122 68H162V108H122ZM172 68H212V108H172Z') + p('l', 'M92 68V108M142 68V108M192 68V108M72 88H112M122 88H162M172 88H212') + r('j', 224, 88, 26, 48) + p('l', 'M66 118H100M106 124H150M120 116H160M170 124H212'),
    apto_bom: VIZ(48, 66) + predio(104, 4, 112, 6, 3, linha(1, [0, 1, 2]), 0.8) + [0, 1, 2, 3, 4, 5].map((a) => r('f', 90, (23 + a * 18.3).toFixed(1), 140, 4)).join('') + p('t', 'M92 35H104M216 35H228M94 35V42M100 35V42M220 35V42M226 35V42') + ARVORE(256, 136),
    cobertura: VIZ(40, 54) + predio(96, 50, 128, 4, 5, [], 0.6) + r('f', 88, 44, 144, 7) + r('m', 132, 16, 84, 28) + p('l', 'M160 16V44M188 16V44') + r('f', 124, 10, 100, 6) + p('m', 'M94 36H122V44H94Z') + p('t', 'M110 34V14M110 14L98 18M110 14L122 18M110 14L102 8M110 14L118 8') + r('f', 224, 30, 3, 14),
    casa: VIZ(86, 92) + ARVORE(256, 136, 1.1) + p('f', 'M70 84L142 44 214 84H206V136H78V84Z') + r('m', 92, 92, 34, 22) + r('m', 178, 92, 24, 22) + r('j', 140, 92, 24, 44) + p('l', 'M109 92V114') + r('f', 186, 44, 12, 26) + p('t', 'M40 136V116H72M48 116V136M60 116V136M224 116H292M232 116V136M280 116V136'),
    sobrado: VIZ(78, 60) + p('f', 'M82 40L88 30H212L218 40ZM90 40H210V136H90ZM210 88H262V136H210ZM206 80H268V88H206Z') + r('m', 102, 52, 40, 24) + r('m', 158, 52, 40, 24) + r('m', 102, 98, 30, 20) + r('j', 150, 96, 24, 40) + r('j', 218, 98, 38, 38) + p('l', 'M122 52V76M178 52V76') + p('t', 'M218 108H256M218 118H256M218 128H256') + ARVORE(66, 136, 0.8),
    mansao: p('v', 'M0 136L36 70 74 102 128 40 190 96 246 56 320 116V136Z') + ARVORE(34, 136, 1.2) + ARVORE(296, 136, 1.3) + p('f', 'M58 78H190V84H58ZM64 84H184V136H64ZM150 42H270V49H150ZM158 49H262V136H158ZM128 58H158V78H128Z') + r('m', 74, 94, 72, 30) + r('m', 170, 60, 80, 24) + r('j', 184, 98, 26, 38) + r('m', 224, 98, 28, 20) + p('l', 'M98 94V124M122 94V124M196 60V84M224 60V84') + p('m', 'M12 128H58V134H12Z'),
  };
  // endereços com vista própria
  Object.assign(FACHADAS, {
    h_kit_centro: VIZ(50, 40) + predio(98, 2, 124, 7, 7, ['1,2']) + p('d', 'M0 92L320 80V96L0 108Z') + p('v', 'M0 95L320 83V93L0 105ZM36 102H54V136H36ZM262 94H280V136H262Z'),
    h_apto_norte: p('v', 'M0 136V60L320 128V136Z') + predio(94, 18, 118, 5, 4, ['2,2'], 0.62) + r('f', 88, 12, 130, 7) + p('v', 'M0 118L94 136H0Z') + ARVORE(246, 136),
    h_apto_sul: VIZ(70, 84) + p('v', 'M246 136L252 66H282L288 136H280L276 74H258L254 136ZM240 30H294V66H240ZM246 22H288V30H246Z') + predio(80, 20, 118, 5, 4, linha(2, [2, 3]), 0.62) + r('f', 74, 14, 130, 7),
    h_studio_oeste: VIZ(44, 58) + p('f', 'M112 10L208 2V136H112Z') + Array.from({ length: 7 }, (_, i) => r(i === 2 ? 'm' : 'j', 122, 18 + i * 14, 50, 8) + r(i === 2 ? 'm' : 'j', 178, 18 + i * 14, 20, 8)).join('') + r('j', 150, 118, 22, 18) + p('f', 'M208 104H262V136H208Z') + r('j', 216, 112, 38, 16) + ARVORE(84, 136),
  });
  const fachada = (hm) => L.svg('0 0 320 139', (FACHADAS[hm.id] || FACHADAS[hm.scene] || FACHADAS.apto) + RUA, 'qan-fachada');

  // ---------------- PEDAÇOS ----------------
  const iptu = (preco) => Math.round(UZ.Econ.iptu(preco));
  const zona = (hm) => (hm.zone ? UZ.DATA.zones[hm.zone].nome : 'Na quebrada de sempre');
  const conforto = (v) => h('span.qan-conf', { role: 'img', 'aria-label': `Conforto ${v} de 10` }, Array.from({ length: 10 }, (_, i) => h('i' + (i < v ? '.on' : ''))));
  const dado = (l, ...v) => h('div', h('dt', l), h('dd', ...v));

  const mudar = (p, id) => { p.homeId = id; };
  const simMudar = (id) => L.simula((p) => mudar(p, id));
  function simFechar(hm) {
    return L.simula((p) => {
      if (hm.kind === 'aluguel') p.money -= hm.rent * 2;
      else { p.money -= hm.price; p.ownedHomes.push({ homeId: hm.id, day: S().time.day, price: hm.price }); }
      mudar(p, hm.id);
    });
  }

  /** aviso quando as roupas não cabem no lugar novo */
  const aperto = (hm) => { const n = UZ.Econ.guarda().tem; return n > hm.roupas && `No guarda-roupa cabem ${hm.roupas} peças e você tem ${n}. Nada se perde, mas você só compra roupa de novo quando abrir vaga.`; };
  function fechar(hm) {
    const E = UZ.Econ, cur = E.home(), alug = hm.kind === 'aluguel', dia = UZ.CFG.ECON.billsDay;
    L.confirma({
      titulo: alug ? 'Alugar?' : 'Comprar?', nome: `${hm.nome}, ${zona(hm)}`, arte: fachada(hm), sim: simFechar(hm),
      botao: alug ? `Alugar por ${U.money(hm.rent)}/mês` : `Comprar por ${U.money(hm.price)}`,
      notas: [
        alug ? `Entrada de ${U.money(hm.rent * 2)} agora (2 aluguéis). Ela não volta quando você sai.` : `${U.money(hm.price)} à vista. Na revenda, conte com cerca de ${Math.round(UZ.CFG.ECON.propertyResale * 100)}% disso.`,
        alug ? `Aluguel de ${U.money(hm.rent)} todo dia ${dia}.` : `IPTU, condomínio e manutenção: ${U.money(iptu(hm.price))} todo dia ${dia}.`,
        'A mudança é na hora.' + (cur.kind === 'aluguel' ? ` O aluguel de "${cur.nome}" acaba.` : ''),
        aperto(hm),
        alug && `Com dívida maior que ${U.money(-UZ.CFG.ECON.evictionDebt)}, você corre risco de despejo.`,
      ],
      ok: () => act(alug ? E.rentHome(hm.id) : E.buyHome(hm.id)),
    });
  }
  function morar(hm) {
    const cur = UZ.Econ.home();
    L.confirma({ titulo: 'Morar aqui?', nome: hm.nome, arte: fachada(hm), sim: simMudar(hm.id), botao: 'Mudar para cá', notas: ['A mudança é na hora e não custa nada.', cur.kind === 'aluguel' && `O aluguel de "${cur.nome}" acaba.`, aperto(hm)], ok: () => act(UZ.Econ.moveTo(hm.id)) });
  }

  function anuncio(hm) {
    const E = UZ.Econ, pl = S().player, alug = hm.kind === 'aluguel', meu = E.ownsHome(hm.id);
    const precisa = alug ? hm.rent * 2 : hm.price, falta = precisa - pl.money;
    const { antes, depois } = meu ? simMudar(hm.id) : simFechar(hm);
    return h('article.qan-anuncio',
      h('div.qan-foto', fachada(hm), h('span.qan-zona', zona(hm))),
      h('div.qan-info',
        h('h3', hm.nome),
        h('p.qan-preco', h('b', U.money(alug ? hm.rent : hm.price)), alug ? 'por mês' : 'à vista'),
        h('p.qan-desc', hm.desc, hm.studio ? h('b', ` Estúdio nível ${hm.studio} incluso.`) : null),
        h('dl.qan-dados',
          dado('Conforto', conforto(hm.comfort), h('b', hm.comfort + '/10')),
          dado('Roupas', h('b', hm.roupas), ' peças'),
          dado('Life Style', h('b' + (depois.life >= antes.life ? '.good' : '.bad'), L.s1(depois.life - antes.life)), ' para você'),
          alug ? dado('Entrada', h('b', U.money(hm.rent * 2)), ' (2 meses)') : dado('Custo fixo', h('b', U.money(iptu(hm.price))), ' por mês'),
          dado('Contas/mês', U.money(antes.mes), ' → ', h('b', U.money(depois.mes))))),
      h('div.qan-bts', meu ? h('button.btn', { onclick: () => morar(hm) }, 'Morar aqui')
            : falta > 0 ? h('button.btn.off', { onclick: () => act(alug ? E.rentHome(hm.id) : E.buyHome(hm.id)) }, h('span', L.falta(falta), h('small', alug ? 'para pagar a entrada' : 'para comprar à vista')))
              : h('button.btn', { onclick: () => fechar(hm) }, alug ? 'Alugar' : 'Comprar')));
  }

  function meus(b, cur) {
    const E = UZ.Econ, pl = S().player;
    const lista = pl.ownedHomes.map((o) => {
      const hm = UZ.DATA.homes.find((x) => x.id === o.homeId), aqui = pl.homeId === hm.id, vale = Math.round(Math.min(hm.price, o.price || hm.price) * UZ.CFG.ECON.propertyResale);
      const vender = () => L.confirma({
        titulo: 'Vender imóvel?', nome: hm.nome, arte: fachada(hm), aprox: true, botao: 'Vender',
        sim: L.simula((p) => { p.ownedHomes = p.ownedHomes.filter((x) => x.homeId !== hm.id); p.money += vale; if (aqui) mudar(p, 'h_familia'); }),
        notas: [`Você pagou ${U.money(o.price)}. A venda sai por cerca de ${U.money(vale)}, conforme a oferta do dia.`, aqui && 'Você mora aqui: ao vender, volta para a casa da família.', aqui && aperto(UZ.DATA.homes[0])],
        ok: () => act(E.sellHome(hm.id)),
      });
      return h('article.qan-anuncio',
        h('div.qan-foto', fachada(hm), h('span.qan-zona', zona(hm))),
        h('div.qan-info', h('h3', hm.nome),
          h('dl.qan-dados', dado('Pago', h('b', U.money(o.price))), dado('Revenda', h('b', '~' + U.money(vale))), dado('Custo fixo', h('b', U.money(iptu(o.price))), ' por mês'), dado('Conforto', conforto(hm.comfort), h('b', hm.comfort + '/10')), dado('Roupas', h('b', hm.roupas), ' peças'))),
        h('div.qan-bts', aqui ? h('p.qan-selo', icon('casa'), 'Você mora aqui') : h('button.btn', { onclick: () => morar(hm) }, 'Morar aqui'), h('button.btn.ghost', { onclick: vender }, 'Vender')));
    });
    const poe = (extra) => b.append(...[lista.length ? null : UI.empty('Você ainda não tem imóvel próprio.'), lista.length || extra ? UI.paginas('fone-qan-meus', [lista, extra], { cls: 'qan-lista' }) : null].filter(Boolean));
    if (cur.id === 'h_familia') return poe(null);
    const fam = UZ.DATA.homes.find((x) => x.id === 'h_familia');
    const aceita = UZ.Rel.contacts().some((x) => x.c.role === 'familia' && (x.c.sub === 'mãe' || x.c.sub === 'pai') && x.lv >= 2);
    const voltar = () => L.confirma({
      titulo: 'Voltar para a casa da família?', nome: 'Seu quarto de sempre', arte: fachada(fam), sim: simMudar('h_familia'), botao: 'Voltar para casa',
      notas: ['Economiza muito, mas pesa na independência e no estilo.', cur.kind === 'aluguel' ? `O aluguel de "${cur.nome}" acaba.` : `"${cur.nome}" continua sendo seu.`, aperto(fam)],
      ok: () => act(UZ.Econ.moveTo('h_familia')),
    });
    poe(h('section.qan-familia', fachada(fam), h('div', h('h3', 'Casa da família'), h('p', 'Sem aluguel, mas pesa na independência e no estilo.'),
      h('button.btn' + (aceita ? '' : '.off'), { onclick: aceita ? voltar : () => act(UZ.Econ.moveTo('h_familia')) }, aceita ? 'Voltar para casa' : h('span', 'Eles não aceitam agora', h('small', 'melhore a relação com seus pais'))))));
  }

  // ---------------- QUARTO ANDAR ----------------
  APPS.quartoandar = {
    tabs: () => [{ id: 'aluguel', label: 'Alugar' }, { id: 'compra', label: 'Comprar' }, { id: 'meus', label: 'Seus imóveis' }],
    render(b) {
      const cur = UZ.Econ.home();
      if (st.tab === 'meus') return meus(b, cur);
      b.append(UI.paginas('fone-qan-' + st.tab, UZ.DATA.homes.filter((x) => !x.hidden && x.kind === st.tab && x.id !== cur.id).map(anuncio), { cls: 'qan-lista' }));
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
