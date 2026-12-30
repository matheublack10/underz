/* UNDERZ — SOCIAL: tudo que você publica e responde no Socialgram.
 * Mídia, texto, opinião, treta com nome e bajulação; curtir e comentar o post dos outros.
 * Todo post passa por Social.postar(id, {alvo, som, album, tema, leg}); o limite de posts com efeito é o mesmo do resto do jogo.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;
  const S = () => UZ.S(), ch = (k, v, w) => UZ.Attr.change(k, v, w || 'Post');
  const nome = (id) => UZ.Chars.name(id), pessoa = (x) => x.c.role !== 'contato';

  const TEMAS = {
    racismo: { nome: 'Racismo', resp: 1.3, buzz: 1.6, div: 0.2, l: ['Racismo não é opinião, é violência. E quem fica em cima do muro já escolheu lado.', 'O rap nasceu preto. Respeita quem abriu a porta que você atravessou.', 'Todo mundo ama a cultura preta. Falta amar a gente preta também.'] },
    mulheres: { nome: 'Mulheres sem espaço', resp: 1.2, buzz: 1.4, div: 0.22, l: ['Quantas mulheres tem no line-up do seu evento? Conta aí e fica com vergonha.', 'Mina não é cota de festival. É atração principal.', 'Tem muita mina rimando mais que o headliner e recebendo metade.'] },
    precos: { nome: 'Preço das produções', resp: 0.7, buzz: 1, div: 0.18, l: ['Beat, mix, capa, clipe. Fazer rap independente custa um aluguel por mês.', 'Querem qualidade de gravadora com cachê de coxinha.', 'Estúdio bom não pode ser privilégio de quem já tem dinheiro.'] },
    cache: { nome: 'Cachê de artista novo', resp: 0.8, buzz: 1.1, div: 0.25, l: ['Divulgação não paga boleto. Paga o cachê de quem tá começando.', 'Se o bar lucrou, o artista tem que receber. Simples.', 'Tocar de graça "pela visibilidade" já deu.'] },
    plataformas: { nome: 'Quanto o play paga', resp: 0.6, buzz: 1.2, div: 0.2, l: ['Mil plays e não dá pra comprar um salgado. Pensa nisso.', 'O app enriquece e quem escreve o verso conta moeda.', 'Compra o merch, cola no show. É isso que segura a gente.'] },
    periferia: { nome: 'Show na quebrada', resp: 1, buzz: 1, div: 0.14, l: ['Palco grande só no centro? A periferia também quer som bom e segurança.', 'A quebrada faz a cultura e pega duas conduções pra assistir ela.', 'Praça iluminada e tomada funcionando já é política cultural.'] },
    violencia: { nome: 'Abordagem na quebrada', resp: 1.2, buzz: 2, div: 0.4, l: ['Correr na rua à noite não devia ser suspeito dependendo do CEP.', 'Batalha de rima não é caso de polícia. É aula na praça.', 'Menor com caixa de som incomoda mais que buraco na rua. Estranho, né?'] },
    mente: { nome: 'Saúde mental', resp: 0.7, buzz: 0.7, div: 0.08, well: 1.5, l: ['Artista também cansa. Pedir ajuda não é fraqueza.', 'Nem todo dia é dia de corre. Descansar também é trampo.', 'Se tá pesado, fala com alguém. Eu falei e mudou.'] },
    jaba: { nome: 'Número comprado', resp: 0.5, buzz: 2.4, div: 0.5, l: ['Tem gente com milhão de play e trinta pessoas no show. Matemática estranha.', 'Compra número, não compra respeito.', 'Playlist paga não é hit. É propaganda.'] },
    novageracao: { nome: 'Trap novo e rap antigo', resp: 0.3, buzz: 2, div: 0.45, l: ['Velha guarda reclama, nova geração copia. No meio tem gente fazendo música boa.', 'Flow novo com letra vazia não me pega. Letra boa com flow morto também não.', 'Quem abriu caminho merece respeito. Quem chegou agora também.'] },
  };

  /* pega: o que precisa escolher antes de postar. trava(): motivo do bloqueio */
  const temSom = () => UZ.Music.playerSongs().length ? null : 'Você ainda não lançou nada.';
  const comClipe = () => Social.sons().filter((s) => s.clip).length || Object.values(S().projects).some((p) => p.clip && p.status !== 'cancelado');
  const TIPOS = {
    // ---- mídia
    dia: { f: 'midia', nome: 'Dia a dia', icon: 'camera', fans: 1, buzz: 0.3, l: ['Mais um dia de corre. Seguimos.', 'Café, caderno e beat. Rotina.', 'A quebrada em dia de sol é outra coisa.', 'Marmita na mochila e verso na cabeça.', 'Do portão pra fora é jogo.'] },
    hot: { f: 'midia', nome: 'Foto quente', icon: 'flame', fans: 1.6, buzz: 1.8, persona: 'extravagante', l: ['Calor de São Paulo, não julga.', 'O espelho pediu.', 'Dormi pouco e acordei assim.', 'Essa eu quase não postei.'] },
    amigo: { f: 'midia', nome: 'Foto com alguém', icon: 'users', pega: 'amigo', fans: 1, buzz: 0.5, l: ['{n} é família. Tamo junto sempre.', 'Eu e {n}. O resto é conversa.', 'Quem anda com {n} não anda só.', 'Dia bom é dia com {n}.'] },
    estudio: { f: 'midia', nome: 'No estúdio', icon: 'estudio', fans: 1.2, buzz: 0.8, persona: 'engajado', l: ['Madrugada no estúdio. Vem coisa aí.', 'Luz apagada, fone no talo.', 'Trigésimo take. Agora foi.', 'Não posso mostrar. Mas vou mostrar um pedacinho.'] },
    clipe: { f: 'midia', nome: 'Gravação de clipe', icon: 'eye', trava: () => (comClipe() ? null : 'Só depois de gravar um clipe.'), fans: 1.4, buzz: 1.2, l: ['Bastidor do clipe. Olha essa luz.', 'Doze horas de gravação pra três minutos de vídeo.', 'A rua toda virou cenário.'] },
    trailer: { f: 'midia', nome: 'Trailer do clipe', icon: 'play', trava: () => (comClipe() ? null : 'Só depois de gravar um clipe.'), fans: 1.6, buzz: 2, empurra: 1.05, l: ['15 segundos. O resto é no clipe.', 'Assiste até o final. Tem um detalhe.', 'Som no máximo pra ver esse trailer.'] },
    som: { f: 'midia', nome: 'Divulgar música', icon: 'music', pega: 'som', trava: temSom, fans: 1.2, buzz: 0.8, persona: 'comercial', empurra: 1.04, l: ['"{s}" tá no Musicton. Dá o play.', 'Usa "{s}" no seu vídeo que eu reposto.', 'Escrevi "{s}" num dia ruim. Ouve num dia bom.'] },
    album: { f: 'midia', nome: 'Divulgar EP ou álbum', icon: 'disco', pega: 'album', trava: () => (Social.albuns().length ? null : 'Você ainda não lançou um EP ou álbum.'), fans: 1.4, buzz: 1.2, persona: 'comercial', empurra: 1.03, l: ['"{s}" completo no Musicton. Ouve na ordem.', 'A capa de "{s}" tem um segredo. Acha aí.', 'Qual a melhor de "{s}"? Comenta.'] },
    skill: { f: 'midia', nome: 'Mostrar habilidade', icon: 'mic', fans: 1.2, buzz: 1, l: ['Um minuto de freestyle. Sem corte.', 'Pediram, tá aí: rima em cima de qualquer beat.', 'Aquecendo a voz. Imagina quente.', 'Speed flow sem respirar. Conta aí.'] },
    ostentacao: { f: 'midia', nome: 'Ostentar', icon: 'coroa', fans: 1.3, buzz: 1.5, persona: 'extravagante', l: ['Trabalhei pra isso. Não pedi licença.', 'Peça nova no armário. Quem pode, pode.', 'Do busão lotado pra isso aqui.'] },
    expor: { f: 'midia', nome: 'Expor alguém', icon: 'devil', pega: 'gente', perigo: 1, fans: 1.6, buzz: 4, persona: 'polemico', l: ['Achei esse vídeo de {n} aqui. Deixo ou apago?', '{n} esqueceu que eu tenho os prints.', 'Áudio de {n} falando mal de geral. Ouve até o fim.'] },
    // ---- texto
    humor: { f: 'texto', nome: 'Humor', icon: 'star', fans: 1.1, buzz: 1, l: ['Meu gerente acha que "corre" é desculpa. Meu gerente está certo.', 'Fiz um beat tão pesado que o busão atrasou.', 'Ensaio cancelado: o vizinho sabe rimar melhor.', 'Pix de cachê é igual sinal: você vê, mas não chega.', 'Meu maior feat foi com o boleto. Ele sempre volta.'] },
    tsom: { f: 'texto', nome: 'Falar de uma música', icon: 'music', pega: 'som', trava: temSom, fans: 1, buzz: 0.6, persona: 'comercial', empurra: 1.025, l: ['A segunda parte de "{s}" fala de uma pessoa real.', 'Escrevi "{s}" no fundo do ônibus.', 'Se "{s}" te pegou, manda pra alguém hoje.'] },
    talbum: { f: 'texto', nome: 'Falar de EP ou álbum', icon: 'disco', pega: 'album', trava: () => (Social.albuns().length ? null : 'Você ainda não lançou um EP ou álbum.'), fans: 1.1, buzz: 0.8, persona: 'comercial', empurra: 1.02, l: ['"{s}" é o que eu queria ter ouvido com 15 anos.', 'Ninguém entendeu a faixa 2 de "{s}" ainda.', 'Obrigado por cada play em "{s}". É sério.'] },
    opiniao: { f: 'texto', nome: 'Dar opinião', icon: 'chat', pega: 'tema', fans: 1.1, buzz: 0, persona: 'engajado', l: [] },
    falarmal: { f: 'texto', nome: 'Falar mal de alguém', icon: 'flame', pega: 'gente', perigo: 1, fans: 1.2, buzz: 2.2, persona: 'polemico', l: ['{n} fala muito e entrega pouco.', 'Nunca vi {n} cumprir um combinado.', 'Tirem o microfone de {n}, por favor.', '{n} só aparece quando tem câmera.'] },
    motivar: { f: 'texto', nome: 'Motivação', icon: 'foguete', fans: 1.1, buzz: 0.3, persona: 'engajado', l: ['Ninguém viu você ensaiando. Todo mundo vai ver você no palco.', 'Hoje cansou? Descansa. Só não larga.', 'Quem riu do começo vai pedir ingresso.', 'Um verso por dia. É assim que vira disco.'] },
    bajular: { f: 'texto', nome: 'Bajular artista', icon: 'heart', pega: 'artista', fans: 0.8, buzz: 0.6, persona: 'comercial', l: ['{n} mudou meu jeito de escrever. Referência.', 'Ouvindo {n} desde cedo. Fora de série.', 'Um dia eu divido palco com {n}. Anota.', '{n} não erra. Impressionante.'] },
    fas: { f: 'texto', nome: 'Agradecer aos fãs', icon: 'save', fans: 0.8, buzz: 0.2, persona: 'engajado', l: ['Li todos os comentários. Vocês são foda.', 'Sem vocês eu era só mais um caderno cheio.', 'Quem compartilha meu som: eu vejo. Valeu.'] },
    polemica: { f: 'texto', nome: 'Sem filtro', icon: 'bolt', perigo: 1, fans: 1.6, buzz: 3, persona: 'polemico', l: ['Metade da cena tá copiando a outra metade. Falei.', 'Tem artista grande que não aguenta 5 minutos numa batalha.', 'Prêmio da cena é marmelada e todo mundo sabe.'] },
    sumir: { f: 'texto', nome: 'Post misterioso', icon: 'moon', fans: 0.4, buzz: 1, persona: 'reservado', l: ['...', 'Volto quando for a hora.', 'Dia 12. Só isso.'] },
  };

  const TRETA = {
    indireta: { nome: 'Mandar indireta', diz: 'Todo mundo entende, ninguém prova', rel: -0.8, buzz: 1.6, risco: 0.12, l: ['Tem gente que fala muito e entrega pouco. Quem é, sabe.', 'Falso amigo é igual beat sem grave: parece bom até tocar alto.'] },
    meme: { nome: 'Fazer meme', diz: 'Se colar, a internet ri junto', rel: -1.1, buzz: 2.4, risco: 0.2, l: ['{n} tentando rimar no tempo: 📉', 'Encontrei {n} no dicionário. Tava em "quase".'] },
    papo: { nome: 'Chamar pelo nome', diz: 'Direto, sem volta', rel: -1.6, buzz: 3, risco: 0.3, l: ['{n}, para de mandar recado. Fala na minha cara.', 'O problema da cena tem nome: {n}.'] },
    prints: { nome: 'Soltar os prints', diz: 'Barulho alto e fama de X9', rel: -2.4, buzz: 4.2, risco: 0.45, l: ['Conversa com {n}, parte 1 de 7. Senta que é longo.', '{n} apagou as mensagens. Eu não.'] },
    freestyle: { nome: 'Rimar contra', diz: 'Ganha quem rima mais', rel: -1.4, buzz: 3.4, risco: 0.25, l: ['Trinta segundos pra {n}. Responde se tiver verso.', '{n}, escuta com calma. E com caderno na mão.'] },
  };
  const VOLTA = ['Tá precisando de atenção? Era só pedir.', 'Fala isso num palco comigo.', 'Quem é você mesmo?', 'Vou responder em forma de música.', 'Usando meu nome pra ganhar like. Clássico.', 'Guarda esse post. Vai envelhecer mal.'];

  const COMENTA = {
    concordar: { nome: 'Concordar', icon: 'check', l: ['Falou tudo.', 'É exatamente isso.', 'Assino embaixo.', 'Papo reto demais.'], r: ['Tamo junto!', 'Valeu pela força.', 'É isso, sem mais.'] },
    discordar: { nome: 'Discordar', icon: 'close', l: ['Discordo, com respeito.', 'Não é bem assim, hein.', 'Nessa eu não vou com você.', 'Tem outro lado aí.'], r: ['Cada um com sua visão.', 'Explica melhor então.', 'Beleza, mas eu mantenho.'] },
    zoar: { nome: 'Zoar', icon: 'star', l: ['Quem deixou você ter internet? kkkk', 'Printei pra rir amanhã.', 'Esse post tem cheiro de segunda-feira kkkk', 'Leu isso em voz alta antes? kkkk'], r: ['kkkkk respeita', 'Vai trabalhar kkkk', 'Olha quem fala'] },
    ofender: { nome: 'Ofender', icon: 'flame', l: ['Que papo fraco. Igual sua música.', 'Ninguém perguntou.', 'Vergonha alheia.', 'Apaga que ainda dá tempo.'], r: ['Vai procurar o que fazer.', 'Bloqueio é pouco pra você.', 'Marca hora e lugar no palco.'] },
  };

  const Social = {
    TIPOS, TEMAS, TRETA, COMENTA,
    sons: () => UZ.Music.playerSongs(),
    albuns: () => Object.values(S().projects).filter((p) => p.status === 'lancado' && p.type !== 'single' && (p.songIds || []).length).sort((a, b) => b.releaseDay - a.releaseDay),
    /** quem dá para escolher em cada tipo: [{id, c, lv}] */
    gente(k) {
      const l = UZ.Rel.contacts().filter(pessoa);
      if (k === 'amigo') return l.filter((x) => x.lv >= 1).sort((a, b) => b.lv - a.lv);
      if (k === 'inimigo') return l.filter((x) => x.lv < 0).sort((a, b) => a.lv - b.lv);
      if (k === 'artista') {
        const tem = new Set(l.map((x) => x.id)), grandes = UZ.Chars.activeArtists().slice().sort((a, b) => b.art.fans - a.art.fans);
        return l.filter((x) => x.c.art).concat(grandes.filter((c, i) => !tem.has(c.id) && (i < 25 || i % 5 === 0)).map((c) => ({ id: c.id, c, lv: 0 }))).sort((a, b) => b.c.art.fans - a.c.art.fans);
      }
      return l.slice().sort((a, b) => a.lv - b.lv);
    },
    /** chance de um artista te notar: a sua popularidade contra a dele, e a intimidade */
    nota(id) {
      const c = S().chars[id], a = S().player.attrs;
      return U.clamp(0.42 + (a.pop - UZ.Chars.artistPop(c)) / 75 + UZ.Rel.level(id) * 0.09 + a.resp / 500, 0.03, 0.92);
    },
    legendas(id, o = {}) {
      const T = TIPOS[id], l = id === 'opiniao' ? (TEMAS[o.tema] || TEMAS.racismo).l : T.l;
      const al = o.album && S().projects[o.album], so = o.som && S().songs[o.som];
      return l.map((t) => t.replace(/\{n\}/g, o.alvo ? nome(o.alvo) : 'alguém').replace(/\{s\}/g, al ? al.title : so ? so.t : 'meu som'));
    },
    /** conta o post do dia: [vale efeito?, força] */
    conta() {
      const s = S(); s.daily.posts = (s.daily.posts || 0) + 1;
      return [s.daily.posts <= UZ.CFG.ENERGY.freeLimits.posts, [1, 0.5, 0.25][s.daily.posts - 1] || 0.2];
    },
    publicou(post) { const s = S(); s.player.last.post = s.time.day; s.stats.posts = (s.stats.posts || 0) + 1; return post; },

    /** quem te segue vê a divulgação e dá play: conta no dia, na semana e no total */
    empurra(x, dim) {
      const s = S(), i = ((s.time.day % 7) + 7) % 7, n = Math.round(s.player.fans * UZ.CFG.MUSIC.postAlcance * dim * (0.5 + x.q / 120) * U.rf(0.8, 1.2) + U.ri(3, 15));
      x.tot += n; x.w += n; x.d7[i] += n; return n;
    },
    postar(id, o = {}) {
      const s = S(), p = s.player, a = p.attrs, T = TIPOS[id];
      if (!T) return { ok: false, msg: 'Escolha um tipo de post.' };
      const trava = T.trava && T.trava(); if (trava) return { ok: false, msg: trava };
      if (T.pega && !{ som: o.som, album: o.album, tema: o.tema }[T.pega] && !o.alvo) return { ok: false, msg: 'Falta escolher.' };
      const leg = Social.legendas(id, o), al = o.album && s.projects[o.album];
      const clipado = (id === 'clipe' || id === 'trailer') && Social.sons().find((x) => x.clip);
      const som = o.som ? s.songs[o.som] : al ? s.songs[al.songIds[0]] : clipado || null;
      const [vale, dim] = Social.conta();
      const post = Social.publicou(UZ.Media.post({ author: 'player', text: leg[(o.leg || 0) % leg.length], kind: id, midia: T.f === 'midia', song: som ? som.id : null, target: o.alvo || null }));
      const alvo = o.alvo && s.chars[o.alvo], diz = [];
      // consequências nas pessoas acontecem mesmo depois do limite do dia
      if (alvo) UZ.Rel.ensure(o.alvo, 0);
      if (id === 'expor' || id === 'falarmal') diz.push(...Social.atacou(post, o.alvo, id === 'expor' ? -2.6 : -1.3, id === 'expor' ? 0.4 : 0.25));
      if (!vale) return { ok: true, msg: 'Postado. O público já cansou de você hoje: sem efeito extra.' + (diz.length ? ' ' + diz.join(' ') : ''), post };

      ch('fans', Math.round((Math.pow(p.fans, 0.55) * 0.04 * T.fans * (1 + Math.max(0, p.buzz) / 40) + U.ri(1, 5)) * dim));
      if (T.buzz) ch('buzz', T.buzz * dim);
      if (T.persona) UZ.Attr.persona(T.persona, 1.6);
      let plays = 0;
      if (T.empurra) (al ? al.songIds.map((x) => s.songs[x]) : [som]).filter(Boolean).forEach((x) => { if (s.daily['promo_' + x.id]) return; s.daily['promo_' + x.id] = 1; x.pk = Math.round(x.pk * T.empurra + 12); plays += Social.empurra(x, dim); });
      const vistos = clipado ? UZ.YouClip.divulga(clipado, dim) : 0;
      if (vistos) diz.push(`Uns ${U.num(vistos)} seguidores foram ver o clipe.`);
      if (plays) diz.push(`Seus seguidores deram ${U.num(plays)} plays.`);

      if (id === 'amigo') {
        UZ.Rel.change(o.alvo, 0.22, 'Você postou uma foto junto'); post.comments.unshift({ who: alvo.nome, t: U.pick(['Tamo junto sempre ❤', 'Essa foto ficou braba', 'Me paga o direito de imagem kkkk']), k: 'bom', friend: o.alvo });
        if (alvo.art) { ch('fans', Math.round(Math.min(120, Math.pow(alvo.art.fans, 0.45) * 0.6) * dim), 'Público de ' + alvo.nome); diz.push(`Parte do público de ${alvo.nome} veio conhecer você.`); }
      } else if (id === 'hot') {
        const par = UZ.Rel.partner();
        if (par && U.chance(0.45)) { UZ.Rel.change(par.id, -0.25, 'Ciúme da foto'); UZ.Media.zap(par.id, 'Precisava mesmo postar aquela foto?', false, true, { k: 'ciume' }); diz.push(`${par.c.nome} não curtiu.`); }
        if (U.chance(0.3)) { ch('resp', -0.6, 'Foto quente'); diz.push('Teve gente falando que você largou a música.'); }
      } else if (id === 'skill') {
        const nota = a.skill + U.rf(-18, 18);
        if (nota > 55) { ch('resp', 1, 'Vídeo rimando'); ch('buzz', 1.5); diz.push('O vídeo rodou nos grupos de rap.'); } else if (nota > 28) { ch('resp', 0.4, 'Vídeo rimando'); diz.push('Elogiaram o flow.'); } else { ch('resp', -0.4, 'Vídeo rimando'); diz.push('Acharam que ainda falta treino.'); }
      } else if (id === 'opiniao') {
        const t = TEMAS[o.tema], ja = p.opinou = p.opinou || {}, novo = ja[o.tema] == null || s.time.day - ja[o.tema] > 12, f = (novo ? 1 : 0.3) * dim;
        ja[o.tema] = s.time.day; ch('buzz', t.buzz * f); if (t.well) ch('well', t.well * f, 'Desabafo');
        if (U.chance(U.clamp(t.div - a.resp / 400, 0.03, 0.6))) { ch('resp', -0.9 * f, 'Opinião: ' + t.nome); ch('fans', -Math.round(p.fans * 0.002), 'Opinião'); diz.push('A opinião dividiu o público.'); UZ.Events.trigger('polemica_repercute', {}); } else { ch('resp', t.resp * f, 'Opinião: ' + t.nome); diz.push(novo ? 'A cena respeitou a posição.' : 'Você já tinha falado disso há pouco.'); }
      } else if (id === 'bajular') {
        if (U.chance(Social.nota(o.alvo))) {
          UZ.Rel.change(o.alvo, 0.4, 'Elogio público'); ch('fans', Math.round(Math.min(200, Math.pow(alvo.art.fans, 0.5) * 0.35)), 'Resposta de ' + alvo.nome); ch('buzz', 1.2);
          post.comments.unshift({ who: alvo.nome, t: U.pick(['Pô, valeu demais pelo carinho!', 'Tô de olho no seu trampo também.', 'Respeito total. Bora trocar ideia.', '❤❤']), k: 'bom', friend: o.alvo });
          diz.push(`${alvo.nome} respondeu!`);
        } else { diz.push(`${alvo.nome} não respondeu.`); if (U.chance(0.35)) { ch('resp', -0.5, 'Puxou saco'); diz.push('Rolou piada de puxa-saco.'); } }
      } else if (id === 'humor') { if (U.chance(0.18)) { ch('fans', Math.round(10 + Math.pow(p.fans, 0.6) * 0.3), 'Piada viral'); diz.push('A piada foi longe.'); } } else if (id === 'motivar') { ch('well', 0.6, 'Motivação'); } else if (id === 'fas') { ch('well', 1, 'Carinho dos fãs'); } else if (id === 'sumir') p.buzz = Math.max(p.buzz, 2);
      else if (id === 'ostentacao') { if (a.life < 25) { ch('resp', -1.5, 'Ostentação sem lastro'); diz.push('Com o seu Life Style, virou piada.'); } else ch('pop', 0.4, 'Ostentação'); } else if (id === 'polemica') { const bom = U.chance(0.35 + a.resp / 250); ch('resp', bom ? 0.8 : -2, 'Polêmica'); diz.push(bom ? 'Muita gente concordou.' : 'Pegou mal na cena.'); if (U.chance(0.35)) UZ.Events.trigger('polemica_repercute', {}); }
      return { ok: true, msg: `${U.num(post.likes)} curtidas. ${diz.join(' ')}`.trim(), post, fx: true };
    },

    /** você atacou alguém em público: a relação cai, amigos em comum torcem o nariz e pode vir resposta */
    atacou(post, id, rel, risco) {
      const s = S(), c = s.chars[id], lv = UZ.Rel.level(id), diz = [];
      UZ.Rel.change(id, rel, post.kind === 'expor' ? 'Você expôs em público' : 'Você atacou em público', { hostile: true });
      if (lv >= 2) { ch('resp', -1.4, 'Atacou amizade'); diz.push('Falar mal de amigo pegou mal.'); UZ.Rel.friends(2).filter((x) => x.id !== id).slice(0, 3).forEach((x) => UZ.Rel.change(x.id, -0.15, 'Não gostou do ataque a ' + c.nome, { silent: true })); }
      if (U.chance(risco)) { ch('resp', -1.2, 'Treta'); diz.push('A internet ficou do lado de ' + c.nome + '.'); }
      const responde = c.art ? U.clamp(0.75 + (s.player.attrs.pop - UZ.Chars.artistPop(c)) / 80, 0.1, 0.9) : 0.7;
      if (U.chance(responde)) {
        UZ.Media.post({ author: id, text: U.pick(VOLTA), kind: 'indireta', target: 'player' }); diz.push(`${c.nome} respondeu no feed.`);
        if (U.chance(0.45)) UZ.Time.after(U.ri(1, 3), 'eventFollow', { id: 'treta_escala', ctx: { npc: id } });
      } else if (c.art) diz.push(`${c.nome} fingiu que não viu.`);
      return diz;
    },

    /** COMEÇAR TRETA: só com quem já é inimizade */
    treta(id, como, leg = 0) {
      const s = S(), T = TRETA[como], c = s.chars[id];
      if (!T || !c) return { ok: false, msg: 'Escolha quem e como.' };
      if (s.daily.treta) return { ok: false, msg: 'Uma treta por dia já é bastante.' };
      s.daily.treta = 1;
      const [vale, dim] = Social.conta(), t = T.l[leg % T.l.length].replace(/\{n\}/g, c.nome);
      const post = Social.publicou(UZ.Media.post({ author: 'player', text: t, kind: 'treta', target: id }));
      let risco = T.risco;
      if (como === 'freestyle') risco = U.clamp(0.75 - s.player.attrs.skill / 110 + (c.art ? c.art.skill / 260 : 0), 0.08, 0.8);
      const diz = Social.atacou(post, id, T.rel, risco);
      if (vale) { const peso = c.art ? 1 + UZ.Chars.artistPop(c) / 80 : 0.7; ch('buzz', T.buzz * dim * peso, 'Treta'); ch('fans', Math.round((4 + Math.pow(s.player.fans, 0.5) * 0.1) * peso * dim), 'Treta'); if (como === 'prints') ch('resp', -0.8, 'Fama de X9'); if (como === 'freestyle' && !diz.some((x) => x.startsWith('A internet'))) { ch('resp', 1.2, 'Rimou contra ' + c.nome); diz.unshift('Seu verso foi mais comentado.'); } }
      UZ.Attr.persona('polemico', 3); s.stats.tretas = (s.stats.tretas || 0) + 1;
      return { ok: true, msg: diz.join(' ') || 'A treta tá no ar.', post };
    },

    curtir(pid) {
      const s = S(), x = s.feed.find((f) => f.id === pid); if (!x) return { ok: false };
      x.gostei = !x.gostei; x.likes += x.gostei ? 1 : -1;
      if (x.gostei && !x.gosteiFx) { x.gosteiFx = 1; if (s.chars[x.author] && UZ.Rel.get(x.author) && (s.daily.curtidas = (s.daily.curtidas || 0) + 1) <= 6) UZ.Rel.change(x.author, 0.03, null, { silent: true }); }
      return { ok: true };
    },
    comentar(pid, k) {
      const s = S(), p = s.player, x = s.feed.find((f) => f.id === pid), C = COMENTA[k];
      if (!x || !C) return { ok: false, msg: 'Esse post sumiu.' };
      if (x.comentei) return { ok: false, msg: 'Você já comentou aqui.' };
      x.comentei = k; const n = (s.daily.coment = (s.daily.coment || 0) + 1), vale = n <= 5;
      const meu = { who: p.artName, t: U.pick(C.l), eu: 1 }; const novos = [meu];
      const c = s.chars[x.author]; let msg = 'Comentário no ar.';
      if (c) {
        const lv = UZ.Rel.level(x.author), T = c.traits || {}, ve = c.art ? U.chance(Social.nota(x.author) + (k === 'ofender' ? 0.15 : 0)) : U.chance(0.75);
        let d = { concordar: 0.12, discordar: T.ego > 0.6 ? -0.2 : -0.05, zoar: lv >= 2 || T.humor > 0.6 ? 0.1 : -0.2, ofender: -0.9 }[k];
        if (x.target === 'player' && k === 'concordar') d = 0.4;
        if (ve || k === 'ofender') {
          if (vale || k === 'ofender') { UZ.Rel.ensure(x.author, 0); UZ.Rel.change(x.author, d, { concordar: 'Apoiou no Socialgram', discordar: 'Discordou em público', zoar: 'Zoou no Socialgram', ofender: 'Ofendeu em público' }[k], { silent: d > 0, hostile: k === 'ofender' }); }
          if (ve) novos.push({ who: c.nome, t: k === 'zoar' && d < 0 ? 'Não achei graça.' : U.pick(C.r), k: d < 0 ? 'ruim' : 'bom', friend: x.author });
          msg = ve ? `${c.nome} respondeu.` : `${c.nome} viu e guardou.`;
        } else msg = c.art ? `${c.nome} nem viu.` : msg;
      }
      x.comments.unshift(...novos);
      if (vale) {
        if (k === 'ofender') { ch('buzz', 0.8, 'Bate-boca'); ch('resp', -0.5, 'Bate-boca'); UZ.Attr.persona('polemico', 1); if (c && U.chance(0.25)) UZ.Time.after(1, 'eventFollow', { id: 'treta_escala', ctx: { npc: x.author } }); } else if (k === 'zoar') ch('buzz', 0.3, 'Comentário'); else if (k === 'discordar') { ch('buzz', 0.4, 'Comentário'); ch('resp', U.chance(0.35 + p.attrs.resp / 180) ? 0.25 : -0.25, 'Discordou em público'); } else UZ.Attr.persona('engajado', 0.4);
        if (k !== 'ofender' && U.chance(0.35)) ch('fans', U.ri(1, 4) + Math.round(Math.sqrt(p.fans) * 0.03), 'Comentário');
      }
      return { ok: true, msg };
    },
  };
  UZ.Social = Social;

  // ======================= CORRES (atividade ilícita, sempre abstrata) =======================
  /* pe = corres feitos para liberar; paga/calor = faixa; cai = chance base de dar errado; perde = prejuízo quando dá */
  const CORRES = {
    olheiro: { nome: 'Olheiro', icon: 'eye', pe: 0, en: 1, paga: [120, 320], calor: [4, 9], cai: 0.07, well: -1.2, deu: 'Noite parada. Você recebeu e foi embora.' },
    entrega: { nome: 'Entrega fechada', icon: 'send', pe: 0, en: 2, paga: [350, 900], calor: [9, 16], cai: 0.13, well: -2, deu: 'Entregou sem perguntar o que era.' },
    trafico: { nome: 'Tráfico', icon: 'moon', pe: 3, en: 3, paga: [900, 2400], calor: [16, 28], cai: 0.2, well: -3.5, deu: 'O dinheiro veio rápido. O sono, não.' },
    furto: { nome: 'Furto', icon: 'cadeado', pe: 2, en: 2, paga: [500, 1700], calor: [12, 20], cai: 0.22, well: -3, resp: -0.4, deu: 'Ninguém viu. Você viu.' },
    roubo: { nome: 'Roubo', icon: 'bolt', pe: 6, en: 3, paga: [1500, 5200], calor: [24, 38], cai: 0.33, well: -6, resp: -1, deu: 'Deu certo e a mão ainda treme.' },
    carga: { nome: 'Roubo de carga', icon: 'car', pe: 12, en: 4, paga: [6000, 19000], calor: [36, 55], cai: 0.42, well: -9, resp: -1.5, deu: 'Dinheiro que não dá pra explicar pra ninguém.' },
  };
  const Corre = {
    TIPOS: CORRES,
    feitos: () => S().stats.corres || 0,
    /** dias desde o último corre (infinito para quem nunca fez) */
    dias: () => { const s = S(), d = (s.player.last || {}).corre; return !Corre.feitos() || d == null ? Infinity : s.time.day - d; },
    risco(k) { const p = S().player; return U.clamp(CORRES[k].cai + (p.heat || 0) / 260 + (p.attrs.pop > 40 ? 0.05 : 0) - Math.min(0.08, Corre.feitos() * 0.004), 0.03, 0.85); },
    trava(k) { const C = CORRES[k], n = C.pe - Corre.feitos(), d = S().daily; return n > 0 ? `Faltam ${n} ${n === 1 ? 'corre' : 'corres'} para confiarem em você.` : d.corre ? 'Já deu por hoje.' : S().player.energy < C.en ? 'Sem energia.' : null; },
    fazer(k) {
      const s = S(), p = s.player, C = CORRES[k], t = Corre.trava(k); if (t) return { ok: false, msg: t };
      const r = Corre.risco(k); if (!UZ.Time.spend(C.en, 'Corre')) return { ok: false, msg: 'Sem energia.' };
      s.daily.corre = 1; s.stats.corres = Corre.feitos() + 1; p.last.corre = s.time.day; UZ.World.contatoCorre();
      const caiu = U.chance(r); p.heat = Math.min(100, (p.heat || 0) + U.rf(...C.calor) * (caiu ? 1.5 : 1)); ch('well', C.well * (caiu ? 1.8 : 1), 'Tensão do corre'); if (C.resp) ch('resp', C.resp, 'Corre por fora');
      if (caiu) {
        if (U.chance(0.35 + C.cai)) { UZ.Events.trigger('flagrante', {}, true); p.heat = Math.max(0, p.heat - 40); return { ok: true, bad: true, msg: 'Deu errado. Você foi levado para prestar depoimento.' }; }
        const v = Math.round(Math.min(Math.max(0, p.money), U.rf(...C.paga) * 0.6)); if (v) UZ.Econ.tx(-v, 'ilicito', 'Prejuízo de corre'); return { ok: true, bad: true, msg: `Deu errado. Você saiu no prejuízo: -${U.money(v)}.` };
      }
      const v = Math.round(U.rf(...C.paga)); UZ.Econ.tx(v, 'ilicito', C.nome); UZ.Events.maybe('corre', { v });
      return { ok: true, msg: `${C.deu} +${U.money(v)}.` };
    },
    custoBaixar: () => Math.round((200 + (S().player.heat || 0) * 25) / 50) * 50,
    baixar() { const s = S(), v = Corre.custoBaixar(); if ((s.player.heat || 0) < 5) return { ok: false, msg: 'Ninguém está de olho em você.' }; if (!UZ.Econ.canAfford(v)) return { ok: false, msg: 'Sem grana para o advogado.' }; UZ.Econ.tx(-v, 'outros', 'Advogado'); s.player.heat = Math.max(0, s.player.heat - 35); return { ok: true, msg: 'O advogado resolveu parte da bronca. Seu nome esfriou.' }; },
  };
  UZ.Corre = Corre;
})(typeof window !== 'undefined' ? window : globalThis);
