/* UNDERZ — MYLARICA: comida e bebida pedidas pelo app. Vão para Casa > Itens (p.despensa) e estragam se não forem consumidas.
 * Limites do dia (S.daily): 2 comidas, 2 bebidas e 2 energias extras. Restaurantes e marcas fictícios.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  // dura: dias até vencer; fx: ganho por atributo (well, skill, resp, buzz); en: energia extra
  const CARDAPIO = [
    { id: 'pastel', dura: 1, tipo: 'comida', nome: 'Pastel de feira', loja: 'Barraca do Nando', preco: 14, fx: { well: 2 }, diz: 'O óleo tava quente e você também.' },
    { id: 'dogao', dura: 1, tipo: 'comida', nome: 'Dogão com purê', loja: 'Dogão da Madruga', preco: 19, fx: { well: 3 }, diz: 'Caiu purê na camiseta. Valeu a pena.' },
    { id: 'marmita', dura: 3, tipo: 'comida', nome: 'Marmita da quebrada', loja: 'Cozinha da Zilda', preco: 22, fx: { well: 1.5, resp: 0.4 }, diz: 'Você marcou a cozinha no story. O bairro viu.' },
    { id: 'pf', dura: 2, tipo: 'comida', nome: 'PF completo', loja: 'Bar do Seu Tico', preco: 27, en: 1, fx: { well: 1.5 }, diz: 'Arroz, feijão, bife e ovo. Agora o dia começou.' },
    { id: 'acai', dura: 2, tipo: 'comida', nome: 'Açaí 700 ml', loja: 'Roxo Forte', preco: 29, en: 1, fx: { well: 2 }, diz: 'Granola até a borda.' },
    { id: 'burger', dura: 1, tipo: 'comida', nome: 'Smash duplo', loja: 'Chapa Suja', preco: 38, fx: { well: 5 }, diz: 'Silêncio total durante oito minutos.' },
    { id: 'poke', dura: 1, tipo: 'comida', nome: 'Poke de salmão', loja: 'Maré Baixa', preco: 49, fx: { well: 2, skill: 0.6 }, diz: 'Leve. A cabeça ficou limpa pra escrever.' },
    { id: 'combinado', dura: 1, tipo: 'comida', nome: 'Combinado de 40 peças', loja: 'Kaze Sushi', preco: 139, fx: { well: 6, buzz: 1.2 }, diz: 'A foto rendeu mais que a janta.' },
    { id: 'cafe', dura: 1, tipo: 'bebida', nome: 'Café coado', loja: 'Bar do Seu Tico', preco: 8, en: 1, diz: 'Forte, sem açúcar.' },
    { id: 'coco', dura: 4, tipo: 'bebida', nome: 'Água de coco', loja: 'Barraca do Nando', preco: 10, fx: { well: 1.5 }, diz: 'Geladinha.' },
    { id: 'cha', dura: 20, tipo: 'bebida', nome: 'Chá de camomila', loja: 'Folha Mansa', preco: 12, fx: { well: 2.5 }, diz: 'O ombro até desceu.' },
    { id: 'mate', dura: 10, tipo: 'bebida', nome: 'Mate gelado', loja: 'Folha Mansa', preco: 13, fx: { skill: 0.4 }, diz: 'O flow agradece.' },
    { id: 'energetico', dura: 60, tipo: 'bebida', nome: 'Energético Trovão', loja: 'Adega 24h', preco: 16, en: 1, fx: { buzz: 0.6, well: -1 }, diz: 'O coração bateu em 140 bpm.' },
    { id: 'verde', dura: 3, tipo: 'bebida', nome: 'Suco verde', loja: 'Maré Baixa', preco: 18, fx: { well: 2, skill: 0.2 }, diz: 'Gosto de grama, mas funciona.' },
  ];
  const NOME = { well: 'bem-estar', skill: 'habilidade', resp: 'respeito', buzz: 'popularidade' };

  const Larica = {
    CARDAPIO, NOME, max: { comida: 2, bebida: 2 }, maxEn: 2,
    get: (id) => CARDAPIO.find((x) => x.id === id),
    hoje(tipo) { return (UZ.S().daily.larica || {})[tipo] || 0; },
    extra() { return UZ.S().daily.enExtra || 0; },
    cheio(tipo) { return Larica.hoje(tipo) >= Larica.max[tipo]; },
    avisoCheio(tipo) {
      const f = UZ.S().player.g === 'f';
      return tipo === 'comida' ? `Você está ${f ? 'cheia' : 'cheio'}. Não cabe mais comida hoje.` : 'Chega de bebida por hoje. Amanhã tem mais.';
    },
    // ---------- despensa: [{ id, v }], v = último dia em que dá para consumir ----------
    despensa() { const p = UZ.S().player; return (p.despensa = p.despensa || []); },
    qtd(id) { return Larica.despensa().filter((x) => !id || x.id === id).length; },
    /** igual com igual (mesmo item, mesma validade), o que vence antes primeiro */
    lotes() {
      const m = {};
      Larica.despensa().forEach((x) => { const k = x.id + '_' + x.v; (m[k] = m[k] || { id: x.id, v: x.v, n: 0 }).n++; });
      return Object.values(m).sort((a, b) => a.v - b.v);
    },
    validade(v) { const n = v - UZ.S().time.day; return n <= 0 ? 'Vence hoje' : n === 1 ? 'Vence amanhã' : `Vence em ${n} dias`; },
    /** compra sem limite por dia; o que limita é o quanto dá para consumir */
    pedir(id) {
      const S = UZ.S(), x = Larica.get(id);
      if (!x) return { ok: false, msg: 'Fora do cardápio.' };
      if (!UZ.Econ.canAfford(x.preco)) return { ok: false, msg: 'Saldo insuficiente.' };
      UZ.Econ.tx(-x.preco, 'comida', `MyLarica: ${x.nome}`, U.uid('lar'));
      const v = S.time.day + x.dura; Larica.despensa().push({ id, v }); UZ.Itens.novo(id);
      return { ok: true, msg: `${x.nome} chegou. Está em Casa, na aba Itens. ${Larica.validade(v)}.` };
    },
    /** o que venceu vai para o lixo */
    tick(day) {
      const l = Larica.despensa(), foi = l.filter((x) => x.v < day); if (!foi.length) return;
      UZ.S().player.despensa = l.filter((x) => x.v >= day);
      const n = {}; foi.forEach((x) => { n[x.id] = (n[x.id] || 0) + 1; });
      UZ.Media.note('sistema', `Estragou e foi pro lixo: ${Object.keys(n).map((id) => Larica.get(id).nome + (n[id] > 1 ? ` x${n[id]}` : '')).join(', ')}.`, { tone: 'bad' });
    },
    /** come ou bebe: o efeito é na hora */
    consumir(id, v) {
      const S = UZ.S(), p = S.player, x = Larica.get(id), l = Larica.despensa(), k = l.findIndex((y) => y.id === id && (v == null || y.v === v));
      if (!x || k < 0) return { ok: false, msg: 'Acabou.' };
      if (Larica.cheio(x.tipo)) return { ok: false, cheio: true, msg: Larica.avisoCheio(x.tipo) };
      l.splice(k, 1);
      const d = S.daily; d.larica = d.larica || {}; d.larica[x.tipo] = Larica.hoje(x.tipo) + 1;
      const saldo = [];
      if (x.en) {
        if (Larica.extra() < Larica.maxEn) { d.enExtra = Larica.extra() + 1; p.energy += 1; UZ.bus.emit('energy', p.energy); saldo.push('+1 energia'); }
        else saldo.push('sem energia extra, o limite de hoje já foi');
      }
      Object.entries(x.fx || {}).forEach(([k, v]) => {
        const antes = p.attrs.pop, e = UZ.Attr.change(k, v, x.nome), r = k === 'buzz' ? p.attrs.pop - antes : e;
        if (Math.abs(r) >= 0.05) saldo.push(`${r > 0 ? '+' : '-'}${Math.abs(r).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de ${NOME[k]}`);
      });
      S.stats.larica = (S.stats.larica || 0) + 1;
      return { ok: true, saldo, msg: x.diz + (saldo.length ? ' ' + saldo.join(', ').replace(/^./, (l) => l.toUpperCase()) + '.' : '') };
    },
  };
  UZ.Larica = Larica;
})(typeof window !== 'undefined' ? window : globalThis);
