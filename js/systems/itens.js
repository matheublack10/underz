/* UNDERZ — ITENS: o inventário do Chapeleiro (p.itens) e o que cada coisa faz.
 * Tudo aqui é mecânica de jogo: um lado bom e um lado ruim, sempre os dois.
 * p.brisa = { setas: fator do próximo show, role: { gente, amor } do próximo rolê }; p.ressaca = energia a menos amanhã.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  const ITENS = {
    maconha: { nome: 'Maconha', preco: 40, bom: ['Bem-estar', 'Menos ansiedade: setas mais lentas no próximo show'], ruim: ['Tira até 3 de energia'] },
    bala: { nome: 'Ecstasy', preco: 70, bom: ['Habilidade', 'Quase certo achar um interesse romântico no próximo rolê'], ruim: ['-5 de bem-estar', '-2 de energia amanhã', 'Você pode mandar mensagem pra quem não devia'] },
    lsd: { nome: 'LSD', preco: 80, bom: ['+1 ponto no atributo que você escolher', 'Pode nascer uma música'], ruim: ['-5 de bem-estar', '-2 de energia amanhã'] },
    md: { nome: 'MD', preco: 90, bom: ['Habilidade', 'Mais chance de conhecer alguém no próximo rolê'], ruim: ['-5 de bem-estar', '-2 de energia amanhã', 'Você pode mandar mensagem pra quem não devia'] },
    po: { nome: 'Pó', preco: 120, bom: ['Habilidade'], ruim: ['-5 de bem-estar', 'Mais ansiedade: setas mais rápidas no próximo show'] },
  };
  const ATRIB = ['pop', 'resp', 'skill', 'life', 'well'];
  const P = () => UZ.S().player;

  const Itens = {
    ITENS, ATRIB, chanceMusica: 0.3, descansoLsd: 3,
    qtd: (id) => (P().itens || {})[id] || 0,
    lista() { return Object.keys(ITENS).filter((id) => Itens.qtd(id) > 0); },
    contato: () => UZ.S().flags.chapeleiro || null,
    usouHoje: (id) => !!(UZ.S().daily.usou || {})[id],
    /** motivo para não poder usar agora */
    trava(id) {
      if (!Itens.qtd(id)) return 'Acabou.';
      if (Itens.usouHoje(id)) return 'Você já usou hoje.';
      if (id === 'lsd') { const u = P().ultimaViagem; if (u != null && UZ.S().time.day - u < Itens.descansoLsd) return 'Sua cabeça ainda está voltando da última viagem.'; }
      return null;
    },
    comprar(id) {
      const p = P(), x = ITENS[id];
      if (!x || !Itens.contato()) return { ok: false, msg: 'Indisponível.' };
      if (!UZ.Econ.canSpendCash(x.preco)) return { ok: false, msg: 'Ele não vende fiado. Falta dinheiro.' };
      if (Itens.qtd(id) >= 9) return { ok: false, msg: 'Você já tem demais disso guardado.' };
      UZ.Econ.tx(-x.preco, 'paradas', x.nome, U.uid('par'));
      p.itens = p.itens || {}; p.itens[id] = Itens.qtd(id) + 1; Itens.novo(id);
      return { ok: true, msg: `${x.nome}: agora você tem ${p.itens[id]}. Está em Casa, na aba Itens.` };
    },
    /** usa um item. reserva = energia que um compromisso ainda vai gastar (não é tirada) */
    usar(id, reserva = 0) {
      const S = UZ.S(), p = P(), t = Itens.trava(id); if (t) return { ok: false, msg: t };
      p.itens[id]--; S.daily.usou = Object.assign({}, S.daily.usou, { [id]: true });
      const b = (p.brisa = p.brisa || {}), x = ITENS[id], saldo = [];
      const at = (k, v, nome) => { const e = UZ.Attr.change(k, v, x.nome); if (Math.abs(e) >= 0.05) saldo.push(`${e > 0 ? '+' : '-'}${Math.abs(e).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} de ${nome}`); };
      const pesa = () => { at('well', -5, 'bem-estar'); p.ressaca = Math.min(4, (p.ressaca || 0) + 2); saldo.push('-2 de energia amanhã'); };
      if (id === 'maconha') {
        at('well', 7, 'bem-estar');
        const e = Math.min(3, Math.max(0, p.energy - reserva)); p.energy -= e; if (e) { saldo.push(`-${e} de energia`); UZ.bus.emit('energy', p.energy); }
        b.setas = (b.setas || 1) * 1.35; saldo.push('setas mais lentas no próximo show');
      } else if (id === 'po') {
        at('skill', 1.5, 'habilidade'); at('well', -5, 'bem-estar');
        b.setas = (b.setas || 1) * 0.74; saldo.push('setas mais rápidas no próximo show');
      } else if (id === 'md' || id === 'bala') {
        at('skill', 1.2, 'habilidade'); pesa();
        b.role = b.role || {}; b.role.gente = true; if (id === 'bala') b.role.amor = true;
        saldo.push(id === 'bala' ? 'alguém interessante te espera no próximo rolê' : 'mais gente nova no próximo rolê');
        if (!S.daily.brisaMsg && U.chance(0.65)) { const a = Itens.alvo(); if (a && UZ.Events.trigger('brisa_mensagens', { npc: a }, true)) S.daily.brisaMsg = true; }
      } else if (id === 'lsd') {
        pesa(); p.ultimaViagem = S.time.day;
        UZ.Events.trigger('lsd_viagem', {}, true);
      }
      S.stats.paradas = (S.stats.paradas || 0) + 1;
      return { ok: true, saldo, msg: `${x.nome}: ${saldo.join(', ')}.` };
    },
    /** para quem você mandaria mensagem no meio da brisa */
    alvo() {
      const R = UZ.Rel, par = R.partner(); if (par) return par.id;
      const l = R.contacts().filter((x) => x.lv >= 1 && !x.r.ex && R.isRomantic(x.id));
      return l.length ? U.pickW(l, (x) => x.lv).id : null;
    },
    /** o flerte, só que mais forte: até um coração pra cima, um inteiro pra baixo */
    mensagens(id) {
      const R = UZ.Rel, c = UZ.Chars.get(id), r = R.get(id) || R.ensure(id), T = UZ.DATA.brisa, cx = UZ.Media.ctx(c);
      const bom = U.chance(U.clamp(R.attraction(id) + (r.dating ? 0.15 : 0), 0.2, 0.85)), me = U.pick(T.me), re = U.pick(bom ? T.bom : T.ruim);
      UZ.Media.zap(id, U.tpl(me, cx), true); UZ.Media.zap(id, U.tpl(re, cx), false); UZ.Media.zapRead(id);
      if (bom) { r.flags = r.flags || {}; r.flags.clima = (r.flags.clima || 0) + 1; }
      const antes = r.aff; R.change(id, bom ? U.rf(0.5, 1) : -1, bom ? 'Mensagens na madrugada' : 'Mensagens sem noção na madrugada', { hostile: !bom });
      return { bom, me: U.tpl(me, cx), re: U.tpl(re, cx), d: r.aff - antes, nome: c.nome };
    },
    /** um ponto cheio, sem desconto por nível */
    maisUm(k) {
      const p = P(), a = p.attrs, antes = a[k];
      if (k === 'pop') p.fans *= Math.pow(10, 1 / UZ.CFG.ATTR.popPerDecade);
      else if (k === 'life') p.lifeExtra = (p.lifeExtra || 0) + 1;
      else a[k] = Math.min(100, a[k] + 1);
      UZ.Attr.recalc(); UZ.Attr._log(k, a[k] - antes, 'Viagem');
      return a[k] - antes;
    },
    /** uma música pronta que ninguém sabe como é, nem você */
    musica() {
      const M = UZ.Music, temas = Object.keys(UZ.DATA.themes).filter((k) => k !== 'diss'), estilos = Object.keys(UZ.DATA.styles);
      const nome = M.title(), pj = M.createProject('single', nome, U.pick(temas), U.pick(estilos), 1), base = U.ri(8, 95), q = () => U.clamp(base + U.ri(-8, 8), 3, 99), t = pj.tracks[0];
      Object.assign(t, { title: '???', lyr: q(), beat: { src: 'misterio', q: q(), status: 'pronto' }, vocal: q(), mix: { src: 'misterio', q: q(), status: 'pronto' } });
      Object.assign(pj, { title: '???', misterio: { nome }, cover: { src: 'misterio', q: U.ri(5, 95) } });
      return pj;
    },
    /** no lançamento a música se revela e o destino dela é sorteado */
    revela(pj) { const n = pj.misterio.nome; pj.title = n; pj.tracks[0].title = n; pj.eraMisterio = true; delete pj.misterio; UZ.S().cal.forEach((e) => { if (e.ref === pj.id && e.kind === 'lancamento') e.title = 'Lançamento: ' + n; }); },
    destino(pj, song) {
      const S = UZ.S(), A = UZ.Attr, D = {
        viral: [2, () => { UZ.Music.goViral(song, S.time.day, false); A.change('buzz', 6, 'Música misteriosa'); return 'Estourou do nada. Tá em todo vídeo curto da cidade.'; }],
        cult: [2, () => { A.change('resp', 5, 'Música misteriosa'); return 'A cena parou pra ouvir. Estão chamando de obra-prima. Seu respeito subiu.'; }],
        meme: [2, () => { A.change('fans', 400 + S.player.fans * 0.03, 'Virou meme'); A.change('resp', -2, 'Virou meme'); return 'Virou meme. Muita gente nova te segue, mas a cena ri de você.'; }],
        grana: [1.5, () => { const v = U.ri(500, 2500); UZ.Econ.tx(v, 'royalties', 'Trecho usado em comercial', 'mist_' + pj.id); return `Uma marca pagou ${U.money(v)} pra usar dez segundos dela num comercial.`; }],
        vergonha: [2, () => { A.change('resp', -4, 'Música misteriosa'); A.change('well', -5, 'Música misteriosa'); return 'Ninguém entendeu nada, nem você. Os comentários doeram.'; }],
        nada: [1.5, () => 'Saiu e o mundo seguiu igual. Pelo menos agora você sabe como ela é.'],
      };
      const k = U.pickW(Object.keys(D), (x) => D[x][0]); pj.destino = k;
      return D[k][1]();
    },

    // ---------- aviso de item novo (some ao abrir a aba Itens) ----------
    novo(id) { const p = P(); p.itensNovos = p.itensNovos || {}; p.itensNovos[id] = (p.itensNovos[id] || 0) + 1; },
    /** só conta o que ainda está guardado */
    novos() { return U.sum(Object.entries(P().itensNovos || {}), ([id, n]) => Math.min(n, ITENS[id] ? Itens.qtd(id) : UZ.Larica.qtd(id))); },
    vistos() { P().itensNovos = {}; },

    // ---------- efeitos que esperam a hora ----------
    setas: () => (P().brisa || {}).setas || 1,
    fimShow() { if (P().brisa) delete P().brisa.setas; },
    /** entrega e apaga o efeito do próximo rolê */
    noRole() { const b = P().brisa, r = (b && b.role) || null; if (b) delete b.role; return r; },
    ativos() {
      const p = P(), b = p.brisa || {}, l = [];
      if (b.setas && Math.abs(b.setas - 1) > 0.02) l.push(['Próximo show', b.setas > 1 ? 'setas mais lentas' : 'setas mais rápidas']);
      if (b.role) l.push(['Próximo rolê', b.role.amor ? 'quase certo achar um interesse romântico' : 'mais chance de conhecer alguém']);
      if (p.ressaca) l.push(['Amanhã', `-${p.ressaca} de energia`]);
      return l;
    },
    ressaca() { const p = P(), n = p.ressaca || 0; if (!n) return; p.ressaca = 0; p.energy = Math.max(0, p.energy - n); UZ.Media.note('sistema', `Ressaca: o dia começou com ${n} de energia a menos.`, { tone: 'bad' }); },

    // ---------- Chapeleiro ----------
    tick(day) {
      const F = UZ.S().flags;
      if (F.chapFim) return;
      if (F.chapDia == null) F.chapDia = Math.max(day + (day > 9 ? 1 : 0), U.ri(5, 9));
      if (day >= F.chapDia && UZ.Events.trigger('chapeleiro', {}, true)) F.chapFim = true;
    },
    conhecer() { const S = UZ.S(), id = S.flags.chapNpc; S.flags.chapeleiro = id; UZ.Rel.ensure(id, 0); return id; },
    tabelaHoje() { const id = Itens.contato(), th = (id && UZ.S().zap[id]) || []; return th.slice().reverse().find((m) => m.tab === UZ.S().time.day) || null; },
    pedirTabela() {
      const id = Itens.contato(); if (!id || Itens.tabelaHoje()) return { ok: false };
      UZ.Media.zap(id, U.pick(UZ.DATA.brisa.pede), true);
      UZ.Media.zap(id, U.pick(UZ.DATA.brisa.tabela), false, false, { tab: UZ.S().time.day });
      return { ok: true };
    },
  };
  UZ.Itens = Itens;
})(typeof window !== 'undefined' ? window : globalThis);
