/* UNDERZ — banco de conversas do Zap e posts do Socialgram (textos originais).
 *
 * Conversas: cada tópico tem a sua mensagem (me) e respostas por clima:
 *   q = próximo (3+ corações), n = neutro, f = frio (inimizade ou má vontade).
 * Placeholders: {p} nome artístico, {pn} primeiro nome do jogador, {n} nome do NPC,
 *   {f} como a família te chama/é chamada (mãe, pai...), {s} música, {e} evento,
 *   {v} local, {d} dia ("sábado", "hoje"), {a}/{b} artistas, {z} zona, {pr} preço.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};

  const T = (me, q, n, f) => ({ me, q, n, f });

  UZ.DATA.conv = {
    // ===================== tópicos que VOCÊ puxa =====================
    topics: {
      papo: [
        T('E aí, sumido(a)! Como tão as coisas?', ['Opa!! Corrido, mas de boa. E o teu corre, como tá?', 'Salve! Tava falando de você esses dias. Tudo certo por aqui!', 'Sumido(a) é você kkkk tô bem, e tu?'], ['Tudo certo sim, e aí?', 'De boa. E você?', 'Na correria, mas tranquilo.'], ['Tô bem.', 'Tudo.', 'Normal.']),
        T('Bora se ver essa semana?', ['Bora! Sexta eu tô livre, me chama.', 'Fechou, só marcar. Tô com saudade de trocar ideia pessoalmente.', 'Partiu! Mas dessa vez você paga o pastel kkkk'], ['Pode ser, vê o dia aí.', 'Talvez, essa semana tá puxada.'], ['Essa semana não dá.', 'Vamo ver.']),
        T('Viu o jogo ontem?', ['VI! Que sofrimento até o último minuto kkkk', 'Nem me fala, quase infartei no sofá.', 'Vi não, tava no trampo. Ganhou?'], ['Vi um pedaço.', 'Não acompanho muito.'], ['Não.']),
        T('Essa cidade não se decide, hein. Frio de manhã, forno de tarde', ['Saí de casaco e voltei carregando ele no braço kkk', 'Garoa paulistana é patrimônio, respeita', 'SP tem quatro estações no mesmo dia, normal'], ['Pois é.', 'Nem fala.'], ['Uhum.']),
        T('Tô precisando desabafar, posso te ligar mais tarde?', ['Claro! Me liga a hora que quiser.', 'Pode ligar, tô aqui. Aconteceu alguma coisa?', 'Liga sim. E se quiser a gente se encontra.'], ['Pode sim, se eu não atender te retorno.'], ['Hoje não consigo.']),
        T('Lembrei de você hoje passando na frente da escola', ['Mentira!! Que saudade daquela época', 'Kkkk a gente aprontava demais ali', 'Bate uma nostalgia né. Parece que foi ontem'], ['Haha que coincidência.'], ['Ah, legal.']),
        T('Tá trampando onde agora?', ['Tô num telemarketing, mas é temporário, se Deus quiser kkk', 'Arrumei um bico de entregador. Cansa, mas paga as contas.', 'Tô fazendo uns freela. E tu, só na música?'], ['Num mercado perto de casa.', 'Tô procurando ainda.'], ['Por aí.']),
        T('O que você tá ouvindo esses dias?', ['Muito boom bap das antigas. E uns sons seus também, não vou mentir', 'Tô viciado(a) num drill novo. Te mando o link', 'Samba no fim de semana, rap na semana. Equilíbrio kkk'], ['Um pouco de tudo.', 'O que toca na playlist.'], ['Nada demais.']),
        T('Descobri um podrão novo perto do metrô. Melhor da vida', ['Me leva lá AGORA', 'Se for melhor que o do seu Zé eu quero provar kkk', 'Fala o endereço que eu vou hoje'], ['Hmm, depois eu passo lá.'], ['Ok.']),
        T('Tô pensando em mudar de bairro. Conselho?', ['Mudar é bom, mas vê se é perto do metrô. Busão mata', 'Vem pra cá! Aluguel tá menos pior', 'Pensa bem, longe da família pesa às vezes'], ['Depende do preço, né.'], ['Faz o que quiser.']),
      ],
      zoeira: [
        T('Kkkkk viu aquele vídeo do cara caindo do skate? Lembrei de você', ['KKKKKKKK eu caí UMA vez e você nunca mais esqueceu', 'Mano(a) para kkkkkk', 'Isso é perseguição kkkkk'], ['Kkk vi', 'Haha'], ['Engraçadinho(a).', 'Sem graça.']),
        T('Você ainda tá devendo aquele lanche, hein 😂', ['Kkkk que memória seletiva, eu paguei o último!', 'Semana que vem eu pago, juro kkkk', 'Lanche? Que lanche? Não lembro de nada 🤐'], ['Kkk será?'], ['Não te devo nada.']),
        T('Te vi no story dançando, que isso hein kkkk', ['Apaga isso da memória kkkkkk', 'Talento natural, aceita', 'Foi o ritmo que me pegou, não respondo por mim kkkk'], ['Kkkk era festa'], ['Para de stalkear.']),
        T('Aposto que você não acorda antes do meio-dia amanhã', ['Aposta quanto? Kkkkk perdi já', 'Ofensivo e verdadeiro', 'Eu acordo, só não levanto kkkk'], ['Kkk vamo ver'], ['Cuida da sua vida.']),
        T('Fiz uma rima zoando você, quer ouvir? kkk', ['Manda! Mas prepara que eu vou devolver kkkk', 'Se for ruim eu faço um diss de volta kkkk', 'Já sei que vai ser maldade, manda'], ['Kkk manda aí'], ['Não, obrigado(a).']),
        T('Seu corte de cabelo novo tá parecendo capacete kkkk', ['KKKKK o barbeiro se empolgou, respeita minha dor', 'Inveja é fogo kkkk', 'Em uma semana cresce, calma kkk'], ['Kkk valeu, né'], ['Que maldade.']),
        T('Fala a verdade: você ainda escuta aquelas músicas de sofrência?', ['Escuto e não tenho vergonha nenhuma kkkk', 'Shhh, isso fica entre nós', 'Todo dia no busão, chorando na janela kkkk'], ['Kkk às vezes'], ['Não é da sua conta.']),
      ],
      apoio: [
        T('Tô contigo pro que precisar, viu?', ['Isso vale muito, sério. Obrigado(a) ❤', 'Você é das poucas pessoas que eu confio. Tamo junto.', 'Me pegou num dia difícil. Valeu mesmo.'], ['Valeu, de verdade.', 'Obrigado(a)!'], ['Ok.', 'Não preciso, mas valeu.']),
        T('Orgulho de você, sério.', ['Para que eu choro kkk obrigado(a)!!', 'Vindo de você isso pesa. Valeu ❤', 'Precisava ouvir isso hoje.'], ['Que isso, valeu!'], ['Hm, obrigado(a).']),
        T('Como você tá de verdade? Sem o "tudo bem" automático', ['Sinceramente? Cansado(a). Mas falar com você ajuda.', 'Tô numa fase meio estranha. Depois a gente conversa com calma?', 'Melhor agora que alguém perguntou de verdade.'], ['Tô levando.', 'Na medida do possível.'], ['Tô bem.', 'Prefiro não falar.']),
        T('Se precisar de qualquer coisa, me chama. Qualquer hora.', ['Digo o mesmo! A gente se segura', 'Anotado. E vale pros dois lados, hein', 'Valeu ❤ isso é amizade de verdade'], ['Valeu!'], ['Tá.']),
        T('Vi que você tá numa fase puxada. Força aí', ['Tá puxado mesmo... mas vai passar. Obrigado(a) por lembrar', 'Valeu! Saber que alguém notou já ajuda', 'Um dia de cada vez, né'], ['Valeu.'], ['Tô de boa.']),
      ],
      musica: [
        T('Ouve esse beat que eu achei, é a sua cara.', ['Caraca, que beat! Dá pra fazer muita coisa nesse aí', 'Sample esperto. Quem produziu?', 'Ouvi três vezes já kkk'], ['Legal, vou ouvir.', 'Massa.'], ['Depois eu vejo.']),
        T('Tô escrevendo umas coisas novas, depois te mostro.', ['Mostra sim! Tô curioso(a)', 'Manda o rascunho, eu dou minha opinião sincera', 'Quando sair eu quero ser o(a) primeiro(a) a ouvir'], ['Manda aí.'], ['Ok.']),
        T('Qual o melhor disco de rap nacional na sua opinião?', ['Pergunta difícil! Mas os clássicos dos anos 90 são imbatíveis', 'O último que me fez chorar no busão. Esse é o critério.', 'Vou ser polêmico(a): o melhor ainda não saiu. Talvez seja o seu kkk'], ['Difícil escolher.'], ['Sei lá.']),
        T('Fui num open mic esses dias, a cena tá muito forte', ['Tá demais! Tem muita gente nova chegando com sangue no olho', 'Me chama na próxima, quero ver', 'Open mic é onde a verdade aparece'], ['Que bom.'], ['Legal.']),
        T('Você acha que eu devo lançar single ou já ir pro EP?', ['Single primeiro, testa o público. Depois vem com tudo', 'EP! Mostra que você tem repertório', 'Lança o que tiver mais pronto. Perfeito é inimigo do feito'], ['Single, acho.'], ['Tanto faz.']),
      ],
    },

    // ===================== flerte (q = rolou clima, n = desconversou, f = cortou) =====================
    // chamar para a sua casa
    casa: {
      me: ['Tá de bobeira? Cola aqui em casa', 'Vem pra cá hoje, tô em casa', 'Bora trocar ideia aqui em casa?'],
      sim: ['Tô indo. Leva o quê?', 'Bora! Chego em meia hora', 'Já tava querendo sair de casa mesmo. Tô a caminho', 'Fechou, me espera'],
      nao: ['Hoje não consigo, tô atolado(a)', 'Putz, hoje não vai dar', 'Tô longe, fica pra próxima', 'Hoje eu vou ficar quieto(a) em casa'],
      frio: ['Tá de brincadeira, né?', 'Não.', 'Eu e você na mesma casa? Nem pensar.'],
      meMora: ['Fica aqui na sala comigo hoje?', 'Bora assistir alguma coisa aqui em casa?'],
      simMora: ['Bora! Faço a pipoca', 'Ô, que raridade. Tô indo pra sala'],
      naoMora: ['Hoje eu chego tarde, viu?', 'Tô exausto(a), vou dormir cedo'],
    },
    flerte: [
      { me: 'Não sei o que você fez, mas hoje não saí da minha cabeça', q: ['Ah é? 😏 Então somos dois(duas)', 'Para que eu fico sem graça... mas gostei de saber', 'Engraçado, eu tava pensando em você agora'], n: ['Kkkk que isso', 'Hm, e o que eu fiz?'], f: ['Kkk tá carente?', 'Melhor a gente ficar na amizade, tá?'] },
      { me: 'Esse sorriso teu devia ser proibido, sabia?', q: ['Para kkkk ❤ você que é', 'Só sorrio assim quando falo com você 😳', 'Vou sorrir mais então'], n: ['Kkk obrigado(a)'], f: ['Kkk tá bom, galanteador(a)', 'Hm... valeu.'] },
      { me: 'Bora tomar um açaí só nós dois(duas) qualquer dia?', q: ['Bora! Só nós dois(duas) mesmo? 😊', 'Achei que você nunca ia chamar', 'Fechou. Escolhe o dia'], n: ['Pode ser, vê aí', 'Quem sabe'], f: ['Chama a galera toda que fica melhor', 'Tô meio sem tempo...'] },
      { me: 'Escrevi uma rima e acho que ela é sobre você', q: ['Sério?? Quero ouvir. Agora.', 'Se for bonita eu vou ficar bobo(a) o dia inteiro', 'Que golpe baixo... e funcionou ❤'], n: ['Kkk é mesmo? Manda aí'], f: ['Kkk não começa', 'Usa pra outra pessoa, vai'] },
      { me: 'Fiquei te olhando no rolê e esqueci o que ia falar kkk', q: ['Eu percebi 😏 e gostei', 'Pensei que era coisa da minha cabeça!', 'Da próxima vez fala, que eu tava esperando'], n: ['Kkkk percebi nada'], f: ['Kkk estranho', 'Hm, tá.'] },
      { me: 'Se eu te chamar pra ver o pôr do sol da laje, você vai?', q: ['Vou. Leva o lanche que eu levo a playlist', 'Só se for só a gente ❤', 'Achei que você nunca ia perguntar'], n: ['Depende do dia kkk', 'Pode ser'], f: ['Laje tem muita gente, deixa quieto', 'Não sei, hein'] },
      { me: 'Você fica bonita(o) até de moletom velho, que injusto', q: ['Kkkkk para ❤ fiquei vermelha(o)', 'Você que tá falando assim do nada... gostei', 'Vou usar ele mais vezes então'], n: ['Kkk obrigado(a), eu acho'], f: ['Kkk o que você quer?', 'Tá estranho hoje, hein'] },
      { me: 'Confessa: você também sente esse clima entre a gente', q: ['Sinto. Faz tempo, na real', 'Achei que era só eu...', 'Sinto sim. E agora? 😳'], n: ['Que clima? Kkk', 'Sei lá... talvez'], f: ['Não, é só amizade mesmo', 'Acho que você entendeu errado'] },
    ],
    flertePar: [
      { me: 'Hoje tá difícil me concentrar, só penso em você', q: ['Para que eu vou aí agora ❤', 'Que bom, porque eu também', 'Então vem pra cá'] },
      { me: 'Você é a melhor parte do meu dia', q: ['E você do meu ❤', 'Me ganhou de novo', 'Para que eu choro kkk ❤'] },
      { me: 'Tô contando as horas pra te ver', q: ['Eu também ❤ falta pouco', 'Então vem mais cedo kkk', 'Já tô me arrumando'] },
      { me: 'Escrevi mais um verso pra você. Vou cantar no próximo show', q: ['Vou estar na frente do palco gritando ❤', 'Sério?? Agora eu vou chorar', 'Quero ouvir antes de todo mundo'] },
    ],

    // ===================== tópicos por papel =====================
    family: {
      papo: [
        T('Oi, {f}! Como tá tudo aí em casa?', ['Tudo bem, graças a Deus. E você, tá comendo direito?', 'Tudo certo. Saudade de você aqui no almoço.', 'Aqui tá tudo em ordem. Teu tio perguntou de você.'], ['Tudo bem.', 'Na luta de sempre.'], ['Agora você lembra da gente?', 'Tudo. E você, sumido(a)?']),
        T('Tô com saudade da sua comida, {f}', ['Domingo tem feijoada, vem!', 'Então aparece! Faço aquele bolo que você gosta.', 'Saudade é fácil, aparecer que é difícil né kkk'], ['Aparece aqui então.'], ['Então vem visitar.']),
        T('Como tá o trabalho, {f}?', ['Cansativo, mas Deus é bom. E a música?', 'Mesma coisa de sempre, mas tô bem. Obrigada(o) por perguntar.', 'Tão falando em corte lá... mas vai dar certo.'], ['Tá indo.'], ['Igual sempre.']),
        T('Lembra daquela viagem pra praia quando eu era criança?', ['Como esquecer! Você chorou porque a onda levou o chinelo kkk', 'Lembro! Bons tempos. Precisamos repetir', 'Aquele carro velho quase não subiu a serra kkk'], ['Lembro sim.'], ['Faz tempo.']),
      ],
      apoio: [
        T('Obrigado(a) por tudo que vocês fazem por mim, {f}', ['Ah... é pra isso que a família serve ❤', 'Me emocionou agora. Te amo.', 'Você merece tudo. Só se cuida, tá?'], ['De nada.'], ['Mostra com atitude, então.']),
        T('Tá tudo bem com a saúde, {f}?', ['Tô bem! Fiz os exames e deu tudo certo.', 'Umas dores aqui e ali, mas nada demais. Obrigada(o) por perguntar ❤', 'Tô me cuidando, prometo.'], ['Tudo certo.'], ['Agora você se preocupa?']),
      ],
      musica: [
        T('Tô levando a música a sério, viu? Vai dar certo.', ['Eu sei que vai. Só não larga tudo de uma vez, tá?', 'Tô orgulhosa(o). Mas juízo nesses lugares aí!', 'Desde pequeno(a) você cantava pela casa. Era sinal.'], ['Espero que sim.'], ['Música não paga conta.']),
        T('Quer que eu te mande meu som?', ['Manda! Vou mostrar pras vizinhas kkk', 'Quero! Mas sem palavrão, hein kkk', 'Claro, coloca no grupo da família!'], ['Manda.'], ['Pode mandar.']),
      ],
      zoeira: [
        T('{f}, ainda manda áudio de 5 minutos? kkk', ['É que eu tenho muita coisa pra falar, ué kkk', 'Respeita os mais velhos kkkk', 'Vou mandar um de 10 agora só de raiva kkk'], ['Kkk'], ['Engraçadinho(a).']),
      ],
    },
    sibling: {
      papo: [
        T('E aí, a mãe tá bem?', ['Tá sim, perguntando de você toda hora kkk', 'Tá ótima, reclamando que você não liga', 'Tá, mas ela quer saber quando você aparece'], ['Tá.'], ['Pergunta pra ela.']),
        T('Ainda tá com meu fone, né?', ['Que fone? Não sei de nenhum fone kkkk', 'Devolvo domingo, prometo', 'Achado não é roubado kkk'], ['Tá aqui.'], ['Não peguei nada.']),
      ],
      zoeira: [
        T('Vou contar pra mãe o que você fez kkkk', ['NÃO OUSE kkkkk', 'Eu tenho mais podre seu do que você meu, cuidado', 'Kkkk traidor(a)'], ['Kkk que isso'], ['Conta, não ligo.']),
        T('Lembra quando você quebrou o vaso e culpou o cachorro?', ['O CACHORRO CONCORDOU COMIGO kkkk', 'Prescreveu! Kkkk', 'Isso morre aqui'], ['Kkk'], ['Não lembro.']),
      ],
    },
    partner: {
      papo: [
        T('Bom dia, meu bem ☀️', ['Bom diaaa ❤ sonhei com você', 'Bom dia! Já tô contando as horas pra te ver', 'Acordou cedo hein, milagre kkk ❤'], ['Bom dia!'], ['Bom dia.']),
        T('Tô com saudade', ['Eu também!! Vem logo', 'Saudade é pouco ❤', 'Então para de só falar e aparece kkk ❤'], ['Também.'], ['Sei...']),
        T('Como foi seu dia?', ['Corrido, mas melhorou agora ❤', 'Cansativo. Me conta do seu que eu esqueço o meu', 'Melhor depois dessa mensagem'], ['Normal.'], ['Igual sempre.']),
      ],
      zoeira: [
        T('Você ronca, sabia? kkkk', ['MENTIRA! Calúnia kkkk', 'Só quando eu tô muito cansado(a), respeita', 'E você fala dormindo, estamos quites kkk'], ['Kkk que isso'], ['Que chato.']),
        T('Pegou meu moletom de novo, né?', ['Agora é meu, aceita ❤', 'Tem o seu cheiro, não devolvo kkk', 'Que moletom? kkkk'], ['Peguei sim.'], ['Pega de volta então.']),
      ],
      apoio: [
        T('Você é muito importante pra mim, sabia?', ['Você também ❤ muito', 'Fiquei bobo(a) aqui sorrindo pro celular', 'Me ganhou o dia agora'], ['❤'], ['Às vezes não parece.']),
      ],
      musica: [
        T('Escrevi um verso pensando em você', ['Sério?? Quero ouvir agora!', 'Se for romântico demais eu vou ficar sem graça kkk ❤', 'Vai me fazer chorar, né?'], ['Manda.'], ['Hm.']),
      ],
    },
    pro: {
      musica: [
        T('Tô pensando no próximo projeto, bora trocar ideia?', ['Bora! Tô com umas ideias de timbre que vão encaixar no teu som', 'Me manda referências e a gente vê o caminho.', 'Fechou. Agenda tá apertada, mas pra você eu encaixo.'], ['Manda o briefing por aqui.', 'Pode ser, vê os valores comigo.'], ['Tô sem agenda.']),
        T('Qual equipamento você recomenda pra quem tá começando?', ['Uma interface simples e um bom fone resolvem 80%.', 'Não gasta com microfone caro antes de tratar o quarto. Cobertor e espuma salvam.', 'Aprende a usar o que tem. O ouvido vale mais que o equipamento.'], ['Depende do orçamento.'], ['Pesquisa aí.']),
        T('Curti muito teu último trampo', ['Valeu! Deu trabalho, mas ficou do jeito que eu queria', 'Opa, valeu demais! Bora fazer algo juntos', 'Fico feliz! Quem gosta de detalhe percebe'], ['Valeu.'], ['Ok.']),
      ],
    },
    artist: {
      musica: [
        T('Bora fazer um som juntos qualquer dia?', ['Bora! Manda o beat que eu escrevo essa semana', 'Já tava pensando nisso. Fechou!', 'Demorou! Mas tem que ser coisa boa, hein'], ['Quem sabe. Fala com quem cuida da minha agenda.', 'Pode ser, mais pra frente.'], ['Não rola.', 'Tô fechado(a) com outros projetos.']),
        T('O que você acha da cena hoje?', ['Tá forte, mas tem muita gente copiando. Quem é original vai durar', 'Tá mais profissional. Bom e ruim ao mesmo tempo.', 'Nunca teve tanta gente boa. Mas o dinheiro ainda tá na mão de poucos'], ['Tá aí.', 'Tá movimentada.'], ['Tem gente demais falando.']),
        T('Como você faz pra não travar na escrita?', ['Escrevo todo dia, mesmo lixo. O lixo vira adubo', 'Saio pra andar. A rua escreve por mim', 'Ouço coisa nada a ver com rap. Abre a cabeça'], ['Cada um tem seu jeito.'], ['Segredo.']),
      ],
    },
    battle: {
      musica: [
        T('Bora treinar freestyle essa semana?', ['Bora! Praça, quarta, depois das 19h', 'Fechou. Prepara que eu tô afiado(a)', 'Só se for valendo um lanche kkk'], ['Pode ser.'], ['Treina sozinho(a).']),
        T('Viu a final de sábado? Que punchline foi aquela', ['VI! Até agora tô arrepiado(a)', 'Aquela da palavra "metrô" foi absurda', 'O cara desmontou o outro em 3 rimas'], ['Vi um pedaço.'], ['Não vi.']),
      ],
    },

    // ===================== contexto (o sistema decide quando cabe) =====================
    ctx: {
      meuLancamento: T('Já ouviu meu som novo, "{s}"?', ['Ouvi!! O refrão não sai da minha cabeça', 'Tô ouvindo agora. Que produção é essa?', 'Já mandei pra galera toda, tá pesado'], ['Ainda não, vou ouvir hoje.', 'Vou ouvir sim.'], ['Não tive tempo.', 'Ouvi. É... ok.']),
      meuLancamentoFraco: T('Já ouviu meu som novo, "{s}"?', ['Ouvi! Gostei da ideia... mas sinceramente, a mix podia estar melhor', 'Ouvi sim! Você já fez melhor, mas tem coisa boa ali', 'Curti a letra. O beat que não me pegou'], ['Ouvi. Legal.'], ['Ouvi. Não curti.']),
      lancamentoDele: T('Ouvi "{s}", ficou pesado demais!', ['Valeu demais! Deu um trabalho do caramba', 'Vindo de você isso significa muito. Tamo junto', 'Sério? Fiquei com medo dessa, valeu!'], ['Valeu!'], ['Hm, valeu.']),
      showRecente: T('Fiz show essa semana, ainda tô com a adrenalina lá em cima', ['Vi os stories! Parecia insano', 'Da próxima vez me avisa que eu vou!', 'Merecido demais'], ['Que bom!'], ['Legal.']),
      dividas: T('As coisas tão apertadas por aqui...', ['Se precisar, fala comigo. A gente dá um jeito.', 'Calma, isso passa. Quer vir almoçar aqui essa semana?', 'Corta o que dá e não pega empréstimo com gente estranha, hein'], ['Complicado. Força.'], ['Eu avisei.']),
      batalhaVenceu: T('Ganhei a batalha!! 🏆', ['EU SABIA! Parabéns!!', 'Vi o vídeo! Aquela última rima foi covardia kkk', 'Campeão(ã)! Agora paga a rodada kkk'], ['Parabéns!'], ['Hm, parabéns.']),
    },

    // ===================== mensagens que os NPCs mandam =====================
    npc: {
      oi: ['Fala, {p}! Tá vivo(a)?', 'Salve! Saudade de trocar ideia.', 'E aí, como tá a vida de artista?', 'Sumiu, hein! Tá tudo bem?', 'Passei na frente da tua casa hoje e lembrei de você', 'Ô {pn}, bom dia! Bora tomar um café essa semana?'],
      familia: ['Filho(a), tá se alimentando direito?', 'Passa aqui domingo, vai ter almoço.', 'Tô rezando por você e pela sua música.', 'Vi seu post. Juízo, hein!', 'Sua tia perguntou quando você vai cantar no aniversário dela kkk', 'Choveu muito aí? Aqui alagou a rua de novo.', 'Levou casaco? Vai esfriar à noite.'],
      irmao: ['A mãe tá perguntando de você', 'Me arruma ingresso pro teu próximo show?', 'Devolve meu carregador kkk', 'Mostrei teu som pra galera do trampo, todo mundo curtiu'],
      amor: ['Tô com saudade ❤', 'Pensando em você.', 'Você vai lembrar de mim quando ficar famoso(a)? 😅', 'Chegou bem em casa?', 'Sonhei com você hoje', 'Comprei aquele doce que você gosta. Vem buscar ❤'],
      musica: ['Ouvi seu último som, tá evoluindo.', 'Bora fazer um som juntos qualquer dia?', 'Viu que mudaram o algoritmo do Musicton? Tá todo mundo reclamando', 'Tô com um beat aqui que tem a tua cara', 'Tem algum som novo vindo aí?'],
      fofoca: ['Viu a treta de {a}? A cena tá pegando fogo kkk', 'Ficou sabendo que {a} tá fechando com selo grande?', '{a} lançou som novo, já ouviu?', 'Dizem que {a} e {b} não se falam mais. Será?'],
      conselho: ['Tá precisando de alguma coisa? Fala com a gente.', 'Não deixa a dívida crescer, viu? Juro come tudo.', 'Se apertar, volta pra casa um tempo. Sem vergonha nenhuma.'],
      show: ['Vi o vídeo do teu show! Que isso!!', 'Me falaram que teu show foi bom demais', 'O público cantando junto... arrepiei vendo'],
      flerte: ['Tava pensando em você agora... é estranho falar isso?', 'Sonhei com você. Não vou contar o que era kkk', 'Quando a gente vai sair só nós dois(duas)?', 'Você tava muito bonita(o) no último story 👀', 'Sei lá, deu vontade de falar contigo'],
      parabens: ['Que som, {p}! Orgulho!', 'Ouvi o lançamento 3x já 🔥', 'Tá pesado demais! Mandou bem.', 'Esse som vai longe, escuta o que eu tô falando.', 'Coloquei no repeat. Parabéns!'],
    },
    // como você responde a cada tipo de mensagem recebida
    reply: {
      oi: T(['Vivo(a) e no corre! E tu?', 'Salve! Tô bem, só correria. E aí?', 'Tô aqui! Foi mal o sumiço'], ['Que bom! Bora marcar algo logo', 'Saudade! Aparece', 'Correria é bom sinal kkk'], ['Tranquilo!', 'Boa!'], ['Ok.']),
      familia: T(['Tô sim, {f}! Domingo eu apareço', 'Tô me cuidando, prometo', 'Obrigado(a), {f}. Te amo'], ['Assim que eu gosto ❤', 'Vou fazer aquela comida então!', 'Te amo também. Se cuida.'], ['Tá bom.'], ['Vou cobrar, hein.']),
      irmao: T(['Kkkk relaxa que eu devolvo', 'Fala pra mãe que eu tô bem', 'Ingresso? Vai ter que pagar igual todo mundo kkk'], ['Kkkk folgado(a)', 'Te amo mas você é chato(a)', 'Fechou'], ['Tá.'], ['Tanto faz.']),
      amor: T(['Também tô ❤', 'Pensando em você também', 'Claro que vou lembrar, bobo(a) ❤'], ['❤❤', 'Vem logo então', 'Ai ai ❤'], ['❤'], ['Será?']),
      musica: T(['Valeu! Tô focado(a) no próximo', 'Bora sim, me manda uma ideia', 'Vi sim, é complicado...'], ['Fechou! Te mando essa semana', 'Isso aí, tamo junto', 'Demorou'], ['Beleza.'], ['Ok.']),
      fofoca: T(['Kkkk essa cena não tem paz', 'Tô fora dessa treta', 'Ainda não, vou ouvir'], ['Kkkk pipoca na mão', 'Melhor mesmo, deixa eles', 'Depois me fala o que achou'], ['Pois é.'], ['Ok.']),
      conselho: T(['Tô me virando, mas obrigado(a)', 'Vou organizar, prometo'], ['Qualquer coisa fala, viu?', 'Confio em você'], ['Tá bom.'], ['Sei.']),
      show: T(['Foi insano mesmo!', 'Valeu! No próximo você vai comigo'], ['Me avisa do próximo!', 'Tô dentro'], ['Massa.'], ['Ok.']),
      flerte: T(['Não é estranho não... eu também penso em você', 'Agora fiquei curioso(a) kkk conta!', 'Bora! Escolhe o dia'], ['❤ sabia que não era só eu', 'Kkkk talvez eu conte pessoalmente', 'Sábado? Só nós dois(duas)'], ['Kkk ❤'], ['Ok.']),
      parabens: T(['Valeu demais! Compartilha aí ❤', 'Obrigado(a)! Foi muito trabalho', 'Isso me dá gás pra continuar'], ['Já compartilhei!', 'Merece!', 'Tamo junto sempre'], ['De nada!'], ['Ok.']),
    },

    // ===================== convites de rolê =====================
    inviteNpc: {
      festa: ['{D} tem {e} lá {nv}. Bora colar?', 'Bora sair {d}? Vai ter {e} {nv}', 'Partiu {d}? {e}, {nv}. Dizem que vai lotar'],
      show: ['{D} tem show {nv}: {e}. Bora assistir?', 'Comprei ingresso pra {d}: {e}, {nv}. Vem comigo?'],
      festival: ['{e} é {d}! Bora? O line-up tá pesado', '{D} tem {e} {nv}. Não dá pra perder'],
      encontro: ['{D} tem {e} {nv}. Bom pra fazer contato, bora?'],
      batalha: ['{D} tem {e} {nv}. Bora se inscrever junto?', 'Vou batalhar {d} {nv} ({e}). Se inscreve também!'],
    },
    inviteMe: ['{D} vai rolar {e} {nv}. Bora comigo?', 'Tô indo {nv} {d}: {e}. Cola junto?', 'Bora {d}? {e}, lá {nv}'],
    acceptMe: ['Fechou! Tô dentro', 'Bora! Me espera lá', 'Partiu! Combinado'],
    acceptNpc: ['Isso! Te vejo lá', 'Fechou então 🔥', 'Boa! Vai ser daora'],
    declineMe: ['Essa não vou conseguir, foi mal', 'Vou ficar devendo essa', 'Essa semana tá corrida, mas na próxima eu vou'],
    declineNpc: { q: ['De boa, fica pra próxima', 'Tranquilo! Próxima você não escapa kkk'], n: ['Ok, beleza.'], f: ['Sempre uma desculpa...'] },
    yes: ['Bora! Te encontro lá', 'Tô dentro! 🔥', 'Fechou, me espera na entrada', 'Só se você pagar a primeira kkk brincadeira, bora', 'Opa, demorou!'],
    yesPerformer: ['Vou estar no palco! Cola que eu te coloco na lista', 'Vou tocar lá! Aparece no camarim depois'],
    no: ['Hoje não dá, tô no trampo até tarde', 'Tô sem grana esse mês, foi mal', 'Tenho compromisso com a família', 'Tô morto(a) de cansaço, fica pra próxima', 'Prova amanhã 😩 não posso', 'Não curto muito esse tipo de rolê', 'Já tenho outro rolê marcado'],
    noCold: ['Não.', 'Passo.', 'Não rola.'],
    noParent: ['Ah, eu não tenho mais idade pra isso kkk vai você e se cuida', 'Vai você, filho(a). Me manda foto!'],
    bolo: ['Te esperei e nada, hein', 'Fiquei lá igual bobo(a) te esperando', 'Valeu pelo bolo...'],
    juntos: ['Que noite! Bora repetir', 'Rolê foi daora demais, valeu por me chamar', 'Melhor rolê do mês'],

    // ===================== Socialgram =====================
    feed: {
      artista_dia: ['Mais um dia de estúdio. Paciência é tudo.', 'Café preto e caderno aberto. Bom dia, SP.', 'Metrô lotado e bloco de notas aberto. Clássico.', 'Tem dias que a rima não vem. Hoje é um deles.', 'Domingo é dia de família e silêncio.', 'Voltando pra casa às 4 da manhã com a cabeça cheia de ideia.', 'Se você tá começando: não para. Simples.', 'Esse boné tá comigo desde o primeiro show.', 'Treino de voz às 7h. Ninguém vê essa parte.'],
      artista_estudio: ['Sessão de hoje rendeu 3 faixas. Vem coisa.', 'Gravando umas vozes que eu tava guardando faz tempo 🎙️', 'O beat chegou e eu já sei que é single.', 'Mixando até o sol nascer.', 'Refazendo o refrão pela décima vez. Vai valer.'],
      artista_show: ['{D} tem show {nv}! Vem que vai ser histórico', 'Ingresso pra {d} {nv} quase esgotado. Corre!', '{D}: {e}. Te vejo na grade.'],
      artista_opiniao: ['Streaming paga pouco e todo mundo finge que tá tudo bem.', 'A batalha de rima é a melhor escola que existe.', 'Feat tem que ser por afinidade, não por número.', 'Tem artista que esquece de onde veio. Eu não.', 'O boom bap nunca morreu, só mudou de endereço.', 'Respeito quem faz drill, mesmo não sendo minha praia.', 'Casa de show que não paga cachê de abertura não merece público.'],
      artista_pergunta: ['Qual som meu vocês querem no próximo show?', 'Álbum ou single? Me ajudem a decidir.', 'Melhor batalha de SP: praça ou galpão?', 'Me indiquem um beatmaker novo aí nos comentários', 'Qual verso meu vocês sabem de cor?'],
      artista_tbt: ['TBT do primeiro show: 30 pessoas e muito coração.', 'Há uns anos eu rimava na praça. Hoje é outra história.', 'Esse caderno tem as primeiras letras. Vergonha e orgulho.'],
      pessoa: ['Segunda-feira deveria ser ilegal', 'Pastel de feira > qualquer restaurante', 'Busão quebrou no meio da avenida de novo 🙃', 'Primeiro dia no trampo novo. Deseja sorte aí', 'Alguém indica barbeiro bom na {z}?', 'Fim de semana de laje e churrasco 🔥', 'Chuva em SP = trânsito infinito', 'Formei!! Agora é só alegria (e boleto)', 'Saudade de quando a gente não tinha boleto', 'Quem vai {nv} {d}? Tem {e}', 'Pôr do sol da laje hoje tava absurdo', 'Alguém sabe se o metrô tá funcionando normal?', 'Acabei de ver um show de graça na praça. SP tem dessas'],
      familia: ['Almoço de domingo em família. Gratidão 🙏', 'Bom dia a todos. Deus abençoe nosso dia', 'Alguém viu meu guarda-chuva preto?', 'Orgulho dos meus filhos ❤', 'Promoção de carne no mercado do bairro, corre!', 'Bolo de fubá saindo do forno. Quem quer?'],
      fan: ['Ninguém fala de {a} e isso é crime', '{a} merecia estar no topo da parada', 'Escutando "{s}" pela décima vez hoje', 'Quem mais tá esperando o álbum de {a}?', 'A batalha de ontem na praça foi histórica', 'Playlist pra pegar trânsito: só rap nacional', 'Fui no show de {a} e saí outra pessoa', '{a} ao vivo é outra coisa. Recomendo demais'],
      enquete: ['ENQUETE: quem leva o prêmio de revelação esse ano? Comenta aí 👇', 'Melhor flow da nova geração: {a} ou {b}?', 'Qual o hino do ano até agora?', 'Feat dos sonhos: {a} com {b}. Concorda?'],
      ranking: ['TOP 3 da semana no Musicton SP: 1. "{s1}" 2. "{s2}" 3. "{s3}"', '{a} lidera os ouvintes mensais em SP. Merecido?'],
      meme: ['Eu: vou dormir cedo hoje. Também eu, 3h da manhã: escrevendo rima', 'Beatmaker quando você pede "só mais um ajuste" 💀', 'Quando o MC esquece a letra e manda "aí, faz barulho!"', 'O open mic começa às 20h. Começa de verdade às 23h40', 'Ninguém: ... Rapper paulista: "garoa"', 'Todo grupo de amigos tem aquele que "vai lançar o álbum ano que vem"'],
      loja: ['Coleção nova de bonés chegou na PicadilhaStore. Estoque limitado.', 'Frete grátis só hoje na PicadilhaStore 👟', 'Quarto Andar: kitnets e repúblicas na {z} com preço de quem tá começando.', 'MyCar: seminovos com parcela que cabe no bolso do artista independente.'],
      agenda: ['AGENDA: {d} tem {e} aqui {nv}. Entrada {pr}.', '{D} a casa abre às 22h: {e}. Lista amiga até meia-noite.'],
    },
    comments: {
      amigo: ['Tamo junto!', 'Orgulho!', 'Kkkkk real', 'Saudade!', 'Vou colar!', 'Isso aí 🔥', 'Verdade demais', 'Me marca na próxima'],
      geral: ['Pesado 🔥', 'Real', 'Kkkkkk', 'Verdade', 'Concordo', 'Discordo forte', 'Primeiro!', 'Quando volta pra ZL?', 'Isso aí', 'Ninguém liga kkk', 'Respeita!', 'Manda o link'],
    },
    nickA: ['quebrada', 'rima', 'grave', 'beat', 'laje', 'garoa', 'zl', 'zs', 'zn', 'zo', 'vinil', 'mic', 'flow', 'cypher', 'bonde', 'cria', 'trap', 'drill', 'boombap', 'sarau', 'viela', 'metro', 'fone', 'caderno'],
    nickB: ['.sp', '_011', '.oficial', 'zinho', '.raiz', '.leste', '_beats', '.fan', 'prod', '.real', '2027', '_', '.da.cena', 'dasquebrada', '.norte', '.sul'],
    pages: ['Memes do Rap SP', 'Cena Paulista', 'Rap na Veia', 'Hype SP', 'Underground Diário'],
  };
})(typeof window !== 'undefined' ? window : globalThis);
