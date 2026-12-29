/* UNDERZ — tela do ENCONTRO, no estilo dating simulator. UI.encontro(id, aoFechar).
 * convite (escolhe o lugar) -> resposta -> 3 momentos de escolha -> final. Regras em js/systems/encontro.js; visual em css/encontro.css. */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;

  // ---------- cenários: silhuetas chapadas, atrás da pessoa ----------
  const P = '#0c0a0f', R = '#2a1230', M = '#aa1b85', L = '#f7f7f2', C = '#f04cc4';
  const ret = (x, y, w, a, c) => `<rect x="${x}" y="${y}" width="${w}" height="${a}" fill="${c}"/>`;
  const bol = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const vezes = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
  const predios = (c, base, alt, passo, luz) => vezes(Math.ceil(1200 / passo), (i) => { const a = alt * (0.55 + ((i * 37) % 45) / 100), x = i * passo; return ret(x, base - a, passo - 6, a + 300, c) + (luz ? vezes(6, (j) => ((i * 7 + j * 5) % 3 ? '' : ret(x + 12 + (j % 3) * 22, base - a + 18 + Math.floor(j / 2) * 30, 9, 13, luz))) : ''); });
  const varal = (y, n = 13) => `<path d="M0 ${y}Q300 ${y + 90} 600 ${y}T1200 ${y}" fill="none" stroke="${P}" stroke-width="5"/>` + vezes(n, (i) => { const x = 45 + i * 92, t = (x % 600) / 600; return bol(x, y + (x < 600 ? 1 : -1) * 180 * t * (1 - t) + 14, 10, i % 3 ? L : C); });
  const CENA = {
    pastel: predios(R, 330, 190, 110) + vezes(10, (i) => `<path d="M${i * 120} 150h120v60q-60 40-120 0z" fill="${i % 2 ? M : L}"/>`) + ret(0, 120, 1200, 32, P) + ret(0, 430, 1200, 400, P) + vezes(5, (i) => bol(120 + i * 240, 96, 16, C)),
    mirante: bol(930, 130, 62, L) + predios(R, 400, 220, 92, C) + predios('#180c1e', 470, 150, 74, L) + `<path d="M0 520Q500 440 1200 540V900H0z" fill="${P}"/>` + vezes(16, (i) => ret(i * 80, 490, 7, 70, M)) + ret(0, 486, 1200, 9, M),
    cinema: ret(140, 50, 920, 330, L) + ret(170, 78, 860, 274, R) + `<path d="M540 160l130 60-130 60z" fill="${C}"/>` + `<path d="M0 0h110q30 260-20 480H0zM1200 0h-110q-30 260 20 480h90z" fill="${M}"/>` + vezes(11, (i) => `<path d="M${i * 115 - 20} 900V470q50-60 100 0v430z" fill="${P}"/>`),
    fliperama: ret(0, 0, 1200, 900, '#180c1e') + vezes(6, (i) => { const x = 20 + i * 205; return `<path d="M${x} 900V120h165v780z" fill="${P}"/>` + ret(x, 120, 165, 48, i % 2 ? M : C) + ret(x + 20, 190, 125, 110, i % 2 ? L : R) + bol(x + 50, 345, 11, C) + bol(x + 84, 345, 11, L) + bol(x + 118, 345, 11, M); }),
    parque: `<g fill="none" stroke="${M}" stroke-width="9"><circle cx="880" cy="250" r="200"/><circle cx="880" cy="250" r="60"/>${vezes(8, (i) => { const a = i * Math.PI / 4; return `<path d="M880 250L${880 + 200 * Math.cos(a)} ${250 + 200 * Math.sin(a)}"/>`; })}<path d="M880 250L770 560M880 250L990 560"/></g>` + vezes(8, (i) => { const a = i * Math.PI / 4; return bol(880 + 200 * Math.cos(a), 250 + 200 * Math.sin(a), 24, i % 2 ? L : C); }) + `<path d="M40 480V300l150-110 150 110v180z" fill="${R}"/><path d="M20 310L190 170l170 140z" fill="${C}"/>` + ret(0, 480, 1200, 420, P) + varal(40),
    karaoke: ret(0, 0, 1200, 900, '#180c1e') + ret(330, 60, 540, 260, P) + ret(350, 80, 500, 220, M) + ret(410, 150, 380, 20, L) + ret(450, 196, 300, 20, C) + `<path d="M0 0L260 900H60L0 500zM1200 0L940 900h200l60-400z" fill="${R}"/>` + vezes(9, (i) => bol(70 + i * 133, 380 + (i % 3) * 14, 12, i % 2 ? C : L)) + `<path d="M0 470h1200v430H0z" fill="${P}"/>`,
    disco: ret(0, 0, 1200, 900, '#180c1e') + vezes(3, (l) => ret(0, 150 + l * 150, 1200, 14, P) + vezes(46, (i) => ret(i * 26 + 4, 52 + l * 150 + ((i * 13 + l * 7) % 5) * 5, 20, 100, [R, M, '#3a3344', R, L, '#3a0a2e', C][(i * 5 + l * 3) % 7]))) + ret(0, 480, 1200, 420, P),
    sarau: predios(R, 380, 200, 130, C) + varal(60) + varal(130, 12) + `<path d="M0 470h1200v430H0z" fill="${P}"/>` + ret(1000, 260, 8, 230, L) + `<path d="M985 236h38v40h-38z" fill="${C}"/>`,
  };
  const cenario = (l) => h('div.enc-fundo', { 'aria-hidden': 'true', html: `<svg viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice"><rect width="1200" height="700" fill="${l ? '#4b0f3e' : P}"/>${l ? CENA[l.id] : ''}</svg>` });

  /** corações com parte cheia, para mostrar mudanças menores que um coração */
  function medidor(aff) {
    const fila = () => h('span', Array.from({ length: 5 }, () => icon('heart')));
    const cheio = h('span.enc-cheio', { style: { width: U.clamp(aff, 0, 5) * 20 + '%' } }, fila());
    return h('span.enc-medidor', { role: 'img', 'aria-label': aff.toFixed(1).replace('.', ',') + ' de 5 corações' }, fila(), cheio);
  }

  UI.encontro = function (id, aoFechar) {
    const E = UZ.Encontro, c = UZ.Chars.get(id), S = UZ.S(), Hub = UZ.Hub, sfx = (n) => UZ.Audio && UZ.Audio.sfx(n);
    const custo = E.custo(), chance = Math.round(E.chance(id) * 100), jeito = E.jeito(id);
    let teclas = [], vivo = true; Hub.hold = true;
    const onKey = (e) => { const b = teclas[+e.key - 1]; if (b && b.isConnected && !b.disabled) { e.preventDefault(); b.click(); } };
    document.addEventListener('keydown', onKey);

    UI.modal((box, close) => {
      box.setAttribute('aria-label', 'Encontro com ' + c.nome);
      const rosto = (cara, cls = '') => h('div.enc-rosto' + cls, { 'aria-hidden': 'true', html: UZ.Art.avatar(c.look, {}, { cara }) });
      const guarda = (f) => { let ja = false; return () => { if (ja) return; ja = true; f(); }; }; // toque duplo não conta duas vezes
      /** troca a tela inteira; foco vai para o texto novo */
      const tela = (cls, lugar, topo, palco, caixa) => {
        box.className = 'modal enc ' + cls;
        const cx = h('div.enc-caixa', { tabindex: '-1' }, caixa);
        box.replaceChildren(cenario(lugar), h('div.enc-topo', topo), h('div.enc-palco', palco), cx);
        teclas = [...cx.querySelectorAll('.enc-op, .enc-segue')]; box.scrollTop = 0; cx.focus({ preventScroll: true });
      };
      const op = (i, t, sub, f) => h('button.enc-op', { onclick: f }, h('span.enc-num.mono', { 'aria-hidden': 'true' }, String(i + 1)), h('span', t, sub ? h('small', sub) : null));
      const segue = (t, f) => h('button.btn.red.enc-segue', { onclick: guarda(f) }, t);
      const placa = () => h('div.enc-nome', c.nome);
      const dicas = () => h('ul.enc-jeito', { 'aria-label': 'Jeito de ' + c.nome }, jeito.map((x) => h('li', x)));

      // 1) convite
      function convite() {
        const ls = E.lugares();
        let ja = false;
        tela('convite', null, [h('b.disp', 'Chamar pra sair'), h('button.btn.icon-btn', { 'aria-label': 'Desistir', onclick: close }, icon('close'))],
          [rosto(''), dicas()],
          [placa(), h('div.enc-chance', medidor(UZ.Rel.get(id).aff), h('p', h('b.mono', chance + '%'), ' de chance de aceitar. Mais corações, mais chance.')),
            h('div.enc-ops', ls.map((l, i) => op(i, l.nome, l.convite, () => { if (ja) return; ja = true; espera(l); }))),
            h('p.enc-nota', `Só gasta se aceitar: ${U.money(custo)} e ${UZ.CFG.ENERGY.cost.encontro} de energia.`)]);
      }
      // 2) resposta
      function espera(l) {
        const r = E.convidar(id, l);
        if (r.erro) { UI.toast(r.erro + '.', 'bad'); return close(); }
        UZ.Game.save();
        tela('espera', null, [h('b.disp', l.nome)], [rosto('')], [h('p.enc-eu', l.convite), h('p.enc-digita', { role: 'status' }, c.nome + ' está digitando', h('i'), h('i'), h('i'))]);
        setTimeout(() => { if (vivo) (r.sim ? aceitou : recusou)(l, r); }, 1500);
      }
      function aceitou(l, r) {
        sfx('good');
        tela('sim', l, [h('b.disp', l.nome)], [rosto('feliz'), h('div.enc-selo.disp', 'Aceitou!')], [placa(), h('p.enc-fala', r.fala), segue('Ir pro encontro', () => momento(r.enc))]);
      }
      function recusou(l, r) {
        sfx('bad');
        tela('nao', null, [h('b.disp', l.nome)], [rosto('triste'), h('div.enc-selo.disp', 'Não rolou')],
          [placa(), h('p.enc-fala', r.fala), h('p.enc-nota', 'Você não gastou nada e a relação continua igual. Dá pra tentar de novo amanhã.'), segue('Fechar', close)]);
      }
      // 3) os três momentos
      const passos = (enc) => h('ol.enc-passos', { 'aria-label': `Momento ${Math.min(3, enc.notas.length + 1)} de 3` }, [0, 1, 2].map((i) => { const v = enc.notas[i]; return h('li' + (v == null ? (i === enc.notas.length ? '.agora' : '') : v > 0 ? '.bom' : v < 0 ? '.ruim' : '.meio'), icon('heart')); }));
      function momento(enc) {
        const n = enc.notas.length, m = enc.momentos[n]; let ja = false;
        const ant = enc.notas[n - 1];
        tela('cena', enc.lugar, [h('b.disp', enc.lugar.nome), passos(enc)], [rosto(ant > 0 ? 'feliz' : ant < 0 ? 'triste' : ''), dicas()],
          [placa(), h('p.enc-nar', m.nar), h('p.enc-fala', m.fala),
            h('div.enc-ops', m.ops.map((o, i) => op(i, o.t, null, () => { if (ja) return; ja = true; reage(enc, o, E.responder(enc, i)); })))]);
      }
      function reage(enc, o, r) {
        sfx(r.v > 0 ? 'good' : r.v < 0 ? 'bad' : 'click');
        const chuva = r.v ? h('div.enc-chuva', { 'aria-hidden': 'true' }, Array.from({ length: r.v > 0 ? 7 : 3 }, (_, i) => { const s = h('span', icon('heart')); s.style.left = 12 + i * (r.v > 0 ? 12 : 32) + '%'; s.style.animationDelay = (i * 0.17 % 0.6) + 's'; return s; })) : null;
        tela('cena reacao ' + (r.v > 0 ? 'bom' : r.v < 0 ? 'ruim' : 'meio'), enc.lugar, [h('b.disp', enc.lugar.nome), passos(enc)], [rosto(r.v > 0 ? 'feliz' : r.v < 0 ? 'triste' : ''), chuva],
          [placa(), h('p.enc-eu', o.t), h('p.enc-fala', { role: 'status' }, r.texto), h('p.enc-efeito', r.v > 0 ? `${c.nome} gostou` : r.v < 0 ? `${c.nome} não gostou` : `${c.nome} ficou na mesma`),
            segue(enc.notas.length < 3 ? 'Continuar' : 'Ver como terminou', () => (enc.notas.length < 3 ? momento(enc) : final(enc)))]);
      }
      // 4) final
      function final(enc) {
        const f = E.fechar(enc); UZ.Attr.recalc(); UZ.Game.save();
        sfx({ beijo: 'perfect', morno: 'click', ruim: 'bad' }[f.tipo]);
        const p = S.player, beijo = f.tipo === 'beijo';
        const palco = beijo
          ? h('div.enc-beijo', { role: 'img', 'aria-label': `Você e ${c.nome} se beijam` }, h('div', { html: UZ.Art.beijo(p.look, UZ.Art.outfit(p), c.look, {}) }), h('span.enc-coracao', icon('heart')))
          : rosto(f.tipo === 'ruim' ? 'triste' : '');
        const d = f.para - f.de;
        tela('final ' + f.tipo, enc.lugar, [h('b.disp', enc.lugar.nome), passos(enc)], [palco],
          [h('h2.disp', { beijo: 'Rolou o beijo!', morno: 'Ficou no abraço', ruim: 'Deu tudo errado' }[f.tipo]), h('p.enc-fala.solta', f.texto),
            h('div.enc-saldo', medidor(f.para), h('b', d > 0.001 ? 'A relação subiu' : d < -0.001 ? 'A relação caiu' : beijo ? 'Relação no máximo' : 'A relação continua igual')),
            f.clima ? h('p.enc-nota', 'O clima entre vocês aumentou. Isso conta pro pedido de namoro.') : null,
            f.acabou ? h('p.enc-nota.mal', `${c.nome} terminou o namoro com você.`) : null,
            f.flagra ? h('p.enc-nota.mal', f.flagra) : null,
            segue('Voltar', close)]);
      }
      convite();
    }, { cls: 'enc', locked: true, onClose: () => { vivo = false; document.removeEventListener('keydown', onKey); Hub.hold = false; UI.refresh(); if (aoFechar) aoFechar(); Hub.checkPending(); } });
  };
})(typeof window !== 'undefined' ? window : globalThis);
