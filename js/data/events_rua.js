/* UNDERZ — Eventos de RUA: o que acontece no show, na batalha, na festa, no rolê e nas MOBs.
 * tag = onde o acontecimento pode surgir (Events.maybe). Sem tag, entra no sorteio do dia.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, X = UZ.EX, E = (o) => UZ.DATA.events.push(Object.assign({ cooldown: 65 }, o));
  const amigo = (min = 1) => X.contact((x) => x.lv >= min && !['contato', 'familia'].includes(x.c.role));
  const comAmigo = (min) => () => { const a = amigo(min); return a ? { npc: a.id } : null; };
  const novo = (k) => () => { const c = UZ.Chars.makeStranger(k); return c ? { npc: c.id } : null; };
  const lugar = (id) => (id && UZ.World.poi(id) ? UZ.World.poi(id).nome : 'casa');
  const paga = (v) => () => UZ.Econ.canAfford(v) || 'Sem grana';

  // ======================= NO SHOW =======================
  E({ id: 'sh_som_caiu', cat: 'carreira', tag: 'show', title: 'O som caiu', weight: 1.4,
    text: (S, c) => `No meio do show ${U.noNa(lugar(c.poi))} o som morre. Silêncio. Todo mundo olha pra você.`,
    choices: [
      { t: 'Rimar no gogó', fx: () => X.roll(0.3 + X.a().skill / 110) ? X.fx({ resp: 2.2, buzz: 3, fans: 25 }) + '. O público fez o beat na palma da mão.' : X.fx({ resp: -0.6, well: -2 }) + '. A voz não chegou no fundo.' },
      { t: 'Chamar o público pra cantar', fx: () => X.roll(0.35 + X.a().pop / 100) ? X.fx({ buzz: 2.5, well: 3 }) + '. Virou o melhor momento da noite.' : X.fx({ well: -3 }) + '. Ninguém sabia a letra.' },
      { t: 'Sair e esperar arrumarem', passive: true, fx: () => X.fx({ resp: -0.5 }) },
    ] });
  E({ id: 'sh_invasao', cat: 'carreira', tag: 'show', title: 'Alguém subiu no palco', weight: 1,
    cond: (S, c) => c.tier >= 1, text: () => 'Uma pessoa da plateia pula a grade, sobe no palco e pede o microfone.',
    choices: [
      { t: 'Passar o microfone', fx: () => X.roll(0.5) ? X.fx({ resp: 1.6, buzz: 3, fans: 30 }) + '. A pessoa rimava muito. O vídeo rodou.' : X.fx({ buzz: 1.5, resp: -0.3 }) + '. Foram dois minutos de vergonha alheia.' },
      { t: 'Dançar junto e devolver pra plateia', fx: () => X.fx({ pop: 0.6, well: 2 }) },
      { t: 'Chamar a segurança', passive: true, fx: () => X.roll(0.5) ? X.fx({ resp: -1, buzz: 1 }) + '. A segurança pegou pesado e filmaram.' : 'Resolveram rápido.' },
    ] });
  E({ id: 'sh_olheiro', cat: 'carreira', tag: 'show', title: 'Tem gente importante aqui', weight: 1.1, cooldown: 40,
    valor: () => X.fama(350), cond: (S, c) => c.reac === 'explodiu' || c.reac === 'curtiu', text: (S, c) => `No camarim, um produtor de festival elogia o show e pergunta se você toparia abrir uma noite por ${U.money(c.v)}.`,
    choices: [
      { t: 'Topar e pensar no futuro', fx: (S, c) => X.fx({ pop: 0.6, buzz: 2, money: [c.v || 350, 'show', 'Abertura de festival'] }) },
      { t: 'Defender seu cachê', fx: (S, c) => X.roll(0.15 + X.a().inf / 160) ? X.fx({ money: [Math.round((c.v || 350) * 2.5), 'show', 'Abertura de festival'], resp: 0.8 }) + '. Pagaram.' : 'Ele agradeceu e sumiu.' },
      { t: 'Recusar', passive: true, fx: () => X.fx({ persona: { reservado: 1 } }) } ] });
  E({ id: 'sh_fa_chora', cat: 'carreira', tag: 'show', title: 'Na saída do show', weight: 1.2,
    cond: (S, c) => c.autoral > 0, text: () => 'Alguém te espera na saída: "Sua letra me tirou de um lugar ruim." A pessoa está chorando.',
    choices: [
      { t: 'Ficar e conversar', fx: () => X.fx({ well: 6, resp: 0.6 }) + '. Você voltou pra casa diferente.' },
      { t: 'Tirar uma foto e agradecer', passive: true, fx: () => X.fx({ well: 2, fans: 6 }) },
      { t: 'Escrever sobre isso', fx: () => X.fx({ skill: 0.4, well: 2 }) } ] });
  E({ id: 'sh_pediram', cat: 'musica', tag: 'show', title: 'Mais uma!', weight: 1.1,
    cond: (S, c) => c.reac !== 'vaiou' && c.reac !== 'morno', text: () => 'A luz já acendeu e o público não sai. Gritam pedindo mais uma.',
    choices: [
      { t: 'Voltar e cantar uma inédita', fx: () => X.roll(0.3 + X.a().skill / 130) ? X.fx({ resp: 1.5, buzz: 3.5 }) + '. Já tem gente cobrando o lançamento.' : X.fx({ resp: -0.4 }) + '. Você esqueceu a segunda parte.' },
      { t: 'Voltar com a que todo mundo sabe', fx: () => X.fx({ pop: 0.7, buzz: 1.5, fans: 15 }) },
      { t: 'Acenar e sair por cima', passive: true, fx: () => X.fx({ buzz: 0.8 }) } ] });
  E({ id: 'sh_cache', cat: 'dinheiro', tag: 'show', title: 'Cachê pela metade', weight: 0.9, cooldown: 80, valor: () => X.fama(200),
    cond: (S, c) => c.tier >= 1 && !(UZ.World.poi(c.poi) || {}).real, text: (S, c) => `O dono da ${lugar(c.poi)} diz que o caixa não fechou e pede de volta ${U.money(c.v)} do seu cachê.`,
    choices: [
      { t: 'Devolver e manter a porta aberta', req: (S, c) => paga(c.v || 200)(), fx: (S, c) => X.fx({ money: [-(c.v || 200), 'show', 'Devolução de cachê'], pop: 0.4 }) },
      { t: 'Combinado é combinado', passive: true, fx: () => X.roll(0.6) ? X.fx({ resp: 0.7 }) : X.fx({ resp: 0.3, pop: -0.1 }) + '. Ele prometeu não te chamar mais.' },
      { t: 'Contar tudo na internet', fx: () => X.fx({ buzz: 3, resp: X.roll(0.5) ? 1 : -1, persona: { polemico: 2 } }) } ] });
  E({ id: 'sh_exagero', cat: 'midia', tag: 'show', title: 'Muito show pra pouca casa', weight: 3, cooldown: 14,
    cond: (S, c) => c.casa === 'exagero', text: () => 'Um vídeo zoando a sua superprodução numa casa pequena está rodando nos grupos.',
    choices: [
      { t: 'Zoar junto', fx: () => X.fx({ pop: 0.6, buzz: 2 }) + '. Quem ri de si, ri por último.' },
      { t: 'Defender o espetáculo', fx: () => X.roll(0.4) ? X.fx({ resp: 0.6, persona: { extravagante: 2 } }) : X.fx({ resp: -0.7 }) },
      { t: 'Deixar passar', passive: true, fx: () => 'Em dois dias ninguém lembrava.' } ] });
  E({ id: 'sh_amigo_plateia', cat: 'amizade', tag: 'show', title: 'Cara conhecida na plateia', weight: 1.3, bind: comAmigo(1),
    text: (S, c) => `${X.n(c.npc)} estava na primeira fila e cantou tudo. Depois do show, chama pra comer.`,
    choices: [
      { t: 'Ir comer e conversar (R$ 45)', req: paga(45), fx: (S, c) => X.fx({ money: [-45, 'lazer', 'Lanche pós-show'], rel: [[c.npc, 0.7]], well: 3 }) },
      { t: 'Convidar pro palco no próximo', fx: (S, c) => X.fx({ rel: [[c.npc, 0.5]], buzz: 0.5 }) },
      { t: 'Ir direto pra casa', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -0.1]], well: 1 }) } ] });

  // ======================= NA BATALHA =======================
  E({ id: 'bt_revanche', cat: 'rival', tag: 'batalha', title: 'Quero revanche', weight: 1.3,
    cond: (S, c) => c.won > 0 && c.rival, text: (S, c) => `${c.rival} não engoliu a derrota e te cerca do lado de fora: "Aqui fora, sem jurado. Agora."`,
    choices: [
      { t: 'Rimar na calçada', fx: () => X.roll(0.3 + X.a().skill / 120) ? X.fx({ resp: 1.8, buzz: 2 }) + '. Ganhou de novo, com roda e tudo.' : X.fx({ resp: -1 }) + '. Dessa vez não deu.' },
      { t: 'Cumprimentar e elogiar', fx: () => X.fx({ resp: 0.8, well: 1 }) + '. Acabou em abraço.' },
      { t: 'Ir embora', passive: true, fx: () => X.fx({ resp: -0.2 }) } ] });
  E({ id: 'bt_jurado', cat: 'rival', tag: 'batalha', title: 'Falaram de marmelada', weight: 1, cooldown: 40,
    cond: (S, c) => c.champion, text: () => 'Um perfil grande diz que o jurado era seu amigo. A folhinha virou assunto.',
    choices: [
      { t: 'Propor uma revanche aberta', fx: () => X.fx({ resp: 1.2, buzz: 2 }) },
      { t: 'Postar o vídeo da final sem legenda', fx: () => X.roll(0.65) ? X.fx({ resp: 1, fans: 40 }) + '. O vídeo falou por você.' : X.fx({ resp: -0.6 }) + '. Acharam um verso decorado.' },
      { t: 'Ignorar', passive: true, fx: () => X.fx({ resp: -0.4 }) } ] });
  E({ id: 'bt_menor', cat: 'carreira', tag: 'batalha', title: 'Primeira batalha de alguém', weight: 1.1,
    text: () => 'Um garoto de 14 anos travou na primeira rima e saiu chorando. Os outros estão rindo.',
    choices: [
      { t: 'Ir lá e ensinar a respirar', fx: () => X.fx({ resp: 1.2, well: 3 }) + '. Ele voltou na semana seguinte.' },
      { t: 'Pegar o microfone e pedir respeito', fx: () => X.fx({ resp: 0.9, persona: { engajado: 2 } }) },
      { t: 'Fingir que não viu', passive: true, fx: () => X.fx({ well: -1 }) } ] });
  E({ id: 'bt_convite', cat: 'amizade', tag: 'batalha', title: 'Troca de ideia depois da roda', weight: 1.3, bind: novo('artista'),
    text: (S, c) => `${X.n(c.npc)} viu você rimar e quer trocar contato: "Você tem um jeito diferente de fechar o verso."`,
    choices: [
      { t: 'Trocar contato', fx: (S, c) => X.fx({ rel: [[c.npc, 1.1]] }) },
      { t: 'Propor um treino junto', fx: (S, c) => X.fx({ rel: [[c.npc, 0.8]], skill: 0.4 }) },
      { t: 'Agradecer e seguir', passive: true, fx: () => X.fx({ well: 0.5 }) } ] });
  E({ id: 'bt_video', cat: 'midia', tag: 'batalha', title: 'Cortaram seu verso', weight: 1,
    text: () => 'Um canal postou só a pior rima da sua noite. 80 mil visualizações.',
    choices: [
      { t: 'Postar o round inteiro', fx: () => X.roll(0.3 + X.a().skill / 110) ? X.fx({ resp: 1.4, fans: 45 }) + '. O contexto mudou tudo.' : X.fx({ buzz: 1 }) + '. O resto também não ajudou.' },
      { t: 'Virar o próprio meme', fx: () => X.fx({ fans: 30, buzz: 2, resp: -0.3 }) },
      { t: 'Esperar passar', passive: true, fx: () => X.fx({ well: -2, resp: -0.3 }) } ] });
  E({ id: 'bt_policia', cat: 'carreira', tag: 'batalha', title: 'Querem acabar com a roda', weight: 0.9, cooldown: 45,
    text: () => 'Chega fiscalização mandando desligar a caixa. A organização não sabe o que fazer.',
    choices: [
      { t: 'Continuar no gogó, sem caixa', fx: () => X.fx({ resp: 1.4, buzz: 1.5 }) + '. A roda dobrou de tamanho.' },
      { t: 'Conversar e pedir meia hora', fx: () => X.roll(0.55) ? X.fx({ resp: 1, pop: 0.3 }) + '. Deixaram.' : 'Não teve conversa.' },
      { t: 'Ir pra casa', passive: true, fx: () => 'A noite acabou cedo.' } ] });

  // ======================= NO SEU EVENTO =======================
  E({ id: 'ev_fila', cat: 'negocio', tag: 'meuevento', title: 'Fila dobrando a esquina', weight: 1.4, valor: (S, c) => U.arred(300 * U.clamp((c.att || 0) / 300, 1, 14)), 
    cond: (S, c) => c.fill > 0.75, text: (S, c) => `A fila da ${c.evNome} não anda e tem gente reclamando.`,
    choices: [
      { t: 'Ir lá fora e cantar pra fila', fx: () => X.fx({ pop: 0.8, resp: 0.8, buzz: 2 }) },
      { t: (S, c) => `Contratar mais gente na porta (${U.money(c.v || 300)})`, req: (S, c) => paga(c.v || 300)(), fx: (S, c) => X.fx({ money: [-(c.v || 300), 'evento', 'Reforço na portaria'], resp: 0.6 }) },
      { t: 'Deixar assim', passive: true, fx: () => X.fx({ resp: -0.8 }) } ] });
  E({ id: 'ev_atraso', cat: 'negocio', tag: 'meuevento', title: 'Cadê a atração?', weight: 1.1,
    text: (S, c) => `Uma atração da ${c.evNome} está presa no trânsito. O palco está vazio.`,
    choices: [
      { t: 'Segurar o público no freestyle', fx: () => X.roll(0.3 + X.a().skill / 110) ? X.fx({ resp: 1.6, skill: 0.2 }) : X.fx({ resp: -0.6 }) },
      { t: 'Abrir o palco pra quem quiser', fx: () => X.fx({ resp: 1, buzz: 1 }) + '. Apareceu um talento.' },
      { t: 'Colocar playlist', passive: true, fx: () => X.fx({ pop: -0.3 }) } ] });
  E({ id: 'ev_bebida', cat: 'negocio', tag: 'meuevento', title: 'Acabou a bebida', weight: 1.2, valor: (S, c) => U.arred(450 * U.clamp((c.att || 0) / 300, 1, 14)),  cond: (S, c) => c.seg > 0,
    text: () => 'Uma da manhã e o estoque acabou. O pessoal começa a ir embora.',
    choices: [
      { t: (S, c) => `Mandar buscar mais (${U.money(c.v || 450)})`, req: (S, c) => paga(c.v || 450)(), fx: (S, c) => X.fx({ money: [Math.round((c.v || 450) * 0.6), 'evento', 'Segundo estoque'], pop: 0.3 }) + '. Vendeu tudo de novo.' },
      { t: 'Chamar todo mundo pra pista', fx: () => X.roll(0.5) ? X.fx({ buzz: 1.5 }) : X.fx({ pop: -0.3 }) },
      { t: 'Encerrar mais cedo', passive: true, fx: () => X.fx({ resp: -0.4 }) } ] });
  E({ id: 'ev_socio', cat: 'negocio', tag: 'meuevento', title: 'Vamos repetir?', weight: 1.1, cooldown: 60, valor: (S, c) => U.arred(1200 * U.clamp((c.att || 0) / 300, 1, 14)),  cond: (S, c) => c.fill > 0.5,
    text: (S, c) => `Um comerciante gostou do movimento e oferece ${U.money(c.v)} de patrocínio pra próxima, com a logo no telão.`,
    choices: [
      { t: 'Aceitar', fx: (S, c) => X.fx({ money: [c.v || 1200, 'publicidade', 'Patrocínio de evento'], persona: { comercial: 2 } }) },
      { t: 'Pedir o dobro', fx: (S, c) => X.roll(0.35) ? X.fx({ money: [(c.v || 1200) * 2, 'publicidade', 'Patrocínio de evento'] }) : 'Ele riu e foi embora.' },
      { t: 'Manter independente', passive: true, fx: () => X.fx({ resp: 0.7 }) } ] });
  E({ id: 'ev_briga', cat: 'negocio', tag: 'meuevento', title: 'Confusão na pista', weight: 1, text: (S, c) => `Dois grupos se estranham no meio da ${c.evNome}.`,
    choices: [
      { t: 'Parar o som e falar no microfone', fx: () => X.roll(0.35 + X.a().resp / 110) ? X.fx({ resp: 1.5 }) + '. Todo mundo baixou a guarda.' : X.fx({ resp: -0.5, well: -2 }) },
      { t: 'Mandar a segurança', passive: true, fx: () => X.fx({ pop: -0.2 }) },
      { t: 'Subir o som', fx: () => X.roll(0.4) ? X.fx({ buzz: 1.5 }) : X.fx({ resp: -1.4, buzz: 1 }) } ] });

  // ======================= NO ROLÊ =======================
  const ONDE = [
    ['Conversa de fila de banheiro', 'Na fila você conhece {n}. Em dez minutos parece amizade antiga.', 'Voltar pra pista'],
    ['Dividindo a mesa', 'O lugar lotou e {n} pergunta se pode sentar na sua mesa. O papo engata.', 'Terminar a bebida e sair'],
    ['Carona rachada', 'Na saída, {n} vai pro mesmo lado que você e propõe rachar o carro.', 'Dormir no banco de trás'],
    ['Isqueiro emprestado', '{n} pede um isqueiro, fica, e vocês acabam falando de música.', 'Pegar o isqueiro de volta e sair'],
    ['Mesma camiseta', '{n} está com a mesma camiseta que você. Impossível não comentar.', 'Rir e seguir seu rumo'],
    ['Perdeu os amigos', '{n} se perdeu do grupo, está sem bateria e pede pra esperar do seu lado.', 'Emprestar o carregador e sair'],
    ['Pastel de madrugada', 'Na barraca de pastel, {n} oferece o molho e puxa assunto.', 'Comer e ir pra casa'],
    ['Discussão de música', '{n} jura que o melhor disco do ano é outro. Você discorda. Começou.', 'Concordar só pra encerrar'],
    ['Último trem', 'Vocês dois perderam o último trem. {n} ri e senta na mureta com você.', 'Pegar um carro sozinho(a)'],
    ['Cantando junto', '{n} canta a letra inteira do seu lado, sem errar uma palavra.', 'Continuar curtindo o som'],
  ];
  E({ id: 'rl_dj', cat: 'musica', tag: 'role', title: 'O DJ te viu', weight: 1.3, text: () => 'O DJ aponta pra você da cabine e mostra o fone: quer saber o que tocar agora.',
    choices: [
      { t: 'Pedir o seu som', fx: () => X.roll(0.25 + X.a().pop / 110) ? X.fx({ buzz: 2, fans: 20 }) + '. A pista cantou.' : X.fx({ well: -1 }) + '. Metade foi buscar bebida.' },
      { t: 'Pedir o som de alguém da quebrada', fx: () => X.fx({ resp: 0.9 }) },
      { t: 'Deixar com quem entende', passive: true, fx: () => X.fx({ well: 1 }) } ] });
  E({ id: 'rl_chuva', cat: 'carreira', tag: 'role', title: 'Caiu o mundo', weight: 1.1, text: () => 'A chuva veio de uma vez e todo mundo se espremeu debaixo do mesmo toldo.',
    choices: [
      { t: 'Puxar uma roda de rima', fx: () => X.roll(0.35 + X.a().skill / 120) ? X.fx({ resp: 1, skill: 0.2, well: 2 }) + '. Ninguém quis que a chuva parasse.' : X.fx({ well: 1 }) + '. O trovão ganhou de você.' },
      { t: 'Ficar ouvindo as histórias', fx: () => X.fx({ well: 3 }) },
      { t: 'Correr até o ponto', passive: true, fx: () => X.fx({ well: -1.5 }) } ] });
  E({ id: 'rl_vendedor', cat: 'dinheiro', tag: 'role', title: 'O camelô conhece você', weight: 1, text: () => 'Um vendedor ambulante está com camisetas suas na banca. Você nunca autorizou nenhuma.',
    choices: [
      { t: 'Comprar uma e tirar foto', req: paga(40), fx: () => X.fx({ money: [-40, 'lazer', 'Camiseta do camelô'], resp: 1, buzz: 1 }) + '. O homem ganhou a semana.' },
      { t: 'Propor uma parceria', fx: () => X.roll(0.5) ? X.fx({ money: [X.fama(200, 0.6), 'outros', 'Parceria com camelô'], persona: { comercial: 1 } }) + '. Ele te passou uma parte na hora.' : 'Ele desconversou e guardou a banca.' },
      { t: 'Fingir que não viu', passive: true, fx: () => 'A estampa nem estava ruim.' } ] });
  E({ id: 'rl_crianca', cat: 'midia', tag: 'role', title: 'Fã de oito anos', weight: 1, cond: () => X.a().pop > 22, text: () => 'Uma criança puxa a sua blusa e recita um verso seu inteiro, sem o palavrão.',
    choices: [
      { t: 'Rimar com ela', fx: () => X.fx({ well: 4, resp: 0.6, buzz: 1 }) + '. A mãe filmou tudo.' },
      { t: 'Dar o boné', fx: () => X.fx({ well: 3, fans: 10 }) },
      { t: 'Agradecer e seguir', passive: true, fx: () => X.fx({ well: 1 }) } ] });
  E({ id: 'rl_filme', cat: 'midia', tag: 'role', title: 'Tem câmera aqui', weight: 1, text: () => 'Uma equipe grava um documentário sobre a noite e pede duas palavras suas.',
    choices: [
      { t: 'Falar da cena', fx: () => X.roll(0.4 + X.a().resp / 150) ? X.fx({ resp: 1.3 }) + '. A fala abriu o trailer.' : X.fx({ resp: 0.2 }) + '. Cortaram na edição.' },
      { t: 'Falar de você', fx: () => X.fx({ buzz: 1.5, fans: 20, resp: -0.3 }) },
      { t: 'Passar reto', passive: true, fx: () => X.fx({ persona: { reservado: 1 } }) } ] });

  // ======================= MAIS DE SHOW E DE BATALHA =======================
  E({ id: 'sh_cartaz', cat: 'midia', tag: 'show', title: 'Cartaz na grade', weight: 1.1, text: () => 'Na primeira fila, um cartaz: "Faltei na prova pra te ver."',
    choices: [
      { t: 'Ler no microfone', fx: () => X.fx({ buzz: 1.5, well: 2 }) + '. O professor também viu o vídeo.' },
      { t: 'Mandar estudar e dedicar um som', fx: () => X.fx({ resp: 0.8, well: 2 }) },
      { t: 'Seguir o show', passive: true, fx: () => '' } ] });
  E({ id: 'sh_voz', cat: 'carreira', tag: 'show', title: 'A voz falhou', weight: 1.1, text: () => 'No terceiro som a garganta fecha. Ainda falta metade do repertório.',
    choices: [
      { t: 'Forçar até o fim', fx: () => X.fx({ resp: 0.9, well: -5 }) + '. Você passou dois dias falando baixo.' },
      { t: 'Baixar o tom e levar na conversa', fx: () => X.roll(0.35 + X.a().skill / 130) ? X.fx({ resp: 0.7 }) + '. Pareceu ensaiado.' : X.fx({ resp: -0.4 }) },
      { t: 'Encurtar o show', passive: true, fx: () => X.fx({ pop: -0.1 }) } ] });
  E({ id: 'bt_familia', cat: 'carreira', tag: 'batalha', title: 'A mãe do adversário', weight: 1.1, text: () => 'Uma senhora te para na saída: "Você falou da minha família naquele verso."',
    choices: [
      { t: 'Pedir desculpa', fx: () => X.fx({ resp: 0.6, well: 1 }) + '. Ela te deu um pedaço de bolo.' },
      { t: 'Explicar como funciona a batalha', fx: () => X.roll(0.5) ? X.fx({ resp: 0.8 }) + '. Ela entendeu e voltou na semana seguinte.' : X.fx({ resp: -0.3 }) },
      { t: 'Sair andando', passive: true, fx: () => X.fx({ resp: -0.4 }) } ] });
  E({ id: 'bt_organiza', cat: 'carreira', tag: 'batalha', title: 'A roda precisa de gente', weight: 1.1, text: () => 'A organização está sem ninguém pra desmontar a caixa e varrer a praça.',
    choices: [
      { t: 'Ficar e ajudar', fx: () => X.fx({ resp: 1.2, well: -1 }) },
      { t: 'Deixar um dinheiro pra ajudar', req: paga(100), fx: () => X.fx({ money: [-100, 'outros', 'Ajuda à batalha'], resp: 0.7 }) },
      { t: 'Ir embora', passive: true, fx: () => '' } ] });
  E({ id: 'bt_escreve', cat: 'musica', tag: 'batalha', title: 'Aquele verso era bom', weight: 1.1, text: () => 'Voltando pra casa, um verso que você improvisou não sai da cabeça.',
    choices: [
      { t: 'Anotar antes de esquecer', fx: () => X.fx({ skill: 0.4 }) },
      { t: 'Gravar no celular e postar', fx: () => X.roll(0.5) ? X.fx({ buzz: 2, fans: 25 }) : X.fx({ fans: 5 }) + '. O busão fez mais barulho que você.' },
      { t: 'Deixar ir', passive: true, fx: () => X.fx({ well: 1 }) } ] });

  E({ id: 'rl_palco', cat: 'carreira', tag: 'role', title: 'Te chamaram no palco', weight: 1.6, text: () => 'Quem está no palco te reconhece e puxa pelo microfone: "Sobe aqui pra dar uma palinha!"',
    choices: [
      { t: 'Subir', fx: () => X.roll(0.35 + X.a().skill / 110) ? X.fx({ resp: 1.2, fans: 30, buzz: 1.5 }) : X.fx({ resp: -0.5 }) + '. O retorno estava baixo e você perdeu o tempo.' },
      { t: 'Mandar alguém que está começando', fx: () => X.fx({ resp: 0.9 }) },
      { t: 'Fazer que não com a mão', passive: true, fx: () => X.fx({ persona: { reservado: 1 } }) } ] });
  E({ id: 'rl_foto', cat: 'midia', tag: 'role', title: 'Uma foto rapidinho', weight: 1.3, cond: () => X.a().pop > 15, text: () => 'Alguém pede foto. Depois outra pessoa. Em cinco minutos tem uma fila.',
    choices: [
      { t: 'Atender todo mundo', fx: () => X.fx({ fans: 25, pop: 0.4, well: -1 }) },
      { t: 'Fazer uma selfie coletiva', fx: () => X.fx({ fans: 15, buzz: 1 }) },
      { t: 'Sair pela lateral', passive: true, fx: () => X.fx({ well: 1, resp: -0.2 }) } ] });
  E({ id: 'rl_amigo_mal', cat: 'amizade', tag: 'role', title: 'Passou do ponto', weight: 1.2, bind: comAmigo(1), text: (S, c) => `${X.n(c.npc)} bebeu demais e não consegue ir embora sem ajuda.`,
    choices: [
      { t: 'Levar até em casa (R$ 40)', req: paga(40), fx: (S, c) => X.fx({ money: [-40, 'transporte', 'Carro por aplicativo'], rel: [[c.npc, 1]], well: -1 }) },
      { t: 'Ligar pra alguém buscar', fx: (S, c) => X.fx({ rel: [[c.npc, 0.3]] }) },
      { t: 'Continuar no rolê', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -0.6]], well: 1 }) } ] });
  E({ id: 'rl_produtor', cat: 'musica', tag: 'role', title: 'Beat no fone', weight: 1.3, text: () => 'Um beatmaker que você nunca viu coloca o fone no seu ouvido: "Escuta isso e fala a verdade."',
    choices: [
      { t: 'Ser sincero', fx: () => X.roll(0.5) ? X.fx({ skill: 0.4, resp: 0.4 }) + '. A pessoa anotou tudo.' : 'Ele guardou o fone e saiu.' },
      { t: 'Rimar em cima ali mesmo', fx: () => X.roll(0.3 + X.a().skill / 110) ? X.fx({ resp: 1, buzz: 1.2 }) + '. Juntou gente em volta.' : X.fx({ well: -1 }) },
      { t: 'Elogiar e devolver', passive: true, fx: () => X.fx({ pop: 0.1 }) } ] });
  E({ id: 'rl_inimigo', cat: 'rival', tag: 'role', title: 'O clima pesou', weight: 1.8, bind: () => { const e = X.contact((x) => x.lv < 0); return e ? { npc: e.id } : null; }, text: (S, c) => `${X.n(c.npc)} está no mesmo rolê. Vocês se olham de longe e a roda abre.`,
    choices: [
      { t: 'Ir lá conversar', fx: (S, c) => X.roll(0.5) ? X.fx({ rel: [[c.npc, 1.2]], resp: 0.5 }) + '. A conversa foi melhor que o esperado.' : X.fx({ rel: [[c.npc, -0.5, true]], well: -2 }) },
      { t: 'Provocar na frente de todo mundo', fx: (S, c) => X.fx({ rel: [[c.npc, -1.2, true]], buzz: 2.5, resp: X.roll(0.5) ? 0.6 : -0.9 }) },
      { t: 'Curtir do outro lado', passive: true, fx: () => X.fx({ well: -0.5 }) } ] });
  E({ id: 'rl_conhece', cat: 'amizade', tag: 'role', title: (S, c) => ONDE[c.k || 0][0], weight: 1.5, cooldown: 40, bind: () => { const b = novo('pessoa')(); if (!b) return null; const f = UZ.S().flags, u = f.papos || []; b.k = U.pick(ONDE.map((_, i) => i).filter((i) => !u.includes(i))); f.papos = [b.k].concat(u).slice(0, 6); return b; }, text: (S, c) => ONDE[c.k || 0][1].replace('{n}', X.n(c.npc)),
    choices: [
      { t: 'Trocar contato', fx: (S, c) => X.fx({ rel: [[c.npc, 1.2]], well: 1 }) },
      { t: 'Apresentar seu som', fx: (S, c) => X.roll(0.6) ? X.fx({ rel: [[c.npc, 0.8]], fans: 3 }) : X.fx({ rel: [[c.npc, 0.2]] }) + '. Achou que era propaganda.' },
      { t: (S, c) => ONDE[c.k || 0][2], passive: true, fx: () => 'Foi legal enquanto durou.' } ] });
  E({ id: 'rl_celular', cat: 'dinheiro', tag: 'role', title: 'Celular no chão', weight: 1, text: () => 'Você acha um celular caro perto do bar. Ninguém viu.',
    choices: [
      { t: 'Entregar na organização', fx: () => X.fx({ resp: 0.5, well: 2 }) },
      { t: 'Achar o dono pessoalmente', fx: () => X.fx({ well: 2, money: [100, 'outros', 'Recompensa'] }) + '. A pessoa quase chorou.' },
      { t: 'Ficar com ele', passive: true, fx: () => { X.p().heat = Math.min(100, (X.p().heat || 0) + 8); return X.fx({ money: [400, 'ilicito', 'Celular achado'], well: -3 }); } } ] });

  // ======================= NA FESTA EM CASA =======================
  E({ id: 'fs_vizinho', cat: 'familia', tag: 'festa', title: 'Bateram na porta', weight: 1.2, text: () => 'É a vizinha de baixo, de pijama, com cara de quem não dormiu.',
    choices: [
      { t: 'Baixar o som e oferecer comida', fx: () => X.fx({ well: 2 }) + '. Ela entrou e ficou até as três.' },
      { t: 'Pedir desculpa e prometer parar', passive: true, fx: () => X.fx({ well: -1 }) },
      { t: 'Convidar ela pra rimar', fx: () => X.roll(0.4) ? X.fx({ buzz: 2, fans: 20 }) + '. A vizinha amassou. O vídeo está em todo lugar.' : 'Ela não achou graça.' } ] });
  E({ id: 'fs_quebrou', cat: 'dinheiro', tag: 'festa', title: 'Quebraram sua TV', weight: 1.1, text: (S, c) => `Entre ${c.tot || 'tantas'} pessoas, ninguém sabe quem derrubou a TV.`,
    choices: [
      { t: 'Pagar o conserto (R$ 380)', req: paga(380), fx: () => X.fx({ money: [-380, 'moradia', 'Conserto da TV'] }) },
      { t: 'Fazer vaquinha', fx: () => X.roll(0.5) ? X.fx({ well: 1 }) + '. O pessoal ajudou.' : X.fx({ well: -2 }) + '. Todo mundo sumiu do grupo.' },
      { t: 'Viver sem TV', passive: true, fx: () => X.fx({ well: -2, skill: 0.2 }) + '. Pelo menos sobrou tempo pra escrever.' } ] });
  E({ id: 'fs_casal', cat: 'amizade', tag: 'festa', title: 'Segredo na cozinha', weight: 1.3, bind: (S, c) => (c && c.npc ? {} : comAmigo(1)()), text: (S, c) => `${X.n(c.npc)} te puxa pra cozinha: está pensando em largar a música.`,
    choices: [
      { t: 'Ouvir até o fim', fx: (S, c) => X.fx({ rel: [[c.npc, 1.1]], well: 1 }) },
      { t: 'Chamar pra gravar junto', fx: (S, c) => X.fx({ rel: [[c.npc, 0.8]], persona: { engajado: 1 } }) },
      { t: 'Falar que amanhã passa', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -0.3]] }) } ] });
  E({ id: 'fs_cypher', cat: 'musica', tag: 'festa', title: 'A sala virou estúdio', weight: 1.4, text: () => 'Alguém ligou um microfone na caixa e a festa parou pra ouvir.',
    choices: [
      { t: 'Gravar tudo', fx: () => X.fx({ skill: 0.4, buzz: 1.5 }) + '. Tem uns trechos ali que valem ouro.' },
      { t: 'Entrar na roda', fx: () => X.fx({ resp: 0.8, well: 2 }) },
      { t: 'Só assistir', passive: true, fx: () => X.fx({ well: 2 }) } ] });
  E({ id: 'fs_famoso', cat: 'carreira', tag: 'festa', title: 'Quem trouxe essa pessoa?', weight: 1, cooldown: 60, cond: (S, c) => c.nota > 50, bind: () => { const a = U.pick(UZ.Chars.activeArtists().filter((x) => !UZ.Rel.get(x.id) && UZ.Chars.artistPop(x) > X.a().pop)); return a ? { npc: a.id } : null; }, text: (S, c) => `${X.n(c.npc)} apareceu na sua festa com um amigo de amigo e está sozinho(a) na varanda.`,
    choices: [
      { t: 'Puxar conversa normal', fx: (S, c) => X.fx({ rel: [[c.npc, 1.2]] }) },
      { t: 'Mostrar uma música sua', fx: (S, c) => X.roll(0.3 + X.a().skill / 130) ? X.fx({ rel: [[c.npc, 1.4]], resp: 0.6 }) : X.fx({ rel: [[c.npc, -0.2]] }) },
      { t: 'Deixar em paz', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, 0.3]] }) } ] });

  // ======================= MOB =======================
  const semMob = () => !X.p().mobId, B = () => UZ.CFG.BIZ.mob;
  const ideia = (id, texto, peso) => E({ id, cat: 'mob', title: 'Papo de MOB', weight: peso, cooldown: 28, cond: semMob, bind: comAmigo(2), text: texto,
    choices: [
      { t: 'Bora montar a nossa', fx: (S, c) => { const ok = UZ.Attr.meets(B().req).ok; S.flags.querMob = 1; return X.fx({ rel: [[c.npc, 0.4]], well: 1 }) + (ok ? '. Dá pra fundar agora na aba MOB da sua carreira.' : `. Pra fundar: ${UZ.Attr.reqText(B().req)} e ${U.money(B().cost)}.`); } },
      { t: 'Prefiro entrar numa que já existe', fx: (S, c) => { const m = UZ.Mob.all().filter((x) => x.leader && x.leader !== 'player').sort((a, b) => a.req.pop - b.req.pop)[0]; if (m) { UZ.Rel.ensure(m.leader, 0); UZ.Rel.change(m.leader, 0.4, 'Indicação de ' + X.n(c.npc), { silent: true }); } return m ? `${X.n(c.npc)} falou de você pra ${X.n(m.leader)}, da ${m.nome}.` : 'Ninguém está chamando agora.'; } },
      { t: 'Sigo solo', passive: true, fx: () => X.fx({ persona: { reservado: 1 } }) } ] });
  ideia('mb_ideia', (S, c) => `${X.n(c.npc)}: "A gente anda junto todo dia. Por que não faz uma MOB logo? Nome, camisa, tudo."`, 2);
  ideia('mb_inveja', (S, c) => { const m = U.pick(UZ.Mob.all().filter((x) => x.owner !== 'player')); return `${X.n(c.npc)} mostra um post da ${m ? m.nome : 'MOB do bairro'}: "Olha o público que eles juntam. Sozinho ninguém faz isso."`; }, 1.5);
  E({ id: 'mb_conversa', cat: 'mob', tag: 'role', title: 'Uma MOB te observou', weight: 1.6, cooldown: 35, cond: semMob, bind: () => { const m = U.pick(UZ.Mob.all().filter((x) => x.leader && x.leader !== 'player')); return m ? { mob: m.id, npc: m.leader } : null; }, text: (S, c) => `${X.n(c.npc)}, da ${S.orgs[c.mob].nome}, te oferece uma bebida: "Já pensou em andar com a gente?"`,
    choices: [
      { t: 'Mostrar interesse', fx: (S, c) => { const ok = UZ.Attr.meets(S.orgs[c.mob].req).ok; UZ.Rel.ensure(c.npc, 0); if (ok && X.roll(0.6)) { UZ.Mob.join(c.mob); return `Fechado. Você agora é da ${S.orgs[c.mob].nome}.`; } return X.fx({ rel: [[c.npc, 0.9]] }) + `. Falta mostrar mais: ${UZ.Attr.reqText(S.orgs[c.mob].req)}.`; } },
      { t: 'Fazer perguntas sobre a MOB', fx: (S, c) => X.fx({ rel: [[c.npc, 0.6]] }) },
      { t: 'Agradecer a bebida', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, 0.2]] }) } ] });
  E({ id: 'mb_quer_entrar', cat: 'mob', title: 'Quero ser da sua MOB', weight: 1.4, cooldown: 30, cond: () => { const m = UZ.Mob.mine(); return m && m.owner === 'player'; },
    bind: () => { const a = U.pick(UZ.Chars.activeArtists().filter((c) => !c.art.mobId && UZ.Chars.artistPop(c) < X.a().pop + 6)); return a ? { npc: a.id } : null; }, text: (S, c) => `${X.n(c.npc)} mandou mensagem pedindo pra entrar na ${UZ.Mob.mine().nome}. ${UZ.Chars.tierName(S.chars[c.npc])}, ${U.num(S.chars[c.npc].art.fans)} fãs.`,
    choices: [
      { t: 'Abrir a porta', fx: (S, c) => { const m = UZ.Mob.mine(); UZ.Rel.ensure(c.npc, 1); S.chars[c.npc].art.mobId = m.id; m.members.push(c.npc); return X.fx({ rel: [[c.npc, 1]] }) + `. ${X.n(c.npc)} entrou.`; } },
      { t: 'Pedir pra provar numa cypher', fx: (S, c) => X.roll(0.5) ? X.fx({ rel: [[c.npc, 0.5]], resp: 0.5 }) + '. Foi bem. Dá pra convidar depois.' : X.fx({ rel: [[c.npc, -0.2]] }) },
      { t: 'Recusar', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -0.4]] }) } ] });
  E({ id: 'mb_racha', cat: 'mob', title: 'Racha na MOB', weight: 1, cooldown: 50, cond: () => { const m = UZ.Mob.mine(); return m && UZ.Mob.members(m).filter((c) => c.id !== 'player').length >= 2; },
    bind: () => { const l = U.sample(UZ.Mob.members(UZ.Mob.mine()).filter((c) => c.id !== 'player'), 2); return { npc: l[0].id, o: l[1].id }; }, text: (S, c) => `${X.n(c.npc)} e ${X.n(c.o)} brigaram por causa de um feat. O grupo está em silêncio.`,
    choices: [
      { t: 'Juntar os dois numa mesa', fx: (S, c) => X.roll(0.6) ? X.fx({ rel: [[c.npc, 0.5], [c.o, 0.5]], resp: 0.5 }) : X.fx({ rel: [[c.npc, -0.2], [c.o, -0.2]], well: -2 }) },
      { t: (S, c) => `Dar razão a ${X.n(c.npc)}`, fx: (S, c) => X.fx({ rel: [[c.npc, 0.8], [c.o, -0.9]] }) },
      { t: 'Deixar resolverem', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -0.2], [c.o, -0.2]] }) } ] });

  // ======================= CORRE =======================
  E({ id: 'cr_amigo', cat: 'ilicito', tag: 'corre', title: 'Ficou sabendo', weight: 1.4, bind: comAmigo(2), text: (S, c) => `${X.n(c.npc)} descobriu de onde veio o dinheiro: "Você tem talento. Pra que isso?"`,
    choices: [
      { t: 'Prometer parar', fx: (S, c) => { X.p().heat = Math.max(0, (X.p().heat || 0) - 6); S.flags.parouCorre = S.time.day; return X.fx({ rel: [[c.npc, 0.5]], well: 2 }); } },
      { t: 'Dizer que é só por enquanto', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -0.3]], well: -1 }) },
      { t: 'Mandar cuidar da própria vida', fx: (S, c) => X.fx({ rel: [[c.npc, -1.2, true]] }) } ] });
  E({ id: 'cr_cobranca', cat: 'ilicito', tag: 'corre', title: 'Querem uma parte', weight: 1.1, text: () => 'Alguém que você não conhece sabe seu nome, seu endereço e quer uma parte.',
    choices: [
      { t: 'Pagar e encerrar o assunto', req: paga(500), fx: () => X.fx({ money: [-500, 'ilicito', 'Acerto'], well: -2 }) },
      { t: 'Dizer que não deve nada', fx: () => X.roll(0.45) ? X.fx({ resp: 0.4, well: -2 }) + '. Não voltaram.' : X.fx({ well: -9, money: [-900, 'ilicito', 'Levaram seu dinheiro'] }) },
      { t: 'Sumir uns dias', passive: true, fx: () => X.fx({ well: -4, buzz: -2 }) } ] });

  // ======================= TRETA =======================
  E({ id: 'treta_escala', cat: 'rival', title: 'A treta cresceu', trigger: true, cooldown: 4, text: (S, c) => `${X.n(c.npc)} soltou um vídeo de três minutos falando de você. ${X.conhecido() ? 'Os comentários estão pegando fogo.' : 'O vídeo já caiu nos grupos da galera.'}`,
    choices: [
      { t: 'Responder com música', fx: (S, c) => X.roll(0.25 + X.a().skill / 110) ? X.fx({ resp: 2, buzz: 4, fans: 60, rel: [[c.npc, -0.5, true]] }) + '. Seu verso encerrou o assunto.' : X.fx({ resp: -1.5, buzz: 2 }) + '. A resposta saiu fraca.' },
      { t: 'Ligar e resolver', fx: (S, c) => X.roll(0.5) ? X.fx({ rel: [[c.npc, 1.8]], well: 2 }) + '. Os dois apagaram os posts.' : X.fx({ rel: [[c.npc, -0.3]] }) + '. Desligou na sua cara.' },
      { t: 'Silêncio total', passive: true, fx: () => X.fx({ buzz: -1, persona: { reservado: 1 } }) } ] });

  // ======================= NO DIA A DIA =======================
  E({ id: 'dd_busao', cat: 'carreira', title: 'Reconhecido(a) no busão', weight: 1.4, cond: () => X.a().pop > 8, text: () => 'Um grupo de estudantes cochicha, olha pra você e coloca sua música no alto-falante do celular.',
    choices: [
      { t: 'Cantar junto', fx: () => X.fx({ well: 4, fans: 12, pop: 0.2 }) }, { t: 'Dar um salve e uma foto', fx: () => X.fx({ well: 2, fans: 8 }) }, { t: 'Puxar o capuz', passive: true, fx: () => X.fx({ persona: { reservado: 1 } }) } ] });
  E({ id: 'dd_feat', cat: 'amizade', title: 'Caderno emprestado', weight: 1.4, bind: comAmigo(1), text: (S, c) => `${X.n(c.npc)} travou numa letra e pede ajuda com o segundo verso.`,
    choices: [
      { t: 'Escrever junto a tarde toda', fx: (S, c) => X.fx({ rel: [[c.npc, 0.8]], skill: 0.5 }) }, { t: 'Mandar umas ideias por áudio', fx: (S, c) => X.fx({ rel: [[c.npc, 0.4]] }) }, { t: 'Dizer que está sem tempo', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -0.3]] }) } ] });
  E({ id: 'dd_mural', cat: 'midia', title: 'Seu rosto no muro', weight: 1, cooldown: 90, cond: () => X.a().resp > 25, text: () => 'Um grafiteiro pintou você num muro da quebrada, sem avisar.',
    choices: [
      { t: 'Ir lá agradecer e assinar junto', fx: () => X.fx({ resp: 1.2, well: 4, buzz: 1 }) }, { t: 'Postar a foto', fx: () => X.fx({ fans: 30, buzz: 1.5 }) }, { t: 'Achar estranho', passive: true, fx: () => 'O nariz ficou meio grande.' } ] });
  E({ id: 'dd_escola', cat: 'carreira', title: 'Convite da escola', weight: 1.2, cooldown: 45, text: () => 'A professora de português da sua antiga escola quer você numa roda de conversa sobre rima. Não tem cachê.',
    choices: [
      { t: 'Ir e fazer uma oficina', fx: () => X.fx({ energy: -1, resp: 1.6, well: 4 }) }, { t: 'Mandar um vídeo', fx: () => X.fx({ resp: 0.4 }) }, { t: 'Não dá', passive: true, fx: () => X.fx({ well: -1 }) } ] });
  E({ id: 'dd_vaza', cat: 'musica', title: 'Vazaram uma demo', weight: 1, cooldown: 60, cond: () => UZ.Music.playerSongs().length > 0, text: () => 'Uma gravação crua sua apareceu num grupo de rap. Tem erro de letra e tudo.',
    choices: [
      { t: 'Fingir que foi de propósito', fx: () => X.roll(0.6) ? X.fx({ buzz: 3, fans: 25 }) : X.fx({ resp: -0.6 }) }, { t: 'Pedir pra apagarem', passive: true, fx: () => X.fx({ buzz: 1, well: -2 }) }, { t: 'Postar a versão certa', fx: () => X.fx({ buzz: 1.5, resp: 0.5 }) } ] });
  E({ id: 'dd_aposta', cat: 'amizade', title: 'Aposta na laje', weight: 1.2, bind: comAmigo(1), text: (S, c) => `${X.n(c.npc)} aposta R$ 50 que você não rima dez minutos sem repetir palavra.`,
    choices: [
      { t: 'Aceitar', req: paga(50), fx: (S, c) => X.roll(0.2 + X.a().skill / 110) ? X.fx({ money: [50, 'outros', 'Aposta na laje'], skill: 0.3, rel: [[c.npc, 0.4]] }) : X.fx({ money: [-50, 'outros', 'Aposta na laje'], rel: [[c.npc, 0.5]] }) + '. Você repetiu "mano" no segundo minuto.' }, { t: 'Rimar sem apostar', fx: (S, c) => X.fx({ rel: [[c.npc, 0.3]], well: 2 }) }, { t: 'Mudar de assunto', passive: true, fx: () => 'A pessoa ficou te chamando de arregão.' } ] });
  E({ id: 'dd_hater_rua', cat: 'rival', title: 'Hater ao vivo', weight: 1, cond: () => X.a().pop > 20, text: () => 'Na padaria, alguém fala alto pra você ouvir: "Esse aí comprou os plays."',
    choices: [
      { t: 'Pagar o café da pessoa', fx: () => X.fx({ money: [-12, 'lazer', 'Café'], resp: 0.8, well: 1 }) + '. Ficou sem resposta.' }, { t: 'Responder na mesma altura', fx: () => X.fx({ resp: X.roll(0.5) ? 0.4 : -0.8, buzz: 1 }) }, { t: 'Pegar o pão e sair', passive: true, fx: () => X.fx({ well: -2 }) } ] });
  E({ id: 'dd_convite_festa', cat: 'amizade', title: 'Bora fazer na sua casa?', weight: 1.4, cooldown: 30, bind: comAmigo(2), cond: () => !UZ.Festa.trava(), text: (S, c) => `${X.n(c.npc)}: "Faz tempo que a gente não se junta. Abre sua casa aí, eu levo o gelo."`,
    choices: [
      { t: 'Bora marcar', fx: (S, c) => X.fx({ rel: [[c.npc, 0.4]], well: 1 }) + '. É só organizar em Casa.' }, { t: 'Na sua é melhor', fx: (S, c) => X.fx({ rel: [[c.npc, 0.2]], well: 2 }) + '. Foi uma noite boa, com gelo sobrando.' }, { t: 'Agora não', passive: true, fx: () => 'Ficou pra outro dia.' } ] });
})(typeof window !== 'undefined' ? window : globalThis);
