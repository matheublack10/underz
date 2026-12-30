/* UNDERZ — Eventos de CARREIRA, MÍDIA, RIVALIDADE, MOB e NEGÓCIOS.
 * Agressividade nunca garante respeito: contexto, histórico, personalidade
 * e resultado do minigame modificam as consequências (GDD p.12).
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, X = UZ.EX;
  const E = (o) => UZ.DATA.events.push(o);
  const pk = (a) => U.pick(a);
  const lastSong = () => UZ.Music.playerSongs()[0];
  const fight = (c, extra) => ({ type: 'fight', npc: c.npc, public: true, startedBy: 'player', ...extra });

  /** som coletivo ainda em produção: a MOB não pede outro enquanto ele não sai */
  const somDaMob = () => Object.values(UZ.S().projects).some((p) => p.mob && p.status === 'producao');
  /** marca o projeto como da MOB, que já traz o beat pronto */
  const daMob = (pj) => { const m = UZ.Mob.mine(); pj.mob = true; pj.tracks[0].beat = { src: 'gift', q: Math.round(U.clamp(38 + (m ? m.rep : 0) * 0.4, 38, 80)), status: 'pronto', from: m ? m.nome : '' }; };

  // ======================= MÚSICA / CARREIRA =======================
  E({
    id: 'produtor_abandona', cat: 'carreira', title: 'O produtor sumiu', trigger: true, cooldown: 0,
    text: (S, c) => `${X.n(c.npc)} mandou: "Mano(a), não vou conseguir entregar o beat. Surgiu um trampo maior." O projeto travou.`,
    choices: [
      { t: 'Oferecer pagar o dobro', req: (S, c) => { const t = UZ.Music.findTrack(c.pid, c.tid); return (t && UZ.Econ.canAfford(t.beat.price || 200)) || 'Sem grana'; }, fx: (S, c) => { const t = UZ.Music.findTrack(c.pid, c.tid); UZ.Econ.tx(-(t.beat.price || 200), 'profissionais', 'Bônus para o produtor'); t.beat.status = 'pronto'; return X.fx({ rel: [[c.npc, 0.3]] }) + ' · Ele(a) entregou, meio a contragosto.'; } },
      { t: 'Pedir reembolso e procurar outro', passive: true, fx: (S, c) => { const t = UZ.Music.findTrack(c.pid, c.tid); if (t) { if (t.beat.price) UZ.Econ.tx(Math.round(t.beat.price / 2), 'profissionais', 'Reembolso parcial'); t.beat = null; } return X.fx({ rel: [[c.npc, -0.8]] }) + ' · A faixa voltou para a etapa de beat.'; } },
      { t: 'Expor o produtor nas redes', fx: (S, c) => { const t = UZ.Music.findTrack(c.pid, c.tid); if (t) t.beat = null; return X.fx({ rel: [[c.npc, -2.2, true]], buzz: 2, resp: -0.5, persona: { polemico: 2 } }); } },
    ],
  });
  E({
    id: 'artista_compartilha', cat: 'carreira', title: 'Repost de peso', weight: 1.6, cooldown: 70,
    cond: (S) => { const s = lastSong(); return s && S.time.day - s.r < 50; },
    bind: () => { const big = U.pick(UZ.Chars.activeArtists().filter((c) => c.art.tier <= 1)); return big ? { npc: big.id, sid: lastSong().id } : null; },
    text: (S, c) => `${X.n(c.npc)}, um dos nomes grandes da cena, compartilhou "${S.songs[c.sid].t}" com a legenda: "${pk(['Ouçam isso.', 'O futuro tá aí.', 'Que som, hein?'])}"`,
    choices: [
      { t: 'Agradecer publicamente', fx: (S, c) => { S.songs[c.sid].pk += Math.round(UZ.Chars.get(c.npc).art.fans * 0.01); UZ.Rel.ensure(c.npc, 0); return X.fx({ fans: Math.round(UZ.Chars.get(c.npc).art.fans * 0.004), buzz: 5, rel: [[c.npc, 0.8]], persona: { engajado: 1 } }); } },
      { t: 'Aproveitar e pedir um feat na DM', fx: (S, c) => { UZ.Rel.ensure(c.npc, 0); const ok = X.roll(0.25 + X.a().resp / 200); S.songs[c.sid].pk += Math.round(UZ.Chars.get(c.npc).art.fans * 0.01); return X.fx({ fans: Math.round(UZ.Chars.get(c.npc).art.fans * 0.004), buzz: 4, rel: [[c.npc, ok ? 1.2 : -0.2]] }) + (ok ? ' · Respondeu: "Bora fazer algo."' : ' · Visualizou e não respondeu.'); } },
      { t: 'Fingir que nem viu (manter a pose)', fx: (S, c) => X.fx({ fans: Math.round(UZ.Chars.get(c.npc).art.fans * 0.003), buzz: 3, persona: { reservado: 1 } }) },
    ],
  });
  E({
    id: 'convite_cypher', cat: 'carreira', title: 'Convite para cypher', weight: 1.6, cooldown: 50,
    cond: () => X.a().skill > 22,
    text: () => `Um canal de cyphers chamou você para gravar com mais ${U.ri(3, 6)} MCs. Sem cachê, mas o canal tem muitas views.`,
    choices: [
      { t: 'Aceitar e escrever o melhor verso da vida', req: () => X.p().energy >= 1 || 'Sem energia hoje', fx: () => { X.p().energy -= 1; const q = X.a().skill + U.rf(-10, 15); return q > 45 ? X.fx({ fans: U.ri(150, 600), resp: 2, skill: 0.4, buzz: 3 }) + ' · Seu verso foi o mais comentado.' : X.fx({ fans: U.ri(40, 120), resp: 0.4, skill: 0.4 }) + ' · Verso honesto, nada demais.'; } },
      { t: 'Recusar: não grava sem cachê', fx: () => X.fx({ resp: -0.3 }) },
    ],
  });
  E({
    id: 'bloqueio_criativo', cat: 'musica', title: 'Bloqueio criativo', weight: 1.5, cooldown: 60,
    cond: (S) => Object.values(S.projects).some((p) => p.status === 'producao') && X.a().well < 48,
    text: () => 'Você senta para escrever e nada sai. Página em branco há horas.',
    choices: [
      { t: 'Sair para andar e observar a cidade', fx: () => X.fx({ well: 3, skill: 0.2 }) },
      { t: 'Forçar até sair alguma coisa', fx: () => X.fx({ well: -3, skill: 0.3 }) },
      { t: 'Ouvir discos antigos e estudar referências', fx: () => X.fx({ skill: 0.5, well: 1 }) },
    ],
  });
  E({
    id: 'musica_vazou', cat: 'musica', title: 'Vazou!', weight: 1, cooldown: 120,
    cond: (S) => Object.values(S.projects).some((p) => p.status === 'producao' && p.tracks.some((t) => t.vocal != null)),
    bind: (S) => { const pj = Object.values(S.projects).find((p) => p.status === 'producao' && p.tracks.some((t) => t.vocal != null)); return { pid: pj.id }; },
    text: (S, c) => `Uma faixa inacabada de "${S.projects[c.pid].title}" vazou num grupo e está rodando.`,
    choices: [
      { t: 'Abraçar o hype e postar trecho oficial', fx: () => X.fx({ buzz: 5, fans: U.ri(80, 300) }) + ' · O público ficou ansioso pelo projeto.' },
      { t: 'Ficar furioso(a) e caçar o culpado', fx: () => X.fx({ well: -4, buzz: 2, persona: { polemico: 1 } }) },
      { t: 'Ignorar', passive: true, fx: () => X.fx({ buzz: 2 }) },
    ],
  });
  E({
    id: 'acusacao_plagio', cat: 'musica', title: 'Acusação de plágio', weight: 0.8, cooldown: 200,
    cond: (S) => { const s = lastSong(); return s && S.time.day - s.r < 30 && X.a().pop > 18; },
    bind: () => { const a = U.pick(UZ.Chars.activeArtists().filter((c) => c.art.tier >= 2)); return a ? { npc: a.id } : null; },
    text: (S, c) => `${X.n(c.npc)} diz que o refrão do seu último som copia uma música dele(a).`,
    choices: [
      { t: 'Mostrar o processo de criação (prints e áudios)', fx: (S, c) => X.roll(0.75) ? X.fx({ resp: 1.5, rel: [[c.npc, -0.4, true]] }) + ' · A internet ficou do seu lado.' : X.fx({ resp: -1.5 }) + ' · Ninguém se convenceu.' },
      { t: 'Propor dividir créditos', fx: (S, c) => X.fx({ resp: -0.5, rel: [[c.npc, 0.8]] }) },
      { t: 'Atacar de volta', fx: (S, c) => X.fx({ rel: [[c.npc, -1.8, true]], buzz: 3, resp: -1, persona: { polemico: 2 } }) },
    ],
  });
  E({
    id: 'radio_comunitaria', cat: 'midia', title: 'Rádio comunitária', weight: 1.4, cooldown: 80,
    cond: () => UZ.Music.playerSongs().length > 0,
    text: () => 'A rádio comunitária do bairro quer você ao vivo para falar do seu som.',
    choices: [
      { t: 'Ir e cantar à capela', fx: () => X.fx({ resp: 1.2, fans: U.ri(30, 90), persona: { engajado: 1 } }) },
      { t: 'Mandar só a música', fx: () => X.fx({ fans: U.ri(10, 30) }) },
    ],
  });
  E({
    id: 'podcast', cat: 'midia', title: 'Convite para podcast', weight: 1.4, cooldown: 70,
    cond: () => X.a().pop > 24,
    text: () => `O podcast "${pk(['Papo de Laje', 'Mesa da Cena', 'Fone no Ouvido Cast', 'Microfone Aberto'])}" quer você num episódio de duas horas.`,
    choices: [
      { t: 'Falar a real sobre a cena, sem filtro', fx: () => X.roll(0.5 + X.a().resp / 250) ? X.fx({ resp: 2, buzz: 4, persona: { polemico: 2 } }) + ' · Cortes viralizaram.' : X.fx({ resp: -2.5, buzz: 5, persona: { polemico: 3 } }) + ' · Uma fala sua foi tirada de contexto.' },
      { t: 'Contar sua história com humildade', fx: () => X.fx({ resp: 1, fans: Math.round(X.p().fans * 0.02), persona: { engajado: 1, reservado: 1 } }) },
      { t: 'Focar em divulgar o lançamento', fx: () => { const s = lastSong(); if (s) s.pk = Math.round(s.pk * 1.08); return X.fx({ fans: Math.round(X.p().fans * 0.015), persona: { comercial: 2 } }); } },
    ],
  });
  E({
    id: 'substituir_festival', cat: 'carreira', title: 'Convite de última hora', weight: 1.2, cooldown: 90,
    cond: (S) => X.a().pop > 28 && !UZ.Time.busyDay(S.time.day + 1),
    text: () => 'Um artista cancelou e a produção de um festival precisa de alguém AMANHÃ. Cachê dobrado.',
    choices: [
      { t: 'Topar', fx: (S) => { const fee = UZ.Career.showFee(3) * 2; UZ.Time.addCommitment({ day: S.time.day + 1, kind: 'show', title: 'Show (substituição): Arena Periferia Viva', ref: 'sub', data: { tier: 3, poi: 'l_festival', fee, crowd: U.ri(1500, 3500) }, energy: 3, where: 'l_festival', important: true }); return `Show marcado para amanhã. Cachê: ${U.money(fee)}.`; } },
      { t: 'Recusar: sem tempo para ensaiar', passive: true, fx: () => '' },
    ],
  });
  E({
    id: 'musica_sem_credito', cat: 'musica', title: 'Usaram seu som sem pedir', weight: 1, cooldown: 200,
    cond: () => UZ.Music.playerSongs().some((s) => s.tot > 5000),
    text: () => 'Uma loja de roupas usou sua música num anúncio sem autorização nem crédito.',
    choices: [
      { t: 'Notificar via advogado', fx: () => { X.later(U.ri(20, 40), 'acordo_credito', {}); return 'Notificação enviada. Agora é esperar.'; } },
      { t: 'Expor a marca nas redes', fx: () => X.fx({ buzz: 4, resp: 1.2, fans: U.ri(50, 200) }) },
      { t: 'Deixar pra lá: é divulgação', passive: true, fx: () => X.fx({ fans: U.ri(20, 60), resp: -0.3 }) },
    ],
  });
  E({ id: 'acordo_credito', cat: 'musica', title: 'Acordo fechado', trigger: true, notice: true, cooldown: 0, tone: 'good', text: () => 'A loja fez um acordo para encerrar o caso.', fx: () => X.fx({ money: [U.ri(1500, 4000), 'outros', 'Acordo de direitos autorais'] }) });
  E({
    id: 'critico_detona', cat: 'midia', title: 'Crítica pesada', weight: 3, cooldown: 30,
    cond: (S) => { const s = lastSong(); return s && S.time.day - s.r < 10 && s.q < 45; },
    text: () => `Um crítico escreveu: "${pk(['Falta tudo: letra, beat e personalidade.', 'Mais um lançamento genérico.', 'Promessa que ainda não se cumpriu.'])}"`,
    choices: [
      { t: 'Ler com atenção e aprender', fx: () => X.fx({ skill: 0.8, well: -2 }) },
      { t: 'Responder com ironia', fx: () => X.fx({ buzz: 2, resp: -0.6, persona: { polemico: 1 } }) },
      { t: 'Ignorar', passive: true, fx: () => X.fx({ well: -1 }) },
    ],
  });
  E({ id: 'critico_elogia', cat: 'midia', title: 'A crítica amou', weight: 3, cooldown: 30, notice: true, tone: 'good', cond: (S) => { const s = lastSong(); return s && S.time.day - s.r < 10 && s.q >= 72; }, text: () => 'Um blog respeitado colocou seu lançamento entre os destaques do mês.', fx: () => X.fx({ resp: 2, fans: U.ri(80, 300) }) });
  E({
    id: 'viralizou', cat: 'carreira', title: 'VIRALIZOU', trigger: true, cooldown: 20,
    text: (S, c) => `"${S.songs[c.sid].t}" virou trend. Gente que nunca ouviu falar de você está cantando o refrão.`,
    choices: [
      { t: 'Surfar: postar sem parar e fazer lives', fx: () => X.fx({ buzz: 6, fans: Math.round(X.p().fans * 0.08), persona: { comercial: 2, engajado: 1 }, well: -2 }) },
      { t: 'Investir R$ 1.000 em divulgação agora', req: () => UZ.Econ.canAfford(1000) || 'Sem grana', fx: (S, c) => { S.songs[c.sid].pk += 1000 * 2; return X.fx({ money: [-1000, 'divulgacao', 'Impulsionar viral'], buzz: 4, fans: Math.round(X.p().fans * 0.05) }); } },
      { t: 'Manter a calma e seguir o plano', fx: () => X.fx({ resp: 1, persona: { reservado: 2 } }) },
    ],
  });
  E({
    id: 'musica_antiga_volta', cat: 'carreira', title: 'Do fundo do baú', trigger: true, cooldown: 30,
    text: (S, c) => `"${S.songs[c.sid].t}", lançada em ${U.fmtDate(S.songs[c.sid].r, { seco: true })} ${U.year(S.songs[c.sid].r)}, voltou a tocar em todo lugar.`,
    choices: [
      { t: 'Fazer um remix rápido', fx: () => X.fx({ buzz: 4, fans: Math.round(X.p().fans * 0.04) }) },
      { t: 'Contar a história da música nas redes', fx: () => X.fx({ resp: 1, buzz: 2, persona: { engajado: 1 } }) },
      { t: 'Só agradecer', passive: true, fx: () => X.fx({ buzz: 2 }) },
    ],
  });
  E({
    id: 'diss_repercussao', cat: 'rival', title: 'A diss chegou nele(a)', trigger: true, cooldown: 0,
    text: (S, c) => `Sua diss contra ${X.n(c.npc)} está rodando${X.conhecido() ? '. Todo mundo espera a resposta.' : ' entre quem acompanha vocês. Falta a resposta.'}`,
    choices: [
      { t: 'Ver o que acontece', passive: true, fx: (S, c) => {
        const pj = S.projects[c.pid], rv = UZ.Chars.get(c.npc);
        const my = pj ? pj.q : 50, their = rv.art ? rv.art.skill + U.rf(-10, 10) : 40 + U.rf(-10, 10);
        if (my > their) { const r = X.fx({ resp: 5, pop: 4, buzz: 5, well: -2 }); UZ.Media.news('treta', `${X.p().artName} vence a guerra de diss contra ${rv.nome}`, 'Público decretou o vencedor.'); return 'Sua diss foi considerada superior. ' + r; }
        if (rv.art) UZ.Music.npcRelease(rv, { day: S.time.day, theme: 'diss', target: 'player' });
        return 'Ele(a) respondeu com uma diss mais forte. ' + X.fx({ resp: -2, pop: 2, buzz: 4, well: -4 });
      } },
    ],
  });
  E({
    id: 'indicacao_premio', cat: 'carreira', title: 'Indicação!', trigger: true, cooldown: 0, notice: true, tone: 'good', app: 'carreira',
    text: (S, c) => `Você foi indicado(a) ao ${UZ.DATA.awardsName}: ${c.cats}. A cerimônia está na sua agenda.`, fx: () => X.fx({ well: 6, buzz: 4 }),
  });
  E({
    id: 'lancamento_sucesso', cat: 'carreira', title: 'Semana de estreia acima do esperado', trigger: true, cooldown: 0,
    text: (S, c) => `"${c.title}" fez ${U.num(c.streams)} streams na primeira semana. ${X.conhecido() ? 'Produtores e casas de show estão de olho.' : 'Para o seu tamanho, é muita coisa. Uns bares já perguntaram de você.'}`,
    choices: [
      { t: 'Marcar uma turnê de shows', fx: () => { UZ.Career.generateShowInvites(UZ.S().time.day, 2.2); return 'Novos convites de show na aba Carreira.'; } },
      { t: 'Voltar ao estúdio enquanto o ferro tá quente', fx: () => X.fx({ skill: 0.4, buzz: 2 }) + ' · A inspiração tá em alta.' },
      { t: 'Celebrar com a família e amigos', fx: () => { UZ.Rel.friends(3).slice(0, 4).forEach((x) => UZ.Rel.change(x.id, 0.3, 'Celebração', { silent: true })); return X.fx({ well: 6 }); } },
    ],
  });
  E({
    id: 'lancamento_flop', cat: 'carreira', title: 'O lançamento não decolou', trigger: true, cooldown: 0,
    text: (S, c) => `"${c.title}" fez só ${U.num(c.streams)} streams na primeira semana. Abaixo do que você esperava.`,
    choices: [
      { t: 'Investir R$ 500 em divulgação tardia', req: () => UZ.Econ.canAfford(500) || 'Sem grana', fx: (S, c) => { const s = S.songs[c.sid]; if (s) s.pk += 500 * 3; return X.fx({ money: [-500, 'divulgacao', 'Divulgação tardia'] }) + ' · Ganhou um fôlego.'; } },
      { t: 'Aceitar e aprender', fx: () => X.fx({ skill: 0.5, well: -2 }) },
      { t: 'Culpar o algoritmo publicamente', fx: () => X.fx({ resp: -0.8, buzz: 1.5, persona: { polemico: 1 }, well: -1 }) },
    ],
  });
  E({
    id: 'gravadora_cobra', cat: 'carreira', title: 'Cobrança da gravadora', trigger: true, cooldown: 60,
    text: (S, c) => `${S.orgs[c.labelId].nome}: "O contrato prevê lançamentos e você está atrasado(a). Precisamos de música."`,
    choices: [
      { t: 'Prometer um lançamento em 30 dias', fx: (S) => { X.later(35, 'gravadora_confere', {}); return 'Prazo dado. Eles vão conferir.'; } },
      { t: 'Negociar mais prazo', fx: () => X.roll(0.5) ? 'Conseguiu mais 60 dias.' : X.fx({ resp: -0.5, well: -3 }) + ' · Clima ruim com a gravadora.' },
      { t: 'Ignorar', passive: true, fx: (S) => { if (S.player.labelDeal) S.player.labelDeal.marketing = Math.max(1, S.player.labelDeal.marketing - 0.3); return X.fx({ well: -2 }) + ' · A gravadora cortou parte do seu marketing.'; } },
    ],
  });
  E({
    id: 'gravadora_confere', cat: 'carreira', title: 'Prazo vencido', trigger: true, cooldown: 0,
    cond: (S) => S.player.labelDeal && S.time.day - (S.player.last.release ?? -999) > 35,
    text: () => 'Você não lançou nada no prazo combinado. A gravadora quer rescindir.',
    choices: [
      { t: 'Aceitar a rescisão', passive: true, fx: () => { UZ.Career.endDeal('obrigações não cumpridas'); return X.fx({ resp: -1.5, well: -4 }); } },
      { t: 'Implorar mais uma chance', fx: () => X.roll(0.35) ? 'Ganhou mais uma chance. Não desperdice.' : (UZ.Career.endDeal('obrigações não cumpridas'), X.fx({ resp: -2, well: -6 })) },
    ],
  });
  E({
    id: 'contrato_fim', cat: 'carreira', title: 'Fim do contrato', trigger: true, cooldown: 30,
    text: (S, c) => `O contrato com ${S.orgs[c.labelId].nome} chegou ao fim.`,
    choices: [
      { t: 'Renovar (nova proposta)', fx: (S, c) => { const id = c.labelId; UZ.Career.endDeal('fim de contrato'); UZ.Career.labelOffer(id); return 'Eles mandaram uma nova proposta na aba Carreira.'; } },
      { t: 'Seguir independente', passive: true, fx: () => { UZ.Career.endDeal('fim de contrato'); return X.fx({ resp: 1, persona: { reservado: 1 } }); } },
    ],
  });
  E({
    id: 'jurado_batalha', cat: 'carreira', title: 'Convite para jurado(a)', weight: 1.2, cooldown: 90,
    cond: () => X.a().resp >= 38,
    valor: () => X.fama(300, 0.7),
    text: () => 'Uma batalha tradicional quer você como jurado(a) da final.',
    choices: [
      { t: (S, c) => `Aceitar (${U.money(c.v || 300)})`, fx: (S, c) => X.fx({ money: [c.v || 300, 'batalha', 'Jurado(a) de batalha'], resp: 1.2, fans: U.ri(30, 120) }) },
      { t: 'Recusar', passive: true, fx: () => '' },
    ],
  });
  E({
    id: 'workshop_convite', cat: 'carreira', title: 'Dar uma oficina', weight: 1.2, cooldown: 90,
    cond: () => X.a().resp >= 32 && X.a().skill >= 38,
    valor: () => X.fama(800, 0.6),
    text: (S, c) => `Um centro cultural oferece ${U.money(c.v)} para você dar uma oficina de escrita para jovens.`,
    choices: [
      { t: 'Aceitar (1 de energia)', req: () => X.p().energy >= 1 || 'Sem energia hoje', fx: (S, c) => { X.p().energy -= 1; return X.fx({ money: [c.v || 800, 'show', 'Oficina de escrita'], resp: 1.5, well: 3, persona: { engajado: 2 } }); } },
      { t: 'Recusar', passive: true, fx: () => '' },
    ],
  });
  E({
    id: 'sample_problema', cat: 'musica', title: 'Problema com sample', weight: 1, cooldown: 150,
    cond: (S) => Object.values(S.projects).some((p) => p.status === 'producao' && p.style === 'boombap'),
    valor: () => X.fama(1500, 0.5),
    text: (S, c) => `O sample que você usou num beat tem dono. A editora quer ${U.money(c.v)} pela liberação.`,
    choices: [
      { t: 'Pagar a liberação', req: (S, c) => UZ.Econ.canAfford(c.v || 1500) || 'Sem grana', fx: (S, c) => X.fx({ money: [-(c.v || 1500), 'producao', 'Liberação de sample'] }) },
      { t: 'Arriscar lançar assim mesmo', fx: (S, c) => { X.later(U.ri(30, 60), 'sample_processo', { m: (c.v || 1500) * 2 }); return 'Você arriscou.'; } },
      { t: 'Refazer o beat sem o sample', fx: () => X.fx({ well: -2, skill: 0.3 }) },
    ],
  });
  E({ id: 'sample_processo', cat: 'musica', title: 'Notificação judicial', trigger: true, notice: true, cooldown: 0, tone: 'bad', text: () => 'A editora do sample entrou com ação. Acordo obrigatório.', fx: (S, c) => X.fx({ money: [-(c.m || 3000), 'multa', 'Acordo do sample'], resp: -1 }) });
  E({ id: 'dj_toca', cat: 'carreira', title: 'Tocando nas festas', weight: 1.2, cooldown: 80, notice: true, tone: 'good', cond: () => { const s = lastSong(); return s && s.h > 60; }, text: () => 'DJs da cidade começaram a tocar seu último som nas festas.', fx: () => { const s = lastSong(); s.pk = Math.round(s.pk * 1.1); return X.fx({ fans: U.ri(60, 250), buzz: 2 }); } });
  E({ id: 'fa_tatuagem', cat: 'carreira', title: 'Eternizado(a)', weight: 0.8, cooldown: 300, notice: true, tone: 'good', cond: () => X.a().pop > 35, text: () => 'Um fã tatuou um verso seu no braço e te marcou.', fx: () => X.fx({ well: 6, buzz: 2 }) });
  E({
    id: 'advertencia_trampo', cat: 'carreira', title: 'Advertência', trigger: true, cooldown: 10,
    text: (S, c) => `Seu gerente chamou você na sala: "${c.n} faltas em 30 dias. Mais duas e você está fora."`,
    choices: [
      { t: 'Prometer melhorar', fx: () => X.fx({ well: -2 }) },
      { t: 'Pedir demissão na hora', fx: () => UZ.Econ.quitJob(false).msg },
    ],
  });
  E({
    id: 'chefe_folga', cat: 'carreira', title: 'Conflito de agenda', weight: 2.5, cooldown: 40,
    cond: (S) => X.p().job && S.cal.some((e) => e.status === 'pendente' && ['show', 'batalha'].includes(e.kind) && !U.isWeekend(e.day) && e.day - S.time.day <= 5 && e.day > S.time.day),
    text: () => 'Seu chefe avisou: na semana do seu show, ninguém pode faltar. Fechamento de mês.',
    choices: [
      { t: 'Ir ao show mesmo assim (conta como falta)', fx: () => 'Você decidiu priorizar a música. Lembre de faltar no dia (em TRAMPOS).' },
      { t: 'Pedir demissão e focar na música', fx: () => UZ.Econ.quitJob(false).msg + ' ' + X.fx({ well: 3, resp: 0.5 }) },
      { t: 'Trocar o turno com um colega (R$ 100)', req: () => UZ.Econ.canAfford(100) || 'Sem grana', fx: () => { UZ.S().flags.folgaTrocada = UZ.S().time.day; return X.fx({ money: [-100, 'outros', 'Troca de turno'] }) + ' · Resolvido.'; } },
    ],
  });
  E({
    id: 'convite_mob', cat: 'mob', title: 'Convite para MOB', weight: 1.3, cooldown: 90,
    cond: () => !X.p().mobId && X.a().resp >= 18,
    bind: () => { const m = U.pick(UZ.Mob.all().filter((m) => m.owner !== 'player' && UZ.Attr.meets({ pop: m.req.pop - 4, resp: m.req.resp - 4 }).ok && m.leader)); return m ? { mob: m.id, npc: m.leader } : null; },
    text: (S, c) => `${X.n(c.npc)}, líder da ${S.orgs[c.mob].nome}, chama você: "Tamo de olho no seu trampo. Quer colar com a gente?"`,
    choices: [
      { t: 'Aceitar', fx: (S, c) => { UZ.Rel.ensure(c.npc, 0); UZ.Mob.join(c.mob); return `Você agora é da ${S.orgs[c.mob].nome}.`; } },
      { t: 'Agradecer e seguir solo', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, 0.2]], persona: { reservado: 1 } }) },
    ],
  });
  E({
    id: 'ghostwriter', cat: 'carreira', title: 'Proposta discreta', weight: 0.9, cooldown: 200,
    cond: () => X.a().skill > 45,
    bind: () => { const a = U.pick(UZ.Chars.activeArtists().filter((c) => c.art.tier <= 2 && c.art.skill < 60)); return a ? { npc: a.id } : null; },
    valor: () => X.fama(6000, 0.4),
    text: (S, c) => `A equipe de ${X.n(c.npc)} oferece ${U.money(c.v)} para você escrever um single para ele(a). Sem crédito.`,
    choices: [
      { t: 'Aceitar (dinheiro, silêncio)', fx: (S, c) => { if (X.roll(0.2)) X.later(U.ri(30, 90), 'ghost_exposto', { npc: c.npc }); return X.fx({ money: [c.v || 6000, 'outros', 'Composição sob encomenda'], skill: 0.3 }); } },
      { t: 'Só com crédito na ficha técnica', fx: (S, c) => X.roll(0.4) ? X.fx({ money: [Math.round((c.v || 6000) * 0.6), 'outros', 'Composição'], resp: 1.5, rel: [[c.npc, 0.6]] }) : 'Eles recusaram.' },
      { t: 'Recusar', passive: true, fx: () => X.fx({ resp: 0.2 }) },
    ],
  });
  E({ id: 'ghost_exposto', cat: 'midia', title: 'Segredo revelado', trigger: true, notice: true, cooldown: 0, tone: 'bad', text: (S, c) => `Vazou que você escreveu o hit de ${X.n(c.npc)}. Metade da cena te admira, a outra metade acha feio.`, fx: (S, c) => X.fx({ resp: U.chance(0.5) ? 2 : -2, buzz: 4, rel: [[c.npc, -1.5, true]] }) });
  E({
    id: 'edital', cat: 'carreira', title: 'Edital cultural', weight: 1, cooldown: 240,
    cond: () => X.a().resp >= 30 && X.p().fans < 120000, // verba pública é para quem ainda está crescendo
    text: () => 'Saiu um edital público de R$ 15.000 para gravação de discos independentes. A inscrição dá trabalho.',
    choices: [
      { t: 'Se inscrever (1 de energia)', req: () => X.p().energy >= 1 || 'Sem energia hoje', fx: () => { X.p().energy -= 1; X.later(30, X.roll(0.25 + X.a().resp / 200 + X.a().skill / 300) ? 'edital_aprovado' : 'edital_negado', {}); return 'Inscrição enviada. Resultado em 30 dias.'; } },
      { t: 'Deixar pra próxima', passive: true, fx: () => '' },
    ],
  });
  E({ id: 'edital_aprovado', cat: 'carreira', title: 'Edital aprovado!', trigger: true, notice: true, cooldown: 0, tone: 'good', text: () => 'Seu projeto foi contemplado. Verba para gravar o disco!', fx: () => X.fx({ money: [15000, 'outros', 'Edital cultural'], resp: 2 }) });
  E({ id: 'edital_negado', cat: 'carreira', title: 'Edital', trigger: true, notice: true, cooldown: 0, tone: 'bad', text: () => 'Seu projeto não foi selecionado desta vez.', fx: () => X.fx({ well: -2 }) });
  E({
    id: 'bolsa_escola', cat: 'carreira', title: 'Bolsa de estudos', weight: 0.8, cooldown: 365,
    cond: () => X.a().skill < 55 && X.a().resp > 20,
    text: () => 'A Escola Livre de Música Pinheiral oferece bolsa integral num intensivo de 4 semanas.',
    choices: [
      { t: 'Aceitar (menos energia por 4 semanas, muita evolução)', fx: () => { UZ.Attr.addMood('Intensivo de música', -2, 28); return X.fx({ skill: 6 }); } },
      { t: 'Recusar', passive: true, fx: () => '' },
    ],
  });

  // ======================= MÍDIA =======================
  E({
    id: 'hater', cat: 'midia', title: 'Hater', weight: 1.6, cooldown: 40,
    cond: () => X.a().pop > 12,
    text: () => `Um perfil comentou em todos os seus posts: "${pk(['Mais um(a) sem talento querendo fama.', 'Isso é rap? Kkkkk', 'Flopado(a). Desiste.', 'Comprou seguidor, né?'])}"`,
    choices: [
      { t: 'Ignorar', passive: true, fx: () => X.fx({ well: X.p().persona.reservado > 25 ? 1 : -1 }) },
      { t: 'Responder com humor', fx: () => X.roll(0.65) ? X.fx({ buzz: 2, resp: 0.5, fans: U.ri(20, 80) }) + ' · A resposta foi aplaudida.' : X.fx({ buzz: 1 }) + ' · Passou batido.' },
      { t: 'Partir pra cima', fx: () => X.fx({ buzz: 3, resp: -1, well: -2, persona: { polemico: 2 } }) },
      { t: 'Bloquear e seguir', fx: () => X.fx({ well: 1, persona: { reservado: 1 } }) },
    ],
  });
  E({
    id: 'fofoca', cat: 'midia', title: 'Fofoca inventada', weight: 1.4, cooldown: 60,
    cond: () => X.a().pop > 30,
    text: () => `"Fofoca da Cena" postou: ${pk(['"Fontes dizem que ele(a) maltrata a equipe."', '"Será que essa amizade é só jogada de marketing?"', '"Bastidores: ego inflado no camarim."'])}`,
    choices: [
      { t: 'Desmentir com provas', fx: () => X.fx({ resp: 0.8, buzz: 2 }) },
      { t: 'Ignorar (não alimentar)', passive: true, fx: () => X.fx({ resp: -0.6, persona: { reservado: 1 } }) },
      { t: 'Processar a página (R$ 2.000)', req: () => UZ.Econ.canAfford(2000) || 'Sem grana', fx: () => X.fx({ money: [-2000, 'outros', 'Advogado'], resp: 1, buzz: 3 }) + ' · A página apagou o post.' },
    ],
  });
  E({
    id: 'polemica_repercute', cat: 'midia', title: () => X.conhecido() ? 'Seu post explodiu' : 'Seu post deu o que falar', trigger: true, cooldown: 20,
    text: () => X.conhecido() ? 'Aquele post sem filtro virou assunto. Uns te chamam de corajoso(a), outros de arrogante.' : 'Aquele post sem filtro dividiu quem te segue. Uns te chamam de corajoso(a), outros de arrogante.',
    choices: [
      { t: 'Pedir desculpas', fx: () => X.fx({ resp: 0.5, buzz: -2, persona: { polemico: -2 } }) },
      { t: 'Dobrar a aposta', fx: () => X.roll(0.4 + X.a().resp / 250) ? X.fx({ resp: 1.5, buzz: 5, pop: 2, persona: { polemico: 3 } }) : X.fx({ resp: -3, buzz: 6, pop: 2, persona: { polemico: 3 } }) },
      { t: 'Silêncio total', passive: true, fx: () => X.fx({ buzz: 1, persona: { reservado: 2 } }) },
    ],
  });
  E({
    id: 'meme', cat: 'midia', title: 'Você virou meme', weight: 1.2, cooldown: 120,
    cond: () => X.a().pop > 20,
    text: () => `Um vídeo seu ${pk(['tropeçando no palco', 'fazendo uma careta no meio do verso', 'errando a letra e rindo'])} virou meme.`,
    choices: [
      { t: 'Entrar na brincadeira', fx: () => X.fx({ buzz: 5, fans: Math.round(X.p().fans * 0.04) + 50, resp: -0.3 }) },
      { t: 'Ficar bravo(a) e pedir pra apagarem', fx: () => X.fx({ buzz: 3, resp: -1, well: -3 }) },
    ],
  });
  E({
    id: 'entrevista_tv', cat: 'midia', title: 'Entrevista na TV', weight: 1, cooldown: 120,
    cond: () => X.a().inf > 42,
    text: () => 'Um programa de TV aberta quer você no quadro de música. Audiência enorme, público que não conhece o rap.',
    choices: [
      { t: 'Ir e se adaptar ao formato', fx: () => X.fx({ pop: 4, resp: -1.5, persona: { comercial: 3 } }) },
      { t: 'Ir e falar da quebrada sem filtro', fx: () => X.fx({ pop: 3, resp: 2, persona: { engajado: 2 } }) },
      { t: 'Recusar: TV não é o lugar', passive: true, fx: () => X.fx({ resp: 0.6, persona: { reservado: 1 } }) },
    ],
  });
  E({
    id: 'cancelamento', cat: 'midia', title: 'Cancelamento', weight: 2, cooldown: 150,
    cond: () => X.p().persona.polemico > 45 && X.a().pop > 32,
    text: () => 'Prints de falas antigas suas foram resgatados. A hashtag com seu nome está nos assuntos do momento.',
    choices: [
      { t: 'Pedir desculpas de verdade', fx: () => X.fx({ resp: -1, pop: -1, well: -3, persona: { polemico: -5, engajado: 2 } }) + ' · O tempo vai dizer.' },
      { t: 'Se defender', fx: () => X.fx({ resp: -4, pop: -2, buzz: 6, well: -6 }) },
      { t: 'Sumir das redes por um tempo', fx: () => X.fx({ resp: -2, pop: -3, well: 2, persona: { reservado: 4, polemico: -3 } }) },
    ],
  });
  E({
    id: 'live_influencer', cat: 'midia', title: 'Live com influenciador', weight: 1.2, cooldown: 90,
    cond: () => X.a().pop > 25,
    text: () => 'Um influenciador de humor com milhões de seguidores chama você pra uma live.',
    choices: [
      { t: 'Topar e ser espontâneo(a)', fx: () => X.roll(0.6) ? X.fx({ fans: Math.round(X.p().fans * 0.07) + 300, buzz: 4, persona: { comercial: 1 } }) : X.fx({ fans: Math.round(X.p().fans * 0.03), resp: -1, buzz: 3 }) + ' · Ele fez piada com seu som e você ficou sem graça.' },
      { t: 'Recusar', passive: true, fx: () => X.fx({ persona: { reservado: 1 } }) },
    ],
  });
  E({ id: 'verificado', cat: 'midia', title: 'Selo verificado', once: true, notice: true, tone: 'good', weight: 5, cond: () => X.p().fans >= 10000, text: () => 'O Socialgram verificou seu perfil. Agora é oficial.', fx: () => X.fx({ buzz: 3, well: 3 }) });
  E({
    id: 'trend_desafio', cat: 'midia', title: 'Desafio nas redes', weight: 1.2, cooldown: 90,
    cond: (S) => { const s = lastSong(); return s && s.h >= 62 && S.time.day - s.r < 60; },
    text: () => 'Uns perfis começaram a criar um desafio com o refrão do seu último som.',
    choices: [
      { t: 'Patrocinar o desafio (R$ 800)', req: () => UZ.Econ.canAfford(800) || 'Sem grana', fx: () => { const s = lastSong(); if (X.roll(0.35)) UZ.Music.goViral(s, UZ.S().time.day, false); else s.pk = Math.round(s.pk * 1.2); return X.fx({ money: [-800, 'divulgacao', 'Desafio patrocinado'], buzz: 3 }); } },
      { t: 'Participar você mesmo(a)', fx: () => { lastSong().pk = Math.round(lastSong().pk * 1.1); return X.fx({ buzz: 2, fans: U.ri(50, 200) }); } },
      { t: 'Deixar orgânico', passive: true, fx: () => '' },
    ],
  });
  E({
    id: 'ranking_injusto', cat: 'midia', title: 'Lista dos melhores', weight: 1, cooldown: 120,
    cond: () => X.a().resp > 35,
    text: () => 'Uma página publicou "Os 20 melhores MCs da nova geração" e não te citou.',
    choices: [
      { t: 'Mandar uma indireta', fx: () => X.fx({ buzz: 2, resp: -0.5, persona: { polemico: 1 } }) },
      { t: 'Responder com música (freestyle no story)', fx: () => X.fx({ resp: 1, buzz: 2, skill: 0.2 }) },
      { t: 'Não ligar', passive: true, fx: () => X.fx({ persona: { reservado: 1 } }) },
    ],
  });
  E({
    id: 'foto_vazada', cat: 'midia', title: 'Foto comprometedora', weight: 0.9, cooldown: 150,
    cond: () => X.a().pop > 25,
    text: () => 'Uma foto sua bem alterado(a) numa festa caiu na internet.',
    choices: [
      { t: 'Rir de si mesmo(a)', fx: () => X.fx({ buzz: 2, resp: 0.2 }) },
      { t: 'Pedir para apagarem', fx: () => X.fx({ buzz: 3, resp: -0.5 }) },
    ],
  });

  // ======================= RIVALIDADE (níveis de capetinhas) =======================
  E({
    id: 'rival_lv1', cat: 'rival', title: 'Indireta', trigger: true, cooldown: 12,
    text: (S, c) => `${X.n(c.npc)} postou: "${pk(['Tem gente que só sabe pedir atenção.', 'Engraçado quem fala de rua e nunca pisou.', 'Copiou até meu corte de cabelo kkkk'])}" ${X.conhecido() ? 'Todo mundo sabe' : 'Quem conhece vocês sabe'} que é pra você.`,
    choices: [
      { t: 'Ignorar', passive: true, fx: (S, c) => X.fx({ well: 2, persona: { reservado: 1 } }) },
      { t: 'Responder com outra indireta', fx: (S, c) => X.fx({ buzz: 2, rel: [[c.npc, -0.6, true]], persona: { polemico: 1 }, resp: 0.2 }) },
      { t: 'Chamar no privado para conversar', fx: (S, c) => X.roll(0.5) ? X.fx({ rel: [[c.npc, 1]] }) + ' · Resolveram o mal-entendido.' : X.fx({ rel: [[c.npc, -0.3, true]] }) + ' · Visualizou e não respondeu.' },
    ],
  });
  E({
    id: 'rival_lv2', cat: 'rival', title: 'Provocação pública', trigger: true, cooldown: 15,
    text: (S, c) => `${X.n(c.npc)} te marcou num vídeo te zoando. ${X.conhecido() ? 'Os comentários estão pegando fogo.' : 'Quem conhece vocês dois já viu.'}`,
    choices: [
      { t: 'Ignorar', passive: true, fx: (S, c) => X.fx({ resp: X.p().persona.reservado > 25 ? -0.5 : -1.5, well: 3 }) },
      { t: 'Responder com humor', fx: (S, c) => X.roll(0.5 + X.a().skill / 250) ? X.fx({ resp: 2, buzz: 3, rel: [[c.npc, -0.5, true]] }) + ' · Você venceu a troca.' : X.fx({ resp: -0.5, buzz: 2, rel: [[c.npc, -0.5, true]] }) },
      { t: 'Propor resolver numa batalha', fx: (S, c) => { const e = UZ.World.upcomingEvents(14).find((x) => x.kind === 'batalha' && x.tier === 0); if (e) UZ.Career.enterBattle(e.id); return X.fx({ resp: 1, buzz: 2 }) + (e ? ` · Vocês se inscreveram na ${e.nome}.` : ''); } },
      { t: 'Propor trégua', fx: (S, c) => X.roll(0.35) ? X.fx({ rel: [[c.npc, 1.5]], resp: 0.5, well: 3 }) : X.fx({ rel: [[c.npc, -0.4, true]], resp: -0.5 }) + ' · Ele(a) zoou sua proposta.' },
    ],
  });
  // GDD: diss contra o jogador (valores ilustrativos ajustados por contexto)
  E({
    id: 'rival_lv3', cat: 'rival', title: 'Diss track contra você', trigger: true, cooldown: 30,
    bind: (S, c) => { const rv = UZ.Chars.get(c.npc); if (rv && rv.art) UZ.Music.npcRelease(rv, { day: S.time.day, theme: 'diss', target: 'player' }); return {}; },
    text: (S, c) => `${X.n(c.npc)} lançou uma diss com seu nome no refrão. ${X.conhecido() ? 'A cena inteira está esperando sua resposta.' : 'Quem cola com você já perguntou se vai ter resposta.'}`,
    choices: [
      { t: 'Ignorar a provocação', passive: true, fx: (S, c) => { const k = X.p().persona.reservado > 30 ? 0.5 : 1; return X.fx({ resp: -3 * k, pop: -1, well: 4 }); } },
      { t: 'Responder no Socialgram', fx: (S, c) => { const rv = UZ.Chars.get(c.npc); const bigger = rv.art && UZ.Chars.artistPop(rv) > X.a().pop; return X.fx({ resp: bigger ? 2.5 : 1.5, pop: 3, well: -4, rel: [[c.npc, -0.5, true]], persona: { polemico: 2 } }); } },
      { t: 'Lançar diss track (cria projeto)', fx: (S, c) => { const pj = UZ.Music.createProject('single', UZ.Music.livre('Resposta'), 'diss', X.p().style, 1); UZ.Music.setTarget(pj.id, c.npc); return 'Projeto "Resposta" criado em SUA CARREIRA (tema diss). O efeito real vem com o lançamento: qualidade importa. ' + X.fx({ buzz: 2, well: -2 }); } },
      { t: 'Cobrar pessoalmente', fx: (S, c) => ({ text: X.fx({ resp: 1, well: -4 }) + ' · Você foi atrás. Vai rolar confronto.', minigame: fight(c, { reason: 'diss', startedBy: 'npc' }) }) },
      { t: 'Propor reconciliação', fx: (S, c) => { const rv = UZ.Chars.get(c.npc); return X.roll(0.25 + rv.traits.loyalty * 0.3 - rv.traits.temper * 0.2) ? X.fx({ resp: 1, well: 6, rel: [[c.npc, 2.5]] }) + ' · Vocês fizeram as pazes publicamente.' : X.fx({ well: -1, resp: -0.5 }) + ' · Ele(a) recusou e ainda postou o print.'; } },
    ],
  });
  E({
    id: 'rival_lv4', cat: 'rival', title: 'Boicote', trigger: true, cooldown: 30,
    text: (S, c) => { const p = UZ.Rel.partner(); return p && X.roll(0.4) ? `${X.n(c.npc)} está mandando mensagem para ${X.n(p.id)}, falando mal de você.` : `${X.n(c.npc)} convenceu uma casa de show a não te contratar mais e está espalhando que você é "difícil".`; },
    choices: [
      { t: 'Expor tudo nas redes', fx: (S, c) => X.fx({ buzz: 4, resp: X.roll(0.5) ? 1.5 : -1.5, rel: [[c.npc, -0.8, true]], persona: { polemico: 2 } }) },
      { t: 'Ir tirar satisfação', fx: (S, c) => ({ text: 'Você foi atrás de ' + X.n(c.npc) + '.', minigame: fight(c, { reason: 'boicote', startedBy: 'player' }) }) },
      { t: 'Fortalecer seus vínculos e seguir', passive: true, fx: (S, c) => { const p = UZ.Rel.partner(); return X.fx({ well: -3, rel: p ? [[p.id, 0.3]] : [] }); } },
      { t: 'Mediação com amigos em comum', req: () => UZ.Rel.friends(4).length > 0 || 'Precisa de alguém com 4 corações', fx: (S, c) => X.roll(0.45) ? X.fx({ rel: [[c.npc, 2]], well: 4 }) + ' · A rixa esfriou.' : X.fx({ well: -2 }) + ' · Não adiantou.' },
    ],
  });
  E({
    id: 'rival_lv5', cat: 'rival', title: 'Inimigo declarado', trigger: true, cooldown: 30,
    text: (S, c) => `${X.n(c.npc)} apareceu com a turma na porta do ${pk(['estúdio', 'bar', 'show'])} onde você estava. Clima de briga.`,
    choices: [
      { t: 'Encarar', fx: (S, c) => ({ text: 'Não teve conversa.', minigame: fight(c, { reason: 'inimigo', startedBy: 'npc', public: true }) }) },
      { t: 'Sair pelos fundos', fx: (S, c) => X.fx({ resp: -2.5, well: -3 }) + ' · Evitou o pior, mas a história correu.' },
      { t: 'Chamar a segurança / polícia', fx: (S, c) => X.fx({ resp: -3, well: 2, rel: [[c.npc, -0.5, true]] }) + ' · Na rua, isso pegou mal.' },
    ],
  });
  E({
    id: 'rixa_role', cat: 'rival', title: 'Treta no rolê', trigger: true, cooldown: 25,
    text: (S, c) => `${X.n(c.npc)} esbarrou em você de propósito e começou a gritar.`,
    choices: [
      { t: 'Sair de perto', passive: true, fx: () => X.fx({ well: 1 }) },
      { t: 'Tentar acalmar', fx: (S, c) => X.roll(0.55) ? X.fx({ rel: [[c.npc, 1.2]] }) + ' · Virou risada no fim.' : X.fx({ rel: [[c.npc, -0.5, true]], well: -2 }) },
      { t: 'Revidar', fx: (S, c) => ({ text: 'O rolê parou para ver.', minigame: fight(c, { reason: 'rolê', startedBy: 'npc', public: true, stranger: true }) }) },
    ],
  });
  E({
    id: 'rival_paz', cat: 'rival', title: 'Bandeira branca', weight: 1.4, cooldown: 90,
    bind: () => { const r = X.contact((x) => x.lv <= -1 && x.lv >= -3); return r ? { npc: r.id } : null; },
    text: (S, c) => `${X.n(c.npc)}: "Mano(a), cansei dessa treta. Bora encerrar isso?"`,
    choices: [
      { t: 'Aceitar e gravar um som juntos', fx: (S, c) => X.fx({ rel: [[c.npc, 3]], resp: 1.5, well: 5, buzz: 3 }) + ' · A cena aplaudiu.' },
      { t: 'Aceitar em silêncio', fx: (S, c) => X.fx({ rel: [[c.npc, 2]], well: 3 }) },
      { t: 'Recusar', passive: true, fx: (S, c) => X.fx({ rel: [[c.npc, -0.6, true]], persona: { polemico: 1 } }) },
    ],
  });
  E({
    id: 'mob_rival', cat: 'mob', title: 'Treta entre MOBs', weight: 1.2, cooldown: 90,
    cond: () => !!X.p().mobId,
    bind: () => { const m = U.pick(UZ.Mob.all().filter((m) => m.id !== X.p().mobId && m.leader && m.leader !== 'player')); return m ? { npc: m.leader, mob: m.id } : null; },
    text: (S, c) => `A ${S.orgs[c.mob].nome} postou que a sua MOB "é fraca e vive de hype".`,
    choices: [
      { t: 'Desafiar para uma batalha entre MOBs', fx: (S, c) => X.fx({ buzz: 3, resp: 1, rel: [[c.npc, -0.8, true]] }) },
      { t: 'Responder com um som coletivo', req: () => !somDaMob() || 'O outro som da MOB ainda não saiu', fx: (S, c) => { const pj = UZ.Music.createProject('single', UZ.Music.livre(`Recado pra ${S.orgs[c.mob].nome}`.slice(0, 32)), 'diss', X.p().style, 1); daMob(pj); UZ.Music.setTarget(pj.id, c.npc); return 'Projeto coletivo criado em SUA CARREIRA.'; } },
      { t: 'Não dar palco', passive: true, fx: () => X.fx({ resp: -0.5, persona: { reservado: 1 } }) },
    ],
  });

  // ======================= MOB =======================
  E({
    id: 'mob_ego', cat: 'mob', title: 'Ego na MOB', trigger: true, cooldown: 60,
    text: (S, c) => `${X.n(c.npc)} está maior que você e quer mais espaço: "A MOB precisa girar em torno de quem traz público."`,
    choices: [
      { t: 'Dividir a liderança', fx: (S, c) => { const m = UZ.Mob.mine(); if (m) m.rep = Math.min(100, m.rep + 5); return X.fx({ rel: [[c.npc, 1]], resp: 0.5, persona: { engajado: 1 } }); } },
      { t: 'Bater o pé: a MOB é sua', fx: (S, c) => X.roll(0.5) ? X.fx({ rel: [[c.npc, -0.8]] }) : (UZ.Mob.kick(c.npc), X.fx({ resp: -1, well: -3 }) + ' · Ele(a) saiu levando parte do público.') },
      { t: 'Deixar ele(a) seguir solo', passive: true, fx: (S, c) => { UZ.Mob.kick(c.npc); return X.fx({ well: -2 }); } },
    ],
  });
  E({
    id: 'mob_membro_sai', cat: 'mob', title: 'Saída da MOB', trigger: true, cooldown: 30,
    cond: () => !!UZ.Mob.mine(),
    text: (S, c) => `${X.n(c.npc)}: "Quero seguir carreira solo. Foi bom enquanto durou."`,
    choices: [
      { t: 'Desejar boa sorte', passive: true, fx: (S, c) => { const m = UZ.Mob.mine(); if (m && m.members.includes(c.npc)) { m.members = m.members.filter((x) => x !== c.npc); const ch = UZ.Chars.get(c.npc); if (ch.art) ch.art.mobId = null; } return X.fx({ rel: [[c.npc, 0.5]] }); } },
      { t: 'Tentar convencer a ficar', fx: (S, c) => X.roll(0.4 + UZ.Rel.level(c.npc) * 0.1) ? X.fx({ rel: [[c.npc, 0.5]] }) + ' · Ficou!' : (UZ.Mob.mine() && UZ.Mob.mine().owner === 'player' ? UZ.Mob.kick(c.npc) : null, 'Não teve jeito.') },
    ],
  });
  E({
    id: 'mob_expulsao', cat: 'mob', title: 'Clima ruim na MOB', trigger: true, cooldown: 60,
    cond: () => X.p().mobId && UZ.Mob.mine().owner !== 'player',
    text: (S, c) => `${X.n(c.npc)}, líder da MOB, diz que você "não veste a camisa" e ameaça te tirar.`,
    choices: [
      { t: 'Pedir desculpas e se dedicar mais', fx: (S, c) => X.fx({ rel: [[c.npc, 1]] }) },
      { t: 'Sair antes de ser expulso(a)', fx: () => UZ.Mob.leave().msg || '' },
      { t: 'Bater de frente', passive: true, fx: (S, c) => { X.p().mobId = null; const m = S.orgs[UZ.Mob.mine() ? UZ.Mob.mine().id : '']; return X.fx({ rel: [[c.npc, -1.5, true]], resp: -1 }) + ' · Você foi expulso(a).'; } },
    ],
  });
  E({
    id: 'mob_cypher', cat: 'mob', title: 'Projeto coletivo', weight: 1.2, cooldown: 150,
    cond: () => { const m = UZ.Mob.mine(); return m && m.members.length >= 2 && !somDaMob(); },
    text: () => 'A MOB quer gravar um som coletivo. O beat já tá pronto, falta sua letra e sua voz.',
    choices: [
      { t: 'Topar (cria projeto com feats da MOB)', fx: () => { const m = UZ.Mob.mine(); const pj = UZ.Music.createProject('single', UZ.Music.livre(`${m.nome} Cypher`), 'rua', X.p().style, 1); daMob(pj); const arts = UZ.Mob.members(m).filter((c) => c.art).slice(0, 1); arts.forEach((c) => { pj.tracks[0].feat = { id: c.id, status: 'aceito', fee: 0 }; UZ.Time.after(U.ri(3, 6), 'featDelivered', { pid: pj.id, tid: pj.tracks[0].id }); }); return `Projeto "${pj.title}" criado em SUA CARREIRA com participação da MOB.`; } },
      { t: 'Agora não', passive: true, fx: () => { const m = UZ.Mob.mine(); if (m) m.rep = Math.max(0, m.rep - 1); return 'A galera entendeu. Fica pra próxima.'; } },
    ],
  });
  E({
    id: 'mob_festa', cat: 'mob', title: 'Festa da MOB', weight: 1.4, cooldown: 45,
    cond: () => !!X.p().mobId,
    text: () => 'A MOB vai fazer uma festa e quer todo mundo presente para cantar.',
    choices: [
      { t: 'Ir e cantar (1 de energia)', req: () => X.p().energy >= 1 || 'Sem energia hoje', fx: () => { X.p().energy -= 1; const m = UZ.Mob.mine(); UZ.Mob.members(m).forEach((c) => UZ.Rel.change(c.id, 0.3, 'Festa da MOB', { silent: true })); return X.fx({ fans: U.ri(40, 160), well: 4, resp: 0.5 }); } },
      { t: 'Não ir', passive: true, fx: () => { const m = UZ.Mob.mine(); if (m && m.leader && m.leader !== 'player') UZ.Rel.change(m.leader, -0.5, 'Faltou na festa da MOB'); return 'Sentiram sua falta.'; } },
    ],
  });
  E({
    id: 'mob_racha', cat: 'mob', title: 'Racha na MOB', weight: 0.8, cooldown: 180,
    cond: () => { const m = UZ.Mob.mine(); return m && m.members.length >= 3; },
    bind: () => { const m = UZ.Mob.mine(); const [a, b] = U.sample(m.members, 2); return { a, b }; },
    text: (S, c) => `${X.n(c.a)} e ${X.n(c.b)} brigaram feio e exigem que você escolha um lado.`,
    choices: [
      { t: (S, c) => `Ficar do lado de ${X.n(c.a)}`, fx: (S, c) => X.fx({ rel: [[c.a, 1], [c.b, -1.5, true]] }) },
      { t: (S, c) => `Ficar do lado de ${X.n(c.b)}`, fx: (S, c) => X.fx({ rel: [[c.b, 1], [c.a, -1.5, true]] }) },
      { t: 'Mediar e não escolher ninguém', passive: true, fx: (S, c) => X.roll(0.5) ? X.fx({ rel: [[c.a, 0.3], [c.b, 0.3]], resp: 0.5 }) + ' · Fizeram as pazes.' : X.fx({ rel: [[c.a, -0.5], [c.b, -0.5]] }) + ' · Os dois ficaram bravos com você.' },
    ],
  });

  // ======================= NEGÓCIOS =======================
  E({
    id: 'marca_collab', cat: 'negocio', title: 'Collab de peso', weight: 1.4, cooldown: 150,
    cond: () => X.p().brand && !X.p().brand.closed && X.p().brand.rep > 35,
    text: () => 'A Lótus Street quer uma collab com a sua marca: produção por conta deles, lucro dividido.',
    choices: [
      { t: 'Fechar a collab', fx: () => { X.p().brand.rep = Math.min(100, X.p().brand.rep + 10); return X.fx({ money: [U.arred(U.ri(8000, 20000) * U.clamp(0.4 + Math.sqrt(X.p().fans / 2e5), 0.5, 4)), 'marca', 'Collab Lótus Street'], persona: { comercial: 2 } }); } },
      { t: 'Recusar: a marca é independente', passive: true, fx: () => X.fx({ resp: 0.8 }) },
    ],
  });
  const emerg = (c) => { const e = UZ.S().ownEvents.find((x) => x.id === c.evId); return Math.max(600, Math.round(UZ.World.poi(e.poi).rent * 0.12 / 50) * 50); };
  E({
    id: 'evento_vende_pouco', cat: 'negocio', title: 'Ingressos encalhados', trigger: true, cooldown: 0,
    text: (S, c) => { const e = S.ownEvents.find((x) => x.id === c.evId); return `Faltam 3 dias para "${e.nome}" e só ${e.sold} ingressos foram vendidos (esperado: ~${e.expected}).`; },
    choices: [
      { t: (S, c) => `Divulgação de emergência (${U.money(emerg(c))})`, req: (S, c) => UZ.Econ.canAfford(emerg(c)) || 'Sem grana', fx: (S, c) => { const e = S.ownEvents.find((x) => x.id === c.evId); e.boost = 1.15; return X.fx({ money: [-emerg(c), 'evento', 'Divulgação de emergência'] }) + ' · Deve melhorar a bilheteria.'; } },
      { t: 'Baixar o preço pela metade', fx: (S, c) => { const e = S.ownEvents.find((x) => x.id === c.evId); const PR = UZ.Producao, antes = e.expected; e.price = Math.round(e.price / 2); e.expected = Math.max(antes, PR.previsao(PR.pedido(e)).exp); return 'Ingresso mais barato, mais gente deve vir.'; } },
      { t: 'Chamar a MOB e os amigos para divulgar', fx: (S, c) => { const e = S.ownEvents.find((x) => x.id === c.evId); e.boost = 1.07; UZ.Rel.friends(2).slice(0, 3).forEach((x) => UZ.Rel.change(x.id, 0.2, 'Ajudou no evento', { silent: true })); return 'A galera espalhou nos grupos.'; } },
      { t: 'Confiar na venda na porta', passive: true, fx: () => 'Vamos ver.' },
    ],
  });
  E({
    id: 'publi_aposta', cat: 'negocio', title: 'Proposta tentadora', weight: 0.9, cooldown: 200,
    cond: () => X.a().pop > 38,
    valor: () => U.arred(1500 + 6 * Math.pow(X.p().fans, 0.7)), // paga pelo tamanho do público
    text: (S, c) => `Um site de apostas (fictício: "ApostaJá") oferece ${U.money(c.v)} por um mês de divulgação.`,
    choices: [
      { t: 'Aceitar', hint: 'Parte dos fãs vai embora, e mais a cada vez', fx: (S, c) => { const n = S.stats.apostas || 0; S.stats.apostas = n + 1; return X.fx({ money: [c.v || 40000, 'publicidade', 'Campanha ApostaJá'], resp: -6 - Math.min(6, n * 2), well: -2, fans: -Math.round(X.p().fans * Math.min(0.1, 0.03 + n * 0.02)), persona: { comercial: 5 } }) + (n ? '. De novo aposta: teve gente rasgando camiseta.' : '. Muitos fãs ficaram decepcionados.'); } },
      { t: 'Recusar publicamente', fx: () => X.fx({ resp: 2.5, persona: { engajado: 2 } }) },
      { t: 'Recusar em silêncio', passive: true, fx: () => '' },
    ],
  });
  E({
    id: 'marca_falsificada', cat: 'negocio', title: 'Piratas', weight: 1, cooldown: 180,
    cond: () => X.p().brand && X.p().brand.rep > 25,
    text: () => 'Camelôs estão vendendo réplicas da sua marca no Centro.',
    choices: [
      { t: 'Denunciar', fx: () => X.fx({ well: -1 }) + ' · Recolheram parte das peças.' },
      { t: 'Ver como elogio', fx: () => { X.p().brand.rep = Math.min(100, X.p().brand.rep + 3); return X.fx({ resp: 0.5, buzz: 1 }); } },
    ],
  });
  E({ id: 'produtora_revela', cat: 'negocio', title: 'Seu artista explodiu', weight: 1, cooldown: 120, notice: true, tone: 'good', cond: () => { const p = UZ.Econ.myProdutora(); return p && p.roster.some((id) => UZ.S().chars[id].art.fans > 20000); }, text: () => 'Um artista da sua produtora está crescendo rápido. Sua visão de negócios ganha respeito.', fx: () => X.fx({ resp: 1.5, money: [U.ri(1500, 5000), 'produtora', 'Bônus de shows do elenco'] }) });
})(typeof window !== 'undefined' ? window : globalThis);
