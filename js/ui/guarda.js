/* UNDERZ — GUARDA-ROUPA (dentro de CASA): as suas peças, vestir, vender e o limite da moradia (UZ.Econ.guarda). */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h;
  const S = () => UZ.S(), act = (r) => UZ.WorldUI.act(r);
  let cat = 'tudo';

  /** as peças em grupos iguais: { it, itens: [{ w, f }], usa, base (lugar da roupa escolhida na criação) } */
  function grupos(p) {
    const V = UZ.Visual, cfg = UZ.CFG.LIFE, hoje = S().time.day, corpo = V.vestindo(p), no = new Set(Object.values(corpo).map((w) => w.uid)), m = new Map();
    const item = (id) => UZ.DATA.clothes.find((c) => c.id === id);
    p.wardrobe.forEach((w) => {
      const it = item(w.itemId); if (!it) return;
      if (!m.has(it.id)) m.set(it.id, { it, itens: [] });
      m.get(it.id).itens.push({ w, f: Math.max(cfg.freshnessFloor, 1 - (hoje - w.day) / cfg.freshnessDays) });
    });
    const l = [...m.values()]; l.forEach((x) => { x.itens.sort((a, b) => b.f - a.f); x.usa = x.itens.find((i) => no.has(i.w.uid)); });
    Object.entries(V.normal(p.look).roupas).forEach(([k, id]) => { const it = id && item('p' + id); if (it) l.push({ it, itens: [], base: k, usa: !corpo[k] }); });
    const ordem = Object.keys(UZ.DATA.clothingCats);
    return l.sort((a, b) => !!b.usa - !!a.usa || ordem.indexOf(a.it.cat) - ordem.indexOf(b.it.cat) || b.it.ls - a.it.ls);
  }

  function linha(x, p) {
    const L = UZ.Lojas, V = UZ.Visual, E = UZ.Econ, { it, itens, usa, base } = x, lugar = V.lugar(it.id, V.normal(p.look).g);
    const veste = () => { if (base) V.vestirBase(p, base); else V.vestir(p, (usa || itens[0]).w.uid); act({ ok: true, msg: usa ? `Você tirou: ${it.nome}.` : `Vestindo: ${it.nome}.` }); };
    const btVeste = !lugar ? null : h('button.btn.sm' + (usa ? '.ink' : ''), { 'aria-pressed': String(!!usa), disabled: !!(base && usa), 'aria-label': `${usa ? 'Tirar' : 'Vestir'} ${it.nome}`, onclick: veste }, usa ? 'Vestindo' : 'Vestir');
    let nota = 'Do começo, não ocupa vaga', btVende = null;
    if (!base) {
      const velha = itens[itens.length - 1].w, vale = E.clothesValue(velha), sim = L.simula((q) => { q.wardrobe = q.wardrobe.filter((w) => w.uid !== velha.uid); }), perde = sim.antes.life - sim.depois.life;
      nota = perde < 0.05 ? 'Vender não muda seu estilo' : `Vender tira ${L.n1(perde)} de Life Style`;
      btVende = h('button.btn.sm', { 'aria-label': `Vender ${it.nome} por ${U.money(vale)}`, onclick: () => act(E.sellClothes(velha.uid)) }, h('span', 'Vender', h('small', U.money(vale))));
    }
    return h('div.grd-l' + (usa ? '.usa' : ''), L.placa(it),
      h('div.grd-t', h('b', it.nome, itens.length > 1 ? h('span.chip', `${itens.length} iguais`) : null), h('span', base ? it.marca : `${it.marca} · impacto ${Math.round(itens[0].f * 100)}%`), h('span', nota), lugar ? null : h('span', 'Não aparece no avatar')),
      h('div.grd-b', btVeste, btVende));
  }

  UZ.GuardaUI = {
    open() { cat = 'tudo'; return UI.open({ title: 'Guarda-roupa', cls: 'guarda-ov', render: (el, panel) => UZ.GuardaUI.render(el, panel) }); },
    render(el, panel) {
      const p = S().player, g = UZ.Econ.guarda(), todos = grupos(p), conta = {}, L = UZ.Lojas;
      todos.forEach((x) => { conta[x.it.cat] = (conta[x.it.cat] || 0) + (x.itens.length || 1); });
      if (cat !== 'tudo' && !conta[cat]) cat = 'tudo';
      const aba = (k, t, n) => h('button.pic-prat' + (cat === k ? '.on' : ''), { 'aria-pressed': String(cat === k), onclick: () => { cat = k; panel.draw(); } }, L.desenho(k), h('span', t, h('small', n)));
      const sobra = g.tem - g.cabe;
      el.append(
        h('section.grd-lado',
          h('div.grd-corpo', { html: UZ.Art.avatar(p.look, UZ.Visual.roupasDo(p), { full: true }), 'aria-hidden': 'true' }),
          h('div.grd-vagas' + (sobra >= 0 ? '.cheio' : ''), h('p.mono', h('b', g.tem), ` de ${g.cabe}`), h('span.grd-barra', h('i', { style: { transform: `scaleX(${Math.min(1, g.tem / g.cabe)})` } })),
            h('p', UZ.Econ.home().nome), sobra >= 0 ? h('p.grd-aviso', sobra ? `${sobra} acima do limite. Nada se perde, mas você só compra roupa de novo quando abrir vaga.` : 'Cheio. Venda uma peça ou mude para um lugar maior.') : null)),
        h('section.grd-lista',
          h('nav.pic-prats', { 'aria-label': 'Tipos de peça' }, aba('tudo', 'Tudo', todos.reduce((a, x) => a + (x.itens.length || 1), 0)), Object.entries(UZ.DATA.clothingCats).filter(([k]) => conta[k]).map(([k, t]) => aba(k, t, conta[k]))),
          UI.paginas((matchMedia('(max-width: 899px)').matches ? 'fone-guarda-' : 'guarda-') + cat, // no celular a tela rola
            todos.filter((x) => cat === 'tudo' || x.it.cat === cat).map((x) => linha(x, p)), { cls: 'grd-pecas' })));
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
