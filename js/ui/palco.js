/* UNDERZ — PREPARAR O SHOW: repertório + equipe antes de subir. Também monta o seletor de equipe do evento próprio (PalcoUI.equipe). */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S(), P = UZ.Palco;

  const PalcoUI = {
    /** linhas de equipe. eq = {som: nível}; ks = quais cargos; tier = porte; mudou() */
    equipe(eq, ks, tier, mudou) {
      return ks.map((k) => {
        const E = P.EQUIPE[k], desc = h('small'), preco = h('span.pal-preco.mono');
        const bts = [0, 1, 2, 3].map((n) => h('button', { type: 'button', 'aria-label': n ? `${E.n[n - 1]}, ${U.money(P.preco(k, n, tier))}` : `Sem ${E.nome.toLowerCase()}`, onclick: () => { eq[k] = n; pinta(); mudou(); } }, n ? Array.from({ length: n }, () => h('i')) : 'Sem'));
        const pinta = () => {
          const n = eq[k] || 0;
          desc.textContent = n ? E.n[n - 1] : 'Ninguém'; preco.textContent = n ? U.money(P.preco(k, n, tier)) : '';
          bts.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', String(i === n)); });
        };
        pinta();
        return h('div.pal-cargo', icon(E.icon), h('div.grow', h('b', E.nome), desc), preco, h('div.pal-niveis', { role: 'group', 'aria-label': E.nome }, bts));
      });
    },

    /** o: { titulo, entry (com data.tier), crowd, fee, cargos (quais cargos da equipe; sem isso, todos), soMusica (equipe já escolhida, caso do evento próprio) }. vai(prep) sobe no palco */
    preparar(o, vai) {
      const tier = o.entry.data.tier || 0, n = P.quantas(tier), pede = P.pede(o.entry), [lo, hi] = P.faixa(pede, tier);
      const prep = { set: P.padrao(tier), eq: {} };
      const cargos = o.cargos || Object.keys(P.EQUIPE); const so = o.soMusica; let viu = !!so; // a equipe sempre passa pela tela antes de subir
      const TOPO = Math.max(24, hi > 30 ? lo + 16 : hi + 8);
      UI.vaiAba('palco', 'musicas');
      const panel = UI.open({
        title: o.titulo, cls: 'palco-ov', static: true,
        meta: () => [h('span', `~${U.num(o.crowd)} pessoas`), o.fee ? h('span.pal-cache', `cachê ${U.money(o.fee)}`) : null],
        render(el) {
          const zona = h('div.pal-regua'), marca = h('b'), total = h('div.pal-total'), conta = h('span.mono');
          const rotulo = () => ir.replaceChildren(icon(viu ? 'mic' : 'users'), viu ? 'Subir no palco' : 'Escolher a equipe');
          const ir = h('button.btn.red.big', { onclick: () => {
            if (!viu && prep.set.length) return el.querySelectorAll('.sub-aba')[1].click();
            const custo = P.custo(prep.eq, tier);
            if (!prep.set.length) return UI.toast('Escolha pelo menos uma música.', 'bad');
            if (custo > S().player.money + (o.fee || 0)) return UI.toast('A equipe custa mais do que você consegue pagar hoje.', 'bad');
            UI.close(panel); vai(prep);
          } });
          const resumo = () => {
            const t = P.tamanho(prep.eq), c = P.custo(prep.eq, tier), falta = n - prep.set.length;
            if (!so) {
              marca.style.setProperty('--v', U.clamp(t / TOPO, 0, 1));
              zona.dataset.st = t > hi ? 'alto' : t < lo ? 'baixo' : 'certo';
              zona.setAttribute('aria-label', t > hi ? 'Produção exagerada para o público' : t < lo ? 'Produção abaixo do esperado' : 'Produção no tamanho certo');
            }
            total.replaceChildren(...(so ? [] : [h('span', 'Equipe'), h('b.mono', c ? '-' + U.money(c) : 'R$ 0')]));
            conta.textContent = `${prep.set.length} de ${n}`;
            conta.classList.toggle('bad', falta > 0);
          };
          const lista = (songs, meu) => songs.map((s) => {
            const num = h('span.pal-n.mono');
            const b = h('button.pal-som', { type: 'button', onclick: () => {
              const i = prep.set.indexOf(s.id);
              if (i >= 0) prep.set.splice(i, 1); else if (prep.set.length >= n) return UI.toast(`Esse show tem espaço para ${n} músicas. Tire uma antes.`, 'bad'); else prep.set.push(s.id);
              pintaSons(); resumo();
            } }, num, h('span.grow', h('b', s.t), h('small', meu ? `${U.num(s.w)} plays na semana` : UZ.Chars.name(s.a))), meu ? h('span.mono', 'Q ' + Math.round(s.q)) : h('span.mono', U.num(s.w)));
            b._id = s.id; b._n = num; return b;
          });
          const meus = lista(P.minhas(), true), covers = lista(P.covers(), false);
          const pintaSons = () => meus.concat(covers).forEach((b) => { const i = prep.set.indexOf(b._id); b.classList.toggle('on', i >= 0); b.classList.toggle('fecha', i >= 0 && i === n - 1); b._n.textContent = i >= 0 ? i + 1 : ''; b.setAttribute('aria-pressed', String(i >= 0)); });
          const musicas = () => { pintaSons(); return [
            h('div.pal-regra', h('p', `Toque na ordem do show. A última música fecha a noite.`), conta, h('button.btn.sm.ghost', { onclick: () => { prep.set = []; pintaSons(); resumo(); } }, 'Limpar')),
            h('div.pal-duas',
              h('section', h('h3', 'Suas músicas'), h('p.pal-diz', 'Rendem plays e respeito'), meus.length ? UI.paginas('pal-meus', meus, { cls: 'pal-lista' }) : h('p.pal-vazio', 'Você ainda não lançou nada. Cante as de fora por enquanto.')),
              h('section', h('h3', 'Músicas não autorais'), h('p.pal-diz', 'O público canta junto: mais seguidores e hype'), UI.paginas('pal-covers', covers, { cls: 'pal-lista' })))]; };
          const equipe = () => { viu = true; rotulo(); return [UI.paginas('pal-equipe', PalcoUI.equipe(prep.eq, cargos, tier, resumo), { cls: 'pal-equipe' })]; };
          rotulo();
          if (!so) {
            zona.append(h('i'), marca); zona.setAttribute('role', 'img');
            zona.style.setProperty('--de', lo / TOPO); zona.style.setProperty('--ate', Math.min(1, hi / TOPO));
            el.append(h('header.pal-casa', h('div', h('span', 'O público quer'), h('h3', P.PEDE[pede].nome), h('p', P.PEDE[pede].diz)), h('div.pal-medida', zona, h('div.pal-pontas', h('span', 'Simples'), h('span', 'Extravagante')))));
          }
          el.append(so ? h('div.sub', h('div.sub-corpo', musicas())) : UI.abas('palco', [{ id: 'musicas', t: 'Repertório', render: musicas }, { id: 'equipe', t: 'Equipe', render: equipe }]),
            h('footer.pal-pe', total, ir));
          resumo();
        },
      });
    },
  };
  UZ.PalcoUI = PalcoUI;
})(typeof window !== 'undefined' ? window : globalThis);
