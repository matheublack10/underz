/* UNDERZ — pintura do avatar (cópia fiel do painel de personalização, só embrulhada numa função para também rodar em segundo plano) */
window.UZ_PINTURA = function (window) {
// Pinta a avatar em camadas: cabelo de trás, corpo, barba, cabelo da frente. Cada peça = { x, y, w, h, d } (RGBA empilhado).
(function () {
  const TINTA = [20, 17, 15], rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // disfarce: a parte de baixo do corte clareia conforme a tonalidade, de 10% no preto a 30% nos cabelos claros
  function tomDisfarce(c) { const luz = c[0] * .3 + c[1] * .59 + c[2] * .11; if (luz > 230) return c.map(v => v * .8); const m = .1 + .2 * Math.min(1, Math.max(0, (luz - 36) / 144)); return c.map(v => v + (255 - v) * m); }
  // sombra e brilho da pele: a sombra puxa para o quente; nas peles escuras o brilho é mais contido
  function tonsPele(c) { const l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, b = .16 + .34 * l; return [[c[0] * (.70 + .15 * l), c[1] * (.60 + .16 * l), c[2] * (.58 + .16 * l)], c.map((v, i) => v + ([255, 246, 232][i] - v) * b)]; }
  // olhos: sombra da pálpebra, clarão embaixo da íris e ponto de luz branco; parte = 2 (branco) ou 4 (íris)
  function tomOlho(c, parte, s, b, k) { const l = (c[0] * .3 + c[1] * .59 + c[2] * .11) / 255, claro = parte === 2 || l > .9, e = claro ? [.75, .77, .83] : [.5 + .2 * l, .5 + .2 * l, .54 + .2 * l]; if (parte === 4 && l > .9) c = c.map((v, q) => v * [.87, .89, .94][q]);   // íris branca: um cinza bem claro, para o ponto de luz aparecer
    return c.map((v, q) => { v += (255 - v) * (l > .9 ? .5 : .32) * k * (1 - s); v *= 1 - s + s * e[q]; return v + (255 - v) * b; }); }
  // sombra e brilho de cabelo e barba: cor clara brilha mais e escurece menos
  function tingidor(sc, cor) { if (!sc) return (i, r, g, b) => [r, g, b]; const l = (cor[0] * .3 + cor[1] * .59 + cor[2] * .11) / 255, esc = [.60 + .20 * l, .56 + .22 * l, .58 + .23 * l], bri = .13 + .37 * l; return (i, r, g, b) => { const s = sc[i] / 255, k = sc[i + 1] / 255 * bri; return [r, g, b].map((v, q) => v * (1 - s + s * esc[q]) + (255 - v) * k); }; }
  // o chapéu prende o cabelo: nada aparece acima da borda; dos lados o volume sai de baixo da aba, com contorno
  function cortaCabelo(p, W, H, ox, oy) {
    const m = new Uint8Array(W * H), base = new Float32Array(p.w).fill(-1);
    for (let x = 0; x < p.w; x++) for (let y = p.h - 1, k; y >= 0; y--) if (p.d[k = (y * p.w + x) * 4 + 3] > 127) { if (base[x] < 0) base[x] = y + p.y; if (p.d[k - 3 + p.w * p.h * 4] < 128) { base[x] = y + p.y; break; } }   // a borda que vale é a da frente: o interior da aba fica atrás da cabeça
    let a = 0, b = p.w - 1; while (base[a] < 0) a++; while (base[b] < 0) b--;
    let ca = 0; for (let k = 0; k < 30; k++) if (base[a + k] > base[a + ca] + 1) ca = k;   // canto de baixo do chapéu: até ele, o cabelo de fora também ganha contorno
    const ya = Math.max(...base.slice(a, a + 14), base[a + ca] - 3), yb = Math.max(...base.slice(b - 13, b + 1)), cai = d => d * .45 + d * d * .006;
    for (let x = 0; x < W; x++) { const X = x + ox - p.x, dentro = X >= a && X <= b, lim = (X < a + Math.max(8, ca) ? Math.max(dentro ? base[X] : 0, ya - 4 + cai(Math.max(0, a - X))) : X > b - 8 ? Math.max(dentro ? base[X] : 0, yb - 4 + cai(Math.max(0, X - b))) : base[X]) - oy, tr = dentro && X >= a + ca ? 0 : 5.5 * Math.hypot(1, .45 + .012 * Math.max(a - X, X - b));
      for (let y = 0; y < H && y < lim + tr; y++) m[y * W + x] = y < lim - (dentro && X >= a + ca ? 3 : 0) ? 1 : dentro && X >= a + ca ? 0 : 2; }
    if (p.virado) for (const i of vaoChapeu(p)) { const x = i % p.w + p.x - ox, y = (i / p.w | 0) + p.y - oy; for (let b = -3; b <= 3; b++) for (let c = -3; c <= 3; c++) if (x + c >= 0 && x + c < W && y + b >= 0 && y + b < H) m[(y + b) * W + x + c] = 0; }
    return m;
  }
  // boné virado para trás: pelo vão em cima da regulagem aparece o cabelo, não a testa
  function vaoChapeu(p) {
    return p.vao ??= (() => { const n = p.w * p.h, v = new Uint8Array(n), r = []; for (let i = 0; i < n; i++) if (p.d[i * 4 + 3] > 127) v[i] = 1;
      for (let s = 0; s < n; s++) { if (v[s]) continue; const f = [s]; v[s] = 1; let fora = false; for (let q = 0; q < f.length; q++) { const i = f[q], x = i % p.w; if (!x || x === p.w - 1 || i < p.w || i >= n - p.w) fora = true; for (const j of [x ? i - 1 : -1, x < p.w - 1 ? i + 1 : -1, i - p.w, i + p.w]) if (j >= 0 && j < n && !v[j]) { v[j] = 1; f.push(j); } } if (!fora && f.length > 1500) for (const i of f) r.push(i); }
      return r; })();
  }
  // pedacinho de cabelo solto debaixo do chapéu (menos de 420 px à vista): sai junto com a parte de dentro
  function tiraTocos(corte, cab, corpo, p, W, H, ox, oy) {
    const n = cab.w * cab.h * 4, m = p.w * p.h * 4, v = new Uint8Array(W * H), em = (q, X, Y) => { const x = X + ox - q.x, y = Y + oy - q.y; return x < 0 || y < 0 || x >= q.w || y >= q.h ? -1 : (y * q.w + x) * 4; };
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) { const k = Y * W + X, i = em(cab, X, Y); if (i < 0 || corte[k] === 1) continue; const j = em(corpo, X, Y), corpoAqui = j >= 0 && corpo.d[j + 1] > 127;
      if (Math.max(cab.d[i], cab.d[i + 2]) < 40 && (corpoAqui || Math.max(cab.d[n + i], cab.d[i + 1]) < 40)) continue; const h = em(p, X, Y); if (h >= 0 && p.d[h + 3] > 127 && (p.d[m + h] < 128 || !corpoAqui)) continue; v[k] = 1; }
    for (let s = 0; s < v.length; s++) if (v[s] === 1) { const f = [s]; v[s] = 2; for (let q = 0; q < f.length; q++) { const k = f[q], x = k % W; for (const j of [x ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W]) if (j >= 0 && j < v.length && v[j] === 1) { v[j] = 2; f.push(j); } } if (f.length < 420) for (const k of f) corte[k] = 1; }
  }
  // cabelos femininos que passam por cima ou na frente da orelha; e, em cada óculos, a linha [x, y] onde o cabo encontra a armação
  const NA_ORELHA = [2, 3, 7, 10, 11], CABO = {
    61: [[291, 350], [289, 370], [279, 377], [280, 380], [285, 388], [281, 408]], 62: [[288, 350], [288, 365], [289, 376], [292, 387], [298, 402]], 63: [[297, 350], [296, 362], [291, 373], [293, 386], [299, 391]],
    64: [[300, 350], [306, 405]], 65: [[303, 362], [297, 375], [292, 388], [292, 397], [296, 405]], 66: [[262, 340], [259, 361], [268, 365], [274, 371], [275, 380], [264, 395]],
    67: [[290, 345], [290, 365], [291, 375], [299, 388], [309, 404]], 68: [[295, 350], [296, 368], [303, 400]], 69: [[285, 350], [285, 410]], 70: [[262, 345], [264, 360], [267, 370], [297, 400], [303, 410]],
    193: [[285, 350], [285, 410]], 194: [[299, 350], [299, 369], [305, 389], [307, 397], [309, 405], [311, 412], [315, 420], [320, 428], [329, 436], [347, 440]], 195: [[297, 350], [297, 366], [306, 389], [310, 397], [314, 405], [319, 412], [324, 420], [331, 428], [342, 436], [350, 440]], 196: [[335, 373], [318, 380], [310, 389], [307, 397], [308, 405], [310, 412], [315, 420], [323, 428], [336, 436], [350, 440]], 197: [[306, 350], [307, 378], [309, 389], [311, 401], [313, 408], [316, 416], [320, 424], [323, 428]], 198: [[296, 350], [296, 369], [304, 389], [308, 397], [312, 405], [317, 412], [322, 420], [329, 428], [339, 436], [357, 444]], 199: [[327, 369], [317, 376], [311, 384], [309, 393], [309, 408], [312, 416], [316, 424], [323, 432], [336, 440], [349, 444]],
    71: [[291, 350], [292, 365], [293, 383], [298, 394]], 72: [[296, 365], [292, 383], [290, 392], [292, 405]], 73: [[294, 350], [296, 372], [303, 397]], 74: [[291, 350], [291, 378], [297, 390], [302, 400]],
    75: [[294, 350], [294, 380], [303, 395]], 76: [[308, 350], [307, 375], [300, 388], [291, 400], [298, 420]], 77: [[296, 345], [295, 361], [291, 380], [290, 425]] };
  // cabelos com mecha caída no rosto, que passa por cima dos óculos: a partir de qual x (0 = o cabelo todo; no 12 só a mecha da direita)
  const CAIDO = { 7: 0, 10: 0, 11: 0, 12: 430 };
  // trança da direita do cabelo 10: borda reta onde os óculos param [y, x até esse y] (a borda desenhada tem falhas)
  const BORDA = { 10: [[375, 538], [9999, 530]] };
  // cabelos masculinos curtos: debaixo do chapéu não sobra ponta solta fora da cabeça [x mínimo, x máximo]
  const RENTE_M = { 2: [203, 999], 3: [203, 999], 8: [0, 504], 9: [203, 504] };
  window.cabeloRente = (cabelo, genero, chapeu) => genero !== 'masculino' ? null : chapeu >= 1101 && chapeu <= 1106 && { 8: [152, 504], 12: [203, 999] }[cabelo] || RENTE_M[cabelo] || null;   // 1101 a 1106: buckets, que descem até a sobrancelha
  window.bordaCabelo = cabelo => BORDA[cabelo] || null;
  window.cabeloCaido = cabelo => CAIDO[cabelo] ?? null;
  // o mesmo para os cabelos e óculos masculinos
  const NA_ORELHA_M = [6], ENTRE_MECHAS = [[267, 300]], ARMACAO_M = {
    1113: [[284, 270], [280, 300], [284, 340]], 1114: [[292, 280], [292, 310], [300, 330]], 1115: [[278, 270], [276, 325]], 1116: [[285, 270], [279, 310]], 1117: [[281, 330]], 1118: [[269, 305], [281, 318]], 1119: [[271, 305], [281, 320]],
    1120: [[284, 285], [281, 300], [278, 325]], 1121: [[297, 280], [289, 300], [286, 325]], 1122: [[278, 300], [286, 320]], 1123: [[294, 265], [289, 295], [283, 325], [284, 350]], 1124: [[286, 265], [284, 300], [281, 330]], 1125: [[281, 265], [279, 300], [277, 330]],
    1126: [[275, 265], [274, 330]], 1127: [[262, 280], [258, 300]], 1128: [[276, 275], [268, 305]], 1129: [[267, 270], [262, 300]], 1130: [[269, 300], [282, 306]], 1131: [[280, 300], [285, 315]], 1132: [[279, 300], [289, 315]], 1133: [[277, 300], [284, 315]],
    1134: [[313, 285], [305, 300], [303, 325]], 1135: [[284, 300], [295, 315]], 1136: [[281, 300], [290, 320]], 1137: [[270, 330]],
    1273: [[298, 283], [294, 300], [288, 330]], 1274: [[294, 288], [293, 322]] };
  window.caboEscondido = (cabelo, oculos, genero = 'feminino') => genero === 'masculino' ? cabelo === 11 ? ENTRE_MECHAS : NA_ORELHA_M.includes(cabelo) && ARMACAO_M[oculos] || null : NA_ORELHA.includes(cabelo) ? CABO[oculos] || null : null;
  // ---------- encaixe entre peças (devolvem uma cópia da peça de baixo; a arte original não muda) ----------
  const opaco = (p, x, y) => { x -= p.x; y -= p.y; if (x < 0 || y < 0 || x >= p.w || y >= p.h) return false; const i = (y * p.w + x) * 4; return p.d[i + 3] > 127 && p.d[i + p.w * p.h * 4] < 128; };
  const some = (p, i) => { const e = i + p.w * p.h * 4; p.d[i + 3] = p.d[e] = p.d[e + 1] = p.d[e + 2] = 0; }, risca = (p, i) => { p.d[i] = TINTA[0]; p.d[i + 1] = TINTA[1]; p.d[i + 2] = TINTA[2]; };
  // coluna do meio do topo da peça, entre xa e xb
  function meioTopo(p, xa, xb) { for (let y = 0; y < p.h; y++) { let n = 0; for (let x = xa; x < xb; x++) if (opaco(p, x, y + p.y)) n++; if (n > 12) { let s = 0, c = 0; for (let k = 0; k < 40; k++) for (let x = xa; x < xb; x++) if (opaco(p, x, y + p.y + k)) { s += x; c++; } return Math.round(s / c); } } return null; }
  // calçado sem posição fixa: cada pé gira em volta do calcanhar e anda até sair da boca da calça. m = [x, y, giro do pé esquerdo da tela, x, y, giro do direito] (encaixe_calcados.js); giro positivo = ponta mais alta
  const CALCANHAR = { masculino: [[275, 1700], [505, 1665], 380], feminino: [[315, 1725], [480, 1660], 400] };
  function volta(m, genero) { const [e, d, meio] = CALCANHAR[genero]; return [[e, m[0], m[1], m[2] * Math.PI / 180, x => x < meio], [d, m[3], m[4], -m[5] * Math.PI / 180, x => x >= meio]].map(([[cx, cy], dx, dy, a, lado]) => { const c = Math.cos(a), s = Math.sin(a); return { reto: !a, lado, de: (x, y) => { const u = x - cx - dx, v = y - cy - dy; return [cx + c * u + s * v, cy - s * u + c * v]; }, para: (x, y) => { const u = x - cx, v = y - cy; return [cx + dx + c * u - s * v, cy + dy + s * u + c * v]; } }; }); }
  const cubica = t => [((-.5 * t + 1) * t - .5) * t, (1.5 * t - 2.5) * t * t + 1, ((-1.5 * t + 2) * t + .5) * t, (.5 * t - .5) * t * t];
  window.moveCalcado = function (p, m, genero) {
    const pes = volta(m, genero), n = p.w * p.h * 4; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of pes) for (const x of [p.x, p.x + p.w]) for (const y of [p.y, p.y + p.h]) { const [a, b] = q.para(x, y); x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
    const r = { x: Math.floor(x0) - 1, y: Math.floor(y0) - 1 }; r.w = Math.ceil(x1) + 2 - r.x; r.h = Math.ceil(y1) + 2 - r.y; const N = r.w * r.h * 4; r.d = new Uint8ClampedArray(N * 2); const dentro = (q, x, y) => x >= p.x && y >= p.y && x < p.x + p.w && y < p.y + p.h && q.lado(x);
    for (const q of pes) for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) { const [u, v] = q.de(x + r.x, y + r.y); if (u < p.x - 2 || v < p.y - 2 || u > p.x + p.w + 1 || v > p.y + p.h + 1) continue; const i = (y * r.w + x) * 4, a = Math.round(u), b = Math.round(v), k = ((b - p.y) * p.w + a - p.x) * 4, ok = dentro(q, a, b);
      if (q.reto) { if (ok && p.d[k + 3]) { for (let c = 0; c < 4; c++) { r.d[i + c] = p.d[k + c]; r.d[N + i + c] = p.d[n + k + c]; } } continue; }
      const X = Math.floor(u), Y = Math.floor(v), fx = cubica(u - X), fy = cubica(v - Y), s = [0, 0, 0, 0]; for (let B = 0; B < 4; B++) for (let A = 0; A < 4; A++) { const xx = X + A - 1, yy = Y + B - 1; if (!dentro(q, xx, yy)) continue; const j = ((yy - p.y) * p.w + xx - p.x) * 4, w = fx[A] * fy[B] * p.d[j + 3]; if (!w) continue; s[3] += w; for (let c = 0; c < 3; c++) s[c] += w * p.d[j + c]; }
      if (s[3] < 2) continue; for (let c = 0; c < 3; c++) r.d[i + c] = s[c] / s[3]; r.d[i + 3] = s[3]; if (ok) for (let c = 0; c < 4; c++) r.d[N + i + c] = p.d[n + k + c]; }
    return r;
  };
  // o pé some quando há calçado. Calça comprida: tudo abaixo de y; short e calça curta: o que passar para fora do calçado
  window.peEscondido = function (p, comprida, genero) {
    if (comprida === true) return (x, y) => y > 1480; const meio = CALCANHAR[genero][2], topo = []; for (const [a, b] of [[p.x, Math.min(meio, p.x + p.w)], [Math.max(meio, p.x), p.x + p.w]]) { let l = null; const vazio = []; for (let x = a; x < b; x++) { let y = p.y + p.h - 1; while (y >= p.y && !naFrente(p, x, y)) y--; if (y < p.y) { vazio.push(x); continue; } let t = y, f = 0; for (; y >= p.y && f < 7; y--) if (naFrente(p, x, y)) { t = y; f = 0; } else f++; topo[x] = t; if (l === null) for (const v of vazio) topo[v] = t; l = t; } for (let x = b - 1; x >= a && topo[x] === undefined; x--) topo[x] = l; }
    const lado = [[-999, meio, p.x], [meio, 9999, p.x + p.w - 1]]; return (x, y) => y > (topo[x] ?? topo[x < meio ? p.x : p.x + p.w - 1] ?? 9999);
  };
  const naFrente = (p, x, y) => { if (x < p.x || y < p.y || x >= p.x + p.w || y >= p.y + p.h) return false; const i = ((y - p.y) * p.w + x - p.x) * 4; return p.d[i + 3] > 127 && p.d[i + p.w * p.h * 4] < 128; };
  // sapato aberto: o peito do pé aparece, então o pé anda junto com o sapato; do lado do calcanhar, fora da barra, a perna some
  window.pernaEscondida = function (calca, meio) { const l = [[9999, -9999], [9999, -9999]]; for (let x = calca.x; x < calca.x + calca.w; x++) { let y = calca.y + calca.h - 1; while (y > 1480 && !naFrente(calca, x, y)) y--; if (y <= 1520) continue; const q = l[x < meio ? 0 : 1]; q[0] = Math.min(q[0], x); q[1] = Math.max(q[1], x); } return (x, y) => y > 1480 && (x < meio ? x > l[0][1] - 3 : x < l[1][0] + 3); };
  window.moveCorpo = function (corpo, m, genero) { const pes = volta(m, genero), r = { ...corpo, d: new Uint8ClampedArray(corpo.d) }; if (corpo.sombra) r.sombra = { ...corpo.sombra, d: new Uint8ClampedArray(corpo.sombra.d) }; for (const [O, D] of [[corpo.d, r.d], corpo.sombra ? [corpo.sombra.d, r.sombra.d] : []]) if (O) for (let y = Math.max(0, 1480 - corpo.y); y < corpo.h; y++) for (let x = 0; x < corpo.w; x++) { const i = (y * corpo.w + x) * 4; D[i] = D[i + 1] = D[i + 2] = D[i + 3] = 0; for (const q of pes) { const [u, v] = q.de(x + corpo.x, y + corpo.y), a = Math.round(u), b = Math.round(v), k = ((b - corpo.y) * corpo.w + a - corpo.x) * 4; if (a >= corpo.x && b >= corpo.y && a < corpo.x + corpo.w && b < corpo.y + corpo.h && q.lado(a)) { if (O[k + 1] || O[k]) for (let c = 0; c < 4; c++) D[i + c] = O[k + c]; } } } return r; };
  // bota e tênis de cano alto ficam inteiros, por cima; a calça afunila e entra no cano. abertura: [x, y, x, y] das duas pontas da boca do cano, por pé
  window.calcaNaBota = function (calca, bota, abertura, meio, mao) {   // mao: até onde a mão desce; do lado de fora o afunilado só começa abaixo dela
    const fim_ = Math.max(...abertura.map(a => Math.max(a[1], a[3]))) + 90 - calca.y; if (calca.h < fim_) { const m = calca.w * calca.h * 4, M = calca.w * fim_ * 4, d = new Uint8ClampedArray(M * 2); d.set(calca.d.subarray(0, m)); d.set(calca.d.subarray(m, m * 2), M); calca = { ...calca, h: fim_, d }; }   // barra curta: espaço para o tecido continuar até o fundo da boca do cano
    const { x: X0, y: Y0, w, h } = calca, n = w * h * 4, D = calca.d, alfa = (x, y) => x < X0 || y < Y0 || x >= X0 + w || y >= Y0 + h ? 0 : D[((y - Y0) * w + x - X0) * 4 + 3], alto = Math.max(Y0, Math.min(...abertura.map(a => Math.min(a[1], a[3]))) - 340), fundo = Y0 + h, linhas = fundo - alto;
    // divisa entre as pernas: caminho de cima a baixo pelo vão ou pelo traço que separa uma da outra
    const R = 110, L = 2 * R + 1, custo = new Float32Array(L * linhas), veio = new Int8Array(L * linhas); for (let j = 0; j < linhas; j++) for (let k = 0; k < L; k++) { const x = meio - R + k, y = alto + j, i = ((y - Y0) * w + x - X0) * 4, a = alfa(x, y); let m = 0, q = 0; if (j) { m = 1e9; for (let v = -2; v <= 2; v++) if (k + v >= 0 && k + v < L && custo[(j - 1) * L + k + v] + Math.abs(v) * .2 < m) { m = custo[(j - 1) * L + k + v] + Math.abs(v) * .2; q = v; } } custo[j * L + k] = m + (a < 60 ? 0 : 1 + (D[i] * .3 + D[i + 1] * .59 + D[i + 2] * .11) / 12) + Math.abs(k - R) * .002; veio[j * L + k] = q; }
    const divisa = new Int16Array(linhas); { let k = 0; for (let q = 1; q < L; q++) if (custo[(linhas - 1) * L + q] < custo[(linhas - 1) * L + k]) k = q; for (let j = linhas - 1; j >= 0; j--) { divisa[j] = meio - R + k; k += veio[j * L + k]; } }
    const r = { ...calca, d: new Uint8ClampedArray(D), pernas: [] }; let mudou = false;
    abertura.forEach(([xe, ye, xd, yd], pe) => {
      const e = new Float32Array(linhas), d = new Float32Array(linhas), de = j => pe ? divisa[j] : X0, ate = j => pe ? X0 + w : divisa[j]; let fim = -1; const cheias = [], junta = new Float32Array(linhas);   // junta: linhas em que uma perna encosta na outra e o contorno de dentro precisa ser feito
      for (let j = 0; j < linhas; j++) { let a = null, b = null, c = 0; for (let x = de(j); x < ate(j); x++) if (alfa(x, alto + j) > 127) { a ??= x; b = x + 1; c++; } if (c > 30) fim = j; cheias.push(c); if (alfa(divisa[j] - 3, alto + j) > 60 && alfa(divisa[j] + 3, alto + j) > 60) for (let k = Math.max(0, j - 14); k < Math.min(linhas, j + 15); k++) junta[k] = Math.max(junta[k], 1 - Math.abs(k - j) / 15); if (a === null) { a = j ? e[j - 1] : xe; b = j ? d[j - 1] : xd; } e[j] = a; d[j] = b; }
      if (alto + fim < Math.max(ye, yd)) { r.pernas.push(null); return; }   // calça curta: a barra não chega na bota
      mudou = true; const larga = Math.max(...cheias.slice(Math.max(0, fim - 60), fim + 1)); let barra = fim; while (barra > 0 && cheias[barra] < larga * .85) barra--; barra -= 16; for (let j = barra + 1; j < linhas; j++) { const k = Math.max(0, 2 * barra - j); e[j] = e[k]; d[j] = d[k]; } fim = linhas - 1; barra += alto;   // daqui para baixo, se a boca do cano for mais funda que a barra, o tecido continua
      const liso = (v, f) => v.map((_, j) => { let s = 0, p = 0; for (let k = -36; k <= 36; k += 3) { const q = Math.min(fim, Math.max(0, j + k)), g = Math.exp(-k * k / f); s += v[q] * g; p += g; } return s / p; }), le = liso(e, 450), ld = liso(d, 450), pe_ = liso(e, 60), pd_ = liso(d, 60);
      // cada lado vai da largura da calça até a ponta da abertura; quanto mais larga a calça, mais longo o afunilado
      const lado = (y, alvo, s, v) => { const j = Math.min(fim, y - alto), anda = Math.max(0, s * (alvo - v[j])), H = Math.min(270, 70 + 1.5 * anda, (s > 0) === !pe ? y - mao : 270); return { alvo: anda ? alvo : v[j], y, H }; }, E = lado(ye, xe, 1, le), F = lado(yd, xd, -1, ld), peso = (q, y) => { const t = Math.min(1, Math.max(0, (y - q.y + q.H) / q.H)); return t * t; };
      const amostra = []; for (let j = Math.max(0, fim - 260); j < fim - 40; j += 4) { const i = ((alto + j - Y0) * w + Math.round(pe ? d[j] - 6 : e[j] + 5) - X0) * 4; if (D[i + 3] > 250) amostra.push([D[i] + D[i + 1] + D[i + 2], D[i], D[i + 1], D[i + 2]]); } const tinta = amostra.length ? amostra.sort((a, b) => a[0] - b[0])[amostra.length >> 2].slice(1) : TINTA;   // cor do contorno desta calça
      const T = [], topo = x => { for (let y = Math.min(ye, yd) - 40; y < bota.y + bota.h; y++) if (naFrente(bota, x, y) && naFrente(bota, x, y + 14)) return y; return null; }, tampa = {}; for (let x = Math.floor(Math.min(xe, E.alvo)) - 60; x < Math.max(xd, F.alvo) + 60; x++) tampa[x] = topo(x);
      for (let j = 0; j < linhas; j++) { const y = alto + j, a = peso(E, y), b = peso(F, y), se = le[j] + (pe_[j] - le[j]) * a, sd = ld[j] + (pd_[j] - ld[j]) * b; T.push([se + (E.alvo - se) * a, sd + (F.alvo - sd) * b, se, sd, a, b]); }
      for (let j = 0; j < linhas; j++) { const y = alto + j, [te, td, se, sd, a, b] = T[j]; if (!a && !b) continue; const ant = T[Math.max(0, j - 3)], dep = T[Math.min(linhas - 1, j + 3)], inc = k => Math.min(2.6, Math.hypot(1, ((dep[k] - dep[k + 2]) - (ant[k] - ant[k + 2])) / 6)), m = Math.min(12, (sd - se) / 4), solta = junta[j] ? Math.abs(pe ? te - se : sd - td) : 0, risco = junta[j] ? (4.5 + 4.5 * Math.min(1, solta / 6)) * Math.min(1, junta[j] * 3) * inc(pe ? 0 : 1) : 0, me = m * inc(0), md = m * inc(1), linha = (y - Y0) * w;
        const u = x => x < te + me ? se + (x - te) / (x < te ? 1 : inc(0)) : x > td - md ? sd - (td - x) / (x > td ? 1 : inc(1)) : se + m + (x - te - me) * (sd - se - 2 * m) / Math.max(1, td - te - me - md), corda = x => ye + (yd - ye) * (x - xe) / (xd - xe), x0 = de(j), x1 = ate(j);
        for (let x = x0; x < x1; x++) { const o = (linha + x - X0) * 4; r.d[o] = r.d[o + 1] = r.d[o + 2] = r.d[o + 3] = r.d[n + o] = r.d[n + o + 1] = r.d[n + o + 2] = r.d[n + o + 3] = 0; if (y > (a >= 1 || b >= 1 || x < te || x > td ? tampa[x] != null ? tampa[x] + 10 : corda(x) : 9999)) continue;
          const fundo_ = y > barra ? Math.max(alto, 2 * barra - y) : y, de_ = fundo_ === y ? linha : (fundo_ - Y0) * w; const lisa = junta[j] > .5 && solta > 1, cobre = lisa ? Math.min(1, Math.max(0, (pe ? x + .5 - te : td - x - .5) + .5)) : 1; if (!cobre || a >= 1 && x + 1 < te || b >= 1 && x > td) continue;
          const p = u(x), q = Math.max(p + .01, u(x + 1)); if (q <= x0 || p >= x1) { if (!risco) continue; } const s = [0, 0, 0, 0]; for (let k = Math.max(x0, Math.floor(p)); k < Math.min(x1, q); k++) { const g = Math.min(q, k + 1) - Math.max(p, k), i = (de_ + k - X0) * 4, v = g * D[i + 3]; if (g <= 0) continue; s[3] += v; for (let c = 0; c < 3; c++) s[c] += v * D[i + c]; } let A = s[3] / (q - p); if (A >= 2) for (let c = 0; c < 3; c++) r.d[o + c] = s[c] / s[3]; else A = 0;
          if (risco) { const v = pe ? x + .5 - te : td - x - .5, f = Math.min(1, Math.max(0, risco - v + .5)) * (lisa ? 1 : Math.min(1, Math.max(0, v + .5))); if (f) { const al = f + A / 255 * (1 - f); for (let c = 0; c < 3; c++) r.d[o + c] = (tinta[c] * f + r.d[o + c] * A / 255 * (1 - f)) / al; A = al * 255; } }
          A *= cobre; if (A < 2) continue; r.d[o + 3] = A; const k = Math.min(x1 - 1, Math.max(x0, Math.round((p + q) / 2 - .5))), i = n + (de_ + k - X0) * 4; if (y < Math.min(ye, yd) - 60) for (let c = 0; c < 4; c++) r.d[n + o + c] = D[i + c]; } }   // perto do cano a calça inteira fica na frente da perna
      r.pernas.push({ alto, T, fim: Math.max(ye, yd) });
    });
    return mudou ? r : calca;
  };
  // perna dentro da calça que entrou na bota: some o que passaria para fora da calça e tudo o que está dentro do cano
  window.pernaNaBota = (calca, meio) => (x, y) => { const q = calca.pernas[x < meio ? 0 : 1]; if (!q || y < q.alto) return false; const t = q.T[y - q.alto]; return !t || y > q.fim + 60 || t[4] > 0 && x < t[0] + 4 || t[5] > 0 && x > t[1] - 4; };
  // a barra da camisa esconde o que a peça de baixo tem acima dela, dos lados; o corte ganha contorno. corpo: onde há pele por baixo, nada é escondido
  window.sobBarra = function (cima, baixo, corpo) {
    const r = { ...baixo, d: new Uint8ClampedArray(baixo.d) }, xa = -60, xb = 900, xc = meioTopo(baixo, xa, xb), b = {}, grosso = 5; if (xc == null) return r;
    const fim = x => { for (let y = cima.y + cima.h - 1; y >= cima.y; y--) if (opaco(cima, x, y)) return y; return null; }; let e = xc, d = xc; if ((b[xc] = fim(xc)) == null) return r;
    for (let q; e > xa && (q = fim(e - 1)) != null && Math.abs(q - b[e]) <= 10; ) b[--e] = q; for (let q; d < xb && (q = fim(d + 1)) != null && Math.abs(q - b[d]) <= 10; ) b[++d] = q;
    if (d - e < 60) return r;   // laço ou tira solta não é barra
    const pe = Math.min(e + 18, xc), pd = Math.max(d - 18, xc);
    for (let x = Math.max(xa, r.x); x < Math.min(xb, r.x + r.w); x++) { const fora = x < pe || x > pd, lim = Math.round(x < pe ? b[pe] + .5 * Math.max(0, e - x) : x > pd ? b[pd] + .5 * Math.max(0, x - d) : b[x]); let tinha = false;
      for (let y = r.y; y < r.y + r.h && y < lim + grosso; y++) { if (opaco(cima, x, y)) continue; const i = ((y - r.y) * r.w + x - r.x) * 4; if (y < lim) { const X = x - corpo.x, Y = y - corpo.y; if (X >= 0 && Y >= 0 && X < corpo.w && Y < corpo.h && corpo.d[(Y * corpo.w + X) * 4 + 1] > 127) continue; if (y > lim - 4 && baixo.d[i + 3] > 127) tinha = true; some(r, i); } else if (fora && tinha) risca(r, i); } }
    return r;
  };
  const temCinto = p => p.cinto ??= (() => { const m = p.w * p.h * 4, l = []; for (let x = 0; x < p.w; x++) { let s = 0, c = 0; for (let y = 0; y < p.h; y++) if (p.d[m + (y * p.w + x) * 4 + 1] > 127) { s += y; c++; } if (c > 6) l.push([x + p.x, s / c + p.y]); } return l.length < 40 ? [] : [l.slice(0, 15), l.slice(-15)].map((q, k) => [k ? q[q.length - 1][0] : q[0][0], Math.round(q.reduce((a, v) => a + v[1], 0) / q.length)]); })();
  window.temCinto = p => temCinto(p).length > 0;
  // camisa por dentro da calça com cinto: a sobra do pano termina na linha do cinto
  window.porDentro = function (camisa, calca, manga = false) {   // manga: a camisa tem manga comprida; o que vem depois do vão entre o tronco e o braço não é cortado. Manga larga, sem vão: lista [y, esquerda, direita] com os limites do tronco
    const r = { ...camisa, d: new Uint8ClampedArray(camisa.d) }, [[xe, ye], [xd, yd]] = temCinto(calca);
    const vao = []; if (Array.isArray(manga)) for (let y = r.y, k = 0; y < r.y + r.h; y++) { while (k < manga.length - 2 && y > manga[k + 1][0]) k++; const a = manga[k], b = manga[Math.min(k + 1, manga.length - 1)], f = b[0] > a[0] ? Math.max(0, Math.min(1, (y - a[0]) / (b[0] - a[0]))) : 0; vao[y] = [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; }
    else if (manga) for (let y = r.y; y < r.y + r.h; y++) { let a = (xe + xd) >> 1, b = a; while (opaco(camisa, a, y)) a--; while (opaco(camisa, b, y)) b++; vao[y] = [a, b]; }
    for (let x = r.x; x < r.x + r.w; x++) { const f = Math.max(xe + 4 - x, x - xd + 4); if (f <= 0 || f > 110) continue; const lim = Math.round((x < xe + 4 ? ye : yd) + 6 - .3 * f - .004 * f * f); const pano = opaco(camisa, x, lim); for (let y = lim - 5; y < r.y + r.h; y++) { if (y < r.y || manga && (x < vao[y][0] || x > vao[y][1])) continue; const i = ((y - r.y) * r.w + x - r.x) * 4; if (y >= lim) some(r, i); else if (pano) risca(r, i); } }
    // abaixo do cinto não sobra pano: ele apareceria atrás da mão
    for (let x = Math.max(r.x, xe, calca.x); x < Math.min(r.x + r.w, xd, calca.x + calca.w); x++) { let y = calca.y + calca.h - 1; const m = calca.w * calca.h * 4 + 1; while (y >= calca.y && calca.d[m + ((y - calca.y) * calca.w + x - calca.x) * 4] < 128) y--; if (y < calca.y) continue; for (y = Math.max(y + 1, r.y); y < r.y + r.h; y++) if (!manga || x >= vao[y][0] && x <= vao[y][1]) some(r, ((y - r.y) * r.w + x - r.x) * 4); }
    return r;
  };
  // brincos: o cabelo que cobre a orelha esconde o brinco inteiro [x mínimo, x máximo que aparece]
  const BRINCO = { feminino: { 2: null, 3: null, 10: null, 11: [400, 999], 4: [0, 400], 5: [0, 400], 7: [0, 400], 12: [0, 400] }, masculino: { 6: null, 11: null } };
  window.brincoVisivel = (cabelo, genero) => { const b = BRINCO[genero][cabelo]; return b === undefined ? [0, 9999] : b || [1, 0]; };
  window.pintarAvatar = function (o, W, H, corpo, cab, pele, corCabelo, ox = 0, oy = 0, barba = null, corBarba = corCabelo, roupa = null, corSobrancelha = corCabelo, corOlhos = '#ffffff') {   // ox, oy: canto do recorte
    const pel = rgb(pele), cor = rgb(corCabelo), tom = tomDisfarce(cor), partes = [pel, pel, [255, 255, 255], rgb(corSobrancelha), rgb(corOlhos)];
    let veta = null; const por = (z, r, g, b, a) => { if (a <= 0 || veta && veta(z)) return; if (a >= 1) { o[z] = r; o[z + 1] = g; o[z + 2] = b; o[z + 3] = 255; return; } const f = o[z + 3] / 255 * (1 - a), t = f + a; o[z] = (o[z] * f + r * a) / t; o[z + 1] = (o[z + 1] * f + g * a) / t; o[z + 2] = (o[z + 2] * f + b * a) / t; o[z + 3] = t * 255; };
    const cada = (p, fn) => { for (let y = 0; y < p.h; y++) { const Y = y + p.y - oy; if (Y < 0 || Y >= H) continue; for (let x = 0; x < p.w; x++) { const X = x + p.x - ox; if (X >= 0 && X < W) fn((y * p.w + x) * 4, (Y * W + X) * 4); } } };
    const n = cab ? cab.w * cab.h * 4 : 0, apaga = cab ? new Uint8Array(W * H) : null, limpa = cab ? new Uint8Array(W * H) : null;   // limpa: traço do corpo que o cabelo esconde
    // roupa: { tras, frente, cinto, depois, oculos, topo } = listas de peças; chapeu = peça que prende o cabelo
    const tras = p => cada(p, (i, z) => { const a = p.d[i + 3], e = i + p.w * p.h * 4; if (a && (p.d[e] || p.d[e + 2])) por(z, p.d[i], p.d[i + 1], p.d[i + 2], p.d[e + 2] ? 1 : a / 255); });
    const frente = p => cada(p, (i, z) => { const a = p.d[i + 3], e = i + p.w * p.h * 4; if (a && p.d[e] < 255) por(z, p.d[i], p.d[i + 1], p.d[i + 2], a / 255 * (1 - p.d[e] / 255)); });
    const cinto = p => cada(p, (i, z) => { const c = p.d[i + p.w * p.h * 4 + 1]; if (c) por(z, p.d[i], p.d[i + 1], p.d[i + 2], p.d[i + 3] / 255 * c / 255); });
    const corte = roupa?.chapeu && cab ? cortaCabelo(roupa.chapeu, W, H, ox, oy) : null, preso = z => corte ? corte[z / 4] : 0; if (corte && roupa.rente) for (let k = 0; k < W * H; k++) { const X = k % W + ox; if (X < roupa.rente[0] || X > roupa.rente[1]) corte[k] = 1; }   // 1 = dentro do chapéu, 2 = contorno do corte
    if (corte && roupa.semToco) tiraTocos(corte, cab, corpo, roupa.chapeu, W, H, ox, oy);
    // enfeite: parte do cabelo com cor própria (a faixa dourada do coque); fica entre a cor do cabelo e o traço
    const enf = cab?.enfeite, enfeita = enf ? z => { const X = z / 4 % W + ox - enf.x, Y = (z / 4 / W | 0) + oy - enf.y; if (X < 0 || Y < 0 || X >= enf.w || Y >= enf.h) return; const k = (Y * enf.w + X) * 4; por(z, enf.d[k], enf.d[k + 1], enf.d[k + 2], enf.d[k + 3] / 255); } : () => {};
    const tinge = tingidor(cab?.sombra?.d, cor);
    if (cab) cada(cab, (i, z) => { if (preso(z) === 1) return; if (preso(z) === 2) return por(z, TINTA[0], TINTA[1], TINTA[2], cab.d[n + i] / 255); if (cab.d[n + i]) { const [r, g, b] = tinge(i, cor[0], cor[1], cor[2]); por(z, r, g, b, cab.d[n + i] / 255); } if (cab.d[n + i]) enfeita(z); por(z, TINTA[0], TINTA[1], TINTA[2], cab.d[i + 1] / 255); apaga[z / 4] = cab.d[n + i + 1]; if (!cab.d[i + 2]) limpa[z / 4] = cab.d[n + i + 2]; });
    const soVisivel = (p, fn) => { const b = p === roupa.brinco && roupa.orelha; if (b) veta = z => { const X = z / 4 % W + ox; return X < b[0] || X > b[1]; }; fn(p); veta = null; };
    if (roupa) roupa.tras.forEach(p => soVisivel(p, tras));
    const som = corpo.sombra?.d, [escura, clara] = tonsPele(pel);
    // recorte da peça com azul = 128: o traço do corpo não aparece ali (sulco dentro de um decote vazado, umbigo cortado pelo cós)
    const semTraco = roupa ? new Uint8Array(W * H) : null; if (roupa) for (const p of roupa.tras) cada(p, (i, z) => { if (p.d[i + p.w * p.h * 4 + 2] === 128) semTraco[z / 4] = 1; });
    cada(corpo, (i, z) => { const A = corpo.d[i + 1]; if (!A || roupa?.semPe && roupa.semPe(z / 4 % W + ox, (z / 4 / W | 0) + oy)) return; const t = semTraco && semTraco[z / 4] ? 0 : corpo.d[i] / A * (cab ? 1 - limpa[z / 4] / 255 : 1), parte = Math.round(corpo.d[i + 2] / 60), m = t < 1 ? t : 1; let c = partes[parte]; if (som && parte === 1) { const s = som[i] / 255, b = som[i + 1] / 255 * (1 - s); if (s || b) c = c.map((v, q) => v + (escura[q] - v) * s + (clara[q] - v) * b); } if (som && (parte === 4 || parte === 2 && som[i])) c = tomOlho(c, parte, som[i] / 255, som[i + 1] / 255, som[i + 2] / 255); por(z, c[0] + (TINTA[0] - c[0]) * m, c[1] + (TINTA[1] - c[1]) * m, c[2] + (TINTA[2] - c[2]) * m, A / 255 * (cab ? 1 - apaga[z / 4] / 255 : 1)); });
    if (barba) { const cb = rgb(corBarba), tb = tingidor(barba.sombra?.d, cb); cada(barba, (i, z) => { if (barba.d[i + 2]) { const [r, g, b] = tb(i, cb[0], cb[1], cb[2]); por(z, r, g, b, barba.d[i + 2] / 255); } por(z, TINTA[0], TINTA[1], TINTA[2], barba.d[i] / 255); }); }
    // cabelo na frente da orelha: o cabo dos óculos some e só a armação aparece, por cima do cabelo, com contorno no corte
    const corteX = y => { const l = roupa.cabo; if (y <= l[0][1]) return [l[0][0], 1]; for (let k = 1; k < l.length; k++) if (y <= l[k][1]) { const [a, b] = l[k - 1], [c, d] = l[k], m = (c - a) / (d - b); return [a + m * (y - b), 1 / Math.hypot(1, m)]; } return [l[l.length - 1][0], 1]; };
    const armacao = p => cada(p, (i, z) => { const a = p.d[i + 3], e = i + p.w * p.h * 4; if (!a || p.d[e] === 255) return; const X = z / 4 % W + ox, Y = (z / 4 / W | 0) + oy, [lim, inc] = corteX(Y), dist = (X - lim) * inc; if (dist < 0) return;
      let q = 0; if (dist < 4) { const cx = X - cab.x, cy = Y - cab.y; if (cx >= 0 && cy >= 0 && cx < cab.w && cy < cab.h) q = Math.min(1, 4 - dist) * cab.d[(cy * cab.w + cx) * 4 + 2] / 255; }
      por(z, p.d[i] + (TINTA[0] - p.d[i]) * q, p.d[i + 1] + (TINTA[1] - p.d[i + 1]) * q, p.d[i + 2] + (TINTA[2] - p.d[i + 2]) * q, a / 255 * (1 - p.d[e] / 255)); });
    const caido = !!(cab && roupa && roupa.caido != null), poeOculos = () => roupa.cabo && cab ? armacao : frente;
    const cobre = z => { const X = z / 4 % W + ox - cab.x, Y = (z / 4 / W | 0) + oy - cab.y; return X < 0 || Y < 0 || X >= cab.w || Y >= cab.h ? 0 : Math.max(cab.d[(Y * cab.w + X) * 4 + 2], cab.d[(Y * cab.w + X) * 4]) / 255; };
    const fora = z => { const X = z / 4 % W + ox; if (roupa.borda) { const Y = (z / 4 / W | 0) + oy; return X >= roupa.borda.find(b => Y < b[0])[1]; } for (let x = 530; x <= X; x++) if (cobre(z - (X - x) * 4) > .5) return true; return false; };   // ponta dos óculos que sobraria solta do lado de fora da mecha
    const ate = (p, lim) => cada(p, (i, z) => { const a = p.d[i + 3], e = i + p.w * p.h * 4; if (a && p.d[e] < 255 && z / 4 % W + ox < lim && !(cobre(z) < .5)) por(z, p.d[i], p.d[i + 1], p.d[i + 2], a / 255 * (1 - p.d[e] / 255)); });
    if (roupa) { roupa.frente.forEach(frente); roupa.cinto.forEach(cinto); roupa.depois.forEach(p => soVisivel(p, frente)); if (caido) { veta = fora; (roupa.oculos || []).forEach(poeOculos()); veta = null; } }
    // traço do cabelo de trás: a roupa (gola, capuz, lenço) passa por cima dele
    const vestido = cab && roupa ? new Uint8Array(W * H) : null; if (vestido) for (const p of [...roupa.frente, ...roupa.depois]) if (p !== roupa.brinco) cada(p, (i, z) => { if (p.d[i + 3] > 127) vestido[z / 4] = 1; });
    const deTras = i => { const x = i / 4 % cab.w, y = i / 4 / cab.w | 0; for (let b = -7; b <= 7; b++) for (let a = -7; a <= 7; a++) { const X = x + a, Y = y + b; if (X >= 0 && Y >= 0 && X < cab.w && Y < cab.h && cab.d[(Y * cab.w + X) * 4 + 2] > 127) return false; } return true; };
    if (cab) cada(cab, (i, z) => { if (preso(z) === 1) return; const F = cab.d[i + 2] / 255; if (vestido && cab.d[i] && F < .5 && vestido[z / 4] && deTras(i)) return; if (preso(z) === 2) return por(z, TINTA[0], TINTA[1], TINTA[2], F); if (F) { const m = cab.d[n + i + 2] / 255 / F; const q = m < 1 ? m : 1; const [r, g, b] = tinge(i, cor[0] + (tom[0] - cor[0]) * q, cor[1] + (tom[1] - cor[1]) * q, cor[2] + (tom[2] - cor[2]) * q); por(z, r, g, b, F); enfeita(z); } por(z, TINTA[0], TINTA[1], TINTA[2], cab.d[i] / 255); });
    // o interior do chapéu (debaixo da aba) fica na frente do cabelo e atrás só da cabeça
    if (corte) { const p = roupa.chapeu, m = p.w * p.h * 4, forro = new Uint8Array(W * H); cada(p, (i, z) => { const a = p.d[i + 3] / 255 * p.d[m + i] / 255; if (!a) return; const X = z / 4 % W + ox - corpo.x, Y = (z / 4 / W | 0) + oy - corpo.y, b = X >= 0 && Y >= 0 && X < corpo.w && Y < corpo.h ? corpo.d[(Y * corpo.w + X) * 4 + 1] / 255 : 0; if (b < 1) { por(z, p.d[i], p.d[i + 1], p.d[i + 2], a * (1 - b)); if (a * (1 - b) > .5) forro[z / 4] = 1; } });
      // o cabelo que passa na frente da cabeça ganha contorno onde encosta no interior
      cada(cab, (i, z) => { const k = z / 4, F = cab.d[i + 2]; if (!F || forro[k]) return; const X = k % W; let d = 9; for (let q = 1; q <= 6; q++) if (X >= q && forro[k - q] || X + q < W && forro[k + q]) { d = q; break; } if (d <= 6) por(z, TINTA[0], TINTA[1], TINTA[2], Math.min(1, 6.5 - d) * F / 255); }); }
    if (roupa) { (roupa.oculos || []).forEach(caido ? p => { if (roupa.caido) ate(p, roupa.caido); } : poeOculos()); roupa.topo.forEach(frente); }
  };
})();
};
