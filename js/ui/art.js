/* UNDERZ — ilustrações em SVG: avatar adesivo (muda com as roupas compradas)
 * e identidade dos aplicativos do celular.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  // peças vestidas: a mais cara de cada categoria
  function outfit(p) {
    const best = {};
    (p.wardrobe || []).forEach((w) => {
      const it = UZ.DATA.clothes.find((c) => c.id === w.itemId);
      if (it && (!best[it.cat] || it.price > best[it.cat].price)) best[it.cat] = it;
    });
    return best;
  }

  // ---------- avatar ----------
  const INK = '#0b090d';
  const rgb = (c) => { c = String(c || '').replace('#', ''); if (c.length < 6) c = c.replace(/./g, '$&$&'); const n = parseInt(c.slice(0, 6), 16); return Number.isNaN(n) ? [40, 40, 44] : [n >> 16, (n >> 8) & 255, n & 255]; };
  const mix = (a, b, t) => { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const lum = (c) => { const [r, g, b] = rgb(c); return (r * 0.299 + g * 0.587 + b * 0.114) / 255; };
  /** cor "de tinta": preto puro sobe um tom para não sumir no contorno */
  const tinta = (c) => (lum(c) < 0.13 ? mix(c, '#ffffff', 0.15) : c);
  const sombra = (c) => mix(c, '#12061a', lum(c) < 0.3 ? 0.45 : 0.3);
  const luz = (c) => mix(c, '#ffffff', lum(c) < 0.3 ? 0.2 : 0.38);
  /** costura/dobra: escura em peça clara, clara em peça escura */
  const costura = (c) => (lum(c) < 0.3 ? mix(c, '#ffffff', 0.3) : INK);

  /** Avatar "adesivo": formas chapadas, contorno grosso de tinta e recorte branco em volta.
   * look: {skin,hair,hs,top,acc,g}; fit: peças vestidas (Art.outfit); opt.full = corpo inteiro (200x420), senão busto (200x248). */
  function avatar(look, fit, opt = {}) {
    look = look || {}; fit = fit || {};
    const full = !!opt.full, g = look.g || 'm', fem = g === 'f';
    const skin = look.skin || '#c98b5e', skS = sombra(skin);
    const hair = tinta(look.hair || '#111'), hrL = luz(hair);
    const peca = fit.jaqueta || fit.moletom || fit.camiseta || {};
    const top = tinta(peca.cor || look.top || '#222'), tS = sombra(top), tL = costura(top);
    const jaq = !!fit.jaqueta, moletom = !!fit.moletom && !jaq, manga = jaq || moletom;
    const cap = fit.bone || (look.acc === 1 ? { cor: '#aa1b85', nome: 'Boné' } : null);
    const hs = (look.hs || 0) % 6, nome = (it, re) => !!(it && re.test(it.nome || ''));
    const sil = [], arte = [];
    // forma com contorno (entra na silhueta do adesivo); det = detalhe interno, sem silhueta
    const f = (d, cor) => { sil.push(d); arte.push(`<path d="${d}" fill="${cor}" stroke="${INK}" stroke-width="7"/>`); };
    const s = (d, cor) => arte.push(`<path d="${d}" fill="${cor}"/>`);
    const l = (d, cor, w = 4, ex = '') => arte.push(`<path d="${d}" fill="none" stroke="${cor}" stroke-width="${w}"${ex}/>`);
    const bola = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;

    // capuz caído atrás da cabeça
    if (moletom) f('M48 188C40 150 66 134 100 134S160 150 152 188L128 204H72Z', tS);

    // ---- pernas e pés
    if (full) {
      const cal = tinta((fit.calca || {}).cor || '#2d3a55'), cS = sombra(cal), cL = costura(cal);
      const ten = tinta((fit.tenis || {}).cor || '#f2f2f2'), curta = nome(fit.calca, /bermuda/i), slide = nome(fit.tenis, /chinelo/i), alto = nome(fit.tenis, /cano alto/i);
      if (curta) { f('M62 334L64 384H88L90 334Z', skin); f('M110 334L112 384H136L138 334Z', skin); s('M78 340L78 381H85L87 340Z', skS); s('M126 340L126 381H133L135 340Z', skS); if (!slide) { f('M63 366L64 384H88L89 366Z', '#f7f7f2'); f('M111 366L112 384H136L137 366Z', '#f7f7f2'); } }
      [0, 1].forEach((i) => {
        const X = (x) => (i ? 200 - x : x), t = (pts) => 'M' + pts.map(([x, y]) => `${X(x)} ${y}`).join('L') + 'Z';
        f(t([[60, alto ? 366 : 376], [92, alto ? 366 : 376], [95, 402], [32, 402], [34, 392], [46, 385]]), slide ? skin : ten);
        if (slide) f(t([[48, 384], [82, 380], [84, 396], [46, 397]]), ten); else { l(`M${X(56)} 382L${X(68)} 390M${X(65)} 378L${X(76)} 386`, costura(ten), 4); }
        f(t([[30, 398], [96, 398], [96, 408], [32, 408]]), slide ? ten : '#f7f7f2');
      });
      f(curta ? 'M54 272L46 344H97L100 308L103 344H154L146 272Z' : 'M54 272L46 384H97L100 312L103 384H154L146 272Z', cal);
      s(curta ? 'M78 312L76 340H93L97 300Z M136 290L134 340H150L144 290Z' : 'M80 312L77 380H93L97 300Z M136 290L133 380H150L144 290Z', cS);
      l('M100 296V312', cL, 4);
      if (nome(fit.calca, /cargo/i)) l('M56 326H72V350H54M144 326H128V350H146', cL, 4);
    }

    // ---- braços
    if (full) {
      const rel = fit.relogio;
      [0, 1].forEach((i) => {
        const X = (x) => (i ? 200 - x : x);
        f(`M${X(28)} 280C${X(20)} 296 ${X(26)} 312 ${X(38)} 312C${X(52)} 312 ${X(54)} 296 ${X(50)} 280Z`, skin);
        l(`M${X(38)} 300V310`, skS, 4);
        if (manga) { f(`M${X(58)} 178C${X(34)} 186 ${X(24)} 216 ${X(21)} 282L${X(53)} 286L${X(66)} 214Z`, top); l(`M${X(23)} 270L${X(53)} 273`, tL, 4); }
        else { f(`M${X(40)} 220L${X(26)} 284L${X(51)} 288L${X(62)} 220Z`, skin); f(`M${X(60)} 178C${X(36)} 184 ${X(28)} 202 ${X(22)} 236L${X(58)} 244L${X(68)} 210Z`, top); }
        if (i && rel) { f(`M${X(23)} 270L${X(53)} 274L${X(52)} 288L${X(22)} 284Z`, tinta(rel.cor || '#bbb')); s(bola(X(38), 279, 4), '#fff'); }
        if (!i && nome(fit.anel, /^anel/i)) s(bola(X(46), 304, 4), fit.anel.cor);
      });
      f(fem ? 'M74 174C56 178 48 186 48 200L56 252L50 294H150L144 252L152 200C152 186 144 178 126 174Z' : 'M74 174C54 178 45 186 46 204L50 294H150L154 204C155 186 146 178 126 174Z', top);
      s('M128 178C146 180 151 190 150 204L147 290H120C130 250 132 214 128 178Z', tS);
    } else {
      f(fem ? 'M74 176C44 182 28 200 24 262H176C172 200 156 182 126 176Z' : 'M74 174C38 180 18 200 14 262H186C182 200 162 180 126 174Z', top);
      s('M132 180C162 188 176 206 179 262H128C140 232 142 206 132 180Z', tS);
      l('M44 226L40 250M156 226L160 250', tL, 5);
    }
    // ---- peça de cima: detalhes
    const base = full ? 291 : 250;
    if (jaq) {
      const inner = tinta((fit.camiseta || {}).cor || '#f7f7f2');
      s(`M80 176H120L112 ${base}H88Z`, inner);
      l(`M80 178L88 ${base}M120 178L112 ${base}`, INK, 6);
      if (nome(fit.jaqueta, /puffer/i)) l('M52 214L82 220M50 240L84 246M54 268L86 272M148 214L118 220M150 240L116 246M146 268L114 272', INK, 5);
      else { s('M76 172L62 190L84 222L90 184Z', luz(top)); s('M124 172L138 190L116 222L110 184Z', top); l('M76 172L62 190L84 222M124 172L138 190L116 222', INK, 5); if (nome(fit.jaqueta, /jeans/i)) l('M54 234H76M124 234H146', '#e0a84a', 4); }
    } else if (moletom) {
      f('M66 176C74 194 90 202 100 202S126 194 134 176L146 186C136 212 116 222 100 222S64 212 54 186Z', top);
      l('M84 218L82 242M116 218L118 242', lum(top) > 0.6 ? INK : '#f7f7f2', 5);
      if (full) l('M66 288L74 260H126L134 288', tL, 5);
    } else {
      l('M72 178C78 204 122 204 128 178', tL, 5);
      if (nome(fit.camiseta, /picha/i)) l('M70 226L92 216L74 246L100 236M106 220V244L128 222M112 234L130 242', '#aa1b85', 6);
      if (nome(fit.camiseta, /time/i)) l(`M62 184V${base}M138 184V${base}`, '#f7f7f2', 7);
    }

    // ---- bolsa transversal
    if (fit.bolsa) { const b = tinta(fit.bolsa.cor); l(`M66 180L138 ${full ? 262 : 244}`, INK, 15); l(`M66 180L138 ${full ? 262 : 244}`, b, 8); f(full ? 'M106 246L152 238L156 272L112 280Z' : 'M112 230L160 222L164 262L116 262Z', b); l(full ? 'M112 258L152 251' : 'M118 243L158 236', costura(b), 4); }

    // ---- cabelo de trás
    const nuvem = (pts) => pts.forEach(([x, y, r]) => f(bola(x, y, r), hair)) || pts.forEach(([x, y, r]) => s(bola(x, y, r - 1), hair));
    if (hs === 2) nuvem([[52, 104, 18], [46, 80, 20], [148, 104, 18], [154, 80, 20], ...(cap ? [] : [[56, 54, 22], [80, 38, 22], [120, 38, 22], [144, 54, 22], [100, 34, 20], [100, 68, 40]])]);
    if (hs === 3) { f(`M56 92C52 40 76 ${cap ? 40 : 28} 100 ${cap ? 40 : 28}S148 40 144 92C147 128 148 162 154 198L142 192L136 208L122 196V170H78V196L64 208L58 192L46 198C52 162 53 128 56 92Z`, hair); l('M62 124L58 178M138 124L142 178M70 158L68 192M130 158L132 192', hrL, 4); }
    if (hs === 5) [[48, -4], [152, 4]].forEach(([x, dx]) => { for (let i = 3; i >= 0; i--) f(bola(x + dx * i, 120 + i * 21, 12 - i), hair); s(bola(x + dx * 3, 183, 5), '#aa1b85'); l(`M${x - 5 + dx} 141H${x + 5 + dx}M${x - 5 + dx * 2} 162H${x + 5 + dx * 2}`, hrL, 3); });

    // ---- pescoço e cabeça
    f(fem ? 'M84 140V178C88 190 112 190 116 178V140Z' : 'M80 140V178C86 192 114 192 120 178V140Z', skin);
    s(fem ? 'M88 150H113V166C104 172 94 168 88 160Z' : 'M84 150H117V168C104 174 92 168 84 160Z', skS);
    if (hs !== 3) { f(bola(60, 104, 10), skin); f(bola(140, 104, 10), skS); }
    f(fem ? 'M62 82C62 54 80 42 100 42S138 54 138 82L136 112C134 134 116 156 100 158C84 156 66 134 64 112Z' : 'M62 82C62 54 80 42 100 42S138 54 138 82L137 118C136 142 118 158 100 158C82 158 64 142 63 118Z', skin);
    s(fem ? 'M124 50C132 58 135 68 134 82L132 112C130 131 114 152 101 154C112 142 122 128 121 106C120 92 112 84 124 50Z' : 'M124 50C132 58 135 68 134 82L133 118C132 139 116 154 101 154C114 144 122 130 121 108C120 92 112 84 124 50Z', skS);

    // ---- rosto (estêncil)
    const sob = lum(hair) > 0.55 ? mix(hair, '#12061a', 0.55) : mix(hair, INK, 0.5);
    s('M70 100Q82 90 95 101L93 108Q82 113 71 107Z', '#fff'); s('M130 100Q118 90 105 101L107 108Q118 113 129 107Z', '#fff');
    const cara = opt.cara || ''; // expressão: feliz, triste
    s(bola(84, cara === 'triste' ? 105 : 103, 5.5), INK); s(bola(116, cara === 'triste' ? 105 : 103, 5.5), INK); l('M68 101Q82 89 96 101M132 101Q118 89 104 101', INK, 5.5);
    if (fem) l('M69 101L63 96M131 101L137 96', INK, 4.5);
    s(fem ? 'M69 87Q82 78 94 86L93 90Q82 84 70 90Z M131 87Q118 78 106 86L107 90Q118 84 130 90Z' : 'M67 89L93 83L95 91L69 95Z M133 89L107 83L105 91L131 95Z', sob);
    l('M101 104L96 123Q101 128 108 124', INK, 4.5);
    if (nome(fit.anel, /grillz/i)) { s('M82 134Q100 140 118 134Q114 149 100 149Q86 149 82 134Z', INK); s('M87 138Q100 142 113 138L110 144Q100 146 90 144Z', fit.anel.cor); }
    else if (cara === 'feliz') { s('M82 133Q100 139 118 133Q114 152 100 152Q86 152 82 133Z', INK); s('M87 137.5Q100 141.5 113 137.5L111 142Q100 145 89 142Z', '#fff'); }
    else if (cara === 'triste') l('M86 145Q100 134 114 145', INK, 5);
    else if (fem) { s('M84 137Q93 130 100 134Q107 130 116 137Q109 148 100 148Q91 148 84 137Z', mix(skin, '#8a0f4c', 0.62)); l('M84 137Q100 141 116 137', INK, 3.5); }
    else { l('M84 137Q101 143 116 135', INK, 5); l('M94 148H107', skS, 4); }

    // ---- cabelo da frente
    const lateral = 'M61 74L60 104L68 98L70 78Z M139 74L140 104L132 98L130 78Z';
    if (cap) { if (hs !== 4) f(lateral, hair); }
    else if (hs === 0) { f('M60 96C54 54 74 34 100 34S146 54 140 96L133 90L131 74L122 67H79L69 75L67 90Z', hair); s('M72 58C78 46 90 42 102 42L98 48C88 49 80 53 76 62Z', hrL); }
    else if (hs === 1) { f('M58 98C42 78 46 48 68 42C72 24 100 18 114 28C138 22 158 48 148 72C150 84 146 92 141 98L134 86C132 78 126 74 116 78C108 68 98 82 86 72C78 82 70 78 66 88Z', hair); l('M66 60C70 48 80 44 88 46M102 40C114 36 126 42 128 52M84 60C90 54 98 54 102 58', hrL, 5); }
    else if (hs === 2) { s('M53 91C52 48 76 30 100 30S148 48 147 91L139 90C132 77 120 72 100 72S68 77 61 90Z', hair); l('M60 90C68 77 80 72 100 72S132 77 140 90', INK, 7); l('M58 62Q62 48 72 44M88 34Q98 28 108 32M128 46Q138 50 140 60M80 58Q86 52 94 54', hrL, 5); }
    else if (hs === 3) { s('M100 31C74 31 57 44 57 92L58 118C68 104 72 84 100 56C128 84 132 104 142 118L143 92C143 44 126 31 100 31Z', hair); l('M62 116C70 100 74 82 100 56C126 82 130 100 138 116', INK, 7); l('M96 48C80 54 70 66 66 82M106 48C120 54 130 66 134 82', hrL, 4.5); }
    else if (hs === 4) { s('M64 88C62 58 78 45 100 45S138 58 136 88L130 74H70Z', mix(skin, hair, 0.45)); f('M80 76C74 54 72 30 88 18C102 8 126 12 134 28C126 26 122 30 130 40C121 40 119 46 126 55C118 57 118 66 120 76Q100 82 80 76Z', hair); l('M89 66C86 50 86 38 94 30M103 68C101 52 102 42 110 32', hrL, 5); }
    else { f('M60 98C54 54 74 34 100 34S146 54 140 98C134 78 122 70 100 70S66 78 60 98Z', hair); l('M100 38V68M84 40C80 48 78 58 78 70M116 40C120 48 122 58 122 70M70 52C66 60 65 68 65 78M130 52C134 60 135 68 135 78', hrL, 3.5); }

    // ---- acessórios
    const argola = nome(fit.anel, /brinco/i) || (fit.anel && !/^anel|grillz/i.test(fit.anel.nome || 'x')) || look.acc === 4;
    if (argola) { const c = (fit.anel && /brinco/i.test(fit.anel.nome || '') && fit.anel.cor) || '#f0c23b'; [57, 143].forEach((x) => { l(bola(x, 121, 8), INK, 9); l(bola(x, 121, 8), c, 4); }); }
    const corr = fit.corrente || (look.acc === 3 ? { cor: '#f0c23b' } : null);
    if (corr) {
      const d = 'M72 182C76 232 124 232 128 182', c = corr.cor || '#f0c23b';
      l(d, INK, 13); l(d, c, 7); l(d, sombra(c), 7, ' stroke-dasharray="2.5 7"');
      if (nome(corr, /pingente/i)) { f('M82 212H118V222L100 236H118V248H82V238L100 224H82Z', c); } else { l(bola(100, 224, 8), INK, 7); s(bola(100, 224, 8), c); }
    }
    if (fit.oculos || look.acc === 2) {
      const o = fit.oculos || {}, lente = tinta(o.cor || '#15121a'), jul = nome(o, /juliet/i);
      l('M62 98L70 97M138 98L130 97', INK, 6);
      [0, 1].forEach((i) => { const X = (x) => (i ? 200 - x : x); arte.push(`<path d="${jul ? `M${X(66)} 94L${X(94)} 98L${X(92)} 110L${X(76)} 113L${X(66)} 106Z` : `M${X(66)} 92H${X(96)}L${X(94)} 108Q${X(92)} 115 ${X(82)} 115Q${X(68)} 115 ${X(67)} 104Z`}" fill="${lente}" stroke="${INK}" stroke-width="6"/>`); });
      l('M94 98H106', INK, 6); l('M74 107L82 97M112 107L120 97', lum(lente) > 0.6 ? '#fff' : luz(lente), 5);
    }
    if (cap) {
      const c = tinta(cap.cor || '#aa1b85'), cs = sombra(c), cl = lum(c) > 0.5 ? INK : '#f7f7f2';
      if (nome(cap, /gorro/i)) { f('M59 80C52 44 72 22 100 22S148 44 141 80Z', c); l('M80 30L76 62M100 26V62M120 30L124 62', cs, 5); f('M55 66C84 58 116 58 145 66L146 88C116 80 84 80 54 88Z', c); l('M72 66V80M86 64V77M100 63V77M114 64V77M128 66V80', cs, 4); }
      else {
        f('M60 80C52 42 72 22 100 22S148 42 140 80Z', c); s('M122 28C140 38 144 58 137 78H120C128 60 128 42 122 28Z', cs);
        if (nome(cap, /trucker/i)) s('M76 32C86 26 114 26 124 32L128 72H72Z', '#f7f7f2');
        l('M88 40H112L90 58H113', nome(cap, /trucker/i) ? c : cl, 6);
        f('M54 74C80 62 120 62 146 74L158 90C122 78 78 78 42 90Z', c); s('M60 78C84 69 116 69 140 78L147 83C118 74 82 74 53 83Z', cs);
      }
    }
    if (look.cartola) { f('M62 70L56 12Q100 4 144 12L138 70Z', '#191420'); s('M60 50Q100 60 140 50L138 72H62Z', '#aa1b85'); l('M70 22L73 44', '#4a4256', 5); f('M32 76Q38 64 62 68Q100 78 138 68Q162 64 168 76Q140 92 100 92T32 76Z', '#191420'); }
    return `<svg viewBox="0 0 200 ${full ? 420 : 248}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Avatar" stroke-linejoin="round" stroke-linecap="round">` +
      `<path d="${sil.join('')}" fill="#fff" stroke="#fff" stroke-width="19"/>${arte.join('')}</svg>`;
  }

  // ---------- beijo: duas pessoas de perfil, olhos fechados ----------
  function perfil(look, fit) {
    look = look || {}; fit = fit || {};
    const skin = look.skin || '#c98b5e', skS = sombra(skin), hair = tinta(look.hair || '#111'), hrL = luz(hair), hs = (look.hs || 0) % 6;
    const top = tinta((fit.jaqueta || fit.moletom || fit.camiseta || {}).cor || look.top || '#222'), cap = fit.bone || (look.acc === 1 ? { cor: '#aa1b85' } : null);
    const sil = [], arte = [], f = (d, c) => { sil.push(d); arte.push(`<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="7"/>`); };
    const s = (d, c) => arte.push(`<path d="${d}" fill="${c}"/>`), l = (d, c, w) => arte.push(`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`);
    const bola = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
    if (hs === 3) f('M124 44C76 36 60 74 62 120C62 170 52 200 44 236L72 230L84 242L112 226L122 120Z', hair);
    if (hs === 5) for (let i = 4; i >= 0; i--) f(bola(74 - i * 4, 138 + i * 20, 12 - i), hair);
    if (hs === 2) f(bola(104, 82, 58), hair);
    f('M100 140L94 216H152L150 176Z', skin); s('M112 160L150 178L151 192C132 192 116 180 112 160Z', skS);
    f('M12 310C10 246 52 212 92 202C108 216 136 216 152 204C178 212 192 250 194 310Z', top); s('M152 206C176 214 190 250 191 307H160C168 270 164 234 152 206Z', sombra(top));
    f('M122 46C152 46 174 60 177 84L176 96L194 121Q196 129 186 130L186 135Q200 139 196 146Q200 153 191 158L188 164Q192 182 174 186C154 189 138 182 126 166C96 160 80 136 80 104C80 68 96 46 122 46Z', skin);
    s('M118 150C132 172 152 184 172 182C154 186 140 180 128 164Z', skS); s('M186 137Q199 140 194 146Q198 152 189 157Q184 147 186 137Z', mix(skin, '#8a0f4c', 0.62));
    f(bola(114, 120, 10), skin); s(bola(150, 134, 9), mix(skin, '#f04c7c', 0.3));
    l('M146 104Q157 114 169 104', INK, 5.5); l('M145 90Q156 82 170 87', mix(hair, INK, 0.5), 7);
    if (cap) { const c = tinta(cap.cor || '#aa1b85'); if (hs !== 4) f('M82 92L80 130L98 134L104 104Z', hair); f('M176 80C176 34 142 22 116 24C82 26 70 52 74 92C104 76 144 74 176 80Z', c); f('M84 86C62 84 40 92 32 104C50 110 72 106 90 98Z', sombra(c)); }
    else if (hs === 2) { f('M172 74C160 58 136 58 126 74L118 104L100 128C70 118 62 70 92 50C120 28 164 40 172 74Z', hair); l('M84 62Q96 44 116 40', hrL, 5); }
    else if (hs === 4) { s('M84 116C78 70 98 50 122 50L132 72L114 104Z', mix(skin, hair, 0.45)); f('M176 72C178 40 168 18 136 10C110 6 88 18 80 40C92 38 100 44 98 54C120 50 150 52 176 72Z', hair); }
    else if (hs === 3) { f('M176 76C166 40 118 28 88 50C66 70 64 120 66 160L104 150L106 112L126 78C144 66 162 66 176 76Z', hair); l('M84 80Q78 110 80 146', hrL, 5); }
    else if (hs === 1) { [[84, 110, 18], [82, 80, 22], [100, 54, 24], [130, 42, 22], [156, 54, 18]].forEach(([x, y, r]) => f(bola(x, y, r), hair)); s('M84 112L90 60L130 44L160 58L128 78L108 108Z', hair); l('M96 60Q110 46 128 46', hrL, 5); }
    else { f('M177 80C172 38 118 24 88 48C62 68 66 110 84 136L104 132L106 108L126 78C144 70 162 70 177 80Z', hair); l('M90 66Q104 48 126 46', hrL, 5); }
    return { sil: sil.join(''), arte: arte.join('') };
  }
  function beijo(a, fa, b, fb) {
    const A = perfil(a, fa), B = perfil(b, fb), g = (cls, tr, p) => `<g class="${cls}"><g transform="${tr}">${p}</g></g>`, tA = 'translate(3 0)', tB = 'matrix(-1 0 0 1 397 0)';
    const br = (p) => `<path d="${p.sil}" fill="#fff" stroke="#fff" stroke-width="19"/>`;
    return '<svg viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">' + g('bj-b', tB, br(B)) + g('bj-a', tA, br(A)) + g('bj-b', tB, B.arte) + g('bj-a', tA, A.arte) + '</svg>';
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
