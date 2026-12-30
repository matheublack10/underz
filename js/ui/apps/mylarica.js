/* UNDERZ — app do celular: MyLarica (comida e bebida; tocou, pagou, comeu) */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const Phone = UZ.Phone, APPS = Phone.APPS, L = UZ.Larica;

  // desenhos chapados 64x64: a = claro, b = escuro, c = cor do app, d = magenta
  const A = (c, d) => `<path class="${c}" d="${d}"/>`;
  const ARTE = {
    pastel: A('c', 'M6 40C8 20 24 12 34 12S56 22 58 40L52 48H12z') + A('b', 'M12 40h4v5h-4zM21 41h4v5h-4zM30 41h4v5h-4zM39 41h4v5h-4zM48 40h4v5h-4z'),
    dogao: A('c', 'M4 30c0-8 6-12 14-12h28c8 0 14 4 14 12H4zM4 40h56c0 8-5 12-12 12H16C9 52 4 48 4 40z') + A('d', 'M2 31h60v8H2z') + A('a', 'M10 33l6-5 6 5 6-5 6 5 6-5 6 5 6-5v4l-6 5-6-5-6 5-6-5-6 5-6-5-6 5z'),
    marmita: A('a', 'M6 20h52l-6 32H12z') + A('b', 'M10 24h44l-1 6H11z') + A('c', 'M4 14h56v7H4z') + A('d', 'M28 8h8v18h-8z'),
    pf: A('a', 'M32 8a24 24 0 1 0 0 48 24 24 0 1 0 0-48z') + A('b', 'M14 32a18 18 0 0 1 18-18v18z') + A('d', 'M32 32h18a18 18 0 0 1-18 18z') + A('c', 'M35 20a7 7 0 1 1 0 .1z'),
    acai: A('a', 'M12 24h40l-6 34H18z') + A('d', 'M10 24C10 12 20 6 32 6s22 6 22 18z') + A('c', 'M20 13h7v5h-7zM33 10h7v5h-7zM41 17h7v4h-7z') + A('b', 'M17 34h30l-1 8H18z'),
    burger: A('c', 'M6 26C6 14 18 8 32 8s26 6 26 18zM6 46h52c0 7-4 10-10 10H16C10 56 6 53 6 46z') + A('d', 'M4 28h56v6H4z') + A('a', 'M4 35h56l-8 6-8-5-8 5-8-5-8 5-8-5-8 5z'),
    poke: A('b', 'M6 30h52') + A('a', 'M4 30h56c0 16-10 26-28 26S4 46 4 30z') + A('d', 'M10 28l4-14 14 4-2 10z') + A('c', 'M28 28V12h14v16z') + A('b', 'M44 28l2-10 10 2-2 8z'),
    combinado: A('b', 'M2 44h60v10H2z') + A('a', 'M6 28h22v14H6zM36 28h22v14H36z') + A('d', 'M4 20h26v9H4z') + A('c', 'M34 20h26v9H34z') + A('b', 'M14 20h5v22h-5zM44 20h5v22h-5z'),
    cafe: A('a', 'M8 22h38v20c0 8-5 12-12 12H20C13 54 8 50 8 42z') + A('a', 'M46 26h6c6 0 8 4 8 8s-3 9-9 9h-6v-5h5c3 0 4-2 4-4s-1-3-3-3h-5z') + A('c', 'M13 22h28v6H13z') + A('d', 'M18 6h4v11h-4zM29 6h4v11h-4z'),
    coco: A('c', 'M32 14c15 0 24 9 24 21S46 58 32 58 8 48 8 35s9-21 24-21z') + A('a', 'M20 20h24l-4 9H24z') + A('d', 'M34 24L42 4h12v4h-9l-6 17z'),
    cha: A('a', 'M6 24h40v16c0 10-7 14-14 14H20C13 54 6 50 6 40z') + A('a', 'M46 28h5c6 0 8 3 8 7s-3 9-13 9v-5c6 0 8-2 8-4s-1-3-3-3h-5z') + A('d', 'M30 24h3v12h-3z') + A('c', 'M25 36h13v11H25z'),
    mate: A('c', 'M20 18h24v36c0 3-2 5-5 5H25c-3 0-5-2-5-5z') + A('a', 'M25 4h14v7l5 8H20l5-8z') + A('b', 'M20 32h24v14H20z') + A('a', 'M27 36h10v6H27z'),
    energetico: A('a', 'M19 6h26l3 7v38l-3 7H19l-3-7V13z') + A('b', 'M16 17h32v30H16z') + A('c', 'M35 19L22 34h8l-3 12 15-16h-9z'),
    verde: A('a', 'M14 18h36l-5 40H19z') + A('v', 'M16 28h32l-3 26H22z') + A('d', 'M34 18l5-14h11v4h-8l-4 10z') + A('c', 'M44 14a8 8 0 1 1 0 .1z'),
  };
  const sinais = (v) => (v > 0 ? '+' : '-').repeat(Math.abs(v) >= 4 ? 3 : Math.abs(v) >= 2 ? 2 : 1);

  APPS.mylarica = {
    tabs: () => [{ id: 'comida', label: 'Comidas' }, { id: 'bebida', label: 'Bebidas' }],
    render(b) {
      const tipo = Phone.state.tab === 'bebida' ? 'bebida' : 'comida', cheio = L.cheio(tipo), exEn = L.extra() >= L.maxEn, n = L.hoje(tipo);
      const conta = (rot, v, max) => h('div', { 'aria-label': `${rot}: ${v} de ${max}` }, h('span', rot), h('span.lar-pts', { 'aria-hidden': 'true' }, Array.from({ length: max }, (_, i) => h('i' + (i < v ? '.on' : '')))));
      b.append(h('div.lar', h('div.lar-conta', conta(tipo === 'comida' ? 'Comidas de hoje' : 'Bebidas de hoje', n, L.max[tipo]), conta('Energia extra', L.extra(), L.maxEn)),
        cheio ? h('p.lar-cheio', { role: 'status' }, L.avisoCheio(tipo)) : null,
        h('div.lar-l' + (cheio ? '.cheio' : ''), L.CARDAPIO.filter((x) => x.tipo === tipo).map((x) => h('button.lar-x', { 'aria-disabled': cheio ? 'true' : null, onclick: () => {
          const r = L.pedir(x.id);
          Phone.act(r); Phone.redraw();
        } }, h('span.lar-arte', { 'aria-hidden': 'true', html: `<svg viewBox="0 0 64 64">${ARTE[x.id] || ''}</svg>` }),
        h('span.lar-t', h('b', x.nome), h('small', x.loja), h('span.lar-fx', x.en ? h('span.en' + (exEn ? '.fora' : ''), icon('bolt'), exEn ? 'limite de hoje' : '+1 energia') : null,
          Object.entries(x.fx || {}).map(([k, v]) => h('span' + (v < 0 ? '.ruim' : ''), h('b.mono', sinais(v)), L.NOME[k])))),
        h('b.lar-p.mono', U.money(x.preco)))))));
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
