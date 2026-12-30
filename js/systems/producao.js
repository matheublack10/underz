/* UNDERZ — PRODUÇÃO DE EVENTO PRÓPRIO: público, preço, custos e risco. Uma conta só, usada pela tela e pelo dia do evento.
 * O lucro é segurado pela economia, não por um teto: o público só paga até certo preço, casa cheia é rara,
 * operar custa pelo tamanho da casa e fazer festa demais cansa quem vai.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  // movimento por dia da semana (0 = domingo): sexta e sábado são os melhores
  const DIA = [0.7, 0.4, 0.44, 0.56, 0.78, 1, 1];
  // por porte: preço que o público acha justo e operação por lugar (segurança, limpeza, brigada, licença)
  const PORTE = { 0: { justo: 26, op: 4.5 }, 2: { justo: 42, op: 7 }, 3: { justo: 50, op: 9 }, 4: { justo: 58, op: 14.5 }, 5: { justo: 68, op: 21.5 } };
  const TAXA = 0.12, PESSOA = 3, CANSA = 42;
  const IMPREVISTOS = ['O gerador falhou e veio outro às pressas', 'A fiscalização pediu mais segurança', 'O som precisou de reparo na hora', 'O bar comprou gelo e copo em dobro'];

  const poi = (id) => UZ.DATA.pois.find((x) => x.id === id);
  const porte = (v) => PORTE[v.tier || 0] || PORTE[2];

  const Producao = {
    DIA, TAXA,
    semana: (day) => day - ((U.wd(day) + 6) % 7), // a segunda-feira daquela semana
    /** evento seu que já ocupa a semana desse dia */
    naSemana(day) { const s = Producao.semana(day); return (UZ.S().ownEvents || []).find((e) => (e.status === 'vendendo' || e.status === 'realizado') && Producao.semana(e.day) === s) || null; },
    trava(day) { const e = Producao.naSemana(day); return e ? `Você já tem "${e.nome}" nessa semana. É um evento por semana.` : null; },
    /** o público cansa de festa sua em sequência: 1 = descansado */
    folego(day, menos) {
      return U.clamp(1 - U.sum((UZ.S().ownEvents || []).filter((e) => e.id !== menos && (e.status === 'vendendo' || e.status === 'realizado')), (e) => { const d = Math.abs(day - e.day); return d < CANSA ? 0.11 * (1 - d / CANSA) : 0; }), 0.5, 1);
    },
    /** quanto esse público acha justo pagar */
    justo(o) {
      const S = UZ.S(), p = S.player, v = poi(o.poi), gente = (o.lineup || []).map((id) => S.chars[id]).filter(Boolean);
      const nome = Math.max(0, ...gente.filter((c) => c.art).map((c) => UZ.Chars.artistPop(c))), dj = Math.max(0, ...gente.filter((c) => !c.art && c.pro).map((c) => c.pro.skill));
      return porte(v).justo * (0.8 + Math.min(1, UZ.Palco.qualidade(o.eq) / 19) * 0.2 + p.attrs.pop / 100 * 0.3 + nome / 100 * 0.12 + dj / 100 * 0.04);
    },
    previsao(o) {
      const S = UZ.S(), p = S.player, v = poi(o.poi);
      const fas = p.fans + U.sum((o.lineup || []).map((id) => S.chars[id]).filter((c) => c && c.art), (c) => c.art.fans * 0.35);
      const promo = Math.min(1.6, 1 + 0.6 * (1 - Math.exp(-(o.promo || 0) / (v.cap * 4))));
      const outros = Math.min(4, S.cityEvents.filter((e) => e.day === o.day && e.kind !== 'batalha' && !e.own).length);
      const conforto = 1 + U.sum(o.serv || [], (k) => UZ.Palco.SERVICOS[k].conf) * 0.012;
      const alcance = (25 + 1.35 * Math.pow(Math.max(0, fas), 0.6)) * promo * conforto * Math.pow(0.94, outros) * (0.75 + p.attrs.resp / 250);
      const justo = Producao.justo(o), aceita = 1 / (1 + Math.pow(Math.max(0, o.price) / (justo * 1.15), 5));
      const dia = DIA[U.wd(o.day)], folego = Producao.folego(o.day, o.id);
      const exp = Math.round(v.cap * (1 - Math.exp(-1.1 * alcance / v.cap)) * aceita * dia * folego);
      return { exp, cap: v.cap, justo, dia, folego };
    },
    monta(o) { const v = poi(o.poi); return Math.round(U.sum(o.serv || [], (k) => UZ.Palco.SERVICOS[k].monta) * Math.max(1, Math.pow(v.cap / 350, 0.8)) / 10) * 10; },
    /** a conta inteira para um público de `att` pessoas. caches = soma já combinada */
    conta(o, att, caches) {
      const v = poi(o.poi), pt = porte(v), sv = UZ.Career.servicos(o.serv, att, UZ.S().player.attrs.pop);
      const ingressos = att * o.price, monta = Producao.monta(o), sinal = Math.round(v.rent * 0.5) + (o.promo || 0) + monta;
      const operacao = Math.round(v.cap * pt.op * 0.5 + att * (pt.op * 0.5 + PESSOA)), equipe = UZ.Palco.custo(o.eq, UZ.Career.eventTier(v)), taxas = Math.round(ingressos * TAXA);
      const resto = v.rent - Math.round(v.rent * 0.5) + operacao + (caches || 0) + equipe + sv.sai + taxas;
      return { ingressos, servicos: sv.entra, sinal, resto, operacao, taxas, equipe, custo: sinal + resto, saldo: ingressos + sv.entra - sinal - resto };
    },
    /** a noite de verdade: quem comprou e faltou, quem apareceu na porta */
    noite: () => (U.rf(0.74, 1.16) + U.rf(0.74, 1.16)) / 2,
    /** noite histórica: rara, e só com a casa já bem ocupada */
    historica: (exp, cap, nota) => exp > cap * 0.5 && U.chance(0.015 + Math.max(0, (nota || 0) - 60) / 1000),
    imprevisto(custo) { return U.chance(0.22) ? { v: Math.round(custo * U.rf(0.03, 0.1)), t: U.pick(IMPREVISTOS) } : null; },
    /** eventos marcados antes desta regra são recalculados pela conta nova */
    acerta(e) { if (!e.v2) { e.v2 = true; e.expected = Producao.previsao(Producao.pedido(e)).exp; } return e; },
    pedido: (e) => ({ id: e.id, poi: e.poi, day: e.day, price: e.price, promo: e.promo, lineup: e.lineup.map((x) => x.id), eq: e.eq, serv: e.serv }),
  };
  UZ.Producao = Producao;
})(typeof window !== 'undefined' ? window : globalThis);
