/* UNDERZ — Acontecimentos da PRODUTORA. tag 'produtora' = sorteio semanal feito por UZ.Prod.sorteia(); trigger = consequência.
 * Tudo usa gente, músicas e produtoras do próprio save, e nenhuma resposta é sempre a certa: temperamento, provas e histórico mudam o fim.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, X = UZ.EX, D = UZ.DATA.prod;
  const E = (o) => UZ.DATA.events.push(Object.assign({ cat: 'negocio' }, o));
  const P = UZ.Prod, IA = UZ.ProdIA, n = X.n;
  const S0 = () => UZ.S(), eu = () => P.minha(), pd = () => P.pd(), O = (id) => S0().orgs[id], dia = () => S0().time.day;
  const elenco = () => (eu() ? eu().roster.filter((id) => S0().chars[id] && S0().chars[id].art.status === 'ativo') : []);
  const arte = (id) => S0().chars[id].art;
  const sat = (id, v) => { P.sat(id, v); return `${n(id)}: ${v > 0 ? 'mais satisfeito(a)' : 'menos satisfeito(a)'}`; };
  const todos = (v, fora) => elenco().filter((x) => x !== fora).forEach((x) => P.sat(x, v));
  const paga = (v, cat, t) => { P.tx(-v, cat, t); return `-${U.money(v)} no caixa`; };
  const tem = (v) => P.pode(v) || 'O caixa não cobre';
  const rel = (o, v, por) => { IA.muda(eu().id, o, v, por); return `${O(o).nome}: relação ${v > 0 ? 'melhorou' : 'piorou'}`; };
  const junta = (...a) => a.filter(Boolean).join(' · ');
  const post = (author, text, kind) => UZ.Media.post({ author, text, kind: kind || 'treta' });
  const casa = () => 'page:' + eu().nome;
  const news = (c, t, b) => UZ.Media.news(c, t, b);
  /** produtora rival, pesando quem já não gosta de você e quem é agressivo */
  const rival = (f = () => true) => U.pickW(IA.npcs().filter((o) => IA.rel(eu().id, o.id) < 45 && !IA.aliadas(eu().id, o.id) && o.roster.some((x) => S0().chars[x]) && f(o)), (o) => Math.max(0.1, (D.tend[o.id] || { agr: .4 }).agr * 2 + (20 - IA.rel(eu().id, o.id)) / 40));
  const amiga = (min) => U.pick(IA.npcs().filter((o) => IA.rel(eu().id, o.id) >= min));
  const doRival = (o) => U.pick(o.roster.filter((x) => S0().chars[x] && S0().chars[x].art && S0().chars[x].art.status === 'ativo'));
  const temper = (id) => (S0().chars[id].traits || {}).temper || 0.5;
  const emProducao = () => P.ativos().filter((p) => p.status === 'producao' && p.tracks.some((t) => t.vocal != null));

  // ======================= ELENCO =======================
  E({
    id: 'pd_renova', title: 'Contrato no fim', trigger: true, cooldown: 0,
    cond: (S, c) => !!P.contrato(c.npc),
    text: (S, c) => { const k = P.contrato(c.npc), t = P.proposta(S.chars[c.npc]); return `O contrato de ${n(c.npc)} acaba em ${Math.max(1, k.fim - dia())} dias. Para continuar, o mercado pagaria perto de ${U.money(t.adv * 0.6)} de adiantamento.`; },
    choices: [
      { t: (S, c) => `Oferecer renovação padrão (${U.money(Math.round(P.padrao(S.chars[c.npc]).adv * 0.6 / 100) * 100)})`, req: (S, c) => (P.contrato(c.npc) ? tem(P.padrao(S.chars[c.npc]).adv * 0.6) : 'Já saiu'),
        fx: (S, c) => { const x = S.chars[c.npc], p = P.padrao(x), k = P.contrato(c.npc); const r = P.negocia(c.npc, { adv: Math.round(p.adv * 0.6 / 100) * 100, meses: 12, fatia: U.round(p.fatia, 2), inv: p.inv, aut: k.aut, dir: k.dir, mul: k.mul }, { semEnergia: true }); return r.st === 'aceita' ? r.msg : `${n(c.npc)} quer outros termos. Abra a ficha em Artistas para negociar antes do fim.`; } },
      { t: 'Negociar com calma na ficha', passive: true, fx: () => 'O contrato fica na aba Artistas. Não deixe vencer.' },
      { t: 'Deixar acabar', fx: (S, c) => { const k = P.contrato(c.npc); if (k) k.sat = Math.max(0, k.sat - 6); return `${n(c.npc)} entendeu o recado e segue até o fim do contrato.`; } },
    ],
  });
  E({
    id: 'pd_quer_mais', tag: 'produtora', title: 'Quero mais investimento', weight: 1.3, cooldown: 45,
    cond: () => elenco().some((id) => P.contrato(id).sat < 60),
    bind: () => { const l = elenco().filter((id) => P.contrato(id).sat < 60); return l.length ? { npc: U.pick(l) } : null; },
    text: (S, c) => { const q = P.baseSat(c.npc).l.filter((x) => x[1] < 0).sort((a, b) => a[1] - b[1])[0]; return `${n(c.npc)} pediu uma reunião. "Assinei para crescer e tô parado(a)."${q ? ` O que mais pesa: ${q[0].toLowerCase()}.` : ''}`; },
    choices: [
      { t: (S, c) => `Bancar agora (${U.money(P.padrao(S.chars[c.npc]).inv * 2)})`, req: (S, c) => tem(P.padrao(S.chars[c.npc]).inv * 2), fx: (S, c) => { const v = P.padrao(S.chars[c.npc]).inv * 2; P.gasta(c.npc, v); arte(c.npc).fans += P.ganhoCampanha(S.chars[c.npc], v); return junta(paga(v, 'artistas', `Investimento em ${n(c.npc)}`), sat(c.npc, 12)); } },
      { t: 'Prometer um lançamento em 60 dias', fx: (S, c) => { P.contrato(c.npc).promessa = dia() + 60; X.later(61, 'pd_promessa', { npc: c.npc, desde: dia() }); return junta(sat(c.npc, 6), 'Promessa feita. Vão cobrar.'); } },
      { t: 'Dizer que é preciso esperar', passive: true, fx: (S, c) => junta(sat(c.npc, -7), U.chance(temper(c.npc) * 0.5) ? (post(c.npc, 'Tem gente que promete muito antes de assinar.'), 'E ainda soltou indireta no Socialgram.') : '') },
    ],
  });
  E({
    id: 'pd_promessa', title: 'Promessa cobrada', trigger: true, cooldown: 0, notice: true, app: 'carreira',
    cond: (S, c) => !!(eu() && P.contrato(c.npc)),
    bind: (S, c) => (eu() && P.contrato(c.npc) ? {} : null),
    text: (S, c) => ((P.contrato(c.npc).ult || -1) >= c.desde ? `${n(c.npc)} lançou dentro do prazo que você prometeu.` : `${n(c.npc)} não lançou nada no prazo que você prometeu.`),
    fx: (S, c) => { const ok = (P.contrato(c.npc).ult || -1) >= c.desde; if (ok) P.ganhaXp(8); else UZ.Rel.change(c.npc, -0.3, 'Promessa não cumprida'); return sat(c.npc, ok ? 8 : -14); },
  });
  E({
    id: 'pd_quer_sair', tag: 'produtora', title: 'Quero sair', weight: 2.2, cooldown: 30,
    cond: () => elenco().some((id) => P.contrato(id).sat < 26),
    bind: () => { const l = elenco().filter((id) => P.contrato(id).sat < 26); return l.length ? { npc: U.pick(l) } : null; },
    text: (S, c) => `${n(c.npc)} mandou o advogado: quer encerrar o contrato, que ainda tem ${Math.ceil((P.contrato(c.npc).fim - dia()) / 30)} meses.`,
    choices: [
      { t: 'Liberar sem cobrar', fx: (S, c) => { P.solta(c.npc, 'Saída amigável.'); UZ.Rel.change(c.npc, 0.4, 'Liberou do contrato'); return `${n(c.npc)} agradeceu e saiu. As portas ficaram abertas.`; } },
      { t: (S, c) => `Liberar cobrando a multa (${U.money(P.multa(c.npc))})`, fx: (S, c) => { const v = P.multa(c.npc); P.tx(v, 'multas', `Multa de ${n(c.npc)}`); P.solta(c.npc, 'Saída com multa.'); UZ.Rel.change(c.npc, -0.8, 'Cobrou multa na saída'); todos(-3, c.npc); return `+${U.money(v)} no caixa · O elenco não gostou de ver.`; } },
      { t: 'Refazer o contrato: fatia menor e mais liberdade', fx: (S, c) => { const k = P.contrato(c.npc); k.fatia = Math.max(0.1, U.round(k.fatia - 0.08, 2)); k.aut = Math.min(2, k.aut + 1); return junta(sat(c.npc, 24), `Sua parte agora é de ${Math.round(k.fatia * 100)}%.`); } },
      { t: 'Segurar até o fim do contrato', passive: true, fx: (S, c) => { P.sat(c.npc, -6); post(c.npc, 'Contrato não é corrente. Quem prende artista tem medo de quê?'); todos(-2, c.npc); return 'Segue contratado(a), e contou para todo mundo.'; } },
    ],
  });
  E({
    id: 'pd_ciume', tag: 'produtora', title: 'Tratamento diferente', weight: 1.1, cooldown: 70,
    cond: () => elenco().length >= 3,
    bind: () => { const l = elenco().map((id) => [id, P.contrato(id).total]).sort((a, b) => b[1] - a[1]); if (l[0][1] < 2500 || l[0][1] < l[l.length - 1][1] * 3 + 1500) return null; return { m: l[0][0], npc: l[l.length - 1][0] }; },
    text: (S, c) => `${n(c.npc)} fez as contas em voz alta no estúdio: "${n(c.m)} já recebeu ${U.money(P.contrato(c.m).total)} da casa. Eu recebi ${U.money(P.contrato(c.npc).total)}. Tem filho preferido aqui?"`,
    choices: [
      { t: 'Abrir verba igual para quem está atrás', req: () => tem(1800), fx: (S, c) => { P.gasta(c.npc, 1800); return junta(paga(1800, 'artistas', `Investimento em ${n(c.npc)}`), sat(c.npc, 13), sat(c.m, -2)); } },
      { t: 'Explicar que o dinheiro segue o resultado', fx: (S, c) => (X.roll(0.35 + (1 - temper(c.npc)) * 0.4) ? junta('A conversa foi franca.', sat(c.npc, 3), sat(c.m, 4)) : junta(sat(c.npc, -10), sat(c.m, 4))) },
      { t: 'Mudar de assunto', passive: true, fx: (S, c) => junta(sat(c.npc, -7), (todos(-2, c.m), 'O assunto continuou no grupo.')) },
    ],
  });
  E({
    id: 'pd_briga_casa', tag: 'produtora', title: 'Clima ruim no estúdio', weight: 1.1, cooldown: 60,
    cond: () => elenco().length >= 2,
    bind: () => { const l = U.shuffle(elenco()), a = l[0]; const b = l.find((x) => x !== a && arte(a).rivals.includes(x)) || (U.chance(0.4) ? l[1] : null); return b ? { a, b, npc: a } : null; },
    text: (S, c) => `${n(c.a)} e ${n(c.b)} discutiram feio por causa de ${U.pick(['um refrão que os dois dizem ter escrito', 'horário de estúdio', 'uma brincadeira que passou do ponto', 'quem abre e quem fecha o próximo show'])}. O resto do elenco parou para olhar.`,
    choices: [
      { t: 'Juntar os dois numa sala até se acertarem', fx: (S, c) => { const ok = X.roll(0.5 + (P.tem('social') ? 0.18 : 0) + UZ.Rel.level(c.a) * 0.03 + UZ.Rel.level(c.b) * 0.03 - (temper(c.a) + temper(c.b) - 1) * 0.3); if (ok) { [[c.a, c.b], [c.b, c.a]].forEach(([x, y]) => { arte(x).rivals = arte(x).rivals.filter((z) => z !== y); }); P.sat(c.a, 5); P.sat(c.b, 5); P.ganhaXp(8); return 'Saíram rindo. Problema resolvido.'; } P.sat(c.a, -6); P.sat(c.b, -6); if (!arte(c.a).rivals.includes(c.b)) { arte(c.a).rivals.push(c.b); arte(c.b).rivals.push(c.a); } return 'Piorou: agora nem se olham.'; } },
      { t: (S, c) => `Dar razão a ${n(c.a)}`, fx: (S, c) => { UZ.Rel.change(c.b, -0.4, 'Tomou lado contra'); return junta(sat(c.a, 6), sat(c.b, -13)); } },
      { t: (S, c) => `Dar razão a ${n(c.b)}`, fx: (S, c) => { UZ.Rel.change(c.a, -0.4, 'Tomou lado contra'); return junta(sat(c.b, 6), sat(c.a, -13)); } },
      { t: 'Deixar que se resolvam', passive: true, fx: (S, c) => { P.sat(c.a, -4); P.sat(c.b, -4); if (X.roll(0.45) && !arte(c.a).rivals.includes(c.b)) { arte(c.a).rivals.push(c.b); arte(c.b).rivals.push(c.a); return 'Não se resolveram. Virou rivalidade.'; } return 'Esfriou sozinho, por enquanto.'; } },
    ],
  });
  E({
    id: 'pd_descanso', tag: 'produtora', title: 'No limite', weight: 1.6, cooldown: 25,
    cond: () => elenco().some((id) => P.contrato(id).cans > 70 && P.contrato(id).folga !== dia()),
    bind: () => { const l = elenco().filter((id) => P.contrato(id).cans > 70 && !(P.contrato(id).folga > dia())); return l.length ? { npc: U.pick(l) } : null; },
    text: (S, c) => `${n(c.npc)} dormiu sentado(a) no meio da sessão. "Se eu não parar um pouco, vou quebrar."`,
    choices: [
      { t: 'Duas semanas de folga', fx: (S, c) => { P.folga(c.npc); return sat(c.npc, 6); } },
      { t: 'Pedir só mais um esforço', fx: (S, c) => { P.contrato(c.npc).cans = Math.min(100, P.contrato(c.npc).cans + 6); if (X.roll(0.3)) { P.contrato(c.npc).folga = dia() + 35; return junta('Passou mal e o médico mandou parar por 35 dias.', sat(c.npc, -16)); } return junta('Aguentou.', sat(c.npc, -8)); } },
      { t: 'Cortar shows e manter o estúdio', passive: true, fx: (S, c) => { pd().shows = pd().shows.filter((x) => x.char !== c.npc); P.contrato(c.npc).cans -= 18; return sat(c.npc, 2); } },
    ],
  });
  E({
    id: 'pd_assedio', tag: 'produtora', title: 'Proposta por fora', weight: 1.5, cooldown: 55,
    cond: () => elenco().length > 0 && dia() - eu().founded > 40,
    bind: () => { const r = rival((o) => o.pd.caixa > 10000); if (!r) return null; const c = U.pickW(elenco(), (id) => Math.max(0.1, (105 - P.contrato(id).sat) / 40 + P.popDe(S0().chars[id]) / 40)); return c ? { npc: c, org: r.id, v: Math.round(P.padrao(S0().chars[c]).adv * U.rf(1.2, 2.1) / 100) * 100 } : null; },
    text: (S, c) => `${O(c.org).nome} ofereceu ${U.money(c.v)} para ${n(c.npc)} trocar de casa. ${P.contrato(c.npc).sat > 60 ? `${n(c.npc)} contou para você antes de responder.` : 'Você soube por terceiros.'}`,
    choices: [
      { t: (S, c) => `Cobrir metade como bônus (${U.money(c.v / 2)})`, req: (S, c) => tem(c.v / 2), fx: (S, c) => { P.gasta(c.npc, c.v / 2); return junta(paga(c.v / 2, 'adiantamentos', `Bônus de ${n(c.npc)}`), sat(c.npc, 15), 'Ficou.'); } },
      { t: 'Conversar e confiar na relação', fx: (S, c) => { const k = P.contrato(c.npc); if (X.roll(0.2 + k.sat / 110 + UZ.Rel.level(c.npc) * 0.06)) { UZ.Rel.change(c.npc, 0.2, 'Ficou na casa'); return junta('Recusou a proposta.', sat(c.npc, 5)); } P.tx(P.multa(c.npc), 'multas', `Multa paga pela ${O(c.org).nome}`); const v = P.multa(c.npc); P.solta(c.npc, `Vai para a ${O(c.org).nome}.`, true); IA.contrata(O(c.org), S.chars[c.npc], 12) || (arte(c.npc).labelId = c.org, O(c.org).roster.push(c.npc)); IA.ofende(c.org, -16, `Levou ${n(c.npc)} do seu elenco`); return `${n(c.npc)} aceitou e foi embora. A multa de ${U.money(v)} entrou no caixa.`; } },
      { t: (S, c) => `Cobrar ${O(c.org).nome} em público`, fx: (S, c) => { post(casa(), `Procurar artista com contrato em vigor tem nome. E não é negócio, ${O(c.org).nome}.`); IA.ofende(c.org, -12, `Assédio a ${n(c.npc)}`); IA.abre(eu().id, c.org, 'disputa', `proposta a ${n(c.npc)}`, c.npc); return junta(rel(c.org, -2), sat(c.npc, X.roll(0.6) ? 6 : -4), 'A cena comentou.'); } },
      { t: 'Negociar o passe com eles', fx: (S, c) => { const v = Math.round((c.v * 0.9 + P.multa(c.npc)) / 100) * 100; P.tx(v, 'multas', `Passe de ${n(c.npc)}`); P.solta(c.npc, `Transferência para a ${O(c.org).nome}.`, true); arte(c.npc).labelId = c.org; O(c.org).roster.push(c.npc); O(c.org).pd.caixa -= v; return junta(`Passe vendido por ${U.money(v)}`, rel(c.org, 7, `Transferência de ${n(c.npc)}`)); } },
      { t: 'Não fazer nada', passive: true, fx: (S, c) => (X.roll(P.contrato(c.npc).sat / 100 + 0.15) ? junta('Ficou, mas esperava uma palavra sua.', sat(c.npc, -7)) : (P.solta(c.npc, `Vai para a ${O(c.org).nome}.`, true), arte(c.npc).labelId = c.org, O(c.org).roster.push(c.npc), IA.ofende(c.org, -14, `Levou ${n(c.npc)} do seu elenco`), `${n(c.npc)} foi para a ${O(c.org).nome}.`)) },
    ],
  });
  E({
    id: 'pd_divisao', tag: 'produtora', title: 'Discussão de porcentagem', weight: 1, cooldown: 90,
    cond: () => elenco().some((id) => P.contrato(id).rec > 1500 && dia() - P.contrato(id).ini > 90),
    bind: () => { const l = elenco().filter((id) => P.contrato(id).rec > 1500 && dia() - P.contrato(id).ini > 90 && P.contrato(id).fatia > 0.15); return l.length ? { npc: U.pick(l) } : null; },
    text: (S, c) => `${n(c.npc)} chegou com planilha: "Eu já rendi ${U.money(P.contrato(c.npc).rec)} pra casa. ${Math.round(P.contrato(c.npc).fatia * 100)}% tá pesado."`,
    choices: [
      { t: 'Baixar 5 pontos', fx: (S, c) => { P.contrato(c.npc).fatia = U.round(Math.max(0.1, P.contrato(c.npc).fatia - 0.05), 2); return sat(c.npc, 14); } },
      { t: 'Trocar por mais investimento mensal', fx: (S, c) => { P.contrato(c.npc).inv = Math.round(P.contrato(c.npc).inv * 1.5 / 50) * 50; return junta(sat(c.npc, 7), `Investimento prometido: ${U.money(P.contrato(c.npc).inv)} por mês.`); } },
      { t: 'Contrato é contrato', passive: true, fx: (S, c) => sat(c.npc, -5 - Math.round(temper(c.npc) * 8)) },
    ],
  });
  E({
    id: 'pd_colab_propria', tag: 'produtora', title: 'Ideia do artista', weight: 1.2, cooldown: 50,
    cond: () => elenco().length > 0,
    bind: () => { const a = U.pick(elenco()), b = U.pick(UZ.Chars.activeArtists().filter((x) => x.id !== a && x.art.labelId !== eu().id && !arte(a).rivals.includes(x.id) && P.popDe(x) < P.popDe(S0().chars[a]) + 14)); return b ? { a, b: b.id, npc: a } : null; },
    text: (S, c) => `${n(c.a)} quer gravar uma faixa solta com ${n(c.b)}${arte(c.b).labelId ? `, da ${O(arte(c.b).labelId).nome}` : ''}. "Só preciso de uma verba para a gravação."`,
    choices: [
      { t: 'Bancar a faixa (R$ 900)', req: () => tem(900), fx: (S, c) => { P.gasta(c.a, 900); const s = UZ.Music.npcRelease(S.chars[c.a]); s.f = [c.b]; s.pk += arte(c.b).fans * 0.1; if (!arte(c.a).allies.includes(c.b)) { arte(c.a).allies.push(c.b); arte(c.b).allies.push(c.a); } const l = arte(c.b).labelId; return junta(paga(900, 'projetos', `Faixa de ${n(c.a)} e ${n(c.b)}`), `"${s.t}" já está no Musicton.`, sat(c.a, 9), l && l !== eu().id ? rel(l, 5, `${n(c.a)} e ${n(c.b)} gravaram juntos`) : ''); } },
      { t: 'Deixar gravar por conta própria', fx: (S, c) => sat(c.a, 1) },
      { t: 'Vetar: foco no projeto da casa', passive: true, fx: (S, c) => sat(c.a, [-3, -7, -12][P.contrato(c.a).aut]) },
    ],
  });
  E({
    id: 'pd_despedida', tag: 'produtora', title: 'Pensando em parar', weight: 0.5, cooldown: 200,
    cond: () => elenco().some((id) => arte(id).fans < 6000 && dia() - P.contrato(id).ini > 200),
    bind: () => { const l = elenco().filter((id) => arte(id).fans < 6000 && dia() - P.contrato(id).ini > 200); return l.length ? { npc: U.pick(l) } : null; },
    text: (S, c) => `${n(c.npc)} arrumou emprego fixo e está pensando em largar a música. "Amo isso, mas o boleto não espera."`,
    choices: [
      { t: 'Ajuda de custo por três meses (R$ 2.400)', req: () => tem(2400), fx: (S, c) => { P.gasta(c.npc, 2400); arte(c.npc).buzz += 2; UZ.Rel.change(c.npc, 0.6, 'Segurou na hora difícil'); return junta(paga(2400, 'artistas', `Ajuda de custo: ${n(c.npc)}`), sat(c.npc, 22)); } },
      { t: 'Convencer com um plano de carreira', fx: (S, c) => (X.roll(0.3 + UZ.Rel.level(c.npc) * 0.12) ? junta('Resolveu tentar mais um pouco.', sat(c.npc, 8)) : (arte(c.npc).status = 'aposentado', P.solta(c.npc, 'Deixou a música.'), 'Não teve jeito: largou a carreira.')) },
      { t: 'Respeitar a decisão', passive: true, fx: (S, c) => { arte(c.npc).status = 'aposentado'; P.solta(c.npc, 'Deixou a música.'); UZ.Rel.change(c.npc, 0.3, 'Apoiou a decisão'); return `${n(c.npc)} se despediu do elenco com um abraço.`; } },
    ],
  });

  // ======================= PROJETOS =======================
  E({
    id: 'pd_bombou', title: 'Estourou', trigger: true, cooldown: 75,
    cond: (S, c) => { const p = P.proj(c.pid); return p && S.songs[p.songIds[0]]; },
    text: (S, c) => `"${P.proj(c.pid).title}" passou de ${U.num(P.proj(c.pid).week1)} streams na primeira semana, bem acima do esperado. O telefone não para.`,
    choices: [
      { t: 'Dobrar a divulgação enquanto está quente (R$ 3.000)', req: () => tem(3000), fx: (S, c) => { const p = P.proj(c.pid), s = S.songs[p.songIds[0]]; UZ.Music.spend(p, 3000, 'divulgacao', 'Impulso'); s.pk *= 1.35 + P.hab('marketing') / 400; P.sat(p.artista, 5); return 'A curva subiu mais.'; } },
      { t: 'Levar para o palco', fx: (S, c) => { const p = P.proj(c.pid); let k = 0; p.artistas.filter((x) => P.contrato(x)).forEach((x) => { if (P.marcaShow(x, 4, 14)) k++; }); return k ? `${k} show${k > 1 ? 's' : ''} marcado${k > 1 ? 's' : ''} no embalo.` : 'Nenhuma data livre, mas o nome ficou na boca do povo.'; } },
      { t: 'Deixar o som trabalhar sozinho', passive: true, fx: (S, c) => { P.proj(c.pid).artistas.forEach((x) => { arte(x).resp = Math.min(99, arte(x).resp + 0.8); }); return 'Crescimento orgânico. O respeito agradece.'; } },
    ],
  });
  E({
    id: 'pd_flop', title: 'Lançamento morno', trigger: true, cooldown: 25,
    cond: (S, c) => { const p = P.proj(c.pid); return p && P.contrato(p.artista); },
    text: (S, c) => `"${P.proj(c.pid).title}" fez ${U.num(P.proj(c.pid).week1)} streams na primeira semana. ${n(P.proj(c.pid).artista)} não quer nem abrir o Musicton.`,
    choices: [
      { t: 'Assumir a culpa pela divulgação', fx: (S, c) => { UZ.Rel.change(P.proj(c.pid).artista, 0.3, 'Assumiu a responsabilidade'); return sat(P.proj(c.pid).artista, 7); } },
      { t: 'Refazer a campanha (R$ 1.800)', req: () => tem(1800), fx: (S, c) => { const p = P.proj(c.pid), s = S.songs[p.songIds[0]]; UZ.Music.spend(p, 1800, 'divulgacao', 'Segunda campanha'); if (s) s.pk = Math.max(s.pk * 1.3, s.pk + 1800 * 1.5); return X.roll(p.q / 130) ? 'A segunda leva achou o público certo.' : 'Melhorou pouco.'; } },
      { t: 'Cobrar mais do artista', passive: true, fx: (S, c) => { const a = P.proj(c.pid).artista; if (X.roll(S.chars[a].traits.ambition * 0.7)) { arte(a).skill = Math.min(98, arte(a).skill + 1); return 'Pegou como desafio e foi treinar.'; } return sat(a, -10); } },
    ],
  });
  E({
    id: 'pd_criativo', tag: 'produtora', title: 'Conflito criativo', weight: 1.4, cooldown: 40,
    cond: () => P.ativos().some((p) => p.type !== 'set' && p.status === 'producao' && P.contrato(p.artista) && p.tracks.some((t) => t.lyr != null && t.vocal == null)),
    bind: () => { const p = U.pick(P.ativos().filter((x) => x.type !== 'set' && x.status === 'producao' && P.contrato(x.artista) && x.tracks.some((t) => t.lyr != null && t.vocal == null))); return p ? { pid: p.id, npc: p.artista } : null; },
    text: (S, c) => `${n(c.npc)} quer jogar fora parte de "${P.proj(c.pid).title}" e reescrever do zero. A equipe acha que já está bom.`,
    choices: [
      { t: 'Deixar reescrever', fx: (S, c) => { const p = P.proj(c.pid), ganho = Math.round(U.rf(-3, 9)); p.tracks.filter((t) => t.lyr != null && t.vocal == null).forEach((t) => { t.lyr = U.clamp(t.lyr + ganho, 5, 98); t.booked = false; }); (p.sessoes || []).filter((x) => x.day > dia()).forEach((x) => { x.day += 5; }); return junta(ganho > 0 ? `Ficou melhor: letras +${ganho}.` : 'Deu trabalho e não melhorou.', sat(c.npc, 7)); } },
      { t: 'Manter como está', fx: (S, c) => sat(c.npc, [-4, -8, -14][P.contrato(c.npc).aut]) },
      { t: 'Chamar o produtor musical para mediar', req: () => P.hab('produtor') > 0 || 'Sem produtor musical', fx: (S, c) => { const g = 1 + Math.round(P.hab('produtor') / 25); P.proj(c.pid).tracks.filter((t) => t.lyr != null && t.vocal == null).forEach((t) => { t.lyr = Math.min(98, t.lyr + g); }); return junta(`Acharam um meio-termo: letras +${g}.`, sat(c.npc, 2)); } },
      { t: 'Esperar a poeira baixar', passive: true, fx: (S, c) => sat(c.npc, -3) },
    ],
  });
  // briga no SET: três motivos, cada um com o seu título e as suas respostas
  const setDe = (c) => P.proj(c.pid), nota = (c, v) => setDe(c).tracks.forEach((t) => { if (t.lyr != null) t.lyr = U.clamp(t.lyr + v, 5, 98); });
  const fecha = (c, id) => { const p = setDe(c); if (p.artista !== id) p.artistas = p.artistas.filter((x) => x !== id).concat(id); };
  const daPraTirar = (c) => setDe(c).artistas.length > 3 && setDe(c).artista !== c.a;
  const tira = (c) => { const p = setDe(c); p.artistas = p.artistas.filter((x) => x !== c.a); };
  const engole = (c, disse) => { P.sat(c.a, -5); if (X.roll(0.3) && daPraTirar(c)) { tira(c); return `${n(c.a)} desistiu de participar.`; } return `${n(c.a)} ${disse}`; };
  const BRIGA = {
    fecha: {
      titulo: 'Ordem dos versos', texto: (c) => `${n(c.a)} e ${n(c.b)} querem fechar "${setDe(c).title}". Ninguém aceita rimar antes do outro.`,
      ops: [
        { t: (c) => `Deixar ${n(c.a)} fechar a música`, fx: (c) => { fecha(c, c.a); return junta(sat(c.a, 6), sat(c.b, -6)); } },
        { t: (c) => `Deixar ${n(c.b)} fechar a música`, fx: (c) => { fecha(c, c.b); return junta(sat(c.b, 6), sat(c.a, -6)); } },
        { t: () => 'Decidir no freestyle: quem ganhar fecha', fx: (c) => { const w = arte(c.a).skill + U.rf(0, 30) > arte(c.b).skill + U.rf(0, 30) ? c.a : c.b; fecha(c, w); nota(c, 4); arte(w).resp = Math.min(99, arte(w).resp + 1); return `${n(w)} ganhou e fecha a música. A disputa deixou os versos mais fortes.`; } },
        { t: () => 'Manter a ordem que já estava combinada', fx: (c) => engole(c, 'engoliu seco e gravou.') },
      ],
    },
    verso: {
      titulo: 'Isso foi pra mim?', texto: (c) => `${n(c.a)} ouviu o verso de ${n(c.b)} em "${setDe(c).title}" e acha que é uma indireta. Quer tirar satisfação.`,
      ops: [
        { t: (c) => `Pedir para ${n(c.b)} reescrever o verso`, fx: (c) => { const bom = X.roll(0.25 + arte(c.b).skill / 160); nota(c, bom ? 2 : -3); return junta(bom ? 'O verso novo ficou ainda melhor.' : 'O verso novo saiu mais fraco.', sat(c.a, 6), sat(c.b, -6)); } },
        { t: (c) => `Deixar ${n(c.a)} responder no próprio verso`, fx: (c) => { nota(c, 4); return junta('A troca de farpas virou a melhor parte da música.', sat(c.a, 3), sat(c.b, -3)); } },
        { t: () => 'Ouvir a faixa com os dois na sala', fx: (c) => (X.roll(0.55) ? junta(`${n(c.b)} explicou de quem falava e os dois riram.`, sat(c.a, 3), sat(c.b, 3)) : junta(`${n(c.b)} confirmou: era indireta mesmo.`, sat(c.a, -5), sat(c.b, -2))) },
        { t: () => 'Dizer que é coisa da cabeça e seguir', fx: (c) => engole(c, 'não se convenceu, mas gravou.') },
      ],
    },
    grana: {
      titulo: 'Quem ganha quanto', texto: (c) => `${n(c.a)} descobriu quanto os outros recebem por "${setDe(c).title}" e quer R$ 1.200 a mais para continuar.`,
      ops: [
        { t: () => 'Pagar o que pediu (R$ 1.200)', req: () => tem(1200), fx: (c) => { UZ.Music.spend(setDe(c), 1200, 'artistas', `Acerto com ${n(c.a)}`); return junta('-R$ 1.200 no caixa', sat(c.a, 6)); } },
        { t: () => 'Oferecer metade (R$ 600)', req: () => tem(600), fx: (c) => { if (!X.roll(0.6)) return junta('A oferta foi recusada.', sat(c.a, -4)); UZ.Music.spend(setDe(c), 600, 'artistas', `Acerto com ${n(c.a)}`); return junta('-R$ 600 no caixa', sat(c.a, 2)); } },
        { t: (c) => (daPraTirar(c) ? `Tirar ${n(c.a)} do SET` : 'Abrir as contas e explicar a divisão'), fx: (c) => {
          if (!daPraTirar(c)) return X.roll(0.5) ? junta('Com os números na mesa, fez sentido.', sat(c.a, 2)) : junta('Os números só pioraram a conversa.', sat(c.a, -4));
          tira(c); UZ.Rel.change(c.a, -0.8, 'Cortado(a) do SET', { hostile: true }); const l = arte(c.a).labelId; return junta(`${n(c.a)} saiu do projeto.`, sat(c.a, -14), l && l !== eu().id ? rel(l, -8, `Corte de ${n(c.a)} no SET`) : ''); } },
        { t: () => 'Manter o valor combinado', fx: (c) => engole(c, 'reclamou, mas gravou.') },
      ],
    },
  };
  E({
    id: 'pd_set_briga', tag: 'produtora', title: (S, c) => BRIGA[c.k].titulo, weight: 3, cooldown: 14,
    cond: () => P.ativos().some((p) => p.type === 'set' && !p.brigou),
    bind: () => { const p = P.ativos().find((x) => x.type === 'set' && !x.brigou && x.artistas.length >= 3); if (!p) return null; p.brigou = true; const l = U.shuffle(p.artistas); return { pid: p.id, a: l[0], b: l[1], npc: l[0], k: U.pick(Object.keys(BRIGA)) }; },
    text: (S, c) => BRIGA[c.k].texto(c),
    choices: [0, 1, 2, 3].map((i) => ({ passive: i === 3, t: (S, c) => BRIGA[c.k].ops[i].t(c), req: (S, c) => { const r = BRIGA[c.k].ops[i].req; return r ? r(c) : true; }, fx: (S, c) => (setDe(c) ? BRIGA[c.k].ops[i].fx(c) : 'O projeto já tinha acabado.') })),
  });
  E({
    id: 'pd_quebrou', tag: 'produtora', title: 'Equipamento parado', weight: 0.9, cooldown: 80,
    cond: () => pd().equip.length > 4,
    bind: () => { const e = P.eq(U.pick(pd().equip)); return { eq: e.id, v: Math.max(150, Math.round(e.preco * U.rf(0.08, 0.2) / 50) * 50) }; },
    text: (S, c) => `${P.eq(c.eq).nome} parou no meio da sessão. O conserto sai por ${U.money(c.v)}.`,
    choices: [
      { t: (S, c) => `Consertar (${U.money(c.v)})`, req: (S, c) => tem(c.v), fx: (S, c) => paga(c.v, 'manutencao', `Conserto: ${P.eq(c.eq).nome}`) },
      { t: 'Tentar arrumar em casa', fx: (S, c) => (X.roll(0.35 + P.hab('engenheiro') / 160) ? 'Funcionou. Ninguém sabe como.' : (P.vendeEquip(c.eq), 'Piorou. O que sobrou foi vendido como peça.')) },
      { t: 'Vender do jeito que está', passive: true, fx: (S, c) => P.vendeEquip(c.eq).msg || 'Vendido.' },
    ],
  });
  E({
    id: 'pd_atraso', tag: 'produtora', title: 'Produção atrasada', weight: 1, cooldown: 50,
    cond: () => P.ativos().some((p) => (p.sessoes || []).some((x) => x.day > dia())),
    bind: () => { const p = U.pick(P.ativos().filter((x) => (x.sessoes || []).some((y) => y.day > dia()))); return p ? { pid: p.id, npc: p.artista } : null; },
    text: (S, c) => `Faltou luz na rua do estúdio e a sessão de "${P.proj(c.pid).title}" pode atrasar uma semana.`,
    choices: [
      { t: 'Alugar gerador (R$ 450)', req: () => tem(450), fx: () => paga(450, 'producao', 'Gerador') },
      { t: 'Remarcar', passive: true, fx: (S, c) => { P.proj(c.pid).sessoes.filter((x) => x.day > dia()).forEach((x) => { x.day += 7; }); return 'Sessões empurradas em 7 dias.'; } },
      { t: 'Gravar no escuro, com bateria e lanterna', fx: (S, c) => { const p = P.proj(c.pid), ok = X.roll(0.5); p.sessoes.filter((x) => x.day > dia()).forEach((x) => { x.q = U.clamp(x.q + (ok ? 5 : -10), 5, 97); }); return ok ? 'Virou clima. A voz saiu diferente, no bom sentido.' : 'O ruído entrou na gravação.'; } },
    ],
  });

  // ======================= EQUIPE, DINHEIRO E OPORTUNIDADES =======================
  E({
    id: 'pd_func_aumento', tag: 'produtora', title: 'Pedido de aumento', weight: 1.1, cooldown: 60,
    cond: () => pd().func.some((f) => dia() - f.desde > 120),
    bind: () => { const f = U.pick(pd().func.filter((x) => dia() - x.desde > 120)); return { fu: f.id, v: Math.round(Math.max(f.sal * 1.12, P.salario(f.role, f.skill) * 1.02) / 50) * 50 }; },
    text: (S, c) => { const f = pd().func.find((x) => x.id === c.fu); return `${f.nome}, ${D.func[f.role].nome.toLowerCase()}, pediu aumento: de ${U.money(f.sal)} para ${U.money(c.v)} por mês.`; },
    choices: [
      { t: 'Dar o aumento', fx: (S, c) => { const f = pd().func.find((x) => x.id === c.fu); if (!f) return ''; f.sal = c.v; f.moral = Math.min(100, f.moral + 20); f.desde = dia(); return 'Aumento dado.'; } },
      { t: 'Oferecer metade', fx: (S, c) => { const f = pd().func.find((x) => x.id === c.fu); if (!f) return ''; f.sal = Math.round((f.sal + c.v) / 2 / 50) * 50; f.moral += 4; f.desde = dia(); return 'Aceitou o meio-termo.'; } },
      { t: 'Agora não dá', passive: true, fx: (S, c) => { const f = pd().func.find((x) => x.id === c.fu); if (!f) return ''; f.moral -= 22; f.desde = dia() - 60; if (f.moral < 45 || X.roll(0.25 * (1 - f.leal) + 0.05)) { P.demite(f.id, true); return `${f.nome} pediu as contas.`; } return 'Ficou, sem muito ânimo.'; } },
    ],
  });
  E({
    id: 'pd_func_proposta', tag: 'produtora', title: 'Estão levando sua equipe', weight: 0.9, cooldown: 90,
    cond: () => pd().func.some((f) => f.skill > 40),
    bind: () => { const f = U.pick(pd().func.filter((x) => x.skill > 40)), r = rival(); return r ? { fu: f.id, org: r.id, v: Math.round(f.sal * 1.35 / 50) * 50 } : null; },
    text: (S, c) => { const f = pd().func.find((x) => x.id === c.fu); return `${O(c.org).nome} ofereceu ${U.money(c.v)} por mês para ${f.nome}, ${D.func[f.role].nome.toLowerCase()}.`; },
    choices: [
      { t: 'Igualar a proposta', fx: (S, c) => { const f = pd().func.find((x) => x.id === c.fu); if (!f) return ''; f.sal = c.v; f.moral = 90; return `${f.nome} ficou.`; } },
      { t: 'Lembrar do que construíram juntos', fx: (S, c) => { const f = pd().func.find((x) => x.id === c.fu); if (!f) return ''; if (X.roll(0.15 + f.leal * 0.4 + f.moral / 300)) { f.moral += 8; return `${f.nome} ficou pelo projeto.`; } P.demite(f.id, true); O(c.org).pd.func++; return `${f.nome} foi embora.`; } },
      { t: 'Desejar boa sorte', passive: true, fx: (S, c) => { const f = pd().func.find((x) => x.id === c.fu); if (!f) return ''; P.demite(f.id, true); return junta(`${f.nome} saiu bem com a casa.`, rel(c.org, 3, 'Saída amigável de funcionário')); } },
    ],
  });
  E({
    id: 'pd_caixa', title: 'Caixa no vermelho', trigger: true, cooldown: 20,
    text: () => `O caixa da produtora está em ${U.money(pd().caixa)}. Salários e aluguel vencem de novo no mês que vem.`,
    choices: [
      { t: () => `Cobrir do seu bolso (${U.money(Math.ceil((-pd().caixa + 2000) / 500) * 500)})`, req: (S) => S.player.money >= Math.ceil((-pd().caixa + 2000) / 500) * 500 || 'Você não tem', fx: () => P.aporte(Math.ceil((-pd().caixa + 2000) / 500) * 500).msg },
      { t: 'Vender o equipamento mais caro', req: () => pd().equip.length > 0 || 'Nada para vender', fx: () => P.vendeEquip(pd().equip.slice().sort((a, b) => P.eq(b).preco - P.eq(a).preco)[0]).msg },
      { t: 'Antecipar shows com desconto', req: () => elenco().length > 0 || 'Sem elenco', fx: () => { let v = 0; elenco().slice(0, 4).forEach((id) => { const c = S0().chars[id]; v += P.cache(c, P.tierShow(c)) * P.contrato(id).fatia * 0.8; P.contrato(id).cans += 14; P.sat(id, -4); }); v = Math.round(v); P.tx(v, 'shows', 'Shows antecipados'); return `+${U.money(v)} no caixa, elenco cansado.`; } },
      { t: 'Aguentar', passive: true, fx: () => { todos(-3); return 'O boato chegou ao elenco.'; } },
    ],
  });
  E({
    id: 'pd_patrocinio', tag: 'produtora', title: 'Patrocinador', cat: 'negocio', weight: () => 0.8 + P.tem('comercial') * 0.9, cooldown: 70,
    cond: () => elenco().length > 0 && pd().nivel >= 2,
    bind: (S) => { const c = U.pickW(elenco(), (id) => P.popDe(S.chars[id]) + 1), m = U.pick(Object.values(S.orgs).filter((o) => o.type === 'brand')); return m ? { npc: c, m: m.id, v: Math.round((500 + UZ.CFG.SHOWS.feeBase(UZ.Chars.artistInf(S.chars[c])) * 1.1) * U.rf(0.8, 1.3) / 50) * 50 } : null; },
    text: (S, c) => `${S.orgs[c.m].nome} quer ${n(c.npc)} numa campanha. Pagam ${U.money(c.v)}, mas querem mudar uma letra para não assustar cliente.`,
    choices: [
      { t: (S, c) => `Fechar (${U.money(Math.round(c.v * P.contrato(c.npc).fatia))} para a casa)`, fx: (S, c) => { const v = Math.round(c.v * P.contrato(c.npc).fatia); P.tx(v, 'patrocinio', `${S.orgs[c.m].nome} com ${n(c.npc)}`); P.contrato(c.npc).rec += v; arte(c.npc).resp = Math.max(0, arte(c.npc).resp - 1.2); arte(c.npc).fans *= 1.01; P.ganhaXp(8); return junta(`+${U.money(v)} no caixa`, S.chars[c.npc].values === 'arte' || S.chars[c.npc].values === 'consciente' ? sat(c.npc, -7) : sat(c.npc, 5)); } },
      { t: 'Fechar só se não mexerem na letra', fx: (S, c) => { if (!X.roll(0.4 + P.hab('empresario') / 250 + (P.tem('comercial') ? 0.12 : 0))) return 'A marca desistiu.'; const v = Math.round(c.v * P.contrato(c.npc).fatia * 0.85); P.tx(v, 'patrocinio', `${S.orgs[c.m].nome} com ${n(c.npc)}`); P.ganhaXp(10); return junta(`+${U.money(v)} no caixa`, sat(c.npc, 9)); } },
      { t: 'Recusar', passive: true, fx: (S, c) => { arte(c.npc).resp = Math.min(99, arte(c.npc).resp + 0.6); return 'A cena respeitou.'; } },
    ],
  });
  E({
    id: 'pd_licenca', tag: 'produtora', title: 'Música na série', weight: () => 0.5 + P.tem('comercial') * 0.6, cooldown: 110,
    cond: (S) => Object.values(S.songs).some((s) => s.lb === eu().id && s.q > 50),
    bind: (S) => { const s = U.pick(Object.values(S.songs).filter((x) => x.lb === eu().id && x.q > 50)); return { sid: s.id, npc: s.a, v: Math.round((900 + s.q * s.q * 0.9) * U.rf(0.8, 1.4) / 100) * 100 }; },
    text: (S, c) => `Uma série nacional quer "${S.songs[c.sid] ? S.songs[c.sid].t : 'uma faixa sua'}" numa cena importante. Oferecem ${U.money(c.v)}, divididos meio a meio com o artista.`,
    choices: [
      { t: 'Licenciar', fx: (S, c) => { P.tx(c.v / 2, 'licenciamento', 'Música em série'); const s = S.songs[c.sid]; if (s) s.pk = s.pk * 1.2 + 800; P.ganhaXp(12); return `+${U.money(c.v / 2)} no caixa e gente nova ouvindo.`; } },
      { t: 'Pedir 50% a mais', fx: (S, c) => { if (X.roll(0.38 + P.hab('empresario') / 300)) { P.tx(c.v * 0.75, 'licenciamento', 'Música em série'); P.ganhaXp(14); return `Toparam: +${U.money(c.v * 0.75)} no caixa.`; } return 'Escolheram outra música.'; } },
      { t: 'Recusar', passive: true, fx: () => 'Ficou para a próxima.' },
    ],
  });
  E({
    id: 'pd_servico', title: 'Pedido de serviço', trigger: true, cooldown: 0,
    text: (S, c) => { const x = c.sv; return `${x.cliente[0].toUpperCase() + x.cliente.slice(1)} quer contratar a produtora: ${D.servicos[x.tipo].nome.toLowerCase()} em ${x.dias} dias por ${U.money(x.valor)}. Custo estimado: ${U.money(x.custo)}. Esperam qualidade ${x.exig}; a casa entrega perto de ${P.qServ(x.tipo)}.`; },
    choices: [
      { t: (S, c) => `Aceitar (${U.money(c.sv.valor)})`, req: (S, c) => (pd().servicos.length >= P.capServ() ? 'Limite de serviços' : tem(c.sv.custo)), fx: (S, c) => P.aceitaServico(c.sv) || 'Serviço fechado. Ele aparece em Projetos até a entrega.' },
      { t: 'Pedir 20% a mais', req: (S, c) => (pd().servicos.length >= P.capServ() ? 'Limite de serviços' : tem(c.sv.custo)), fx: (S, c) => { if (!X.roll(0.42 + P.hab('empresario') / 260 + (P.tem('comercial') ? 0.1 : 0) + pd().nivel * 0.01)) return 'O cliente achou caro e procurou outra casa.'; c.sv.valor = Math.round(c.sv.valor * 1.2 / 50) * 50; return P.aceitaServico(c.sv) || `Fechado por ${U.money(c.sv.valor)}.`; } },
      { t: 'Pedir uma semana a mais de prazo', req: (S, c) => (pd().servicos.length >= P.capServ() ? 'Limite de serviços' : tem(c.sv.custo)), fx: (S, c) => { if (!X.roll(0.7)) return 'O cliente tinha pressa.'; c.sv.dias += 7; c.sv.exig = Math.max(10, c.sv.exig - 5); return P.aceitaServico(c.sv) || 'Fechado, com folga no prazo.'; } },
      { t: 'Recusar', passive: true, fx: () => 'Serviço recusado.' },
    ],
  });
  E({
    id: 'pd_festival', tag: 'produtora', title: 'Convite para festival', weight: 0.9, cooldown: 100,
    cond: () => elenco().length >= 2 && pd().nivel >= 3,
    bind: (S) => { const l = elenco().sort((a, b) => arte(b).fans - arte(a).fans).slice(0, 4); return { l, npc: l[0], v: Math.round(U.sum(l, (id) => P.cache(S.chars[id], P.tierShow(S.chars[id]))) * 0.8 / 100) * 100 }; },
    text: (S, c) => `Um festival quer um palco inteiro com o elenco da ${eu().nome}: ${c.l.map(n).join(', ')}. Pagam ${U.money(c.v)} pelo pacote.`,
    choices: [
      { t: 'Levar a casa toda', fx: (S, c) => { const l = c.l.filter((id) => P.contrato(id)); let v = 0; l.forEach((id) => { v += (c.v / c.l.length) * P.contrato(id).fatia; arte(id).fans += 80 + Math.sqrt(arte(id).fans) * 5; P.contrato(id).cans += 10; P.contrato(id).show = dia(); P.sat(id, 6); }); v = Math.round(v); P.tx(v, 'shows', 'Palco da casa em festival'); P.ganhaXp(24); post(casa(), 'Um palco inteiro só com a nossa gente. Obrigado, festival.', 'show'); return `+${U.money(v)} no caixa · O elenco ganhou público junto.`; } },
      { t: 'Produzir o palco por conta própria (R$ 4.000)', req: () => tem(4000), fx: (S, c) => { const r = U.rf(0.5, 1.5) + P.hab('marketing') / 400, v = Math.round((4000 + c.v * 0.5) * r); P.tx(-4000, 'eventos', 'Palco em festival'); P.tx(v, 'eventos', 'Bilheteria do palco em festival'); P.ganhaXp(30); c.l.forEach((id) => { if (P.contrato(id)) { arte(id).buzz += 3; P.sat(id, 5); } }); return `Entraram ${U.money(v)}.`; } },
      { t: 'Passar desta vez', passive: true, fx: (S, c) => sat(c.npc, -3) },
    ],
  });
  E({
    id: 'pd_novato', tag: 'produtora', title: 'Fita na porta', weight: 1.3, cooldown: 35,
    cond: () => eu().roster.length < P.limArt(),
    bind: () => { const l = UZ.Chars.activeArtists().filter((c) => !c.art.labelId && c.art.status === 'ativo' && P.popDe(c) < 26 && !pd().indic.some((x) => x.id === c.id)); return l.length ? { npc: U.pick(l).id } : null; },
    text: (S, c) => `${n(c.npc)} esperou na porta do estúdio com um pen drive na mão. "Escuta três minutos. Se não gostar, eu nunca mais apareço."`,
    choices: [
      { t: 'Ouvir na hora', fx: (S, c) => { const x = S.chars[c.npc]; pd().indic.push({ id: c.npc, d: dia(), via: 'Bateu na sua porta' }); UZ.Rel.ensure(c.npc, 0, { silent: true }); UZ.Rel.change(c.npc, 0.8, 'Ouviu na porta do estúdio'); const m = P.pot(x) - x.art.skill; return `${m > 25 ? 'Cru, mas tem alguma coisa ali.' : m > 12 ? 'Tem futuro.' : 'Já faz o que sabe fazer.'} ${n(c.npc)} entrou na lista de prospecção.`; } },
      { t: 'Pedir para deixar o contato', passive: true, fx: (S, c) => { pd().indic.push({ id: c.npc, d: dia(), via: 'Deixou contato' }); return `${n(c.npc)} deixou o número.`; } },
      { t: 'Mandar embora', fx: (S, c) => { UZ.Rel.ensure(c.npc, 0, { silent: true }); UZ.Rel.change(c.npc, -0.5, 'Mandou embora da porta'); return 'Foi embora sem olhar para trás.'; } },
    ],
  });

  // ======================= CONFLITOS COM OUTRAS PRODUTORAS =======================
  E({
    id: 'pd_pendrive', tag: 'produtora', title: 'Sumiu o pen drive', cat: 'treta', weight: 1.1, cooldown: 160,
    cond: () => emProducao().length > 0,
    bind: () => { const p = U.pick(emProducao()), r = rival(); if (!r) return null; const a = doRival(r); return a ? { pid: p.id, org: r.id, r: a, npc: p.artista, foi: U.chance(0.62) } : null; },
    text: (S, c) => `O pen drive com as vozes de "${P.proj(c.pid).title}", de ${n(c.npc)}, sumiu do estúdio. Na véspera, ${n(c.r)}, da ${O(c.org).nome}, passou lá para "tomar um café".`,
    choices: [
      { t: 'Acusar em público', fx: (S, c) => { post(casa(), `Quem levou o material de "${P.proj(c.pid).title}" sabe que levou. A gente também sabe.`); IA.abre(eu().id, c.org, 'roubo', `o sumiço de "${P.proj(c.pid).title}"`, c.npc, c.r); if (c.foi) { IA.ofende(c.org, -20, `Pen drive de "${P.proj(c.pid).title}"`); X.later(4, 'pd_pendrive2', { pid: c.pid, org: c.org, r: c.r }); return 'A pressão está em cima deles.'; } rel(c.org, -24, 'Acusação sem prova'); return 'Eles negam, e você não tem prova.'; } },
      { t: 'Procurar provas antes (R$ 600)', req: () => tem(600), fx: (S, c) => { P.tx(-600, 'outros', 'Câmeras e chaveiro'); if (c.foi && X.roll(0.65)) { X.later(3, 'pd_pendrive2', { pid: c.pid, org: c.org, r: c.r, prova: true }); return `A câmera da rua mostra ${n(c.r)} saindo com o pen drive.`; } return c.foi ? 'As imagens não ajudaram.' : 'Achado: estava atrás da mesa. Ninguém roubou nada.'; } },
      { t: 'Regravar tudo e reforçar a segurança', fx: (S, c) => { const p = P.proj(c.pid), t = p.tracks.filter((x) => x.vocal != null); t.forEach((x) => { x.vocal = null; x.mix = null; x.booked = false; }); return junta(`${t.length} faixa${t.length > 1 ? 's' : ''} para gravar de novo.`, sat(c.npc, -5)); } },
      { t: 'Esperar aparecer', passive: true, fx: (S, c) => { if (!c.foi || X.roll(0.3)) return 'Apareceu na mochila do artista.'; X.later(8, 'pd_vazou', { pid: c.pid, org: c.org }); return 'Nenhum sinal até agora.'; } },
    ],
  });
  E({
    id: 'pd_pendrive2', title: 'O material reapareceu', cat: 'treta', trigger: true, cooldown: 0,
    cond: (S, c) => eu() && P.proj(c.pid), bind: (S, c) => (eu() && P.proj(c.pid) && O(c.org) && S.chars[c.r] ? {} : null),
    text: (S, c) => `${O(c.org).nome} chamou para conversar. ${c.prova ? `Com a imagem na mesa, ${n(c.r)} admitiu que pegou.` : `${n(c.r)} diz que "achou" o pen drive e quer devolver.`}`,
    choices: [
      { t: 'Aceitar de volta e exigir desculpas', fx: (S, c) => { const m = IA.mem(eu().id, c.org)[0]; const cf = IA.comigo(c.org); if (X.roll(0.55 + (c.prova ? 0.25 : 0))) { post('page:' + O(c.org).nome, `Houve um erro grave de alguém da nossa equipe com a ${eu().nome}. Pedimos desculpas.`); if (m) m.pago = 1; IA.calor(cf, -30); return junta('Desculpas públicas.', rel(c.org, 10, 'Pediram desculpas')); } IA.abre(eu().id, c.org, 'roubo', 'o pen drive', null, c.r); return junta('Devolveram, sem desculpa nenhuma.', rel(c.org, -4, 'Sem desculpas')); } },
      { t: 'Cobrar indenização (R$ 5.000)', fx: (S, c) => { if (X.roll(c.prova ? 0.75 : 0.3)) { P.tx(5000, 'multas', `Indenização da ${O(c.org).nome}`); O(c.org).pd.caixa -= 5000; return junta('Pagaram para encerrar.', rel(c.org, -8, 'Indenização')); } IA.abre(eu().id, c.org, 'roubo', 'a indenização do pen drive', null, c.r); return junta('Não pagaram, e o clima azedou.', rel(c.org, -12, 'Cobrança de indenização')); } },
      { t: 'Encerrar em silêncio', passive: true, fx: (S, c) => { IA.calor(IA.comigo(c.org), -40); return junta('Assunto morto.', rel(c.org, 6, 'Resolvido em silêncio')); } },
      { t: 'Transformar em diss', req: () => elenco().length > 0 || 'Sem elenco', fx: (S, c) => { const a = P.proj(c.pid).artista; if (!P.contrato(a)) return 'O artista não quis.'; const s = UZ.Music.npcRelease(S.chars[a], { theme: 'diss', target: c.r }); arte(a).buzz += 6; IA.abre(eu().id, c.org, 'diss', 'o pen drive', a, c.r); news('treta', `${n(a)} responde a ${n(c.r)} em "${s.t}"`, `O caso do pen drive virou música.`); return junta(`"${s.t}" está no ar.`, rel(c.org, -18, 'Diss'), sat(a, 5)); } },
    ],
  });
  E({
    id: 'pd_vazou', title: 'Vazou', cat: 'treta', trigger: true, cooldown: 30, tone: 'bad',
    cond: (S, c) => eu() && P.proj(c.pid), bind: (S, c) => (eu() && P.proj(c.pid) ? {} : null),
    text: (S, c) => `Uma faixa de "${P.proj(c.pid).title}" está circulando em grupos de mensagem, sem mix e sem capa.${c.org && O(c.org) ? ` O arquivo saiu de um perfil ligado à ${O(c.org).nome}.` : ''}`,
    choices: [
      { t: 'Soltar oficialmente o quanto antes', fx: (S, c) => { const p = P.proj(c.pid); p.artistas.forEach((x) => { arte(x).buzz = Math.min(22, arte(x).buzz + 5); }); p.vazou = 1; return 'A curiosidade virou hype. Agora é correr com o lançamento.'; } },
      { t: 'Derrubar os links (R$ 800)', req: () => tem(800), fx: (S, c) => { if (c.org && O(c.org)) IA.ofende(c.org, -8, `Vazamento de "${P.proj(c.pid).title}"`); return junta(paga(800, 'outros', 'Derrubar vazamento'), P.hab('imprensa') || X.roll(0.6) ? 'Sumiu da internet em dois dias.' : 'Sempre sobra uma cópia.'); } },
      { t: 'Acusar quem vazou', req: (S, c) => !!(c.org && O(c.org)) || 'Ninguém sabe quem foi', fx: (S, c) => { IA.ofende(c.org, -16, `Vazamento de "${P.proj(c.pid).title}"`); IA.abre(eu().id, c.org, 'vazamento', `o vazamento de "${P.proj(c.pid).title}"`, P.proj(c.pid).artista); post(casa(), 'Trabalho de meses não é brinquedo. Isso não vai ficar assim.'); return 'A cena tomou partido.'; } },
      { t: 'Ignorar', passive: true, fx: (S, c) => { const p = P.proj(c.pid); p.tracks.forEach((t) => { if (t.lyr != null) t.lyr = Math.max(5, t.lyr - 3); }); return junta('A surpresa se perdeu.', P.contrato(p.artista) ? sat(p.artista, -7) : ''); } },
    ],
  });
  E({
    id: 'pd_agressao', tag: 'produtora', title: 'Confusão na saída do show', cat: 'treta', weight: 0.8, cooldown: 170,
    cond: () => elenco().length > 0,
    bind: () => { const r = rival(); const a = r && doRival(r), m = U.pick(elenco()); return a ? { org: r.id, a, npc: m } : null; },
    text: (S, c) => `Alguém da equipe de ${n(c.a)}, da ${O(c.org).nome}, empurrou ${n(c.npc)} na saída de um show. Tem vídeo, tem hematoma e tem dois lados da história.`,
    choices: [
      { t: 'Ficar do lado do seu artista, em público', fx: (S, c) => { post(casa(), `${n(c.npc)} não está sozinho(a). Violência não é treta, é violência.`); IA.ofende(c.org, -14, `Agressão a ${n(c.npc)}`); IA.abre(eu().id, c.org, 'agressao', `a agressão a ${n(c.npc)}`, c.npc, c.a); return junta(sat(c.npc, 13), 'O caso tomou as redes.'); } },
      { t: 'Ouvir os dois lados antes', fx: (S, c) => { const culpa = U.chance(0.25); if (culpa) return junta(`O vídeo inteiro mostra ${n(c.npc)} provocando antes.`, sat(c.npc, -4), rel(c.org, 5, 'Tratou o caso com calma')); IA.ofende(c.org, -7, `Agressão a ${n(c.npc)}`); return junta(`${n(c.npc)} não teve culpa, e você pode cobrar isso.`, sat(c.npc, 3)); } },
      { t: 'Levar para a justiça (R$ 1.500)', req: () => tem(1500), fx: (S, c) => { P.tx(-1500, 'outros', 'Advogado'); IA.ofende(c.org, -12, `Processo por agressão a ${n(c.npc)}`); X.later(U.ri(30, 50), 'pd_processo', { org: c.org, npc: c.npc }); return junta('Processo aberto.', sat(c.npc, 9)); } },
      { t: 'Pedir para o artista deixar quieto', passive: true, fx: (S, c) => { UZ.Rel.change(c.npc, -0.4, 'Não apoiou depois da agressão'); todos(-3, c.npc); return sat(c.npc, -17); } },
    ],
  });
  E({
    id: 'pd_processo', title: 'Saiu a decisão', trigger: true, cooldown: 0, notice: true, app: 'carreira',
    bind: (S, c) => (eu() && O(c.org) ? { v: X.roll(0.65) ? U.ri(4, 11) * 1000 : 0 } : null),
    text: (S, c) => (c.v ? `A justiça mandou a ${O(c.org).nome} pagar ${U.money(c.v)} pelo caso de ${n(c.npc)}` : `O processo contra a ${O(c.org).nome} foi arquivado por falta de provas`),
    fx: (S, c) => { if (c.v) { P.tx(c.v, 'multas', 'Indenização judicial'); if (P.contrato(c.npc)) P.sat(c.npc, 8); } return ''; },
  });
  E({
    id: 'pd_plagio', tag: 'produtora', title: 'Esse refrão é meu', cat: 'treta', weight: 0.9, cooldown: 140,
    cond: (S) => Object.values(S.songs).some((s) => s.lb === eu().id && dia() - s.r < 120),
    bind: (S) => { const s = U.pick(Object.values(S.songs).filter((x) => x.lb === eu().id && dia() - x.r < 120 && P.contrato(x.a))), r = rival(); const a = r && s && doRival(r); return a ? { sid: s.id, npc: s.a, org: r.id, a, foi: U.chance(0.4) } : null; },
    text: (S, c) => `${n(c.a)}, da ${O(c.org).nome}, diz que ${n(c.npc)} copiou o refrão de uma música sua em "${S.songs[c.sid] ? S.songs[c.sid].t : 'uma faixa'}". Tem gente comparando os áudios.`,
    choices: [
      { t: 'Bater de frente: não houve cópia', fx: (S, c) => { IA.abre(eu().id, c.org, 'plagio', `o refrão de "${S.songs[c.sid] ? S.songs[c.sid].t : ''}"`, c.npc, c.a); if (c.foi) { arte(c.npc).resp = Math.max(0, arte(c.npc).resp - 4); return junta('A comparação lado a lado pegou mal.', rel(c.org, -14, 'Acusação de plágio')); } arte(c.npc).resp = Math.min(99, arte(c.npc).resp + 1.5); return junta('Um músico conhecido explicou que não tem nada a ver.', sat(c.npc, 8), rel(c.org, -8, 'Acusação de plágio')); } },
      { t: 'Dar crédito e parte dos direitos', fx: (S, c) => { const s = S.songs[c.sid]; if (s) { s.pe = (s.pe || 0) * 0.6; if (!s.f.includes(c.a)) s.f.push(c.a); } return junta('Resolvido no papel.', rel(c.org, 11, 'Crédito resolvido'), sat(c.npc, c.foi ? 1 : -9)); } },
      { t: 'Chamar para um remix juntos', fx: (S, c) => { if (!X.roll(0.35 + IA.rel(eu().id, c.org) / 150 + (P.tem('reuniao') ? 0.1 : 0))) { rel(c.org, -5, 'Recusou o remix'); return 'Recusaram com risada.'; } const s = S.songs[c.sid]; if (s) { s.pk = s.pk * 1.25 + arte(c.a).fans * 0.05; if (!s.f.includes(c.a)) s.f.push(c.a); } P.ganhaXp(12); return junta('A treta virou remix e a música ganhou vida nova.', rel(c.org, 13, 'Remix juntos')); } },
      { t: 'Não comentar', passive: true, fx: (S, c) => { if (c.foi) arte(c.npc).resp = Math.max(0, arte(c.npc).resp - 2); return junta('O assunto rendeu uma semana.', sat(c.npc, -5)); } },
    ],
  });
  E({
    id: 'pd_diss', tag: 'produtora', title: 'Citaram seu nome', cat: 'treta', weight: 1, cooldown: 90,
    cond: () => elenco().length > 0,
    bind: () => { const r = rival((o) => IA.rel(eu().id, o.id) < 10); const a = r && doRival(r), m = U.pick(elenco()); return a ? { org: r.id, a, npc: m } : null; },
    text: (S, c) => { return `${n(c.a)}, da ${O(c.org).nome}, soltou uma faixa com recado para ${n(c.npc)}: "${eu().nome} é estúdio de quintal com CNPJ".`; },
    choices: [
      { t: (S, c) => `Deixar ${n(c.npc)} responder`, fx: (S, c) => { const s = UZ.Music.npcRelease(S.chars[c.npc], { theme: 'diss', target: c.a }), g = s.q + U.rf(-10, 10) > arte(c.a).skill; arte(c.npc).buzz += 5; arte(c.a).buzz += 3; arte(c.npc).resp = U.clamp(arte(c.npc).resp + (g ? 2.5 : -2), 0, 99); IA.abre(eu().id, c.org, 'diss', `as diss entre ${n(c.npc)} e ${n(c.a)}`, c.npc, c.a); news('treta', `${n(c.npc)} responde a ${n(c.a)}`, g ? 'A resposta foi bem recebida.' : 'O público achou a resposta fraca.'); return junta(`"${s.t}" ${g ? 'foi bem recebida' : 'não convenceu'}.`, sat(c.npc, 6), rel(c.org, -12, 'Troca de diss')); } },
      { t: 'Responder com trabalho', fx: (S, c) => { post(casa(), 'Quintal, sim. E olha quanta gente boa saiu daqui.'); todos(2); return junta('O elenco gostou da postura.', rel(c.org, -3, 'Provocação')); } },
      { t: 'Chamar para uma batalha pública', fx: (S, c) => { const g = arte(c.npc).battle + arte(c.npc).skill + U.rf(0, 50) > arte(c.a).battle + arte(c.a).skill + U.rf(0, 50), v = 1200 + Math.round(Math.sqrt(arte(c.npc).fans + arte(c.a).fans) * 4); P.tx(v, 'eventos', 'Batalha entre as casas'); arte(g ? c.npc : c.a).resp = Math.min(99, arte(g ? c.npc : c.a).resp + 3); return junta(`${n(g ? c.npc : c.a)} venceu.`, `+${U.money(v)} no caixa`, g ? sat(c.npc, 8) : sat(c.npc, -5), rel(c.org, 5, 'Resolveram na rima')); } },
      { t: 'Ignorar', passive: true, fx: (S, c) => (X.roll(temper(c.npc)) ? (post(c.npc, 'Eu queria responder. Me pediram para ficar quieto(a).'), sat(c.npc, -8)) : 'Passou batido.') },
    ],
  });
  E({
    id: 'pd_data', tag: 'produtora', title: 'Mesma noite, mesma casa', cat: 'treta', weight: 0.9, cooldown: 100,
    cond: () => pd().shows.length > 0,
    bind: () => { const e = U.pick(pd().shows.filter((x) => x.d > dia() + 1)), r = rival(); return e && r ? { sh: e.id, npc: e.char, org: r.id, casa: UZ.World.poi(e.poi).nome } : null; },
    text: (S, c) => `${O(c.org).nome} diz que a data de ${n(c.npc)} ${U.noNa(c.casa)} já estava prometida para eles. A casa quer que vocês se entendam.`,
    choices: [
      { t: 'Dividir a noite', fx: (S, c) => { const e = pd().shows.find((x) => x.id === c.sh); if (e) { e.fee = Math.round(e.fee * 0.75); e.crowd = Math.round(e.crowd * 1.3); } return junta('Duas casas, um palco.', rel(c.org, 9, 'Dividiram uma noite')); } },
      { t: 'Bater o pé pela data', fx: (S, c) => { if (X.roll(0.5 + (pd().nivel - O(c.org).pd.nivel) * 0.06)) return junta('A data é sua.', rel(c.org, -10, 'Disputa por data')); pd().shows = pd().shows.filter((x) => x.id !== c.sh); return junta('A casa ficou com eles.', sat(c.npc, -6), rel(c.org, -5, 'Disputa por data')); } },
      { t: 'Ceder a data', passive: true, fx: (S, c) => { pd().shows = pd().shows.filter((x) => x.id !== c.sh); return junta(rel(c.org, 8, 'Cedeu uma data'), sat(c.npc, -6)); } },
    ],
  });
  E({
    id: 'pd_conf_segue', title: 'A briga continua', cat: 'treta', trigger: true, cooldown: 32,
    cond: (S, c) => { const x = IA.conf(c.cf); return x && x.st === 'ativo'; },
    text: (S, c) => { const x = IA.conf(c.cf), o = O(c.org); return `A história com a ${o.nome} sobre ${x.causa} não morreu. ${x.t > 60 ? 'Fãs dos dois lados se atacam e patrocinador já ligou preocupado.' : 'Os dois lados esperam o próximo passo.'}`; },
    choices: [
      { t: 'Subir o tom', fx: (S, c) => { const x = IA.conf(c.cf); IA.calor(x, 18); post(casa(), 'A gente não começou. Mas também não vai baixar a cabeça.'); elenco().forEach((id) => { arte(id).buzz = Math.min(20, arte(id).buzz + 1.2); }); IA.npcs().filter((o) => o.id !== c.org && IA.rel(o.id, c.org) > 40).forEach((o) => IA.muda(eu().id, o.id, -4, `Briga com a ${O(c.org).nome}`)); return junta('Mais holofote, mais desgaste.', rel(c.org, -9, 'Subiu o tom'), X.roll(0.35) ? (todos(-3), 'Parte do elenco está cansada disso.') : ''); } },
      { t: 'Pedir para uma produtora amiga mediar', req: (S, c) => !!IA.npcs().find((o) => o.id !== c.org && IA.rel(eu().id, o.id) > 25) || 'Nenhuma produtora amiga', fx: (S, c) => { const m = IA.npcs().filter((o) => o.id !== c.org && IA.rel(eu().id, o.id) > 25).sort((a, b) => IA.rel(b.id, c.org) - IA.rel(a.id, c.org))[0], x = IA.conf(c.cf); if (X.roll(0.5 + IA.rel(m.id, c.org) / 200)) { IA.calor(x, -60); if (x.st !== 'fim') IA.fecha(x, 'mediado'); P.ganhaXp(20); news('cena', `${m.nome} costura acordo entre ${eu().nome} e ${O(c.org).nome}`, 'A disputa chega ao fim.'); return junta(`A ${m.nome} resolveu a parada.`, rel(c.org, 16, 'Mediação'), rel(m.id, 3, 'Ajudou a mediar')); } IA.calor(x, -10); return `A ${m.nome} tentou, mas ainda não foi dessa vez.`; } },
      { t: 'Procurar a outra casa e se acertar', fx: (S, c) => { const x = IA.conf(c.cf); if (X.roll(0.42 + IA.rel(eu().id, c.org) / 250 + (P.tem('reuniao') ? 0.12 : 0))) { IA.calor(x, -45); return junta(x.st === 'fim' ? 'Acabou.' : 'Esfriou bastante.', rel(c.org, 11, 'Conversa direta')); } IA.calor(x, 4); return 'Não quiseram receber você.'; } },
      { t: 'Não alimentar', passive: true, fx: (S, c) => { IA.calor(IA.conf(c.cf), -14 - Math.round(P.hab('imprensa') / 6)); return P.hab('imprensa') ? 'Sua assessoria tirou o assunto da pauta.' : 'Sem lenha, o fogo baixa.'; } },
    ],
  });
  E({
    id: 'pd_volta', tag: 'produtora', title: 'Ferida aberta', cat: 'treta', weight: 0.7, cooldown: 80,
    cond: (S) => S.cena.conf.some((x) => x.st === 'latente' && (x.a === eu().id || x.b === eu().id) && dia() - x.d > 25),
    bind: (S) => { const x = S.cena.conf.find((y) => y.st === 'latente' && (y.a === eu().id || y.b === eu().id) && dia() - y.d > 25); return x ? { cf: x.id, org: x.a === eu().id ? x.b : x.a } : null; },
    text: (S, c) => `Num podcast, perguntaram à ${O(c.org).nome} sobre ${IA.conf(c.cf).causa}. A resposta foi atravessada.`,
    choices: [
      { t: 'Responder no mesmo programa', fx: (S, c) => { const x = IA.conf(c.cf); if (X.roll(0.5 + S.player.attrs.resp / 300)) { IA.calor(x, -20); return junta('Você contou o seu lado sem perder a linha.', X.fx({ resp: 0.8 })); } IA.calor(x, 28); return junta('A conversa desandou.', rel(c.org, -8, 'Discussão em podcast')); } },
      { t: 'Mandar mensagem no privado', fx: (S, c) => { IA.calor(IA.conf(c.cf), -22); return rel(c.org, 5, 'Conversa no privado'); } },
      { t: 'Deixar passar', passive: true, fx: (S, c) => { IA.calor(IA.conf(c.cf), X.roll(0.3) ? 15 : -6); return 'O corte do podcast rodou um dia e sumiu.'; } },
    ],
  });
  E({
    id: 'pd_parceria', tag: 'produtora', title: 'Proposta de parceria', weight: 1.2, cooldown: 60,
    cond: () => !!amiga(5) && elenco().length > 0,
    bind: () => { const o = amiga(5), a = o && doRival(o); return a ? { org: o.id, a, npc: U.pick(elenco()), v: 1200 + pd().nivel * 400 } : null; },
    text: (S, c) => `${O(c.org).nome} propõe juntar ${n(c.a)} e ${n(c.npc)} numa ação de ${U.money(c.v)} para cada casa.`,
    choices: [
      { t: (S, c) => `Topar (${U.money(c.v)})`, req: (S, c) => tem(c.v), fx: (S, c) => { P.tx(-c.v, 'divulgacao', `Parceria com ${O(c.org).nome}`); P.gasta(c.npc, c.v); [c.npc, c.a].forEach((id) => { arte(id).fans += P.ganhoCampanha(S.chars[id], c.v) * 1.8; arte(id).buzz += 3; }); P.xpParceria(c.org); return junta(rel(c.org, 8, `${n(c.npc)} e ${n(c.a)} juntos`), sat(c.npc, 6)); } },
      { t: 'Topar só com permuta', fx: (S, c) => (X.roll(0.45 + IA.rel(eu().id, c.org) / 200) ? (arte(c.npc).buzz += 2, junta('Fecharam na camaradagem.', rel(c.org, 3, 'Permuta'))) : junta('Acharam pouco.', rel(c.org, -2, 'Permuta recusada'))) },
      { t: 'Agora não', passive: true, fx: (S, c) => rel(c.org, -1, 'Parceria adiada') },
    ],
  });
  E({
    id: 'pd_furo', tag: 'produtora', title: 'Combinado quebrado', cat: 'treta', weight: 0.9, cooldown: 120,
    cond: () => pd().acordos.some((a) => a.ate > dia()),
    bind: () => { const a = U.pick(pd().acordos.filter((x) => x.ate > dia())); return a && O(a.org) ? { org: a.org, tipo: a.tipo } : null; },
    text: (S, c) => `${O(c.org).nome} descumpriu parte do acordo de ${c.tipo === 'infra' ? 'estrutura: a sala prometida estava ocupada' : 'indicação: mandou o cliente para outra casa'}.`,
    choices: [
      { t: 'Relevar uma vez', passive: true, fx: (S, c) => rel(c.org, 4, 'Você relevou uma falha') },
      { t: 'Cobrar compensação (R$ 1.500)', fx: (S, c) => { if (X.roll(0.6)) { P.tx(1500, 'multas', `Compensação da ${O(c.org).nome}`); return junta('Pagaram.', rel(c.org, -3, 'Cobrança de compensação')); } return junta('Desconversaram.', rel(c.org, -7, 'Acordo descumprido')); } },
      { t: 'Encerrar o acordo', fx: (S, c) => { pd().acordos = pd().acordos.filter((x) => x.org !== c.org); IA.ofende(c.org, -10, 'Quebra de acordo'); return 'Acordo encerrado.'; } },
    ],
  });
})(typeof window !== 'undefined' ? window : globalThis);
