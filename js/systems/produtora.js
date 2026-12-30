/* UNDERZ — PRODUTORA: caixa próprio, nível e XP, elenco, contratos, funcionários, equipamentos, estrutura,
 * projetos do elenco, shows e serviços. O estado inteiro mora em S.orgs[id].pd (e os projetos em S.prodProjects).
 * As concorrentes usam o mesmo S.orgs[id].pd, só que resumido: js/systems/produtora_ia.js.
 * A produção faixa a faixa é a do UZ.Music: aqui só se diz quem escreve, quem paga e onde grava.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, D = UZ.DATA.prod;
  const K = () => UZ.CFG.PROD;
  const S = () => UZ.S();
  const hoje = () => S().time.day;
  /** sorteio fixo por texto (0 a 1): mesma pergunta, mesma resposta, sem gastar o RNG da campanha */
  const fixo = (t) => { let x = 2166136261; for (const ch of String(t)) x = Math.imul(x ^ ch.charCodeAt(0), 16777619) >>> 0; x = Math.imul(x ^ (x >>> 15), 2246822507) >>> 0; return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
  const nome = (id) => UZ.Chars.name(id);
  const TIPO = { single: 'o single', ep: 'o EP', album: 'o álbum', set: 'o SET' };

  const Prod = {
    fixo, TIPO,
    minha: () => UZ.Econ.myProdutora(),
    pd() { const o = Prod.minha(); return o ? o.pd : null; },
    vazio: () => ({ nivel: 1, xp: 0, caixa: 0, livro: [], ids: {}, contratos: {}, func: [], vagas: [], vagasDia: -999, equip: [], xpEq: {}, estr: [], servicos: [], shows: [], indic: [], areceber: 0, rel: {}, mem: {}, acordos: [], conflitos: [],
      auto: { treino: true, folga: true, renova: true, teto: 1500 }, negado: {}, ultEv: 0, ultNeg: {}, vermelho: 0, score: 0, lanc: [], cont: {} }),

    // ======================= CAIXA =======================
    tx(v, cat, desc, id) {
      const pd = Prod.pd(); v = Math.round(v);
      if (!pd || !v) return true;
      if (id) { if (pd.ids[id]) return false; pd.ids[id] = hoje(); }
      pd.caixa += v;
      pd.livro.unshift({ d: hoje(), v, c: cat, t: desc });
      if (pd.livro.length > 260) pd.livro.length = 260;
      return true;
    },
    pode: (v) => { const pd = Prod.pd(); return !!pd && pd.caixa >= v; },
    /** receitas e despesas dos últimos 30 dias; aporte e retirada são dinheiro seu, não resultado */
    resumo() {
      const pd = Prod.pd(), l = pd.livro.filter((x) => hoje() - x.d < 30 && x.c !== 'socio');
      const entra = U.sum(l.filter((x) => x.v > 0), (x) => x.v), sai = -U.sum(l.filter((x) => x.v < 0), (x) => x.v), por = {};
      l.forEach((x) => { por[x.c] = (por[x.c] || 0) + x.v; });
      return { entra, sai, lucro: entra - sai, por };
    },
    aporte(v) {
      v = Math.round(v); if (!(v > 0)) return { ok: false, msg: 'Escolha um valor.' };
      if (S().player.money < v) return { ok: false, msg: 'Você não tem esse dinheiro.' };
      UZ.Econ.tx(-v, 'negocios', 'Aporte na produtora', U.uid('ap')); Prod.tx(v, 'socio', 'Aporte seu');
      return { ok: true, msg: `${U.money(v)} colocados no caixa da produtora.` };
    },
    retirada(v) {
      v = Math.round(v); if (!(v > 0)) return { ok: false, msg: 'Escolha um valor.' };
      if (!Prod.pode(v)) return { ok: false, msg: 'O caixa da produtora não tem isso.' };
      Prod.tx(-v, 'socio', 'Retirada sua'); UZ.Econ.tx(v, 'produtora', 'Retirada da produtora', U.uid('re'));
      return { ok: true, msg: `${U.money(v)} retirados para a sua conta.` };
    },
    /** os primeiros meses da casa não pagam aluguel */
    aluguel(day) { const pd = Prod.pd(); return (day == null ? hoje() : day) < (pd.carencia || 0) ? 0 : K().aluguel(pd.nivel); },
    custos() {
      const pd = Prod.pd(), l = Prod.aluguel() ? [['Aluguel e contas', Prod.aluguel()]] : [];
      const man = Math.round(U.sum(pd.equip, (id) => Prod.eq(id).preco * K().manutencao) + U.sum(Prod.prontas(), (e) => Prod.es(e.id).man));
      if (man) l.push(['Manutenção', man]);
      const sal = U.sum(pd.func, (f) => f.sal); if (sal) l.push(['Salários', sal]);
      return { l, total: U.sum(l, (x) => x[1]) };
    },

    // ======================= NÍVEL E XP =======================
    nivelDe(xp) { let n = 1; K().xp.forEach((x, i) => { if (xp >= x) n = i + 1; }); return n; },
    ganhaXp(v, org) {
      const o = org || Prod.minha(); if (!o || !o.pd || !(v > 0)) return 0;
      const pd = o.pd; v = Math.round(v); pd.xp += v;
      const n = Math.max(pd.nivel, Prod.nivelDe(pd.xp));
      if (n > pd.nivel) {
        pd.nivel = n;
        if (o.owner === 'player') {
          UZ.Media.note('carreira', `${o.nome} chegou ao nível ${n}: cabem ${Prod.limArt()} artistas e ${Prod.limFunc()} funcionários, e a loja tem novidade.`, { tone: 'good', imp: 1 });
          UZ.Media.news('negocios', `${o.nome} cresce na cena`, 'A produtora amplia a operação.');
        } else if (n >= 5 && U.chance(0.4)) UZ.Media.news('negocios', `${o.nome} amplia a operação`, 'Mais espaço para artistas e projetos.');
      }
      return v;
    },
    limArt: () => Math.min(20, K().artistas(Prod.pd().nivel)),
    limFunc: () => K().funcionarios(Prod.pd().nivel),

    // ======================= FUNDAR / FECHAR =======================
    funda(nomeP) {
      const s = S(), p = s.player, B = UZ.CFG.BIZ.produtora;
      if (Prod.minha()) return { ok: false, msg: 'Você já tem uma produtora.' };
      if (!UZ.Attr.meets(B.req).ok) return { ok: false, msg: 'Para abrir produtora: ' + UZ.Attr.reqText(B.req) };
      if (p.money < B.cost) return { ok: false, msg: 'Abrir a produtora custa ' + U.money(B.cost) };
      nomeP = (nomeP || '').trim().slice(0, 26);
      if (nomeP.length < 2) return { ok: false, msg: 'Dê um nome à produtora.' };
      if (Object.values(s.orgs).some((o) => o.type === 'label' && !o.closed && o.nome.toLowerCase() === nomeP.toLowerCase())) return { ok: false, msg: 'Já existe uma produtora com esse nome.' };
      UZ.Econ.tx(-B.cost, 'negocios', 'Abertura da produtora ' + nomeP, 'prod_' + s.time.day);
      const id = U.uid('pd'), pd = Prod.vazio();
      pd.equip = ['cap1', 'mon1', 'pro1', 'com1']; pd.equip.forEach((e) => { pd.xpEq[e] = 1; }); pd.ultEv = s.time.day; pd.carencia = s.time.day + K().carencia;
      s.orgs[id] = { id, type: 'label', kind: 'produtora', owner: 'player', nome: nomeP, roster: [], req: { pop: 0, resp: 0, skill: 0 }, share: 0.65, marketing: 1.05, founded: s.time.day, desc: 'Sua produtora.', pd };
      Prod.tx(B.giro, 'socio', 'Capital de abertura');
      UZ.ProdIA.garante();
      UZ.Media.news('negocios', `${p.artName} abre a produtora ${nomeP}`, 'Começa como estúdio independente, de olho em novos talentos.');
      return { ok: true, msg: `${nomeP} aberta, com estúdio básico e ${U.money(B.giro)} em caixa. Comece contratando um artista.` };
    },
    fecha(motivo) {
      const s = S(), o = Prod.minha(); if (!o) return { ok: false };
      const pd = o.pd;
      o.roster.slice().forEach((id) => Prod.solta(id, null, true));
      Object.values(s.prodProjects).forEach((p) => { if (p.status !== 'lancado') p.status = 'cancelado'; });
      const bens = Math.round(U.sum(pd.equip, (id) => Prod.eq(id).preco) * K().venda), sobra = pd.caixa + bens;
      o.closed = true;
      if (sobra > 0) UZ.Econ.tx(sobra, 'produtora', 'Fechamento da produtora: caixa e equipamentos', 'fecha_' + o.id);
      else if (sobra < 0) UZ.Econ.tx(Math.max(sobra, -15000), 'produtora', 'Dívidas da produtora fechada', 'fecha_' + o.id);
      s.pending = s.pending.filter((x) => !/^pd_/.test(x.id));
      UZ.Media.news('negocios', `${o.nome} encerra as atividades`, motivo || 'O elenco segue sem contrato.');
      return { ok: true, msg: `Produtora encerrada. ${sobra > 0 ? U.money(sobra) + ' do caixa e dos equipamentos vieram para você.' : 'Parte da dívida ficou com você.'}` };
    },

    // ======================= EQUIPAMENTO E ESTRUTURA =======================
    eq: (id) => D.equip.find((x) => x.id === id), es: (id) => D.estr.find((x) => x.id === id),
    prontas() { const d = hoje(); return Prod.pd().estr.filter((e) => e.pronto <= d); },
    tem: (id) => (Prod.pd() ? Prod.prontas().filter((e) => e.id === id).length : 0),
    limEquip: () => K().equipamentos + Prod.tem('almox') * 8,
    compraEquip(id) {
      const pd = Prod.pd(), e = Prod.eq(id); if (!pd || !e) return { ok: false };
      if (pd.equip.includes(id)) return { ok: false, msg: 'A produtora já tem esse.' };
      if (pd.nivel < e.nv) return { ok: false, msg: `Libera no nível ${e.nv}.` };
      if (pd.equip.length >= Prod.limEquip()) return { ok: false, msg: 'Não cabe mais nada: venda algo ou construa um almoxarifado.' };
      if (!Prod.pode(e.preco)) return { ok: false, msg: `Faltam ${U.money(e.preco - Math.floor(pd.caixa))} no caixa da produtora.` };
      Prod.tx(-e.preco, 'equipamento', e.nome); pd.equip.push(id);
      let xp = 0; if (!pd.xpEq[id]) { pd.xpEq[id] = 1; xp = Prod.ganhaXp(4 + e.nv * 5); }
      return { ok: true, msg: `${e.nome} instalado.${xp ? ` +${xp} XP.` : ''}` };
    },
    vendeEquip(id) {
      const pd = Prod.pd(), e = Prod.eq(id), i = pd.equip.indexOf(id); if (i < 0) return { ok: false };
      pd.equip.splice(i, 1); const v = Math.round(e.preco * K().venda); Prod.tx(v, 'venda', 'Venda: ' + e.nome);
      return { ok: true, msg: `${e.nome} vendido por ${U.money(v)}.` };
    },
    precoEstr: (id) => { const e = Prod.es(id), n = Prod.pd().estr.filter((x) => x.id === id).length; return Math.round(e.preco * (1 + n * 0.45) / 500) * 500; },
    nivelEstr: (id) => { const e = Prod.es(id), n = Prod.pd().estr.filter((x) => x.id === id).length; return Math.min(10, e.nv + n * 2); },
    constroi(id) {
      const pd = Prod.pd(), e = Prod.es(id); if (!pd || !e) return { ok: false };
      const n = pd.estr.filter((x) => x.id === id).length, nv = Prod.nivelEstr(id), preco = Prod.precoEstr(id);
      if (n >= e.max) return { ok: false, msg: 'Você já construiu o máximo desse espaço.' };
      if (pd.nivel < nv) return { ok: false, msg: `Libera no nível ${nv}.` };
      if (!Prod.pode(preco)) return { ok: false, msg: `Faltam ${U.money(preco - Math.floor(pd.caixa))} no caixa da produtora.` };
      Prod.tx(-preco, 'estrutura', 'Obra: ' + e.nome); pd.estr.push({ id, pronto: hoje() + e.dias });
      return { ok: true, msg: `Obra começou. ${e.nome} fica pronta em ${e.dias} dias.` };
    },

    // ======================= FUNCIONÁRIOS =======================
    func: (role) => { const pd = Prod.pd(); return pd ? pd.func.filter((f) => f.role === role).sort((a, b) => b.skill - a.skill) : []; },
    hab: (role) => { const f = Prod.func(role)[0]; return f ? f.skill : 0; },
    /** quantos artistas (ou projetos) essa pessoa dá conta */
    limite: (f) => Math.round(2 + f.skill / 22) + (Prod.tem('admin') ? 1 : 0),
    cobre: (role) => U.sum(Prod.func(role), (f) => Prod.limite(f)),
    salario: (role, skill) => Math.round(D.func[role].base * Math.pow(skill / 50, 1.75) / 50) * 50,
    novaPessoa(role, nivel) {
      const g = U.pick(['m', 'f', 'm', 'f', 'n']), per = UZ.Chars.randPerson(g), skill = Math.round(U.clamp(U.gauss(30 + nivel * 4.5, 10), 18, 95));
      return { id: U.uid('fu'), nome: UZ.Chars.nomeLivre(per.first + ' ' + per.sur), g: per.g, look: UZ.Chars.randLook(per.g), role, skill, exp: Math.max(1, Math.round(skill / 9 + U.rf(-2, 3))), sal: Math.round(Prod.salario(role, skill) * U.rf(0.9, 1.12) / 50) * 50, leal: U.round(U.r(), 2), ate: hoje() + U.ri(25, 50) };
    },
    vagas() {
      const pd = Prod.pd(), d = hoje();
      pd.vagas = pd.vagas.filter((v) => v.ate > d);
      if (d - pd.vagasDia >= 30 || pd.vagas.length < 3) {
        const roles = Object.keys(D.func).filter((r) => (D.func[r].nv || 1) <= pd.nivel), falta = U.shuffle(roles).sort((a, b) => Prod.func(a).length - Prod.func(b).length);
        falta.forEach((r) => { if (pd.vagas.length < 9 && !pd.vagas.some((v) => v.role === r)) pd.vagas.push(Prod.novaPessoa(r, pd.nivel)); });
        pd.vagasDia = d;
      }
      return pd.vagas;
    },
    contrataFunc(id) {
      const pd = Prod.pd(), f = pd.vagas.find((v) => v.id === id); if (!f) return { ok: false, msg: 'Essa pessoa já não está disponível.' };
      if (pd.func.length >= Prod.limFunc()) return { ok: false, msg: `No nível ${pd.nivel} cabem ${Prod.limFunc()} funcionários.` };
      if (!Prod.pode(f.sal)) return { ok: false, msg: 'O caixa não cobre nem o primeiro salário.' };
      pd.vagas = pd.vagas.filter((v) => v !== f); delete f.ate; f.desde = hoje(); f.moral = 70; pd.func.push(f);
      return { ok: true, msg: `${f.nome} entrou na equipe: ${D.func[f.role].nome.toLowerCase()}, ${U.money(f.sal)} por mês.` };
    },
    demite(id, saiu) {
      const pd = Prod.pd(), f = pd.func.find((x) => x.id === id); if (!f) return { ok: false };
      pd.func = pd.func.filter((x) => x !== f);
      if (!saiu) Prod.tx(-Math.round(f.sal * 0.5), 'salarios', `Acerto de ${f.nome}`);
      return { ok: true, msg: `${f.nome} saiu da equipe.${saiu ? '' : ` Acerto: ${U.money(Math.round(f.sal * 0.5))}.`}` };
    },

    // ======================= CAPACIDADE TÉCNICA =======================
    cat(c) { const l = Prod.pd().equip.map(Prod.eq).filter((e) => e.cat === c).map((e) => e.q).sort((a, b) => b - a); return l.length ? Math.min(98, l[0] + U.sum(l.slice(1), (q) => q) * 0.03) : 12; },
    /** o que a casa entrega hoje. skill = habilidade do artista, quando não há profissional */
    tec(skill = 40) {
      const c = Prod.cat, pr = Prod.hab('produtor'), en = Prod.hab('engenheiro'), vd = Prod.hab('video'), lim = (x) => Math.round(U.clamp(x, 5, 97));
      const vid = vd ? vd * 0.5 + c('av') * 0.28 + c('luz') * 0.1 + c('pos') * 0.15 + (Prod.tem('edicao') ? 3 : 0) : c('av') * 0.6 + c('luz') * 0.1 + c('pos') * 0.1;
      return {
        voz: lim(c('cap') * 0.55 + c('mon') * 0.25 + c('com') * 0.2 + en * 0.08),
        beat: lim(pr ? pr * 0.62 + c('pro') * 0.38 + 2 : c('pro') * 0.45 + skill * 0.35),
        mix: lim(en ? en * 0.62 + (c('mon') + c('com')) * 0.2 : (c('mon') + c('com')) * 0.32 + skill * 0.18),
        video: lim(Prod.tem('av') ? vid : Math.min(52, vid * 0.85)), foto: lim(Prod.tem('foto') ? 40 + c('luz') * 0.3 + c('av') * 0.25 : 0),
      };
    },
    capProj: () => 1 + Prod.tem('sala') + (Prod.func('produtor').length ? 1 : 0) + (Prod.pd().nivel >= 5 ? 1 : 0) + Prod.acordo('infra').length,
    capServ: () => 1 + Prod.tem('av') + (Prod.tem('edicao') ? 1 : 0),
    capSessao: () => 1 + Prod.tem('cabine'),
    acordo(tipo, org) { const pd = Prod.pd(), d = hoje(); return pd ? pd.acordos.filter((a) => a.tipo === tipo && a.ate > d && (!org || a.org === org)) : []; },
    /** trabalho que sobra para você quando a equipe não dá conta */
    sobrecarga() {
      const o = Prod.minha(); if (!o) return 0; const pd = o.pd;
      const carga = o.roster.length + Prod.ativos().length * 0.7 + pd.servicos.length * 0.7;
      const braco = 4 + U.sum(pd.func, (f) => (f.role === 'executivo' ? Prod.limite(f) * 1.6 : Prod.limite(f) * 0.45));
      return Math.max(0, carga - braco);
    },

    // ======================= ARTISTAS =======================
    /** até onde o artista pode chegar; nunca aparece inteiro na tela */
    pot(c) {
      const a = c.art;
      if (a.pot == null) { const f = fixo(c.id + S().meta.seed), novo = a.tier >= 3 || a.fans < 4e4; a.pot = Math.round(U.clamp(Math.max(a.skill + 3 + f * 12, novo ? 42 + Math.pow(f, 1.3) * 56 : 0), 30, 98)); }
      return Math.max(a.pot, Math.min(98, a.skill));
    },
    /** palpite do caça-talentos: uma faixa, que pode errar */
    estima(c) {
      const f = Prod.hab('olheiro'); if (!f) return null;
      const err = 20 - f * 0.16, m = Prod.pot(c) + (fixo('e' + c.id) - 0.5) * err * 1.5;
      return [Math.round(U.clamp(m - err / 2, 20, 95)), Math.round(U.clamp(m + err / 2, 25, 99))];
    },
    contrato: (id) => { const pd = Prod.pd(); return pd ? pd.contratos[id] : null; },
    popDe: (c) => UZ.Chars.artistPop(c),
    /** quem dá para procurar hoje: gente que você conhece, indicações e alguns nomes do mês */
    prospectos() {
      const s = S(), pd = Prod.pd(), mes = Math.floor(s.time.day / 21), olho = Prod.hab('olheiro');
      const teto = 34 + pd.nivel * 5.5;
      return UZ.Chars.activeArtists().filter((c) => !c.art.labelId && c.art.status === 'ativo').map((c) => {
        const r = UZ.Rel.get(c.id), ind = pd.indic.find((x) => x.id === c.id), viu = fixo(mes + 'v' + c.id) < 0.14 + olho * 0.0022 && Prod.popDe(c) < teto;
        const noTopo = !r && Prod.popDe(c) >= 25 && Prod.popDe(c) < teto && fixo(mes + 't' + c.id) < 0.25;
        return r || ind || viu || noTopo ? { c, via: ind ? ind.via : r ? 'Você conhece' : viu ? (olho ? 'Achado do caça-talentos' : 'Tocando por aí') : 'Nas paradas', lv: UZ.Rel.level(c.id), peso: (ind ? 60 : 0) + (r ? 40 + UZ.Rel.level(c.id) * 8 : 0) - Math.max(0, Prod.popDe(c) - teto) * 4 + Prod.popDe(c) } : null;
      }).filter(Boolean).sort((a, b) => b.peso - a.peso).slice(0, 30);
    },
    padrao(c) {
      const pop = Prod.popDe(c);
      return { adv: Math.round(U.clamp(260 * Math.exp(0.062 * pop), 300, 150000) / 100) * 100, inv: Math.round(U.clamp(190 * Math.exp(0.038 * pop), 200, 6000) / 50) * 50, fatia: U.clamp(0.42 - pop * 0.0038, 0.12, 0.4) };
    },
    /** proposta inicial: o que o mercado costuma pagar */
    proposta(c) { const p = Prod.padrao(c); return { adv: p.adv, meses: 12, fatia: U.round(p.fatia, 2), inv: p.inv, aut: 1, dir: 1, mul: 1 }; },
    /** o quanto a proposta agrada: >= 0 fecha. renova = já é seu */
    interesse(c, t, renova) {
      const s = S(), pd = Prod.pd(), a = c.art, p = Prod.padrao(c), pop = Prod.popDe(c), tr = c.traits || {}, k = Prod.contrato(c.id), motivos = [];
      const m = (n, v) => { motivos.push([n, v]); return v; };
      let u = m('fatia', (p.fatia - t.fatia) * 150);
      u += m('adv', U.clamp(13 * Math.log((t.adv + 150) / (p.adv * (renova ? 0.6 : 1) + 150)), -26, 20) * (a.fans < 8000 ? 1.15 : 1));
      u += m('inv', U.clamp(9 * Math.log((t.inv + 120) / (p.inv + 120)), -16, 12));
      u += m('aut', [-9, 0, 7][t.aut] * (0.5 + (tr.ambition || 0.5) * 0.6 + (c.values === 'arte' ? 0.5 : 0)));
      u += m('dir', [6, 0, -11][t.dir]); u += m('mul', [3, 0, -6][t.mul]);
      u += m('meses', { 6: 3, 12: 0, 18: -3, 24: -7 }[t.meses] || 0);
      const casa = pd.nivel * 3.2 + (Prod.tec().voz - 40) * 0.16 + Math.min(8, pd.lanc.length * 0.8) + (Prod.tem('reuniao') ? 5 : 0);
      u += m('casa', casa - Math.max(0, pop - 14) * 0.62);
      u += m('rel', UZ.Rel.level(c.id) * 4.5);
      if (renova && k) u += m('sat', (k.sat - 52) * 0.5);
      // outra produtora de olho valoriza o passe
      if (!renova && pop > 22 && fixo('q' + c.id + Math.floor(s.time.day / 30)) < 0.3) u += m('rival', -7);
      u += (fixo('n' + c.id + Math.floor(s.time.day / 15)) - 0.5) * 6;
      return { u, motivos, pior: motivos.filter((x) => ['fatia', 'adv', 'inv', 'aut', 'dir', 'mul', 'meses'].includes(x[0])).sort((x, y) => x[1] - y[1]) };
    },
    /** contraproposta: mexe no que mais incomoda até passar */
    contra(c, t, renova) {
      const n = Object.assign({}, t), p = Prod.padrao(c);
      for (let i = 0; i < 12 && Prod.interesse(c, n, renova).u < 2; i++) {
        const q = Prod.interesse(c, n, renova).pior[0][0];
        if (q === 'fatia' && n.fatia > 0.1) n.fatia = U.round(n.fatia - 0.04, 2); else if (q === 'dir' && n.dir > 0) n.dir--; else if (q === 'mul' && n.mul > 0) n.mul--; else if (q === 'aut' && n.aut < 2) n.aut++;
        else if (q === 'meses' && n.meses > 6) n.meses -= 6; else if (q === 'inv' && n.inv < p.inv * 2) n.inv = Math.round((n.inv * 1.3 + 100) / 50) * 50; else n.adv = Math.round((n.adv * 1.3 + 300) / 100) * 100;
      }
      n.fatia = Math.max(0.1, n.fatia);
      return Prod.interesse(c, n, renova).u >= -1 ? n : null;
    },
    /** o que falta para poder negociar (null = pode) */
    travaContrato(c) {
      const o = Prod.minha(), pd = o.pd;
      if (!c || !c.art || c.art.status === 'aposentado') return 'Não está mais na ativa.';
      if (c.art.labelId === o.id) return 'Já é do seu elenco.';
      if (c.art.labelId) return `Tem contrato com ${S().orgs[c.art.labelId].nome}.`;
      if (o.roster.length >= Prod.limArt()) return `Elenco cheio (${o.roster.length} de ${Prod.limArt()}). Suba de nível ou libere uma vaga.`;
      if ((pd.negado[c.id] || 0) > hoje()) return `Recusou há pouco. Tente de novo em ${pd.negado[c.id] - hoje()} dias.`;
      if (UZ.Rel.level(c.id) <= -2) return 'Vocês não se dão. Resolva isso antes.';
      return null;
    },
    /** manda a proposta. devolve {ok, st: 'aceita'|'contra'|'recusa', contra} */
    negocia(id, t, op = {}) {
      const s = S(), c = s.chars[id], pd = Prod.pd(), renova = !!Prod.contrato(id);
      if (!renova) { const tr = Prod.travaContrato(c); if (tr) return { ok: false, msg: tr }; }
      else { const k = Prod.contrato(id), w = (k.negDia || k.ini) + 30 - hoje(); if (w > 0 && k.fim - hoje() > 25 && !(s.daily.pdNeg || {})[id]) return { ok: false, msg: `O contrato foi mexido há pouco. Espere ${w} dias.` }; }
      if (!Prod.pode(t.adv)) return { ok: false, msg: `O caixa não cobre o adiantamento de ${U.money(t.adv)}.` };
      if (!op.semEnergia && !(s.daily.pdNeg || {})[id]) { if (!UZ.Time.spend(1, 'Negociar contrato')) return { ok: false, msg: 'Sem energia para sentar e negociar hoje.' }; (s.daily.pdNeg = s.daily.pdNeg || {})[id] = 1; }
      const r = Prod.interesse(c, t, renova);
      if (r.u >= 0) { Prod.assina(id, t); return { ok: true, st: 'aceita', msg: renova ? `${c.nome} aceitou o novo contrato.` : `${c.nome} assinou com a ${Prod.minha().nome}.` }; }
      const rod = (s.daily.pdNeg || {})[id] || 1; (s.daily.pdNeg = s.daily.pdNeg || {})[id] = rod + 1;
      const n = r.u > -24 && rod < 4 ? Prod.contra(c, t, renova) : null;
      if (n) return { ok: true, st: 'contra', contra: n, msg: `${c.nome} fez uma contraproposta.` };
      if (renova) { const k = Prod.contrato(id); k.sat = U.clamp(k.sat - 4, 0, 100); k.negDia = hoje(); } else pd.negado[id] = hoje() + 30;
      return { ok: true, st: 'recusa', msg: `${c.nome} recusou. ${renova ? 'O contrato atual continua valendo.' : 'Dá para tentar de novo em 30 dias.'}` };
    },
    assina(id, t) {
      const s = S(), o = Prod.minha(), pd = o.pd, c = s.chars[id], a = c.art, velho = pd.contratos[id], d = s.time.day;
      if (t.adv) Prod.tx(-t.adv, 'adiantamentos', `Adiantamento de ${c.nome}`);
      if (velho) { Object.assign(velho, { fim: d + t.meses * 30, meses: t.meses, fatia: t.fatia, inv: t.inv, aut: t.aut, dir: t.dir, mul: t.mul, sat: U.clamp(velho.sat + 12, 0, 100), avisou: 0, negDia: d }); velho.total += t.adv; return velho; }
      if (a.labelId && s.orgs[a.labelId]) s.orgs[a.labelId].roster = s.orgs[a.labelId].roster.filter((x) => x !== id);
      a.labelId = o.id; o.roster.push(id); pd.indic = pd.indic.filter((x) => x.id !== id);
      pd.contratos[id] = { ini: d, fim: d + t.meses * 30, meses: t.meses, fatia: t.fatia, inv: t.inv, aut: t.aut, dir: t.dir, mul: t.mul, adv: t.adv, sat: 66, cans: 10, mes: 0, mesAnt: null, total: t.adv, rec: 0, foco: 'equilibrio', skill0: a.skill, fans0: a.fans, mk: 0, ms: 0, ult: null, show: null, res: 0, negDia: d };
      UZ.Rel.ensure(id, 0, { silent: true }); UZ.Rel.change(id, 0.4, 'Assinou com a sua produtora');
      UZ.Media.news('negocios', `${c.nome} assina com a ${o.nome}`, `Contrato de ${t.meses} meses com a produtora de ${s.player.artName}.`);
      UZ.Media.post({ author: 'page:' + o.nome, text: `Bem-vindo(a) à família, ${c.nome}. O trabalho já começou.`, kind: 'negocios' });
      if (!pd.cont['xpA_' + id]) { pd.cont['xpA_' + id] = 1; Prod.ganhaXp(8); }
      return pd.contratos[id];
    },
    multa(id) { const k = Prod.contrato(id), falta = Math.max(0, k.fim - hoje()) / 30; return Math.round((k.inv * Math.min(4, falta) + 300) * [0.5, 1, 1.8][k.mul] / 50) * 50; },
    /** tira do elenco. motivo null = não conta para ninguém */
    solta(id, motivo, quieto) {
      const s = S(), o = Prod.minha(), pd = o.pd, c = s.chars[id]; if (!c) { o.roster = o.roster.filter((x) => x !== id); delete pd.contratos[id]; return; }
      const k = pd.contratos[id];
      o.roster = o.roster.filter((x) => x !== id); delete pd.contratos[id]; if (c.art.labelId === o.id) c.art.labelId = null;
      pd.shows = pd.shows.filter((x) => x.char !== id); s.pending = s.pending.filter((x) => !(/^pd_/.test(x.id) && [x.ctx.npc, x.ctx.a, x.ctx.b, x.ctx.m].includes(id)));
      Object.values(s.prodProjects).forEach((p) => { if ((p.status === 'producao' || p.status === 'agendado') && p.artista === id) { p.status = 'cancelado'; p.fimMotivo = 'O artista saiu da produtora'; } else if (p.status === 'producao' && p.artistas.includes(id)) p.artistas = p.artistas.filter((x) => x !== id); });
      if (k) Object.values(s.songs).forEach((x) => { if (x.a === id && x.lb === o.id) x.pe = (x.pe != null ? x.pe : k.fatia) * [0, 0.5, 1][k.dir]; }); // o que fica com a casa depende do contrato
      if (!quieto) UZ.Media.news('negocios', `${c.nome} deixa a ${o.nome}`, motivo || 'Fim de contrato.');
    },
    rescinde(id) {
      const c = S().chars[id], v = Prod.multa(id);
      if (!Prod.pode(v)) return { ok: false, msg: `Rescindir custa ${U.money(v)} e o caixa não cobre.` };
      Prod.tx(-v, 'multas', `Rescisão de ${c.nome}`); Prod.solta(id, 'As duas partes encerraram o contrato antes da hora.'); UZ.Rel.change(id, -0.6, 'Dispensado(a) da produtora');
      Prod.minha().roster.forEach((x) => Prod.sat(x, -2));
      return { ok: true, msg: `Contrato com ${c.nome} encerrado. Multa de ${U.money(v)}.` };
    },
    sat(id, d) { const k = Prod.contrato(id); if (k) k.sat = U.clamp(k.sat + d, 0, 100); return k; },
    /** dinheiro gasto com o artista: conta para a promessa do mês e para ciúme no elenco */
    gasta(id, v) { const k = Prod.contrato(id); if (k) { k.mes += v; k.total += v; } },
    humor(id) { const k = Prod.contrato(id), v = k ? k.sat : 50; return v >= 75 ? 'Muito satisfeito(a)' : v >= 55 ? 'Satisfeito(a)' : v >= 38 ? 'Cobrando mais' : v >= 20 ? 'Insatisfeito(a)' : 'Quer sair'; },
    /** para onde a satisfação caminha, e por quê */
    baseSat(id) {
      const s = S(), o = Prod.minha(), k = Prod.contrato(id), c = s.chars[id], a = c.art, d = s.time.day, l = [], m = (n, v) => { if (Math.abs(v) >= 0.5) l.push([n, v]); return v; };
      let b = 52 + m('Fatia do contrato', U.clamp((Prod.padrao(c).fatia - k.fatia) * 75, -15, 10));
      if (k.mesAnt != null && k.inv) b += m('Investimento prometido', k.mesAnt >= k.inv * 0.95 ? 6 : -15 * (1 - k.mesAnt / k.inv));
      const sem = d - (k.ult != null ? k.ult : k.ini); b += m('Ritmo de lançamentos', k.ult != null && sem < 75 ? 9 : sem < 130 ? 1 : sem < 220 ? -8 : -15);
      if (k.show != null && d - k.show < 45) b += m('Palco', 5);
      b += m('Cansaço', k.cans > 75 ? -12 : k.cans > 55 ? -4 : 2); b += m('Liberdade para criar', [-6, 0, 5][k.aut] * (c.values === 'arte' ? 1.5 : 1));
      if (Prod.tem('social')) b += m('Sala de socialização', 6);
      const riv = o.roster.filter((x) => a.rivals.includes(x)).length, ali = o.roster.filter((x) => a.allies.includes(x)).length;
      b += m('Desavença no elenco', -7 * riv) + m('Amigos no elenco', Math.min(6, ali * 3));
      b += m('Relação com você', UZ.Rel.level(id) * 1.6) + m('Resultados', U.clamp(k.res, -8, 8));
      return { b: U.clamp(b, 3, 97), l };
    },

    // ---------- ações sobre um artista ----------
    precoTreino: (c) => Math.round((280 + c.art.skill * c.art.skill * 0.34) / 10) * 10,
    espera: (k, chave, dias) => Math.max(0, (k[chave] || -999) + dias - hoje()),
    treina(id, op = {}) {
      const c = S().chars[id], k = Prod.contrato(id), v = Prod.precoTreino(c), e = Prod.espera(k, 'dTreino', 21);
      if (e) return { ok: false, msg: `${c.nome} ainda está no último treino. Próximo em ${e} dias.` };
      if (!Prod.pode(v)) return { ok: false, msg: `Custa ${U.money(v)} e o caixa não cobre.` };
      const g = U.rf(1.3, 2.4) * U.clamp((Prod.pot(c) - c.art.skill) / 32, 0.06, 1.2) * (1 + Prod.hab('produtor') / 220);
      Prod.tx(-v, 'artistas', `Treino de ${c.nome}`); Prod.gasta(id, v); k.dTreino = hoje(); c.art.skill = Math.min(98, c.art.skill + g); Prod.sat(id, 2);
      const alvo = Math.floor((c.art.skill - k.skill0) / 8); if (alvo > k.ms) { k.ms = alvo; Prod.ganhaXp(18); }
      return { ok: true, msg: `${c.nome} treinou: habilidade +${U.round(g, 1).toLocaleString('pt-BR')}.${g < 0.4 && !op.auto ? ' Já está perto do limite.' : ''}` };
    },
    ganhoCampanha: (c, v) => Math.round(Math.pow(v, 0.74) * 1.9 * (1 + Prod.hab('marketing') / 220) * (0.6 + c.art.skill / 120) * UZ.Attr.fanSat(c.art.fans, true)),
    divulga(id, v) {
      const c = S().chars[id], k = Prod.contrato(id), e = Prod.espera(k, 'dPromo', 14);
      if (e) return { ok: false, msg: `O público de ${c.nome} acabou de ver uma campanha. Espere ${e} dias.` };
      if (!Prod.pode(v)) return { ok: false, msg: 'O caixa não cobre.' };
      const g = Prod.ganhoCampanha(c, v) * U.rf(0.8, 1.2);
      Prod.tx(-v, 'divulgacao', `Campanha de ${c.nome}`); Prod.gasta(id, v); k.dPromo = hoje(); c.art.fans += g; c.art.buzz = Math.min(20, (c.art.buzz || 0) + 1.5); Prod.sat(id, 2);
      UZ.Media.post({ author: id, text: U.pick(['Vem muita coisa por aí. Fica por perto.', 'Tô preparando algo grande com a equipe.', 'Quem chegou agora: bem-vindo. Quem tá desde o começo: valeu.']), kind: 'divulgacao' });
      return { ok: true, msg: `${c.nome} ganhou ${U.num(g)} seguidores.` };
    },
    folga(id) {
      const c = S().chars[id], k = Prod.contrato(id);
      if (k.folga > hoje()) return { ok: false, msg: `${c.nome} já está de folga.` };
      if (k.cans < 25) return { ok: false, msg: `${c.nome} está descansado(a) e prefere trabalhar.` };
      k.folga = hoje() + 14; Prod.sat(id, 4); Prod.pd().shows = Prod.pd().shows.filter((x) => !(x.char === id && x.d - hoje() > 4 && x.d <= k.folga));
      return { ok: true, msg: `${c.nome} tirou 14 dias de folga.` };
    },
    conversa(id) {
      const c = S().chars[id], k = Prod.contrato(id), e = Prod.espera(k, 'dConv', 10);
      if (e) return { ok: false, msg: `Vocês conversaram há pouco. Espere ${e} dias.` };
      if (!UZ.Time.spend(1, 'Reunião')) return { ok: false, msg: 'Sem energia para uma reunião hoje.' };
      k.dConv = hoje(); UZ.Rel.change(id, 0.25, 'Conversa sobre a carreira'); Prod.sat(id, U.rf(2, 5));
      const q = Prod.baseSat(id).l.filter((x) => x[1] < 0).sort((a, b) => a[1] - b[1])[0];
      return { ok: true, msg: q ? `${c.nome} abriu o jogo. O que mais incomoda: ${q[0].toLowerCase()}.` : `${c.nome} está feliz com o rumo das coisas.` };
    },
    /** estratégia é conselho: gente ambiciosa e com liberdade pode não topar */
    aconselha(id, foco) {
      const c = S().chars[id], k = Prod.contrato(id); if (k.foco === foco) return { ok: false, msg: 'Já é a estratégia atual.' };
      const e = Prod.espera(k, 'dFoco', 20); if (e) return { ok: false, msg: `A estratégia mudou há pouco. Espere ${e} dias.` };
      k.dFoco = hoje();
      if (k.aut > 0 && U.chance(k.aut * 0.16 + (c.traits.temper || 0.5) * 0.2 - UZ.Rel.level(id) * 0.05)) return { ok: true, msg: `${c.nome} ouviu, mas preferiu seguir do próprio jeito.` };
      k.foco = foco; return { ok: true, msg: `${c.nome} topou: foco em ${D.focos[foco].toLowerCase()}.` };
    },

    // ---------- shows do elenco ----------
    tierShow(c) {
      const a = c.art, pop = Prod.popDe(c), T = UZ.CFG.SHOWS.tiers.filter((t) => t.id > 0 && pop >= t.req.pop && a.resp >= t.req.resp - 8 && a.skill >= t.req.skill - 6);
      return T.length ? T[T.length - 1] : UZ.CFG.SHOWS.tiers[1];
    },
    cache(c, T) { return Math.max(120, Math.round(Math.min(T.maxFee, UZ.CFG.SHOWS.feeBase(UZ.Chars.artistInf(c)) * T.mult * K().show.cache * (Prod.tem('ensaio') ? 1.08 : 1) * U.rf(0.85, 1.15)) / 10) * 10); },
    marcaShow(id, min = 5, max = 18) {
      const s = S(), pd = Prod.pd(), c = s.chars[id], T0 = Prod.tierShow(c), T = T0.id > 1 && U.chance(0.45) ? UZ.CFG.SHOWS.tiers[T0.id - 1] : T0, v = U.pick(UZ.Career.venuesForTier(T.id));
      if (!v) return null;
      let d = null; for (let i = 0; i < 12 && d == null; i++) { const x = s.time.day + U.ri(min, max); if (!pd.shows.some((e) => e.char === id && Math.abs(e.d - x) < 2)) d = x; }
      if (d == null) return null;
      const e = { id: U.uid('ps'), d, char: id, poi: v.id, tier: T.id, fee: Prod.cache(c, T), crowd: U.ri(...T.crowd) };
      pd.shows.push(e); return e;
    },
    buscaShow(id) {
      const c = S().chars[id], k = Prod.contrato(id), e = Prod.espera(k, 'dBusca', 14);
      if (e) return { ok: false, msg: `Você já procurou show para ${c.nome}. Espere ${e} dias.` };
      if (k.folga > hoje()) return { ok: false, msg: `${c.nome} está de folga.` };
      if (!UZ.Time.spend(1, 'Procurar show')) return { ok: false, msg: 'Sem energia para correr atrás disso hoje.' };
      k.dBusca = hoje();
      if (!U.chance(U.clamp(0.4 + Prod.popDe(c) / 90 + S().player.attrs.inf / 300, 0.3, 0.92))) return { ok: true, msg: 'Nenhuma casa topou desta vez.' };
      const x = Prod.marcaShow(id); return x ? { ok: true, msg: `Show de ${c.nome} marcado: ${UZ.World.poi(x.poi).nome}, ${U.fmtDate(x.d, { short: true })}, cachê de ${U.money(x.fee)}.` } : { ok: true, msg: 'Nenhuma data livre desta vez.' };
    },
    fazShow(e) {
      const s = S(), c = s.chars[e.char], k = Prod.contrato(e.char); if (!c || !k) return;
      const a = c.art, eq = UZ.CFG.SHOWS.crewCost[e.tier], liq = e.fee * (1 - eq), nossa = Math.round((liq + e.crowd * K().merch) * k.fatia);
      Prod.tx(nossa, 'shows', `Show de ${c.nome}: ${Math.round(k.fatia * 100)}% do cachê e da banca`, 'pshow_' + e.id); k.rec += nossa;
      const bom = U.clamp(U.gauss(a.skill * 0.75 + 18 - Math.max(0, k.cans - 60) * 0.4 + (Prod.tem('ensaio') ? 5 : 0), 10), 5, 99), crowd = Math.round(e.crowd * U.rf(0.7, 1.1));
      a.fans += crowd * (bom > 78 ? 0.1 : bom > 55 ? 0.05 : 0.015) * (Prod.tem('ensaio') ? 1.15 : 1) * UZ.Attr.fanSat(a.fans, true);
      a.resp = U.clamp(a.resp + (bom - 48) / 40, 0, 99); a.buzz = Math.min(20, (a.buzz || 0) + 1);
      k.show = s.time.day; k.cans = U.clamp(k.cans + (Prod.tem('camarim') ? 9 : 14), 0, 100); Prod.sat(e.char, bom > 55 ? 2 : -1);
      Prod.ganhaXp(Math.min(9, 1 + e.fee / 2200));
      if (e.tier >= 4 || (bom > 82 && U.chance(0.4))) { UZ.Media.post({ author: 'fan', text: `${c.nome} ${U.noNa(UZ.World.poi(e.poi).nome)} foi absurdo 🔥`, kind: 'show' }); if (e.tier >= 4) UZ.Media.news('show', `${c.nome} no palco: ${UZ.World.poi(e.poi).nome}`, `Artista da ${Prod.minha().nome} tocou para ${U.full(crowd)} pessoas.`); }
      return nossa;
    },

    // ======================= PROJETOS DO ELENCO =======================
    proj: (id) => S().prodProjects[id], ativos: () => Object.values(S().prodProjects).filter((p) => p.status === 'producao' || p.status === 'agendado'),
    /** só o que ainda dá trabalho ocupa sala */
    ocupando: () => Prod.ativos().filter((p) => p.status === 'producao').length,
    ocupado: (id) => { const s = S(); return !!s.prodProjects && Object.values(s.prodProjects).some((p) => p.status === 'producao' && p.artistas.includes(id)); },
    travaProjeto(ids) {
      if (Prod.ocupando() >= Prod.capProj()) return `A casa só dá conta de ${Prod.capProj()} ${Prod.capProj() === 1 ? 'projeto' : 'projetos'} em produção. Construa salas ou contrate um produtor musical.`;
      for (const id of ids || []) { const k = Prod.contrato(id); if (Prod.ocupado(id)) return `${nome(id)} já está em um projeto.`; if (k && k.folga > hoje()) return `${nome(id)} está de folga até ${U.fmtDate(k.folga, { short: true })}.`; }
      return null;
    },
    cacheSet(c) {
      const o = S().orgs[c.art.labelId], r = o && o.pd ? UZ.ProdIA.rel(Prod.minha().id, o.id) : 0;
      return Math.round(UZ.CFG.SHOWS.feeBase(UZ.Chars.artistInf(c)) * 0.55 * U.clamp(1 - UZ.Rel.level(c.id) * 0.12 - r / 260, 0.35, 1.5) / 50) * 50;
    },
    convidaveis() {
      const o = Prod.minha();
      return UZ.Chars.activeArtists().filter((c) => c.art.status === 'ativo' && c.art.labelId !== o.id && UZ.Rel.level(c.id) > -2).map((c) => ({ c, lv: UZ.Rel.level(c.id), r: c.art.labelId ? UZ.ProdIA.rel(o.id, c.art.labelId) : 0 }))
        .filter((x) => x.r > -40 && (x.lv > 0 || x.r > 15 || Prod.popDe(x.c) < 30 + Prod.pd().nivel * 5)).sort((a, b) => b.lv * 20 + b.r / 3 - a.lv * 20 - a.r / 3 + (b.c.art.fans - a.c.art.fans) / 1e7).slice(0, 30);
    },
    criaProjeto(type, ids, title, theme, style, n, fora = []) {
      const s = S(), o = Prod.minha(); ids = ids.filter((x) => o.roster.includes(x)); fora = fora.filter((x) => s.chars[x]);
      if (!ids.length) return { ok: false, msg: 'Escolha pelo menos um artista do elenco.' };
      if (type === 'set' && ids.length + fora.length < 3) return { ok: false, msg: 'Um SET precisa de 3 artistas ou mais.' };
      const tr = Prod.travaProjeto(ids); if (tr) return { ok: false, msg: tr };
      const k = Prod.contrato(ids[0]), c = s.chars[ids[0]];
      if (type !== 'set' && k.sat < 24 && U.chance(0.6)) { k.recusou = s.time.day; return { ok: false, msg: `${c.nome} não quer gravar enquanto as coisas não melhorarem.` }; }
      const pj = UZ.Music.createProject(type, title, theme, style, n, { org: o.id, artista: ids[0], artistas: ids.concat(fora) });
      if (fora.length) { pj.conv = {}; fora.forEach((x) => { pj.conv[x] = { st: 'espera', fee: Prod.cacheSet(s.chars[x]) }; UZ.Time.after(U.ri(1, 3), 'pdConvite', { pid: pj.id, id: x }); }); }
      return { ok: true, pj, msg: `Projeto "${pj.title}" começou.` };
    },
    convite({ pid, id }) {
      const s = S(), pj = Prod.proj(pid), v = pj && pj.conv && pj.conv[id]; if (!v || v.st !== 'espera' || pj.status !== 'producao') return;
      const c = s.chars[id], o = Prod.minha(); if (!o) return;
      const r = c.art.labelId ? UZ.ProdIA.rel(o.id, c.art.labelId) : 0, ch = U.clamp(0.52 + UZ.Rel.level(id) * 0.1 + r / 220 + (o.pd.nivel * 6 + 14 - Prod.popDe(c)) / 90 + (v.dobro ? 0.25 : 0), 0.08, 0.95);
      if (c.art.status !== 'ativo' || !U.chance(ch)) { v.st = 'nao'; pj.artistas = pj.artistas.filter((x) => x !== id); UZ.Media.note('carreira', `${c.nome} não topou entrar em "${pj.title}".`, { tone: 'bad' }); }
      else if (!Prod.pode(v.fee)) { v.st = 'nao'; pj.artistas = pj.artistas.filter((x) => x !== id); UZ.Media.note('carreira', `${c.nome} topou "${pj.title}", mas o caixa não cobria o cachê de ${U.money(v.fee)}.`, { tone: 'bad' }); }
      else { v.st = 'sim'; if (v.fee) UZ.Music.spend(pj, v.fee, 'artistas', `Participação de ${c.nome}`); if (c.art.labelId) UZ.ProdIA.muda(o.id, c.art.labelId, 3, `${c.nome} entrou em um SET seu`); UZ.Media.note('carreira', `${c.nome} fechou com "${pj.title}".`, { tone: 'good' }); }
    },
    esperaConvite: (pj) => Object.values(pj.conv || {}).filter((x) => x.st === 'espera').length,
    /** o clima entre quem participa: -1 a 1 */
    quimica(ids) {
      const s = S(), o = Prod.minha(); let v = 0, n = 0;
      ids.forEach((a, i) => ids.slice(i + 1).forEach((b) => { const A = s.chars[a], B = s.chars[b]; if (!A || !B) return; n++; v += A.art.rivals.includes(b) ? -1 : A.art.allies.includes(b) ? 0.8 : o && o.roster.includes(a) && o.roster.includes(b) ? (Prod.tem('social') ? 0.45 : 0.2) : 0; if (A.art.style === B.art.style) v += 0.12; }));
      return n ? U.clamp(v / n, -1, 1) : 0;
    },
    /** quem canta: a média de quem está no projeto */
    perfil(pj) {
      const s = S(), l = pj.artistas.map((id) => s.chars[id]).filter((c) => c && c.art), c = s.chars[pj.artista];
      const m = (f) => (pj.type === 'set' && l.length ? U.avg(l, f) : f(c));
      return { skill: m((x) => x.art.skill), pop: pj.type === 'set' && l.length ? Math.max(...l.map(Prod.popDe)) : Prod.popDe(c), resp: m((x) => x.art.resp), inf: pj.type === 'set' && l.length ? Math.max(...l.map(UZ.Chars.artistInf)) : UZ.Chars.artistInf(c), life: c.art.ls };
    },
    escreve(pj, tids) {
      const d = hoje(), M = UZ.Music, n = Prod.esperaConvite(pj); if (n) return { ok: false, msg: `Falta ${n === 1 ? 'uma resposta' : n + ' respostas'} de quem você convidou.` };
      let fim = Math.max(d, ...pj.tracks.map((t) => t.lyrDue || 0)); const l = tids.map((x) => M.findTrack(pj.id, x)).filter((t) => t && !t.lyrDue && t.vocal == null);
      if (!l.length) return { ok: false, msg: 'Nada para escrever agora.' };
      l.forEach((t) => { fim += U.ri(1, pj.tracks.length > 4 ? 2 : 3); t.lyrDue = fim; UZ.Time.after(fim - d, 'pdLetra', { pid: pj.id, tid: t.id }); });
      return { ok: true, msg: `${pj.type === 'set' ? 'O grupo' : nome(pj.artista)} vai escrever ${l.length === 1 ? `"${l[0].title}"` : l.length + ' letras'}. Fica pronto até ${U.fmtDate(fim, { short: true })}.` };
    },
    letraPronta({ pid, tid }) {
      const pj = Prod.proj(pid), t = UZ.Music.findTrack(pid, tid); if (!pj || !t || !t.lyrDue || pj.status !== 'producao') return;
      const k = Prod.contrato(pj.artista), q = Prod.perfil(pj).skill * 0.85 + U.rf(-6, 11) + 6 + (k ? (k.sat - 55) / 14 + [-1.5, 0, 1.5][k.aut] : 0) + Prod.hab('produtor') * 0.03 + (pj.type === 'set' ? Prod.quimica(pj.artistas) * 6 : 0) - (t.lyrTries || 0) * 1.5;
      t.lyrDue = null; t.lyrTries++; t.lyr = Math.max(t.lyr || 0, Math.round(U.clamp(q, 5, 98)));
    },
    beatCasa(pj, tids) {
      const M = UZ.Music, d = hoje(), q0 = Prod.tec(Prod.perfil(pj).skill).beat; let fim = d;
      const l = tids.map((x) => M.findTrack(pj.id, x)).filter((t) => t && !t.beat); if (!l.length) return { ok: false };
      l.forEach((t) => { fim += U.ri(1, 3); t.beat = { src: 'casa', q: Math.round(U.clamp(q0 + U.rf(-5, 6), 5, 97)), status: 'encomendado', due: fim }; UZ.Time.after(fim - d, 'beatDelivered', { pid: pj.id, tid: t.id }); });
      return { ok: true, msg: `Beat${l.length > 1 ? 's' : ''} em casa até ${U.fmtDate(fim, { short: true })}.` };
    },
    mixCasa(pj, tids) {
      const M = UZ.Music, d = hoje(), q0 = Prod.tec(Prod.perfil(pj).skill).mix; let fim = d;
      const l = tids.map((x) => M.findTrack(pj.id, x)).filter((t) => t && t.vocal != null && !t.mix); if (!l.length) return { ok: false };
      l.forEach((t) => { fim += U.ri(1, 2); t.mix = { src: 'casa', q: Math.round(U.clamp(q0 + U.rf(-4, 5), 5, 97)), status: 'encomendado', due: fim }; UZ.Time.after(fim - d, 'mixDelivered', { pid: pj.id, tid: t.id }); });
      return { ok: true, msg: `Mix em casa até ${U.fmtDate(fim, { short: true })}.` };
    },
    sessoesNoDia: (d) => U.sum(Prod.ativos(), (p) => (p.sessoes || []).filter((x) => x.day === d && x.studioId === 'produtora').length),
    grava(pj, tids, st, day) {
      if (st.id === 'produtora' && Prod.sessoesNoDia(day) >= Prod.capSessao()) return { ok: false, msg: 'As cabines da casa já estão ocupadas nesse dia.' };
      if (st.price && !Prod.pode(st.price)) return { ok: false, msg: 'O caixa não cobre a diária.' };
      if (st.price) UZ.Music.spend(pj, st.price, 'producao', `Diária de estúdio: ${st.nome}`);
      tids.forEach((x) => { UZ.Music.findTrack(pj.id, x).booked = true; });
      (pj.sessoes = pj.sessoes || []).push({ day, tids, studioId: st.id, q: st.q, nome: st.nome });
      return { ok: true, msg: `Sessão marcada: ${st.nome}, ${U.fmtDate(day, { short: true })}.` };
    },
    fazSessao(pj, x) {
      const q = Prod.perfil(pj).skill, k = Prod.contrato(pj.artista);
      x.tids.forEach((tid) => { const t = UZ.Music.findTrack(pj.id, tid); if (!t || t.vocal != null) return; t.vocal = Math.round(U.clamp(q * 0.72 + x.q * 0.32 + (k && k.cans > 70 ? -4 : 2) + U.rf(-5, 6), 5, 98)); t.booked = false; t.recAt = x.studioId; });
      pj.artistas.forEach((id) => { const y = Prod.contrato(id); if (y) y.cans = U.clamp(y.cans + (Prod.tem('camarim') ? 3 : 5), 0, 100); const c = S().chars[id]; if (c && c.art && y) c.art.skill = Math.min(98, c.art.skill + 0.12 * U.clamp((Prod.pot(c) - c.art.skill) / 30, 0, 1)); });
    },
    clipeCasa(pj) {
      const q = Prod.tec().video, v = Prod.custoClipe(), d = U.ri(5, 11) - (Prod.tem('edicao') ? 3 : 0);
      if (!Prod.pode(v)) return { ok: false, msg: 'O caixa não cobre.' };
      UZ.Music.spend(pj, v, 'clipe', 'Clipe feito em casa'); pj.clip = { src: 'casa', q: Math.round(U.clamp(q + U.rf(-5, 6), 8, 98)), status: 'produzindo', due: hoje() + d };
      UZ.Time.after(d, 'clipDelivered', { pid: pj.id }); return { ok: true, msg: `Clipe em casa até ${U.fmtDate(hoje() + d, { short: true })}.` };
    },
    custoClipe: () => Math.round((250 + Math.pow(Prod.tec().video, 2) * 0.26) / 10) * 10,
    precoPeca: (k) => { const x = D.pecas[k]; return Prod.tem(x.estr) && (k === 'ensaio' || Prod.hab('video')) ? { v: x.dentro, q: k === 'ensaio' ? Prod.tec().foto : Prod.tec().video, casa: true } : { v: x.fora, q: 56, casa: false }; },
    fazPeca(pid, k) {
      const pj = Prod.proj(pid), x = D.pecas[k], p = Prod.precoPeca(k); pj.pecas = pj.pecas || {};
      if (pj.pecas[k]) return { ok: false }; if (!Prod.pode(p.v)) return { ok: false, msg: 'O caixa não cobre.' };
      UZ.Music.spend(pj, p.v, 'clipe', `${x.nome}: ${pj.title}`); pj.pecas[k] = { q: Math.round(U.clamp(p.q + U.rf(-5, 6), 8, 98)), due: hoje() + x.dias };
      return { ok: true, msg: `${x.nome} em produção, pronto até ${U.fmtDate(hoje() + x.dias, { short: true })}.` };
    },
    festas: [null, { nome: 'Pocket show', custo: 1500, cap: 160, ing: 25 }, { nome: 'Show na casa cheia', custo: 6500, cap: 550, ing: 35 }, { nome: 'Grande noite', custo: 24000, cap: 2000, ing: 50 }],
    /** público esperado na festa de lançamento */
    publicoFesta(pj, n) { const f = Prod.festas[n], fas = U.sum(pj.artistas, (id) => { const c = S().chars[id]; return c && c.art ? c.art.fans : 0; }); return Math.round(f.cap * (1 - Math.exp(-(25 + 1.15 * Math.pow(fas, 0.5)) / f.cap)) * (1 + Prod.hab('marketing') / 700)); },
    /** escolhe a festa. Ela é paga ao agendar (UZ.Music.scheduleRelease); com a data já marcada, acerta a diferença na hora */
    poeFesta(pid, n) {
      const pj = Prod.proj(pid), f = Prod.festas[n]; if ((pj.festa || 0) === n) return { ok: false, msg: 'Já é o combinado.' };
      if (pj.status === 'agendado') {
        const v = (f ? f.custo : 0) - (pj.festaPaga || 0);
        if (v > 0) { if (!Prod.pode(v)) return { ok: false, msg: 'O caixa não cobre.' }; UZ.Music.spend(pj, v, 'eventos', `${f.nome} de lançamento`); }
        else if (v < 0) { const volta = Math.round(-v * 0.7); Prod.tx(volta, 'projetos', `Reembolso do evento (${pj.title})`); pj.spent -= volta; }
        pj.festaPaga = f ? f.custo : 0;
      }
      pj.festa = n; return { ok: true, msg: f ? `${f.nome} no dia do lançamento.` : 'Lançamento sem evento.' };
    },
    /** segunda oferta, maior, a quem recusou o SET */
    reconvida(pid, id) {
      const pj = Prod.proj(pid), v = pj && pj.conv && pj.conv[id]; if (!v || v.st !== 'nao' || v.dobro) return { ok: false };
      const fee = Math.round(v.fee * 1.7 / 50) * 50; if (!Prod.pode(fee)) return { ok: false, msg: 'O caixa não cobre.' };
      Object.assign(v, { st: 'espera', fee, dobro: 1 }); pj.artistas.push(id); UZ.Time.after(U.ri(1, 2), 'pdConvite', { pid, id }); return { ok: true, msg: 'Nova oferta enviada.' };
    },
    sobe(pid, id) { const l = Prod.proj(pid).artistas, i = l.indexOf(id); if (i > 0) { l.splice(i, 1); l.splice(i - 1, 0, id); } },
    /** toca o projeto sozinho: quantos a equipe aguenta */
    capAuto: () => U.sum(Prod.func('produtor'), (f) => 1 + Math.floor(Prod.limite(f) / 3)) + U.sum(Prod.func('executivo'), (f) => 1 + Math.floor(Prod.limite(f) / 4)),
    setAuto(pid, plano) {
      const pj = Prod.proj(pid); if (!plano) { pj.auto = null; return { ok: true, msg: 'Você voltou a cuidar do projeto.' }; }
      if (!pj.auto && Prod.ativos().filter((p) => p.auto && p.status === 'producao').length >= Prod.capAuto()) return { ok: false, msg: Prod.capAuto() ? 'A equipe já está tocando o máximo de projetos que aguenta.' : 'Precisa de um produtor musical ou de um diretor executivo.' };
      pj.auto = plano; Prod.toca(pj); return { ok: true, msg: 'A equipe assumiu o projeto. Você só recebe quando estiver no ar.' };
    },
    /** um passo da equipe num projeto automático. plano: 'enxuto' | 'caprichado' */
    toca(pj) {
      const M = UZ.Music, s = S(), pd = Prod.pd(), rico = pj.auto === 'caprichado', perf = Prod.perfil(pj);
      if (Prod.esperaConvite(pj) || pj.status !== 'producao') return;
      const em = (st) => pj.tracks.filter((t) => M.trackStage(t) === st);
      const verba = Math.max(0, pd.caixa - Prod.custos().total) * (rico ? 0.28 : 0.1);
      const letra = em('letra').filter((t) => !t.lyrDue); if (letra.length) Prod.escreve(pj, letra.map((t) => t.id));
      const sem = em('beat').filter((t) => !t.beat);
      const melhor = (role, casa, n) => { const l = UZ.Chars.pros(role).filter((c) => M.proAvailable(c, pj).ok && !c.pro.friend && M.proPrice(c) * n <= verba && c.pro.skill > casa + 4).sort((a, b) => b.pro.skill - a.pro.skill); return l[0] || null; };
      if (sem.length) { const p = rico ? melhor('beatmaker', Prod.tec(perf.skill).beat, sem.length) : null; if (p) sem.forEach((t) => M.beatOrder(pj.id, t.id, p.id)); else Prod.beatCasa(pj, sem.map((t) => t.id)); }
      const rec = M.recordableTracks(pj).filter((t) => !t.booked).slice(0, UZ.CFG.MUSIC.tracksPerSession);
      if (rec.length) for (let d = s.time.day + 1; d < s.time.day + 15; d++) if (Prod.sessoesNoDia(d) < Prod.capSessao()) { Prod.grava(pj, rec.map((t) => t.id), M.studios().find((x) => x.id === 'produtora'), d); break; }
      const mix = em('mix').filter((t) => !t.mix); if (mix.length) { const p = rico ? melhor('engenheiro', Prod.tec(perf.skill).mix, mix.length) : null; if (p) mix.forEach((t) => M.mixOrder(pj.id, t.id, p.id)); else Prod.mixCasa(pj, mix.map((t) => t.id)); }
      if (!M.projectReady(pj)) return;
      if (!pj.cover) { const p = Prod.tem('foto') ? null : UZ.Chars.pros('designer').filter((c) => M.proPrice(c) <= verba).sort((a, b) => b.pro.skill - a.pro.skill)[0]; if (p) M.coverOrder(pj.id, p.id); else M.coverSelf(pj.id); }
      if (rico && !pj.clip && !pj.semClipe) { const p = melhor('videomaker', Prod.tec().video, 1); if (Prod.hab('video') && Prod.custoClipe() <= verba && (!p || Prod.tem('av'))) Prod.clipeCasa(pj); else if (p) M.clipOrder(pj.id, p.id); else pj.semClipe = true; }
      if (pj.clip && pj.clip.status !== 'pronto') return;
      M.setPromo(pj.id, Math.min(verba * (rico ? 0.5 : 0.35), UZ.CFG.MUSIC.promoTeto(perf.inf), 40000));
      let d = s.time.day + 6; while (U.wd(d) !== 5) d++; M.scheduleRelease(pj.id, d);
    },
    mkt: () => 1.02 + Prod.hab('marketing') / 330 + Prod.hab('imprensa') / 900,
    /** divide a música com quem participa: verso forte e nome maior levam mais */
    pesos(pj) {
      const s = S(), l = pj.artistas.map((id) => s.chars[id]).filter((c) => c && c.art), v = l.map((c, i) => (0.5 + c.art.skill / 100) * (0.8 + c.art.resp / 250) * (i === 0 ? 1.3 : i === l.length - 1 ? 1.15 : 1) * U.rf(0.85, 1.15)), m = U.avg(v, (x) => x), o = {};
      l.forEach((c, i) => { o[c.id] = U.round(v[i] / m, 2); }); return o;
    },
    /** depois que UZ.Music.release montou as músicas: divide, credita e repercute */
    lancou(pj, songs) {
      const s = S(), o = Prod.minha(), pd = o.pd, c = s.chars[pj.artista], a = c.art, d = s.time.day, lead = songs[0], k = Prod.contrato(pj.artista);
      const pf = Prod.perfil(pj), esp = 30 + pf.resp * 0.45, mult = { single: 1, ep: 1.3, album: 1.7, set: 1.2 }[pj.type];
      pj.artistas.forEach((id) => {
        const x = s.chars[id]; if (!x || !x.art) return; const w = (pj.pesos || {})[id] || 1, y = Prod.contrato(id);
        x.art.resp = U.clamp(x.art.resp + U.clamp((pj.q - (30 + x.art.resp * 0.45)) / 9, -3, 4) * mult * 0.6 * w, 0, 99); x.art.buzz = Math.min(22, (x.art.buzz || 0) + { single: 3, ep: 5, album: 7, set: 4 }[pj.type] * w);
        x.art.fans += Math.pow(x.art.fans, 0.75) * U.clamp((pj.q - 18) / 45, 0, 1.6) * mult * 0.8 * w * (1 + Prod.hab('marketing') / 400 + Prod.hab('imprensa') / 500) * UZ.Attr.fanSat(x.art.fans, true); // gente nova que o lançamento traz
        x.art.lastRelease = d; x.art.songs++; x.art.next = Math.max(x.art.next, d + Math.round(x.art.activity * 0.8));
        if (y) { y.ult = d; y.res = U.clamp(y.res * 0.5 + (pj.q - esp) / 3, -8, 8); Prod.sat(id, pj.type === 'set' ? 5 * w : 9); Prod.gasta(id, pj.spent / pj.artistas.length); }
      });
      const pe = pj.pecas || {};
      if (pe.doc && pe.doc.due <= d) { a.resp = U.clamp(a.resp + pe.doc.q / 32, 0, 99); a.fans += Math.pow(a.fans, 0.6) * pe.doc.q / 45; Prod.ganhaXp(24); UZ.Media.news('cena', `Documentário mostra os bastidores de ${c.nome}`, `Produção da ${o.nome} acompanha "${pj.title}".`); }
      if (pe.live && pe.live.due <= d) UZ.Time.after(10, 'pdOnda', { pid: pj.id });
      const bom = U.clamp((pj.q - 18) / 45, 0.15, 1.5); let xp = K().xpProjeto[pj.type] * bom * U.clamp(0.7 + pf.pop / 100, 0.7, 1.4);
      if (pj.clip && pj.clip.status === 'pronto') xp += 6 + pj.clip.q / 8;
      Prod.ganhaXp(xp); pd.lanc.push(d); if (pd.lanc.length > 40) pd.lanc.shift();
      if (pj.festa) Prod.fazFesta(pj);
      // a cena comenta
      const quem = pj.type === 'set' ? `${pj.artistas.length} artistas` : c.nome;
      pj.artistas.slice(0, 3).forEach((id) => UZ.Media.post({ author: id, text: pj.type === 'set' ? `"${pj.title}" no ar. Meu verso tá aí, comenta qual foi o melhor.` : `"${pj.title}" disponível no Musicton. Obrigado a todo mundo da ${o.nome}.`, kind: 'lancamento', song: lead.id }));
      UZ.Media.post({ author: 'page:' + o.nome, text: `NO AR: "${pj.title}", ${quem}.`, kind: 'lancamento', song: lead.id });
      if (pj.type !== 'single' || pf.pop > 40) UZ.Media.news('lancamento', `${o.nome} lança ${TIPO[pj.type]} "${pj.title}"`, pj.type === 'set' ? `Com ${pj.artistas.map(nome).join(', ')}.` : `Projeto de ${c.nome}.`);
      const fora = [...new Set(pj.artistas.map((id) => s.chars[id].art.labelId).filter((x) => x && x !== o.id))]; fora.forEach((x) => { UZ.ProdIA.muda(o.id, x, 6, `SET "${pj.title}" juntos`); Prod.xpParceria(x); });
      UZ.Time.after(7, 'pdSemana', { pid: pj.id });
      if (k) k.negDia = k.negDia || d;
    },
    xpParceria(org) { const pd = Prod.pd(), q = 'par_' + org; if (hoje() - (pd.cont[q] || -999) < 150) return; pd.cont[q] = hoje(); Prod.ganhaXp(20); },
    fazFesta(pj) {
      const f = Prod.festas[pj.festa], c = S().chars[pj.artista], att = Math.min(f.cap, Math.round(Prod.publicoFesta(pj, pj.festa) * U.rf(0.72, 1.2))), ent = Math.round(att * f.ing * 0.88);
      Prod.tx(ent, 'eventos', `Bilheteria: ${f.nome}, ${pj.title}`, 'festa_' + pj.id); pj.rec += ent; pj.publico = att;
      pj.artistas.forEach((id) => { const x = S().chars[id]; if (x && x.art) { x.art.fans += att * 0.09 * UZ.Attr.fanSat(x.art.fans, true); x.art.buzz = Math.min(22, (x.art.buzz || 0) + 2); } });
      Prod.ganhaXp(4 + att / 60); UZ.Media.note('carreira', `Lançamento de "${pj.title}": ${U.full(att)} pessoas e ${U.money(ent)} de bilheteria.`, { tone: att > f.cap * 0.55 ? 'good' : 'info' });
      UZ.Media.post({ author: 'fan', text: `Saindo do lançamento de "${pj.title}", ${c.nome} ao vivo é outra coisa.`, kind: 'show' });
    },
    onda({ pid }) { const pj = Prod.proj(pid), s = pj && S().songs[pj.songIds[0]]; if (!s) return; const q = pj.pecas.live.q; s.pk *= 1 + q / 110; const c = S().chars[pj.artista]; c.art.resp = U.clamp(c.art.resp + q / 60, 0, 99); UZ.Media.post({ author: pj.artista, text: `Live session de "${s.t}" no ar. Sem corte, sem truque.`, kind: 'divulgacao', song: s.id }); },
    semana({ pid }) {
      const s = S(), pj = Prod.proj(pid); if (!pj || !Prod.minha()) return; const st = Math.round(pj.tot || 0), fas = U.sum(pj.artistas, (id) => (s.chars[id] && s.chars[id].art ? s.chars[id].art.fans : 0));
      pj.week1 = st; const esp = Math.max(200, fas * 0.9 * ({ single: 1, set: 0.7 }[pj.type] || 1.6));
      UZ.Media.note('carreira', `"${pj.title}": ${U.num(st)} streams na primeira semana.`, { tone: st >= esp ? 'good' : 'info' });
      if (st >= esp * 1.7) { pj.artistas.forEach((id) => Prod.sat(id, 5)); Prod.evento('pd_bombou', { pid, npc: pj.artista }); } else if (st <= esp * 0.4) { pj.artistas.forEach((id) => Prod.sat(id, -4)); Prod.evento('pd_flop', { pid, npc: pj.artista }); }
    },
    /** cada stream de música com direito da casa. A parte da casa sai daqui; o resto é do artista. */
    stream(s, tot) {
      const st = S(), pd = Prod.pd(), k = pd.contratos[s.a], pe = s.pe != null ? s.pe : k && s.r >= k.ini - 1 ? k.fatia : k ? k.fatia * 0.5 : 0, v = tot * K().stream * pe, pj = s.p && st.prodProjects[s.p];
      pd.areceber += v; if (k) k.rec += v;
      if (pj) { pj.tot = (pj.tot || 0) + tot; pj.rec += v; while (pj.mk < K().marcos.length && pj.tot >= K().marcos[pj.mk][0]) { Prod.ganhaXp(K().marcos[pj.mk][1]); pj.mk++; } }
    },
    /** anúncios do YouClip em clipe do elenco: a casa fica com a mesma fatia que tem na música */
    clipe(s, v) {
      const pd = Prod.pd(), k = pd.contratos[s.a], pe = s.pe != null ? s.pe : k ? k.fatia * (s.r >= k.ini - 1 ? 1 : 0.5) : 0, pj = s.p && S().prodProjects[s.p];
      pd.areceber += v * pe; if (k) k.rec += v * pe; if (pj) pj.rec += v * pe;
    },
    /** lançamentos e compromissos que vêm pela frente */
    calendario() {
      const pd = Prod.pd(), d = hoje(), l = [];
      Prod.ativos().forEach((p) => {
        if (p.status === 'agendado') l.push({ d: p.releaseDay, ic: 'disco', t: p.title, s: 'Lançamento', q: p.artistas });
        (p.sessoes || []).filter((x) => x.day >= d).forEach((x) => l.push({ d: x.day, ic: 'mic', t: p.title, s: `Gravação: ${x.nome}`, q: p.artistas }));
      });
      pd.shows.forEach((e) => l.push({ d: e.d, ic: 'show', t: UZ.World.poi(e.poi).nome, s: `Show, cachê de ${U.money(e.fee)}`, q: [e.char] }));
      pd.servicos.forEach((x) => l.push({ d: x.due, ic: 'camera', t: `${D.servicos[x.tipo].nome} para ${x.cliente}`, s: 'Entrega de serviço', q: [] }));
      pd.estr.filter((e) => e.pronto > d).forEach((e) => l.push({ d: e.pronto, ic: 'casa', t: Prod.es(e.id).nome, s: 'Fim da obra', q: [] }));
      Object.entries(pd.contratos).filter(([, k]) => k.fim - d <= 60).forEach(([id, k]) => l.push({ d: k.fim, ic: 'selo', t: 'Fim de contrato', s: 'Renove antes disso', q: [id] }));
      return l.filter((x) => x.d >= d).sort((a, b) => a.d - b.d);
    },

    // ======================= SERVIÇOS PARA TERCEIROS =======================
    qServ(tipo) { const t = Prod.tec(), k = D.servicos[tipo].tipo; return k === 'av' ? t.video : k === 'foto' ? Math.max(t.foto, Math.round(t.video * 0.8)) : tipo === 'beat' ? t.beat : t.mix; },
    /** uma proposta que a casa consegue entregar, ou null */
    achaServico(org) {
      const s = S(), pd = Prod.pd(), l = Object.keys(D.servicos).filter((k) => { const t = D.servicos[k].tipo; return t === 'av' ? Prod.cat('av') > 20 : t === 'foto' ? Prod.tem('foto') || Prod.cat('av') > 20 : Prod.hab(k === 'beat' ? 'produtor' : 'engenheiro') > 0; });
      if (!l.length) return null;
      const tipo = U.pick(l), T = D.servicos[tipo], q = Prod.qServ(tipo), parc = Object.values(s.orgs).filter((o) => o.type === 'label' && o.npc && !o.closed && UZ.ProdIA.rel(Prod.minha().id, o.id) > -16);
      const quem = org ? { t: 'prod', id: org } : U.pickW([{ t: 'ind' }, { t: 'prod' }, { t: 'marca' }, { t: 'ev' }], (x) => ({ ind: 4, prod: 2, marca: pd.nivel >= 3 && T.tipo !== 'som' ? 2.5 : 0, ev: tipo === 'show' ? 5 : 0.3 }[x.t]));
      let cliente, mult = 1, id = quem.id || null;
      if (quem.t === 'prod') { if (!id) { const o = U.pick(parc); if (!o) return null; id = o.id; } cliente = s.orgs[id].nome; mult = 1.2; } else if (quem.t === 'marca') { cliente = U.pick(Object.values(s.orgs).filter((o) => o.type === 'brand')).nome; mult = 1.55; }
      else if (quem.t === 'ev') cliente = 'uma produção de eventos'; else { const c = U.pick(UZ.Chars.activeArtists().filter((x) => !x.art.labelId)); if (!c) return null; cliente = c.nome; mult = U.clamp(0.75 + Prod.popDe(c) / 110, 0.8, 1.35); }
      const valor = Math.round(T.base * (0.4 + q / 82) * mult * (1 + pd.nivel * 0.05) * U.rf(0.88, 1.2) / 50) * 50;
      return { tipo, cliente, org: id, valor, custo: Math.round(valor * 0.24 / 50) * 50, dias: Math.max(4, U.ri(...T.dias) - (Prod.tem('edicao') && T.tipo === 'av' ? 2 : 0)), exig: Math.round(U.clamp(q + U.rf(-16, 7), 15, 92)) };
    },
    aceitaServico(x) {
      const pd = Prod.pd(); if (pd.servicos.length >= Prod.capServ()) return 'A casa já está no limite de serviços.'; if (!Prod.pode(x.custo)) return 'O caixa não cobre o custo do serviço.';
      Prod.tx(-x.custo, 'servicos', `Custo: ${D.servicos[x.tipo].nome} para ${x.cliente}`); pd.servicos.push(Object.assign({ id: U.uid('sv'), ini: hoje(), due: hoje() + x.dias }, x)); return null;
    },
    entrega(x) {
      const pd = Prod.pd(), o = Prod.minha(), T = D.servicos[x.tipo], muito = Prod.sobrecarga(), q = U.gauss(Prod.qServ(x.tipo) + 3 - muito * 1.5, 6), aperto = q - x.exig;
      pd.servicos = pd.servicos.filter((y) => y !== x);
      const fator = aperto >= -4 ? 1 : aperto >= -14 ? 0.8 : 0.5, v = Math.round(x.valor * fator);
      Prod.tx(v, 'servicos', `${T.nome} para ${x.cliente}`, 'serv_' + x.id); pd.feitos = (pd.feitos || 0) + 1; pd.recServ = (pd.recServ || 0) + v - x.custo;
      if (fator === 1) Prod.ganhaXp(Math.min(70, 9 + x.valor / 330)); if (x.org) UZ.ProdIA.muda(o.id, x.org, fator === 1 ? 6 : fator === 0.8 ? 0 : -6, fator === 1 ? 'Serviço bem entregue' : 'Serviço abaixo do combinado');
      UZ.Media.note('carreira', `${T.nome} para ${x.cliente}: ${fator === 1 ? 'entrega aprovada' : fator === 0.8 ? 'pediram desconto pela qualidade' : 'o cliente não gostou e pagou metade'}. ${U.money(v)} no caixa.`, { tone: fator === 1 ? 'good' : 'bad' });
    },
    cancelaServico(id) { const pd = Prod.pd(), x = pd.servicos.find((y) => y.id === id); if (!x) return { ok: false }; const m = Math.round(x.valor * 0.15); pd.servicos = pd.servicos.filter((y) => y !== x); Prod.tx(-m, 'multas', `Serviço cancelado: ${x.cliente}`); if (x.org) UZ.ProdIA.muda(Prod.minha().id, x.org, -10, 'Você cancelou um serviço'); return { ok: true, msg: `Serviço cancelado. Multa de ${U.money(m)}.` }; },

    // ======================= ACONTECIMENTOS =======================
    /** dispara um acontecimento da produtora respeitando o intervalo; forca = consequência de algo que você fez */
    evento(id, ctx = {}, forca) { const pd = Prod.pd(); if (!pd) return false; if (!forca && (hoje() - pd.ultEv < 3 || S().pending.length >= 2)) return false; const r = UZ.Events.trigger(id, ctx, forca); if (r) pd.ultEv = hoje(); return r; },
    sorteia() {
      const s = S(), pd = Prod.pd(), d = s.time.day; if (d - pd.ultEv < K().gap || s.pending.length || d - Prod.minha().founded < 8) return;
      if (!U.chance(0.16 + Math.min(0.14, Prod.minha().roster.length * 0.02))) return;
      const pool = UZ.DATA.events.filter((t) => t.tag === 'produtora' && UZ.Events.eligible(t, s, {}));
      for (let i = 0; i < 5 && pool.length; i++) { const t = U.pickW(pool, (x) => (typeof x.weight === 'function' ? x.weight(s) : x.weight || 1)); if (!t) return; if (UZ.Events.fire(t, {})) { pd.ultEv = d; return; } pool.splice(pool.indexOf(t), 1); }
    },

    // ======================= O DIA =======================
    tick(day) {
      UZ.ProdIA.tick(day);
      const o = Prod.minha(); if (!o) return;
      const s = S(), pd = o.pd, dom = U.dom(day), wd = U.wd(day);
      o.marketing = Prod.mkt(); o.share = 0.65;
      o.roster.slice().forEach((id) => { const c = s.chars[id]; if (!c || !c.art || c.art.status === 'aposentado') { UZ.Media.note('carreira', `${c ? c.nome : 'Um artista'} largou a carreira e saiu do elenco.`, { tone: 'bad' }); Prod.solta(id, 'O artista se despediu da música.'); } else if (!pd.contratos[id]) Prod.contratoAntigo(id); });
      // obras, sessões, lançamentos, shows, serviços
      pd.estr.filter((e) => e.pronto === day).forEach((e) => { const x = Prod.es(e.id), q = 'es_' + e.id + pd.estr.filter((y) => y.id === e.id && y.pronto <= day).length; if (!pd.cont[q]) { pd.cont[q] = 1; Prod.ganhaXp(12 + x.nv * 9); } UZ.Media.note('carreira', `${x.nome} pronta. ${x.ben}.`, { tone: 'good' }); });
      Prod.ativos().forEach((pj) => {
        (pj.sessoes || []).filter((x) => x.day === day).forEach((x) => Prod.fazSessao(pj, x));
        if (pj.status === 'agendado' && pj.releaseDay <= day) UZ.Music.release(pj.id); else if (pj.auto) Prod.toca(pj);
      });
      const sh = pd.shows.filter((e) => e.d <= day); pd.shows = pd.shows.filter((e) => e.d > day); sh.forEach(Prod.fazShow);
      pd.servicos.filter((x) => x.due <= day).forEach(Prod.entrega);
      // elenco
      o.roster.slice().forEach((id) => {
        const k = pd.contratos[id], c = s.chars[id], folga = k.folga > day;
        k.cans = Math.max(0, k.cans - (folga ? 3.4 : 1) * (Prod.tem('social') ? 1.25 : 1)); k.sat = U.clamp(k.sat + (Prod.baseSat(id).b - k.sat) * 0.022, 0, 100);
        if (c.art.skill < Prod.pot(c)) c.art.skill += 0.006 * (k.foco === 'som' ? 2 : 1) * (1 + Prod.hab('produtor') / 150);
        if (k.foco === 'redes') c.art.fans += Math.pow(c.art.fans, 0.5) * 0.05;
        const q = Math.floor(Math.log2(Math.max(1, c.art.fans / k.fans0))); if (q > k.mk) { k.mk = q; Prod.ganhaXp(14 + 6 * Math.min(4, q)); }
        if (day >= k.fim) { if (s.pending.some((x) => x.id === 'pd_renova' && x.ctx.npc === id)) k.fim = day + 2; else { UZ.Media.note('carreira', `O contrato de ${c.nome} acabou e o artista seguiu sozinho.`, { tone: 'bad' }); Prod.solta(id, 'O contrato chegou ao fim.'); } }
        else if (!k.avisou && k.fim - day <= 25) { k.avisou = 1; if (!(pd.auto.renova && Prod.renovaAuto(id))) Prod.evento('pd_renova', { npc: id }, true); }
      });
      if (wd === 1) Prod.semanal(day);
      if (dom === 1) { if (Prod.aluguel(day)) Prod.tx(-Prod.aluguel(day), 'aluguel', 'Aluguel e contas', 'alu_' + day); const m = Prod.custos().l.find((x) => x[0] === 'Manutenção'); if (m) Prod.tx(-m[1], 'manutencao', 'Manutenção', 'man_' + day); Prod.mensal(day); }
      if (dom === 5) pd.func.slice().forEach((f) => Prod.tx(-f.sal, 'salarios', `Salário de ${f.nome}`, 'sal_' + f.id + '_' + day));
      if (dom === 15 && pd.areceber >= 1) { const v = Math.floor(pd.areceber); pd.areceber -= v; Prod.tx(v, 'streaming', 'Parte da produtora em streams e clipes', 'str_' + day); }
      // aperto no caixa
      if (pd.caixa < 0) {
        pd.vermelho++;
        if (pd.vermelho === 10) Prod.evento('pd_caixa', {}, true);
        if (pd.vermelho > 15 && pd.vermelho % 10 === 0) { o.roster.forEach((id) => Prod.sat(id, -4)); pd.func.forEach((f) => { f.moral -= 14; }); const f = pd.func.find((x) => x.moral < 25); if (f) { Prod.demite(f.id, true); UZ.Media.note('carreira', `${f.nome} saiu: salário incerto.`, { tone: 'bad' }); } }
        if (pd.vermelho >= K().falencia.dias && pd.caixa < K().falencia.limite) { UZ.Media.note('carreira', `${o.nome} não aguentou as dívidas e fechou as portas.`, { tone: 'bad', imp: 1 }); Prod.fecha('A empresa não aguentou as dívidas.'); return; }
      } else pd.vermelho = Math.max(0, pd.vermelho - 2);
      Prod.sorteia();
    },
    semanal(day) {
      const s = S(), o = Prod.minha(), pd = o.pd; let vagas = Prod.cobre('empresario'); const hab = Prod.hab('empresario');
      o.roster.slice().sort((a, b) => s.chars[b].art.fans - s.chars[a].art.fans).forEach((id) => {
        const c = s.chars[id], k = pd.contratos[id], tem = vagas-- > 0; if (k.folga > day || c.art.status !== 'ativo' || pd.shows.filter((e) => e.char === id).length >= K().show.max) return;
        const ch = K().show.semana * (tem ? 1.45 + hab / 110 : 1) * U.clamp(0.4 + Prod.popDe(c) / 55, 0.45, 1.3) * (k.foco === 'palco' ? 1.35 : k.foco === 'som' ? 0.75 : 1) * (k.cans > 70 ? 0.35 : 1) * K().show.ritmo.find((x) => day - (c.art.lastRelease != null ? c.art.lastRelease : -120) <= x[0])[1];
        if (U.chance(ch)) Prod.marcaShow(id);
      });
      if (Prod.func('executivo').length) o.roster.slice(0, Math.round(Prod.cobre('executivo') * 1.5)).forEach((id) => { const k = pd.contratos[id], c = s.chars[id]; if (pd.auto.folga && k.cans > 70) Prod.folga(id); if (pd.auto.treino && Prod.precoTreino(c) <= pd.auto.teto && pd.caixa > Prod.custos().total + Prod.precoTreino(c) && Prod.pot(c) - c.art.skill > 3) Prod.treina(id, { auto: true }); });
      // propostas de serviço
      const pq = 0.16 + pd.nivel * 0.012 + (Prod.tem('comercial') ? 0.16 : 0) + Prod.acordo('comercial').length * 0.05 + (Prod.hab('empresario') ? 0.04 : 0) + Prod.tem('av') * 0.12 + Prod.hab('video') / 260 + Math.min(0.3, (pd.feitos || 0) * 0.018); // cliente satisfeito indica
      if (pd.servicos.length < Prod.capServ() && U.chance(pq)) { const x = Prod.achaServico(); if (x) Prod.evento('pd_servico', { sv: x }); }
    },
    mensal(day) {
      const s = S(), o = Prod.minha(), pd = o.pd;
      const m = U.avg(o.roster, (id) => pd.contratos[id].mes);
      o.roster.forEach((id) => { const k = pd.contratos[id]; if (day - k.ini >= 20) k.mesAnt = k.mes; if (o.roster.length > 2 && m > 800 && k.mes < m * 0.12) Prod.sat(id, -3 - (s.chars[id].traits.jealousy || 0) * 3); k.mes = 0; });
      pd.func.forEach((f) => { f.moral = U.clamp(f.moral + 2 - (day - f.desde > 400 && f.sal < Prod.salario(f.role, f.skill) * 0.9 ? 8 : 0), 0, 100); if (f.skill < 92 && U.chance(0.5)) f.skill = Math.min(95, f.skill + 1); });
      const r = Prod.resumo(); if (r.lucro > 500) Prod.ganhaXp(Math.min(45, r.lucro / 550));
      Object.keys(pd.ids).forEach((x) => { if (day - pd.ids[x] > 120) delete pd.ids[x]; }); Object.keys(pd.negado).forEach((x) => { if (pd.negado[x] < day) delete pd.negado[x]; });
      pd.indic = pd.indic.filter((x) => day - x.d < 60 && s.chars[x.id] && !s.chars[x.id].art.labelId); pd.acordos = pd.acordos.filter((a) => a.ate > day);
      const olho = Prod.hab('olheiro'); if (olho) { const l = UZ.Chars.activeArtists().filter((c) => !c.art.labelId && !pd.indic.some((x) => x.id === c.id) && Prod.popDe(c) < 30 + pd.nivel * 4).sort((a, b) => Prod.pot(b) + fixo(day + b.id) * (110 - olho) - Prod.pot(a) - fixo(day + a.id) * (110 - olho)).slice(0, olho > 60 ? 2 : 1); l.forEach((c) => pd.indic.push({ id: c.id, d: day, via: 'Indicação do caça-talentos' })); if (l.length) UZ.Media.note('carreira', `Seu caça-talentos indicou ${l.map((c) => c.nome).join(' e ')}.`, { tone: 'good' }); }
      // projetos muito antigos que não rendem mais saem da memória pesada (as faixas), não do histórico
      Object.values(s.prodProjects).forEach((p) => { if (p.status === 'cancelado' && day - p.created > 60) delete s.prodProjects[p.id]; else if (p.status === 'lancado' && day - p.releaseDay > 120 && p.tracks.length) { p.nf = p.tracks.length; p.tracks = []; p.sessoes = []; } });
    },
    renovaAuto(id) {
      const s = S(), pd = Prod.pd(), c = s.chars[id], k = pd.contratos[id]; if (!Prod.func('executivo').length) return false;
      const t = { adv: Math.round(Prod.padrao(c).adv * 0.6 / 100) * 100, meses: 12, fatia: Math.min(k.fatia, U.round(Prod.padrao(c).fatia, 2)), inv: Prod.padrao(c).inv, aut: k.aut, dir: k.dir, mul: k.mul };
      if (pd.caixa < t.adv + Prod.custos().total || t.adv > pd.auto.teto * 4 || Prod.interesse(c, t, true).u < 0) return false;
      Prod.assina(id, t); UZ.Media.note('carreira', `O diretor executivo renovou com ${c.nome} por 12 meses (${U.money(t.adv)}).`, { tone: 'good' }); return true;
    },
    /** contrato de quem já estava no elenco antes deste sistema */
    contratoAntigo(id) { const s = S(), pd = Prod.pd(), a = s.chars[id].art, d = s.time.day; pd.contratos[id] = { ini: d, fim: d + 360, meses: 12, fatia: 0.3, inv: 300, aut: 1, dir: 1, mul: 1, adv: 0, sat: 62, cans: 15, mes: 0, mesAnt: null, total: 0, rec: 0, foco: 'equilibrio', skill0: a.skill, fans0: a.fans, mk: 0, ms: 0, ult: null, show: null, res: 0, negDia: d }; },
  };

  // ---------- saves antigos ----------
  /** v4: a produtora de antes vira a nova. Ninguém sai do elenco, o estúdio continua bom e o que ela tinha a receber entra no caixa. */
  Prod.migra = (data) => {
    Object.values(data.orgs || {}).filter((o) => o.owner === 'player' && o.type === 'label' && !o.pd).forEach((o) => {
      const pd = (o.pd = Prod.vazio()), n = o.roster.length, nv = U.clamp(Math.max(2, Math.ceil(n / 2)), 1, 10);
      pd.nivel = nv; pd.xp = UZ.CFG.PROD.xp[nv - 1]; pd.caixa = Math.round((o.pendingShare || 0) + (o.closed ? 0 : 20000)); pd.ultEv = data.time.day;
      pd.equip = ['cap3', 'mon2', 'mon3', 'pro1', 'com2']; pd.equip.forEach((x) => { pd.xpEq[x] = 1; }); delete o.pendingShare; delete o.studioQ;
      o.roster.forEach((id) => { const c = data.chars[id]; if (c && c.art) pd.contratos[id] = { ini: data.time.day, fim: data.time.day + 300 + Math.round(fixo(id) * 150), meses: 12, fatia: 0.3, inv: 300, aut: 1, dir: 1, mul: 1, adv: 0, sat: 62, cans: 15, mes: 0, mesAnt: null, total: 0, rec: 0, foco: 'equilibrio', skill0: c.art.skill, fans0: c.art.fans, mk: 0, ms: 0, ult: null, show: null, res: 0, negDia: data.time.day }; });
      pd.livro = [{ d: data.time.day, v: pd.caixa, c: 'socio', t: 'Caixa separado do seu dinheiro' }];
    });
  };

  UZ.Prod = Prod;
})(typeof window !== 'undefined' ? window : globalThis);
