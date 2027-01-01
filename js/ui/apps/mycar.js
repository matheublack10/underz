/* UNDERZ — app do celular: MyCar (veículos) */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const Phone = UZ.Phone, APPS = Phone.APPS, st = Phone.state, act = Phone.act, L = UZ.Lojas;

  // ---------------- SILHUETAS (240 x 92, frente à direita, chão em y=88) ----------------
  // .f = lataria, .j = vidro, .m = detalhe magenta, .t = traço da lataria, .l = vinco
  const p = (c, d) => `<path class="${c}" d="${d}"/>`;
  const roda = (x, R = 15) => `<g class="roda"><circle class="arco" cx="${x}" cy="${88 - R}" r="${R + 3}"/><circle class="pneu" cx="${x}" cy="${88 - R}" r="${R - 2}"/><path class="raio" d="M${x - R + 6} ${88 - R}H${x + R - 6}M${x} ${94 - 2 * R}V82"/></g>`;
  const aro = (x, R) => `<g class="roda"><circle class="aro" cx="${x}" cy="${86 - R}" r="${R}"/><path class="raio fino" d="M${x - R} ${86 - R}H${x + R}M${x} ${86 - 2 * R}V86"/></g>`;
  const farol = (x, y) => p('m', `M${x} ${y}h9v6h-9z`);

  const NAVES = {
    v01: aro(72, 23) + aro(168, 23) + p('t', 'M72 63L98 30H150L168 63M98 30L116 64 150 30M72 63H116M92 20L98 30M146 16L152 34') + p('f', 'M80 15H106V21H84Z') + p('t', 'M146 16H162') + `<circle class="m" cx="116" cy="64" r="7"/>`,
    v02: aro(74, 11) + aro(166, 11) + p('f', 'M70 66H146L158 60 162 66 150 74H74Z') + p('t', 'M164 74L150 10M136 10H158') + p('m', 'M92 66H128V70H92Z'),
    v03: aro(66, 21) + aro(174, 21) + p('t', 'M174 65L152 22M140 18L158 24M66 65L104 56') + p('f', 'M58 34L100 36 112 28Q138 22 148 34L140 48H112L100 44 60 42Z') + p('f', 'M102 48H138L132 72H106Z') + p('m', 'M114 32H138L134 42H114Z') + p('t', 'M106 72L60 74') + p('f', 'M154 26h10v10h-10z') + p('t', 'M44 36H62M44 36V44'),
    v04: aro(66, 21) + aro(174, 21) + p('t', 'M174 65L152 20M140 15L158 22M66 65L104 56') + p('f', 'M46 26L98 36 112 24Q142 18 152 34L138 52H112L96 46 58 38Z') + p('f', 'M100 50H142L132 74H104Z') + p('m', 'M112 30H144L136 44H114Z') + p('t', 'M106 74L54 70') + p('f', 'M152 20L168 28 160 38 150 34ZM158 46Q178 34 192 48L188 50Q176 42 162 50Z'),
    v16: aro(56, 20) + aro(192, 20) + p('t', 'M192 66L156 18M156 18L138 12M56 66L100 62') + p('f', 'M42 42Q56 34 72 42L88 48Q100 50 106 42L118 32Q142 24 154 38L146 50 100 58 72 54Z') + p('f', 'M98 56H144L136 78H100Z') + p('m', 'M112 38Q132 28 146 38L140 46H112Z') + p('t', 'M104 78H44M104 72H50') + p('f', 'M162 24h12v12h-12z'),
    v22: aro(64, 21) + aro(176, 21) + p('t', 'M176 65L156 34M64 65L104 58') + p('f', 'M40 24L82 32 104 34 118 22 144 20 152 12 164 26 180 40 166 48 158 70 110 78 100 54 78 44 48 34Z') + p('m', 'M118 34L160 30 146 52 118 62Z') + p('j', 'M150 18L162 28 150 28Z') + p('t', 'M100 74L52 60'),
    v05: p('f', 'M44 74V40L56 18Q58 14 64 14H124L152 40Q188 42 198 52V74Z') + p('j', 'M62 38L70 21H94V38ZM100 21H121L140 38H100Z') + p('l', 'M97 42V70M104 48H112') + farol(189, 52) + roda(76) + roda(168),
    v06: p('f', 'M40 74V36L52 14Q56 9 64 9H126L156 36Q194 38 204 50V74Z') + p('j', 'M58 34L68 16H94V34ZM100 16H123L144 34H100Z') + p('l', 'M97 38V70M104 45H112') + p('m', 'M40 60H204V64H40Z') + farol(195, 48) + roda(74, 17) + roda(172, 17),
    v07: p('f', 'M26 76V22Q26 6 42 6H186Q200 6 206 24L214 46V76Z') + p('m', 'M26 44H213L214 48V76H26Z') + p('j', 'M36 16H62V36H36ZM68 16H94V36H68ZM100 16H126V36H100ZM132 16H158V36H132ZM166 16H190L198 36H166Z') + p('f', 'M202 50h11v11h-11z') + p('l', 'M130 44V74M162 44V74') + roda(66) + roda(176),
    v08: p('f', 'M20 74V46Q22 39 42 38L62 36 86 14H134L164 38Q208 40 220 52V74Z') + p('j', 'M72 36L90 19H110V36ZM116 19H131L152 36H116Z') + p('l', 'M113 40V70M120 46H128M66 40V60') + farol(210, 51) + roda(62) + roda(182),
    v09: p('f', 'M26 74Q18 48 46 42Q64 10 104 10Q142 10 156 42Q200 40 212 64V74Z') + p('j', 'M58 40Q70 18 98 18V40ZM105 18Q134 18 144 40H105Z') + p('m', 'M30 56H208L211 61H27Z') + p('l', 'M102 44V72M158 44L162 58') + `<circle class="j" cx="201" cy="54" r="5"/>` + roda(64) + roda(176),
    v10: p('f', 'M16 76V8Q16 3 22 3H162Q172 3 180 18L194 42Q216 44 220 54V76Z') + p('j', 'M144 12H164L180 38H144Z') + p('m', 'M28 18H126V24H28ZM28 30H96V36H28Z') + p('l', 'M136 8V72M76 44V72M142 48H150') + farol(210, 52) + roda(58) + roda(184),
    v11: p('f', 'M42 74V8H136L146 34H200V74ZM28 26H42V54H28Z') + p('j', 'M52 16H86V34H52ZM94 16H130L138 34H94Z') + p('l', 'M90 12V70M142 38V70M98 44H106') + farol(191, 42) + p('m', 'M196 60H212V70H196Z') + roda(74, 19) + roda(172, 19),
    v12: p('f', 'M30 74V24L40 10Q42 7 48 7H130L160 34Q200 36 210 48V74Z') + p('j', 'M44 32L50 14H72V32ZM78 14H104V32H78ZM110 14H127L147 32H110Z') + p('l', 'M107 38V70M75 38V70M114 44H122') + p('t', 'M54 4H122') + farol(201, 46) + roda(70, 18) + roda(176, 18),
    v13: p('f', 'M22 74V44Q46 14 104 10Q140 9 172 38Q208 42 220 56V74Z') + p('j', 'M56 36Q78 18 106 17V36ZM113 17Q134 17 156 36H113Z') + p('m', 'M118 44L104 60H114L108 72 126 54H115L124 44Z') + p('m', 'M206 52H219L220 56H206Z') + roda(66, 17) + roda(182, 17),
    v14: p('f', 'M12 74V36H92V8H140L168 34Q212 36 224 48V74Z') + p('j', 'M100 15H114V32H100ZM120 15H137L155 32H120Z') + p('l', 'M117 38V70M92 38V70M122 44H130M20 46H84') + p('t', 'M92 20L78 36') + farol(215, 46) + roda(52, 18) + roda(188, 18),
    v15: p('f', 'M20 74V48Q26 40 50 40L84 18Q116 10 142 32L160 42Q208 44 222 62V74ZM18 28H48V33H18ZM30 32H36V44H30Z') + p('j', 'M66 38L88 23Q98 20 106 20V38ZM112 20Q126 22 142 38H112Z') + p('l', 'M109 42V70') + p('m', 'M24 62H216V66H24Z') + farol(206, 52) + roda(64) + roda(182),
    v17: p('f', 'M14 74V44Q16 37 38 35L58 34 84 12H136L168 35Q214 37 226 50V74Z') + p('j', 'M68 33L88 17H110V33ZM116 17H133L155 33H116Z') + p('l', 'M113 38V70M62 38V62M120 44H130') + p('m', 'M220 48H226V64H220ZM14 46H22V54H14Z') + p('l', 'M24 60H216') + roda(58, 17) + roda(188, 17),
    v18: p('f', 'M22 74V16Q24 4 36 4H134L164 32Q208 34 220 46V74Z') + p('j', 'M34 30V14Q36 11 42 11H68V30ZM74 11H102V30H74ZM108 11H131L151 30H108Z') + p('l', 'M105 36V70M71 36V70M112 42H122M30 58H214') + p('m', 'M212 44H220V62H212Z') + roda(64, 20) + roda(184, 20),
    v19: p('f', 'M16 74V48Q30 36 60 36L94 16Q124 10 148 32L176 42Q218 48 228 64V74Z') + p('j', 'M76 35L98 21Q124 16 142 35Z') + p('m', 'M118 50L160 46 150 62H122Z') + p('m', 'M16 50H26V56H16Z') + farol(204, 52) + p('l', 'M112 38L108 70') + roda(60, 18) + roda(186, 18),
    v20: p('f', 'M16 74V44Q50 34 92 40H138Q204 42 226 60V74Z') + p('t', 'M138 40L118 20') + p('f', 'M78 40L74 24H84L92 40ZM100 40L96 26H106L114 40Z') + p('m', 'M22 56H218L222 60H20Z') + farol(206, 48) + p('l', 'M136 44V70M92 44V70') + roda(58, 17) + roda(186, 17),
    v21: p('f', 'M10 74V46L54 36 96 18Q122 12 146 30L176 44 234 66V74ZM8 20H52V26H8ZM22 25H30V46H22Z') + p('j', 'M92 34L104 23Q122 18 140 34Z') + p('m', 'M66 46L120 42 104 60H72Z') + p('l', 'M124 38L118 70') + roda(52, 19) + roda(188, 18),
  };
  const POR_CAT = { Bicicleta: 'v01', 'Elétrico leve': 'v02', Moto: 'v04', Carro: 'v06', Clássico: 'v09', Utilitário: 'v10', SUV: 'v12', Elétrico: 'v13', Picape: 'v14', Esportivo: 'v15', Luxo: 'v17', Supercarro: 'v21' };
  const nave = (v) => L.svg('0 0 240 90', NAVES[v.id] || NAVES[POR_CAT[v.cat]] || NAVES.v06, 'myc-nave');

  // ---------------- PÁTIO ----------------
  const PATIOS = [
    { id: 'duas', nome: 'Duas rodas', cats: ['Bicicleta', 'Elétrico leve', 'Moto'] },
    { id: 'carros', nome: 'Carros', cats: ['Carro', 'Elétrico', 'Clássico'] },
    { id: 'grandes', nome: 'Grandes', cats: ['SUV', 'Picape', 'Utilitário'] },
    { id: 'nave', nome: 'Luxo e pista', cats: ['Luxo', 'Esportivo', 'Supercarro'] },
  ];
  const patioDe = (v) => (PATIOS.find((x) => x.cats.includes(v.cat)) || PATIOS[1]).id;
  const manut = (valor) => Math.round(UZ.Econ.manutencao(valor));
  const mes = (d, valor) => d.fuel + manut(valor);
  const dado = (l, v, extra) => h('div', h('dt', l), h('dd', v, extra ? h('small', extra) : null));

  function comprar(v) {
    const E = UZ.Econ, pl = S().player, motor = !['v01', 'v02'].includes(v.id);
    const sim = L.simula((p) => { p.money -= v.price; p.vehicles.push({ uid: '_', id: v.id, day: S().time.day, price: v.price }); });
    L.confirma({
      titulo: 'Comprar?', nome: `${v.nome}, à vista`, arte: nave(v), sim, botao: `Comprar por ${U.money(v.price)}`,
      notas: [
        `Por mês: ${U.money(v.fuel)} de uso e ${U.money(manut(v.price))} de manutenção e IPVA.`,
        E.hasVehicle() ? '' : `Acaba a passagem de ${U.money(UZ.CFG.ECON.transportFare)} por saída.`,
        motor && !E.hasVehicle(true) && 'Libera bicos e vagas que pedem veículo motorizado.',
        v.perk && !/tarifa/.test(v.perk) && v.perk + '.',
        `Perde cerca de ${Math.round(UZ.CFG.ECON.vehicleDepreciationYear * 100)}% do valor por ano.`,
        pl.vehicles.length > 0 && 'Só o melhor veículo conta inteiro no Life Style. Os outros somam pouco.',
      ],
      ok: () => act(E.buyVehicle(v.id)),
    });
  }

  function anuncio(v) {
    const E = UZ.Econ, g = E.vagas(), lotado = E.ocupaVaga(v.id) && g.cheio, pl = S().player, falta = v.price - pl.money, tem = pl.vehicles.filter((x) => x.id === v.id).length;
    const sim = L.simula((p) => { p.vehicles.push({ uid: '_', id: v.id, day: S().time.day, price: v.price }); });
    return h('article.myc-anuncio',
      h('div.myc-pista', nave(v), tem ? h('span.myc-tem', icon('check'), 'Na sua garagem') : null),
      h('div.myc-info',
        h('div.myc-nome', h('h3', v.nome), h('p', v.cat)),
        h('p.myc-preco', U.money(v.price)),
        h('dl.myc-dados', dado('Custo por mês', U.money(mes(v, v.price))), dado('Life Style', L.s1(sim.depois.life - sim.antes.life))),
        v.perk ? h('p.myc-perk', icon('bolt'), v.perk) : null,
        falta > 0 ? h('button.btn.off', { 'aria-label': `${L.falta(falta)} para ${v.nome}`, onclick: () => act(E.buyVehicle(v.id)) }, L.falta(falta))
          : lotado ? h('button.btn.off', { 'aria-label': `${g.cabe ? 'Garagem cheia' : 'Sem garagem'} para ${v.nome}`, onclick: () => act(E.buyVehicle(v.id)) }, g.cabe ? 'Garagem cheia' : 'Sem garagem')
          : h('button.btn', { 'aria-label': 'Comprar ' + v.nome, onclick: () => comprar(v) }, tem ? 'Comprar outro' : 'Comprar')));
  }

  function loja(b, pl) {
    const pat = st.opt.patio || 'duas';
    b.append(h('nav.myc-patios', { 'data-rola': 'myc-patios', 'aria-label': 'Tipo de veículo' }, PATIOS.map((x) => h('button.myc-patio' + (x.id === pat ? '.on' : ''), { 'aria-pressed': x.id === pat ? 'true' : 'false', onclick: () => L.trocar('patio', x.id) }, x.nome))));
    b.append(UI.paginas('fone-myc-' + pat, UZ.DATA.vehicles.filter((v) => patioDe(v) === pat).sort((x, y) => x.price - y.price).map(anuncio), { cls: 'myc-lista' }));
  }

  function garagem(b, pl) {
    const E = UZ.Econ, g = E.vagas();
    b.append(h('p.myc-vagas', h('b', `${g.tem} de ${g.cabe}`), g.cabe || g.tem ? ' vagas de carro ocupadas. Moto e bicicleta não ocupam.' : ' vagas: sua casa não tem garagem. Moto e bicicleta cabem em qualquer lugar.'));
    if (!pl.vehicles.length) {
      b.append(h('section.myc-vaga', desenhoVaga(), h('h3', 'Garagem vazia'), h('p', `Transporte público por enquanto: ${U.money(UZ.CFG.ECON.transportFare)} por saída.`)));
      return;
    }
    const lista = pl.vehicles.map((v) => ({ v, d: UZ.DATA.vehicles.find((x) => x.id === v.id) })).sort((x, y) => y.d.ls - x.d.ls);
    b.append(UI.paginas('fone-myc-gar', lista.map(({ v, d }, i) => {
      const vale = E.vehicleValue(v), dif = vale - v.price;
      const vender = () => L.confirma({
        titulo: 'Vender?', nome: d.nome, arte: nave(d), botao: `Vender por ${U.money(vale)}`,
        sim: L.simula((p) => { p.vehicles = p.vehicles.filter((x) => x.uid !== v.uid); p.money += vale; }),
        notas: [`Você pagou ${U.money(v.price)}.`, pl.vehicles.length === 1 && `Sem veículo, cada saída volta a custar ${U.money(UZ.CFG.ECON.transportFare)}.`],
        ok: () => act(E.sellVehicle(v.uid)),
      });
      return h('article.myc-meu' + (i === 0 ? '.myc-principal' : ''),
        h('div.myc-pista', nave(d)),
        h('div.myc-info',
          h('div.myc-nome', h('h3', d.nome), h('p', d.cat)),
          h('dl.myc-dados',
            dado('Vale hoje', U.money(vale), dif ? `${dif < 0 ? 'perdeu' : 'ganhou'} ${U.money(Math.abs(dif))}` : ''),
            dado('Custo por mês', U.money(mes(d, vale)), `${U.money(d.fuel)} de uso + ${U.money(manut(vale))} de manutenção e IPVA`)),
          d.perk ? h('p.myc-perk', icon('bolt'), d.perk) : null,
          h('button.btn', { 'aria-label': 'Vender ' + d.nome, onclick: vender }, 'Vender')));
    }), { cls: 'myc-garagem' }));
  }
  const desenhoVaga = () => L.svg('0 0 240 90', p('t', 'M30 88L62 10M210 88L178 10M62 10H178') + p('m', 'M108 58V24H124Q136 24 136 35T124 46H116V58Z') + p('j', 'M116 31H123Q128 31 128 35T123 39H116Z'), 'myc-nave');

  // ---------------- MYCAR ----------------
  APPS.mycar = {
    tabs: () => [{ id: 'loja', label: 'Comprar' }, { id: 'garagem', label: 'Sua garagem' }],
    render(b) { (st.tab === 'garagem' ? garagem : loja)(b, S().player); },
  };
})(typeof window !== 'undefined' ? window : globalThis);
