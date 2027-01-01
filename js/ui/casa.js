/* UNDERZ — CASA: o que dá pra fazer em casa (descansar, tirar folga, praticar) e a sua moradia. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const act = (r) => UZ.WorldUI.act(r);
  const barras = (n) => `${n} ${n === 1 ? 'barra' : 'barras'}`;

  const Casa = {
    open() { UI.open({ title: 'Casa', cls: 'casa-ov', meta: () => `${S().player.energy} de ${S().player.energyMax} de energia`, render: (el, panel) => Casa.render(el, panel) }); },
    render(el) {
      const n = UZ.Itens.novos();
      el.append(UI.abas('casa', [{ id: 'fazer', t: 'O que fazer', render: () => [h('div.cas-acoes', Casa.acoes()), Casa.moradia()] }, { id: 'itens', t: 'Itens', n: n || null, render: () => UZ.ItensUI.aba() }]));
    },

    // ---------- festa em casa ----------
    festa() {
      const F = UZ.Festa, cabe = F.cabe(), o = { tipo: 'resenha', mesa: 1, gente: [], abertos: 0 }, trava = F.trava(); if (trava) return UI.toast(trava, 'bad');
      UI.vaiAba('festa', 'gente');
      const panel = UI.open({ title: 'Festa em casa', cls: 'festa-ov', static: true, render(el) {
        const n = h('b.mono'), cheio = h('i'), custo = h('b.mono'), fora = h('b.mono');
        const upd = () => { const c = F.conta(o); o.abertos = U.clamp(o.abertos, 0, cabe - o.gente.length); n.textContent = `${o.gente.length + o.abertos} de ${cabe}`; cheio.style.transform = `scaleX(${(o.gente.length + o.abertos) / cabe})`; custo.textContent = c.custo ? '-' + U.money(F.conta(o).custo) : 'R$ 0'; fora.textContent = o.abertos; };
        const gente = () => { const l = F.convidaveis(); return l.length ? UI.paginas('festa-gente', l.map((x) => h('button' + (o.gente.includes(x.id) ? '.on' : ''), { 'aria-pressed': String(o.gente.includes(x.id)), onclick: (e) => { const i = o.gente.indexOf(x.id); if (i >= 0) o.gente.splice(i, 1); else if (o.gente.length + o.abertos >= cabe) return UI.toast('A casa já está cheia.', 'bad'); else o.gente.push(x.id); e.currentTarget.classList.toggle('on', i < 0); e.currentTarget.setAttribute('aria-pressed', String(i < 0)); upd(); } }, h('span.fes-cara', { html: UZ.Art.avatar(x.c.look), 'aria-hidden': 'true' }), h('span', h('b', x.c.nome), h('small', x.lv < 0 ? 'Inimizade' : x.c.art ? UZ.Chars.tierName(x.c) : x.c.sub || x.c.role)), UI.hearts(x.lv))), { cls: 'fes-gente' }) : UI.empty('Você ainda não conhece ninguém para chamar.'); };
        const passo = (d) => () => { o.abertos += d; upd(); };
        const portas = () => h('div.fes-porta', h('p', 'Abrir a porta para quem você não conhece. Parte aparece, conforme sua popularidade.'), h('div', h('button', { 'aria-label': 'Menos 5', onclick: passo(-5) }, '−5'), h('button', { 'aria-label': 'Menos 1', onclick: passo(-1) }, '−1'), fora, h('button', { 'aria-label': 'Mais 1', onclick: passo(1) }, '+1'), h('button', { 'aria-label': 'Mais 5', onclick: passo(5) }, '+5')), h('button.btn.ghost', { onclick: () => { o.abertos = cabe; upd(); } }, 'Encher a casa'));
        const opc = (l, chave) => { const bs = l.map(([k, t, d]) => h('button' + (o[chave] === k ? '.on' : ''), { 'aria-pressed': String(o[chave] === k), onclick: () => { o[chave] = k; bs.forEach((b, i) => { b.classList.toggle('on', l[i][0] === k); b.setAttribute('aria-pressed', String(l[i][0] === k)); }); upd(); } }, h('b', t), h('small', d))); return h('div.fes-op', bs); };
        const clima = () => h('div.fes-clima', h('h3', 'Clima'), opc(Object.entries(F.TIPO).map(([k, t]) => [k, t.nome, t.diz]), 'tipo'), h('h3', 'Comida e bebida'), opc(F.MESA.map((m, i) => [i, m.nome, m.pp ? `${U.money(m.pp)} por pessoa` : 'Sem custo']), 'mesa'));
        el.append(h('div.fes-lota', n, h('span', cheio)), UI.abas('festa', [{ id: 'gente', t: 'Quem você conhece', render: gente }, { id: 'porta', t: 'Desconhecidos', render: portas }, { id: 'clima', t: 'Clima', render: clima }]),
          h('footer.pal-pe', h('div.pal-total', h('span', `Custo, mais ${F.energia} de energia`), custo), h('button.btn.red.big', { onclick: () => { const r = F.dar(o); if (!r.ok) return UI.toast(r.msg, 'bad'); UZ.Game.save(); UI.close(panel); Casa.resultado(r); } }, 'Começar a festa')));
        upd();
      } });
    },
    resultado(r) {
      const nome = (id) => UZ.Chars.name(id); UZ.Hub.hold = true;
      UI.modal((box, close) => box.append(h('div.fes-nota', h('b.mono', r.nota), h('div', h('h2', r.tit), h('p', `${r.tot} pessoas na casa`))),
        r.veio.length ? h('p', h('b', 'Vieram: '), r.veio.slice(0, 12).map(nome).join(', ') + (r.veio.length > 12 ? ` e mais ${r.veio.length - 12}` : '')) : '', r.faltou.length ? h('p', h('b', 'Furaram: '), r.faltou.slice(0, 8).map(nome).join(', ') + (r.faltou.length > 8 ? ` e mais ${r.faltou.length - 8}` : '')) : '',
        r.novos.length ? h('p', h('b', 'Você conheceu: '), r.novos.map(nome).join(', ')) : '', ...r.notas.map((t) => h('p', t)), h('button.btn.red.block', { onclick: close }, 'Continuar')), { cls: 'fes-fim', onClose: () => { UZ.Hub.hold = false; UI.refresh(); UZ.Hub.checkPending(); } });
      UZ.Audio.sfx(r.nota >= 50 ? 'good' : 'bad');
    },

    acoes() {
      const W = UZ.World, st = S(), p = st.player, C = UZ.CFG.ENERGY.cost, max = UZ.CFG.ENERGY.freeLimits.praticarComBeneficio, fez = st.daily.practice || 0, g = UZ.Econ.guarda();
      const acima = p.attrs.well - Math.round(UZ.Attr.wellBaseline().total) > 6, bem = acima ? 'bem-estar, no máximo' : 'bem-estar';
      const ac = (cls, t, custo, efeito, fn) => { const sem = p.energy < custo; return h('button.cas-ac.' + cls + (sem ? '.sem' : ''), { onclick: fn }, h('b.disp', t),
        h('span.cas-ef', h('b.mono', efeito[0]), h('span', efeito[1])), h('span.cas-custo', Array.from({ length: Math.min(custo, 6) }, () => icon('bolt')), h('span', sem ? 'Falta energia' : custo ? barras(custo) : 'Não gasta energia'))); };
      return [ac('a', 'Descansar', C.descansar, W.ganhoDescanso() ? ['+' + W.ganhoDescanso(), bem] : ['0', 'já descansou hoje'], () => act(W.rest(false))),
        ac('b', 'Folga no resto do dia', Math.max(1, p.energy), ['+' + U.round(W.ganhoFolga(), 0), acima ? bem : 'bem-estar e zera o cansaço'], () => act(W.rest(true))),
        ac('c', 'Praticar', C.praticar, fez >= max ? ['0', 'já rendeu o que dava hoje'] : ['+' + W.ganhoTreino().toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), `habilidade (${fez + 1} de ${max})`], () => act(W.practice())),
        ac('d', 'Dar uma festa', UZ.Festa.energia, [String(UZ.Festa.cabe()), 'convidados no máximo'], Casa.festa),
        ac('e', 'Chamar alguém', C.visitar, [String(UZ.ItensUI.pessoas().length), 'pessoas no seu Zap'], () => UZ.ItensUI.chamar()),
        ac('r' + (g.cheio ? '.cheio' : ''), 'Guarda-roupa', 0, [String(g.tem), `de ${g.cabe} peças` + (g.cheio ? ', cheio' : '')], () => UZ.GuardaUI.open())];
    },

    moradia() {
      const H = UZ.Econ.home(), p = S().player, g = UZ.Econ.vagas();
      const custo = H.kind === 'aluguel' ? [U.money(H.rent), 'de aluguel por mês'] : [U.money(p.money > 0 ? UZ.CFG.START.familyContribution : 0), 'de ajuda em casa por mês'];
      const dado = (a, b) => h('div', h('dd.mono', a), h('dt', b));
      return h('section.cas-lar',
        h('div.cas-lar-t', h('h2.disp', H.nome), h('p', H.desc)),
        h('dl', dado(custo[0], custo[1]), H.vagas || g.tem ? dado(`${g.tem} de ${g.cabe}`, 'vagas na garagem') : null, H.estudio ? dado('+' + H.estudio, 'do estúdio na música') : null, dado('+' + H.comfort, 'de conforto'), dado('+' + H.ls, 'de Life Style')));
    },
  };
  UZ.CasaUI = Casa;
})(typeof window !== 'undefined' ? window : globalThis);
