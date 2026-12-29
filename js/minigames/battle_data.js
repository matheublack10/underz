/* UNDERZ — Banco de versos originais para as BATALHAS DE RIMA.
 * Tudo é escrito em DUPLAS "abertura | fechamento": as duas linhas falam da mesma coisa e a última palavra
 * de uma rima com a última da outra. UZ.Rima.chave() mede a rima pelo som (da vogal tônica até o fim);
 * tools/rimas.js confere o banco inteiro e falha se alguma dupla não rimar ou esquecer a palavra da plateia.
 * "*" antes do fechamento = verso que serviria para quase qualquer abertura; nunca vira opção errada.
 * Evite gênero ao falar do adversário ou de si: os dois lados podem ser homem ou mulher.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};

  // ---------- rima pelo som ----------
  const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const set = (s) => new Set(s.split(' '));
  // GRUDA não pode terminar um pedaço; COLA não pode começar; ABRE é bom começo
  const GRUDA = set('o a os as um uma uns umas de da do das dos na no nas nos em com sem e que mas eu tu ele ela me te se não nem é era tá tô já só mais meu minha teu tua meus minhas teus tuas pra pro pros por pelo pela se quem quando quanto igual ao à até tão muito muita cada todo toda qualquer esse essa nesse nessa nesta desse dessa aquele aquela vai vou foi tem tinha ainda nunca seu sua dois duas três cinco seis sete oito dez cem mil porque onde como menos primeiro primeira ninguém deixa outro outra ficou parece quer sabe dele nenhum nenhuma num numa às último têm bom boa são meio poder ir ou próximo vem pode vive ser quase há sempre vira tava');
  const COLA = set('lá mesmo não sua seu inteira inteiro anos dele dela mim ti mais');
  const LIGA = set('e que mas');
  const ABRE = set('e que mas pra pro com sem no na nos nas em quando porque enquanto igual por pelo pela até antes depois onde se nem quem num');
  const ARTIGO = set('o a os as um uma meu minha teu tua eu tu ele ela não ninguém todo toda cada já só ainda nunca hoje');
  UZ.Rima = {
    ultima(t) { const m = t.match(/([\p{L}-]+)[^\p{L}]*$/u); return m ? m[1].toLowerCase() : ''; },
    /** escreve a palavra como ela soa: praça → prassa, casa → caza, bicho → bixo, três/vez → s */
    som(w) {
      return w.replace(/ç/g, 'ss').replace(/sc(?=[eiéêí])/g, 'ss').replace(/c(?=[eiéêí])/g, 'ss').replace(/(?<=[aeiouáéíóúâêôãõ])s(?=[aeiouáéíóúâêôãõ])/g, 'z').replace(/ch/g, 'x')
        .replace(/([gq])u(?=[eiéêí])/g, (m, c) => (c === 'g' ? 'G' : 'k')).replace(/g(?=[eiéêí])/g, 'j').replace(/z$/, 's');
    },
    /** da vogal tônica até o fim, pelo som: "portão" → ão, "jornada" → ada, "falou" → ou */
    chave(t) {
      const u = UZ.Rima.ultima(t).split('-').pop();
      if (/ão$/.test(u)) return 'ão';
      if (/ã$/.test(u)) return 'ã';
      if (/^porque$/.test(u)) return 'e';
      const w = UZ.Rima.som(u), vog = []; const re = /[aeiouáéíóúâêôãõà]/g; let m;
      while ((m = re.exec(w))) vog.push(m.index);
      const ac = [...w].findIndex((c) => /[áéíóúâêô]/.test(c));
      let i;
      if (ac >= 0) i = ac;
      else if (/[aeo]s?$|[ae]m$|ens$/.test(w) && vog.length > 1) i = vog[vog.length - 2];
      else i = vog[vog.length - 1];
      // ditongo decrescente (ei, ou, ai, eu): a tônica é a primeira vogal
      if (ac < 0 && /[iu]/.test(w[i]) && (/[aeo]/.test(w[i - 1] || '') || /iu$|ui$/.test(w))) i--;
      const fim = w.slice(i);
      if (/^[éó]$/.test(fim)) return fim; // café não rima com você, vó não rima com vô
      // como se fala por aqui: abril = viu, papel = céu, mais = faz
      return semAcento(fim.replace(/^[eé][lu]$/, (x) => (x === 'eu' ? 'eu' : 'EU')).replace(/^il$/, 'iu').replace(/^al$/, 'au').replace(/^ais$/, 'as'));
    },
    /** palavras que quase rimam (calar/lá, primeiro/quero) confundem o ouvido: não servem de opção errada */
    quase(a, b) {
      const f = (r) => semAcento(r).toLowerCase().replace(/ei/g, 'e').replace(/ou/g, 'o').replace(/([aeio])[srlum]$/, '$1');
      return f(a) === f(b);
    },
    /** corta o verso em 3 até n pedaços que fazem sentido sozinhos: nunca separa "com o" de "pé" nem "não" de "sai" */
    pedacos(t, n) {
      const w = t.split(' '), N = w.length, cru = w.map((x) => x.toLowerCase().replace(/[^\p{L}-]/gu, ''));
      const custo = (i) => { // cortar entre w[i-1] e w[i]
        const a = cru[i - 1], b = cru[i];
        if (/[,:;?.!]"?$/.test(w[i - 1])) return LIGA.has(a) ? 6 : 0;
        if (GRUDA.has(a) || COLA.has(b)) return 60;
        if (ABRE.has(b)) return 2;
        if (/^(de|d[aeo]s?|dess[ae]s?|dest[ae]|del[ae]s?)$/.test(b)) return 9;
        if (ARTIGO.has(b)) return 5;
        return 26;
      };
      let alvo = 0, memo = {};
      const vai = (i, k) => { // melhor jeito de cortar w[i..] em k pedaços
        const id = i + '/' + k; if (memo[id]) return memo[id];
        let m = { c: Infinity };
        for (let j = i + 1; j <= N - (k - 1); j++) {
          if (k === 1 && j < N) continue;
          const len = w.slice(i, j).join(' ').length, resto = k === 1 ? { c: 0, l: [] } : vai(j, k - 1);
          const c = resto.c + (j < N ? custo(j) : 0) + Math.pow((len - alvo) / 4, 2) + (len < 5 ? 12 : 0);
          if (c < m.c) m = { c, l: [w.slice(i, j).join(' ')].concat(resto.l) };
        }
        return (memo[id] = m);
      };
      let melhor = { c: Infinity };
      for (let k = Math.min(3, N); k <= Math.min(n, N); k++) { alvo = t.length / k; memo = {}; const m = vai(0, k); if (m.c - k * 7 < melhor.c) melhor = { c: m.c - k * 7, l: m.l }; }
      return melhor.l;
    },
    rima(a, b) { return UZ.Rima.chave(a) === UZ.Rima.chave(b); },
  };

  UZ.DATA.battleAttacks = {
    novato: 'Te chamou de iniciante',
    roupa: 'Zoou sua roupa',
    internet: 'Disse que você só existe na internet',
    grana: 'Disse que você não tem dinheiro',
    copia: 'Te acusou de copiar flow',
    medo: 'Disse que você está com medo',
    bairro: 'Falou mal do seu bairro',
  };

  // palavra gritada → tema, versos seus (3 duplas) e versos do adversário (2 duplas)
  const W = [
    ['CATRACA', 'transporte', [
      'Pulei a catraca da vida sem pedir permissão | *e desci no ponto certo, com a rima na mão',
      'Catraca travada nunca segurou brasileiro | *eu passei por baixo dela e ainda cheguei primeiro',
      'Tu gira igual catraca e não sai do lugar | *eu rodei São Paulo inteira só pra te calar',
      'A catraca gira, eu passo, a vida não me espera | *aprendi rima no aperto da linha Itaquera',
      'Catraca cobra de todos, não quer saber teu nome | cobra de quem tá de terno e de quem tá com fome',
    ], [
      'Tua rima travou na catraca, deu cartão recusado | volta pro fim da fila, que teu tempo tá encerrado',
      'Eu giro essa roda igual catraca em hora de multidão | tu é moeda que não passa e cai rolando no chão',
      'Tu parou na catraca caçando moeda na mochila | eu já desci, já almocei e tu travando a fila',
    ]],
    ['BUSÃO LOTADO', 'transporte', [
      'Busão lotado às cinco, eu de pé na madrugada | escrevi esse verso inteiro com a mão pendurada',
      'No busão lotado eu rimo, cotovelo na costela do irmão | *tu só rima no conforto, com ar-condicionado e colchão',
      'Tua ideia é busão lotado: aperta e não cabe mais gente | a minha abre a porta e leva a praça pra frente',
      'Busão lotado balança e eu escrevo na janela | cada ponto é uma estrofe, cada curva mexe nela',
      'Dormi em pé no busão lotado, com a cara na mochila | acordei no ponto final e fiz amizade na fila',
    ], [
      'Nesse busão lotado não tem lugar pra tu sentar | desce no próximo ponto, antes de eu mandar parar',
      'Busão lotado é minha mente, cada ideia é passageiro | na tua só tem cadeira vaga o trajeto inteiro',
      'Tu entrou no busão lotado e já quer sentar na janela | quem chega atrasado, parça, viaja segurando nela',
    ]],
    ['METRÔ', 'transporte', [
      'O metrô fechou a porta e eu segurei com o pé no vão | *hoje quem perde a viagem é tu, com a mala na mão',
      'No metrô eu vendi bala pra poder gravar | hoje a linha inteira para só pra me ouvir cantar',
      'Teu flow é metrô em greve: todo mundo parado | o meu é linha expressa, já passou do teu lado',
      'No metrô ninguém se olha, cada um na sua tela | *eu soltei a voz no vagão e o povo largou ela',
      'Peguei o último metrô, corri e entrei no fim | o segurança deu risada e abriu a porta pra mim',
    ], [
      'Tua rima é igual metrô na chuva: lenta e parada | eu já cheguei no destino e tu nem desceu a escada',
      'Cuidado com o vão do metrô, parça, presta atenção | é lá que vai cair o teu próximo refrão',
      'No metrô tu pede silêncio, fone, cara fechada e pressa | eu rimo de uma ponta à outra e a viagem passa depressa',
    ]],
    ['BOLETO', 'dinheiro', [
      'Boleto embaixo da porta, café frio, conta atrasada | *e mesmo assim eu chego e deixo a praça arrepiada',
      'Boleto eu pago com verso, toda noite, todo dia | tu deve três estrofes e uma rima pra padaria',
      'Tua rima é boleto vencido: ninguém quer pagar | *a minha é dinheiro vivo, todo mundo quer pegar',
      'O boleto chega em casa antes do meu despertador | conhece mais o meu endereço do que o entregador',
      'Rasguei o boleto errado, paguei a conta da vizinha | ela me trouxe um bolo e a dívida continua minha',
    ], [
      'Tu chegou igual boleto: sem ninguém te chamar | e hoje é com derrota que tu vai ter que pagar',
      'Vou te cobrar com juros, igual boleto atrasado | cada verso que tu errar vai sair parcelado',
      'Tua carreira é um boleto que venceu e ninguém viu | tá no fundo da gaveta desde o mês de abril',
    ]],
    ['PIX', 'dinheiro', [
      'Manda um pix de talento, que teu saldo tá zerado | a minha chave é a praça e o depósito foi aprovado',
      'Pix cai na hora, minha resposta também: certeira e quente | a tua tá carregando, com o sinal intermitente',
      'Ganhei um pix de dez conto no meu primeiro refrão | *hoje eu pago o som da festa e ainda sobra pro pão',
      'Fiz um pix pra minha mãe e ela achou que era trote | expliquei que era cachê e ela guardou no pote',
      'Caiu um pix no domingo, dez e meia, do contratante | olhei três vezes a tela e pulei feito estreante',
    ], [
      'Manda a chave do teu pix que eu te pago a condução | porque depois desse verso tu vai voltar no busão',
      'Pix de um centavo: é o que vale a tua poesia | eu deposito respeito nessa praça todo dia',
      'Teu verso é pix agendado: promete e não aparece | a praça olha o extrato, atualiza e se aborrece',
    ]],
    ['SALÁRIO', 'dinheiro', [
      'Meu salário durou três dias, a rima durou o mês inteiro | *porque verso bom não acaba quando acaba o dinheiro',
      'Salário mínimo no bolso, esforço máximo no dia | foi batendo ponto que eu afinei a pontaria',
      'Se rima pagasse salário, o teu vinha descontado | o meu vinha com hora extra e décimo terceiro adiantado',
      'Meu salário caiu na sexta e no sábado já sumiu | passou no mercado, na farmácia, acenou e partiu',
      'Salário de quem madruga tem gosto de café frio | mas eu guardei dez por cento pra bancar o desafio',
    ], [
      'Teu talento é que nem salário: caiu e já acabou, coitado | no quinto dia útil tu já tá rimando fiado',
      'Se eu ganhasse salário por MC que eu fiz calar | eu comprava essa praça e mandava reformar',
      'Tu gastou o salário todo num tênis de vitrine | agora só falta, parça, alguém que te ensine',
    ]],
    ['LIKE', 'internet', [
      'Teu like é comprado, teu aplauso é alugado | o meu vem dessa roda, de graça e gritado',
      'Like não enche barriga nem segura multidão | *o que segura é a palavra quando falta o refrão',
      'Tu conta like no escuro esperando alguém notar | *eu conto quantas cabeças começaram a balançar',
      'Postei e não deu um like, fui dormir de madrugada | *acordei com a rua inteira cantando a minha parada',
      'Troco qualquer like de estranho por um abraço apertado | *de alguém que decorou meu verso e chegou emocionado',
    ], [
      'Tu tem mais like que verso, mais pose que opinião | desbloqueia a caneta e bloqueia a ilusão',
      'Dá um like no meu verso, que ele tá na tua frente | tu vive de curtida e eu de rima inteligente',
      'Tu implora like na legenda, marca primo e marca tia | nem a família curtiu, foi só por diplomacia',
    ]],
    ['STORY', 'internet', [
      'Teu story dura um dia, tua rima nem um segundo inteiro | *a minha o povo repete de janeiro a janeiro',
      'Tu faz story da batalha e esquece de batalhar | larga esse celular, parça, que eu cheguei pra te acordar',
      'No story tua rima é braba, na roda é papo furado | *eu não preciso de filtro pra deixar teu brilho apagado',
      'Saí no story da praça, tremido, sem legenda | mesmo assim no outro dia apareceu uma encomenda',
      'Teu story é só carro alugado e taça de espumante | no meu tem caixa de som no colo e pastel com refrigerante',
    ], [
      'Teu story tem cem visitas e nenhuma gritaria | meu verso não usa filtro e acorda a periferia',
      'Põe no story essa surra de rima pra tua galera olhar | amanhã o vídeo some, mas a vergonha vai ficar',
      'Teu story mostra o camarim, mas eu vi pela fresta | era o banheiro do bar com três balões de festa',
    ]],
    ['ALGORITMO', 'internet', [
      'O algoritmo me escondeu, a rua foi lá me buscar | *não tem código no mundo que consiga me calar',
      'Algoritmo não sabe o que é fome nem o que é pão | por isso ele te recomenda e não entende meu refrão',
      'Tu rima pro algoritmo, eu rimo olhando pra gente | por isso tu tá no feed e eu tô aqui na tua frente',
      'O algoritmo quer dancinha que acaba em quinze segundos | eu fiz um som de seis minutos que visitou outros mundos',
      'Perguntei pro algoritmo por que ninguém me escuta | a máquina ficou muda, mas a rua entrou na luta',
    ], [
      'Nem o algoritmo entende o que tu quer falar | ele ouviu a tua rima e pediu pra desligar',
      'O algoritmo te empurra, mas não te põe na minha frente | curtida de robô não é aplauso de gente',
      'O algoritmo te mostrou pra mim e eu pedi desculpa | apertei "não tenho interesse" e nem senti culpa',
    ]],
    ['MÃE', 'familia', [
      'Minha mãe saía cedo e voltava com a noite fechada | *cada verso que eu ganho é dela, de mão calejada',
      'Minha mãe me deu a bênção antes de eu pegar o busão | falou: vai lá, ganha a roda e não esquece do pão',
      'Minha mãe lavou escada e nunca pediu favor | *por isso eu entro em qualquer porta sabendo do meu valor',
      'Minha mãe não entende de rap, mas entende de coragem | foi ela que no primeiro show pagou a minha passagem',
      'Minha mãe guarda meu folheto num pote da cozinha | do lado do sal grosso, do alho e da farinha',
    ], [
      'Respeito muito tua mãe, ela não merecia | te ver rimar assim, sem nenhuma poesia',
      'Liga pra tua mãe e pede pra esquentar o jantar | fala que tu volta cedo, porque não deu pra ganhar',
      'Tua mãe me ligou preocupada, me pediu com jeitinho | "ganha, mas pega leve", e eu tô indo de mansinho',
    ]],
    ['MARMITA', 'familia', [
      'Marmita no colo, almoço de pé, vinte minuto contado | *quem come assim todo dia não acha isso aqui complicado',
      'Tua rima é marmita sem mistura: só arroz e ilusão | *a minha vem completa, com bife, ovo e feijão',
      'Dividi minha marmita quando não sobrava nada | *a praça lembra quem soma, por isso ela tá lotada',
      'Marmita azul de tampa torta, amarrada com barbante | alimentou meu pai na obra e hoje alimenta o viajante',
      'Abri a marmita no trampo e a firma sentiu o cheiro | o chefe, com a salada dele, me ofereceu dinheiro',
    ], [
      'Tua rima é marmita esquecida no sol da construção | quando abre, todo mundo corre da refeição',
      'Eu trouxe a marmita cheia, tempero de rima quente | tu trouxe o pote vazio e quer almoçar na frente',
      'Esqueceu a marmita em casa e veio com a barriga roncando | é por isso que teu verso chega aqui se arrastando',
    ]],
    ['VÓ', 'familia', [
      'Minha vó benze com arruda e derruba mau-olhado | se ela vier aqui hoje, teu flow sai exorcizado',
      'Minha vó tem oitenta e rima melhor que tu no portão | faz crochê, assiste novela e ainda te dá lição',
      'Minha vó me disse: fala pouco e escuta toda a gente | *por isso eu te ouvi em silêncio antes de passar na frente',
      'Minha vó reza baixinho quando eu saio pra batalha | e guarda um prato no forno embrulhado na toalha',
      'Perguntei pra minha vó como se vence um valentão | ela riu, passou um café e respondeu: com educação',
    ], [
      'Até a minha vó tem a língua mais afiada | ouviu teu som no rádio e falou: desliga essa parada',
      'Tua vó falou que tu rima bem? Foi por amor | o povo daqui é sincero, então desce, por favor',
      'Tua vó veio te assistir e sentou lá no cantinho | na primeira rima tua ela pediu um cafezinho',
    ]],
    ['LAJE', 'quebrada', [
      'Enchi laje no domingo, ajudante de pedreiro | *tu nunca carregou nada, nem um verso verdadeiro',
      'Da laje eu vejo a cidade inteira iluminada | *tu olha da garagem e não enxerga nada',
      'Na laje, com som de carro, eu aprendi a rimar | *tu aprendeu em tutorial e ainda vive a travar',
      'Subi na laje com o caderno quando faltou energia | a lua serviu de lâmpada até o raiar do dia',
      'Na laje a gente seca roupa, faz festa e solta balão de gás | e de noite olha o centro, que parece longe demais',
    ], [
      'Na minha laje tem churrasco, tem pagode e multidão | na tua só tem goteira pingando no colchão',
      'Tua rima é laje sem coluna: qualquer vento faz tombar | eu trouxe a marreta certa pra terminar de quebrar',
      'Tu disse que veio da laje, mas chegou de motorista | na primeira escada estreita já pediu fisioterapista',
    ]],
    ['VIELA', 'quebrada', [
      'Na viela não passa carro, mas passa muita visão | e eu passei por ela sempre com o caderno na mão',
      'A viela é estreita e a mente é larga, parente | *quem cresceu no aperto aprende a ir pra frente',
      'Tu se perde na viela até com mapa ligado | eu conheço cada beco e cada gato do telhado',
      'Na viela aprendi a dividir o som e a calçada | o vizinho abaixa o dele e a gente faz uma chamada',
      'Decorei cada degrau da viela no escuro | trazendo compra na mão e pensando no futuro',
    ], [
      'Entrou na minha viela sem saber onde ia dar | agora tá sem saída e vai ter que me escutar',
      'Na viela todo mundo me conhece e me dá a mão | tu passa de vidro fechado e chama isso de visão',
      'Tu entrou na viela gravando, querendo fazer cena | uma tia jogou água e o povo nem teve pena',
    ]],
    ['CAMPINHO', 'quebrada', [
      'No campinho de terra eu fazia gol o jogo inteiro | aqui é a mesma coisa, só que o gol é no teu terreiro',
      'Campinho sem grama, trave de chinelo, joelho ralado | *teu verso é gol contra, já entrou derrotado',
      'Joguei descalço no campinho e nunca parei de driblar | passo a rima entre as tuas pernas e volto pra te ver procurar',
      'No campinho a bola furou e a gente jogou com meia | hoje eu lembro desse jogo quando a coisa fica feia',
      'O campinho virou estacionamento, asfaltaram a memória | *mas ninguém passa cimento em cima da minha história',
    ], [
      'Nesse campinho eu bato a falta e corro pro outro lado | tu assiste lá do banco, com o uniforme guardado',
      'Tu chutou pra fora no campinho e culpou o chão | eu bato de trivela e acerto no teu refrão',
      'No campinho tu era aquele que ninguém queria escolher | e hoje na roda, parça, eu começo a entender',
    ]],
    ['HOLOFOTE', 'fama', [
      'Holofote na minha cara não me tira a visão | *eu já enxergava no escuro, sem luz, sem televisão',
      'Tu procura holofote igual mariposa assustada | bate, bate, queima a asa e termina sem nada',
      'O holofote me achou sem ninguém precisar apontar | *tu trouxe a própria lanterna e ninguém quis te olhar',
      'Holofote esquenta a testa e mostra cada defeito | eu suo, erro uma sílaba e volto do mesmo jeito',
      'O holofote apagou no meio da apresentação | o povo ligou o celular e virou constelação',
    ], [
      'O holofote virou pra tu e queimou de decepção | nem lâmpada aguenta ver tanta falta de noção',
      'Tu quer holofote, mas a tua luz tá cortada | não pagou a conta da rima, ficou com a ideia apagada',
      'Holofote não faz milagre, só aumenta o que ele acha | no teu caso achou um verso escrito em papel de bolacha',
    ]],
    ['AUTÓGRAFO', 'fama', [
      'Meu primeiro autógrafo foi num caderno emprestado | a criança guardou a folha feito diploma assinado',
      'Tu treina autógrafo em casa e esquece de treinar dicção | *assina logo a derrota, a caneta tá na minha mão',
      'Quer autógrafo meu? Eu assino sem cobrar | *só não assino embaixo do que tu veio falar',
      'Me pediram um autógrafo no guardanapo do bar | assinei com molho de tomate, sem caneta pra emprestar',
      'Dei autógrafo pro porteiro que um dia me barrou | ele guardou na carteira, me abraçou e se desculpou',
    ], [
      'Pega meu autógrafo agora, que eu tô de bom humor | amanhã eu tô na final e cobro o dobro do valor',
      'Teu autógrafo só presta pra assinar a rendição | rabisca aqui embaixo e solta o microfone da mão',
      'Tu ensaia autógrafo no vidro embaçado do banheiro | o único que te pede é o rapaz do financeiro',
    ]],
    ['PALCO', 'fama', [
      'Meu palco foi caixote de feira na frente do portão | *hoje é essa praça inteira cantando o meu refrão',
      'Palco não faz artista, só mostra quem tá presente | *tu sobe e some na luz, eu desço e canto com essa gente',
      'Tu tropeça no palco até quando o palco tá parado | eu danço no meio-fio de olho fechado',
      'No meu primeiro palco o cabo de energia caiu | cantei no gogó mesmo e ninguém dali saiu',
      'O palco tinha três tábuas e uma delas rangia | eu pisei fora do tempo e o erro virou melodia',
    ], [
      'Esse palco conhece meu pé, meu passo e minha pegada | do teu ele só lembra do tombo na entrada',
      'Palco é lugar de quem tem alguma coisa pra falar | tu subiu só pela foto, já pode se retirar',
      'Tu subiu no palco com fumaça, laser e bailarino | só esqueceu de levar letra, ritmo e tino',
    ]],
    ['GAROA', 'cidade', [
      'Garoa cai fininha e não para a roda, não | molha o tênis, molha a blusa, não molha a convicção',
      'Eu cresci nessa garoa, capuz e calça molhada | tu vê duas gotas de chuva e cancela a parada',
      'Tua rima é garoa fraca, nem dá pra molhar | a minha é temporal, manda o povo se abrigar',
      'A garoa embaça o vidro e eu desenho uma saída | *tem dia que é no embaçado que se enxerga a vida',
      'Com a garoa no cabelo eu esperei o noturno | rimando com o vigia no intervalo do turno',
    ], [
      'Tua rima é igual garoa: incomoda e não molha o chão | a minha é chuva de janeiro, leva carro e leva portão',
      'Nem a garoa esfria o que eu trago na mente | tu treme de frio, parça, e eu aqui rimando quente',
      'Tu ouviu falar em garoa e já trouxe galocha e capa | quem tem medo de pingo aqui some do mapa',
    ]],
    ['AVENIDA', 'cidade', [
      'Cruzei a avenida a pé, de ponta a ponta, na madrugada | quem anda conhece a cidade, quem buzina não sabe nada',
      'Avenida larga, farol fechado, e eu no meio da multidão | *ninguém me via passando, hoje escutam cada refrão',
      'Tu é farol de avenida: fecha bem na hora de andar | *eu sou moto no corredor, já vou te ultrapassar',
      'Na avenida fechada de domingo eu vi criança de patins | e um saxofone velho tocando pros manequins',
      'A avenida nunca dorme, só troca de personagem | sai o terno, entra o neon, muda toda a paisagem',
    ], [
      'Atravessa essa avenida e não olha pro lado, não | que eu venho com a rima acesa em cima do teu refrão',
      'Na avenida da rima tu parou no farol fechado | eu passei faz meia hora e nem te vi do meu lado',
      'Tu se acha uma avenida, mas é rua sem saída | dei a volta, fiz o retorno e te deixei na partida',
    ]],
    ['PRÉDIO', 'cidade', [
      'Meu tio levantou o prédio onde ele não pode entrar | *eu entro pela rima e ninguém vai me barrar',
      'Esse prédio tem vinte andares e elevador quebrado | eu subi pela escada, parça, com fôlego guardado',
      'Tu mora em prédio com nome francês e portão | *eu moro em rua sem placa e te dou a direção',
      'O prédio tampou o sol da minha janela da cozinha | agora ele me deve a luz e a planta que eu tinha',
      'No prédio onde eu fui porteiro me chamavam pelo crachá | hoje o síndico me vê na praça e pergunta como é que tá',
    ], [
      'Tua rima é prédio abandonado: só fachada na frente | por dentro não tem escada, não tem luz e não tem gente',
      'Eu construo prédio de rima, andar em cima de andar | tu ainda tá no tijolo sem saber onde botar',
      'Teu ego é prédio de luxo, todo espelho e granito | mas a rima mora no subsolo, dividindo com mosquito',
    ]],
    ['MOTO', 'transporte', [
      'Minha moto não tem nome, tem barulho e tem história | já levou pizza, documento e uma taça de vitória',
      'De moto eu corto a cidade enquanto o sinal amarela | levo a janta quente nas costas e a pressa na canela',
      'Comprei a moto em trinta e seis vezes, faltam vinte e três | mas cada entrega que eu faço vira verso todo mês',
      'Tua rima é moto afogada: tosse, treme e não pega | a minha sobe a ladeira com carga e ainda entrega',
    ], [
      'Tua rima é moto sem óleo, vai fundir na subida | eu passo buzinando e te dou tchau na descida',
      'Subiu na moto da rima sem saber usar o freio | na primeira curva fechada partiu teu verso no meio',
      'Tu empina a moto pra foto e esquece da gasolina | vai empurrar essa rima daqui até a esquina',
    ]],
    ['TREM', 'transporte', [
      'O trem atrasou de novo e eu não reclamei com ninguém | escrevi no banco da plataforma uns versos, mais de cem',
      'Cresci do lado da linha, o trem tremia a parede | meu berço era estação, meu sono era uma rede',
      'Esse trem leva pedreiro, enfermeira e cozinheira | carrega a cidade nas costas de segunda a sexta-feira',
      'Vendi paçoca no trem, conheço cada vagão | aprendi a segurar plateia sem segurar no corrimão',
    ], [
      'Tua rima é trem parado por problema na via | o povo desceu no trilho e foi a pé, na cantoria',
      'Tu perdeu o trem da rima e ficou na estação | dando tchau com o lencinho e a mala no chão',
      'Meu verso é trem expresso, não para pra te buscar | fica atrás da faixa amarela pra não se machucar',
    ]],
    ['FIADO', 'dinheiro', [
      'No bar da esquina o fiado tem o meu nome na parede | paguei com show no sábado e mataram a minha sede',
      'Fiado só amanhã, dizia a placa do mercado | eu voltei no outro dia com o verso já faturado',
      'Meu avô comprava fiado e pagava até o centavo | *me deixou o nome limpo, e é esse nome que eu gravo',
      'Tu quer respeito fiado, sem entrada e sem garantia | *aqui na roda se paga à vista, com rima e com ousadia',
    ], [
      'Tu pede aplauso fiado e nunca volta pra acertar | teu nome tá no caderno e a praça veio cobrar',
      'Nem fiado alguém leva esse teu verso amassado | tá na prateleira de baixo, vencido e empoeirado',
      'Tu comprou esse flow fiado, em doze vezes, na feira | já no primeiro refrão descolou a costura inteira',
    ]],
    ['MOEDA', 'dinheiro', [
      'Juntei moeda no pote pra pagar o meu primeiro som | faltaram dois reais e o dono disse: tá bom',
      'Uma moeda no chapéu foi o meu primeiro salário | hoje ela fica guardada na gaveta do armário',
      'Toda moeda tem dois lados e eu conheço os dois | um é pagar agora, o outro é pagar depois',
      'Tu joga moeda pra cima pra saber o que falar | *se cair em pé, quem sabe, tu consegue improvisar',
    ], [
      'Teu talento é moeda antiga: já não compra nem bala | fica no fundo do pote decorando a sala',
      'Achei teu verso na rua, pensei que fosse moeda | abaixei, olhei de perto: era tampinha e era queda',
      'Joga uma moeda na fonte e pede uma rima boa | porque se depender de treino tu tá pedindo à toa',
    ]],
    ['SENHA', 'internet', [
      'Minha senha é o nome da rua onde aprendi a andar | tem buraco, tem ladeira e ninguém vai adivinhar',
      'Peguei senha no postinho, número trinta e três | deu tempo de escrever um disco e revisar outra vez',
      'Esqueci a senha do banco, do e-mail e do portão | *mas nunca esqueci um verso escrito de coração',
      'Tu protege tua letra com senha, trava e cadeado | *relaxa, que verso desse ninguém quer nem emprestado',
    ], [
      'Tua senha é um, dois, três, quatro, igualzinha à tua rima | qualquer criança descobre e ainda passa por cima',
      'Pega a senha e espera a vez, que a fila tá andando | teu número é o novecentos e o balcão já tá fechando',
      'Tentei a senha do teu flow e o sistema respondeu | "usuário sem talento", então o erro não é meu',
    ]],
    ['FILTRO', 'internet', [
      'Sem filtro a minha cara tem olheira e cicatriz | cada marca é um capítulo de tudo que eu já fiz',
      'Tu passa filtro na foto, na voz e no passado | *se chover na tua história, escorre pra todo lado',
      'Café bom passa no filtro, ideia boa passa na rua | eu coei a minha no asfalto, tu nem sabe a origem da tua',
      'Botaram filtro na água lá de casa em fevereiro | até então a gente fervia tudo no fogareiro',
    ], [
      'Tira o filtro dessa foto que a praça quer te ver | o susto vai ser grande, mas a gente tenta entender',
      'Teu verso precisa de filtro, tá vindo com sujeira | trava na garganta da gente igual caroço de goiabeira',
      'Nem filtro de cachorrinho salva essa apresentação | até o cachorro do vídeo latiu pedindo perdão',
    ]],
    ['PANELA', 'familia', [
      'A panela de pressão chiava e eu fazia a base | minha mãe mexia o feijão e eu mexia na frase',
      'Panela velha amassada fez comida pra dezena | chegava primo, vizinho, e nunca ficou pequena',
      'Bati panela na janela até a noite clarear | foi meu primeiro tambor, sem dinheiro pra comprar',
      'Tua rima é panela vazia: faz barulho, não alimenta | a minha tá no fogo baixo, com alho, louro e pimenta',
    ], [
      'Tu destampou a panela e queimou o que tinha dentro | cheiro de rima queimada já chegou lá no centro',
      'Tua ideia é panela rasa: dois minutos e ferveu | transbordou, sujou a mesa e o conteúdo se perdeu',
      'Quem mexe na minha panela sai com o dedo queimado | larga essa colher de pau e senta lá do outro lado',
    ]],
    ['CAFÉ', 'familia', [
      'Meu pai tomava café no escuro pra não acordar ninguém | saía antes do galo e só voltava com o trem',
      'Café coado no pano, pão dormido na chapa quente | foi nessa mesa pequena que coube um monte de gente',
      'Passei um café bem forte e a rima acordou primeiro | sentou comigo na mesa e pediu papel e tinteiro',
      'Tua rima é café requentado no copo de isopor | já foi servido três vezes e perdeu todo o sabor',
    ], [
      'Toma um café, respira, vê se acorda esse talento | tu tá rimando dormindo, num bocejo lento',
      'Teu verso é café sem pó: água quente e nada mais | bonito em cima do pires, mas sabor ele não traz',
      'Li a borra do teu café e o futuro apareceu | tinha uma derrota hoje e o vencedor era eu',
    ]],
    ['PIPA', 'quebrada', [
      'Pipa no céu de julho, rabiola de sacola | aprendi mais nesse vento que na cadeira da escola',
      'Minha pipa foi mais longe do que o meu pé podia ir | eu dava linha e pensava: um dia eu vou te seguir',
      'Fiz uma pipa de jornal com a notícia da quebrada | a manchete era tristeza, mas voava enfeitada',
      'Tu solta pipa sem vento e culpa o papel e a linha | eu corro a ladeira toda até levantar a minha',
    ], [
      'Tua rima é pipa enroscada no fio do poste, rasgada | tem dó dela, deixa quieta, já virou parte da estrada',
      'Tua pipa caiu no meu quintal e o cachorro mastigou | sobrou só a vareta torta e o nó que ninguém desatou',
      'Segura essa pipa baixa, não tenta me alcançar | o vento aqui em cima é forte e tu pode despencar',
    ]],
    ['FEIRA', 'quebrada', [
      'Trabalhei cedo na feira, gritando o preço da fruta | *foi assim que eu aprendi a falar pra quem não escuta',
      'Fim de feira tem fartura pra quem sabe procurar | minha vó fazia sopa que dava pra vizinhança jantar',
      'Na feira aprendi a rimar vendendo banana e mamão | freguês que ria do verso levava mais um montão',
      'Tua rima é fruta de feira às três da tarde, no sol | ninguém quer nem de brinde, embrulhada num lençol',
    ], [
      'Tu é barraca de feira com placa escrita errada | grita que é promoção, mas a alface tá estragada',
      'Na feira do improviso eu sou dono da banca | tu passa pedindo prova e nem o caroço arranca',
      'Moça bonita não paga na feira, mas teu verso é diferente | até de graça na banca ele espanta o cliente',
    ]],
    ['FOTO', 'fama', [
      'Na foto da minha formatura faltou beca e faltou anel | mas tava a família inteira espremida no papel',
      'Tu tira foto com famoso e posta falando de amizade | ele nem sabe teu nome, tava só com boa vontade',
      'Rasguei a foto da carteira de tanto tirar e mostrar | era minha rua antiga, antes do trator chegar',
      'Guardo uma foto tremida da primeira batalha perdida | *aprendi mais com aquela do que com qualquer vencida',
    ], [
      'Tua carreira é uma foto: parada, muda e posada | a minha é filme de rua, com perseguição e virada',
      'Tua foto no cartaz ficou maior que o teu talento | o cartaz caiu na chuva, saiu voando com o vento',
      'Fez foto de capa antes de escrever a canção | é livro só de orelha, sem história e sem lição',
    ]],
    ['MICROFONE', 'fama', [
      'Meu primeiro microfone foi um pente no banheiro | cantava pro azulejo e o eco era o meu parceiro',
      'O microfone falhou e eu continuei no grito | *tem coisa que sem volume fica até mais bonito',
      'Dividi um microfone com mais cinco no porão | cada um tinha oito versos e um pedaço de pão',
      'Tu segura o microfone como se fosse sorvete | derrete, escorre na mão e suja o teu colete',
    ], [
      'Larga esse microfone, que ele tá pedindo socorro | disse que prefere mil vezes o latido de um cachorro',
      'O microfone é meu martelo, teu refrão é a parede | bati duas vezes nele, caiu o quadro e a rede',
      'Tu fala no microfone e o técnico abaixa o volume | falou que não é defeito, já fez disso um costume',
    ]],
    ['VIADUTO', 'cidade', [
      'Embaixo do viaduto o eco faz a segunda voz | a gente ensaia de graça e a cidade canta com nós',
      'Pintaram o viaduto de cinza e a gente pintou de novo | tinta de prefeitura não apaga a cor do povo',
      'Dormi um tempo no carro, debaixo do viaduto | cada farol que passava me lembrava do meu luto',
      'Tu é viaduto inacabado, termina no meio do ar | prometeu ligar dois bairros e não chega em nenhum lugar',
    ], [
      'Teu flow é um viaduto torto, com rachadura e goteira | eu passo por baixo correndo, com medo dessa besteira',
      'Embaixo do viaduto até o pombo te vaiou | fez o que pombo faz sempre e no teu boné acertou',
      'Tu trava igual viaduto em véspera de feriado | buzina, fumaça, criança chorando e tudo parado',
    ]],
    ['MURO', 'cidade', [
      'Escrevi meu nome no muro antes de escrever no papel | *a cidade foi meu caderno, a tinta escorreu do céu',
      'Do outro lado do muro tinha piscina e jardim | do lado de cá tinha a rua, e a rua serviu pra mim',
      'Pularam o muro da escola, eu pulei o da vergonha | *hoje eu falo em voz alta o que muita gente sonha',
      'Teu muro tem cerca elétrica, câmera e vidro quebrado | *tu tem tanto medo da rua que vive de olho arregalado',
    ], [
      'Rimar contigo é igual discutir com um muro | não responde, não se mexe e ainda fica no escuro',
      'Tu ficou em cima do muro, sem lado e sem opinião | cuidado que muro velho balança e joga no chão',
      'Bateu de frente no muro e pergunta quem botou | o muro é a minha rima, tava aqui quando tu chegou',
    ]],
    ['CHUVA', 'cidade', [
      'A chuva entrou lá em casa e levou o que eu tinha escrito | reescrevi com mais raiva e saiu mais bonito',
      'Chuva forte de verão alagou a minha rua | a gente salvou o sofá e a vida continua',
      'Quando a chuva bate na telha faz um beat natural | eu gravava no celular, com o balde no quintal',
      'Tu é previsão de chuva: ameaça, fecha o tempo e vai embora | eu sou enchente sem aviso, já tô chegando agora',
    ], [
      'Trouxe chuva de argumento e tu veio sem telhado | corre atrás de uma marquise, que teu verso tá encharcado',
      'Tua rima é chuva de granizo: barulho e nenhum perigo | bateu no meu guarda-chuva e foi chorar num abrigo',
      'Depois da chuva eu apareço, tu some pela sarjeta | junto com folha, bituca e a tampa de uma caneta',
    ]],
  ];

  // respostas suas a cada ataque
  const R = {
    novato: [
      'Falou que eu sou iniciante? Então anota, professor | *quem chegou ontem na praça hoje te ensina a compor',
      'Tenho pouco tempo de praça e muito de caminhada | bebê também chega ontem e acorda a casa na madrugada',
      'Todo mundo já foi novato, até o teu irmão | *a diferença é que eu aprendo e tu repete a lição',
      'Me chamou de novato? Tá certo, eu cheguei com fome | *tu tá aqui faz dez anos e ninguém sabe o teu nome',
      'Falou que eu sou iniciante, mas tá suando na testa | *quem tem dez anos de estrada não treme em começo de festa',
      'Sou novo na roda, é verdade, e aprendo a cada segundo | *tu decorou três rimas e acha que rodou o mundo',
    ],
    roupa: [
      'Falou da minha roupa porque da rima não tem o que falar | *veste essa derrota, parça, que ela vai te apertar',
      'Meu boné é da feira, paguei com o meu dinheiro | tua marca é parcelada e o teu flow é de terceiro',
      'Roupa cara não segura uma rima mal costurada | *a minha é de brechó e nunca saiu rasgada',
      'Tu reparou no meu tênis e esqueceu do meu verso | *quem só olha pra baixo não enxerga o universo',
      'Minha camisa era do meu primo, a calça era do meu tio | roupa herdada esquenta mais do que a tua no frio',
      'Zoou minha roupa barata, mas olha a tua etiqueta | esqueceu de tirar o preço, tá balançando na jaqueta',
    ],
    internet: [
      'Internet é só a vitrine, a oficina é esse chão | *eu desliguei o celular e te apaguei na mão',
      'Falou que eu sou de internet? Então me vê ao vivo e presente | *não tem botão de pular quando eu tô na tua frente',
      'Tu viu meu vídeo em casa, com o volume abafado | e ainda deixou comentário num perfil disfarçado',
      'Eu gravei no quarto, sim, com colchão de isolamento | mas hoje eu vim sem edição, rimando em cima do vento',
      'Falou que eu só existo na tela? Encosta aqui, me belisca | se eu fosse só um perfil, não soltava tanta faísca',
      'Internet eu uso pra espalhar o que nasceu na calçada | tu reclama do alcance porque a tua tá encalhada',
    ],
    grana: [
      'Não tenho grana no bolso, mas tenho verso guardado | *tu tem a carteira cheia e o caderno rasgado',
      'Eu conto moeda, é verdade, e conto sílaba sem errar | *tu tem dinheiro pra tudo, menos pra improvisar',
      'Falou que o meu bolso é furado? Eu sei o preço do pão | *tu não sabe quanto custa levantar um irmão',
      'Falou que eu tô sem dinheiro, é verdade, tá apertado | *mas o meu nome na praça nunca ficou pendurado',
      'Tô liso, mas durmo bem e acordo com alegria | tu tem dinheiro no cofre e insônia todo dia',
      'Dinheiro eu não tenho mesmo, vim de carona na lotação | teu patrocínio é do teu pai e ele já pediu devolução',
    ],
    copia: [
      'Se eu fosse copiar alguém, copiava quem é bom, irmão | de ti eu só copiava o que não fazer, como lição',
      'Falou que meu flow é cópia? Cadê o original guardado? | tu procura desde ontem e só achou o teu, plagiado',
      'Meu flow tem o meu sotaque e não dá pra imitar | *tu ouviu, sentiu inveja e resolveu me acusar',
      'Me acusou de copiar flow? Então traz a prova na mesa | meu caderno tem rasura, data e mancha de sobremesa',
      'Se o meu flow parece o teu, é o teu que tá me seguindo | olha a data no caderno: eu escrevia e tu dormindo',
      'Copiar teu flow, parceiro? Nem com ordem do juiz | quem cola de prova errada tira zero e pede bis',
    ],
    medo: [
      'Medo eu tenho é de boleto, de injeção e de barata | de ti eu não tenho medo nem com essa cara de lata',
      'Falou que a minha mão tremeu? Tremeu foi de vontade | *tô segurando a resposta pra não te acertar com maldade',
      'Tô com medo, sim, de te machucar logo de primeira | por isso eu comecei leve, no nível de brincadeira',
      'Se eu tivesse medo eu ficava em casa, no sofá | vim a pé, debaixo de chuva, e quem tá tremendo? Olha lá',
      'Medo é combustível, parça, eu uso pra acelerar | tu esconde o teu na risada, mas deu pra escutar',
    ],
    bairro: [
      'Falou mal do meu bairro sem nunca ter ido lá | desce no ponto final, que a minha tia te serve um chá',
      'Meu bairro não tá no mapa nem tem placa na avenida | *mas tem gente que divide o prato, a roupa e a vida',
      'Tu zoou de onde eu vim, mas olha até onde eu cheguei | *saí do fim da linha e na tua frente eu parei',
      'Longe é o teu respeito, meu bairro é logo ali | *duas conduções e um morro, e foi lá que eu aprendi',
      'Meu bairro alaga em janeiro e em fevereiro tá de pé | *tu desaba com uma rima e ainda derruba o café',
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
      novato: [
        'Multissilábica na mente, tu nem aprendeu a contar | volta pra aula de métrica, depois vem me procurar',
        'Tu confunde rima com eco, compasso com corrida | ainda tá no beabá da primeira batida'],
      copia: [
        'Teu flow eu já ouvi em outro nome, em outro refrão | trocou duas sílabas e chamou de criação',
        'Reconheci cada pausa, cada truque, cada vogal | teu flow é fotocópia, eu ouvi o original'],
      internet: [
        'Vi teu vídeo no feed, cheio de corte e edição | aqui não tem montagem, é fôlego e dicção',
        'No vídeo tu refaz a rima até a décima tentativa | aqui é uma chance só, sem corte e sem narrativa'],
      roupa: [
        'Técnica não se compra em vitrine iluminada | tu gastou tudo na roupa e a rima veio pelada',
        'Tu combinou o boné, a jaqueta e até o laço | só não combinou as sílabas, perdeu todo o compasso',
        'Somei o que tu tem no bolso e sobrou só o talão | dividi pela tua rima e deu zero na equação'],
      medo: [
        'Tua voz subiu meio tom e a respiração falhou | conheço nota de medo, e foi essa que tu cantou',
        'Contei as tuas pausas, são de quem quer fugir | o corpo já tá na porta, só falta o pé decidir'],
      bairro: [
        'Procurei teu bairro no mapa, dei zoom e não achei | é um ponto sem legenda no lugar que eu nem marquei',
        'Teu bairro fica tão longe que o som chega atrasado | por isso esse teu flow já nasceu ultrapassado'],
    },
    agressivo: {
      novato: [
        'Chegou agora na praça e já quer sentar na frente | levanta dessa cadeira, que o lugar é de experiente',
        'Tu começou semana passada e já fala de história | aqui tem gente que suou dez anos por uma vitória',
        'Essa roupa tá pedindo pra voltar pro cabide | tira esse figurino antes que alguém te intimide'],
      grana: [
        'Tu não tem nem pra passagem, vai a pé pro teu portão | leva essa derrota junto, que ela não paga condução',
        'Tu conta moeda no bolso pra comprar meia coxinha | não banca nem o lanche e quer ganhar batalha minha',
        'Na internet tu é leão, com a juba e com o dente | aqui fora é um gatinho miando na minha frente'],
      copia: [
        'Esse flow aí tem dono, devolve sem discussão | te peguei com a rima alheia escondida na mão',
        'Roubou meu flow na cara dura, na frente da multidão | devolve o que é dos outros e pede desculpa no chão'],
      medo: [
        'Tá tremendo por quê? Nem comecei a apertar | olha a tua perna, parça, ela já quer se mandar',
        'Eu sinto cheiro de medo e tá vindo do teu lado | tá suando frio na testa e com o olho arregalado'],
      bairro: [
        'Teu bairro é fim de linha, é onde o vento faz a curva | nem o motorista chega quando a rua fica turva',
        'De onde tu vem não sai nada, nem ônibus, nem canção | volta pro teu fim de mundo e me poupa da lição'],
    },
    narrativo: {
      novato: [
        'Eu já rimava nessa praça quando a rua nem era asfaltada | tu chegou depois da história, ela já tava contada',
        'Eu vi nascer essa roda com três pessoas e um rádio | tu chegou com ela cheia, achando que era estádio'],
      internet: [
        'Eu contei a minha vida nessa roda, de frente | tu conta seguidor no escuro e chama isso de gente',
        'Era uma vez um perfil com mil amigos na tela | desligaram o wi-fi e não sobrou ninguém nela'],
      grana: [
        'Cresci com pouco na mesa e aprendi a dividir o pão | tu não tem nada no bolso e nem história na mão',
        'Teu bolso conta uma história de um capítulo só | abriu, não tinha dinheiro, só um botão e pó'],
      roupa: [
        'Tua roupa conta a história de um manequim parado | a minha tem a marca de tudo que eu tenho passado',
        'Essa jaqueta tem história, mas é da vitrine, não tua | tu veste a vida dos outros e desfila pela rua'],
      copia: [
        'Já ouvi esse teu flow em outra praça, em outro dia | a boca era diferente, mas a letra eu conhecia',
        'Um amigo meu fazia esse flow no tempo de escola | tu achou o disco dele jogado numa sacola',
        'Conheço esse teu silêncio, já vi em muita gente | é o medo contando os passos pra sair discretamente'],
      bairro: [
        'Passei no teu bairro um dia e perguntei por ti na feira | ninguém conhecia o teu nome, nem a velha da peneira',
        'Eu rodei a cidade toda, conheço cada quebrada | no teu bairro eu parei pouco: não tinha história, nem nada'],
    },
    humor: {
      roupa: [
        'Esse look é fantasia de festa junina, né, não? | só faltou a bandeirinha, a fogueira e o quentão',
        'Tua calça tá tão curta que parece que encolheu | ou choveu lá na tua casa ou foi o pé que cresceu'],
      novato: [
        'Tu pede licença pro beat antes de começar a rimar | e o beat, com educação, pede pra tu não entrar',
        'Tu é tão novo na rima que ainda vem com manual | página um: "segure firme o microfone, na vertical"'],
      internet: [
        'Teu único fã é um robô, e ele vive ocupado | ontem ele te bloqueou e ainda saiu aliviado',
        'Tua live teve três pessoas, e uma delas era tu | a outra era tua tia perguntando do chuchu'],
      grana: [
        'Tua conta tá tão vermelha que parou o bairro inteiro | o guarda achou que era farol e multou teu dinheiro',
        'Teu cartão foi recusado até na máquina de abraço | tu parcelou uma bala e atrasou no primeiro passo'],
      copia: [
        'Teu flow é wi-fi de rodoviária: fraco e compartilhado | todo mundo já usou e ninguém ficou conectado',
        'Tu copiou tão mal copiado que colou até a data | e o nome do outro MC ficou no fim da errata'],
      medo: [
        'Tu tá com tanto medo que a tua sombra foi embora | falou que ia no banheiro e já faz mais de uma hora',
        'Teu joelho tá batendo e o DJ aproveitou | gravou, botou um grave e o beat dele virou'],
      bairro: [
        'Teu bairro é tão escondido que o GPS pediu socorro | mandou virar à direita e pular em cima do morro',
        'No teu bairro o sinal só pega em cima do telhado | por isso a tua resposta sempre chega com atraso dobrado'],
    },
  };

  // ---------- monta os objetos usados pelo jogo ----------
  let id = 0;
  const maiusc = (t) => t.charAt(0).toUpperCase() + t.slice(1);
  /** dupla: {id, w, tema, resp, l:[abertura, fechamento]} e cada verso: {t, r (rima), pos, d (dupla)} */
  const dupla = (txt, extra) => {
    const d = Object.assign({ id: ++id, w: null, tema: null, resp: null }, extra);
    d.l = txt.split(' | ').map((t, pos) => { const solto = t[0] === '*'; if (solto) t = t.slice(1); return { t: maiusc(t), r: UZ.Rima.chave(t), pos, d, solto }; });
    return d;
  };
  UZ.DATA.battleWords = W.map(([w, tema, meus, dele]) => ({ w, tema, meus: meus.map((t) => dupla(t, { w, tema })), dele: dele.map((t) => dupla(t, { w, tema })) }));
  UZ.DATA.battleResp = {}; for (const k in R) UZ.DATA.battleResp[k] = R[k].map((t) => dupla(t, { resp: k }));
  UZ.DATA.battleCliche = C.map((t) => ({ t, r: UZ.Rima.chave(t), pos: 1, d: { id: ++id, w: null, tema: null, resp: null }, cliche: true }));
  UZ.DATA.battleAtk = {}; for (const s in A) { UZ.DATA.battleAtk[s] = {}; for (const k in A[s]) UZ.DATA.battleAtk[s][k] = A[s][k].map((t) => dupla(t, { resp: k })); }
  // pedaços que claramente não são do verso (verso embaralhado, nos difíceis)
  UZ.DATA.battleIntruso = ['três quilos de tomate', 'segunda via do RG', 'o gato da vizinha', 'duas colheres de sopa', 'a novela das nove', 'uma dúzia de ovos', 'previsão do horóscopo', 'desconto no xampu', 'o técnico da geladeira', 'bolo de cenoura', 'manual do liquidificador', 'consulta no dentista', 'aula de hidroginástica', 'ração de papagaio', 'nota fiscal, senhora?', 'meia furada do avesso'];
  UZ.DATA.battleStall = ['É... é isso aí, sacou?', 'Pera, pera... perdi o fio', 'Tipo assim... é nóis', 'Ééé... rimei, né?'];
})(typeof window !== 'undefined' ? window : globalThis);
