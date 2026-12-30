/* UNDERZ — EQUIPE DO SHOW: quem trabalha com você é gente que você conhece. Cada pessoa tem uma função e um nível (1 a 3)
 * em c.palco = { f: função, n: nível }. Conhece-se gente nos rolês (a ficha mostra quem vai estar lá), nos bastidores dos
 * seus shows e circulando. O que cada função faz no palco está em js/systems/palco.js (EQUIPE). */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  // como a função aparece no Zap: [m, f, n]
  const NOME = {
    som: ['técnico de som', 'técnica de som', 'técnico(a) de som'], luz: ['iluminador', 'iluminadora', 'iluminador(a)'], piro: ['pirotécnico', 'pirotécnica', 'pirotécnico(a)'],
    dj: ['DJ', 'DJ', 'DJ'], apoio: ['vocal de apoio', 'vocal de apoio', 'vocal de apoio'], backing: ['backing vocal', 'backing vocal', 'backing vocal'],
    banda: ['músico de banda', 'musicista de banda', 'musicista de banda'], danca: ['dançarino', 'dançarina', 'dançarino(a)'],
  };
  const FUNCOES = Object.keys(NOME), LOTE = [1, 1, 1, 2, 2, 2, 3, 3];
  const NO_ROLE = { openmic: [1, () => [1]], encontro: [2, () => [1, 1, 2]], festa: [1, () => [1, 1, 2]], show: [2, (t) => (t >= 3 ? [2, 2, 3] : [1, 2])], festival: [3, () => [2, 3]] };
  const NA_CASA = [[1], [1, 1, 2], [1, 2, 2], [2, 2, 3], [2, 3], [2, 3, 3]];
  const mistura = (t) => { let x = 2166136261; for (const c of String(t)) x = Math.imul(x ^ c.charCodeAt(0), 16777619); x ^= x >>> 13; x = Math.imul(x, 1540483477); return (x ^ (x >>> 15)) >>> 0; };

  const Equipe = {
    NOME, FUNCOES, mistura,
    funcao: (c) => (c && c.palco ? NOME[c.palco.f][{ m: 0, f: 1 }[c.g] ?? 2] : ''),
    /** "técnica de som, nível 2"; quem não é de palco devolve vazio */
    papel(c) {
      if (!c || !c.palco) return '';
      const f = Equipe.funcao(c), s = c.sub && c.role !== 'pro' && c.sub !== f && !/^dançarina|^DJ/.test(c.sub) ? c.sub + ', ' : '';
      return `${s}${f}, nível ${c.palco.n}`;
    },
    /** só quem é de palco ganha função; o resto da cidade é só gente. Dos que dançam ou tocam por gosto, só parte trabalha com show */
    batiza(c) {
      if (c.palco) return c;
      if (c.pro && c.pro.role === 'dj') c.palco = { f: 'dj', n: c.pro.skill >= 75 ? 3 : c.pro.skill >= 50 ? 2 : 1 };
      else if (c.sub === 'dançarina(o)' && mistura(c.id + 'd') % 5 < 2) c.palco = { f: 'danca', n: 1 + (mistura(c.id) % 2) };
      else if (c.sub === 'DJ iniciante' && mistura(c.id + 'd') % 5 < 1) c.palco = { f: 'dj', n: 1 };
      else if (c.battleFriend) c.palco = { f: 'apoio', n: 1 };
      return c;
    },
    nova(f, n) {
      const per = UZ.Chars.randPerson(), i = { m: 0, f: 1 }[per.g] ?? 2;
      return UZ.Chars.make({ nome: per.first + ' ' + per.sur, g: per.g, role: 'contato', sub: NOME[f][i], palco: { f, n } });
    },
    /** cria a turma de palco da cidade. Campanhas antigas passam por aqui na primeira consulta */
    garante() {
      const S = UZ.S();
      if (!S || !S.player || S.flags.equipePalco) return;
      S.flags.equipePalco = true;
      Object.values(S.chars).forEach(Equipe.batiza);
      FUNCOES.forEach((f) => LOTE.forEach((n) => Equipe.nova(f, n)));
      // quem já fazia show chega conhecendo parte de quem trabalhou com ele(a)
      const sh = S.stats.shows || 0;
      if (sh) ['som', 'dj', 'luz', 'apoio'].slice(0, Math.min(4, Math.ceil(sh / 6))).forEach((f) => { const c = U.pick(Equipe.fora((x) => x.palco.f === f && x.palco.n === (sh > 25 ? 2 : 1))); if (c) UZ.Rel.ensure(c.id, 0.6, { silent: true }); });
    },
    /** gente de palco que você ainda não conhece */
    fora(ok) { return Object.values(UZ.S().chars).filter((c) => c.palco && c.role !== 'amigo' && !UZ.Rel.get(c.id) && (!ok || ok(c))); },
    /** quem você pode chamar para a função: contatos sem treta, do melhor para o iniciante */
    conhecidos(f) {
      Equipe.garante();
      return UZ.Rel.contacts().filter((x) => x.c.palco && (!f || x.c.palco.f === f) && x.lv >= 0).sort((a, b) => b.c.palco.n - a.c.palco.n || b.r.aff - a.r.aff).map((x) => x.c);
    },
    melhor(f) { const l = Equipe.conhecidos(f); return l.length ? l[0].palco.n : 0; },
    apresenta(c, onde) {
      if (UZ.Rel.get(c.id)) return '';
      UZ.Rel.ensure(c.id, 0.6);
      return `${onde || 'Você conheceu'} ${c.nome} (${Equipe.papel(c)}).`;
    },
    /** alguém de palco para conhecer agora. Funções sem ninguém na sua agenda aparecem mais */
    alguem(niveis) {
      Equipe.garante();
      const n = U.pick(niveis), tem = new Set(Equipe.conhecidos().map((c) => c.palco.f));
      const l = Equipe.fora((c) => c.palco.n === n);
      return l.length ? U.pickW(l, (c) => (tem.has(c.palco.f) ? 1 : 2.5)) : Equipe.nova(U.pick(FUNCOES), n);
    },
    /** níveis que cruzam com você circulando por aí */
    porAi() { const p = UZ.S().player.attrs.pop; return p >= 45 ? [1, 2, 2, 3] : p >= 20 ? [1, 1, 2] : [1, 1, 1, 2]; },

    /** quem da equipe técnica vai estar no rolê: fica marcado no evento, sem gastar sorteio do jogo */
    noRole(ev) {
      const R = NO_ROLE[ev.kind];
      if (!R || ev.own) return [];
      if (!ev.eqp) {
        Equipe.garante();
        const ns = R[1]((UZ.World.poi(ev.poi) || {}).tier || 0), ja = []; let l = Equipe.fora();
        for (let i = 0; i < R[0]; i++) {
          const x = mistura(ev.id + ':' + ev.day + ':' + i), n = ns[x % ns.length], op = l.filter((c) => c.palco.n === n && !ja.some((id) => UZ.S().chars[id].palco.f === c.palco.f));
          if (op.length) ja.push(op[(x >>> 7) % op.length].id);
        }
        ev.eqp = ja;
      }
      return ev.eqp.map((id) => UZ.S().chars[id]).filter(Boolean);
    },
    /** você foi ao rolê: troca contato com quem estava trabalhando */
    foiNoRole(ev) {
      return Equipe.noRole(ev).map((c) => {
        if (UZ.Rel.get(c.id)) { UZ.Rel.change(c.id, 0.25, 'Encontrou no rolê', { silent: true }); return ''; }
        return U.chance(0.85) ? Equipe.apresenta(c, 'Você trocou contato com') : '';
      }).filter(Boolean);
    },
    /** depois do show: quem trabalhou se aproxima e a equipe da casa pode virar contato */
    depois(eq, tier, reac, so) {
      Object.values(eq || {}).forEach((id) => { if (typeof id === 'string' && UZ.Rel.get(id)) UZ.Rel.change(id, reac === 'vaiou' ? 0.05 : 0.3, 'Trabalhou no seu show', { silent: true }); });
      return !so && U.chance(tier ? 0.6 : 0.4) ? Equipe.apresenta(Equipe.alguem(NA_CASA[tier || 0]), 'Nos bastidores você conheceu') : '';
    },
  };
  UZ.Equipe = Equipe;
})(typeof window !== 'undefined' ? window : globalThis);
