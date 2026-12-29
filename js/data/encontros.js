/* UNDERZ — cenas dos ENCONTROS (estilo dating simulator). Regras em js/systems/encontro.js, tela em js/ui/encontro.js.
 * Encontro = 3 momentos: chegada (do lugar), meio (do lugar ou uma conversa) e fim (despedida).
 * Momento: [narração, fala da pessoa, [opções]]. Opção: [texto, chave, reação boa, reação morna, reação ruim].
 * A chave decide se caiu bem, pelo jeito da pessoa (mostrado na tela):
 *   sim / meio / nao = igual para todo mundo; humor, sincero, ousado, arte, rua, luxo, festa = depende dela.
 * {n} vira o nome. Escreva sem marcar gênero nem de quem joga, nem da pessoa. Todo momento precisa de um "sim".
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  UZ.DATA = UZ.DATA || {};
  const M = (nar, fala, ops) => ({ nar, fala, ops: ops.map(([t, k, bom, morno, ruim]) => ({ t, k, r: { 1: bom, 0: morno, '-1': ruim } })) });

  const lugares = [
    { id: 'pastel', nome: 'Pastelaria da feira', convite: 'Bora comer um pastel e jogar conversa fora?', chegada: [
      M('Fim de feira. {n} já está na fila, olhando a tabela de sabores pela terceira vez.', 'Me ajuda: qual eu peço?', [
        ['Pede um e eu peço outro, a gente divide', 'sim', 'Fechado! Assim eu provo dois e finjo que comi um.'],
        ['Pastel de vento, combina com a minha conta', 'humor', '{n} ri tão alto que o moço da barraca ri junto.', '{n} dá um sorriso de canto e volta pra tabela.', '{n} não entendeu se era piada ou pedido de ajuda.'],
        ['Tanto faz, pede logo que a fila tá grande', 'nao', '', '', 'Nossa. Tá bom, então.']]),
    ], meio: [
      M('O caldo de cana chega. {n} derruba metade na própria blusa e congela.', 'Não olha. Finge que não aconteceu nada.', [
        ['Entregar os guardanapos e olhar pro outro lado', 'sim', 'Valeu pela discrição. Você ganhou um ponto.'],
        ['Derramar um pouco na sua, pra empatar', 'humor', 'Não acredito que você fez isso! {n} não para de rir.', 'Agora são duas blusas sujas, né?', 'Pra que isso? Foi um desperdício de caldo.'],
        ['Tirar uma foto pra postar', 'nao', '', '', 'Apaga. Agora. Tô falando sério.']]),
    ] },
    { id: 'mirante', nome: 'Mirante da zona norte', convite: 'Quero te mostrar a melhor vista da cidade. Topa?', chegada: [
      M('A subida foi longa. Lá de cima, a cidade inteira acende de uma vez.', 'Faz tempo que eu não parava pra olhar isso.', [
        ['Ficar em silêncio e olhar junto', 'sim', '{n} encosta o ombro no seu. Ninguém tem pressa.'],
        ['Mostrar de longe a rua onde você cresceu', 'rua', 'Me conta mais. Quero saber como era.', 'Legal. Não consigo achar, mas acredito em você.', 'Ah, por lá? Nunca nem passei perto.'],
        ['Passar o tempo todo filmando', 'nao', '', '', '{n} espera você guardar o celular. Você não guarda.']]),
    ], meio: [
      M('O vento esfria de repente. {n} cruza os braços.', 'Eu devia ter trazido um casaco.', [
        ['Oferecer o seu casaco', 'sim', 'Tem certeza? Então tá. Ele tem o seu cheiro.'],
        ['Abraçar sem falar nada', 'ousado', '{n} se ajeita no abraço e fecha os olhos.', '{n} aceita, meio sem saber onde pôr as mãos.', '{n} dá um passo pro lado. "Calma. Tá cedo."'],
        ['Eu avisei que ia esfriar', 'nao', '', '', 'Avisou nada. E isso não esquenta ninguém.']]),
    ] },
    { id: 'cinema', nome: 'Cinema de rua', convite: 'Tem sessão barata hoje. Vem ver um filme comigo?', chegada: [
      M('A bilheteria tem dois cartazes: um filme premiado de três horas e uma comédia de gosto duvidoso.', 'Você escolhe ou eu escolho?', [
        ['Qual dos dois te faria sair daqui feliz?', 'sim', 'Ninguém me pergunta isso. Gostei.'],
        ['O de três horas. Dizem que a fotografia é linda', 'arte', 'Eu tava torcendo pra você falar isso!', 'Pode ser. Mas se eu dormir, me acorda.', ''],
        ['Escolhe você, mas a comédia parece bem ruim', 'meio', '', 'Então por que você me fez escolher?', '']]),
    ], meio: [
      M('No meio da sessão, o casal da frente não para de falar. {n} bufa.', 'Eu vou perder a paciência.', [
        ['Pedir silêncio com educação', 'sim', 'Funcionou! {n} aperta sua mão por um segundo.'],
        ['Dublar o casal baixinho, com voz de novela', 'humor', '{n} segura o riso até chorar.', '{n} ri um pouco e pede pra você parar.', 'Agora são três pessoas falando.'],
        ['Levantar e discutir com eles', 'nao', '', '', 'O lanterninha chega. {n} quer sumir na poltrona.']]),
    ] },
    { id: 'fliperama', nome: 'Fliperama do centro', convite: 'Aposto que eu te ganho no fliperama. Duvida?', chegada: [
      M('Luz piscando, som de ficha caindo. {n} para na frente da máquina de luta.', 'Já vou avisando: eu não sei perder.', [
        ['Quem perder paga o lanche', 'sim', 'Agora ficou sério. Pode ir separando o dinheiro.'],
        ['Pode ficar com raiva, eu aguento', 'sincero', 'Gostei. Sem frescura.', 'Vamos ver se aguenta mesmo.', 'Tá me chamando de quê?'],
        ['Deixar ganhar de propósito e contar depois', 'nao', '', '', 'Não faz isso. Eu queria ganhar de verdade.']]),
    ], meio: [
      M('Na máquina de pelúcia, o ursinho torto escapa da garra pela quinta vez.', 'Ele tá olhando pra mim. Eu não posso ir embora sem ele.', [
        ['Tentar mais uma, os dois no controle', 'sim', 'Caiu! {n} batiza o urso com o seu nome.'],
        ['Oferecer dinheiro pro funcionário abrir a máquina', 'luxo', '{n} acha o máximo e sai com o urso debaixo do braço.', 'O funcionário recusa. Pelo menos foi engraçado.', 'Aí perde a graça toda.'],
        ['É só um urso feio, vamos embora', 'nao', '', '', '{n} olha pro urso, depois pra você. Fica do lado do urso.']]),
    ] },
    { id: 'parque', nome: 'Parque de diversões itinerante', convite: 'O parque chegou no bairro. Vamos na roda-gigante?', chegada: [
      M('A roda-gigante range mais do que devia. {n} olha pra cima, sem piscar.', 'Eu tenho um pouco de medo de altura. Um pouco muito.', [
        ['A gente vai se você quiser. Se não, tem algodão-doce', 'sim', 'Assim eu até tenho coragem. Vamos.'],
        ['Eu também tenho. A gente grita junto', 'humor', 'Combinado! Quem gritar mais alto ganha.', 'Que ótimo. Medo em dobro.', 'Isso não me ajudou em nada.'],
        ['Deixa de besteira, sobe logo', 'nao', '', '', '{n} sobe em silêncio e não fala até descer.']]),
    ], meio: [
      M('A roda para com vocês bem no alto. O bairro parece de brinquedo.', 'Se isso cair, eu quero que você saiba que a culpa é sua.', [
        ['Segurar a mão de {n} até voltar a girar', 'sim', 'Quando a roda volta a girar, {n} não solta.'],
        ['Então deixa eu falar uma coisa: eu tava querendo te ver faz tempo', 'ousado', 'E você esperou a roda travar aqui em cima pra falar?', 'Ah, é? {n} muda de assunto, sorrindo.', 'Não vale, eu não tenho pra onde correr.'],
        ['Balançar a cabine de brincadeira', 'nao', '', '', 'PARA! Não teve graça nenhuma!']]),
    ] },
    { id: 'karaoke', nome: 'Karaokê da Liberdade', convite: 'Karaokê hoje. Eu canto a primeira pra você não ter vergonha.', chegada: [
      M('A salinha tem um sofá, dois microfones e um cardápio de quatro mil músicas.', 'Você faz isso da vida. Não vale me humilhar.', [
        ['Então a primeira é dueto', 'sim', 'Dueto eu topo. Se eu errar, a culpa é dividida.'],
        ['Escolher a música mais brega da lista', 'festa', '{n} sobe no sofá no primeiro refrão. A noite começou!', '{n} canta baixinho, mas canta.', ''],
        ['Cantar uma sua, com show completo', 'meio', '', '{n} bate palma. Ficou bonito, só que virou um show e não um encontro.', '']]),
    ], meio: [
      M('{n} canta uma música inteira fora do tom e larga o microfone.', 'Pode falar. Fui muito mal?', [
        ['Você cantou como quem viveu a letra. Isso não se ensina', 'sim', 'Para... {n} fica sem graça e pede bis.'],
        ['Foi mal, mas foi a melhor parte da minha noite', 'sincero', 'Honestidade! Gosto assim.', 'Vou guardar só a segunda metade da frase.', 'Podia ter mentido, sabia?'],
        ['Explicar onde a afinação caiu', 'nao', '', '', 'Eu não pedi aula. Pedi companhia.']]),
    ] },
    { id: 'disco', nome: 'Sebo de discos', convite: 'Vou garimpar disco no centro. Vem comigo escolher um?', chegada: [
      M('Poeira, capa rasgada, uma agulha chiando no fundo. {n} passa os dedos pelos discos.', 'Se você tivesse que me dar um disco, qual seria?', [
        ['Me fala uma música que você ouve quando ninguém tá olhando', 'sim', 'Isso é íntimo, hein? Tá. Mas não conta pra ninguém.'],
        ['Esse aqui, que saiu a base do meu primeiro som', 'arte', 'Põe pra tocar! Quero ouvir de onde você veio.', 'Bonita a capa.', ''],
        ['O mais caro da loja', 'luxo', '{n} adorou a ideia e já foi procurar.', 'Preço não toca música, mas valeu.', 'Você nem olhou qual era.']]),
    ], meio: [
      M('O dono coloca um samba antigo. Uma senhora no corredor começa a dançar sozinha.', 'Olha que coisa mais linda.', [
        ['Estender a mão e tirar {n} pra dançar', 'ousado', 'Aqui? No meio dos discos? {n} já está dançando.', '{n} dá duas voltinhas e para, com vergonha.', '{n} recua. "Eu não danço na frente dos outros."'],
        ['Contar que a sua vó dançava assim na cozinha', 'sim', 'Agora eu quero conhecer sua vó.'],
        ['Pedir pra trocar por um rap', 'nao', '', '', 'A senhora para de dançar. {n} também para de sorrir.']]),
    ] },
    { id: 'sarau', nome: 'Sarau na praça', convite: 'Hoje tem sarau na praça. Vai comigo?', chegada: [
      M('Cadeira de plástico, varal de luz, microfone aberto. Uma senhora lê um poema sobre a mãe.', 'Eu sempre choro nessas coisas. Já aviso.', [
        ['Eu trouxe lencinho pra dois', 'sim', 'Preparo é tudo. {n} guarda um no bolso.'],
        ['Comprar o livro de quem leu', 'rua', 'É assim que a cena anda. {n} pede uma dedicatória pra vocês dois.', 'Bonito gesto.', 'Você vai ler isso mesmo?'],
        ['Conferir as mensagens enquanto leem', 'nao', '', '', 'Tem alguém abrindo o coração ali na frente. E você aí.']]),
    ], meio: [
      M('Chamam alguém pro microfone. {n} cutuca você com o cotovelo.', 'Vai lá. Eu quero ver.', [
        ['Improvisar quatro versos sobre a noite', 'sim', 'A praça aplaude. {n} aplaude mais que todo mundo.'],
        ['Rimar o nome de {n} e apontar na frente de todos', 'ousado', '{n} esconde o rosto, mas está sorrindo.', '{n} acena de leve, sem saber onde se enfiar.', 'Meu Deus, que vergonha. Não faz mais isso.'],
        ['Hoje não, eu vim ver os outros', 'meio', '', 'Tudo bem. {n} parecia querer muito, mas entende.', '']]),
    ] },
  ];

  // conversas que cabem em qualquer lugar
  const conversas = [
    M('A conversa para um segundo. {n} mexe no copo.', 'Posso perguntar uma coisa? Por que música?', [
      ['Porque foi o único lugar onde me escutaram', 'sim', '{n} não responde na hora. Só chega mais perto.'],
      ['Porque eu era ruim de futebol', 'humor', 'Então foi sorte nossa! {n} ri com vontade.', 'Justo. Todo mundo começa de algum jeito.', 'Eu perguntei sério.'],
      ['Pela grana e pela fama, ué', 'luxo', 'Pelo menos você assume. Eu também gosto de coisa boa.', 'Hum. Achei que tinha mais coisa.', 'Que resposta triste.']]),
    M('{n} conta que a semana foi pesada. A voz falha no meio.', 'Desculpa. Eu não vim aqui pra reclamar.', [
      ['Pode reclamar. Eu tô ouvindo', 'sim', '{n} fala por dez minutos e respira fundo no fim. "Eu precisava disso."'],
      ['Dar uma lista do que {n} devia fazer', 'meio', '', 'É... talvez. {n} queria ouvido, não conselho.', ''],
      ['A minha foi pior, deixa eu te contar', 'nao', '', '', '{n} se cala e não volta mais no assunto.']]),
    M('O seu celular vibra na mesa. Uma vez. Duas. Cinco.', 'Pode atender. Deve ser importante.', [
      ['Desligar o aparelho sem olhar quem é', 'sim', 'Uau. Faz tempo que ninguém faz isso por mim.'],
      ['Olhar rapidinho e guardar', 'meio', '', 'Tudo certo? {n} espera, com paciência.', ''],
      ['Responder todo mundo, é coisa de trabalho', 'nao', '', '', '{n} termina a bebida olhando pra porta.']]),
    M('{n} olha pra você de um jeito diferente.', 'O que você pensou de mim quando a gente se conheceu?', [
      ['Que eu queria ouvir você falar mais', 'sim', 'Boa resposta. Pensou rápido ou é verdade? {n} sorri.'],
      ['Que você ia me dar trabalho', 'humor', 'E eu vou mesmo! {n} brinda com você.', 'Hum. Isso é bom ou ruim?', 'Trabalho? Que coisa feia de falar.'],
      ['Nem lembro direito', 'nao', '', '', 'Nossa. Eu lembro.']]),
    M('Vocês discordam de um assunto da cena. {n} levanta a sobrancelha.', 'Você acha mesmo isso ou só quer me provocar?', [
      ['Acho mesmo. Mas quero entender o seu lado', 'sim', 'Assim dá gosto de discordar.'],
      ['Acho mesmo, e acho que você tá se enganando', 'sincero', 'Gosto de quem não abaixa a cabeça.', 'Vamos concordar em discordar.', 'O assunto vira discussão. A mesa do lado escuta tudo.'],
      ['Tá, você tem razão, muda de assunto', 'meio', '', 'Não precisa concordar por educação.', '']]),
    M('Uma pessoa reconhece você e pede uma foto bem no meio da conversa.', 'Eu espero. Vai lá.', [
      ['Tirar a foto rápido e voltar pro assunto', 'sim', 'Você lembrou onde a gente parou. Ponto pra você.'],
      ['Chamar {n} pra sair na foto também', 'festa', '{n} faz pose e ainda pede pra repetir.', '{n} entra, meio de lado.', ''],
      ['Ficar vinte minutos falando com a pessoa', 'nao', '', '', 'Quando você volta, {n} já pediu a conta.']]),
    M('{n} mostra uma foto antiga no celular: cabelo estranho, roupa pior ainda.', 'Se você rir, eu vou embora.', [
      ['Mostrar uma sua, pior ainda', 'sim', 'Meu Deus. A sua ganhou. Tô me sentindo bem melhor.'],
      ['Rir muito', 'humor', '{n} cai na risada antes de você.', 'Eu avisei... {n} finge que vai levantar.', 'Eu falei sério. {n} guarda o celular.'],
      ['Fazer cara séria e falar que ficou bom', 'meio', '', 'Mentira mais mal contada que eu já ouvi.', '']]),
    M('Chega a conta. {n} pega antes de você.', 'Hoje eu pago metade. Sem discussão.', [
      ['Metade então. E a próxima a gente decide depois', 'sim', 'Então vai ter próxima? {n} anota mentalmente.'],
      ['Nada disso, hoje é tudo por minha conta', 'luxo', 'Que chique. Eu aceito.', 'Tá bom, mas a próxima é minha.', 'Eu falei que queria dividir. Escuta quando eu falo.'],
      ['Conferir item por item quem comeu o quê', 'nao', '', '', '{n} deixa o dinheiro na mesa e levanta.']]),
  ];

  // despedidas (ainda sem namoro)
  const finais = [
    M('Fim de noite. Vocês param na frente do portão de {n}, e ninguém se despede.', 'Então... é aqui que eu fico.', [
      ['Eu não queria que acabasse. Posso ficar mais um minuto?', 'sim', 'Pode. {n} encosta no portão e não entra.'],
      ['Chegar mais perto, devagar', 'ousado', '{n} não se afasta. Pelo contrário.', '{n} sorri, olha pro chão e segura sua mão.', '{n} dá um passo pra trás. "Hoje não."'],
      ['Beleza, falou, até mais', 'nao', '', '', 'Ah. Tá. Até. O portão fecha.']]),
    M('A chuva começa do nada. Vocês correm e param debaixo de uma marquise estreita.', 'Olha o meu estado. Tô um desastre.', [
      ['Pra mim você tá do jeito certo', 'sim', '{n} para de arrumar o cabelo e olha pra você.'],
      ['Puxar {n} pra dançar na chuva', 'festa', 'Agora já molhou mesmo! Vocês dançam no meio da rua.', '{n} dá uma volta e corre de volta pra marquise.', ''],
      ['Chamar um carro só pra você', 'nao', '', '', 'Você vai me deixar aqui? Sério?']]),
    M('No ponto de ônibus, o letreiro avisa: o seu chega em dois minutos.', 'Dois minutos. O que dá pra falar em dois minutos?', [
      ['Que eu perco esse e pego o próximo', 'sim', 'O ônibus passa. Nenhum dos dois olha.'],
      ['Que eu passei a noite toda querendo te beijar', 'ousado', '{n} respira fundo. "E tá esperando o quê?"', '{n} ri de nervoso. "Você fala cada coisa."', 'Nossa. Que pressa é essa?'],
      ['Que o trânsito tá ruim hoje', 'meio', '', 'É... tá mesmo. O silêncio dura até o ônibus chegar.', '']]),
    M('Vocês andam devagar de propósito. A rua está vazia e a luz do poste pisca.', 'Eu não esperava gostar tanto de hoje.', [
      ['Eu também não. E gostei de cada parte', 'sim', '{n} entrelaça os dedos nos seus.'],
      ['Eu esperava. Eu sou ótima companhia', 'humor', 'Convencimento! {n} empurra você de leve, rindo.', 'Modéstia não é o seu forte.', 'Você estragou um momento bonito.'],
      ['Legal. Amanhã eu acordo cedo', 'nao', '', '', 'Entendi o recado. {n} acelera o passo.']]),
    M('{n} para embaixo de um grafite novo e lê em voz alta: "quem chega devagar, fica".', 'Você é de chegar devagar?', [
      ['Com você eu não tenho pressa nenhuma', 'sim', 'Então fica. {n} diz isso baixinho.'],
      ['Fazer um verso com a frase do muro', 'arte', '{n} pede pra você repetir. Duas vezes.', 'Bonito. Você nunca desliga, né?', ''],
      ['Eu sou de chegar com atraso', 'humor', '{n} gargalha. "Disso eu já desconfiava!"', 'Isso eu percebi hoje.', 'Era uma pergunta séria.']]),
  ];

  // despedidas de quem já namora
  const finaisNamoro = [
    M('Na volta pra casa, {n} encosta a cabeça no seu ombro.', 'A gente devia fazer isso mais vezes.', [
      ['Então já marca: semana que vem eu te busco', 'sim', 'Vou cobrar. {n} já está escolhendo o lugar.'],
      ['Falta de tempo, você sabe como é', 'meio', '', 'Eu sei. {n} suspira, mas não solta sua mão.', ''],
      ['Você que nunca pode', 'nao', '', '', 'Eu? {n} tira a cabeça do seu ombro.']]),
    M('Vocês passam pela rua onde conversaram pela primeira vez.', 'Você lembra o que me falou aqui?', [
      ['Lembrar palavra por palavra', 'sim', 'Você lembra mesmo! {n} para no meio da calçada.'],
      ['Inventar uma versão bem dramática', 'humor', '{n} entra na cena e faz o próprio papel.', 'Não foi nada disso, mas a sua é melhor.', 'Você esqueceu, né?'],
      ['Aqui? Achei que tinha sido em outra rua', 'nao', '', '', 'Foi aqui. {n} continua andando na frente.']]),
    M('Em casa, {n} coloca uma música baixinha e apaga a luz da sala.', 'Dança comigo antes de dormir?', [
      ['Dançar em silêncio até a música acabar', 'sim', 'A música acaba. Vocês continuam.'],
      ['Cantar no ouvido de {n}', 'ousado', '{n} arrepia e ri ao mesmo tempo.', 'Que voz é essa? {n} sorri.', '{n} se afasta um pouco. "Hoje eu só queria dançar."'],
      ['Tô só o pó, amanhã a gente dança', 'nao', '', '', 'Tá. {n} desliga a música.']]),
  ];

  UZ.DATA.encontros = {
    lugares, conversas, finais, finaisNamoro,
    sim: ['Bora! Só me dá um tempinho pra me arrumar.', 'Eu tava esperando você chamar.', 'Topo. Me passa o endereço.', 'Fechado! Já tô escolhendo a roupa.'],
    simNamoro: ['Com você? Sempre.', 'Até que enfim! Vamos.', 'Já tô calçando o tênis.'],
    nao: { 1: ['Ih, a gente mal se conhece ainda. Quem sabe mais pra frente.', 'Valeu o convite, mas hoje eu passo.'], 2: ['Hoje não vai rolar. Mas gostei de você ter chamado.', 'Tô sem cabeça pra sair hoje. Fica pra outro dia?'], 3: ['Queria muito, mas hoje eu não consigo. Me chama de novo?', 'Justo hoje eu tenho compromisso. Outro dia eu vou, prometo.'] },
    fim: {
      beijo: ['{n} segura seu rosto com as duas mãos. A cidade some por um instante.', 'Ninguém fala mais nada. O beijo acontece como se já estivesse combinado.', '{n} ri baixinho, chega perto e beija você.'],
      beijoNamoro: ['O beijo é conhecido, e mesmo assim parece o primeiro.', '{n} beija você no meio de uma frase. Você nem lembra qual era.'],
      morno: ['Um abraço rápido, um "a gente se fala". Foi bom, mas a faísca não veio.', '{n} se despede com um beijo no rosto. A noite foi legal, sem passar disso.'],
      ruim: ['{n} se despede de longe e já está olhando o celular. A noite não funcionou.', '"Acho que a gente não combinou muito hoje." {n} vai embora sem olhar pra trás.'],
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
