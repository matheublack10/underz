/* UNDERZ — ITENS na tela: aba da Casa, tabela do Chapeleiro no Zap, balão antes de rolê, show e batalha, e Chamar alguém. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const UI = UZ.UI, h = UI.h, icon = UI.icon, I = UZ.Itens, S = () => UZ.S();
  const p = (c, d) => `<path class="${c}" d="${d}"/>`;
  // desenhos abstratos 64x64
  const ARTE = {
    maconha: p('v', 'M32 4l5 22 14-14-6 18 15 2-17 6 7 12-15-8-1 18h-4l-1-18-15 8 7-12L4 32l15-2-6-18 14 14z'),
    bala: p('d', 'M32 8a24 24 0 1 0 0 48 24 24 0 1 0 0-48z') + p('a', 'M20 24h7v8h-7zM37 24h7v8h-7zM18 38h28c-2 7-7 10-14 10s-12-3-14-10z'),
    lsd: p('a', 'M8 8h48v48H8z') + p('d', 'M8 8h24v24H8z') + p('c', 'M32 32h24v24H32z') + p('b', 'M32 18a14 14 0 1 0 .1 0zM32 24a8 8 0 1 1-.1 0z'),
    md: p('a', 'M32 4l18 16-6 34H20l-6-34z') + p('d', 'M32 4l18 16H32zM32 20l12 34H32z') + p('b', 'M14 20h18v4H15z'),
    po: p('a', 'M10 14h44v40H10z') + p('b', 'M10 14h44L32 36z') + p('d', 'M24 38h16v5H24z'),
  };
  const arte = (id) => h('span.itn-arte', { 'aria-hidden': 'true', html: `<svg viewBox="0 0 64 64">${ARTE[id]}</svg>` });
  const efeitos = (x) => h('span.itn-ef', x.bom.map((t) => h('span.bom', icon('plus'), t)), x.ruim.map((t) => h('span.ruim', icon('menos'), t)));

  const Tela = {
    // ---------- Casa > Itens ----------
    aba() {
      if (I.novos()) { I.vistos(); UZ.Game.save(); setTimeout(UI.refresh, 0); } // visto: tira o número da aba e do botão Casa
      const l = I.lista(), at = I.ativos(), L = UZ.Larica, lotes = L.lotes(), S0 = S();
      const conta = (rot, v, max) => h('div', { 'aria-label': `${rot}: ${v} de ${max}` }, h('span', rot), h('span.lar-pts', { 'aria-hidden': 'true' }, Array.from({ length: max }, (_, i) => h('i' + (i < v ? '.on' : '')))));
      const comer = (x) => () => { const r = L.consumir(x.id, x.v); UZ.WorldUI.act(r); if (r.ok) UZ.Game.save(); };
      const comida = lotes.length ? [h('div.lar-conta', conta('Comidas de hoje', L.hoje('comida'), L.max.comida), conta('Bebidas de hoje', L.hoje('bebida'), L.max.bebida), conta('Energia extra', L.extra(), L.maxEn)),
        L.cheio('comida') && lotes.some((x) => L.get(x.id).tipo === 'comida') ? h('p.lar-cheio', { role: 'status' }, L.avisoCheio('comida')) : null,
        h('div.itn-lista', lotes.map((x) => { const c = L.get(x.id), t = L.cheio(c.tipo); return h('div.itn-l', L.arte(x.id), h('div.itn-t', h('h3', c.nome, h('b.mono', ` x${x.n}`)), h('small.itn-val' + (x.v - S0.time.day <= 1 ? '.logo' : ''), L.validade(x.v)), L.efeitos(c, L.extra() >= L.maxEn)),
          h('button.btn' + (t ? '.off' : '.red'), { onclick: comer(x) }, c.tipo === 'comida' ? 'Comer' : 'Beber')); }))] : [];
      const usar = (id) => () => { const r = I.usar(id); UZ.WorldUI.act(r); UZ.Game.save(); UZ.Hub.checkPending(); };
      return [at.length ? h('dl.itn-ativos', at.map(([k, v]) => h('div', h('dt', k), h('dd', v)))) : null,
        ...comida,
        l.length ? h('div.itn-lista', l.map((id) => { const x = I.ITENS[id], t = I.trava(id); return h('div.itn-l', arte(id), h('div.itn-t', h('h3', x.nome, h('b.mono', ` x${I.qtd(id)}`)), efeitos(x)),
          h('button.btn' + (t ? '.off' : '.red'), { onclick: () => (t ? UI.toast(t, 'bad') : usar(id)()) }, t && I.usouHoje(id) ? 'Usado hoje' : 'Usar')); }))
          : lotes.length ? null : h('div.itn-vazio', h('h3.disp', 'Nada guardado'), h('button.btn', { onclick: () => UZ.Phone.open('mylarica') }, 'Pedir no MyLarica'), I.contato() ? h('button.btn', { onclick: () => UZ.Phone.open('zap', { chat: I.contato() }) }, 'Falar com o Chapeleiro') : null)];
    },

    // ---------- Zap do Chapeleiro ----------
    tabela() {
      return h('div.itn-tab', { role: 'group', 'aria-label': 'Tabela do Chapeleiro' }, Object.keys(I.ITENS).map((id) => { const x = I.ITENS[id], sem = !UZ.Econ.canSpendCash(x.preco); return h('button' + (sem ? '.sem' : ''), { onclick: () => {
        UZ.Phone.act(I.comprar(id)); UZ.Phone.redraw();
      } }, arte(id), h('span.itn-t', h('b', x.nome, I.qtd(id) ? h('small', `você tem ${I.qtd(id)}`) : null), efeitos(x)), h('b.itn-p.mono', UZ.U.money(x.preco))); }));
    },
    zapBandeja() {
      return h('div.afoot.zap-bandeja', I.tabelaHoje() ? h('p.itn-dica', 'Toque na tabela para comprar. O que você compra fica em Casa, na aba Itens.')
        : h('button.btn.red.block', { onclick: () => { I.pedirTabela(); UZ.Phone.state.opt.rolar = true; UZ.Game.save(); UZ.Phone.redraw(); } }, icon('send'), 'Mandar mensagem'));
    },

    // ---------- antes de rolê, show e batalha ----------
    /** pergunta se quer usar algo; sem nada para usar, segue direto. reserva = energia que o compromisso vai gastar */
    antes(titulo, reserva, vai) {
      if (!I.lista().some((id) => !I.trava(id))) return vai();
      UZ.Hub.hold = true; // o que a brisa provocar aparece depois
      let segue = false;
      UI.modal((box, close) => {
        const lista = h('div.itn-ops'), bt = h('button.btn.red.big.block', { onclick: () => { segue = true; close(); } }), feito = h('p.itn-feito', { role: 'status' });
        let usou = false;
        const pinta = () => {
          lista.replaceChildren(...I.lista().filter((id) => !I.trava(id)).map((id) => { const x = I.ITENS[id]; return h('button.itn-op', { onclick: () => {
            const r = I.usar(id, reserva); if (!r.ok) return UI.toast(r.msg, 'bad');
            usou = true; feito.textContent = r.msg; UZ.Audio.sfx('click'); UZ.Game.save(); pinta();
          } }, arte(id), h('span.itn-t', h('b', `${x.nome} x${I.qtd(id)}`), efeitos(x))); }));
          bt.textContent = usou ? 'Bora' : 'Ir sem usar nada';
        };
        pinta();
        box.append(h('p.itn-sobre', titulo), h('h2', 'Quer usar alguma coisa antes?'), feito, lista, bt);
      }, { cls: 'itn-modal', onClose: () => { UZ.Hub.hold = false; if (segue) vai(); else { UI.refresh(); UZ.Hub.checkPending(); } } });
    },

    // ---------- Casa > Chamar alguém ----------
    pessoas() { return UZ.Rel.contacts().filter((x) => x.id !== I.contato()).sort((a, b) => b.r.aff - a.r.aff); },
    chamar() {
      if (!UZ.Time.hasEnergy(UZ.CFG.ENERGY.cost.visitar)) return UI.toast('Sem energia.', 'bad');
      const l = Tela.pessoas(); if (!l.length) return UI.toast('Você ainda não conhece ninguém.', 'bad');
      UI.modal((box, close) => {
        const d = S().daily;
        box.append(h('h2', 'Chamar alguém'), h('p.itn-sobre', 'Quem vier gasta 1 de energia sua. Recusa não gasta nada.'),
          UI.paginas('casa-chamar', l.map((x) => { const visto = UZ.Rel.seenToday(x.id), ja = (d.casa || {})[x.id], t = visto ? 'Já se viram hoje' : ja ? 'Já respondeu hoje' : null;
            return h('button.itn-gente' + (t ? '.off' : ''), { 'aria-disabled': t ? 'true' : null, onclick: () => { if (t) return UI.toast(t + '.', 'bad'); const antes = x.r.aff, r = UZ.Rel.chamarCasa(x.id); if (!r.ok) return UI.toast(r.msg, 'bad'); UZ.Game.save(); close(); Tela.resposta(x, r, x.r.aff - antes); } },
              UZ.WorldUI.av(x.id), h('span.itn-t', h('b', x.c.nome), h('small', t || (x.r.dating ? 'namoro' : UZ.Rel.label(x.lv)))), UI.hearts(x.lv)); }), { cls: 'itn-ops', alt: () => Math.max(220, innerHeight * 0.88 - 260) }),
          h('button.btn.ghost.block', { onclick: close }, 'Voltar'));
      }, { cls: 'itn-modal' });
    },
    resposta(x, r) {
      UZ.Hub.hold = true;
      UI.modal((box, close) => box.append(h('div.itn-resp', x.c.look ? h('div.itn-rosto', { 'aria-hidden': 'true', html: UZ.Art.avatar(x.c.look, {}) }) : null, h('div', h('h2', r.veio ? `${x.c.nome} veio` : r.ignorou ? `${x.c.nome} não respondeu` : `${x.c.nome} não vem`), UI.hearts(UZ.Rel.level(x.id)))),
        r.ignorou ? null : h('p.cid-fala', r.text), r.veio ? h('p', r.msg) : null, h('button.btn.red.block', { onclick: close }, 'Continuar')), { cls: 'itn-modal', onClose: () => { UZ.Hub.hold = false; UI.refresh(); UZ.Hub.checkPending(); } });
      UZ.Audio.sfx(r.veio ? 'good' : 'bad');
    },
  };
  UZ.ItensUI = Tela;
})(typeof window !== 'undefined' ? window : globalThis);
