/* UNDERZ — ENCONTRO: chamar alguém pra sair. Só regra, sem tela (tela: js/ui/encontro.js; textos: js/data/encontros.js).
 * 1) os corações decidem se a pessoa aceita; 2) três momentos com três escolhas; 3) beijo, tudo igual ou a relação cai. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, D = () => UZ.DATA.encontros, RC = () => UZ.CFG.REL;
  const cheia = (t, c) => t.replace(/\{n\}/g, c.nome);

  /** jeito da pessoa: chave -> 1 (adora), 0 (tanto faz), -1 (não gosta) */
  function gosto(id, k) {
    if (k === 'sim') return 1; if (k === 'meio') return 0; if (k === 'nao') return -1;
    const c = UZ.Chars.get(id), t = c.traits || {}, v = c.values, em = (...l) => l.includes(v);
    if (k === 'humor') return t.humor > 0.6 ? 1 : t.humor < 0.33 ? -1 : 0;
    if (k === 'sincero') return t.temper > 0.7 ? -1 : t.loyalty > 0.5 ? 1 : 0;
    if (k === 'ousado') { const r = UZ.Rel.get(id) || {}, a = UZ.Rel.attraction(id); return r.dating || a >= 0.55 ? 1 : a < 0.38 ? -1 : 0; }
    if (k === 'arte') return em('arte', 'consciente') ? 1 : 0;
    if (k === 'rua') return em('rua', 'consciente') ? 1 : em('comercial') ? -1 : 0;
    if (k === 'luxo') return em('comercial') ? 1 : em('rua', 'consciente') ? -1 : 0;
    if (k === 'festa') return em('festa') || t.humor > 0.6 ? 1 : 0;
    return 0;
  }

  const Enc = {
    gosto,
    custo() { return Math.round(60 + UZ.S().player.attrs.life * 4); },
    /** chance (0 a 1) de aceitar: vem dos corações */
    chance(id) { const r = UZ.Rel.get(id) || {}; return Math.min(1, RC().encAceita[U.clamp(UZ.Rel.level(id), 0, 5)] + (r.dating ? 0.1 : 0)); },
    foraHoje(id) { const r = UZ.Rel.get(id); return !!(r && r.flags && r.flags.fora === UZ.S().time.day); },
    /** por que não dá pra chamar agora (null = dá) */
    motivo(id) {
      const lv = UZ.Rel.level(id), en = UZ.CFG.ENERGY.cost.encontro, c = UZ.Chars.get(id);
      if (!UZ.Rel.isRomantic(id)) return `Com ${c.nome} é só amizade`;
      if (lv < 1) return `Precisa de 1 coração (tem ${Math.max(0, lv)})`;
      if (UZ.Rel.seenToday(id)) return 'Vocês já se viram hoje';
      if (Enc.foraHoje(id)) return `${c.nome} já disse que hoje não dá`;
      if (!UZ.Econ.canAfford(Enc.custo())) return `Sem grana para o encontro (${U.money(Enc.custo())})`;
      if (!UZ.Time.hasEnergy(en)) return `Precisa de ${en} de energia (tem ${UZ.S().player.energy})`;
      return null;
    },
    /** o que dá pra perceber da pessoa: é isso que decide as respostas que dependem dela */
    jeito(id) {
      const c = UZ.Chars.get(id), l = [];
      l.push({ arte: 'Vive de arte', consciente: 'Valoriza a quebrada e a arte', rua: 'Raiz da rua, foge de ostentação', comercial: 'Gosta de luxo', festa: 'Ama uma bagunça' }[c.values]);
      const p = (k, bom, ruim) => { const g = gosto(id, k); if (g) l.push(g > 0 ? bom : ruim); };
      p('humor', 'Ri de tudo', 'Leva tudo a sério'); p('sincero', 'Prefere a verdade', 'Pavio curto'); p('ousado', 'Tá na sua', 'Vai com calma');
      return l.filter(Boolean);
    },
    /** três lugares para propor, evitando os últimos */
    lugares() {
      const f = UZ.S().flags, rec = f.encLugar || [], l = D().lugares;
      return U.shuffle(l.filter((x) => !rec.includes(x.id))).slice(0, 3);
    },
    /** faz o convite. Recusa não custa nada; aceitou, o encontro começa e é cobrado. */
    convidar(id, lugar) {
      const S = UZ.S(), c = UZ.Chars.get(id), r = UZ.Rel.get(id), m = Enc.motivo(id);
      if (m) return { erro: m };
      UZ.Media.zap(id, lugar.convite, true);
      r.flags = r.flags || {};
      if (!U.chance(Enc.chance(id))) {
        r.flags.fora = S.time.day;
        const fala = U.pick(D().nao[U.clamp(UZ.Rel.level(id), 1, 3)]);
        UZ.Media.zap(id, fala, false);
        return { sim: false, fala };
      }
      const fala = U.pick(r.dating ? D().simNamoro : D().sim);
      UZ.Media.zap(id, fala, false);
      UZ.Time.spend(UZ.CFG.ENERGY.cost.encontro, 'Encontro');
      UZ.Econ.tx(-Enc.custo(), 'lazer', 'Encontro com ' + c.nome);
      UZ.Rel.markSeen(id);
      S.flags.encLugar = [lugar.id].concat(S.flags.encLugar || []).slice(0, 4);
      return { sim: true, fala, enc: Enc.montar(id, lugar) };
    },
    /** sorteia os três momentos, sem repetir os mais recentes */
    montar(id, lugar) {
      const S = UZ.S(), rec = (S.flags.encRec = S.flags.encRec || []), r = UZ.Rel.get(id);
      const tira = (l) => { const n = l.filter((m) => !rec.includes(m.nar.slice(0, 28))), m = U.pick(n.length ? n : l); rec.unshift(m.nar.slice(0, 28)); return m; };
      const meio = U.chance(0.45) ? lugar.meio : D().conversas;
      const ms = [tira(lugar.chegada), tira(meio), tira(r.dating ? D().finaisNamoro : D().finais)];
      rec.splice(9);
      const c = UZ.Chars.get(id);
      return { id, lugar, notas: [], leu: 0, momentos: ms.map((m) => ({ nar: cheia(m.nar, c), fala: cheia(m.fala, c), ops: U.shuffle(m.ops.map((o) => ({ t: cheia(o.t, c), k: o.k, r: o.r }))) })) };
    },
    /** responde o momento atual: { v: 1 | 0 | -1, texto } */
    responder(enc, i) {
      const o = enc.momentos[enc.notas.length].ops[i], v = gosto(enc.id, o.k);
      enc.notas.push(v);
      if (v > 0 && o.k !== 'sim') enc.leu++; // acertou lendo o jeito da pessoa
      return { v, texto: cheia(o.r[v] || o.r[0] || o.r[1], UZ.Chars.get(enc.id)) };
    },
    /** fecha a conta: três certas = beijo; quase tudo errado = relação cai; o resto fica como está */
    fechar(enc) {
      const S = UZ.S(), id = enc.id, c = UZ.Chars.get(id), r = UZ.Rel.get(id), soma = U.sum(enc.notas), namoro = !!r.dating;
      const tipo = soma === 3 ? 'beijo' : soma <= -2 ? 'ruim' : 'morno', de = r.aff;
      const par = UZ.Rel.partner(), out = { tipo, de, namoro, clima: false, flagra: null };
      if (tipo === 'beijo') {
        if (!namoro) { r.flags.clima = (r.flags.clima || 0) + 1; out.clima = true; }
        UZ.Rel.change(id, RC().dateGain * (1 + enc.leu * 0.15), 'Beijo no encontro');
        UZ.Attr.change('well', U.rf(5, 8), 'Encontro com beijo');
      } else if (tipo === 'ruim') {
        UZ.Rel.change(id, -RC().dateLoss, 'Encontro que deu errado');
        UZ.Attr.change('well', -3, 'Encontro que deu errado');
      } else { UZ.Rel.touch(id); UZ.Attr.change('well', 2, 'Encontro'); }
      out.para = r.aff; out.acabou = namoro && !r.dating;
      out.texto = cheia(U.pick(D().fim[tipo === 'beijo' && namoro ? 'beijoNamoro' : tipo]), c);
      // sair com outra pessoa estando em um relacionamento tem consequências
      if (par && par.id !== id && U.chance(0.35)) {
        UZ.Rel.change(par.id, -2.5, 'Descobriu um encontro escondido', { hostile: true });
        UZ.Attr.change('well', -8, 'Traição descoberta');
        UZ.Attr.change('resp', -2, 'Fofoca de traição');
        UZ.Media.post({ author: 'fofoca', text: `Babado: ${S.player.artName} foi visto(a) num encontro com outra pessoa. ${par.c.nome} já deu unfollow.`, tags: ['polemica'] });
        out.flagra = `${par.c.nome} descobriu esse encontro e não perdoou.`;
      }
      return out;
    },
    /** encontro resolvido sem tela (simulador): escolhe bem na maioria das vezes */
    auto(id) {
      const a = Enc.convidar(id, Enc.lugares()[0]);
      if (!a.sim) return a;
      a.enc.momentos.forEach((m) => { const b = m.ops.findIndex((o) => gosto(id, o.k) > 0); Enc.responder(a.enc, U.chance(0.6) ? b : U.ri(0, 2)); });
      return Enc.fechar(a.enc);
    },
  };
  UZ.Encontro = Enc;
})(typeof window !== 'undefined' ? window : globalThis);
