/* UNDERZ — CENA DAS PRODUTORAS: as concorrentes trabalham com o próprio caixa, contratam, lançam, brigam e fazem as pazes.
 * Relações (S.cena.rel) são uma só para cada par de produtoras, de -100 a 100, sempre com o motivo guardado (S.cena.mem).
 * Aqui também ficam o ranking, os conflitos em andamento e as ações entre produtoras.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, D = UZ.DATA.prod;
  const S = () => UZ.S(), hoje = () => S().time.day;
  const P = () => UZ.Prod;
  const org = (id) => S().orgs[id];
  const par = (a, b) => (a < b ? a + '|' + b : b + '|' + a);
  const T = (o) => D.tend[o.id] || { amb: .5, agr: .4, leal: .5, risco: .5, com: .5, art: .5, prof: .6 };
  // vibes que se entendem ou se estranham
  const LACO = { 'consciente|rua': 14, 'arte|consciente': 12, 'comercial|trap': 10, 'arte|rua': 4, 'comercial|consciente': -14, 'arte|comercial': -10, 'comercial|rua': -8, 'consciente|trap': -6, 'arte|trap': -6 };

  const IA = {
    todas: () => Object.values(S().orgs).filter((o) => o.type === 'label' && !o.closed),
    npcs: () => IA.todas().filter((o) => o.npc),
    limite: (o) => Math.min(20, UZ.CFG.PROD.artistas(o.pd.nivel)),

    // ======================= RELAÇÕES =======================
    rel(a, b) { const v = S().cena.rel[par(a, b)]; return v == null ? 0 : v; },
    muda(a, b, v, por) {
      if (!a || !b || a === b || !org(a) || !org(b)) return 0;
      const C = S().cena, k = par(a, b), x = IA.rel(a, b);
      if (v > 0) v *= U.clamp(1.1 - Math.max(0, x) / 130, 0.3, 1.1);
      C.rel[k] = U.round(U.clamp(x + v, -100, 100), 1);
      if (por) { const m = (C.mem[k] = C.mem[k] || []); if (m[0] && m[0].t === por && hoje() - m[0].d < 20) { m[0].v = U.round(m[0].v + v, 1); m[0].d = hoje(); } else m.unshift({ d: hoje(), v: U.round(v, 1), t: por }); if (m.length > 5) m.length = 5; }
      return v;
    },
    mem: (a, b) => S().cena.mem[par(a, b)] || [],
    faixa(v) { return v <= -76 ? 'Inimiga declarada' : v <= -41 ? 'Rival hostil' : v <= -16 ? 'Relação tensa' : v <= 15 ? 'Neutra' : v <= 40 ? 'Amigável' : v <= 75 ? 'Parceira' : 'Aliada estratégica'; },
    aliadas: (a, b) => (S().cena.al[par(a, b)] || 0) > hoje(),
    base(a, b) { if (a.owner === 'player' || b.owner === 'player') return 0; const l = LACO[par(a.vibe, b.vibe)]; return (a.vibe === b.vibe ? 8 : l || 0) + Math.round((P().fixo(par(a.id, b.id)) - 0.5) * 36 - (T(a).agr + T(b).agr - 0.8) * 14); },

    /** cria o que faltar: campanha nova, save antigo ou produtora recém-aberta */
    garante() {
      const s = S(); s.cena = s.cena || { rel: {}, mem: {}, conf: [], al: {} };
      const l = IA.todas();
      if (s.cena.n === l.length && l.every((o) => o.pd)) return;
      l.filter((o) => !o.pd).forEach((o) => {
        const n = o.roster.length, nv = U.clamp(Math.max(T(o).nv, Math.ceil(n / 2)), 1, 10), k = UZ.CFG.PROD.xp;
        o.pd = { nivel: nv, xp: Math.round(k[nv - 1] + ((k[nv] || k[nv - 1] + 5000) - k[nv - 1]) * P().fixo('x' + o.id) * 0.7), caixa: Math.round(9000 * Math.pow(1.45, nv)), equip: Math.round(U.clamp(30 + nv * 6 + (T(o).prof - 0.5) * 14, 25, 95)), func: Math.max(1, nv - 1), estr: Math.max(0, nv - 2), fim: {}, lanc: [], rec: 0, score: 0 };
        for (let i = 0; i < Math.min(6, Math.ceil(n * 0.7)); i++) o.pd.lanc.push(s.time.day - U.ri(3, 85));
      });
      l.forEach((a, i) => l.slice(i + 1).forEach((b) => { const k = par(a.id, b.id); if (s.cena.rel[k] == null) s.cena.rel[k] = IA.base(a, b); }));
      s.cena.n = l.length;
      IA.ranking();
    },

    // ======================= RANKING =======================
    /** desempenho de verdade: ouvintes, dinheiro que entra, peso do elenco e atividade. O nível ajuda, não decide. */
    pontos(o) {
      const s = S(), d = hoje(), pd = o.pd; let w = 0;
      Object.values(s.songs).forEach((x) => { if (x.lb === o.id) w += x.w; });
      const el = o.roster.map((id) => s.chars[id]).filter((c) => c && c.art && c.art.status === 'ativo').map((c) => UZ.Chars.artistInf(c)).sort((a, b) => b - a);
      const rec = o.owner === 'player' ? P().resumo().entra : pd.rec, lanc = pd.lanc.filter((x) => d - x <= 90).length;
      return U.round(Math.log10(1 + w) * 6.5 + Math.log10(1 + rec) * 4 + U.sum(el.slice(0, 5), (x) => x) * 0.09 + Math.min(12, el.length) * 0.5 + Math.min(12, lanc) * 0.7 + pd.nivel * 0.9, 2);
    },
    ranking() { const l = IA.todas(); l.forEach((o) => { const n = IA.pontos(o); o.pd.score = o.pd.score ? U.round(o.pd.score * 0.45 + n * 0.55, 2) : n; }); l.sort((a, b) => b.pd.score - a.pd.score).forEach((o, i) => { o.pd.ant = o.pd.pos || i + 1; o.pd.pos = i + 1; }); return l; },
    lista: () => IA.todas().filter((o) => o.pd).sort((a, b) => (a.pd.pos || 99) - (b.pd.pos || 99)),

    // ======================= O DIA =======================
    tick(day) {
      IA.garante();
      const s = S(), wd = U.wd(day), npcs = IA.npcs();
      npcs.forEach((o, i) => { if ((day + i * 3) % 7 === 0) IA.semana(o, day); if (U.dom(day) === 1) IA.mes(o, day); });
      if (wd === 1) {
        const eu = P().minha(), antes = eu && eu.pd ? eu.pd.pos : 0; IA.ranking();
        if (eu && antes && eu.pd.pos < antes && (eu.pd.pos <= 5 || antes - eu.pd.pos >= 2)) { UZ.Media.note('carreira', `${eu.nome} subiu para ${eu.pd.pos}º no ranking das produtoras.`, { tone: 'good' }); if (eu.pd.pos <= 3 && eu.pd.pos < (eu.pd.melhor || 99)) { P().ganhaXp(45); UZ.Media.news('negocios', `${eu.nome} chega ao ${eu.pd.pos}º lugar entre as produtoras`, 'O mercado presta atenção.'); } eu.pd.melhor = Math.min(eu.pd.melhor || 99, eu.pd.pos); }
        IA.entreElas(day); IA.conflitos(day);
      }
      if (U.dom(day) === 3) IA.esfria();
    },
    /** relação sem contato volta devagar para o natural; mágoa grande demora mais */
    esfria() { const s = S(), l = IA.todas(); l.forEach((a, i) => l.slice(i + 1).forEach((b) => { const k = par(a.id, b.id), v = s.cena.rel[k], n = IA.aliadas(a.id, b.id) ? Math.max(v, 60) : IA.base(a, b); s.cena.rel[k] = U.round(v + (n - v) * (v < -40 ? 0.02 : 0.045), 1); })); Object.keys(s.cena.al).forEach((k) => { if (s.cena.al[k] <= hoje()) delete s.cena.al[k]; }); },

    contrata(o, c, meses) {
      const a = c.art, v = P().padrao(c).adv; if (o.pd.caixa < v * 1.5) return false;
      o.pd.caixa -= v; a.labelId = o.id; o.roster.push(c.id); o.pd.fim[c.id] = hoje() + (meses || o.months || 12) * 30; UZ.Media.npcNews('assinatura', c, { label: o.nome }); return true;
    },
    larga(o, c, quieto) { o.roster = o.roster.filter((x) => x !== c.id); delete o.pd.fim[c.id]; if (c.art && c.art.labelId === o.id) c.art.labelId = null; if (!quieto) UZ.Media.npcNews('saiuLabel', c, { label: o.nome }); },
    encaixe(o, c) { const a = c.art, pop = UZ.Chars.artistPop(c), q = o.req, v = { rua: ['boombap', 'drill'], trap: ['trap', 'drill', 'funkrap'], comercial: ['trap', 'melodico', 'funkrap'], consciente: ['boombap', 'melodico'], arte: ['experimental', 'melodico'] }[o.vibe] || []; const pre = o.roster.length < 6 ? 16 : 4; return pop >= q.pop - pre && a.resp >= q.resp - 8 && a.skill >= q.skill - 8 ? 1 + (v.includes(a.style) ? 1.2 : 0) + T(o).com * pop / 60 + T(o).art * a.skill / 70 : 0; },

    semana(o, day) {
      const s = S(), t = T(o), pd = o.pd, el = o.roster.map((id) => s.chars[id]).filter((c) => c && c.art && c.art.status === 'ativo');
      // elenco: gente aposentada sai, contrato vencido renova ou acaba
      o.roster.filter((id) => id !== 'player' && (!s.chars[id] || !s.chars[id].art || s.chars[id].art.status === 'aposentado' || s.chars[id].art.labelId !== o.id)).forEach((id) => { o.roster = o.roster.filter((x) => x !== id); delete pd.fim[id]; });
      el.forEach((c) => { if (pd.fim[c.id] == null) pd.fim[c.id] = day + U.ri(60, 600); if (pd.fim[c.id] > day) return; const adv = P().padrao(c).adv * 0.5; if (pd.caixa > adv && U.chance(0.45 + t.leal * 0.4)) { pd.caixa -= adv; pd.fim[c.id] = day + (o.months || 12) * 30; } else IA.larga(o, c); });
      if (o.roster.length < IA.limite(o) && U.chance(0.05 + t.amb * 0.1)) { const c = U.pickW(UZ.Chars.activeArtists().filter((x) => !x.art.labelId && x.art.status === 'ativo' && IA.encaixe(o, x) > 0), (x) => IA.encaixe(o, x)); if (c) IA.contrata(o, c); }
      if (o.roster.length < 2 && U.chance(0.35)) { const c = U.pickW(UZ.Chars.activeArtists().filter((x) => !x.art.labelId && x.art.status === 'ativo' && UZ.Chars.artistPop(x) < 34), (x) => x.art.skill); if (c) { pd.caixa = Math.max(pd.caixa, 25000); IA.contrata(o, c); } }
      if (!el.length) return;
      // campanha, SET, evento e audiovisual
      if (pd.caixa > 9000 && U.chance(0.1 + t.com * 0.14)) { const c = U.pickW(el, (x) => 1 + x.art.buzz), v = Math.min(pd.caixa * 0.06, 14000); pd.caixa -= v; c.art.buzz = Math.min(20, (c.art.buzz || 0) + 2.5); c.art.fans += Math.pow(v, 0.74) * 1.6 * UZ.Attr.fanSat(c.art.fans, true); }
      if (el.length >= 2 && day - (pd.set || -999) > 110 && U.chance(0.05 + t.art * 0.03)) IA.fazSet(o, el, day);
      if (pd.caixa > 15000 && U.chance(0.02 + t.risco * 0.03)) IA.evento(o, el, day);
      if (U.chance(0.06)) { const c = U.pick(el), m = Object.values(s.songs).filter((x) => x.a === c.id && day - x.r < 60 && !x.clip && !x.yc).sort((a, b) => b.r - a.r)[0]; if (m && pd.caixa > 6000) { pd.caixa -= 3500; m.clip = Math.round(U.clamp(pd.equip + U.rf(-8, 8), 10, 97)); m.pk *= 1 + m.clip / 260; UZ.YouClip.publica(m, m.clip); IA.xp(o, 10); UZ.Media.post({ author: c.id, text: `Clipe de "${m.t}" no ar!`, kind: 'divulgacao', song: m.id }); } }
    },
    xp: (o, v) => P().ganhaXp(v, o),
    fazSet(o, el, day) {
      const s = S(), pd = o.pd, ali = IA.npcs().filter((x) => x.id !== o.id && IA.rel(o.id, x.id) > 25), fora = ali.length && U.chance(0.4) ? U.pick(ali) : null;
      let g = U.shuffle(el).slice(0, U.ri(3, 5)); if (fora) { const x = s.chars[U.pick(fora.roster.filter((y) => y !== 'player'))]; if (x && x.art && x.art.status === 'ativo') g.push(x); }
      if (g.length < 3 || pd.caixa < 5000) return; pd.set = day; pd.caixa -= 4500; pd.vol = (pd.vol || 0) + 1;
      const q = Math.round(U.clamp(U.avg(g, (c) => c.art.skill) * 0.7 + pd.equip * 0.28 + U.rf(-6, 7), 10, 97)), ps = {}, lead = g.slice().sort((a, b) => b.art.fans - a.art.fans)[0];
      g.forEach((c) => { ps[c.id] = U.round(U.rf(0.7, 1.4), 2); c.art.lastRelease = day; c.art.buzz = Math.min(20, (c.art.buzz || 0) + 3); c.art.resp = U.clamp(c.art.resp + (q - 50) / 18, 0, 99); });
      const nomeS = `${o.nome.split(' ')[0]} Set Vol. ${pd.vol}`;
      const x = UZ.Music.makeSong({ t: nomeS, a: lead.id, f: g.filter((c) => c !== lead).map((c) => c.id), q, h: Math.round(U.clamp(U.gauss(56, 12), 10, 98)), th: 'rua', st: lead.art.style, r: day, lb: o.id, mkt: o.marketing, promo: 1500, typeF: 1, featK: 0.42 }); x.ps = ps;
      pd.lanc.push(day); IA.xp(o, 40); if (fora) IA.muda(o.id, fora.id, 5, `"${nomeS}" juntos`);
      UZ.Media.news('lancamento', `${o.nome} solta "${nomeS}"`, `Com ${g.map((c) => c.nome).join(', ')}.`); UZ.Media.post({ author: 'page:' + o.nome, text: `"${nomeS}" no ar. Quem amassou?`, kind: 'lancamento', song: x.id });
    },
    evento(o, el, day) {
      const pd = o.pd, v = Math.min(pd.caixa * 0.2, 40000), r = U.rf(0.55, 1.7); pd.caixa += v * (r - 1); pd.rec += v * r * 0.3; el.forEach((c) => { c.art.buzz = Math.min(20, (c.art.buzz || 0) + 1.5); }); IA.xp(o, 12);
      const l = UZ.DATA.pois.filter((x) => x.type === 'casa_show' && x.tier <= 4 && !x.real), casa = l.length ? ` ${U.noNa(U.pick(l).nome)}` : '';
      UZ.Media.post({ author: 'page:' + o.nome, text: r > 1 ? `Noite cheia${casa}. Obrigado a todo mundo que colou.` : 'Quem foi sabe: noite boa, casa pela metade. Na próxima a gente enche.', kind: 'show' });
    },
    mes(o, day) {
      const s = S(), pd = o.pd, t = T(o), el = o.roster.map((id) => s.chars[id]).filter((c) => c && c.art);
      const mus = Object.values(s.songs).filter((x) => x.lb === o.id).reduce((n, x) => n + x.w, 0) * 4.3 * UZ.CFG.ECON.royaltyPerStream * (1 - (o.share || 0.5));
      const pal = U.sum(el, (c) => UZ.CFG.SHOWS.feeBase(UZ.Chars.artistInf(c)) * 0.42), serv = 1500 * Math.pow(1.25, pd.nivel) * (0.5 + t.prof);
      const rec = (mus + pal + serv) * U.rf(0.75, 1.25), des = 2200 * Math.pow(1.34, pd.nivel) * (0.3 + 0.7 * Math.min(1, el.length / 8)) + el.length * 500 + pd.func * 1300;
      pd.rec = Math.round(rec); pd.caixa = Math.round(pd.caixa + rec - des); if (rec > des) IA.xp(o, Math.min(40, (rec - des) / 700));
      pd.lanc = pd.lanc.filter((x) => day - x < 200);
      const luxo = des * 4;
      if (pd.caixa > luxo && U.chance(0.35 + t.amb * 0.3)) { const v = Math.min(pd.caixa * 0.25, 9000 * pd.nivel); pd.caixa -= v; if (U.chance(0.5) && pd.equip < 40 + pd.nivel * 5.5) pd.equip = Math.min(96, pd.equip + 2); else if (pd.estr < pd.nivel + 2) pd.estr++; else pd.func = Math.min(pd.nivel + 1, pd.func + 1); IA.xp(o, 14); }
      if (pd.caixa > des * 9) pd.caixa -= Math.round((pd.caixa - des * 9) * 0.35); // lucro distribuído aos sócios
      if (pd.caixa < 0) { // aperto: corta gente e, se preciso, elenco
        if (pd.func > 1) pd.func--; const c = el.slice().sort((a, b) => a.art.fans - b.art.fans)[0]; if (c && el.length > 3 && pd.caixa < -20000 && U.chance(0.5)) IA.larga(o, c);
        pd.caixa = Math.max(pd.caixa, -60000) + 3000;
      }
    },
    /** vida entre as concorrentes: parceria, disputa e reconciliação */
    entreElas(day) {
      const l = IA.npcs(); if (l.length < 2) return; const s = S();
      if (U.chance(0.4)) {
        const a = U.pick(l), b = U.pick(l.filter((x) => x !== a)), r = IA.rel(a.id, b.id), ag = (T(a).agr + T(b).agr) / 2;
        const ca = s.chars[U.pick(a.roster.filter((x) => x !== 'player'))], cb = s.chars[U.pick(b.roster.filter((x) => x !== 'player'))]; if (!ca || !cb || !ca.art || !cb.art) return;
        if (r > 5 && U.chance(0.6)) { IA.muda(a.id, b.id, U.rf(3, 7), `${ca.nome} e ${cb.nome} gravaram juntos`); if (!ca.art.allies.includes(cb.id) && U.chance(0.4)) { ca.art.allies.push(cb.id); cb.art.allies.push(ca.id); } if (U.chance(0.5)) UZ.Media.post({ author: 'page:' + a.nome, text: `Estúdio cheio hoje: ${ca.nome} e ${cb.nome} na mesma faixa.`, kind: 'bastidores' }); if (r > 70 && !IA.aliadas(a.id, b.id)) { s.cena.al[par(a.id, b.id)] = day + 360; UZ.Media.news('negocios', `${a.nome} e ${b.nome} anunciam aliança`, 'As duas produtoras vão dividir estrutura e projetos.'); } }
        else if (U.chance(0.25 + ag * 0.6)) { const m = U.pick([[`disputa por data de show`, `${a.nome} e ${b.nome} brigam pela mesma data`], ['proposta a artista contratado', `${b.nome} acusa ${a.nome} de assediar ${cb.nome}`], ['crítica pública', `${ca.nome} critica trabalho da ${b.nome}`]]); IA.muda(a.id, b.id, -U.rf(5, 13), m[0][0].toUpperCase() + m[0].slice(1)); if (U.chance(0.55)) UZ.Media.news('treta', m[1], 'O clima entre as duas produtoras esquentou.'); if (IA.rel(a.id, b.id) < -45 && U.chance(0.4)) IA.abre(a.id, b.id, 'rixa', m[0], ca.id, cb.id); }
        else if (r < -30 && U.chance(0.35)) { IA.muda(a.id, b.id, U.rf(8, 16), 'Conversa para baixar a poeira'); if (U.chance(0.5)) UZ.Media.news('cena', `${a.nome} e ${b.nome} selam trégua`, 'Representantes das duas casas se encontraram.'); }
      }
    },

    // ======================= CONFLITOS QUE CONTINUAM =======================
    abre(a, b, tipo, causa, npc, alvo) {
      const C = S().cena, x = C.conf.find((c) => c.st !== 'fim' && par(c.a, c.b) === par(a, b)); if (x) { x.t = Math.min(100, x.t + 15); x.d = hoje(); x.st = 'ativo'; return x; }
      const n = { id: U.uid('cf'), a, b, tipo, causa, npc: npc || null, alvo: alvo || null, st: 'ativo', t: 45, d: hoje(), ini: hoje(), passos: 0 }; C.conf.push(n); if (C.conf.length > 24) C.conf = C.conf.filter((c) => c.st !== 'fim' || hoje() - c.d < 120); return n;
    },
    conf: (id) => S().cena.conf.find((c) => c.id === id),
    comigo: (o) => { const eu = P().minha(); return eu ? S().cena.conf.find((c) => c.st !== 'fim' && par(c.a, c.b) === par(eu.id, o)) : null; },
    fecha(c, como) { if (!c || c.st === 'fim') return; c.st = 'fim'; c.d = hoje(); c.como = como; },
    /** esquenta (+) ou esfria (-) uma briga; em 0 ela acaba, abaixo de 20 fica latente */
    calor(c, v) { if (!c || c.st === 'fim') return; c.t = U.clamp(c.t + v, 0, 100); c.d = hoje(); c.passos++; if (c.t <= 5) IA.fecha(c, 'resolvido'); else c.st = c.t < 22 ? 'latente' : 'ativo'; },
    conflitos(day) {
      const s = S(), eu = P().minha();
      s.cena.conf.forEach((c) => {
        if (c.st === 'fim') return; const A = org(c.a), B = org(c.b); if (!A || !B || A.closed || B.closed) return IA.fecha(c, 'encerrado');
        const meu = eu && (c.a === eu.id || c.b === eu.id);
        if (meu) { if (day - c.d >= 20 && c.st === 'ativo' && c.passos < 4 && P().evento('pd_conf_segue', { cf: c.id, org: c.a === eu.id ? c.b : c.a })) return; if (day - c.d > 45) { c.t -= 8; if (c.t <= 5) IA.fecha(c, 'esfriou'); else if (c.t < 22) c.st = 'latente'; } return; }
        if (day - c.d < 9) return; const ag = (T(A).agr + T(B).agr) / 2;
        if (U.chance(ag * 0.7)) { IA.calor(c, U.ri(4, 14)); IA.muda(c.a, c.b, -U.rf(2, 6), 'Briga continua'); const f = s.chars[U.chance(0.5) ? c.npc : c.alvo]; if (f && f.art && c.passos < 5) UZ.Media.post({ author: f.id, text: U.pick(['Não vou citar nome. Quem precisa entender já entendeu.', 'Quando a verdade sair, eu quero ver a cara de vocês.', 'Trabalho responde melhor que indireta.']), kind: 'treta' }); }
        else { IA.calor(c, -U.ri(14, 28)); if (c.st === 'fim') { IA.muda(c.a, c.b, 14, 'Conflito resolvido'); UZ.Media.news('cena', `${A.nome} e ${B.nome} encerram a briga`, 'As partes chegaram a um acordo.'); } }
      });
    },

    // ======================= AÇÕES ENTRE PRODUTORAS =======================
    topa(o, extra = 0) { const eu = P().minha(), t = T(o); return U.clamp(0.42 + IA.rel(eu.id, o.id) / 110 + (eu.pd.nivel - o.pd.nivel) * 0.025 + (t.prof - 0.5) * 0.2 + (P().tem('reuniao') ? 0.08 : 0) + (P().acordo('comercial', o.id).length ? 0.08 : 0) + extra, 0.03, 0.96); },
    vantagem: (o) => { const eu = P().minha(), x = IA.mem(eu.id, o.id).find((m) => m.ofensa === o.id && !m.pago && hoje() - m.d < 90); return x || null; },
    livreEm: (o, k, dias) => { const c = P().pd().cont['a_' + k + o.id]; return c == null ? 0 : Math.max(0, c + dias - hoje()); },
    transferiveis(o) { const s = S(); return o.roster.map((id) => s.chars[id]).filter((c) => c && c.art && c.art.status === 'ativo' && UZ.Rel.level(c.id) > -2).map((c) => ({ c, v: IA.passe(c, o) })).sort((a, b) => a.v - b.v); },
    passe(c, o) { const eu = P().minha(), falta = Math.max(1, ((o.pd.fim[c.id] || hoje() + 200) - hoje()) / 30); return Math.round(P().padrao(c).adv * (0.9 + Math.min(18, falta) / 12) * U.clamp(1.15 - IA.rel(eu.id, o.id) / 220, 0.75, 1.6) / 100) * 100; },
    custoInfra: () => 700 + P().pd().nivel * 220,
    custoEvento: () => 2500 + P().pd().nivel * 900,
    /** clipe feito por outra produtora para um projeto seu */
    clipeFora(o) { return { q: Math.round(U.clamp(o.pd.equip + (T(o).prof - 0.5) * 12, 20, 95)), v: Math.round((900 + Math.pow(o.pd.equip, 2) * 1.05) * U.clamp(1.1 - IA.rel(P().minha().id, o.id) / 300, 0.8, 1.35) / 50) * 50 }; },

    /** o que dá para fazer com essa produtora agora. bloq = motivo */
    acoes(o) {
      const eu = P().minha(); if (!eu || o.id === eu.id) return []; const r = IA.rel(eu.id, o.id), pd = eu.pd, l = [], cf = IA.comigo(o.id), of = IA.vantagem(o);
      const add = (id, t, d, min, k, dias, bl) => { const w = k ? IA.livreEm(o, k, dias) : 0; l.push({ id, t, d, bloq: bl || (r < min ? `Precisa de relação ${IA.faixa(min).toLowerCase()} ou melhor.` : w ? `Já rolou há pouco. Espere ${w} dias.` : null) }); };
      if (r < -15 || cf) add('conversa', 'Propor uma conversa', 'Sentar e baixar a poeira', -100, 'conversa', 20);
      if (of) add('retrata', 'Pedir retratação', of.t, -100, 'retrata', 45);
      add('set', 'Convidar para um SET', 'Artistas das duas casas na mesma música', -15, null, 0, o.roster.some((x) => x !== 'player') ? null : 'Essa produtora está sem elenco.');
      add('campanha', 'Campanha conjunta', `Um artista de cada lado, ${U.money(1500 + pd.nivel * 400)} seus`, -15, 'campanha', 30, eu.roster.length ? null : 'Você precisa de um artista.');
      add('evento', 'Evento conjunto', `Dividir uma noite, ${U.money(IA.custoEvento())} seus`, 0, 'evento', 45, eu.roster.length ? null : 'Você precisa de um artista.');
      add('oferecer', 'Oferecer serviço', 'Seu estúdio trabalha para eles', -15, 'oferecer', 20);
      add('contratar', 'Contratar clipe', `Qualidade perto de ${IA.clipeFora(o).q}, ${U.money(IA.clipeFora(o).v)}`, -40, null, 0, P().ativos().some((p) => !p.clip) ? null : 'Nenhum projeto seu precisa de clipe.');
      add('infra', P().acordo('infra', o.id).length ? 'Estrutura compartilhada em vigor' : 'Compartilhar estrutura', `Mais um projeto por 90 dias, ${U.money(IA.custoInfra() * 3)}`, 16, null, 0, P().acordo('infra').length ? 'Você já divide estrutura com alguém.' : null);
      add('comercial', P().acordo('comercial', o.id).length ? 'Acordo comercial em vigor' : 'Acordo comercial', 'Mais serviços e indicações por 120 dias', 16, 'comercial', 60, P().acordo('comercial', o.id).length ? 'Já está valendo.' : P().acordo('comercial').length >= 3 ? 'Três acordos é o limite.' : null);
      add('passe', 'Negociar um artista', 'Comprar o contrato de alguém do elenco deles', -40, 'passe', 30, eu.roster.length >= P().limArt() ? 'Seu elenco está cheio.' : null);
      add('alianca', IA.aliadas(eu.id, o.id) ? 'Aliança em vigor' : 'Formar aliança', 'Um ano de apoio nos conflitos e portas abertas', 60, 'alianca', 60, IA.aliadas(eu.id, o.id) ? 'Já está valendo.' : null);
      if (r > 15 || IA.aliadas(eu.id, o.id) || pd.acordos.some((a) => a.org === o.id && a.ate > hoje())) add('romper', 'Romper relações', 'Encerra acordos e aliança', -100, 'romper', 30);
      return l;
    },
    /** executa. arg: id do artista (passe) ou do projeto (contratar) */
    fazer(oid, id, arg) {
      const s = S(), eu = P().minha(), pd = eu.pd, o = org(oid), a = IA.acoes(o).find((x) => x.id === id); if (!a) return { ok: false, msg: 'Indisponível.' }; if (a.bloq) return { ok: false, msg: a.bloq };
      const custa = { campanha: 1500 + pd.nivel * 400, evento: IA.custoEvento(), infra: IA.custoInfra() * 3 }[id] || 0; if (custa && !P().pode(custa)) return { ok: false, msg: 'O caixa não cobre.' };
      if (id === 'contratar') {
        const pj = P().proj(arg), x = IA.clipeFora(o); if (!pj || pj.clip) return { ok: false, msg: 'Escolha um projeto sem clipe.' }; if (!P().pode(x.v)) return { ok: false, msg: 'O caixa não cobre.' };
        const d = U.ri(8, 15); UZ.Music.spend(pj, x.v, 'clipe', `Clipe: ${o.nome}`); pj.clip = { src: 'casa', q: Math.round(U.clamp(x.q + U.rf(-6, 6), 10, 97)), status: 'produzindo', due: hoje() + d }; UZ.Time.after(d, 'clipDelivered', { pid: pj.id }); o.pd.caixa += x.v; IA.muda(eu.id, o.id, 4, 'Você contratou um clipe'); return { ok: true, msg: `${o.nome} entrega o clipe até ${U.fmtDate(hoje() + d, { short: true })}.` };
      }
      if (id === 'passe') {
        const c = s.chars[arg]; if (!c || c.art.labelId !== o.id) return { ok: false }; const v = IA.passe(c, o); if (!P().pode(v)) return { ok: false, msg: `O passe custa ${U.money(v)} e o caixa não cobre.` };
      }
      if (id !== 'romper' && !UZ.Time.spend(1, 'Reunião')) return { ok: false, msg: 'Sem energia para uma reunião hoje.' };
      const usa = (k) => { pd.cont['a_' + k + o.id] = hoje(); }, meu = () => s.chars[eu.roster.slice().sort((x, y) => s.chars[y].art.fans - s.chars[x].art.fans)[0]], deles = () => s.chars[U.pick(o.roster.filter((x) => x !== 'player' && s.chars[x]))];
      usa(id); const nao = (t) => ({ ok: true, bom: false, msg: t || `${o.nome} não topou desta vez.` });
      const cf = IA.comigo(o.id);
      if (id === 'conversa') { if (!U.chance(IA.topa(o, 0.22 - (cf ? cf.t / 300 : 0)))) { IA.muda(eu.id, o.id, -2, 'Conversa que não andou'); return nao(`${o.nome} ouviu, mas não quis acordo.`); } IA.muda(eu.id, o.id, U.rf(9, 17), 'Conversa para resolver as coisas'); if (cf) { IA.calor(cf, -35); if (cf.st === 'fim') { P().ganhaXp(18); UZ.Media.news('cena', `${eu.nome} e ${o.nome} se acertam`, 'As duas produtoras encerraram a disputa.'); } } return { ok: true, bom: true, msg: `A conversa ajudou. Relação: ${IA.faixa(IA.rel(eu.id, o.id)).toLowerCase()}.` }; }
      if (id === 'retrata') { const m = IA.vantagem(o); m.pago = 1; if (U.chance(IA.topa(o, 0.05 + (T(o).prof - T(o).agr) * 0.3))) { IA.muda(eu.id, o.id, 8, 'Retratação feita'); if (cf) IA.calor(cf, -30); UZ.Media.post({ author: 'page:' + o.nome, text: `Sobre o ocorrido com a ${eu.nome}: erramos, e pedimos desculpas.`, kind: 'treta' }); return { ok: true, bom: true, msg: `${o.nome} pediu desculpas em público.` }; } IA.muda(eu.id, o.id, -7, 'Retratação negada'); if (cf) IA.calor(cf, 12); else IA.abre(o.id, eu.id, 'rixa', m.t); return nao(`${o.nome} se recusou e o clima piorou.`); }
      if (id === 'campanha') { const m = meu(), d = deles(); if (!d || !U.chance(IA.topa(o))) return nao(); P().tx(-custa, 'divulgacao', `Campanha com ${o.nome}`); [m, d].forEach((c) => { c.art.fans += P().ganhoCampanha(c, custa) * 1.7; c.art.buzz = Math.min(20, (c.art.buzz || 0) + 3); }); P().gasta(m.id, custa); IA.muda(eu.id, o.id, 6, `Campanha de ${m.nome} e ${d.nome}`); P().xpParceria(o.id); UZ.Media.post({ author: m.id, text: `Eu e ${d.nome}. Vem aí.`, kind: 'divulgacao' }); return { ok: true, bom: true, msg: `${m.nome} e ${d.nome} ganharam público juntos.` }; }
      if (id === 'evento') {
        if (!U.chance(IA.topa(o))) return nao(); P().tx(-custa, 'eventos', `Evento com ${o.nome}`);
        const r = U.clamp(U.gauss(1.12 + P().hab('marketing') / 500 + Math.min(0.2, UZ.Chars.artistInf(meu()) / 400), 0.34), 0.2, 2.1), v = Math.round(custa * r); P().tx(v, 'eventos', `Bilheteria com ${o.nome}`); const m = meu(); m.art.buzz = Math.min(20, (m.art.buzz || 0) + 3); m.art.fans += custa * r * 0.05 * UZ.Attr.fanSat(m.art.fans, true);
        IA.muda(eu.id, o.id, r > 0.8 ? 7 : 1, 'Evento conjunto'); P().xpParceria(o.id); P().ganhaXp(Math.min(16, custa / 500)); UZ.Media.post({ author: 'page:' + eu.nome, text: r > 1 ? `Noite histórica com a ${o.nome}. Obrigado, São Paulo.` : `Noite com a ${o.nome}. Quem colou viu coisa boa.`, kind: 'show' });
        return { ok: true, bom: r > 1, msg: `Sua parte da bilheteria: ${U.money(v)}. ${r > 1 ? 'Deu lucro' : 'Não pagou o investimento'}, e o público conheceu ${m.nome}.` };
      }
      if (id === 'oferecer') { if (!U.chance(IA.topa(o, -0.05))) return nao(); const x = P().achaServico(o.id); if (!x) return nao('Você ainda não tem equipe ou câmera para oferecer.'); P().evento('pd_servico', { sv: x }, true); return { ok: true, bom: true, msg: `${o.nome} tem um trabalho para vocês.` }; }
      if (id === 'infra') { if (!U.chance(IA.topa(o, 0.1))) return nao(); P().tx(-custa, 'estrutura', `Estrutura compartilhada: ${o.nome}`); pd.acordos.push({ tipo: 'infra', org: o.id, ate: hoje() + 90 }); IA.muda(eu.id, o.id, 4, 'Estrutura compartilhada'); return { ok: true, bom: true, msg: 'Fechado: você pode tocar mais um projeto por 90 dias.' }; }
      if (id === 'comercial') { if (!U.chance(IA.topa(o))) return nao(); pd.acordos.push({ tipo: 'comercial', org: o.id, ate: hoje() + 120 }); IA.muda(eu.id, o.id, 5, 'Acordo comercial'); P().xpParceria(o.id); return { ok: true, bom: true, msg: 'Acordo fechado por 120 dias.' }; }
      if (id === 'alianca') { if (!U.chance(IA.topa(o, (T(o).leal - 0.5) * 0.4 - 0.1))) return nao(`${o.nome} prefere manter as coisas como estão.`); s.cena.al[par(eu.id, o.id)] = hoje() + 360; IA.muda(eu.id, o.id, 10, 'Aliança formada'); if (!pd.cont['al_' + o.id]) { pd.cont['al_' + o.id] = 1; P().ganhaXp(45); } UZ.Media.news('negocios', `${eu.nome} e ${o.nome} anunciam aliança`, 'As duas produtoras vão caminhar juntas por um ano.'); return { ok: true, bom: true, msg: 'Aliança de um ano formada.' }; }
      if (id === 'romper') { delete s.cena.al[par(eu.id, o.id)]; pd.acordos = pd.acordos.filter((x) => x.org !== o.id); IA.muda(eu.id, o.id, -30, 'Você rompeu relações'); IA.npcs().filter((x) => x.id !== o.id && IA.rel(x.id, o.id) > 40).forEach((x) => IA.muda(eu.id, x.id, -5, `Rompimento com a ${o.nome}`)); UZ.Media.news('treta', `${eu.nome} rompe com a ${o.nome}`, 'A parceria acabou sem explicação oficial.'); return { ok: true, bom: true, msg: 'Relações rompidas.' }; }
      if (id === 'passe') {
        const c = s.chars[arg], v = IA.passe(c, o); if (!U.chance(IA.topa(o, 0.1 - T(o).leal * 0.15))) { IA.muda(eu.id, o.id, -3, `Interesse em ${c.nome}`); return nao(`${o.nome} não quer liberar ${c.nome}.`); }
        const t = P().proposta(c), i = P().interesse(c, t), n = i.u >= 0 ? t : P().contra(c, t); if (!n || !P().pode(v + n.adv)) return nao(n ? `${c.nome} toparia, mas o caixa não cobre o passe e o adiantamento (${U.money(v + n.adv)}).` : `A produtora liberou, mas ${c.nome} não quer mudar.`);
        P().tx(-v, 'adiantamentos', `Passe de ${c.nome}`); o.pd.caixa += v; IA.larga(o, c, true); P().assina(c.id, n); IA.muda(eu.id, o.id, 3, `Transferência de ${c.nome}`); return { ok: true, bom: true, msg: `${c.nome} agora é seu artista. Passe de ${U.money(v)} e adiantamento de ${U.money(n.adv)}.` };
      }
      return { ok: false };
    },
    /** marca uma ofensa de o contra você, para poder cobrar retratação */
    ofende(o, v, por) { const eu = P().minha(); IA.muda(eu.id, o, v, por); const m = IA.mem(eu.id, o)[0]; if (m) m.ofensa = o; },
  };

  // lançamento de artista contratado conta para a casa dele
  UZ.bus.on('npcRelease', ({ c, song }) => {
    const o = c.art.labelId && S().orgs[c.art.labelId]; if (!o || !o.pd) return;
    o.pd.lanc.push(hoje());
    if (o.npc) IA.xp(o, U.clamp((song.q - 20) / 3, 3, 24)); else { const k = P().contrato(c.id); if (k) { k.ult = hoje(); P().sat(c.id, 3); } P().ganhaXp(U.clamp((song.q - 20) / 12, 1, 5)); }
  });

  UZ.ProdIA = IA;
})(typeof window !== 'undefined' ? window : globalThis);
