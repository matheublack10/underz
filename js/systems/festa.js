/* UNDERZ — FESTA EM CASA: você chama quem conhece e abre (ou não) a porta para quem não conhece. O teto é o tamanho da casa. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, S = () => UZ.S();
  const CABE = { h_familia: 10, h_republica: 16, h_kit_leste: 14, h_kit_centro: 18, h_apto_norte: 25, h_apto_sul: 30, h_studio_oeste: 36, h_varanda: 50, h_cob_aluguel: 80, h_casa_leste: 40, h_apto_compra: 32, h_sobrado: 65, h_loft: 90, h_alto: 110, h_cobertura: 150, h_mansao: 200 };
  const TIPO = {
    resenha: { nome: 'Resenha', diz: 'Som baixo e conversa longa', rel: 1.25, buzz: 0.4, barulho: 0.05, base: 40 },
    churrasco: { nome: 'Churrasco', diz: 'Todo mundo gosta de churrasco', rel: 1.1, buzz: 0.6, barulho: 0.12, base: 120 },
    cypher: { nome: 'Cypher na sala', diz: 'Microfone aberto e artista à vontade', rel: 1, buzz: 1.2, barulho: 0.22, base: 80, art: 1 },
    pancadao: { nome: 'Pancadão', diz: 'Caixa alta. O bairro inteiro vai saber', rel: 0.8, buzz: 2, barulho: 0.42, base: 200 },
  };
  const MESA = [{ nome: 'Cada um traz o seu', pp: 0, bom: -8 }, { nome: 'Básico', pp: 9, bom: 0 }, { nome: 'Caprichado', pp: 24, bom: 9 }, { nome: 'Open bar', pp: 48, bom: 17 }];

  const Festa = {
    TIPO, MESA,
    cabe(h) { h = h || UZ.Econ.home(); return CABE[h.id] || U.clamp(Math.round(h.ls * 4), 10, 200); },
    energia: 3,
    trava() { const s = S(), u = s.player.last.festa; return u != null && s.time.day - u < 6 ? `A casa ainda está se recuperando. Dá para fazer outra em ${6 - (s.time.day - u)} ${6 - (s.time.day - u) === 1 ? 'dia' : 'dias'}.` : s.player.energy < Festa.energia ? `Você precisa de ${Festa.energia} barras de energia.` : null; },
    convidaveis() { return UZ.Rel.contacts().filter((x) => x.c.role !== 'contato').sort((a, b) => b.lv - a.lv); },
    /** chance de a pessoa aparecer */
    vem(id) {
      const c = S().chars[id], lv = UZ.Rel.level(id); let x = lv < 0 ? 0.12 : [0.35, 0.55, 0.7, 0.82, 0.9, 0.96][Math.min(5, lv)];
      if (c.art) x += U.clamp((S().player.attrs.pop - UZ.Chars.artistPop(c)) / 90, -0.4, 0.1);
      return U.clamp(x, 0.03, 0.97);
    },
    conta(o) { const n = (o.gente || []).length + (o.abertos || 0); return { n, custo: Math.round(TIPO[o.tipo].base + n * MESA[o.mesa].pp) }; },
    dar(o) {
      const s = S(), p = s.player, a = p.attrs, T = TIPO[o.tipo], M = MESA[o.mesa], cabe = Festa.cabe(), t = Festa.trava();
      if (t) return { ok: false, msg: t };
      const { n, custo } = Festa.conta(o);
      if (!n) return { ok: false, msg: 'Chame alguém. Festa vazia não é festa.' };
      if (n > cabe) return { ok: false, msg: `Na sua casa cabem ${cabe} pessoas.` };
      if (custo && !UZ.Econ.canAfford(custo)) return { ok: false, msg: `Faltam ${U.money(custo - p.money)}.` };
      if (!UZ.Time.spend(Festa.energia, 'Festa em casa')) return { ok: false, msg: 'Sem energia.' };
      UZ.Econ.tx(-custo, 'lazer', 'Festa em casa'); p.last.festa = s.time.day; s.stats.festas = (s.stats.festas || 0) + 1;
      const veio = [], faltou = []; (o.gente || []).forEach((id) => (U.chance(Festa.vem(id)) ? veio : faltou).push(id));
      const deFora = Math.round((o.abertos || 0) * U.clamp(0.35 + a.pop / 90 + p.buzz / 120 + (M.bom > 0 ? 0.1 : 0), 0.25, 1)), tot = veio.length + deFora, cheio = tot / cabe;
      const inim = veio.filter((id) => UZ.Rel.level(id) < 0), arts = veio.filter((id) => s.chars[id].art);
      let nota = U.clamp(50 + M.bom + cheio * 26 + Math.min(12, veio.length * 1.4) + (T.art ? arts.length * 4 : 0) - inim.length * 9 + U.rf(-10, 10), 5, 100);
      const casaF = UZ.Econ.home().id === 'h_familia', notas = [];
      veio.forEach((id) => { if (UZ.Rel.level(id) >= 0) UZ.Rel.change(id, (0.18 + nota / 260) * T.rel, 'Festa na sua casa', { silent: true }); });
      if (inim.length) { const x = U.pick(inim); if (U.chance(0.55)) { nota -= 10; notas.push(`${UZ.Chars.name(x)} causou confusão.`); UZ.Rel.change(x, -0.5, 'Briga na festa', { hostile: true }); } else { UZ.Rel.change(x, 1.4, 'Fizeram as pazes na festa'); notas.push(`Você e ${UZ.Chars.name(x)} conversaram e baixaram a guarda.`); } }
      const novos = []; for (let i = 0; i < Math.min(3, Math.ceil(deFora / 18)); i++) if (U.chance(0.7)) { const c = UZ.Chars.makeStranger(U.chance(0.45) ? 'artista' : 'pessoa'); if (c && !UZ.Rel.get(c.id)) { UZ.Rel.ensure(c.id, 0.6); novos.push(c.id); } }
      if (casaF && (tot > 6 || T.barulho > 0.3)) UZ.Rel.contacts().filter((x) => x.c.role === 'familia').forEach((x) => { UZ.Rel.change(x.id, -0.15, 'Bagunça em casa', { silent: true }); });
      if (casaF && tot > 6) notas.push('A família achou gente demais dentro de casa.');
      if (U.chance(T.barulho * (0.5 + cheio))) { const multa = Math.round(120 + cabe * 6); UZ.Econ.tx(-multa, 'multa', 'Barulho na festa'); nota -= 6; notas.push(`O vizinho chamou a fiscalização: -${U.money(multa)}.`); }
      if (cheio < 0.25 && n > 8) notas.push('Muita gente furou.');
      nota = Math.round(U.clamp(nota, 5, 100)); const f = nota / 100;
      UZ.Attr.change('well', 1 + f * 5, 'Festa em casa'); UZ.Attr.change('buzz', T.buzz * f * (0.6 + tot / 40), 'Festa em casa'); UZ.Attr.change('pop', f * Math.min(1.1, tot / 110), 'Festa em casa'); UZ.Attr.change('fans', Math.round(deFora * f * 0.6), 'Festa em casa');
      if (T.art && arts.length) UZ.Attr.change('resp', Math.min(1.4, arts.length * 0.3) * f, 'Cypher em casa');
      UZ.Media.post({ author: veio.length ? U.pick(veio) : 'fan', text: nota >= 65 ? U.tpl(['Que festa foi essa na casa de {p}? Tô sem voz.', 'A casa de {p} ontem: história pra dez anos.', 'Se {p} chamar, vai. Só isso.'], { p: p.artName }) : U.tpl(['Fui na festa de {p}. Tinha gelo. Só gelo.', 'Festa de {p} acabou cedo, mas valeu o papo.'], { p: p.artName }), kind: 'vida' });
      UZ.Events.maybe('festa', { npc: veio.filter((id) => UZ.Rel.level(id) >= 0)[0] || null, tot, nota });
      return { ok: true, nota, tot, cabe, custo, veio, faltou, deFora, novos, notas, tit: nota >= 80 ? 'Noite histórica' : nota >= 60 ? 'Festa boa' : nota >= 40 ? 'Deu pro gasto' : 'Festa murcha' };
    },
  };
  UZ.Festa = Festa;
})(typeof window !== 'undefined' ? window : globalThis);
