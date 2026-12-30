/* UNDERZ — Eventos dos ITENS: o Chapeleiro, as mensagens no meio da brisa, a viagem e a música misteriosa. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, I = UZ.Itens, E = (o) => UZ.DATA.events.push(Object.assign({ cooldown: 0, trigger: true }, o));

  UZ.DATA.brisa = {
    pede: ['Fala, Chapeleiro. O que tem hoje?', 'Salve. Manda a tabela?', 'Opa, tá com o quê aí?'],
    tabela: ['Pra você, sempre. Escolhe aí.', 'Chapéu cheio hoje. Olha a tabela.', 'Tá na mão. É só apontar.'],
    me: ['eu preciso te falar uma coisa... vc é a pessoa mais incrível q eu já conheci. serio', 'to olhando pro teto pensando em vc faz uns 40 min', 'se eu fizesse uma música agora ela teria seu nome. só seu nome. 3 minutos', 'vc sabe q eu gosto de vc né?? gosto mto. queria q vc tivesse aqui', 'escrevi 4 textos e apaguei. resumo: vc é foda, saudade'],
    bom: ['Para kkkk ❤ eu tava pensando em você também', 'Que mensagem foi essa... li três vezes. Amanhã a gente conversa pessoalmente?', 'Você é doido(a) kkkkk mas eu amei ler isso', 'Guardei essa. Não apaga, tá?'],
    ruim: ['São quatro da manhã. O que você tomou?', 'Não manda mais mensagem assim, por favor.', 'Cara... que vergonha alheia. Boa noite.', 'Se for pra falar comigo só nesse estado, nem fala.'],
  };

  E({ id: 'chapeleiro', cat: 'ilicito', title: 'Tá afim de comprar umas paradas?...',
    bind: (S) => { if (!S.flags.chapNpc) S.flags.chapNpc = UZ.Chars.make({ nome: 'Chapeleiro', role: 'contato', sub: 'ninguém sabe o nome dele', g: 'm', age: 41, look: { v: 2, g: 'm', pele: '#e48859', cabelo: { tipo: 6, cor: '#262223' }, barba: { tipo: 2, cor: '#262223' }, sobrancelha: '', olhos: '#4a2a17', roupas: { torso: 1202, pernas: 1055, calcados: 1074, cabeca: 1101, oculos: 1121, pescoco: 1148 } } }).id; return { npc: S.flags.chapNpc }; },
    text: () => 'Na saída do metrô, um cara de cartola encosta do seu lado sem olhar pra você. "Me chamam de Chapeleiro. Se um dia quiser sair um pouco daqui, eu tenho o caminho."',
    choices: [
      { t: 'Pegar o contato', fx: () => { I.conhecer(); return 'Ele some no meio da multidão. O contato do Chapeleiro apareceu no seu Zap. É só mandar mensagem.'; } },
      { t: 'Tô de boa', hint: 'Ele não te procura de novo', passive: true, fx: () => 'Ele toca na aba do chapéu e vai embora.' },
    ] });

  E({ id: 'brisa_mensagens', cat: 'amor', title: 'Mensagens na madrugada',
    text: (S, c) => `No meio da brisa, você mandou mensagens para ${UZ.Chars.name(c.npc)}.`,
    choices: [{ t: 'Ver a resposta', passive: true, fx: (S, c) => {
      const par = (UZ.Rel.get(c.npc) || {}).dating, r = I.mensagens(c.npc), acabou = par && !(UZ.Rel.get(c.npc) || {}).dating, v = Math.abs(r.d).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
      return `Você: "${r.me}". ${r.nome}: "${r.re}" ${r.bom ? `A relação subiu ${v} de coração.` : acabou ? 'Foi a gota d\'água: vocês terminaram.' : r.d ? `A relação caiu ${v} de coração.` : ''}`;
    } }] });

  E({ id: 'lsd_viagem', cat: 'viagem', title: 'A viagem',
    text: () => 'Você viajou pra bem... bem... longe e determinou que vai dar mais foco para:',
    choices: I.ATRIB.map((k) => ({ t: UZ.Attr.LABELS[k], passive: k === 'well', req: (S) => S.player.attrs[k] < 100 || 'Já está no máximo', fx: () => {
      I.maisUm(k);
      if (U.chance(I.chanceMusica)) UZ.Events.trigger('lsd_musica', {}, true);
      return `Você voltou. Alguma coisa ficou no lugar certo: +1 de ${UZ.Attr.LABELS[k]}.`;
    } })) });

  E({ id: 'lsd_musica', cat: 'viagem', title: 'De onde veio isso?',
    text: () => 'Enquanto você tava completamente chapado, você compôs uma música.',
    bind: () => ({ pid: I.musica().id }),
    choices: [{ t: 'Ver música', passive: true, fx: (S, c) => ({ text: 'O arquivo se chama "???". Você não lembra de nada. Só vai saber como ela é quando lançar.', projeto: c.pid }) }] });

  E({ id: 'misterio_saiu', cat: 'viagem', title: (S, c) => `"${c.nome}"`,
    text: (S, c) => `A música misteriosa saiu e agora dá pra ouvir: ${c.estilo}, tema ${c.tema}, qualidade ${c.q}. ${c.fim}`,
    choices: [{ t: 'Seguir a vida', passive: true, fx: () => 'Ela já está na sua discografia.' }] });
})(typeof window !== 'undefined' ? window : globalThis);
