/* UNDERZ — Banco de versos originais para as BATALHAS DE RIMA.
 * Tudo é escrito em DUPLAS "abertura | fechamento": as duas linhas falam da mesma coisa e a última palavra
 * de uma rima com a última da outra. UZ.Rima.chave() mede a rima pelo som (da vogal tônica até o fim);
 * tools/rimas.js confere o banco inteiro e falha se alguma dupla não rimar ou esquecer a palavra da plateia.
 * Evite gênero ao falar do adversário ou de si: os dois lados podem ser homem ou mulher.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};

  // ---------- rima pelo som ----------
  const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  UZ.Rima = {
    ultima(t) { const m = t.match(/([\p{L}-]+)[^\p{L}]*$/u); return m ? m[1].toLowerCase() : ''; },
    /** da vogal tônica até o fim: "portão" → ão, "jornada" → ada, "frente" → ente */
    chave(t) {
      const w = UZ.Rima.ultima(t).split('-').pop();
      if (/ão$/.test(w)) return 'ão';
      const vog = []; const re = /[aeiouáéíóúâêôãõà]/g; let m;
      while ((m = re.exec(w))) vog.push(m.index);
      const ac = [...w].findIndex((c) => /[áéíóúâêô]/.test(c));
      let i;
      if (ac >= 0) i = ac;
      else if (/([aeo]s?|[ae]m|ens)$/.test(w) && vog.length > 1) {
        i = vog[vog.length - 2];
        const v = w[i], ant = w[i - 1]; // ditongo decrescente (ei, ou, ai): a tônica é a primeira
        if (/[iu]/.test(v) && ant && /[aeo]/.test(ant)) i--;
      } else i = vog[vog.length - 1];
      return semAcento(w.slice(i)).replace(/z$/, 's');
    },
    rima(a, b) { return UZ.Rima.chave(a) === UZ.Rima.chave(b); },
  };

  UZ.DATA.battleAttacks = {
    novato: 'Te chamou de iniciante',
    roupa: 'Zoou sua roupa',
    internet: 'Disse que você só existe na internet',
    grana: 'Disse que você não tem dinheiro',
    copia: 'Te acusou de copiar flow',
  };

  // palavra gritada → tema, versos seus (3 duplas) e versos do adversário (2 duplas)
  const W = [
    ['CATRACA', 'transporte', [
      'Pulei a catraca da vida sem pedir permissão | e desci no ponto certo, com a rima na mão',
      'Catraca travada nunca travou meu trajeto inteiro | eu passei por baixo dela e ainda cheguei primeiro',
      'Tu gira igual catraca e não sai do lugar | eu rodei São Paulo inteira só pra te calar',
    ], [
      'Tua rima travou na catraca, deu cartão recusado | volta pro fim da fila, que teu tempo tá encerrado',
      'Eu giro essa roda igual catraca em hora de multidão | tu é moeda que não passa e cai rolando no chão',
    ]],
    ['BUSÃO LOTADO', 'transporte', [
      'Busão lotado às cinco, eu de pé na madrugada | escrevi esse verso inteiro com a mão pendurada',
      'No busão lotado eu rimo, cotovelo na costela do irmão | tu só rima no conforto, com ar-condicionado e colchão',
      'Tua ideia é busão lotado: aperta e não cabe mais gente | a minha abre a porta e leva a praça pra frente',
    ], [
      'Nesse busão lotado não tem lugar pra tu sentar | desce no próximo ponto, antes de eu mandar parar',
      'Busão lotado é minha mente, cada ideia é passageiro | na tua só tem cadeira vaga o trajeto inteiro',
    ]],
    ['METRÔ', 'transporte', [
      'O metrô fechou a porta e eu segurei com o pé no vão | hoje quem perde a viagem é tu, com a mala na mão',
      'No metrô eu vendi bala pra poder gravar | hoje a linha inteira para só pra me ouvir cantar',
      'Teu flow é metrô em greve: todo mundo parado | o meu é linha expressa, já passou do teu lado',
    ], [
      'Tua rima é igual metrô na chuva: lenta e parada | eu já cheguei no destino e tu nem desceu a escada',
      'Cuidado com o vão do metrô, parça, presta atenção | é lá que vai cair o teu próximo refrão',
    ]],
    ['BOLETO', 'dinheiro', [
      'Boleto embaixo da porta, café frio, conta atrasada | e mesmo assim eu chego e deixo a praça arrepiada',
      'Boleto eu pago com verso, parcela por parcela, em dia | tu deve até a rima que pegou da poesia',
      'Tua rima é boleto vencido: ninguém quer pagar | a minha é dinheiro vivo, todo mundo quer pegar',
    ], [
      'Tu chegou igual boleto: sem ninguém te chamar | e hoje é com derrota que tu vai ter que pagar',
      'Vou te cobrar com juros, igual boleto atrasado | cada verso que tu errar vai sair parcelado',
    ]],
    ['PIX', 'dinheiro', [
      'Manda um pix de talento, que teu saldo tá zerado | a minha chave é a praça e o depósito foi aprovado',
      'Pix cai na hora, minha resposta também: certeira e quente | a tua tá carregando, com o sinal intermitente',
      'Ganhei um pix de dez conto no meu primeiro refrão | hoje eu pago o som da festa e ainda sobra pro pão',
    ], [
      'Manda a chave do teu pix que eu te pago a condução | porque depois desse verso tu vai voltar no busão',
      'Pix de um centavo: é o que vale a tua poesia | eu deposito respeito nessa praça todo dia',
    ]],
    ['SALÁRIO', 'dinheiro', [
      'Meu salário durou três dias, a rima durou o mês inteiro | porque verso bom não acaba quando acaba o dinheiro',
      'Salário mínimo no bolso, esforço máximo no dia | foi batendo ponto que eu afinei a pontaria',
      'Se rima pagasse salário, o teu vinha descontado | o meu vinha com hora extra e décimo terceiro adiantado',
    ], [
      'Teu talento é que nem salário: caiu e já foi gastado | no quinto dia útil tu já tá rimando fiado',
      'Se eu ganhasse salário por MC que eu fiz calar | eu comprava essa praça e mandava reformar',
    ]],
    ['LIKE', 'internet', [
      'Teu like é comprado, teu aplauso é alugado | o meu vem dessa roda, de graça e gritado',
      'Like não enche barriga nem segura multidão | o que segura é a palavra quando falta o refrão',
      'Tu conta like no escuro esperando alguém notar | eu conto quantas cabeças começaram a balançar',
    ], [
      'Tu tem mais like que verso, mais pose que opinião | desbloqueia a caneta e bloqueia a ilusão',
      'Dá um like no meu verso, que ele tá na tua frente | tu vive de curtida e eu de rima inteligente',
    ]],
    ['STORY', 'internet', [
      'Teu story dura um dia, tua rima nem um segundo inteiro | a minha o povo repete de janeiro a janeiro',
      'Tu faz story da batalha e esquece de batalhar | larga esse celular, parça, que eu cheguei pra te acordar',
      'No story tua rima é braba, na roda é papo furado | eu não preciso de filtro pra deixar teu brilho apagado',
    ], [
      'Teu story tem cem visitas e nenhuma gritaria | meu verso não usa filtro e acorda a periferia',
      'Põe no story essa surra de rima pra tua galera olhar | amanhã o vídeo some, mas a vergonha vai ficar',
    ]],
    ['ALGORITMO', 'internet', [
      'O algoritmo me escondeu, a rua foi lá me buscar | não tem código no mundo que consiga me calar',
      'Algoritmo não sabe o que é fome nem o que é pão | por isso ele te recomenda e não entende meu refrão',
      'Tu rima pro algoritmo, eu rimo olhando pra gente | por isso tu tá no feed e eu tô aqui na tua frente',
    ], [
      'Nem o algoritmo entende o que tu quer falar | ele ouviu a tua rima e pediu pra desligar',
      'O algoritmo te empurra, mas não te põe na minha frente | curtida de robô não é aplauso de gente',
    ]],
    ['MÃE', 'familia', [
      'Minha mãe saía cedo e voltava com a noite fechada | cada verso que eu ganho é dela, de mão calejada',
      'Minha mãe me deu a bênção antes de eu pegar o busão | falou: vai lá, ganha a roda e não esquece do pão',
      'Minha mãe lavou escada de prédio com valor | por isso eu não abaixo a cabeça nem pra professor',
    ], [
      'Respeito muito tua mãe, ela não merecia | te ver rimar assim, sem nenhuma poesia',
      'Liga pra tua mãe e pede pra esquentar o jantar | fala que tu volta cedo, porque não deu pra ganhar',
    ]],
    ['MARMITA', 'familia', [
      'Marmita no colo, almoço de pé, vinte minuto contado | quem come assim todo dia não acha isso aqui complicado',
      'Tua rima é marmita sem mistura: só arroz e ilusão | a minha vem completa, com bife, ovo e feijão',
      'Dividi minha marmita quando não sobrava nada | a praça lembra quem soma, por isso ela tá lotada',
    ], [
      'Tua rima é marmita esquecida no sol da construção | quando abre, todo mundo corre da refeição',
      'Eu trouxe a marmita cheia, tempero de rima quente | tu trouxe o pote vazio e quer almoçar na frente',
    ]],
    ['VÓ', 'familia', [
      'Minha vó benze com arruda e derruba mau-olhado | se ela vier aqui hoje, teu flow sai exorcizado',
      'Minha vó tem oitenta e rima melhor que tu no portão | faz crochê, assiste novela e ainda te dá lição',
      'Minha vó me disse: fala pouco e escuta toda a gente | por isso eu te ouvi quieto antes de passar na frente',
    ], [
      'Até a minha vó tem a língua mais afiada | ouviu teu som no rádio e falou: desliga essa parada',
      'Tua vó falou que tu rima bem? Foi por amor | o povo daqui é sincero, então desce, por favor',
    ]],
    ['LAJE', 'quebrada', [
      'Enchi laje no domingo com balde, areia e pedreiro | tu nunca carregou nada, nem um verso verdadeiro',
      'Da laje eu vejo a cidade inteira iluminada | tu olha da garagem e não enxerga nada',
      'Na laje, com som de carro, eu aprendi a rimar | tu aprendeu em tutorial e ainda vive a travar',
    ], [
      'Na minha laje tem churrasco, tem pagode e multidão | na tua só tem goteira pingando no colchão',
      'Tua rima é laje sem coluna: qualquer vento faz tombar | eu trouxe a marreta certa pra terminar de quebrar',
    ]],
    ['VIELA', 'quebrada', [
      'Na viela não passa carro, mas passa muita visão | e eu passei por ela sempre com o caderno na mão',
      'A viela é estreita e a mente é larga, parente | quem cresceu no aperto aprende a ir pra frente',
      'Tu se perde na viela até com mapa ligado | eu conheço cada beco e cada gato do telhado',
    ], [
      'Entrou na minha viela sem saber onde ia dar | agora tá sem saída e vai ter que me escutar',
      'Na viela todo mundo me conhece e me dá a mão | tu passa de vidro fechado e chama isso de visão',
    ]],
    ['CAMPINHO', 'quebrada', [
      'No campinho de terra eu fazia gol o jogo inteiro | aqui é a mesma coisa, só que o gol é no teu terreiro',
      'Campinho sem grama, trave de chinelo, joelho ralado | teu verso é gol contra, já entrou derrotado',
      'Joguei descalço no campinho e nunca parei de driblar | passo a rima entre as tuas pernas e volto pra te ver procurar',
    ], [
      'Nesse campinho eu mando na bola e no gramado | tu ficou pro segundo tempo, no banco, do outro lado',
      'Tu chutou pra fora no campinho e culpou o chão | eu bato de trivela e acerto no teu refrão',
    ]],
    ['HOLOFOTE', 'fama', [
      'Holofote na minha cara não me tira a visão | eu já enxergava no escuro, sem luz, sem televisão',
      'Tu procura holofote igual mariposa assustada | bate, bate, queima a asa e termina sem nada',
      'O holofote me achou porque eu já tava a brilhar | tu trouxe a própria lanterna e ninguém quis te olhar',
    ], [
      'O holofote virou pra tu e queimou de decepção | nem lâmpada aguenta ver tanta falta de noção',
      'Tu quer holofote, mas a tua luz tá cortada | não pagou a conta da rima, ficou com a ideia apagada',
    ]],
    ['AUTÓGRAFO', 'fama', [
      'Meu primeiro autógrafo foi num caderno emprestado | a criança guardou a folha feito diploma assinado',
      'Tu treina autógrafo em casa e esquece de treinar canção | assina logo a derrota, a caneta tá na minha mão',
      'Quer autógrafo meu? Eu assino sem cobrar | só não assino embaixo do que tu veio falar',
    ], [
      'Pega meu autógrafo agora, que eu tô de bom humor | amanhã eu tô na final e cobro o dobro do valor',
      'Teu autógrafo só presta pra assinar a rendição | rabisca aqui embaixo e solta o microfone da mão',
    ]],
    ['PALCO', 'fama', [
      'Meu palco foi caixote de feira na frente do portão | hoje é essa praça inteira cantando o meu refrão',
      'Palco não faz artista, só mostra quem tá presente | tu sobe e some na luz, eu desço e canto com a gente',
      'Tu tropeça no palco até quando o palco tá parado | eu danço no meio-fio de olho fechado',
    ], [
      'Esse palco conhece meu pé, meu passo e minha pegada | do teu ele só lembra do tombo na entrada',
      'Palco é lugar de quem tem alguma coisa pra falar | tu subiu só pela foto, já pode se retirar',
    ]],
    ['GAROA', 'cidade', [
      'Garoa cai fininha e não para a roda, não | molha o tênis, molha a blusa, não molha a convicção',
      'Eu cresci nessa garoa, capuz e calça molhada | tu vê duas gotas de chuva e cancela a parada',
      'Tua rima é garoa fraca, nem dá pra molhar | a minha é temporal, manda o povo se abrigar',
    ], [
      'Tua rima é igual garoa: incomoda e não molha o chão | a minha é chuva de janeiro, leva carro e leva portão',
      'Nem a garoa esfria o que eu trago na mente | tu treme de frio, parça, e eu aqui rimando quente',
    ]],
    ['AVENIDA', 'cidade', [
      'Cruzei a avenida a pé, de ponta a ponta, na madrugada | quem anda conhece a cidade, quem buzina não sabe nada',
      'Avenida larga, farol fechado, e eu no meio da multidão | ninguém me via passando, hoje escutam cada refrão',
      'Tu é farol de avenida: fecha bem na hora de andar | eu sou moto no corredor, já vou te ultrapassar',
    ], [
      'Atravessa essa avenida e não olha pro lado, não | que eu venho com a rima acesa em cima do teu refrão',
      'Na avenida da rima tu parou no farol fechado | eu passei faz meia hora e nem te vi do meu lado',
    ]],
    ['PRÉDIO', 'cidade', [
      'Meu tio levantou o prédio onde ele não pode entrar | eu entro pela rima e ninguém vai me barrar',
      'Esse prédio tem vinte andares e elevador quebrado | eu subi pela escada, parça, com fôlego guardado',
      'Tu mora em prédio com nome francês e portão | eu moro em rua sem placa e te dou a direção',
    ], [
      'Tua rima é prédio abandonado: só fachada na frente | por dentro não tem escada, não tem luz e não tem gente',
      'Eu construo prédio de rima, andar em cima de andar | tu ainda tá no tijolo sem saber onde botar',
    ]],
  ];

  // respostas suas a cada ataque
  const R = {
    novato: [
      'Falou que eu cheguei agora? Pergunta pro teu professor | eu cheguei ontem, aprendi hoje e já te cobro o valor',
      'Tenho pouco tempo de praça e muito de caminhada | bebê também chega ontem e acorda a casa na madrugada',
      'Todo mundo já foi novato, até o teu irmão | a diferença é que eu aprendo e tu repete a lição',
    ],
    roupa: [
      'Falou da minha roupa porque da rima não tem o que falar | veste essa derrota, parça, que ela vai te apertar',
      'Meu boné é da feira, paguei com o meu dinheiro | tua marca é parcelada e o teu flow é de terceiro',
      'Roupa cara não segura uma rima mal costurada | a minha é de brechó e nunca saiu rasgada',
    ],
    internet: [
      'Internet é só a vitrine, a oficina é esse chão | eu desliguei o celular e te apaguei na mão',
      'Falou que eu sou de internet? Então me vê ao vivo e presente | não tem botão de pular quando eu tô na tua frente',
      'Tu viu meu vídeo em casa, com o volume abafado | e ainda deixou comentário num perfil disfarçado',
    ],
    grana: [
      'Não tenho grana no bolso, mas tenho verso guardado | tu tem a carteira cheia e o caderno rasgado',
      'Eu conto moeda, é verdade, e conto sílaba sem errar | tu tem dinheiro pra tudo, menos pra improvisar',
      'Falou que o meu bolso é furado? Eu sei o preço do pão | tu não sabe quanto custa levantar um irmão',
    ],
    copia: [
      'Se eu fosse copiar alguém, copiava quem é bom, irmão | de ti eu só copiava o que não fazer, como lição',
      'Falou que meu flow é cópia? Cadê o original guardado? | tu procura desde ontem e só achou o teu, plagiado',
      'Meu flow tem o meu sotaque e não dá pra imitar | tu ouviu, sentiu inveja e resolveu me acusar',
    ],
  };

  // frases prontas que todo mundo já ouviu: rimam, mas a praça boceja
  const C = [
    'Eu sou a voz da rua, essa é minha missão', 'É tudo nosso, família, é de coração',
    'A rima é minha arma e eu tô na caminhada', 'Tamo junto, é nóis, firmeza na parada',
    'Eu vim pra vencer, isso é evidente', 'Só os fortes sobrevivem, bola pra frente',
    'Eu rimo melhor, vim aqui pra ganhar', 'Respeita a minha história antes de falar',
    'Eu mando na rima, todo mundo sabia', 'Rap é compromisso de noite e de dia',
    'Comigo é papo reto, sentimento verdadeiro', 'Quem é de verdade sabe: respeito em primeiro',
    'Quem fala mal de mim é recalque disfarçado', 'Cada um no seu corre, cada um no seu quadrado',
    'Eu rimo com o coração, eu rimo com amor', 'Quem corre com a gente sabe do nosso valor',
  ];

  // ataques do adversário por estilo
  const A = {
    tecnico: {
      novato: 'Multissilábica na mente, tu nem aprendeu a contar | volta pra aula de métrica, depois vem me procurar',
      copia: 'Teu flow eu já ouvi em outro nome, em outro refrão | trocou duas sílabas e chamou de criação',
      internet: 'Vi teu vídeo no feed, cheio de corte e edição | aqui não tem montagem, é fôlego e dicção',
      roupa: 'Técnica não se compra em vitrine iluminada | tu gastou tudo na roupa e a rima veio pelada',
      grana: 'Fiz a conta do teu bolso, passei régua, deu nada | noves fora, tira a prova: tua carteira tá furada',
    },
    agressivo: {
      novato: 'Chegou agora na praça e já quer sentar na frente | levanta dessa cadeira, que o lugar é de experiente',
      roupa: 'Esse boné é falsificado, tá torto e descosturado | igualzinho à tua rima: barata e com fio puxado',
      grana: 'Tu não tem nem pra passagem, vai voltar andando no chão | leva essa derrota junto, que ela não paga condução',
      internet: 'Nasceu dentro do vídeo e vai morrer no celular | aqui a praça é de verdade, não tem como silenciar',
      copia: 'Esse flow aí tem dono, devolve sem discussão | te peguei com a rima alheia escondida na mão',
    },
    narrativo: {
      novato: 'Eu já rimava nessa praça quando a rua nem era asfaltada | tu chegou depois da história, ela já tava contada',
      internet: 'Eu contei a minha vida nessa roda, de frente | tu conta seguidor no escuro e chama isso de gente',
      grana: 'Cresci com pouco na mesa e aprendi a dividir o pão | tu não tem nada no bolso e nem história na mão',
      roupa: 'Tua roupa conta a história de um manequim parado | a minha tem a marca de tudo que eu tenho passado',
      copia: 'Já ouvi esse teu flow em outra praça, em outro dia | a boca era diferente, mas a letra eu conhecia',
    },
    humor: {
      roupa: 'Esse look é fantasia de festa junina, né, não? | só faltou a bandeirinha, a fogueira e o quentão',
      novato: 'Tu pede licença pro beat antes de começar a rimar | e o beat, com educação, pede pra tu não entrar',
      internet: 'Teu único fã é um robô, e ele vive ocupado | ontem ele te bloqueou e ainda saiu aliviado',
      grana: 'Tua conta tá tão vermelha que parou o bairro inteiro | o guarda achou que era farol e multou teu dinheiro',
      copia: 'Teu flow é wi-fi de rodoviária: fraco e compartilhado | todo mundo já usou e ninguém ficou conectado',
    },
  };

  // ---------- monta os objetos usados pelo jogo ----------
  let id = 0;
  const maiusc = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  /** dupla: {id, w, tema, resp, l:[abertura, fechamento]} e cada verso: {t, r (rima), pos, d (dupla)} */
  const dupla = (txt, extra) => {
    const d = Object.assign({ id: ++id, w: null, tema: null, resp: null }, extra);
    d.l = txt.split(' | ').map((t, pos) => ({ t: maiusc(t), r: UZ.Rima.chave(t), pos, d }));
    return d;
  };
  UZ.DATA.battleWords = W.map(([w, tema, meus, dele]) => ({ w, tema, meus: meus.map((t) => dupla(t, { w, tema })), dele: dele.map((t) => dupla(t, { w, tema })) }));
  UZ.DATA.battleResp = {}; for (const k in R) UZ.DATA.battleResp[k] = R[k].map((t) => dupla(t, { resp: k }));
  UZ.DATA.battleCliche = C.map((t) => ({ t, r: UZ.Rima.chave(t), pos: 1, d: { id: ++id, w: null, tema: null, resp: null }, cliche: true }));
  UZ.DATA.battleAtk = {}; for (const s in A) { UZ.DATA.battleAtk[s] = {}; for (const k in A[s]) UZ.DATA.battleAtk[s][k] = dupla(A[s][k], { resp: k }); }
  UZ.DATA.battleStall = ['É... é isso aí, sacou?', 'Pera, pera... perdi o fio', 'Tipo assim... é nóis', 'Ééé... rimei, né?'];
})(typeof window !== 'undefined' ? window : globalThis);
