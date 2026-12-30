/* UNDERZ — PARÂMETROS DE BALANCEAMENTO (fonte única).
 * Todos os números de economia, atributos, energia e simulação ficam aqui.
 * Para ajustar o jogo, altere este arquivo; os sistemas apenas o consultam.
 * Documentação de cada grupo: docs/BALANCEAMENTO.md
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});

  UZ.CFG = {
    VERSION: '1.0.0',
    SAVE_VERSION: 6,

    START: {
      date: '2027-01-04', // segunda-feira
      money: 900,
      fans: 500, // seguidores no Socialgram
      well: 50,
      respect: 12,
      skillBase: 14, // + bônus da origem escolhida
      familyContribution: 300, // ajuda mensal em casa enquanto mora com a família
    },

    // ---------- Energia (GDD p.3) ----------
    ENERGY: {
      // energia = min(6, 2 + piso(bem-estar / 20))
      max: (well) => Math.min(6, 2 + Math.floor(Math.max(0, Math.min(100, well)) / 20)),
      cost: {
        bico: 1, procurarEmprego: 1, estudarCurso: 2, estudarLivre: 1, praticar: 1,
        compor: 1, beatProprio: 1, mixProprio: 1, visitar: 1, encontro: 2, conhecer: 2, role: 2,
        batalha: 2, show: 2, festival: 3, gravacao: 2, eventoProprio: 3, descansar: 1,
        parque: 1, academia: 1, corre: 2, publicidade: 1, clipe: 2, confronto: 1, reuniao: 1,
      },
      // limites diários de ações gratuitas que geram benefício
      freeLimits: { posts: 3, mensagens: 8, mensagemPorContato: 1, praticarComBeneficio: 2 },
    },

    // ---------- Descanso e treino em casa ----------
    CASA: {
      descansar: [4, 2, 1], // bem-estar do 1º, 2º e 3º descanso do dia; depois disso não rende mais
      folga: 3.4, // bem-estar por energia; também zera o cansaço
      folgaRepetida: 0.4, // fração que rende uma segunda folga no mesmo dia
      treino: [0.5, 0.7], // ganho bruto de um treino em casa (antes da curva de skillExp)
    },

    // ---------- Só em tela de toque ----------
    TOQUE: {
      batalha: { tempo: 1.6, tiraTeima: 0.85, desliza: 12 }, // tempo por verso (x), fração no tira-teima, px que ainda contam como toque
      setas: { janela: 1.5, viagem: 1.35, densidade: -0.12, atraso: 0.03, duplas: false }, // tolerância (x), tempo da nota na tela (x), menos notas, compensação do toque (s)
    },

    // ---------- Notificações (dias) ----------
    NOTAS: {
      expira: { zap: 4, musicton: 7, youclip: 7, noticias: 7, carreira: 10, padrao: 6 }, // depois disso, a não lida sai da contagem
      importante: 30, // propostas, faltas, sistema, fim de namoro
      guarda: 20, // lidas somem da lista
    },

    // ---------- Atributos (GDD p.4-5) ----------
    ATTR: {
      influenceWeights: { pop: 0.35, resp: 0.30, skill: 0.15, life: 0.15, well: 0.05 },
      // popularidade derivada da audiência acumulada (inércia natural) + buzz temporário
      popPerDecade: 21, // pontos de popularidade a cada 10x de seguidores
      popFansZero: 200, // seguidores que correspondem a popularidade 0
      buzzWeight: 0.5,
      buzzDecay: 0.94, // por dia
      buzzMax: 20,
      // ganhos decrescentes
      skillCap: 100, // ganho efetivo = ganho * (1 - skill/skillCap)^skillExp / (1 + learn/learnSat)
      skillExp: 1.7,
      learnSat: 6.5, // carga de aprendizado recente que reduz o ganho pela metade
      learnDecay: 0.1, // a carga de aprendizado cai 10% ao dia
      respGainDamp: 125, // ganho efetivo = ganho * (1 - resp/respGainDamp)
      respLossScale: (resp) => 0.55 + resp / 160, // quem tem mais respeito tem mais a perder
      // churn diário de seguidores
      fanSatScale: 250000, // ganhos do jogador *= (1 + fãs/escala)^-exp * (1 - fãs/marketCap)
      fanSatExp: 0.5,
      npcFanSatScale: 60000, // artistas da cena seguem na curva antiga
      npcFanSatExp: 0.6,
      marketCap: 12e6, // público máximo alcançável pelo rap nacional na simulação
      churnSizeScale: 3e6,
      npcChurnSizeScale: 8e6,
      churnBase: 0.0004,
      churnInactive: 0.0022, // sem lançar há 60d, sem show há 30d e sem postar há 10d
      // bem-estar: deriva diária em direção à linha de base calculada pelas condições de vida
      wellDrift: 0.1,
      wellGainRange: 22, // acima da linha de base, ganhos de bem-estar diminuem até zerar 22 pontos acima
      wellGainFloor: 0.15,
      fatigueStart: 3, // dias seguidos gastando toda a energia
      personaDecayWeekly: 0.97,
    },

    // ---------- Life Style (ganho decrescente por categoria) ----------
    LIFE: {
      wardrobeWeights: [1, 0.45, 0.2, 0.1, 0.05],
      wardrobeCap: 38,
      freshnessDays: 540, // roupa perde valor de imagem com o tempo
      freshnessFloor: 0.35,
      vehicleCap: 26,
      homeCap: 40,
    },

    // ---------- Economia (R$) ----------
    ECON: {
      costOfLiving: (life) => 520 + life * life * 1.15, // mensal, cobrado semanalmente
      transportFare: 9, // por saída sem veículo
      overdraftInterest: 0.06, // mensal sobre saldo negativo
      interestCap: -8000, // juros incidem no máximo sobre R$ 8 mil de dívida (renegociação)
      familyLivingShare: 0.45, // fração do custo de vida paga por quem mora com a família
      creditLimit: -2500, // abaixo disso compras ficam bloqueadas
      evictionDebt: -4000, // dívida que força mudança de imóvel alugado
      royaltyPerStream: 0.018,
      clothesResale: 0.25,
      vehicleDepreciationYear: 0.13,
      vehicleUpkeepMonthly: 0.0065, // manutenção + IPVA sobre valor
      vehicleLuxury: [500000, 0.014], // a parte acima deste valor paga esta taxa (seguro, blindagem, peça importada)
      propertyUpkeepMonthly: 0.0028, // IPTU + condomínio + manutenção sobre valor
      propertyLuxury: [2000000, 0.007], // idem para imóveis: equipe, segurança, piscina
      propertyResale: 0.9,
      salaryDay: 5,
      billsDay: 1,
      royaltyDay: 15,
      familyLoanCooldown: 45,
    },

    // ---------- Bem-estar: componentes da linha de base ----------
    WELL: {
      base: 48,
      socialTop: 6, socialOffset: 10, socialMul: 0.75, socialMin: -8, socialMax: 12,
      partnerGood: 6, partnerBad: -4,
      enemyEach: -2, enemyCap: -8,
      debtBase: -8, debtPer1000: -1.2, debtCap: -18,
      tightMoney: -3, comfortMoney: 4,
      ritmoDe: 5, ritmoPor: -1.7, ritmoTeto: -14, ritmoCai: 0.93, // agenda cheia: compromissos recentes acima de ritmoDe pesam
      fatiguePer: -2.2, fatigueCap: -12,
      famaDe: 40, famaPor: -0.4, famaTeto: -20, // pressão da fama: por ponto de popularidade acima de famaDe
    },

    // ---------- YouClip: clipes e anúncios ----------
    YOUCLIP: {
      segue: 0.5, // de cada stream do dia, quanto vira visualização (vezes a qualidade do clipe)
      fas: 0.1, pico: 0.15, cai: 0.9, // estreia: parte dos fãs e do pico da música, caindo por dia
      cauda: 0.25, // clipe já visto continua sendo recomendado
      post: 0.05, // fração dos seguidores que assiste quando você divulga
      npc: [0.8, 0.7, 0.5, 0.3, 0.15], // chance de a música da cena ter clipe, pelo tamanho do artista
      inscreve: 0.03, teto: 0.85, // inscritos por visualização; o canal não passa muito dos seus fãs
      req: { subs: 1000, horas: 1500 }, analise: 5,
      rpm: 44, rpmMin: 24, // R$ por mil visualizações (o Musicton paga R$ 18 por mil)
      tema: { diss: 0.7, rua: 0.88, festa: 1.1, amor: 1.1, ostentacao: 1.05 },
      mes: [0.8, 0.86, 0.94, 0.97, 1, 1, 0.97, 1, 1.03, 1.08, 1.2, 1.3],
      anuncios: [{ nome: 'Poucos', paga: 0.75, alcance: 1.06, txt: 'Paga menos, mais gente assiste' }, { nome: 'Normal', paga: 1, alcance: 1, txt: 'Equilibrado' }, { nome: 'Muitos', paga: 1.3, alcance: 0.85, txt: 'Paga mais, menos gente assiste' }],
      dia: 21, minimo: 100,
      placas: [{ n: 1e5, nome: 'prata' }, { n: 1e6, nome: 'ouro' }, { n: 1e7, nome: 'diamante' }],
    },

    // ---------- Música ----------
    MUSIC: {
      tracks: { single: [1, 1], ep: [3, 6], album: [8, 14], set: [1, 1] },
      tracksPerSession: 3,
      mixDays: { self: 1, pro: 4 },
      internetBeatPrice: 80,
      internetBeatQ: [33, 44],
      // em casa: a habilidade manda, e cada nível de estúdio soma sempre
      selfBeatQ: (skill, studio) => Math.min(30 + studio * 0.55, 8 + skill * 0.55 + studio * 0.18),
      selfVocalQ: (skill, studio) => Math.min(studio + 18, skill * 0.8 + 14 + studio * 0.12),
      selfMixQ: (skill, studio) => studio * 0.6 + skill * 0.35,
      capaCelular: { base: 15, life: 0.2, varia: [-5, 8], teto: 45 },
      postAlcance: 0.05, // fração dos seguidores que dá play quando você divulga uma música
      weights: { beat: 0.3, lyrics: 0.3, vocal: 0.25, mix: 0.15 },
      // alcance
      fanReach: 0.33, // fração de seguidores que escuta no pico
      promoPerReal: 5.5, // ouvintes extras por R$ de divulgação (primeira semana)
      promoCheia: 30000, // até aqui cada R$ rende igual; acima, rende cada vez menos
      promoEfeito: (v) => { const c = UZ.CFG.MUSIC.promoCheia; return v <= c ? v : c * (1 + Math.log(v / c)); },
      promoTeto: (inf) => Math.min(3e6, 30000 * Math.pow(10, Math.max(0, inf - 45) / 20)), // máximo por lançamento, pela influência
      decay: 0.885,
      tailBase: 0.028,
      discoveryBase: 45,
      radarMinQ: 70,
      radarChance: 0.35,
      viralDaily: 0.001,
      revivalWeekly: 0.0007,
      fanConv: 0.01,
      clipBoost: 0.25, // multiplica o pico por até +25% conforme qualidade do clipe
      labelMarketing: true,
    },

    // ---------- Shows ----------
    SHOWS: {
      feeBase: (inf) => 90 * Math.exp(0.075 * inf),
      tiers: [
        { id: 0, nome: 'Open mic', mult: 0, crowd: [25, 70], req: { pop: 0, resp: 0, skill: 0 }, maxFee: 0 },
        { id: 1, nome: 'Bar / sarau pago', mult: 0.55, crowd: [60, 160], req: { pop: 12, resp: 14, skill: 15 }, maxFee: 650 },
        { id: 2, nome: 'Casa pequena', mult: 1, crowd: [150, 400], req: { pop: 24, resp: 24, skill: 25 }, maxFee: 2200 },
        { id: 3, nome: 'Casa média', mult: 1.5, crowd: [400, 1200], req: { pop: 38, resp: 35, skill: 35 }, maxFee: 9000 },
        { id: 4, nome: 'Festival', mult: 2.1, crowd: [1500, 6000], req: { pop: 35, resp: 50, skill: 40 }, maxFee: 30000 },
        { id: 5, nome: 'Grande festival / arena', mult: 2.8, crowd: [8000, 30000], req: { pop: 72, resp: 55, skill: 60 }, maxFee: 110000 },
      ],
      crewCost: [0, 0.1, 0.22, 0.3, 0.35, 0.4], // fração do cachê que paga a equipe, por nível
      fansConv: { explodiu: 0.12, curtiu: 0.06, morno: 0.02, vaiou: 0.003 }, // fração do público que passa a seguir
      fansEvento: (nota) => 0.08 + nota / 550, // idem no seu próprio evento
      inviteWeekly: 0.55,
      missRespect: -5,
    },

    // ---------- Batalhas ----------
    BATTLES: {
      tiers: [
        { id: 0, nome: 'Batalha de praça', prize: [80, 250], req: { resp: 0 }, opp: [16, 40] },
        { id: 1, nome: 'Seletiva regional', prize: [400, 900], req: { resp: 22 }, opp: [30, 52] },
        { id: 2, nome: 'Estadual de Rima', prize: [2500, 4000], req: { resp: 40, wins: 4 }, opp: [42, 66] },
        { id: 3, nome: 'Final Nacional SP', prize: [9000, 15000], req: { resp: 55, wins: 10 }, opp: [58, 84] },
      ],
      rounds: 3,
    },

    // ---------- Relacionamentos (GDD p.11) ----------
    REL: {
      startFamily: 3.2, startFriends: 3.2,
      visitMin: 2, datingMin: 4, climaMin: 3, paqueraDias: 21, // dias desde o primeiro clima até poder pedir em namoro
      ganhoPorNivel: [1, 1, 0.85, 0.65, 0.4], // quanto mais perto, mais devagar a relação sobe
      // dias sem contato antes de começar a esfriar (por nível)
      neglectGrace: { 0: 9999, 1: 40, 2: 30, 3: 21, 4: 16, 5: 12 },
      neglectRate: 0.018, // corações por dia após a carência
      neglectPerto: 2, // com 4 corações ou mais, esfria nesse múltiplo
      partnerNeglectGrace: 6,
      encAceita: [0, 0.45, 0.65, 0.8, 0.92, 1], // chance de aceitar o convite, por corações
      dateLoss: 0.5, // encontro que deu errado
      msgGain: 0.09, visitGain: 0.45, dateGain: 0.55, roleGain: 0.3,
      hostileFlipChance: 0.35, // amizade que cai a zero pode virar inimizade
    },

    // ---------- Mundo ----------
    WORLD: {
      startArtists: 112,
      newArtistMonthly: 1.6,
      maxActive: 165, // acima disso, artistas esquecidos se aposentam mais rápido
      cityEventsAhead: 21,
      chartSize: 50,
      awardsMonth: 11, // dezembro (0-index)
    },

    // ---------- Eventos ----------
    EVENTS: {
      famaMin: 50000, // seguidores para ser famoso(a): abaixo disso nenhum acontecimento da lista sai, e as tretas usam texto de desconhecido
      // acontecimentos que supõem fama; som = precisa ter música lançada; plateia = público mínimo do show
      fama: {
        // no show e na batalha
        sh_cartaz: { som: 1, plateia: 150 }, sh_invasao: { plateia: 150 }, sh_fa_chora: { som: 1 }, sh_exagero: {}, bt_jurado: {},
        // no rolê
        rl_palco: {}, rl_dj: { som: 1 }, rl_foto: {}, rl_vendedor: {}, rl_crianca: { som: 1 }, mb_conversa: {},
        // no dia a dia
        dd_busao: { som: 1 }, dd_mural: {}, dd_hater_rua: { som: 1 }, fa_tatuagem: { som: 1 }, ansiedade_fama: {}, fa_obsessivo: {},
        // redes, imprensa e convites
        hater: {}, meme: {}, podcast: {}, convite_cypher: {}, artista_compartilha: {}, musica_vazou: {}, critico_detona: {}, critico_elogia: {}, ranking_injusto: {},
        live_influencer: {}, fofoca: {}, foto_vazada: {}, cancelamento: {}, entrevista_tv: {}, substituir_festival: {}, publi_aposta: {}, acusacao_plagio: {}, trend_desafio: {}, musica_sem_credito: {},
        // gente próxima reagindo ao seu sucesso
        pais_orgulhosos: {}, amigo_inveja: {}, amigo_quer_empresariar: {}, ciume_fas: {}, boato_traicao: {}, namoro_exposto: {},
      },
      dailyChance: 0.5,
      tagChance: 0.55, // chance de algo acontecer em show, batalha, festa ou rolê
      minGapDays: 1,
      defaultCooldown: 60,
      cansa: 0.18, // cada vez que um acontecimento já apareceu, ele perde espaço no sorteio
    },

    // ---------- Negócios ----------
    BIZ: {
      brand: { req: { life: 45, pop: 28, resp: 20 }, cost: 18000, opMonthly: 1400,
        intervalo: 30, // dias entre o lançamento de uma coleção e o da próxima
        procura: 700, procuraFas: 1e6, procuraExp: 0.55, // peças básicas que 1 milhão de seguidores compram por coleção
        esfria: 0.9, // a procura cai 10% por dia de coleção
      },
      produtora: { req: { inf: 32, resp: 30 }, cost: 30000, giro: 15000 }, // giro: parte da abertura que já nasce no caixa da empresa
      mob: { req: { pop: 18, resp: 22 }, cost: 1500 },
      event: { minLead: 10 },
    },

    // ---------- Produtora (js/systems/produtora.js) ----------
    PROD: {
      xp: [0, 140, 400, 900, 1750, 3100, 4900, 7400, 10800, 15500], // XP somado para chegar a cada nível
      artistas: (nv) => nv * 2, // teto absoluto: 20
      funcionarios: (nv) => nv + 1,
      equipamentos: 10, // quantos cabem sem almoxarifado
      aluguel: (nv) => 900 + nv * 260,
      carencia: 90, // dias sem aluguel depois de abrir
      reserva: 15000, // quanto a tela sugere guardar antes de abrir
      manutencao: 0.004, // dos equipamentos, por mês
      venda: 0.5, // valor de revenda do equipamento
      xpProjeto: { single: 26, ep: 58, album: 105, set: 46 },
      marcos: [[1e4, 10], [5e4, 20], [2.5e5, 45], [1e6, 90], [5e6, 170], [2e7, 280]], // streams do projeto -> XP
      stream: 0.032, // o que cada stream rende somando áudio, vídeo e edição; a casa fica com a fatia do contrato
      merch: 2.2, // camiseta e disco vendidos por pessoa no show
      show: { semana: 0.44, max: 4, cache: 0.78, ritmo: [[90, 1.05], [180, 0.7], [1e9, 0.4]] }, // chance semanal de show por artista sem empresário; ritmo: quem está há muito sem lançar é menos chamado
      gap: 6, // dias, no mínimo, entre um acontecimento e outro
      falencia: { limite: -12000, dias: 75 },
      retornoPromo: 0.9,
    },

    // ---------- Atividade ilícita fictícia (abstrata) ----------
    ILLICIT: {
      payout: [350, 1400],
      heatGain: [12, 22],
      heatDecay: 0.8,
      esfria: 7, // dias sem corre para pararem de te procurar
      bustK: 1 / 36000, // chance diária = heat² * bustK
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
