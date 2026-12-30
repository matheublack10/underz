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
  // 'sua fala => reação | outra reação'
  const R = (l) => l.map((x) => { const [me, re] = x.split(' => '); return { me, re: re.split(' | ') }; });
  const N = (t, l, se) => ({ t, ops: R(l), se });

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
        T('O que você tá ouvindo esses dias?', ['Muito boom bap das antigas.', 'Tô viciado(a) num drill novo. Te mando o link', 'Samba no fim de semana, rap na semana. Equilíbrio kkk'], ['Um pouco de tudo.', 'O que toca na playlist.'], ['Nada demais.']),
        T('Descobri um podrão novo perto do metrô. Melhor da vida', ['Me leva lá AGORA', 'Se for melhor que o do seu Zé eu quero provar kkk', 'Fala o endereço que eu vou hoje'], ['Hmm, depois eu passo lá.'], ['Ok.']),
        T('Tô pensando em mudar de bairro. Conselho?', ['Mudar é bom, mas vê se é perto do metrô. Busão mata', 'Vem pra cá! Aluguel tá menos pior', 'Pensa bem, longe da família pesa às vezes'], ['Depende do preço, né.'], ['Faz o que quiser.']),
      ],
      zoeira: [
        T('O evento marca 20h, a gente chega 22h e ainda é cedo kkkk', ['Kkkkk e ainda ajuda a montar o som', 'Horário de rap é outro fuso kkk', 'Um dia eu cheguei na hora. Tava só o segurança kkkk'], ['Kkk verdade.', 'Sempre assim.'], ['Pois é.']),
        T('Todo mundo que eu conheço vai lançar álbum ano que vem kkkk', ['KKKKK desde 2015', 'Eu me senti atacado(a) kkkk', 'Ano que vem é o mês mais produtivo do rap kkk'], ['Kkkk real', 'Haha é isso.'], ['Uhum.']),
        T('Kkkkk viu aquele vídeo do cara caindo do skate? Lembrei de você', ['KKKKKKKK eu caí UMA vez e você nunca mais esqueceu', 'Mano(a) para kkkkkk', 'Isso é perseguição kkkkk'], ['Kkk vi', 'Haha'], ['Engraçadinho(a).', 'Sem graça.']),
        T('Você ainda tá devendo aquele lanche, hein 😂', ['Kkkk que memória seletiva, eu paguei o último!', 'Semana que vem eu pago, juro kkkk', 'Lanche? Que lanche? Não lembro de nada 🤐'], ['Kkk nem lembro disso'], ['Não te devo nada.']),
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
        T('Admiro teu corre, de verdade', ['Vindo de você eu acredito. Valeu ❤', 'Tem dia que eu preciso ouvir isso. Obrigado(a)', 'A admiração é dos dois lados'], ['Valeu, isso motiva.', 'Obrigado(a)!'], ['Hm, valeu.']),
        T('Passei só pra desejar uma semana boa', ['Que carinho ❤ boa semana pra você também', 'Precisava disso, a semana começou torta', 'Pra você também! Que venha leve'], ['Valeu! Pra você também.', 'Opa, boa semana!'], ['Valeu.']),
      ],
      musica: [
        T('Ouve esse beat que eu achei, é a sua cara.', ['Caraca, que beat! Dá pra fazer muita coisa nesse aí', 'Sample esperto. Quem produziu?', 'Ouvi três vezes já kkk'], ['Legal, vou ouvir.', 'Massa.'], ['Depois eu vejo.']),
        T('Tô escrevendo umas coisas novas, depois te mostro.', ['Mostra sim! Tô curioso(a)', 'Manda o rascunho, eu dou minha opinião sincera', 'Quando sair eu quero ser o(a) primeiro(a) a ouvir'], ['Manda aí.'], ['Ok.']),
        T('Qual o melhor disco de rap nacional na sua opinião?', ['Pergunta difícil! Mas os clássicos dos anos 90 são imbatíveis', 'O último que me fez chorar no busão. Esse é o critério.', 'Vou ser polêmico(a): o melhor ainda não saiu. Talvez seja o seu kkk'], ['Difícil escolher.'], ['Sei lá.']),
        T('A cena de open mic tá muito forte, né', ['Tá demais! Tem muita gente nova chegando com sangue no olho', 'Me chama na próxima, quero ver', 'Open mic é onde a verdade aparece'], ['Tá mesmo.'], ['Uhum.']),
        T('Você acha que eu devo lançar single ou já ir pro EP?', ['Single primeiro, testa o público. Depois vem com tudo', 'EP! Mostra que você tem repertório', 'Lança o que tiver mais pronto. Perfeito é inimigo do feito'], ['Single, acho.'], ['Tanto faz.']),
      ],
    },

    // ===================== flerte (q = rolou clima, n = desconversou, f = cortou) =====================
    // chamar para a sua casa
    casa: {
      me: ['Tá de bobeira? Cola aqui em casa', 'Vem pra cá hoje, tô em casa', 'Bora trocar ideia aqui em casa?'],
      sim: ['Tô indo. Vou levando um refri', 'Bora! Chego em meia hora', 'Já tava querendo sair de casa mesmo. Tô a caminho', 'Fechou, me espera'],
      nao: ['Hoje não consigo, tô atolado(a)', 'Putz, hoje não vai dar', 'Tô longe, fica pra próxima', 'Hoje eu vou ficar quieto(a) em casa'],
      frio: ['Tá de brincadeira, né?', 'Não.', 'Eu e você na mesma casa? Nem pensar.'],
      meMora: ['Fica aqui na sala comigo hoje?', 'Bora assistir alguma coisa aqui em casa?'],
      simMora: ['Bora! Faço a pipoca', 'Ô, que raridade. Tô indo pra sala'],
      naoMora: ['Hoje eu chego tarde', 'Tô exausto(a), vou dormir cedo'],
    },
    flerte: [
      { me: 'Não sei o que você fez, mas hoje não saí da minha cabeça', q: ['Ah é? 😏 Então somos dois(duas)', 'Para que eu fico sem graça... mas gostei de saber', 'Engraçado, eu tava pensando em você agora'], n: ['Kkkk que isso', 'Hm, e o que eu fiz?'], f: ['Kkk tá carente?', 'Melhor a gente ficar na amizade'] },
      { me: 'Esse sorriso teu devia ser proibido, sabia?', q: ['Para kkkk ❤ você que é', 'Só sorrio assim quando falo com você 😳', 'Vou sorrir mais então'], n: ['Kkk obrigado(a)'], f: ['Kkk tá bom, galanteador(a)', 'Hm... valeu.'] },
      { me: 'Bora tomar um açaí só nós dois(duas) qualquer dia?', q: ['Bora! Só nós dois(duas) mesmo? 😊', 'Achei que você nunca ia chamar', 'Fechou. Escolhe o dia'], n: ['Pode ser, vê aí', 'Quem sabe'], f: ['Chama a galera toda que fica melhor', 'Tô meio sem tempo...'] },
      { me: 'Escrevi uma rima e acho que ela é sobre você', q: ['Sério?? Quero ouvir. Agora.', 'Se for bonita eu vou ficar bobo(a) o dia inteiro', 'Que golpe baixo... e funcionou ❤'], n: ['Kkk é mesmo? Manda aí'], f: ['Kkk não começa', 'Usa pra outra pessoa, vai'] },
      { me: 'Fiquei te olhando no rolê e esqueci o que ia falar kkk', q: ['Eu percebi 😏 e gostei', 'Pensei que era coisa da minha cabeça!', 'Da próxima vez fala, que eu tava esperando'], n: ['Kkkk percebi nada'], f: ['Kkk estranho', 'Hm, tá.'] },
      { me: 'Se eu te chamar pra ver o pôr do sol da laje, você vai?', q: ['Vou. Leva o lanche que eu levo a playlist', 'Só se for só a gente ❤', 'Achei que você nunca ia perguntar'], n: ['Depende do dia kkk', 'Pode ser'], f: ['Laje tem muita gente, deixa quieto', 'Não sei, hein'] },
      { me: 'Você fica bonita(o) até de moletom velho, que injusto', q: ['Kkkkk para ❤ fiquei vermelha(o)', 'Você que tá falando assim do nada... gostei', 'Vou usar ele mais vezes então'], n: ['Kkk obrigado(a), eu acho'], f: ['Kkk o que você quer?', 'Tá estranho hoje, hein'] },
      { me: 'Confessa: você também sente esse clima entre a gente', q: ['Sinto. Faz tempo, na real', 'Achei que era só eu...', 'Sinto sim. E agora? 😳'], n: ['Kkk que clima, para', 'Sei lá... talvez'], f: ['Não, é só amizade mesmo', 'Acho que você entendeu errado'] },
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
        T('Tô no quarto escrevendo, {f}. Chama quando a comida sair', ['Chamo sim. Vai sair quentinha', 'Tá bom, artista. Daqui a pouco', 'Já tá quase. Vem lavando a mão kkk'], ['Tá bom.'], ['Vem ajudar em vez de esperar.']),
        T('Precisa de alguma coisa da rua, {f}?', ['Traz pão! E vai com cuidado', 'Só que você volte cedo ❤', 'Um leite, se passar no mercado'], ['Precisa não.', 'Traz pão.'], ['Agora não.']),
        T('Oi, {f}! Como tá tudo aí em casa?', ['Tudo bem, graças a Deus. E você, tá comendo direito?', 'Tudo certo. Saudade de você aqui no almoço.', 'Aqui tá tudo em ordem. Teu tio perguntou de você.'], ['Tudo bem.', 'Na luta de sempre.'], ['Agora você lembra da gente?', 'Tudo. E você, sumido(a)?']),
        T('Tô com saudade da sua comida, {f}', ['Domingo tem feijoada, vem!', 'Então aparece! Faço aquele bolo que você gosta.', 'Saudade é fácil, aparecer que é difícil né kkk'], ['Aparece aqui então.'], ['Então vem visitar.']),
        T('Como tá o trabalho, {f}?', ['Cansativo, mas Deus é bom. E a música?', 'Mesma coisa de sempre, mas tô bem. Obrigada(o) por perguntar.', 'Tão falando em corte lá... mas vai dar certo.'], ['Tá indo.'], ['Igual sempre.']),
        T('Lembra daquela viagem pra praia quando eu era criança?', ['Como esquecer! Você chorou porque a onda levou o chinelo kkk', 'Lembro! Bons tempos. Precisamos repetir', 'Aquele carro velho quase não subiu a serra kkk'], ['Lembro sim.'], ['Faz tempo.']),
      ],
      apoio: [
        T('Obrigado(a) por tudo que vocês fazem por mim, {f}', ['Ah... é pra isso que a família serve ❤', 'Me emocionou agora. Te amo.', 'Você merece tudo. Só se cuida.'], ['De nada.'], ['Mostra com atitude, então.']),
        T('Tá tudo bem com a saúde, {f}?', ['Tô bem! Fiz os exames e deu tudo certo.', 'Umas dores aqui e ali, mas nada demais. Obrigada(o) por perguntar ❤', 'Tô me cuidando, prometo.'], ['Tudo certo.'], ['Agora você se preocupa?']),
      ],
      musica: [
        T('Tô levando a música a sério, viu? Vai dar certo.', ['Eu sei que vai. Só não larga tudo de uma vez.', 'Tô orgulhosa(o). Mas juízo nesses lugares aí!', 'Desde pequeno(a) você cantava pela casa. Era sinal.'], ['Espero que sim.'], ['Música não paga conta.']),
        T('Quer que eu te mande meu som?', ['Manda! Vou mostrar pras vizinhas kkk', 'Quero! Mas sem palavrão, hein kkk', 'Claro, coloca no grupo da família!'], ['Manda.'], ['Pode mandar.']),
      ],
      zoeira: [
        T('{F}, vou colocar você no refrão do próximo som kkk', ['Só se eu ganhar cachê kkk', 'Eu canto melhor que você, cuidado kkk', 'Aí a família toda vai querer kkkk'], ['Kkk para com isso.'], ['Não inventa.']),
        T('{F}, já aprendeu a mandar figurinha? kkk', ['Aprendi e ninguém me segura kkk', 'Mandei cinquenta no grupo hoje kkk', 'Sua prima me ensinou, agora aguenta'], ['Kkk ainda não.'], ['Vai estudar.']),
        T('{F}, ainda manda áudio de 5 minutos? kkk', ['É que eu tenho muita coisa pra falar, ué kkk', 'Respeita os mais velhos kkkk', 'Vou mandar um de 10 agora só de raiva kkk'], ['Kkk'], ['Engraçadinho(a).']),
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
        T('Escrevi um verso pensando em você', ['Sério?? Quero ouvir agora!', 'Se for romântico demais eu vou ficar sem graça kkk ❤', 'Vai me fazer chorar, já tô vendo'], ['Manda.'], ['Hm.']),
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

    // quando cada assunto cabe (UZ.Media.vale); quem não está aqui serve para qualquer pessoa
    quando: {
      'E aí, sumido(a)! Como tão as coisas?': 'c1 sumiu', 'Bora se ver essa semana?': 'c2', 'Tô precisando desabafar, posso te ligar mais tarde?': 'c3', 'Lembrei de você hoje passando na frente da escola': 'antigo', 'Tá trampando onde agora?': 'trampo', 'Descobri um podrão novo perto do metrô. Melhor da vida': 'c1', 'Tô pensando em mudar de bairro. Conselho?': 'c1',
      'Kkkkk viu aquele vídeo do cara caindo do skate? Lembrei de você': 'c2', 'Você ainda tá devendo aquele lanche, hein 😂': 'c2', 'Te vi no story dançando, que isso hein kkkk': 'c1', 'Aposto que você não acorda antes do meio-dia amanhã': 'c1', 'Fiz uma rima zoando você, quer ouvir? kkk': 'c1', 'Seu corte de cabelo novo tá parecendo capacete kkkk': 'c2', 'Fala a verdade: você ainda escuta aquelas músicas de sofrência?': 'c2',
      'Tô contigo pro que precisar, viu?': 'c1', 'Orgulho de você, sério.': 'c2', 'Como você tá de verdade? Sem o "tudo bem" automático': 'c2', 'Se precisar de qualquer coisa, me chama. Qualquer hora.': 'c1', 'Ouve esse beat que eu achei, é a sua cara.': 'c1', 'Você acha que eu devo lançar single ou já ir pro EP?': 'c1',
      'Tô no quarto escrevendo, {f}. Chama quando a comida sair': 'mora', 'Precisa de alguma coisa da rua, {f}?': 'mora', 'Oi, {f}! Como tá tudo aí em casa?': 'longe', 'Tô com saudade da sua comida, {f}': 'longe', 'E aí, a mãe tá bem?': 'longe',
    },

    // ===================== contexto (o sistema decide quando cabe) =====================
    ctx: {
      meuLancamento: T('Já ouviu meu som novo, "{s}"?', ['Ouvi!! O refrão não sai da minha cabeça', 'Tô ouvindo agora. Que produção é essa?', 'Já mandei pra galera toda, tá pesado'], ['Ainda não, vou ouvir hoje.', 'Vou ouvir sim.'], ['Não tive tempo.', 'Ouvi. É... ok.']),
      meuLancamentoFraco: T('Já ouviu meu som novo, "{s}"?', ['Ouvi! Gostei da ideia... mas sinceramente, a mix podia estar melhor', 'Ouvi sim! Você já fez melhor, mas tem coisa boa ali', 'Curti a letra. O beat que não me pegou'], ['Ouvi. Legal.'], ['Ouvi. Não curti.']),
      lancamentoDele: T('Ouvi "{s}", ficou pesado demais!', ['Valeu demais! Deu um trabalho do caramba', 'Vindo de você isso significa muito. Tamo junto', 'Sério? Fiquei com medo dessa, valeu!'], ['Valeu!'], ['Hm, valeu.']),
      showRecente: T('Fiz show essa semana, ainda tô com a adrenalina lá em cima', ['Vi os stories! Parecia insano', 'Da próxima vez me avisa que eu vou!', 'Merecido demais'], ['Tá mesmo.'], ['Uhum.']),
      dividas: T('As coisas tão apertadas por aqui...', ['Se precisar, fala comigo. A gente dá um jeito.', 'Calma, isso passa. Quer companhia pra pensar numa saída?', 'Corta o que dá e não pega empréstimo com gente estranha, hein'], ['Complicado. Força.'], ['Eu avisei.']),
      batalhaVenceu: T('Ganhei a batalha!! 🏆', ['EU SABIA! Parabéns!!', 'Vi o vídeo! Aquela última rima foi covardia kkk', 'Campeão(ã)! Agora paga a rodada kkk'], ['Parabéns!'], ['Hm, parabéns.']),
    },

    // ===================== mensagens que os NPCs mandam =====================
    // cada mensagem tem as SUAS respostas: 'o que você diz => reação | outra reação'. Mensagem nova sem resposta não passa em tools/conversas.js
    // o terceiro campo diz quando ela cabe (UZ.Media.vale): longe, mora, som, show, post, sumiu, anonimo
    npc: {
      oi: [
        N('Fala, {p}! Tá vivo(a)?', ['Vivo(a) e no corre! => Correria é bom sinal kkk | Boa! Assim que eu gosto', 'Quase. Semana puxada demais => Então descansa um pouco, sério | Força aí, uma hora alivia', 'Tô aqui! Foi mal o sumiço => Tá perdoado(a), mas aparece | De boa, a gente sabe como é'], 'sumiu'),
        N('Salve! Saudade de trocar ideia.', ['Saudade também! Bora marcar algo => Bora! Me chama que eu vou | Fechou, só dizer o dia', 'Tô devendo essa, eu sei => Tá mesmo kkk mas eu espero | Sem pressa, tamo junto', 'Me conta as novidades => Tudo na mesma por aqui, só trampo e cansaço kkk | Pessoalmente eu conto, é história longa kkk'], 'sumiu'),
        N('E aí, como tá a vida de artista?', ['Corrida, mas não troco por nada => É isso! Dá pra ver que você tá feliz | Aí sim, quem ama não reclama', 'Mais boleto que aplauso kkk => Kkkk todo mundo passa por isso | Os aplausos vêm, calma', 'Um dia de cada vez => Tá certo, sem atropelar | Boa, pé no chão']),
        N('Sumiu, hein! Tá tudo bem?', ['Tá sim! Só a correria => Que bom, fiquei preocupado(a) | Ufa. Dá sinal de vida mais vezes', 'Mais ou menos, tô meio cansado(a) => Se quiser conversar, tô por aqui | Se cuida, tá? Descansa', 'Foi mal, me perdi nos dias => Acontece! O importante é que você tá bem | Kkk normal, relaxa'], 'sumiu'),
        N('Passei na frente da tua casa hoje e lembrei de você', ['Devia ter tocado a campainha! => Da próxima eu toco então | Fiquei com vergonha de atrapalhar kkk', 'Que da hora, me chama quando passar de novo => Fechou! | Pode deixar', 'Kkk tá me vigiando agora => Kkkk para, foi coincidência | Descobriu meu segredo kkk'], 'longe'),
        N('Ô {pn}, bom dia! Bora tomar um café essa semana?', ['Bora! Me chama que eu vou => Fechou! Conheço uma padaria boa | Boa, já tô com fome', 'Essa semana tá puxada, pode ser na outra => De boa, sem pressa | Pode ser, eu te cobro', 'Só se tiver pão na chapa => Isso nem se discute kkk | Com requeijão ainda']),
        N('Vi um grafite novo no muro da estação e lembrei de você', ['Manda foto! => Amanhã eu passo lá e tiro | Fechou, vou tirar uma boa', 'Essa cidade é uma galeria => É mesmo. De graça e a céu aberto | Verdade, e muda toda semana', 'Se tiver rima no muro fui eu kkk => Kkkk sabia! | Então assina da próxima vez']),
      ],
      familia: [
        N('Filho(a), tá se alimentando direito?', ['Tô sim, {f}. Arroz, feijão e tudo => Assim que eu gosto ❤ | Que bom. Não vive de lanche, hein', 'Mais ou menos... muito salgado de rua => Ai, meu Deus. Come uma fruta pelo menos | Vou fazer uma marmita pra você, viu', 'Tô com saudade da sua comida => Então vem comer com a gente! | Vou fazer aquela que você gosta']),
        N('Filho(a), boa sorte nessa da música. Mas não esquece de se alimentar, hein. ❤', ['Pode deixar, {f}. Te amo => Te amo também. Vai dar certo ❤ | Vai com Deus', 'Obrigado(a) por acreditar em mim => Sempre, filho(a) | A gente briga, mas a gente torce', 'Só se tiver comida sua kkk => Isso nunca falta kkk | Tem sempre um prato te esperando'], 'nunca'),
        N('Passa aqui domingo, vai ter almoço.', ['Vou sim, {f}. Guarda meu prato => Tá guardado! Vem com fome | Oba! Vou fazer a sobremesa', 'Vou tentar, tô cheio(a) de coisa => Tenta com carinho, viu | Tá bom. Se não der, me avisa', 'O que vai ter de bom? => Frango assado e maionese, do jeito que você gosta | Surpresa! Vem que você descobre'], 'longe'),
        N('Tô rezando por você e pela sua música.', ['Obrigado(a), {f}. Isso me dá força => Deus é bom, filho(a) | Conta sempre comigo ❤', 'Reza pelo refrão também kkk => Kkkk rezo pra tudo, até pro refrão | Deixa comigo, já tá na lista', 'Te amo => Te amo também. Se cuida | Também te amo ❤']),
        N('Vi seu post. Juízo, hein!', ['Foi só brincadeira, {f} => Eu sei, mas tem gente que não entende | Tá bom. Só toma cuidado', 'Pode deixar, tô me cuidando => Que bom. Confio em você | Assim eu durmo em paz', 'Você viu meu post, que chique => Eu vejo todos, viu kkk | Tô moderna(o) agora kkk'], 'post'),
        N('Sua tia perguntou quando você vai cantar no aniversário dela kkk', ['Fala que eu canto o parabéns kkk => Kkkk ela vai cobrar, hein | Vou falar! Ela vai amar', 'Meu cachê é um pedaço de bolo => Bolo tem de sobra kkk | Fechado, vou avisar ela', 'Ih, tô fora dessa kkk => Kkk covarde. Eu invento uma desculpa | Ela vai ficar de bico, mas passa']),
        N('Choveu muito aí? Aqui alagou a rua de novo.', ['Aqui só garoou. Vocês tão bem? => Tamo bem sim, foi só o susto | A água já baixou, graças a Deus', 'Choveu forte também. Cuidado aí => Tô cuidando. Não sai na chuva, viu | Pode deixar. Se cuida também', 'De novo essa rua! Precisa de ajuda? => Precisa não, os vizinhos já ajudaram | Já limpamos tudo. Que bom que perguntou'], 'longe'),
        N('Levou casaco? Vai esfriar à noite.', ['Levei sim, {f} => Muito bem ❤ | Milagre! Tô orgulhosa(o) kkk', 'Esqueci, mas eu me viro => Teimoso(a)... pega um emprestado | Depois fica gripado(a) e perde a voz, hein', 'Já sou grande e você ainda pergunta kkk => Vou perguntar até você ter 80 kkk | Mãe e pai é assim mesmo, aceita']),
      ],
      mora: [
        N('Vai jantar em casa hoje? Tô fazendo comida', ['Vou! Guarda pra mim => Tá no fogão, é só esquentar | Guardo sim. Lava a louça depois, hein', 'Hoje não, vou chegar tarde => Tá bom. Me avisa quando tiver voltando | Leva a chave então', 'O que tem de bom? => Arroz, feijão e bife. O clássico | O que tem na geladeira, ué kkk'], 'mora'),
        N('Você deixou a luz do quarto acesa de novo', ['Foi mal, já aprendi => Aprendeu nada kkk mas tudo bem | Tá bom. A conta vem, hein', 'Era pra espantar fantasma => Fantasma vai ser a conta de luz | Engraçadinho(a) kkk', 'Pago a conta de luz esse mês => Olha só! Vou cobrar | Agora falou minha língua kkk'], 'mora'),
      ],
      irmao: [
        N('A mãe tá perguntando de você', ['Fala que eu tô bem => Falei. Ela quer ouvir de você kkk | Tá, mas liga pra ela', 'Vou ligar pra ela hoje => Boa, ela vai adorar | Liga mesmo, hein', 'O que eu fiz dessa vez? kkk => Nada, milagre kkk | Só saudade mesmo'], 'longe'),
        N('Me arruma ingresso pro teu próximo show?', ['Família entra na lista => AÍ SIM! Vou levar a galera | Por isso você é meu parente favorito', 'Vai ter que pagar igual todo mundo kkk => Que absurdo! Vou contar pra mãe kkk | Mercenário(a) kkk', 'Se me ajudar a carregar equipamento => Fechado, eu carrego | Hmm, vou pensar kkk']),
        N('Devolve meu carregador kkk', ['Kkkk relaxa que eu devolvo => Você falou isso mês passado kkk | Vou acreditar dessa vez', 'Que carregador? => O que tá na sua mão agora kkk | Cara de pau kkkk', 'Agora ele é meu, aceita => Vou aí buscar hein kkk | Então vou ficar com seu fone']),
        N('Mostrei teu som pra galera do trampo, todo mundo curtiu', ['Sério! Agradece a galera por mim => Já agradeci. Querem o próximo | Falo sim! Viraram fãs', 'Já é minha assessoria kkk => Kkk quero meu salário | Dez por cento e a gente fecha', 'Qual som você mostrou? => O último. Tocou umas três vezes | Todos! Virou a trilha do almoço'], 'som'),
      ],
      amor: [
        N('Tô com saudade ❤', ['Também tô ❤ => Então vem logo | Aiai ❤', 'Logo a gente se vê => Vou contar os minutos | Tô esperando ❤', 'Mais que ontem => Todo dia aumenta ❤ | Exagerado(a)... mas eu gostei']),
        N('Pensando em você.', ['E eu em você ❤ => A gente é brega demais kkk ❤ | Ganhei o dia', 'Coisa boa, espero => Só coisa boa ❤ | Sempre', 'Me conta o que você tava pensando => Conto pessoalmente 👀 | No seu sorriso, só isso']),
        N('Você vai lembrar de mim quando ficar famoso(a)? 😅', ['Claro que vou, bobo(a) ❤ => Tá bom, vou guardar esse print | Acho bom kkk ❤', 'Você vai tá do meu lado => Aí você me ganhou ❤ | Na primeira fila então', 'Quem é você mesmo? kkk => PALHAÇO(A) kkkk | Já começou, tá vendo kkk'], 'anonimo'),
        N('Chegou bem em casa?', ['Cheguei sim ❤ => Que bom. Agora eu durmo em paz | Ufa. Descansa ❤', 'Cheguei e já tô com saudade => Eu também, nem faz graça | Então volta kkk ❤', 'Cheguei, foi mal não avisar => Me avisa da próxima, fico preocupado(a) | Tudo bem, o importante é que chegou']),
        N('Sonhei com você hoje', ['Me conta esse sonho => A gente tava na praia, sem celular e sem boleto | Era a gente dançando no meio da rua kkk', 'Sonho bom, espero => Ótimo. Não queria acordar | O melhor da semana ❤', 'Eu apareço até dormindo kkk => Kkk convencido(a) ❤ | E não paga aluguel']),
        N('Comprei aquele doce que você gosta. Vem buscar ❤', ['Tô indo agora => Corre que eu tô de olho nele kkk | Tô te esperando ❤', 'Você é perfeito(a) => Eu sei kkk ❤ | Só mimo pra quem merece', 'Guarda um pedaço que hoje não consigo => Guardo, mas não prometo o tamanho kkk | Guardo sim ❤']),
      ],
      musica: [
        N('Ouvi seu último som, tá evoluindo.', ['Valeu! Tô focado(a) no próximo => Isso aí, não para | Já quero ouvir', 'O que você mudaria nele? => Deixaria a voz mais na frente. O resto tá lindo | Encurtava a intro. Só isso', 'Vindo de você isso pesa => É merecido | Falo porque é verdade'], 'som'),
        N('Bora fazer um som juntos qualquer dia?', ['Bora! Me manda uma ideia => Fechou! Tenho uns rascunhos aqui | Demorou, vou separar umas coisas', 'Quero sim, mas depois do que eu tô fazendo agora => De boa, termina o seu primeiro | Tranquilo, me chama quando der', 'Só se for coisa pesada => Comigo não tem som leve kkk | É a única que eu sei fazer']),
        N('Viu que mudaram o algoritmo do Musicton? Tá todo mundo reclamando', ['Vi sim, é complicado... => Pois é. Quem é pequeno sente mais | A gente se adapta, sempre foi assim', 'Nem ligo, faço música pra gente => Boa! É a cabeça certa | Queria ter essa paz kkk', 'Vou apostar mais em show então => Faz sentido, palco ninguém tira | É onde o dinheiro tá mesmo']),
        N('Tô com um beat aqui que tem a tua cara', ['Manda que eu escuto agora => Vou procurar o arquivo e te mando | Segura que vem aí', 'Já tô escrevendo sem ouvir kkk => Kkkk calma, ouve primeiro | Essa confiança é bonita kkk', 'Guarda pra mim, tô terminando umas coisas => Guardo, mas não demora | Tá reservado']),
        N('Tem algum som novo vindo aí?', ['Tem! Tô lapidando ainda => Já tô ansioso(a) | Lapida sem pressa', 'Por enquanto só ideia no caderno => Ideia já é meio caminho | É assim que começa', 'Segredo kkk => Kkkk então tem! | Tá bom, eu espero']),
        N('Salve, {p}! Tenho uns beats aqui. Quando começar um som, me chama que eu faço de graça (no meu tempo, né kkk).', ['Você é fera, vou te chamar sim => Tamo junto! Só chamar | Bora fazer barulho', 'De graça é meu gênero favorito kkk => Kkkk aproveita enquanto dura | Depois do primeiro hit eu cobro kkk', 'Valeu demais, isso ajuda muito => É pra isso que serve amigo | Tamo junto desde sempre'], 'nunca'),
      ],
      fofoca: [
        N('Viu a treta de {a}? A cena tá pegando fogo kkk', ['Kkkk essa cena não tem paz => Pipoca na mão aqui kkk | Toda semana é uma', 'Tô fora dessa treta => Melhor mesmo, deixa eles | Sábia decisão', 'Não vi, o que rolou? => Indireta pra todo lado, ninguém sabe quem começou | Longa história. Resumo: ego']),
        N('Ficou sabendo que {a} tá fechando com selo grande?', ['Se for verdade, merece => Também acho, ralou muito | É, o corre foi longo', 'Cuidado com contrato grande => Verdade, tem que ler até a vírgula | Já vi muita gente se enrolar', 'Tão falando isso há meses kkk => Kkkk também, até eu desconfio | Um dia acertam']),
        N('Ouviu o som novo de {a}?', ['Ainda não, vou ouvir => Depois me fala o que achou | Ouve de fone, faz diferença', 'Ouvi, curti a ideia => Também! O refrão pega | O beat é o melhor pra mim', 'Não é muito minha praia => Justo, gosto é gosto | Kkk sinceridade']),
        N('Dizem que {a} e {b} não se falam mais. Será?', ['Esse povo inventa muito => Pode ser, eu só repasso kkk | Verdade, metade é boato', 'Não duvido, já rolava um climão => Eu também tinha notado | Pois é, dava pra sentir', 'Prefiro nem me meter => Tá certo(a) | Faz bem, sobra pra todo mundo']),
      ],
      conselho: [
        N('Tá precisando de alguma coisa? Fala com a gente.', ['Tô me virando, mas obrigado(a) => Qualquer coisa fala, viu | Tá bom. A porta tá aberta', 'Tá apertado, vou ser sincero(a) => Valeu por falar. A gente dá um jeito | Não fica com vergonha de pedir ajuda', 'Só de perguntar já ajuda => Sempre, filho(a) ❤ | É pra isso que a gente tá aqui']),
        N('Não deixa a dívida crescer, viu? Juro come tudo.', ['Vou organizar, prometo => Confio em você | Faz uma listinha, ajuda muito', 'Já tô cortando gasto => Isso! Um passo de cada vez | Muito bem', 'Eu sei... não tá fácil => Eu sei, filho(a). Vai passar | Já passei por isso. Tem saída']),
        N('Se apertar, volta pra casa um tempo. Sem vergonha nenhuma.', ['Obrigado(a), {f}. Bom saber => Seu quarto continua aqui | Aqui sempre tem lugar', 'Quero tentar mais um pouco sozinho(a) => Tá bom. Orgulho de você | Entendo. Mas fica o convite', 'Vou pensar com carinho => Pensa sim, sem pressa | Tá bom, filho(a)'], 'longe'),
      ],
      show: [
        N('Vi o vídeo do teu show! Que isso!!', ['Foi insano mesmo! => Deu pra sentir daqui | Você nasceu pra isso', 'No próximo você vai comigo => Tô dentro! | Já tô escolhendo a roupa', 'Fala a verdade, desafinei muito kkk => Kkkk um pouquinho, ninguém notou | Nada! Tava lindo']),
        N('Me falaram que teu show foi bom demais', ['Quem falou tem bom gosto kkk => Kkkk tem mesmo | Humildade em pessoa kkk', 'A energia do público ajudou muito => Isso não se compra | Público bom é tudo', 'Faltou você lá => No próximo eu vou, prometo | Doeu essa kkk vou no próximo']),
        N('O público cantando junto... arrepiei vendo', ['Eu quase chorei no palco => Eu choraria kkk | Momento pra guardar', 'É por isso que eu faço música => E dá pra ver | Não para nunca', 'Ainda não caiu a ficha => Aproveita, você merece | Vai cair no próximo kkk']),
      ],
      flerte: [
        N('Tava pensando em você agora... é estranho falar isso?', ['Não é estranho. Eu também penso em você => ❤ sabia que não era só eu | Agora eu fiquei sem graça', 'Estranho é você ter demorado pra falar => Kkkk nervosismo, ué | Tava juntando coragem', 'Um pouquinho, mas gostei kkk => Kkk então vou falar mais | Ufa, por um segundo eu gelei']),
        N('Sonhei com você. Não vou contar o que era kkk', ['Agora fiquei curioso(a), conta! => Kkkk talvez eu conte pessoalmente | Nem pensar 😳', 'Pela risada já imagino => Imagina nada kkkk | Para, que vergonha', 'Então me conta com calma outro dia => Combinado 😏 | Se você merecer kkk']),
        N('Quando a gente vai sair só nós dois(duas)?', ['Bora! Me chama que eu vou => Vou cobrar, hein ❤ | Já tô pensando no lugar', 'Achei que você nunca ia perguntar => Kkkk demorei, né | Eu tava com medo da resposta', 'Assim que minha agenda deixar => Eu espero... mas não muito kkk | Tá bom, artista ocupado(a)']),
        N('Você tava muito bonita(o) no último story 👀', ['Só no último kkk => Em todos, convencido(a) | Kkkk não força', 'Fiz pensando em você ver => Para que eu acredito ❤ | Funcionou, viu', 'Obrigado(a), você também não é nada mal => Olha só, um elogio! ❤ | Vou guardar essa']),
        N('Sei lá, deu vontade de falar contigo', ['Que bom que falou ❤ => Então vou falar mais vezes | Também achei', 'Tava querendo falar com você também => Sério? Agora eu ganhei o dia | A gente tá em sintonia', 'Pode falar sempre => Cuidado com o que promete kkk | Anotado ❤']),
      ],
      parabens: [
        N('Que som, {p}! Orgulho!', ['Valeu demais! => Merece! | Tamo junto sempre', 'Compartilha aí pra fortalecer ❤ => Já compartilhei! | Vai pro grupo inteiro', 'Foi muito trabalho => E valeu cada minuto | Dá pra ouvir o cuidado']),
        N('Ouvi o lançamento 3x já 🔥', ['Só três kkk => Kkkk calma, o dia não acabou | Vou pra quarta agora', 'Isso me dá gás pra continuar => Então continua, tem público | Continua que eu ouço', 'Qual parte você mais curtiu? => O refrão, sem dúvida | A segunda estrofe me pegou']),
        N('Tá pesado demais! Mandou bem.', ['Valeu! Dei tudo nesse => E deu pra sentir | Mostrou serviço', 'O próximo vem melhor ainda => Já quero | Duvido... brincadeira, confio kkk', 'Obrigado(a) por ouvir => Sempre! | Tô sempre de olho']),
        N('Esse som vai longe, escuta o que eu tô falando.', ['Tomara! Me ajuda a espalhar => Já tô espalhando | Conta comigo', 'Que a sua boca seja ouvida => Vai ser kkk | Amém', 'Se for, você tá no clipe do próximo => Vou cobrar kkk | Já vou ensaiar']),
        N('Coloquei no repeat. Parabéns!', ['Obrigado(a)! Significa muito => Merece demais | De coração', 'Cuidado pra não enjoar kkk => Impossível kkk | Até agora, zero chance', 'Manda pra galera também => Mandando! | Já foi pros amigos todos']),
      ],
      // acontecimentos: quem manda é o sistema, na hora certa
      ciume: [N('Precisava mesmo postar aquela foto?', ['É só trabalho, juro => Tá... mas avisa antes, pelo menos | Hm. Vou tentar entender', 'Foi mal, não pensei em como você ia se sentir => Valeu por falar isso ❤ | Tá bom. Já passou', 'É minha imagem, faz parte da carreira => Eu sei. Só não é fácil ver | Entendo, mas me incomodou'])],
      flagra: [
        N('Quem é essa pessoa que você tá de papinho?', ['Você tem razão, passei do ponto => Passou mesmo. Não faz de novo | Pelo menos você admite', 'É só amizade => Amizade não fala daquele jeito | Hm. Não me convenceu']),
        N('Vi a conversa. Sério mesmo?', ['Desculpa. Não vai se repetir => Espero que não | Preciso de um tempo pra digerir', 'Posso explicar => Explica pessoalmente, por mensagem não | Tô ouvindo... mas tô chateado(a)']),
        N('Achei que a gente tinha algo sério...', ['A gente tem. Eu errei => Então mostra | Doeu, viu', 'Não significou nada => Pra mim significou | Pior ainda, então'])],
      desmarcou: [N('Ah, desmarcou? Beleza então...', ['Foi mal, apareceu um imprevisto => Tá, acontece. Avisa antes na próxima | Entendi. Fica pra outra', 'Desculpa, vou compensar => Vou cobrar, hein | Tá bom, tá perdoado(a)'])],
      bolo: [
        N('Te esperei e nada, hein', ['Desculpa, vacilei feio => Vacilou mesmo. Mas passa | Tá. Me avisa da próxima', 'Tive um problema e não consegui avisar => Custava uma mensagem... | Tá tudo bem agora, pelo menos']),
        N('Fiquei lá igual bobo(a) te esperando', ['Poxa, me perdoa. Fico te devendo => Tá devendo mesmo | Vou lembrar disso', 'Me enrolei com o horário, foi mal => Acontece... mas chateia | Compra um relógio kkk']),
        N('Valeu pelo bolo...', ['Mereci essa. Desculpa => Mereceu kkk tá, passou | Só não vira costume', 'Não foi por mal, juro => Eu sei. Mas fiquei chateado(a) | Tá, vou acreditar'])],
      juntos: [
        N('Que noite! Bora repetir', ['Bora! Foi bom demais => Só marcar | Já tô pronto(a)', 'Deixa eu dormir uns dois dias antes kkk => Kkkk tô destruído(a) também | Justo kkk']),
        N('Rolê foi daora demais, valeu por me chamar', ['Você que fez o rolê ser bom => Que isso, tamo junto | Para que eu acredito kkk', 'Na próxima eu chamo de novo => Pode chamar! | Tô dentro já']),
        N('Melhor rolê do mês', ['Do mês não, do ano => Kkkk verdade! | Assino embaixo', 'Também achei => Então tem que ter outro | Fechou, vamos repetir'])],
      briga: [
        N('Briga? Sério? Você podia ter se machucado feio.', ['Eu sei. Perdi a cabeça => Promete que não faz de novo | Fico com o coração na mão, viu', 'Tô bem, não foi nada demais => Dessa vez. E na próxima | Mesmo assim, me assustou'], 'nunca'),
        N('Vi um vídeo seu brigando. Não te criei pra isso.', ['Desculpa, {f}. Tô com vergonha => Todo mundo erra. Só não repete | Tá. Vem cá que a gente conversa', 'Eu só me defendi, {f} => Então se afasta dessa gente | Mesmo assim. Cuidado, pelo amor de Deus'], 'nunca')],
      feat: [
        N('Beat de "{t}" pronto. Ficou pesado 🔥', ['Você é brabo(a)! Vou ouvir agora => Ouve no fone! | Depois me fala', 'Já vou escrever em cima => Capricha! | Quero ouvir pronto', 'Valeu pela rapidez => Tamo junto | Com você eu acelero'], 'nunca'),
        N('Fechou o feat, mas o pix não caiu. Deixa pra próxima.', ['Foi mal, me enrolei com a grana => Acontece. Quando der, me chama | Tranquilo, sem mágoa', 'Vou me organizar e te chamo de novo => Beleza, fico no aguardo | Pode chamar'], 'nunca'),
        N('Bora! Manda o beat que eu escrevo.', ['Fechou! Capricha => Sempre | Vai vir pesado', 'Honra ter você nesse som => A honra é minha | Tamo junto'], 'nunca'),
        N('Fechado. Vai ser pesado.', ['Já tô ansioso(a) pra ouvir => Logo chega | Aguarda', 'Valeu por topar => Curti a ideia, por isso topei | Tamo junto'], 'nunca'),
        N('Tô dentro. Semana que vem mando meu verso.', ['Boa! Fico no aguardo => Pode esperar que vem bom | Beleza!', 'Sem pressa, quero o melhor verso => Vai ter | Essa é a ideia'], 'nunca'),
        N('Agora não vai rolar, tô focado(a) no meu projeto.', ['Tranquilo, boa sorte no projeto => Valeu pela compreensão | Obrigado(a)! Quem sabe depois', 'Fica o convite pra outra hora => Combinado | Vou lembrar'], 'nunca'),
        N('Não é a minha vibe, mas boa sorte!', ['De boa, valeu pela sinceridade => É isso, sem mágoa | Sucesso aí', 'Ainda vou te convencer kkk => Kkk gostei da confiança | Vamos ver'], 'nunca'),
        N('Tô sem agenda, desculpa.', ['Tranquilo, fica pra próxima => Fica sim | Valeu por entender', 'Quando abrir espaço me avisa => Aviso | Pode deixar'], 'nunca')],
    },
    // mensagem antiga que não está mais no banco: resposta que serve para qualquer uma
    geral: R(['Vi agora sua mensagem, foi mal a demora => De boa! | Sem problema', 'Valeu por lembrar de mim => Sempre | Tamo junto']),
    // quando a pessoa termina a fala com uma pergunta, a conversa continua no mesmo dia
    segue: {
      'Opa!! Corrido, mas de boa. E o teu corre, como tá?': R(['Andando! Devagar, mas andando => É assim que chega | Boa, não para', 'Tá puxado, vou ser sincero(a) => Força. Precisando, chama | Uma hora alivia']),
      'Sumido(a) é você kkkk tô bem, e tu?': R(['Tô bem também! Só correria => Então tá valendo | Que bom', 'Kkkk culpado(a). Tô bem => Tá perdoado(a) kkk | Kkk tamo junto']),
      'Tudo certo sim, e aí?': R(['Tudo certo também => Boa! | Que bom', 'Na correria da música => Imagino. Boa sorte aí | Vai dar certo']),
      'De boa. E você?': R(['De boa também => Massa | Boa', 'Cansado(a), mas feliz => Isso que importa | Descansa um pouco']),
      'Vi não, tava no trampo. Ganhou?': R(['Ganhou! No sufoco => Aí sim! Perdi um jogão | Vou ver os melhores momentos', 'Perdeu... nem vê => Kkkk me poupou o sofrimento | Ainda bem que eu tava trampando']),
      'Tô fazendo uns freela. E tu, só na música?': R(['Só na música, na coragem => Respeito. Tem que ter peito | Vai dar certo', 'Música e uns bicos => É o jeito, até engrenar | Todo mundo começa assim']),
      'Pode ligar, tô aqui. Aconteceu alguma coisa?': R(['Nada grave, só cabeça cheia => Então desabafa, tô ouvindo | Me liga à noite com calma', 'Conto na ligação, melhor => Tá bom. Tô esperando | Sem pressa, tô aqui']),
      'Tô numa fase meio estranha. Depois a gente conversa com calma?': R(['Claro. Quando você quiser => Obrigado(a), de verdade ❤ | Isso já ajuda muito', 'Tô aqui, sem pressa => Você é demais | Valeu por entender']),
      'Sample esperto. Quem produziu?': R(['Um produtor novo, achei na internet => Fica de olho nele então | Tem futuro', 'Ainda tô descobrindo kkk => Kkkk descobre e me conta | Investiga isso aí']),
      'Tudo bem, graças a Deus. E você, tá comendo direito?': R(['Tô sim, pode ficar tranquila(o) => Que bom ❤ | Acho bom, hein', 'Do jeito que dá kkk => Ai ai... come direito, vai | Vou mandar marmita']),
      'Tudo. E você, sumido(a)?': R(['Na correria, desculpa o sumiço => Tá bom. Aparece mais | Só não esquece da gente', 'Tô bem. Senti falta de vocês => A gente também sente | Então aparece']),
      'Agora você lembra da gente?': R(['Eu sempre lembro. Desculpa o sumiço => Tá... aparece mais | Vou acreditar', 'Mereci. Vou aparecer mais => Quero ver | Tá bom, vou esperar']),
      'Cansativo, mas Deus é bom. E a música?': R(['Crescendo aos poucos => Que alegria ouvir isso | Aos poucos chega longe', 'Difícil, mas não desisto => Você sempre foi teimoso(a), ainda bem | Orgulho dessa garra']),
      'Agora você se preocupa?': R(['Sempre me preocupei, só sou ruim de falar => Tá. Valeu por perguntar | Então fala mais vezes', 'Desculpa. Quero saber de verdade => Tô bem, foi só um susto | Tô me cuidando']),
      'Tô ouvindo agora. Que produção é essa?': R(['Gostou! Deu um trabalhão => Dá pra ouvir cada detalhe | Valeu a pena, tá lindo', 'Feita na madrugada, com café => Café dos bons então kkk | A madrugada rende']),
      'Calma, isso passa. Quer companhia pra pensar numa saída?': R(['Quero sim, obrigado(a) => Fechou. Duas cabeças pensam melhor | Tamo junto nessa', 'Vou tentar sozinho(a) primeiro => Tá bom, mas não some | Qualquer coisa chama']),
      'Hm, e o que eu fiz?': R(['Existiu, já foi o bastante => Kkkk que cantada foi essa | Tá, essa foi boa kkk', 'Nada, deixa pra lá kkk => Kkkk agora fiquei curioso(a) | Covarde kkk']),
      'Kkk tá carente?': R(['Um pouco, confesso kkk => Kkk pelo menos é sincero(a) | Passa, relaxa', 'Kkkk esquece que eu falei => Já esqueci kkk | Tá esquecido']),
      'Kkk o que você quer?': R(['Nada, foi só um elogio => Hm, tá bom. Valeu | Kkk tá, vou aceitar', 'Um lanche kkk => Kkkk sabia! | Vai trabalhar kkk']),
      'Que moletom? kkkk': R(['O que tá em você agora kkk => Esse aqui é meu desde sempre ❤ | Fui pego(a) kkkk', 'Fica com ele, fica melhor em você => Ganhei ❤ | Por isso que eu te amo']),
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
    // [texto, quando cabe]
    no: [['{D} não dá, tenho trampo até tarde'], ['Tô sem grana esse mês, foi mal', 'comum pago'], ['{D} eu tenho compromisso com a família'], ['Tô morto(a) de cansaço, fica pra próxima', 'hoje'], ['Semana de prova 😩 não posso', 'estuda'], ['Não curto muito esse tipo de rolê'], ['Já tenho outra coisa marcada pra {d}'], ['{D} eu tenho gravação, não consigo', 'artista']],
    noCold: ['Não.', 'Passo.', 'Não rola.'],
    noParent: ['Ah, eu não tenho mais idade pra isso kkk vai você e se cuida', 'Vai você, filho(a). Me manda foto!'],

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
