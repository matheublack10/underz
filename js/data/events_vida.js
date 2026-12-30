/* UNDERZ — Eventos de VIDA: família, amor, amizade, dinheiro, saúde e risco.
 * Cada evento tem condições de elegibilidade, recarga mínima, variações de
 * texto e consequências reais (atributos, relações, dinheiro, estados).
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, X = UZ.EX;
  const E = (o) => UZ.DATA.events.push(o);
  const pk = (a) => U.pick(a);

  // ======================= FAMÍLIA =======================
  E({
    id: 'mae_preocupada', cat: 'familia', title: 'Ligação de casa', weight: 2, cooldown: 45,
    cond: () => X.p().money < 350,
    bind: () => { const m = X.fam('mãe') || X.parent(); return m && m.lv >= 1 ? { m: m.id } : null; },
    text: (S, c) => `${X.n(c.m)} liga preocupada: "${pk(['Você tá conseguindo pagar suas coisas?', 'Música é bonito, mas e a conta de luz?', 'Fiquei sabendo que você tá no aperto. Fala comigo.'])}"`,
    choices: [
      { t: 'Conversar com calma e prometer se organizar', fx: (S, c) => X.fx({ well: 3, rel: [[c.m, 0.5]] }) + '. Ela ficou mais tranquila.' },
      { t: 'Mostrar seus planos e números da carreira', fx: (S, c) => X.a().pop > 30 ? X.fx({ well: 4, rel: [[c.m, 0.8]] }) + '. Ela viu que a coisa tá andando.' : X.fx({ well: -1, rel: [[c.m, 0.2]] }) + '. Ela ouviu, mas continua preocupada.' },
      { t: 'Desconversar', passive: true, fx: (S, c) => X.fx({ well: -2, rel: [[c.m, -0.6]] }) + '. Ela desligou chateada.' },
    ],
  });
  E({
    id: 'pai_trampo_fixo', cat: 'familia', title: 'Papo sério com o pai', weight: 2, cooldown: 70,
    cond: (S) => !X.p().job && UZ.Econ.home().id === 'h_familia' && S.time.day > 14,
    bind: () => { const p = X.fam('pai'); return p ? { pai: p.id } : null; },
    text: (S, c) => `${X.n(c.pai)} chama você na cozinha: "Tá na hora de arrumar um trampo fixo. Música não paga boleto."`,
    choices: [
      { t: 'Concordar e procurar emprego', fx: (S, c) => X.fx({ rel: [[c.pai, 0.7]], well: 1 }) + '. Ele deu um tapinha no seu ombro.' },
      { t: 'Explicar que a música é seu trabalho', fx: (S, c) => (X.a().pop > 25 || X.p().money > 2000 ? X.fx({ rel: [[c.pai, 0.4]], resp: 0.3 }) + '. Ele não entende, mas respeita.' : X.fx({ rel: [[c.pai, -0.5]], well: -2 }) + '. Ele balançou a cabeça.') },
      { t: 'Discutir feio', fx: (S, c) => X.fx({ rel: [[c.pai, -1.6, true]], well: -6 }) + '. A casa ficou pesada por dias.' },
    ],
  });
  E({
    id: 'aniversario_familia', cat: 'familia', title: 'Aniversário em família', weight: 1.4, cooldown: 90,
    bind: () => { const f = X.contact((x) => x.c.role === 'familia' && x.lv >= 1); return f ? { f: f.id } : null; },
    text: (S, c) => `Hoje é aniversário de ${X.n(c.f)} (${UZ.Chars.get(c.f).sub}). Vai ter bolo e família reunida.`,
    choices: [
      { t: 'Ir com presente (R$ 120)', req: () => UZ.Econ.canAfford(120) || 'Sem grana', fx: (S, c) => X.fx({ money: [-120, 'lazer', 'Presente de aniversário'], rel: [[c.f, 1.1]], well: 4 }) },
      { t: 'Cantar uma música feita pra ocasião', fx: (S, c) => X.fx({ rel: [[c.f, 1.3]], well: 5, skill: 0.2 }) + '. Teve gente chorando.' },
      { t: 'Mandar mensagem e não ir', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.4]] }) },
    ],
  });
  E({
    id: 'irmao_pede_grana', cat: 'familia', title: 'Pedido de ajuda', weight: 1.5, cooldown: 60,
    cond: () => X.p().money > 600,
    bind: () => { const f = X.contact((x) => x.c.role === 'familia' && /irm|prim/.test(x.c.sub)); return f ? { f: f.id } : null; },
    valor: () => X.bolso(300),
    text: (S, c) => `${X.n(c.f)} pede ${U.money(c.v)} ${pk(['pra pagar a faculdade', 'emprestado até o fim do mês', 'pra arrumar a moto'])}.`,
    choices: [
      { t: (S, c) => `Ajudar (${U.money(c.v || 300)})`, fx: (S, c) => { if (X.roll(0.55)) X.later(U.ri(20, 40), 'familia_devolve', { f: c.f, m: c.v }); return X.fx({ money: [-(c.v || 300), 'familia', 'Ajuda à família'], rel: [[c.f, 1]] }); } },
      { t: (S, c) => `Dar metade (${U.money((c.v || 300) / 2)})`, fx: (S, c) => X.fx({ money: [-(c.v || 300) / 2, 'familia', 'Ajuda à família'], rel: [[c.f, 0.4]] }) },
      { t: 'Negar', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.6]] }) },
    ],
  });
  E({
    id: 'familia_devolve', cat: 'familia', title: 'Dívida paga', trigger: true, notice: true, cooldown: 0,
    text: (S, c) => `${X.n(c.f)} devolveu o dinheiro que você emprestou, com um bilhete de agradecimento.`,
    fx: (S, c) => X.fx({ money: [c.m || 300, 'familia', 'Devolução de empréstimo'], rel: [[c.f, 0.4]] }),
  });
  E({
    id: 'almoco_domingo', cat: 'familia', title: 'Almoço de domingo', weight: 2.2, cooldown: 25,
    cond: (S) => U.wd(S.time.day) === 0 && UZ.Econ.home().id !== 'h_familia',
    bind: () => { const f = X.parent(); return f && f.lv >= 1 ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)}: "Domingo tem ${pk(['feijoada', 'macarronada', 'churrasco', 'lasanha'])}. Vem? Faz tempo que você não aparece."`,
    choices: [
      { t: 'Ir (1 de energia)', req: () => X.p().energy >= 1 || 'Sem energia', fx: (S, c) => { X.p().energy -= 1; UZ.Rel.contacts().filter((x) => x.c.role === 'familia').forEach((x) => UZ.Rel.change(x.id, 0.35, 'Almoço de domingo', { silent: true })); return X.fx({ well: 6 }) + ' · Família toda mais próxima'; } },
      { t: 'Hoje não dá', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.3]] }) },
    ],
  });
  E({
    id: 'familia_doenca', cat: 'familia', title: 'Notícia difícil', weight: 0.8, cooldown: 200,
    bind: () => { const f = X.parent() || X.fam(); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)} foi internado(a) para exames. Os remédios não estão cobertos.`,
    choices: [
      { t: 'Pagar os remédios (R$ 900)', req: () => UZ.Econ.canAfford(900) || 'Sem grana suficiente', fx: (S, c) => X.fx({ money: [-900, 'familia', 'Remédios'], rel: [[c.f, 1.6]], well: -2 }) + '. Ele(a) já está se recuperando.' },
      { t: 'Ficar no hospital fazendo companhia', fx: (S, c) => X.fx({ rel: [[c.f, 1.2]], well: -4, energy: -2 }) },
      { t: 'Não tenho como ajudar agora', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.4]], well: -6 }) },
    ],
  });
  E({
    id: 'primo_quer_rimar', cat: 'familia', title: 'O primo quer ser MC', weight: 1, cooldown: 180,
    bind: () => { const f = X.fam('primo') || X.fam('prima'); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)} mandou um áudio rimando e pede sua opinião sincera. Tá cru, mas tem vontade.`,
    choices: [
      { t: 'Pagar uma sessão de estúdio pra ele(a) (R$ 200)', req: () => UZ.Econ.canAfford(200) || 'Sem grana', fx: (S, c) => X.fx({ money: [-200, 'producao', 'Estúdio para o primo'], rel: [[c.f, 1.4]], resp: 0.6, persona: { engajado: 2 } }) + '. A quebrada viu você apoiando os novos.' },
      { t: 'Dar conselhos e indicar a batalha', fx: (S, c) => X.fx({ rel: [[c.f, 0.6]] }) },
      { t: 'Zoar o áudio', fx: (S, c) => X.fx({ rel: [[c.f, -1.2, true]], well: -1 }) },
    ],
  });
  E({
    id: 'pais_orgulhosos', cat: 'familia', title: 'Orgulho em casa', weight: 1, once: true, notice: true, tone: 'good',
    cond: () => X.a().pop >= 35,
    bind: () => { const f = X.parent(); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)} viu você numa página de notícias e mandou print para a família inteira.`,
    fx: (S, c) => X.fx({ well: 6, rel: [[c.f, 0.8]] }),
  });
  E({
    id: 'casa_cheia', cat: 'familia', title: 'Casa cheia', weight: 1.4, cooldown: 60,
    cond: (S) => UZ.Econ.home().id === 'h_familia' && S.time.day > 20,
    text: () => 'Parentes vieram passar uns dias. Sem espaço para gravar, sem silêncio para escrever.',
    choices: [
      { t: 'Ir escrever na biblioteca', fx: () => X.fx({ well: -1, skill: 0.3 }) },
      { t: 'Fone no ouvido e paciência', fx: () => X.fx({ well: -3 }) },
      { t: 'Reclamar com todo mundo', fx: () => { const f = X.parent(); return X.fx({ well: -2, rel: f ? [[f.id, -0.7, true]] : [] }); } },
    ],
  });
  E({
    id: 'mae_manda_pix', cat: 'familia', title: 'Pix inesperado', weight: 1.4, cooldown: 70, notice: true, tone: 'good',
    cond: () => X.p().money < 0,
    bind: () => { const m = X.fam('mãe') || X.parent(); return m && m.lv >= 3 ? { m: m.id } : null; },
    text: (S, c) => `${X.n(c.m)} mandou R$ 250 sem você pedir: "Não fala pro seu pai."`,
    fx: (S, c) => X.fx({ money: [250, 'familia', 'Ajuda da família'], well: 3 }),
  });
  E({
    id: 'pai_desaprova_letra', cat: 'familia', title: 'Seu pai ouviu sua música', weight: 1.5, cooldown: 120,
    cond: () => { const s = UZ.Music.playerSongs()[0]; return s && UZ.S().time.day - s.r < 20 && ['diss', 'festa', 'ostentacao'].includes(s.th); },
    bind: () => { const f = X.fam('pai') || X.parent(); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)}: "Ouvi sua música nova. É isso que você quer passar pro mundo?"`,
    choices: [
      { t: 'Explicar a ideia por trás da letra', fx: (S, c) => X.fx({ rel: [[c.f, 0.4]], well: 1 }) },
      { t: '"Arte não é pra todo mundo entender"', fx: (S, c) => X.fx({ rel: [[c.f, -0.7]], persona: { polemico: 1 } }) },
      { t: 'Prometer fazer algo pra família', fx: (S, c) => { S.flags.promessaFamilia = S.time.day; return X.fx({ rel: [[c.f, 0.8]] }) + '. Promessa é dívida.'; } },
    ],
  });
  E({
    id: 'casamento_primo', cat: 'familia', title: 'Convite de casamento', weight: 1, cooldown: 240,
    bind: () => { const f = X.contact((x) => x.c.role === 'familia' && /prim|irm/.test(x.c.sub)); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)} vai casar e quer que você cante na festa.`,
    choices: [
      { t: 'Cantar de graça e curtir a festa', fx: (S, c) => X.fx({ rel: [[c.f, 1.5]], well: 5, fans: U.ri(10, 40) }) + '. Os vídeos rodaram nos grupos da família.' },
      { t: 'Cobrar cachê de amigo (R$ 300)', fx: (S, c) => X.fx({ money: [300, 'show', 'Casamento'], rel: [[c.f, 0.2]] }) },
      { t: 'Recusar: agenda cheia', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.8]] }) },
    ],
  });

  // ======================= AMOR =======================
  const partner = () => UZ.Rel.partner();
  E({
    id: 'parceiro_questiona_grana', cat: 'amor', title: 'Conversa sobre o futuro', weight: 2.2, cooldown: 60,
    cond: () => partner() && X.p().money < X.monthly(),
    bind: () => ({ np: partner().id }),
    text: (S, c) => `${X.n(c.np)}: "Eu te amo, mas a gente precisa falar sério. Essa instabilidade financeira tá me assustando."`,
    choices: [
      { t: 'Prometer arrumar uma renda fixa', fx: (S, c) => { S.flags.promessaRenda = S.time.day; X.later(45, 'cobranca_promessa', { np: c.np }); return X.fx({ rel: [[c.np, 0.5]], well: 1 }) + '. Ela(e) vai lembrar dessa promessa.'; } },
      { t: 'Mostrar que a música vai dar certo', fx: (S, c) => X.a().pop > 35 ? X.fx({ rel: [[c.np, 0.6]] }) : X.fx({ rel: [[c.np, -0.6]], well: -3 }) },
      { t: 'Ficar na defensiva', fx: (S, c) => X.fx({ rel: [[c.np, -1.2]], well: -5 }) },
    ],
  });
  E({
    id: 'cobranca_promessa', cat: 'amor', title: 'E a promessa?', trigger: true, cooldown: 0,
    cond: (S, c) => partner() && partner().id === c.np,
    text: (S, c) => `${X.n(c.np)} lembra: "Faz mais de um mês que você prometeu se organizar com dinheiro."`,
    choices: [
      { t: 'Mostrar o progresso', req: () => (X.p().job || X.p().money > X.monthly() * 2) || 'Você não tem progresso para mostrar', fx: (S, c) => X.fx({ rel: [[c.np, 1]], well: 4 }) },
      { t: 'Pedir mais tempo', passive: true, fx: (S, c) => X.fx({ rel: [[c.np, -1]], well: -4 }) },
    ],
  });
  E({
    id: 'ciume_fas', cat: 'amor', title: 'Ciúmes', weight: 1.6, cooldown: 50,
    cond: () => partner() && X.a().pop > 20,
    bind: () => ({ np: partner().id }),
    text: (S, c) => `${X.n(c.np)} viu comentários de fãs flertando com você: "Você responde todo mundo, né?"`,
    choices: [
      { t: 'Postar uma foto do casal', fx: (S, c) => X.fx({ rel: [[c.np, 0.8]], persona: { reservado: -1 }, fans: -U.ri(0, 20) }) },
      { t: 'Explicar que é só trabalho', fx: (S, c) => UZ.Chars.get(c.np).traits.jealousy > 0.6 ? X.fx({ rel: [[c.np, -0.6]], well: -2 }) : X.fx({ rel: [[c.np, 0.3]] }) },
      { t: 'Achar exagero e mudar de assunto', fx: (S, c) => X.fx({ rel: [[c.np, -1]], well: -3 }) },
    ],
  });
  E({
    id: 'viagem_casal', cat: 'amor', title: 'Proposta de viagem', weight: 1.2, cooldown: 120,
    cond: () => partner() && UZ.Rel.level(partner().id) >= 4,
    bind: () => ({ np: partner().id }),
    text: (S, c) => `${X.n(c.np)} sugere um fim de semana no litoral. "Só nós dois, sem celular."`,
    choices: [
      { t: 'Ir (R$ 800)', req: () => UZ.Econ.canAfford(800) || 'Sem grana', fx: (S, c) => X.fx({ money: [-800, 'lazer', 'Viagem a dois'], rel: [[c.np, 1.2]], well: 10, mood: ['Viagem recente', 3, 14] }) },
      { t: 'Propor algo barato aqui mesmo', fx: (S, c) => X.fx({ money: [-80, 'lazer', 'Passeio'], rel: [[c.np, 0.5]], well: 4 }) },
      { t: 'Agora não, foco na carreira', passive: true, fx: (S, c) => X.fx({ rel: [[c.np, -0.7]], well: -1 }) },
    ],
  });
  E({
    id: 'parceiro_negligenciado', cat: 'amor', title: '"Você sumiu"', trigger: true, cooldown: 20,
    cond: (S, c) => partner() && partner().id === c.npc,
    text: (S, c) => `${X.n(c.npc)}: "Faz dias que eu não te vejo. Eu ainda sou prioridade pra você?"`,
    choices: [
      { t: 'Marcar um encontro especial (R$ 150)', req: () => UZ.Econ.canAfford(150) || 'Sem grana', fx: (S, c) => X.fx({ money: [-150, 'lazer', 'Encontro'], rel: [[c.npc, 1.1]], well: 3 }) },
      { t: 'Pedir desculpas e explicar a correria', fx: (S, c) => X.fx({ rel: [[c.npc, 0.4]] }) },
      { t: 'Terminar o namoro', fx: (S, c) => { UZ.Rel.breakUp(c.npc, 'Você terminou'); return 'Vocês terminaram.'; } },
    ],
  });
  E({
    id: 'crush_role', cat: 'amor', title: 'Olhares no rolê', tag: 'role', weight: 2, cooldown: 45,
    cond: () => !partner(),
    bind: () => { const c = UZ.Chars.makeCrush(); return c ? { npc: c.id } : null; },
    text: (S, c) => `${X.n(c.npc)} (${UZ.Chars.get(c.npc).sub}) não para de olhar para você e vem puxar assunto.`,
    choices: [
      { t: 'Trocar contato e conversar a noite toda', fx: (S, c) => X.fx({ rel: [[c.npc, 1.8]], well: 3 }) },
      { t: 'Ser simpático(a), mas sem dar abertura', fx: (S, c) => X.fx({ rel: [[c.npc, 0.5]] }) },
      { t: 'Ignorar', passive: true, fx: () => 'Fica pra próxima.' },
    ],
  });
  E({
    id: 'ex_aparece', cat: 'amor', title: 'Mensagem do passado', weight: 1, cooldown: 120,
    bind: () => { const e = X.contact((x) => x.r.ex); return e ? { npc: e.id } : null; },
    text: (S, c) => `${X.n(c.npc)}: "Oi. Pensei em você hoje. Tudo bem?"`,
    choices: [
      { t: 'Conversar numa boa', fx: (S, c) => X.fx({ rel: [[c.npc, 0.8]], well: 1 }) },
      { t: 'Bloquear', fx: (S, c) => X.fx({ rel: [[c.npc, -1, true]], well: 2 }) },
      { t: 'Contar para o(a) parceiro(a) atual', req: () => !!partner() || 'Você está solteiro(a)', fx: (S, c) => X.fx({ rel: [[partner().id, 0.6]] }) },
    ],
  });
  E({
    id: 'parceiro_ajuda_carreira', cat: 'amor', title: 'Ajuda inesperada', weight: 1.2, cooldown: 150,
    cond: () => partner() && UZ.Rel.level(partner().id) >= 4,
    bind: () => ({ np: partner().id }),
    text: (S, c) => `${X.n(c.np)} se oferece para cuidar das suas redes por um mês. "Eu entendo de foto e de algoritmo."`,
    choices: [
      { t: 'Aceitar', fx: (S, c) => X.fx({ fans: Math.round(X.p().fans * 0.06) + 40, buzz: 3, rel: [[c.np, 0.5]] }) + '. Os posts ficaram muito melhores.' },
      { t: 'Recusar: misturar trabalho e amor não dá', passive: true, fx: (S, c) => X.fx({ rel: [[c.np, -0.2]] }) },
    ],
  });
  E({
    id: 'morar_juntos', cat: 'amor', title: 'Morar juntos?', weight: 1, cooldown: 240,
    cond: (S) => partner() && UZ.Rel.level(partner().id) >= 5 && S.time.day - (partner().r.since || 0) > 90 && UZ.Econ.home().id !== 'h_familia',
    bind: () => ({ np: partner().id }),
    text: (S, c) => `${X.n(c.np)}: "E se eu viesse morar com você? A gente divide as contas."`,
    choices: [
      { t: 'Aceitar', fx: (S, c) => { X.p().lifeExtra = (X.p().lifeExtra || 0); X.p().together = c.np; return X.fx({ well: 8, rel: [[c.np, 0.6]], mood: ['Casa com amor', 4, 120] }); } },
      { t: 'Ainda é cedo', passive: true, fx: (S, c) => X.fx({ rel: [[c.np, -0.6]] }) },
    ],
  });
  E({
    id: 'boato_traicao', cat: 'amor', title: 'Boato', weight: 0.8, cooldown: 330,
    cond: () => partner() && X.a().pop > 30,
    bind: () => ({ np: partner().id }),
    text: (S, c) => `Uma página de fofoca postou uma foto sua abraçando alguém num show. ${X.n(c.np)} viu.`,
    choices: [
      { t: 'Explicar tudo com calma', fx: (S, c) => X.fx({ rel: [[c.np, UZ.Chars.get(c.np).traits.loyalty > 0.5 ? 0.2 : -0.6]] }) },
      { t: 'Desmentir publicamente', fx: (S, c) => X.fx({ rel: [[c.np, 0.4]], buzz: 2, persona: { polemico: 1 } }) },
      { t: 'Ignorar a fofoca', passive: true, fx: (S, c) => X.fx({ rel: [[c.np, -0.9]], well: -3 }) },
    ],
  });
  E({
    id: 'namoro_rotina', cat: 'amor', title: 'Caiu na rotina', weight: 1.1, cooldown: 240,
    cond: (S) => partner() && S.time.day - (partner().r.since || 0) > 120,
    bind: () => ({ np: partner().id }),
    text: (S, c) => `${X.n(c.np)}: "Faz semanas que a gente só fala de agenda e boleto. Cadê a gente?"`,
    choices: [
      { t: 'Sumir um fim de semana, só vocês dois (R$ 600)', req: () => UZ.Econ.canAfford(600) || 'Faltam R$ 600', fx: (S, c) => X.fx({ money: [-600, 'lazer', 'Fim de semana a dois'], well: 3, rel: [[c.np, 0.6]] }) },
      { t: 'Prometer que vai abrir espaço na agenda', fx: (S, c) => X.fx({ rel: [[c.np, X.roll(0.4) ? 0.1 : -0.7]] }) },
      { t: 'Dizer que é só uma fase', passive: true, fx: (S, c) => X.fx({ rel: [[c.np, -0.9]], well: -2 }) },
    ],
  });
  E({
    id: 'namoro_proposta_fora', cat: 'amor', title: 'Convite pra longe', weight: 0.9, cooldown: 400,
    cond: (S) => partner() && S.time.day - (partner().r.since || 0) > 200,
    bind: () => ({ np: partner().id }),
    text: (S, c) => `${X.n(c.np)} recebeu uma proposta de trabalho em outra cidade. São seis meses fora.`,
    choices: [
      { t: 'Dar força pra ir e segurar a distância', fx: (S, c) => X.fx({ rel: [[c.np, 0.5]], mood: ['Saudade', -6, 60] }) },
      { t: 'Pedir pra ficar', fx: (S, c) => (UZ.Chars.get(c.np).traits.ambition > 0.55 ? X.fx({ rel: [[c.np, -1.4]], well: -3 }) + ' · Ficou, mas magoou.' : X.fx({ rel: [[c.np, 0.2]] }) + ' · Ficou por vocês.') },
      { t: 'Não opinar', passive: true, fx: (S, c) => X.fx({ rel: [[c.np, -0.8]] }) },
    ],
  });
  E({
    id: 'namoro_exposto', cat: 'amor', title: 'Casal na boca do povo', weight: 1, cooldown: 280,
    cond: () => partner() && X.a().pop > 50,
    bind: () => ({ np: partner().id }),
    text: (S, c) => `Acharam o perfil de ${X.n(c.np)} e encheram de comentário maldoso. "Eu não escolhi essa vida pública."`,
    choices: [
      { t: 'Defender em público', fx: (S, c) => X.fx({ rel: [[c.np, 0.5]], buzz: 2, resp: 0.4, persona: { polemico: 1 } }) },
      { t: 'Tirar o casal das redes', fx: (S, c) => X.fx({ rel: [[c.np, 0.3]], buzz: -2, persona: { reservado: 2 } }) },
      { t: 'Falar pra não ler os comentários', passive: true, fx: (S, c) => X.fx({ rel: [[c.np, -0.8]], well: -2 }) },
    ],
  });
  E({
    id: 'fa_obsessivo', cat: 'amor', title: 'Fã além do limite', weight: 0.8, cooldown: 200,
    cond: () => X.a().pop > 42,
    text: () => 'Um perfil manda dezenas de mensagens por dia e apareceu na porta do seu prédio.',
    choices: [
      { t: 'Registrar ocorrência e reforçar segurança (R$ 500)', req: () => UZ.Econ.canAfford(500) || 'Sem grana', fx: () => X.fx({ money: [-500, 'outros', 'Segurança'], well: 2 }) },
      { t: 'Falar publicamente sobre limites', fx: () => X.fx({ resp: 1, persona: { engajado: 1 }, well: -1 }) },
      { t: 'Ignorar e torcer para passar', passive: true, fx: () => X.fx({ well: -6, mood: ['Medo', -4, 20] }) },
    ],
  });
  E({
    id: 'flerte_artista', cat: 'amor', title: 'Clima no estúdio', weight: 1, cooldown: 120,
    bind: () => { const a = X.contact((x) => x.c.art && UZ.Rel.isRomantic(x.id) && x.lv >= 1 && !x.r.dating); return a ? { npc: a.id } : null; },
    text: (S, c) => `Depois de uma sessão, ${X.n(c.npc)} fica até tarde conversando com você. Rolou um clima.`,
    choices: [
      { t: 'Deixar rolar', fx: (S, c) => { const pr = partner(); let s = X.fx({ rel: [[c.npc, 1.4]], well: 3 }); if (pr && X.roll(0.4)) s += ' · ' + X.fx({ rel: [[pr.id, -2, true]], well: -6, resp: -1 }) + ' — e alguém viu.'; return s; } },
      { t: 'Manter o profissionalismo', fx: (S, c) => X.fx({ rel: [[c.npc, 0.3]] }) },
    ],
  });
  E({
    id: 'nunca_esta', cat: 'amor', title: '"Você nunca está"', weight: 1.4, cooldown: 90,
    cond: (S) => partner() && (S.stats.shows || 0) + (S.stats.batalhas || 0) > 6,
    bind: () => ({ np: partner().id }),
    text: (S, c) => `${X.n(c.np)}: "Show, batalha, estúdio... e eu? Eu fico em que lugar?"`,
    choices: [
      { t: 'Levar para o próximo show como convidado(a) VIP', fx: (S, c) => X.fx({ rel: [[c.np, 0.9]] }) },
      { t: 'Reservar um dia da semana só pra vocês', fx: (S, c) => X.fx({ rel: [[c.np, 0.7]], mood: ['Dia do casal', 2, 30] }) },
      { t: '"É a minha carreira"', passive: true, fx: (S, c) => X.fx({ rel: [[c.np, -1.3]], well: -3 }) },
    ],
  });

  // ======================= AMIZADE =======================
  E({
    id: 'amigo_negligenciado', cat: 'amizade', title: 'Amizade esfriando', trigger: true, cooldown: 45,
    text: (S, c) => `${X.n(c.npc)}: "${pk([X.conhecido() ? 'Aí, virou estrela e esqueceu dos amigos?' : 'Aí, sumiu e esqueceu dos amigos?', 'Faz tempo que você não aparece, hein.', 'Mandei mensagem semana passada e nada...'])}"`,
    choices: [
      { t: 'Chamar pra comer algo hoje (R$ 50)', req: () => UZ.Econ.canAfford(50) || 'Sem grana', fx: (S, c) => X.fx({ money: [-50, 'lazer', 'Rolê com amigo'], rel: [[c.npc, 1]], well: 2 }) },
      { t: 'Pedir desculpas pela ausência', fx: (S, c) => X.fx({ rel: [[c.npc, 0.5]] }) },
      { t: '"Tô na correria, você entende"', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -0.5]] }) },
    ],
  });
  E({
    id: 'ex_amigo_critica', cat: 'amizade', title: 'Ex-amigo ressentido', trigger: true, cooldown: 60,
    text: (S, c) => `${X.n(c.npc)}, que já foi muito próximo(a), postou: "Tem gente que esquece quem tava junto no começo."`,
    choices: [
      { t: 'Ligar e tentar resolver', fx: (S, c) => X.roll(0.5) ? X.fx({ rel: [[c.npc, 1.2]], well: 2 }) + '. Choraram juntos no telefone.' : X.fx({ rel: [[c.npc, -0.8, true]], well: -2 }) + '. Ele(a) não atendeu.' },
      { t: 'Responder publicamente', fx: (S, c) => X.fx({ rel: [[c.npc, -2, true]], buzz: 2, resp: -0.5, persona: { polemico: 2 } }) },
      { t: 'Deixar quieto', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -1.2, true]], well: -2 }) + '. A mágoa virou antipatia.' },
    ],
  });
  E({
    id: 'amigo_emprestimo', cat: 'amizade', title: 'Amigo no sufoco', weight: 1.4, cooldown: 90,
    cond: () => X.p().money > 700,
    bind: () => { const f = X.friend(2); return f ? { f: f.id } : null; },
    valor: () => X.bolso(400),
    text: (S, c) => `${X.n(c.f)} perdeu o emprego e pede ${U.money(c.v)} emprestado.`,
    choices: [
      { t: 'Emprestar', fx: (S, c) => { if (X.roll(UZ.Chars.get(c.f).traits.loyalty * 0.8 + 0.1)) X.later(U.ri(20, 50), 'amigo_devolve', { f: c.f, m: c.v }); else X.later(60, 'amigo_calote', { f: c.f, m: c.v }); return X.fx({ money: [-(c.v || 400), 'outros', 'Empréstimo a amigo'], rel: [[c.f, 1.2]] }); } },
      { t: 'Ajudar a procurar trampo', fx: (S, c) => X.fx({ rel: [[c.f, 0.5]] }) },
      { t: 'Não posso', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.6]] }) },
    ],
  });
  E({ id: 'amigo_devolve', cat: 'amizade', title: 'Palavra cumprida', trigger: true, notice: true, cooldown: 0, tone: 'good', text: (S, c) => `${X.n(c.f)} devolveu os ${U.money(c.m || 400)} e ainda pagou um lanche.`, fx: (S, c) => X.fx({ money: [c.m || 400, 'outros', 'Devolução de empréstimo'], rel: [[c.f, 0.6]] }) });
  E({
    id: 'amigo_calote', cat: 'amizade', title: 'Calote', trigger: true, cooldown: 0,
    text: (S, c) => `Dois meses depois, ${X.n(c.f)} não fala mais no dinheiro emprestado.`,
    choices: [
      { t: 'Cobrar com jeito', fx: (S, c) => X.roll(0.5) ? X.fx({ money: [(c.m || 400) / 2, 'outros', 'Parte do empréstimo'], rel: [[c.f, -0.2]] }) : X.fx({ rel: [[c.f, -0.8, true]] }) },
      { t: 'Esquecer e manter a amizade', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, 0.3]], well: -1 }) },
      { t: 'Expor nas redes', fx: (S, c) => X.fx({ rel: [[c.f, -2.5, true]], resp: -0.8, buzz: 1.5 }) },
    ],
  });
  E({
    id: 'amigo_aniversario', cat: 'amizade', title: 'Festa de aniversário', weight: 1.6, cooldown: 45,
    bind: () => { const f = X.friend(2); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)} faz aniversário e chamou a galera para a laje.`,
    choices: [
      { t: 'Ir e levar a caixa de som', req: () => X.p().energy >= 1 || 'Sem energia', fx: (S, c) => { X.p().energy -= 1; return X.fx({ rel: [[c.f, 1]], well: 5, money: [-40, 'lazer', 'Presente'] }); } },
      { t: 'Mandar um áudio cantando parabéns', fx: (S, c) => X.fx({ rel: [[c.f, 0.3]] }) },
      { t: 'Esquecer', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.7]] }) },
    ],
  });
  E({
    id: 'beat_presente', cat: 'amizade', title: 'Beat de presente', weight: 1.4, cooldown: 70,
    bind: () => { const f = X.contact((x) => x.c.pro && x.c.pro.friend && x.lv >= 3); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)} mandou um beat: "Fiz pensando em você. É seu se quiser."`,
    choices: [
      { t: 'Aceitar e guardar para o próximo projeto', fx: (S, c) => { const q = Math.round(UZ.Chars.get(c.f).pro.skill + U.rf(0, 10)); (X.p().giftBeats = X.p().giftBeats || []).push({ q, from: c.f }); return X.fx({ rel: [[c.f, 0.5]] }) + ` · Beat (qualidade ${q}) disponível na produção.`; } },
      { t: 'Agradecer, mas recusar', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.3]] }) },
    ],
  });
  E({
    id: 'amigo_inveja', cat: 'amizade', title: 'Clima estranho', weight: 1.2, cooldown: 120,
    cond: () => X.a().pop > 28,
    bind: () => { const f = X.contact((x) => x.c.role === 'amigo' && x.lv >= 2 && x.c.traits.jealousy > 0.5); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)} anda soltando comentários atravessados sobre o seu sucesso.`,
    choices: [
      { t: 'Chamar pra participar de um som seu', fx: (S, c) => X.fx({ rel: [[c.f, 1.2]], resp: 0.3 }) },
      { t: 'Conversar francamente', fx: (S, c) => X.roll(0.6) ? X.fx({ rel: [[c.f, 0.8]] }) : X.fx({ rel: [[c.f, -1, true]] }) },
      { t: 'Se afastar', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -1.2]], well: -1 }) },
    ],
  });
  E({
    id: 'amigo_crise', cat: 'amizade', title: 'Um amigo não está bem', weight: 1.2, cooldown: 120,
    bind: () => { const f = X.friend(3); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)} manda mensagem de madrugada: "Tô mal. Não sei com quem falar."`,
    choices: [
      { t: 'Ir até lá (1 de energia)', req: () => X.p().energy >= 1 || 'Sem energia hoje', fx: (S, c) => { X.p().energy -= 1; return X.fx({ rel: [[c.f, 1.8]], well: -2 }) + '. Ele(a) nunca vai esquecer.'; } },
      { t: 'Ligar e ficar horas conversando', fx: (S, c) => X.fx({ rel: [[c.f, 1]], well: -1 }) },
      { t: 'Responder no dia seguinte', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.8]] }) },
    ],
  });
  E({
    id: 'role_surpresa', cat: 'amizade', title: 'Sequestro amigável', weight: 1.8, cooldown: 25,
    bind: () => { const f = X.friend(2); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)} e a galera aparecem na sua porta: "Hoje você vai sair com a gente, sem desculpa."`,
    choices: [
      { t: 'Ir (R$ 60)', req: () => UZ.Econ.canAfford(60) || 'Sem grana', fx: (S, c) => X.fx({ money: [-60, 'lazer', 'Rolê com a galera'], well: 5, rel: [[c.f, 0.7]] }) },
      { t: 'Ficar em casa trabalhando', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.3]], skill: 0.2 }) },
    ],
  });
  E({
    id: 'amigo_quer_empresariar', cat: 'amizade', title: 'Proposta de amigo', weight: 1, cooldown: 300,
    cond: () => !X.p().manager && X.a().pop > 15,
    bind: () => { const f = X.friend(3); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)}: "Deixa eu ser seu empresário(a)? Não cobro nada até você estourar."`,
    choices: [
      { t: 'Aceitar', fx: (S, c) => { const f = UZ.Chars.get(c.f); f.pro = f.pro || { role: 'empresario', skill: U.ri(30, 55), price: 0.05, trait: 'Amigo(a) no comando da agenda.', minPop: 0, minResp: 0, friend: true }; f.pro.role = 'empresario'; f.pro.price = 0.05; X.p().manager = c.f; return X.fx({ rel: [[c.f, 1]] }) + '. Mais convites devem aparecer.'; } },
      { t: 'Recusar com carinho', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.2]] }) },
    ],
  });
  E({
    id: 'amigo_briga_rival', cat: 'amizade', title: 'Seu amigo comprou sua briga', weight: 1.2, cooldown: 120,
    bind: () => { const f = X.friend(3), r = X.contact((x) => x.lv <= -2); return f && r ? { f: f.id, r: r.id } : null; },
    text: (S, c) => `${X.n(c.f)} bateu boca com ${X.n(c.r)} na internet para te defender.`,
    choices: [
      { t: 'Apoiar o amigo publicamente', fx: (S, c) => X.fx({ rel: [[c.f, 1], [c.r, -0.8, true]], buzz: 1.5 }) },
      { t: 'Pedir pro amigo parar', fx: (S, c) => X.fx({ rel: [[c.f, -0.5], [c.r, 0.3]], resp: 0.4 }) },
    ],
  });

  // ======================= DINHEIRO =======================
  E({
    id: 'despejo', cat: 'financeiro', title: 'Aviso de despejo', trigger: true, cooldown: 30,
    text: () => 'O proprietário mandou notificação: aluguel atrasado. Ou paga, ou desocupa em uma semana.',
    choices: [
      { t: 'Voltar para a casa da família', fx: () => { const r = UZ.Econ.moveTo('h_familia'); if (!r.ok) { X.p().homeId = 'h_republica'; UZ.Attr.recalc(); return 'Sua família não pôde te receber: você foi para uma república barata. ' + X.fx({ well: -6 }); } return X.fx({ well: -6 }) + '. Mudança de volta para casa.'; } },
      { t: 'Ir para uma república barata', fx: () => { X.p().homeId = 'h_republica'; UZ.Attr.recalc(); return X.fx({ well: -4 }); } },
      { t: 'Pedir ajuda a um amigo próximo', req: () => !!X.friend(4) || 'Ninguém tão próximo', fx: () => { const f = X.friend(4); return X.fx({ money: [1500, 'familia', 'Ajuda de amigo'], rel: [[f.id, -0.3]], well: 2 }) + ' · Você vai ficar devendo essa.'; } },
    ],
  });
  E({
    id: 'celular_quebrou', cat: 'financeiro', title: 'Celular quebrou', weight: 1.2, cooldown: 180,
    text: () => 'Seu celular caiu e a tela estilhaçou. É onde ficam seus beats, letras e contatos.',
    choices: [
      { t: 'Comprar um novo (R$ 1.400)', req: () => UZ.Econ.canAfford(1400) || 'Sem grana', fx: () => X.fx({ money: [-1400, 'outros', 'Celular novo'], well: 1 }) },
      { t: 'Consertar a tela (R$ 380)', req: () => UZ.Econ.canAfford(380) || 'Sem grana', fx: () => X.fx({ money: [-380, 'outros', 'Conserto do celular'] }) },
      { t: 'Usar quebrado mesmo', passive: true, fx: () => X.fx({ well: -3, mood: ['Celular quebrado', -2, 30] }) },
    ],
  });
  E({
    id: 'golpe', cat: 'financeiro', title: 'Oportunidade imperdível?', weight: 1, cooldown: 200,
    cond: () => X.p().money > 1000,
    valor: () => X.bolso(900),
    text: (S, c) => `Um "produtor internacional" promete colocar sua música em playlists gringas por ${U.money(c.v)} via Pix.`,
    choices: [
      { t: 'Pagar', fx: (S, c) => X.fx({ money: [-(c.v || 900), 'outros', 'Golpe'], well: -6 }) + '. O perfil sumiu no dia seguinte. Era golpe.' },
      { t: 'Pesquisar antes', fx: () => X.fx({ well: 1 }) + '. Você achou vários relatos de golpe. Escapou.' },
      { t: 'Expor o golpista nas redes', fx: () => X.fx({ resp: 0.8, buzz: 1, persona: { engajado: 1 } }) },
    ],
  });
  E({ id: 'achado', cat: 'financeiro', title: 'Sorte', weight: 0.6, cooldown: 300, notice: true, tone: 'good', text: () => pk(['Achou R$ 50 no bolso de uma jaqueta velha.', 'Uma restituição de imposto caiu na conta.', 'Ganhou uma rifa da quebrada.']), fx: () => X.fx({ money: [U.ri(50, 380), 'outros', 'Dinheiro inesperado'] }) });
  E({
    id: 'socio_amigo', cat: 'financeiro', title: 'Proposta de sociedade', weight: 0.8, cooldown: 300,
    cond: () => X.p().money > 3000,
    bind: () => { const f = X.friend(2); return f ? { f: f.id } : null; },
    valor: () => X.bolso(2000),
    text: (S, c) => `${X.n(c.f)} quer abrir uma barbearia e pede ${U.money(c.v)} de investimento em troca de participação.`,
    choices: [
      { t: 'Investir', fx: (S, c) => { X.later(U.ri(60, 120), X.roll(0.5) ? 'socio_lucro' : 'socio_prejuizo', { f: c.f, m: c.v }); return X.fx({ money: [-(c.v || 2000), 'negocios', 'Sociedade na barbearia'], rel: [[c.f, 1]] }); } },
      { t: 'Recusar', passive: true, fx: (S, c) => X.fx({ rel: [[c.f, -0.3]] }) },
    ],
  });
  E({ id: 'socio_lucro', cat: 'financeiro', title: 'A barbearia deu certo', trigger: true, notice: true, cooldown: 0, tone: 'good', text: (S, c) => `A barbearia de ${X.n(c.f)} lota todo sábado. Sua parte chegou.`, fx: (S, c) => X.fx({ money: [Math.round((c.m || 2000) * 1.7), 'negocios', 'Retorno da sociedade'], rel: [[c.f, 0.5]] }) });
  E({ id: 'socio_prejuizo', cat: 'financeiro', title: 'Negócio fechou', trigger: true, notice: true, cooldown: 0, tone: 'bad', text: (S, c) => `A barbearia de ${X.n(c.f)} não aguentou o aluguel e fechou. O dinheiro já era.`, fx: (S, c) => X.fx({ well: -3, rel: [[c.f, -0.3]] }) });
  E({
    id: 'agiota', cat: 'financeiro', title: 'Dinheiro fácil', weight: 1.5, cooldown: 120,
    cond: (S) => X.p().money < -1200 && !S.flags.agiota,
    text: () => 'Um conhecido oferece R$ 3.000 na hora. Paga R$ 4.500 em 30 dias. "Sem burocracia."',
    choices: [
      { t: 'Aceitar', fx: (S) => { S.flags.agiota = 1; X.later(30, 'agiota_cobra', {}); return X.fx({ money: [3000, 'outros', 'Empréstimo informal'] }); } },
      { t: 'Recusar', passive: true, fx: () => 'Você preferiu não se complicar.' },
    ],
  });
  E({
    id: 'agiota_cobra', cat: 'financeiro', title: 'A cobrança chegou', trigger: true, cooldown: 0,
    text: () => 'Dois caras aparecem na sua porta: "Cadê os R$ 4.500?"',
    choices: [
      { t: 'Pagar (R$ 4.500)', fx: (S) => { S.flags.agiota = 0; UZ.Econ.tx(-3000, 'outros', 'Devolução do empréstimo informal'); return X.fx({ money: [-1500, 'juros', 'Juros do empréstimo informal'], well: -2 }); } },
      { t: 'Pedir mais prazo', fx: () => { X.later(15, 'agiota_cobra', {}); X.p().heat = Math.min(100, (X.p().heat || 0) + 15); return X.fx({ well: -8, mood: ['Ameaçado(a)', -5, 20] }); } },
    ],
  });
  E({
    id: 'equipamento_roubado', cat: 'financeiro', title: 'Arrombamento', weight: 0.7, cooldown: 300,
    cond: () => (X.p().gear || []).length > 1,
    text: () => 'Entraram na sua casa e levaram parte do equipamento do home studio.',
    choices: [
      { t: 'Registrar B.O. e seguir', passive: true, fx: () => { const g = X.p().gear.pop(); return X.fx({ well: -6 }) + ` · Perdeu: ${UZ.DATA.studioGear.find((x) => x.id === g).nome}`; } },
      { t: 'Pedir ajuda da quebrada para achar', fx: () => X.roll(0.4) ? 'A quebrada achou e devolveu. Respeito.' + X.fx({ well: 2 }) : (X.p().gear.pop(), X.fx({ well: -5 }) + ' · Não acharam.') },
    ],
  });
  E({
    id: 'aluguel_reajuste', cat: 'financeiro', title: 'Reajuste do aluguel', weight: 1, cooldown: 365,
    cond: () => UZ.Econ.home().kind === 'aluguel',
    text: () => 'O contrato venceu e o proprietário quer uma taxa de renovação de R$ 500.',
    choices: [
      { t: 'Pagar', fx: () => X.fx({ money: [-500, 'moradia', 'Renovação de contrato'] }) },
      { t: 'Negociar', fx: () => X.roll(0.5) ? X.fx({ money: [-250, 'moradia', 'Renovação negociada'] }) : X.fx({ money: [-500, 'moradia', 'Renovação de contrato'], well: -1 }) },
    ],
  });

  // ======================= SAÚDE / BEM-ESTAR =======================
  E({
    id: 'burnout', cat: 'saude', title: 'O corpo cobrou', weight: 3, cooldown: 40,
    cond: () => (X.p().fatigue || 0) >= 6,
    text: () => 'Você acordou sem conseguir levantar. Dor de cabeça, desânimo, nada faz sentido.',
    choices: [
      { t: 'Parar tudo por uns dias', fx: () => { X.p().fatigue = 0; return X.fx({ well: 6, energy: -3, mood: ['Recuperação', 3, 10] }); } },
      { t: 'Tomar café e ir mesmo assim', fx: () => X.fx({ well: -8, mood: ['Esgotamento', -6, 14] }) },
    ],
  });
  E({
    id: 'insonia', cat: 'saude', title: 'Noites em claro', weight: 1.5, cooldown: 60,
    cond: () => X.a().well < 35,
    text: () => 'Faz dias que você não dorme direito. A cabeça não desliga.',
    choices: [
      { t: 'Transformar em música', fx: () => X.fx({ skill: 0.5, well: -1 }) + '. Saiu uma letra muito sincera.' },
      { t: 'Procurar ajuda no posto de saúde', fx: () => X.fx({ well: 4, mood: ['Cuidando da cabeça', 3, 30] }) },
      { t: 'Aguentar calado(a)', passive: true, fx: () => X.fx({ well: -4 }) },
    ],
  });
  E({
    id: 'terapia_gratis', cat: 'saude', title: 'Atendimento psicológico gratuito', weight: 1.2, cooldown: 200,
    cond: () => X.a().well < 45,
    text: () => 'O centro cultural abriu vagas de atendimento psicológico gratuito para artistas.',
    choices: [
      { t: 'Se inscrever', fx: () => X.fx({ well: 5, mood: ['Terapia', 4, 60] }) },
      { t: 'Não é pra mim', passive: true, fx: () => 'Fica a vaga pra outra pessoa.' },
    ],
  });
  E({
    id: 'gripe', cat: 'saude', title: 'Gripe forte', weight: 1, cooldown: 120,
    text: () => 'Febre, garganta destruída. Cantar hoje está fora de questão.',
    choices: [
      { t: 'Repouso absoluto', fx: () => X.fx({ energy: -2, well: 2 }) },
      { t: 'Tomar remédio e seguir', fx: () => X.fx({ well: -4, mood: ['Gripado(a)', -3, 5] }) },
    ],
  });
  E({ id: 'dia_perfeito', cat: 'saude', title: 'Inspiração', weight: 1.2, cooldown: 60, notice: true, tone: 'good', cond: () => X.a().well > 72, text: () => 'Acordou com uma melodia na cabeça e escreveu antes do café.', fx: () => X.fx({ skill: 0.6, well: 2 }) });
  E({
    id: 'ansiedade_fama', cat: 'saude', title: 'Pressão', weight: 1.2, cooldown: 90,
    cond: () => X.p().buzz > 10 && X.a().well < 50,
    text: () => 'Notificações sem parar, gente reconhecendo na rua, cobrança por música nova. O peito aperta.',
    choices: [
      { t: 'Desligar o celular por uns dias', fx: () => X.fx({ well: 6, buzz: -3, persona: { reservado: 2 } }) },
      { t: 'Falar abertamente sobre saúde mental', fx: () => X.fx({ well: 3, resp: 1, persona: { engajado: 2 } }) },
      { t: 'Ignorar e trabalhar mais', passive: true, fx: () => X.fx({ well: -6 }) },
    ],
  });
  E({
    id: 'voluntariado', cat: 'saude', title: 'Mutirão na quebrada', weight: 1, cooldown: 120,
    text: () => 'A associação de moradores organiza mutirão e pede para você animar a criançada com uma oficina de rima.',
    choices: [
      { t: 'Topar (1 de energia)', req: () => X.p().energy >= 1 || 'Sem energia', fx: () => { X.p().energy -= 1; return X.fx({ well: 5, resp: 1.2, persona: { engajado: 2 } }); } },
      { t: 'Doar R$ 100', req: () => UZ.Econ.canAfford(100) || 'Sem grana', fx: () => X.fx({ money: [-100, 'outros', 'Doação'], well: 2, resp: 0.3 }) },
      { t: 'Não dá agora', passive: true, fx: () => '' },
    ],
  });
  E({
    id: 'lesao_treino', cat: 'saude', title: 'Torção', weight: 0.8, cooldown: 200,
    cond: () => (X.p().gymStreak || 0) > 3,
    text: () => 'Exagerou no treino e torceu o tornozelo.',
    choices: [{ t: 'Fisioterapia (R$ 250)', req: () => UZ.Econ.canAfford(250) || 'Sem grana', fx: () => { X.p().injuredUntil = UZ.S().time.day + 2; return X.fx({ money: [-250, 'outros', 'Fisioterapia'] }); } }, { t: 'Gelo e paciência', passive: true, fx: () => { X.p().injuredUntil = UZ.S().time.day + 6; return X.fx({ well: -3 }) + ' · Menos energia por alguns dias.'; } }],
  });

  // ======================= RISCO / ILÍCITO (fictício e abstrato) =======================
  E({
    id: 'flagrante', cat: 'ilicito', title: 'Abordagem policial', trigger: true, cooldown: 10,
    text: () => 'Seus corres chamaram atenção. Você foi abordado(a) e levado(a) para prestar depoimento.',
    choices: [
      { t: 'Contratar advogado (R$ 6.000)', fx: () => { const r = X.fx({ money: [-6000, 'multa', 'Advogado'], well: -8, resp: -2 }); UZ.Media.news('polemica', `${X.p().artName} é levado(a) para depor`, 'Advogado diz que tudo será esclarecido.', { minInf: 15 }); return r; } },
      { t: 'Defensoria pública (demora)', fx: () => { const S = UZ.S(); S.player.injuredUntil = S.time.day + 7; UZ.Career.offers().forEach((o) => { o.status = 'expirada'; }); if (S.player.labelDeal) UZ.Career.endDeal('quebra de conduta'); UZ.Media.news('polemica', `${X.p().artName} detido(a): contrato e propostas cancelados`, 'Fãs se dividem.', { minInf: 0 }); const f = X.parent(); return X.fx({ well: -15, resp: -6, rel: f ? [[f.id, -1.5, true]] : [], mood: ['Processo em andamento', -6, 60] }); } },
    ],
  });
  E({
    id: 'familia_desconfia', cat: 'ilicito', title: 'Desconfiança em casa', trigger: true, cooldown: 60,
    bind: () => { const f = X.parent(); return f ? { f: f.id } : null; },
    text: (S, c) => `${X.n(c.f)}: "De onde tá vindo esse dinheiro? Olha nos meus olhos."`,
    choices: [
      { t: 'Contar a verdade e prometer parar', fx: (S, c) => { X.p().heat = Math.max(0, (X.p().heat || 0) - 20); S.flags.parouCorre = S.time.day; return X.fx({ rel: [[c.f, -0.5]], well: 2 }); } },
      { t: 'Mentir', passive: true, fx: (S, c) => X.roll(0.5) ? X.fx({ rel: [[c.f, -0.2]], well: -2 }) : X.fx({ rel: [[c.f, -2, true]], well: -6 }) + '. Ele(a) descobriu a mentira.' },
    ],
  });
  E({
    id: 'corre_convite', cat: 'ilicito', title: 'Proposta na esquina', weight: 1, cooldown: 120,
    cond: () => X.p().money < 0 && !UZ.S().flags.correContato,
    text: () => 'Um conhecido oferece um "corre" que rende em um dia o que você ganha em uma semana. Ninguém fala o que é.',
    choices: [
      { t: 'Recusar', passive: true, fx: () => X.fx({ well: 1 }) },
      { t: 'Pegar o contato', fx: () => { UZ.S().flags.correLiberado = true; return 'Contato salvo. Ele disse que é só aparecer na Esquina do Vulgo (Zona Sul). O risco é todo seu.'; } },
    ],
  });
})(typeof window !== 'undefined' ? window : globalThis);
