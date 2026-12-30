/* UNDERZ — MYLARICA: comida e bebida pedidas pelo app. O personagem consome na hora.
 * Limites do dia (S.daily): 2 comidas, 2 bebidas e 2 energias extras. Restaurantes e marcas fictícios.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  // fx: ganho por atributo (well, skill, resp, buzz); en: energia extra
  const CARDAPIO = [
    { id: 'pastel', tipo: 'comida', nome: 'Pastel de feira', loja: 'Barraca do Nando', preco: 14, fx: { well: 2 }, diz: 'O óleo tava quente e você também.' },
    { id: 'dogao', tipo: 'comida', nome: 'Dogão com purê', loja: 'Dogão da Madruga', preco: 19, fx: { well: 3 }, diz: 'Caiu purê na camiseta. Valeu a pena.' },
    { id: 'marmita', tipo: 'comida', nome: 'Marmita da quebrada', loja: 'Cozinha da Zilda', preco: 22, fx: { well: 1.5, resp: 0.4 }, diz: 'Você marcou a cozinha no story. O bairro viu.' },
    { id: 'pf', tipo: 'comida', nome: 'PF completo', loja: 'Bar do Seu Tico', preco: 27, en: 1, fx: { well: 1.5 }, diz: 'Arroz, feijão, bife e ovo. Agora o dia começou.' },
    { id: 'acai', tipo: 'comida', nome: 'Açaí 700 ml', loja: 'Roxo Forte', preco: 29, en: 1, fx: { well: 2 }, diz: 'Granola até a borda.' },
    { id: 'burger', tipo: 'comida', nome: 'Smash duplo', loja: 'Chapa Suja', preco: 38, fx: { well: 5 }, diz: 'Silêncio total durante oito minutos.' },
    { id: 'poke', tipo: 'comida', nome: 'Poke de salmão', loja: 'Maré Baixa', preco: 49, fx: { well: 2, skill: 0.6 }, diz: 'Leve. A cabeça ficou limpa pra escrever.' },
    { id: 'combinado', tipo: 'comida', nome: 'Combinado de 40 peças', loja: 'Kaze Sushi', preco: 139, fx: { well: 6, buzz: 1.2 }, diz: 'A foto rendeu mais que a janta.' },
    { id: 'cafe', tipo: 'bebida', nome: 'Café coado', loja: 'Bar do Seu Tico', preco: 8, en: 1, diz: 'Forte, sem açúcar.' },
    { id: 'coco', tipo: 'bebida', nome: 'Água de coco', loja: 'Barraca do Nando', preco: 10, fx: { well: 1.5 }, diz: 'Geladinha.' },
    { id: 'cha', tipo: 'bebida', nome: 'Chá de camomila', loja: 'Folha Mansa', preco: 12, fx: { well: 2.5 }, diz: 'O ombro até desceu.' },
    { id: 'mate', tipo: 'bebida', nome: 'Mate gelado', loja: 'Folha Mansa', preco: 13, fx: { skill: 0.4 }, diz: 'O flow agradece.' },
    { id: 'energetico', tipo: 'bebida', nome: 'Energético Trovão', loja: 'Adega 24h', preco: 16, en: 1, fx: { buzz: 0.6, well: -1 }, diz: 'O coração bateu em 140 bpm.' },
    { id: 'verde', tipo: 'bebida', nome: 'Suco verde', loja: 'Maré Baixa', preco: 18, fx: { well: 2, skill: 0.2 }, diz: 'Gosto de grama, mas funciona.' },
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
    /** paga, consome e aplica na hora */
    pedir(id) {
      const S = UZ.S(), p = S.player, x = Larica.get(id);
      if (!x) return { ok: false, msg: 'Fora do cardápio.' };
      if (Larica.cheio(x.tipo)) return { ok: false, cheio: true, msg: Larica.avisoCheio(x.tipo) };
      if (!UZ.Econ.canAfford(x.preco)) return { ok: false, msg: 'Saldo insuficiente.' };
      UZ.Econ.tx(-x.preco, 'comida', `MyLarica: ${x.nome}`, U.uid('lar'));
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
