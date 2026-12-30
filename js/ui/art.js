/* UNDERZ — ilustrações em SVG: avatar adesivo (muda com as roupas compradas)
 * e identidade dos aplicativos do celular.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  /** peças compradas que estão no corpo do jogador */
  const outfit = (p) => UZ.Visual.roupasDo(p);

  // ---------- avatar (js/ui/avatar/motor.js pinta; aqui só o lugar dele) ----------
  /** look: visual do personagem; fit: peças por cima (Art.outfit); opt.full = corpo inteiro (200x420), senão busto (200x248) */
  const avatar = (look, fit, opt = {}) => {
    const v = UZ.Visual.normal(look);
    return UZ.Avatar.svg(fit ? Object.assign({}, v, { roupas: Object.assign({}, v.roupas, fit) }) : v, opt.full ? 'corpo' : 'busto');
  };

  /** os dois de frente um para o outro, colados: o segundo entra espelhado */
  function beijo(a, fa, b, fb) {
    const v = (l, f) => { const x = UZ.Visual.normal(l); return Object.assign({}, x, { roupas: Object.assign({}, x.roupas, f) }); };
    return '<svg class="avt" viewBox="0 0 400 300" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      `<g class="bj-b"><g transform="translate(388 26) rotate(-6 100 248) scale(-1.16 1.16)">${UZ.Avatar.imagem(v(b, fb))}</g></g><g class="bj-a"><g transform="translate(12 26) rotate(6 100 248) scale(1.16)">${UZ.Avatar.imagem(v(a, fa))}</g></g></svg>`;
  }

  // ---------- ícones dos apps ----------
  /* bg/fg: bloco do app; claro: a mesma cor para texto e ícone sobre preto (AA); glifo: desenho cheio em 48x48 */
  const APPS = {
    socialgram: { nome: 'Socialgram', bg: '#6a2bd1', fg: '#ffffff', claro: '#b99aff', icon: 'eye', glifo: 'M3 24 24 8l21 16-21 16zM24 14a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 5.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9z' },
    zap: { nome: 'Zap', bg: '#0f7a4a', fg: '#ffffff', claro: '#4fd598', icon: 'chat', glifo: 'M4 7h40v27H23L12 44V34H4zM27 11 14 23h8l-3 8 14-12h-9z' },
    musicton: { nome: 'Musicton', bg: '#ee5a1c', fg: '#050407', claro: '#ff8148', icon: 'music', glifo: 'M4 8h7v32H4zM13 16h7v24h-7zM22 25h5v15h-5zM29 16h7v24h-7zM38 8h7v32h-7z' },
    youclip: { nome: 'YouClip', bg: '#c6f035', fg: '#050407', claro: '#d3f55e', icon: 'play', glifo: 'M4 18h40v25H4zM19 23v15l14-7.5zM3 9l39-6 1.4 8L4.4 17z' },
    noticias: { nome: 'Notícias', bg: '#f7f7f2', fg: '#050407', claro: '#f7f7f2', icon: 'news', glifo: 'M4 7h33v34H4zM39 15h6v26h-6zM9 12v7h23v-7zM9 24v3h11v-3zM9 31v3h11v-3zM24 24v10h8V24z' },
    role10: { nome: 'Rolê10', bg: '#aa1b85', fg: '#ffffff', claro: '#f04cc4', icon: 'ticket', glifo: 'M3 11h42v8a5 5 0 0 0 0 10v8H3v-8a5 5 0 0 0 0-10zM14 17v14h4V17zM22 17v14h12V17zM26 21h4v6h-4z' },
    picadilha: { nome: 'Picadilha', bg: '#ffb0df', fg: '#050407', claro: '#ffb0df', icon: 'shirt', glifo: 'M16 5 3 12l4 13 6-2v20h22V23l6 2 4-13-13-7c-1 4-4 6-8 6s-7-2-8-6zM19 26v4h10v-4z' },
    quartoandar: { nome: 'Quarto Andar', bg: '#2457d6', fg: '#ffffff', claro: '#8fafff', icon: 'building', glifo: 'M14 3h28v9H14zM6 14h28v8H6zM6 24h28v8H6zM6 34h28v10h-9v-6h-8v6H6z' },
    mycar: { nome: 'MyCar', bg: '#0b7584', fg: '#ffffff', claro: '#4ccbdc', icon: 'car', glifo: 'M12 8h24l5 13 4 4v13h-4v5h-7v-5H14v5H7v-5H3V25l4-4zM15 12l-3 9h24l-3-9zM9 27v5h7v-5zM32 27v5h7v-5z' },
    mylarica: { nome: 'MyLarica', bg: '#ffc21a', fg: '#050407', claro: '#ffd45c', icon: 'fogo', glifo: 'M24 7c11 0 18 6 19 14H5C6 13 13 7 24 7zM3 24h42v6H3zM5 33h38v3c0 4-3 6-7 6H12c-4 0-7-2-7-6z' },
    calendario: { nome: 'Calendário', bg: '#c4122f', fg: '#ffffff', claro: '#ff8a98', icon: 'cal', glifo: 'M4 8h8V4h6v4h12V4h6v4h8v34H4zM9 18v19h30V18zM13 22h6v5h-6zM22 22h6v5h-6zM31 22h5v5h-5zM13 30h6v4h-6zM22 30h6v4h-6z' },
  };

  UZ.Art = { avatar, beijo, outfit, APPS };
})(typeof window !== 'undefined' ? window : globalThis);
