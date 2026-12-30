/* UNDERZ — BALÃO DO MYLARICA: aparece uma única vez na campanha, na primeira vez em que há compromisso hoje e falta energia para ele.
 * Fica marcado em S.flags.dicaLarica. Quem chama é o Hub, quando não há decisão, resultado nem minigame na tela. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon, L = UZ.Larica;
  let el = null;

  const Dica = {
    /** compromisso de hoje que a energia de agora não paga */
    falta() { const S = UZ.S(); return S.cal.find((e) => e.day === S.time.day && e.status === 'pendente' && !e.auto && (e.energy || 0) > S.player.energy) || null; },
    fecha() { if (el) el.remove(); el = null; },
    confere() {
      const S = UZ.S(); if (!S || !S.player) return;
      const e = Dica.falta();
      if (el) { if (!el.isConnected) el = null; else if (!e) Dica.fecha(); return; }
      if (!e || S.flags.dicaLarica || document.querySelector('.modal-bg:not(.saindo), .mg')) return;
      S.flags.dicaLarica = true; UZ.Game.save();
      const itens = L.CARDAPIO.filter((x) => x.en).sort((a, b) => a.preco - b.preco);
      el = h('aside.dica', { role: 'dialog', 'aria-label': 'Falta energia para o compromisso de hoje' },
        h('button.dica-x', { 'aria-label': 'Fechar aviso', onclick: Dica.fecha }, icon('close')),
        h('h2', 'Sem energia pro compromisso?'),
        h('p', h('b', e.title), ` é hoje e pede ${e.energy} de energia. Você tem ${S.player.energy}.`),
        h('p', `No MyLarica dá para pedir o que te levanta: cada um destes dá +1 de energia, até ${L.maxEn} por dia.`),
        h('ul.dica-itens', itens.map((x) => h('li', L.arte(x.id), h('span', x.nome), h('b.mono', U.money(x.preco))))),
        h('p.dica-como', 'Depois de pedir, consuma em CASA, na aba ITENS.'),
        h('button.btn.red.block', { onclick: () => { Dica.fecha(); UZ.Phone.open('mylarica'); } }, 'Abrir o MyLarica'));
      // no computador o balão sai do celular do jogo
      const f = document.querySelector('.hud-fone'), r = f && f.getBoundingClientRect();
      if (innerWidth >= 900 && innerHeight > 540 && r && r.width && r.left > 480) { el.classList.add('lado'); el.style.setProperty('--dir', Math.round(innerWidth - r.left + 34) + 'px'); }
      document.body.append(el);
      if (UZ.Audio) UZ.Audio.sfx('event');
    },
  };
  UZ.Dica = Dica;
})(typeof window !== 'undefined' ? window : globalThis);
