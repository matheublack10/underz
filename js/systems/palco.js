/* UNDERZ — PALCO: tudo que se decide antes de subir. Repertório (suas músicas e músicas de outros artistas),
 * equipe (gente que você conhece, js/systems/equipe.js), o que a casa exige e o tamanho de show que cada casa espera. Serve para shows, open mic e eventos próprios.
 * Exagerar numa noite intimista pesa tanto quanto chegar sem nada num festival. Sem preparação (modo automático,
 * campanhas antigas) tudo funciona com um repertório padrão e a equipe da casa.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  // q = qualidade, g = tamanho do show (o que o público percebe como produção), rs = custo base; tudo por nível
  const EQUIPE = {
    som: { nome: 'Som', icon: 'sound', n: ['Mesa de som', 'Mesa e retorno de palco', 'Equipe de som completa'], q: [3, 5, 8], g: 1, rs: 120 },
    luz: { nome: 'Iluminação', icon: 'bolt', n: ['Luz básica', 'Luz com movimento', 'Equipe de luz e telão'], q: [2, 4, 6], g: 2, rs: 100 },
    piro: { nome: 'Pirotecnia', icon: 'flame', n: ['Fumaça e papel picado', 'Faíscas e jatos de fumaça', 'Equipe de pirotecnia'], q: [1, 3, 5], g: 3, rs: 240 },
    dj: { nome: 'DJ', icon: 'disco', n: ['DJ da quebrada', 'DJ de scratch', 'DJ de festival'], q: [2, 4, 6], g: 1, rs: 90 },
    apoio: { nome: 'Vocal de apoio', icon: 'mic', n: ['Dobra dos versos', 'Vocal de apoio profissional', 'Dupla de apoio fixa'], q: [2, 3, 5], g: 1, rs: 70 },
    backing: { nome: 'Backing vocals', icon: 'users', n: ['Uma voz de fundo', 'Trio de backing vocals', 'Coral com regente'], q: [1, 3, 5], g: 2, rs: 130 },
    banda: { nome: 'Banda', icon: 'music', n: ['Só bateria', 'Bateria, baixo e guitarra', 'Banda completa com sopros'], q: [2, 5, 8], g: 2, rs: 210 },
    danca: { nome: 'Dança', icon: 'festa', n: ['Dança solo', 'Trio com coreografia', 'Corpo de dança completo'], q: [2, 3, 5], g: 2, rs: 110 },
  };
  const NIVEL = [1, 3, 8], CASA = [0.5, 1, 1.9, 3.4, 6.5, 12];
  const MUSICAS = [2, 3, 5, 7, 9, 12];
  const PEDE = {
    simples: { nome: 'Show simples', diz: 'Gente perto do palco. Quer voz, verso e olho no olho.' },
    medio: { nome: 'Show redondo', diz: 'Som bom e alguma produção, sem virar circo.' },
    grande: { nome: 'Show extravagante', diz: 'Pagaram por espetáculo. Luz, fogo e gente no palco.' },
  };
  const PESO = [{ simples: 1 }, { simples: 5, medio: 3 }, { simples: 3, medio: 4, grande: 2 }, { simples: 2, medio: 4, grande: 3 }, { simples: 1, medio: 3, grande: 5 }, { simples: 1, medio: 2, grande: 6 }];

  // serviços de evento próprio: montagem + custo por pessoa, venda por pessoa, conforto
  const SERVICOS = {
    bar: { nome: 'Bar', icon: 'bar', diz: 'Vende bem em qualquer noite', monta: 350, custo: 5, vende: 11, conf: 2 },
    lanches: { nome: 'Lanches', icon: 'loja', diz: 'Segura o público até o fim', monta: 220, custo: 4, vende: 7.5, conf: 2 },
    quiosque: { nome: 'Quiosque de produtos', icon: 'shirt', diz: 'Rende mais com artistas fortes', monta: 260, custo: 2, vende: 4, conf: 1 },
    armarios: { nome: 'Armários', icon: 'cadeado', diz: 'Lucro baixo, público tranquilo', monta: 160, custo: 0.5, vende: 2.5, conf: 3 },
  };

  // funções que cada tipo de noite costuma pedir, quantas por porte e o nível de cada porte
  const EXIGE = {
    simples: { l: ['som', 'dj', 'apoio'], n: [0, 1, 1, 2, 2, 2] },
    medio: { l: ['som', 'dj', 'luz', 'banda', 'backing', 'danca'], n: [0, 1, 2, 2, 3, 3] },
    grande: { l: ['luz', 'danca', 'som', 'banda', 'piro', 'dj', 'backing'], n: [0, 2, 3, 4, 4, 5] },
  }, NIVEL_CASA = [0, 1, 1, 2, 2, 3];

  const semente = (t) => { let x = 7; for (const c of String(t)) x = (x * 31 + c.charCodeAt(0)) % 100003; return x; };

  const Palco = {
    EQUIPE, PEDE, SERVICOS, MUSICAS,
    /** o convite e o compromisso do mesmo show dão a mesma resposta */
    chave(entry) { const d = entry.data || {}; return d.poi && d.date != null ? d.poi + ':' + d.date : entry.id + ':' + entry.day; },
    /** o que a casa espera hoje. Não usa o sorteio do jogo: a mesma data dá sempre a mesma resposta */
    pede(entry) {
      const d = entry.data || {}, w = PESO[d.tier || 0], tot = U.sum(Object.values(w), (x) => x);
      let r = semente(Palco.chave(entry)) % tot;
      for (const k in w) { r -= w[k]; if (r < 0) return k; }
      return 'medio';
    },
    faixa(k, tier) { const t = tier || 0; return k === 'simples' ? [0, 2 + t] : k === 'medio' ? [3 + t, 7 + t * 2] : [7 + t * 2, 60]; },
    /** funções e níveis que o show exige: [{ f, n }]. Sempre cabe no tamanho que o público espera */
    exige(entry) {
      const t = (entry.data || {}).tier || 0, k = Palco.pede(entry), E = EXIGE[k], hi = Palco.faixa(k, t)[1], out = [];
      let cabe = hi;
      E.l.map((f) => [f, UZ.Equipe.mistura(Palco.chave(entry) + f)]).sort((a, b) => a[1] - b[1]).forEach(([f]) => {
        const n = Math.min(3, NIVEL_CASA[t] + (k === 'grande' && t >= 2 && !out.length ? 1 : 0)), g = EQUIPE[f].g * n;
        if (out.length < E.n[t] && g <= cabe) { out.push({ f, n }); cabe -= g; }
      });
      return out;
    },
    /** quem está na função: id de uma pessoa (ou número, em eventos marcados antes) vira nível */
    nivel(v) { if (typeof v !== 'string') return v || 0; const c = UZ.S().chars[v]; return c && c.palco ? c.palco.n : 0; },
    tamanho(eq) { return U.sum(Object.keys(eq || {}).filter((k) => eq[k]), (k) => EQUIPE[k].g * Palco.nivel(eq[k])); },
    preco(k, v, tier) { const lv = Palco.nivel(v); return lv ? Math.round(EQUIPE[k].rs * NIVEL[lv - 1] * CASA[tier || 0] / 10) * 10 : 0; },
    custo(eq, tier) { return U.sum(Object.keys(eq || {}), (k) => Palco.preco(k, eq[k], tier)); },
    /** nomes de quem sobe ou trabalha com você */
    nomes(eq) { return Object.keys(eq || {}).filter((k) => eq[k]).map((k) => (typeof eq[k] === 'string' ? `${UZ.Chars.name(eq[k])} (${EQUIPE[k].nome.toLowerCase().replace('dj', 'DJ')})` : EQUIPE[k].n[eq[k] - 1])); },
    qualidade(eq) { return U.sum(Object.keys(eq || {}).filter((k) => Palco.nivel(eq[k])), (k) => EQUIPE[k].q[Palco.nivel(eq[k]) - 1]); },

    /** músicas de outros artistas que o público canta junto */
    covers(n = 14) { return Object.values(UZ.S().songs).filter((s) => s.a !== 'player' && !(s.f || []).includes('player')).sort((a, b) => b.w - a.w).slice(0, n); },
    minhas() { return UZ.Music.playerSongs().slice().sort((a, b) => b.w - a.w || b.q - a.q); },
    quantas(tier) { return MUSICAS[tier || 0]; },
    /** repertório pronto: as suas primeiro, completa com as de fora, a mais forte por último */
    padrao(tier) {
      const n = Palco.quantas(tier), l = Palco.minhas().slice(0, n).concat(Palco.covers(n)).slice(0, n);
      return l.map((s) => s.id).reverse();
    },
    limpa(set) { return (set || []).filter((id) => UZ.S().songs[id]); },

    /** quanto a preparação muda a nota: {mod, casa: 'certo'|'exagero'|'pouco', notas: [[texto, bom]], autoral 0..1} */
    avalia(entry, prep) {
      const S = UZ.S(), tier = entry.data.tier || 0, songs = Palco.limpa(prep.set).map((id) => S.songs[id]), notas = [];
      const meus = songs.filter((s) => s.a === 'player'), autoral = songs.length ? meus.length / songs.length : 0;
      let mod = U.clamp(Palco.qualidade(prep.eq) * 0.42, 0, 13);
      const t = Palco.tamanho(prep.eq), [lo, hi] = Palco.faixa(Palco.pede(entry), tier);
      let casa = 'certo';
      if (t > hi) { casa = 'exagero'; mod -= Math.min(20, 3 + (t - hi) * 1.7); notas.push(['O público achou exagerado pra essa casa', false]); }
      else if (t < lo) { casa = 'pouco'; mod -= Math.min(15, 1 + (lo - t) * 1.3); notas.push(['Esperavam mais produção', false]); }
      else { mod += 5; notas.push(['A produção caiu no tamanho certo', true]); }
      const ex = Palco.exige(entry), falta1 = ex.filter((x) => Palco.nivel((prep.eq || {})[x.f]) < x.n);
      falta1.forEach((x) => { const tem = Palco.nivel((prep.eq || {})[x.f]); mod -= tem ? 1.5 * (x.n - tem) : 4; });
      if (falta1.length) notas.push([`A casa pedia ${falta1.map((x) => `${EQUIPE[x.f].nome} nível ${x.n}`).join(' e ')}`, false]);
      else if (ex.length) { mod += 3; notas.push(['Você levou a equipe que a casa pediu', true]); }
      if (meus.length) { const q = U.sum(meus, (s) => s.q) / meus.length; mod += U.clamp((q - 48) / 9, -4, 5) * autoral; }
      if (songs.length > 1) {
        const forte = songs.slice().sort((a, b) => b.w - a.w)[0];
        if (songs[songs.length - 1] === forte) { mod += 3; notas.push([`Fechou com "${forte.t}", a mais forte`, true]); }
      }
      const falta = Palco.quantas(tier) - songs.length;
      if (falta > 0) { mod -= falta * 3; notas.push(['O show acabou antes da hora', false]); }
      const antes = S.player.lastSet || [];
      if (songs.length > 2 && songs.length === antes.length && songs.every((s) => antes.includes(s.id))) { mod -= 3; notas.push(['Mesmo repertório do último show', false]); }
      return { mod: U.clamp(mod, -24, 20), casa, notas, autoral, meus, songs };
    },
    /** depois do show: covers trazem público, autorais trazem streams e respeito */
    efeitos(av, reac, crowd, tier) {
      const S = UZ.S(), p = S.player, f = { explodiu: 1, curtiu: 0.55, morno: 0.15, vaiou: 0 }[reac], out = [];
      p.lastSet = av.songs.map((s) => s.id);
      let views = 0;
      if (av.meus.length) {
        av.meus.forEach((s) => {
          const n = Math.round(crowd * U.rf(2.5, 5.5) * f * (0.6 + s.q / 120) * (1 + tier * 0.25));
          s.tot += n; s.w += n; s.d7[((S.time.day % 7) + 7) % 7] += n; views += n;
          s.pk *= 1 + 0.12 * f; s.shows = (s.shows || 0) + 1;
        });
        if (f) { UZ.Attr.change('resp', av.autoral * f * (0.7 + tier * 0.2) * Math.max(0.15, 1 - p.attrs.resp / 90), 'Repertório autoral'); }
        if (views > 20) out.push(`Suas músicas ganharam ${U.num(views)} plays.`);
        if (reac === 'explodiu' && U.chance(0.12 + tier * 0.03)) { const s = U.pick(av.meus); if (!s.vir) { UZ.Music.goViral(s, S.time.day, S.time.day - s.r > 90); out.push(`O vídeo de "${s.t}" ao vivo começou a rodar.`); } }
      }
      const cov = av.songs.length - av.meus.length;
      if (cov) {
        const parte = cov / av.songs.length;
        UZ.Attr.change('fans', Math.round(crowd * parte * (0.012 + 0.035 * f)), 'Todo mundo cantou junto');
        UZ.Attr.change('buzz', parte * (0.4 + f * 1.8), 'Músicas conhecidas');
        out.push('As músicas conhecidas puxaram o coro.');
        av.songs.filter((s) => s.a !== 'player' && UZ.Rel.get(s.a)).slice(0, 2).forEach((s) => UZ.Rel.change(s.a, f > 0.5 ? 0.12 : -0.05, `Você cantou "${s.t}"`, { silent: true }));
      }
      return out;
    },
  };
  UZ.Palco = Palco;
})(typeof window !== 'undefined' ? window : globalThis);
