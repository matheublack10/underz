/* UNDERZ — Minigame de SHOW: jogo de ritmo original em 4 direções.
 * As notas vêm de cima, da direita, de baixo e da esquerda em direção ao círculo
 * central, sincronizadas com um beat sintetizado no estilo do artista. Aperte a
 * seta (ou W A S D) da direção de onde a nota veio quando ela entrar no círculo.
 * No celular, use o direcional na tela.
 * Cada show tem uma condição (público exigente, microfone falhando, casa lotada...)
 * que muda velocidade, quantidade de notas e precisão exigida.
 * A habilidade do personagem alarga as janelas de acerto, mas quem joga é você.
 * done({perf 0..100, stats}) ou done(null) para resolver no automático.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h;
  UZ.MG = UZ.MG || {};

  // direções: 0 cima, 1 direita, 2 baixo, 3 esquerda
  const KEYS = { arrowup: 0, w: 0, arrowright: 1, d: 1, arrowdown: 2, s: 2, arrowleft: 3, a: 3 };
  const DIR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  const NAME = ['cima', 'direita', 'baixo', 'esquerda'];
  const rnd = Math.random; // visual/charting: não consome o RNG da campanha

  /** condições de palco: mudam o desafio de cada show */
  const CONDS = {
    normal: { nome: 'Noite normal', desc: 'Som ok, público na média.', dens: 0, speed: 1, win: 1, bpm: 1, hype: 45, bonus: 0 },
    som: { nome: 'Som redondo', desc: 'O técnico caprichou: mais folga para acertar.', dens: -0.05, speed: 1.1, win: 1.18, bpm: 1, hype: 50, bonus: -2 },
    exigente: { nome: 'Público exigente', desc: 'Galera de braço cruzado: mais notas e menos margem de erro.', dens: 0.18, speed: 1, win: 0.82, bpm: 1, hype: 35, bonus: 4 },
    mic: { nome: 'Microfone falhando', desc: 'O retorno some: as notas piscam no caminho.', dens: 0.05, speed: 1, win: 0.95, bpm: 1, hype: 42, bonus: 4, flicker: true },
    lotada: { nome: 'Casa lotada', desc: 'Energia lá em cima: notas mais rápidas e em maior número.', dens: 0.12, speed: 0.74, win: 1, bpm: 1, hype: 58, bonus: 3 },
    acelerado: { nome: 'DJ acelerou o beat', desc: 'O BPM subiu no meio da noite. Segura o ritmo.', dens: 0.05, speed: 0.88, win: 0.95, bpm: 1.18, hype: 45, bonus: 4 },
  };
  UZ.MG.showConds = CONDS;

  function pickCond(setup) {
    if (setup.cond && CONDS[setup.cond]) return setup.cond;
    const tier = setup.tier || 0;
    const w = { normal: 3, som: 1.2, exigente: 1 + tier * 0.5, mic: setup.openmic ? 2 : 1, lotada: 0.6 + tier * 0.5, acelerado: 0.8 + tier * 0.3 };
    let tot = 0; for (const k in w) tot += w[k];
    let r = rnd() * tot;
    for (const k in w) { r -= w[k]; if (r <= 0) return k; }
    return 'normal';
  }

  // ======================= DESENHO: tinta =======================
  const TINTA = '#f7f7f2', PRETO = '#050407', MAG = '#aa1b85', MAGC = '#f04cc4', RUIM = '#ff6257', RISCO = '#3a3344';
  const TAU = Math.PI * 2;
  const LETRA = (px) => `900 expanded ${Math.round(px)}px Archivo, "Arial Black", sans-serif`;
  const IMG = {};
  function img(nome) { // imagem do kit, carregada uma vez; só desenha quando estiver pronta
    if (!IMG[nome]) { IMG[nome] = new Image(); IMG[nome].src = 'assets/ui/' + nome + '.webp'; }
    return IMG[nome].complete && IMG[nome].naturalWidth ? IMG[nome] : null;
  }
  const tela = (w, hh) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(hh)); return c; };
  function poli(c, pts) { c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath(); }

  /** seta do kit em vetor, apontando para a direita, com borda irregular de spray. s = meia largura em px */
  function spriteSeta(s, o) {
    const k = tela(s * 3, s * 3), c = k.getContext('2d');
    c.translate(k.width / 2, k.height / 2); c.scale(s, s); c.lineJoin = 'round';
    const base = [[1.02, 0], [0.06, -0.86], [0.06, -0.37], [-0.92, -0.37], [-0.92, 0.37], [0.06, 0.37], [0.06, 0.86]];
    let sem = 7; const r = () => ((sem = (sem * 16807) % 2147483647) / 2147483647);
    const p = [];
    base.forEach((a, i) => { const b = base[(i + 1) % base.length]; for (let j = 0; j < 7; j++) { const q = j / 7, n = j ? 0.022 : 0; p.push([a[0] + (b[0] - a[0]) * q + (r() - 0.5) * 2 * n, a[1] + (b[1] - a[1]) * q + (r() - 0.5) * 2 * n]); } });
    if (o.halo) { poli(c, p); c.lineWidth = o.halo; c.strokeStyle = PRETO; c.stroke(); }
    if (o.spray) { c.fillStyle = o.spray; for (let i = 0; i < 70; i++) { const a = p[Math.floor(r() * p.length)], d = 0.03 + r() * r() * 0.22, g = r() * TAU; c.globalAlpha = 0.35 + r() * 0.6; c.beginPath(); c.arc(a[0] + Math.cos(g) * d, a[1] + Math.sin(g) * d, 0.008 + r() * 0.022, 0, TAU); c.fill(); } c.globalAlpha = 1; }
    if (o.borda) { poli(c, p); c.lineWidth = o.lb || 0.2; c.strokeStyle = o.borda; c.stroke(); }
    poli(c, p); c.fillStyle = o.cor; c.fill();
    return k;
  }

  /** feixe de luz feito de respingo, como lata de spray: denso na lâmpada, ralo no fim */
  function spriteFeixe(cor) {
    const k = tela(260, 560), c = k.getContext('2d');
    c.fillStyle = cor;
    c.globalAlpha = 0.13; poli(c, [[122, 0], [138, 0], [250, 560], [10, 560]]); c.fill();
    for (let i = 0; i < 3600; i++) { const y = Math.pow(rnd(), 1.25) * 560, m = 8 + (y / 560) * 116, x = 130 + (rnd() + rnd() - 1) * m; c.globalAlpha = (1 - y / 600) * (0.25 + rnd() * 0.6); const z = rnd() < 0.06 ? 2.4 : 1.2; c.fillRect(x, y, z, z); }
    return k;
  }

  // ---------- gente da plateia: silhuetas em Path2D (raio da cabeça = 10, topo da cabeça em y = 0) ----------
  const CABECAS = [
    (p) => {}, // careca
    (p) => { p.moveTo(-11, 9); p.quadraticCurveTo(-11, -3, 0, -3); p.quadraticCurveTo(11, -3, 11, 7); p.lineTo(20, 8); p.lineTo(20, 11); p.lineTo(-11, 11); p.closePath(); }, // boné
    (p) => { p.moveTo(16, 7); p.arc(0, 7, 16, 0, TAU); }, // black
    (p) => { p.moveTo(6, -4); p.arc(0, -4, 6, 0, TAU); }, // coque
    (p) => { p.moveTo(-14, 27); p.lineTo(-13, 6); p.quadraticCurveTo(0, -13, 13, 6); p.lineTo(14, 27); p.closePath(); }, // capuz
    (p) => { p.moveTo(-12, 6); p.quadraticCurveTo(0, -9, 12, 6); p.lineTo(15, 34); p.lineTo(-15, 34); p.closePath(); }, // cabelo comprido
  ];
  const membro = (p, a, b, l) => { const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = (-dy / m) * l, ny = (dx / m) * l; p.moveTo(a[0] - nx, a[1] - ny); p.lineTo(b[0] - nx, b[1] - ny); p.lineTo(b[0] + nx, b[1] + ny); p.lineTo(a[0] + nx, a[1] + ny); p.closePath(); }; // sempre no sentido horário, para não furar a silhueta
  const PUNHO = [[-6, 7], [-7, -1], [-5, -7], [5, -8], [7, -2], [6, 7]];
  const ABERTA = [[-5, 7], [-11, -3], [-8, -6], [-5, -2], [-7, -14], [-4, -15], [-1, -5], [0, -17], [3, -17], [3, -5], [7, -14], [10, -13], [6, -1], [5, 7]];
  const mao = (p, x, y, pts) => { pts.forEach((q, i) => (i ? p.lineTo(x + q[0], y + q[1]) : p.moveTo(x + q[0], y + q[1]))); p.closePath(); };
  // poses: 0 parado, 1 dois braços, 2 punho, 3 celular
  const PESSOA = CABECAS.map((cab) => [0, 1, 2, 3].map((pose) => {
    const p = new Path2D();
    p.moveTo(10, 10); p.ellipse(0, 11, 9.5, 11, 0, 0, TAU);
    cab(p);
    p.moveTo(-5, 18); p.lineTo(5, 18); p.lineTo(7, 25); p.quadraticCurveTo(24, 28, 27, 42); p.lineTo(33, 78); p.lineTo(30, 260); p.lineTo(-30, 260); p.lineTo(-33, 78); p.lineTo(-27, 42); p.quadraticCurveTo(-24, 28, -7, 25); p.closePath();
    if (pose === 1) { membro(p, [-22, 38], [-31, 8], 6); membro(p, [-31, 10], [-24, -22], 5); mao(p, -23, -27, ABERTA); }
    if (pose === 1 || pose === 2) { membro(p, [22, 38], [30, 8], 6); membro(p, [30, 10], [25, -24], 5); mao(p, 25, -29, pose === 1 ? ABERTA : PUNHO); }
    if (pose === 3) { membro(p, [22, 38], [28, 10], 6); membro(p, [28, 12], [22, -14], 5); p.rect(14, -34, 14, 22); }
    return p;
  }));
  const CRUZADO = [new Path2D('M27 48 L22 66 L-13 58'), new Path2D('M-27 48 L-22 68 L15 57')]; // braços cruzados do público exigente

  /** palco visto por quem está cantando: casa escura, luzes na treliça, plateia de frente */
  function criarPalco(tier, condKey, reduced) {
    const feixeB = spriteFeixe(TINTA), feixeM = spriteFeixe(MAG);
    const cheia = condKey === 'lotada';
    const filas = Math.min(6, 3 + Math.round(tier * 0.5) + (cheia ? 1 : 0));
    const luzes = Math.min(6, 2 + Math.floor(tier / 2) * 2);
    const CORES = ['#7a1561', '#571046', '#3c0b31', '#26091f', '#150912', PRETO];
    let W = 0, H = 0, gente = [], papel = [];
    function montar(w, hh) {
      W = w; H = hh; gente = [];
      const topo = tier < 1 && !cheia ? 0.54 : 0.45 - (cheia ? 0.05 : 0);
      for (let f = 0; f < filas; f++) {
        const q = filas > 1 ? f / (filas - 1) : 1;
        const e = U.clamp(H * 0.0019, 0.5, 1.6) * (0.5 + q * 0.9); // escala da pessoa
        const passo = (cheia ? 40 : tier < 1 ? 66 : 50) * e, n = Math.ceil(W / passo) + 2;
        for (let i = 0; i < n; i++) gente.push({ f, x: (i - 0.5 + (f % 2) * 0.5 + (rnd() - 0.5) * 0.4) * passo, y: H * (topo + q * (0.84 - topo)) + rnd() * 20 * e, e, cab: PESSOA[Math.floor(rnd() * PESSOA.length)], lim: 18 + rnd() * 78, cel: rnd() < 0.16, fase: rnd() * TAU, vira: rnd() < 0.5 ? -1 : 1 });
      }
      papel = cheia ? Array.from({ length: 34 }, () => ({ x: rnd(), y: rnd(), v: 0.05 + rnd() * 0.09, m: rnd() < 0.5, g: rnd() * TAU })) : [];
    }
    function pintar(c, w, hh, o) { // o: {t segundos, pulso 0..1, batida nº, hype 0..100, dx tremor}
      if (w !== W || hh !== H) montar(w, hh);
      const h01 = o.hype / 100, mov = reduced ? 0 : 1, pulso = o.pulso * mov;
      const corte = condKey === 'mic' && mov && Math.sin(o.t * 9) + Math.sin(o.t * 23.7) > 0.9; // luz cai junto com o microfone
      c.fillStyle = PRETO; c.fillRect(0, 0, W, H);
      c.save(); c.translate(o.dx || 0, 0);
      // clarão chapado no fundo da casa
      const hz = gente.length ? gente[0].y : H * 0.55;
      c.fillStyle = MAG; c.globalAlpha = corte ? 0.04 : 0.1 + h01 * 0.12 + pulso * 0.1 * h01; poli(c, [[-20, hz + 10], [W * 0.3, hz - H * 0.09], [W * 0.72, hz - H * 0.05], [W + 20, hz - H * 0.13], [W + 20, H], [-20, H]]); c.fill(); c.globalAlpha = 1;
      // som redondo: equalizador firme atrás da plateia
      if (condKey === 'som') { const n = Math.floor(W / 26); c.fillStyle = TINTA; c.globalAlpha = 0.5; for (let i = 0; i < n; i++) { const a = 0.25 + 0.75 * Math.abs(Math.sin(i * 1.7 + (mov ? o.batida : 0)) * Math.cos(i * 0.43)); const hh2 = H * 0.2 * a * (0.55 + pulso * 0.45); c.fillRect(i * 26 + 4, hz + 14 - hh2, 14, hh2); } c.globalAlpha = 1; }
      // DJ acelerou: riscos atravessando o ar
      if (condKey === 'acelerado') { c.lineWidth = 3; for (let i = 0; i < 26; i++) { const v = 0.5 + ((i * 37) % 10) / 9, L = W + 260, x = ((i * 211 + (mov ? o.t * 620 * v : 0)) % L) - 160, y = ((i * 97) % 100) / 100 * H * 0.72; c.strokeStyle = i % 3 ? MAG : TINTA; c.globalAlpha = i % 3 ? 0.8 : 0.4; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 60 + v * 70, y - 12 - v * 10); c.stroke(); } c.globalAlpha = 1; }
      // treliça e refletores
      const ty = Math.max(14, H * 0.035);
      c.strokeStyle = RISCO; c.lineWidth = 2; c.beginPath(); c.moveTo(0, ty * 0.4); c.lineTo(W, ty * 0.4); c.moveTo(0, ty * 1.4); c.lineTo(W, ty * 1.4);
      for (let x = 0, up = false; x < W; x += ty * 1.3, up = !up) { c.moveTo(x, up ? ty * 0.4 : ty * 1.4); c.lineTo(x + ty * 1.3, up ? ty * 1.4 : ty * 0.4); } c.stroke();
      for (let i = 0; i < luzes; i++) {
        const lado = i % 2 ? 1 : -1, par = Math.floor(i / 2), x = W / 2 + lado * W * (0.46 - par * 0.13);
        const vez = (o.batida + par + (i % 2)) % 2 === 0;
        const ang = -lado * (0.34 - par * 0.1) * -1 + (reduced ? 0 : Math.sin(o.t * (condKey === 'acelerado' ? 2.2 : 0.8) + i) * 0.12);
        const forca = corte ? 0.05 : (condKey === 'exigente' ? 0.35 : 0.4) + h01 * 0.25 + (vez ? pulso * 0.45 * (0.4 + h01) : 0);
        c.save(); c.translate(x, ty * 1.4); c.rotate(ang);
        c.globalAlpha = Math.min(1, forca); const esc = (H * 0.98) / 560; c.drawImage(i % 3 === 0 && condKey !== 'exigente' ? feixeM : condKey === 'exigente' || i % 3 === 1 ? feixeB : feixeM, -130 * esc, 0, 260 * esc, 560 * esc);
        c.globalAlpha = 1; c.fillStyle = '#211c28'; poli(c, [[-13, -7], [13, -7], [17, 13], [-17, 13]]); c.fill(); c.fillStyle = corte ? RISCO : TINTA; c.fillRect(-14, 11, 28, 4);
        c.restore();
      }
      // plateia
      const frio = condKey === 'exigente' && o.hype < 62;
      let fila = -1;
      for (const g of gente) {
        if (g.f !== fila) { fila = g.f; c.fillStyle = CORES[Math.min(5, Math.round((fila / Math.max(1, filas - 1)) * 5))]; c.fillRect(-20, g.y + 74 * g.e, W + 40, H); } // corpo da multidão fecha os vãos
        const alto = !frio && o.hype > g.lim, pose = alto ? (g.cel && o.hype > 60 ? 3 : g.lim > 55 ? 2 : 1) : 0;
        const amp = (alto ? 5 + h01 * 11 : 1 + h01 * 5) * (frio ? 0.25 : 1) * mov;
        const pula = Math.max(0, Math.cos((1 - o.pulso) * 3.14 * 0.9 + (g.lim % 7) * 0.12)) * amp;
        const s = Math.sin(o.t * 1.6 + g.fase) * 1.6 * mov;
        c.save(); c.translate(g.x + s * g.e, g.y - pula * g.e); c.scale(g.e * g.vira, g.e * 1.04);
        const cor = CORES[Math.min(5, Math.round((g.f / Math.max(1, filas - 1)) * 5))];
        c.fillStyle = cor; const p = g.cab[pose];
        if (g.f >= filas - 2) { c.strokeStyle = corte ? RISCO : g.f === filas - 1 ? MAG : '#7a1561'; c.lineWidth = 3; c.stroke(p); }
        c.fill(p);
        if (frio && g.f >= filas - 3) { c.lineCap = c.lineJoin = 'round'; for (const b of CRUZADO) { c.strokeStyle = g.f === filas - 1 ? MAG : '#7a1561'; c.lineWidth = 15; c.stroke(b); c.strokeStyle = cor; c.lineWidth = 10.5; c.stroke(b); } c.lineCap = 'butt'; c.lineJoin = 'miter'; }
        if (pose === 3) { c.fillStyle = TINTA; c.fillRect(16, -32, 10, 18); }
        c.restore();
      }
      for (const p of papel) { const y = ((p.y + (mov ? o.t * p.v : 0)) % 1) * H, x = p.x * W + Math.sin(o.t * 2 * mov + p.g) * 14; c.fillStyle = p.m ? MAGC : TINTA; c.save(); c.translate(x, y); c.rotate(p.g + o.t * mov); c.fillRect(-5, -2, 10, 4); c.restore(); }
      // beira do palco com os retornos
      const by = H - Math.max(12, H * 0.05), m = Math.min(W * 0.17, H * 0.2);
      c.fillStyle = PRETO; c.fillRect(-20, by, W + 40, H); c.fillStyle = TINTA; c.fillRect(-20, by, W + 40, 3);
      [-1, 1].forEach((l) => { c.save(); c.translate(W / 2 + l * W * 0.34, by + 3); c.scale(l, 1); poli(c, [[-m * 0.5, 0], [-m * 0.36, -m * 0.42], [m * 0.42, -m * 0.42], [m * 0.56, 0]]); c.fillStyle = '#15121a'; c.fill(); c.strokeStyle = TINTA; c.lineWidth = 2.5; c.stroke(); c.fillStyle = condKey === 'mic' && corte ? RUIM : MAG; c.beginPath(); c.ellipse(-m * 0.08, -m * 0.2, m * (0.13 + pulso * 0.02), m * (0.12 + pulso * 0.02), 0, 0, TAU); c.fill(); c.stroke(); c.restore(); });
      c.restore();
    }
    return { pintar };
  }

  const JULGA = { perfect: 'Perfeito', good: 'Bom', ok: 'OK', miss: 'Erro' };
  function spriteCarimbo(k, fs) {
    const t = JULGA[k].toUpperCase(), m = tela(4, 4).getContext('2d'); m.font = LETRA(fs);
    const w = m.measureText(t).width, a = fs * 1.34, inc = a * 0.2, B = fs * 0.12;
    const s = tela(w + fs * 1.3 + inc, a + B * 4), c = s.getContext('2d');
    c.translate(B * 2, B * 2); const L = w + fs * 0.7;
    const bloco = () => poli(c, [[inc, 0], [L + inc, fs * 0.05], [L, a], [0, a - fs * 0.05]]);
    const cor = { perfect: [MAG, TINTA, TINTA], good: [TINTA, PRETO, PRETO], ok: [PRETO, TINTA, TINTA], miss: [RUIM, PRETO, PRETO] }[k];
    bloco(); c.lineWidth = B * (k === 'good' || k === 'miss' ? 2.2 : 1.4); c.strokeStyle = cor[2]; c.lineJoin = 'round'; c.stroke(); c.fillStyle = cor[0]; c.fill();
    c.fillStyle = cor[1]; c.font = LETRA(fs); c.textBaseline = 'alphabetic'; c.fillText(t, inc / 2 + fs * 0.35, a / 2 + fs * 0.36);
    return s;
  }

  /** dificuldade só para leitura: nível do palco + condição da noite */
  function dificuldade(tier, cond) {
    const n = U.clamp(Math.round(1 + tier * 0.6 + cond.bonus * 0.25), 1, 5);
    return { n, nome: ['Leve', 'Tranquila', 'Média', 'Alta', 'Pesada'][n - 1] };
  }


  UZ.MG.rhythm = function (setup, done) {
    const p = UZ.S().player;
    const style = UZ.DATA.styles[p.style] ? p.style : 'boombap';
    const sDef = UZ.DATA.styles[style];
    const condKey = pickCond(setup), cond = CONDS[condKey];
    let bpm = Math.round((sDef.bpm[0] + sDef.bpm[1]) / 2);
    if (bpm > 120) bpm = Math.round(bpm / 2); // trap/drill/funk: pulso em meio tempo
    bpm = Math.round(bpm * cond.bpm);
    const tier = setup.tier || 0;
    const skill = p.attrs.skill;
    const TQ = UZ.toque && UZ.toque() ? UZ.CFG.TOQUE.setas : null, fol = cond.win * (TQ ? TQ.janela : 1); // só no dedo
    const win = { perfect: (0.05 + skill * 0.00035) * fol, good: (0.095 + skill * 0.0006) * fol, ok: (0.14 + skill * 0.0006) * fol };
    const travel = U.clamp(1.6 - tier * 0.08, 1.1, 1.6) * cond.speed * UZ.Itens.setas() * (TQ ? TQ.viagem : 1);
    const reduced = (typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches) || 'calmo' in document.documentElement.dataset;

    const root = h('div.mg.show.pre', { role: 'application', 'aria-label': 'Show: jogo de ritmo em 4 direções', 'data-cond': condKey });
    const sons = (setup.songs || []).map((id) => UZ.S().songs[id]).filter(Boolean), elSom = h('span.sh-som', sons.length ? sons[0].t : cond.nome);
    const elHype = h('b'), elFill = h('i'), elPts = h('b', '0');
    const medidor = h('div.sh-hype', h('div.sh-hl', h('span', 'Público'), elHype), h('div.sh-trilho', elFill));
    const head = h('div.mgh', h('div.sh-tit', h('h2.disp', setup.openmic ? 'Open mic' : 'Show'), elSom), medidor, h('div.sh-pts', elPts, h('span', 'pontos')), h('button.btn.sm', { onclick: () => quit() }, 'Sair'));
    const canvas = h('canvas');
    const btn = (i) => h('button.d' + i, { 'aria-label': 'Direção ' + NAME[i], tabindex: '-1', onpointerdown: (e) => { e.preventDefault(); press(i); } });
    const pads = [btn(0), btn(1), btn(2), btn(3)];
    const pad = h('div.dpad', pads);
    root.append(head, canvas, pad);
    // tela sensível ao toque num PC: o direcional aparece no primeiro toque
    root.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') root.classList.add('toque'); });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
    root.addEventListener('dblclick', (e) => e.preventDefault());
    document.body.appendChild(root);
    const ctx2 = canvas.getContext('2d');
    const palco = criarPalco(tier, condKey, reduced);
    img('respingos_brancos');
    root._debug = () => ({ notes, t: now() - t0, win }); // usado só em testes

    let notes = [], beat = null, t0 = 0, raf = 0, running = false, ended = false;
    // música conhecida esquenta a casa antes da primeira nota
    const coro = sons.length ? sons.filter((s) => s.a !== 'player').length / sons.length : 0;
    let combo = 0, maxCombo = 0, hype = cond.hype + Math.round(coro * 10), score = 0, maxScore = 0;
    const cnt = { perfect: 0, good: 0, ok: 0, miss: 0 };
    let judge = null, fx = [], comboAt = 0, tremor = 0, morto = false;
    const flash = [0, 0, 0, 0];
    const clockFallback = () => performance.now() / 1000;
    let useAudio = true;
    const now = () => (useAudio && UZ.Audio.ctx ? UZ.Audio.now() : clockFallback());

    function chart() {
      const spb = 60 / bpm;
      const bars = U.clamp(Math.round(34 / (4 * spb)), 8, 18) - (setup.openmic ? 3 : 0);
      const dens = U.clamp(0.36 + tier * 0.07 + cond.dens + (TQ ? TQ.densidade : 0), TQ ? 0.22 : 0.3, 0.9);
      const out = [];
      let dir = Math.floor(rnd() * 4);
      for (let b = 1; b <= bars; b++) {
        const fill = b % 4 === 0;
        for (let s = 0; s < 8; s++) { // colcheias
          const t = (b * 4 + s / 2) * spb;
          const onBeat = s % 2 === 0;
          let pr = onBeat ? dens + 0.22 : dens * (fill ? 0.85 : 0.4);
          if (b === 1) pr *= 0.55;
          if (rnd() < pr) {
            // padrões: vizinho, oposto, repetição ou salto
            const r = rnd();
            dir = r < 0.45 ? (dir + (rnd() < 0.5 ? 1 : 3)) % 4 : r < 0.7 ? (dir + 2) % 4 : r < 0.85 ? dir : Math.floor(rnd() * 4);
            out.push({ t, dir, hit: false, miss: false });
            // notas duplas nos shows mais difíceis
            if ((!TQ || TQ.duplas) && (tier >= 3 || condKey === 'exigente') && onBeat && s === 0 && rnd() < 0.25) out.push({ t, dir: (dir + 2) % 4, hit: false, miss: false });
          }
        }
      }
      return out;
    }

    /** tecla ou direcional: a legenda muda sozinha pelo CSS */
    function intro() {
      const dif = dificuldade(tier, cond);
      const btGo = h('button.btn.red.big', { onclick: () => { card.remove(); start(); } }, 'Subir no palco');
      const card = h('div.center-card.sh-tela', h('div.mg-ficha',
        h('h2.disp', setup.venue || 'Palco'),
        h('div.mg-meta', h('span', setup.openmic ? 'Open mic' : UZ.CFG.SHOWS.tiers[tier].nome), h('span', `Público de ~${U.num(setup.crowd || 50)}`), h('span', `${sDef.nome}, ${bpm} bpm`)),
        h('div.sh-cond', h('h3', cond.nome), h('p', cond.desc), Math.abs(UZ.Itens.setas() - 1) > 0.02 ? h('p.sh-brisa', UZ.Itens.setas() > 1 ? 'Você está sem ansiedade: as setas vêm mais lentas.' : 'Você está ansioso(a): as setas vêm mais rápidas.') : null),
        UZ.Palco.nomes(setup.eq).length ? h('p.sh-equipe', h('b', 'Com você: '), UZ.Palco.nomes(setup.eq).join(', ')) : null,
        h('div.sh-dif', h('span', 'Dificuldade'), h('span.sh-riscos', { 'aria-hidden': 'true' }, [1, 2, 3, 4, 5].map((i) => h('i' + (i <= dif.n ? '.on' : '')))), h('b', dif.nome)),
        h('div.sh-como',
          h('div.sh-teclas', { 'aria-hidden': 'true' }, h('kbd.k0'), h('kbd.k3'), h('kbd.k2'), h('kbd.k1')),
          h('p', h('span.so-pc', 'Setas ou W A S D: aperte o lado de onde a nota vem, na hora em que ela encaixa no círculo.'), h('span.so-toque', 'No direcional, toque o lado de onde a nota vem, na hora em que ela encaixa no círculo.'), h('small', 'Branca cai na batida, magenta cai no contratempo.'))),
        h('div.mg-acoes', btGo, h('button.btn', { onclick: () => { cleanup(); done(null); } }, 'Resolver no automático'))));
      root.appendChild(card);
      btGo.focus({ preventScroll: true });
      espera();
    }
    /** palco vivo atrás da introdução e do resultado */
    function espera() {
      if (morto || running) return;
      const t = performance.now() / 1000, spb = 60 / bpm, q = t / spb;
      const g = medir();
      ctx2.setTransform(g.dpr, 0, 0, g.dpr, 0, 0);
      palco.pintar(ctx2, g.W, g.H, { t, pulso: 1 - (q % 1), batida: Math.floor(q), hype, dx: 0 });
      raf = requestAnimationFrame(espera);
    }


    function start() {
      UZ.Audio.init();
      root.classList.remove('pre');
      cancelAnimationFrame(raf);
      notes = chart();
      maxScore = notes.length * 100;
      beat = UZ.Audio.beat(bpm, style, 0.6);
      if (!UZ.Audio.ctx || beat.t0 === 0) { useAudio = false; t0 = clockFallback() + 0.6; } else t0 = beat.t0;
      running = true;
      raf = requestAnimationFrame(loop);
    }

    function setJudge(k, dir) {
      const at = performance.now();
      judge = { k, t: at };
      if (k === 'miss') tremor = at; else { comboAt = at; if (dir != null) fx.push({ k, dir, t: at, r: rnd() * 6.28 }); }
    }

    function press(d) {
      if (!running) return;
      const t = now() - t0 - (TQ ? TQ.atraso : 0);
      flash[d] = 1;
      pads[d].classList.add('hit');
      setTimeout(() => pads[d] && pads[d].classList.remove('hit'), 90);
      let best = null, bd = 9;
      for (const n of notes) {
        if (n.hit || n.miss || n.dir !== d) continue;
        const dd = Math.abs(n.t - t);
        if (dd < bd) { bd = dd; best = n; }
        if (n.t - t > win.ok) break;
      }
      if (!best || bd > win.ok) {
        // apertou a direção errada (ou no vazio): quebra o embalo
        const wrong = notes.some((n) => !n.hit && !n.miss && Math.abs(n.t - t) <= win.ok);
        hype = Math.max(0, hype - (wrong ? 3 : 1.5));
        if (wrong) { combo = 0; setJudge('miss'); }
        return;
      }
      best.hit = true;
      let pts, k;
      if (bd <= win.perfect) { pts = 100; k = 'perfect'; cnt.perfect++; }
      else if (bd <= win.good) { pts = 70; k = 'good'; cnt.good++; }
      else { pts = 40; k = 'ok'; cnt.ok++; }
      combo++; maxCombo = Math.max(maxCombo, combo);
      score += pts * (1 + Math.min(combo, 40) / 200);
      hype = Math.min(100, hype + (pts === 100 ? 2.2 : pts === 70 ? 1.3 : 0.4) + (combo % 10 === 0 ? 4 : 0));
      setJudge(k, d);
      if (combo > 0 && combo % 20 === 0) UZ.Audio.sfx('crowd');
    }

    function onKey(e) {
      const k = e.key.toLowerCase();
      if (k === 'escape') return document.querySelector('.mg ~ .modal-bg:not(.saindo)') ? undefined : quit();
      if (k in KEYS && !e.repeat) { e.preventDefault(); press(KEYS[k]); }
    }
    document.addEventListener('keydown', onKey);

    function loop() {
      if (!running) return;
      const t = now() - t0;
      for (const n of notes) {
        if (!n.hit && !n.miss && t - n.t > win.ok) {
          n.miss = true; cnt.miss++; combo = 0; hype = Math.max(0, hype - 4.5);
          setJudge('miss');
        }
      }
      draw(t);
      const last = notes.length ? notes[notes.length - 1].t : 0;
      if (sons.length > 1) { const s = sons[U.clamp(Math.floor((t / (last + 0.01)) * sons.length), 0, sons.length - 1)]; if (elSom.textContent !== s.t) { elSom.textContent = s.t; UZ.Audio.sfx('crowd'); } }
      if (t > last + 1.2) return finish();
      raf = requestAnimationFrame(loop);
    }

    // ---------- medidas e carimbos prontos (refeitos só quando a tela muda) ----------
    let geo = null, spr = null, fonteOk = false;
    function medir() {
      const dpr = Math.min(2, window.devicePixelRatio || 1), W = canvas.clientWidth, H = canvas.clientHeight;
      if (geo && geo.W === W && geo.H === H && geo.dpr === dpr) return geo;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      const cx = W / 2, cy = H / 2;
      const far = Math.max(80, Math.min(W / 2, cy) - 14); // de onde as notas saem
      const R = Math.max(30, Math.min(far * 0.25, 78)); // raio do círculo de acerto
      const meia = R * 0.58, livre = W / 2 - meia - 22;
      geo = { dpr, W, H, cx, cy, far, R, meia, s: R * 0.52, fs: U.clamp(livre / 7.6, 14, 44) };
      spr = null;
      return geo;
    }
    function carimbos() {
      if (spr) return spr;
      const k = geo.s * geo.dpr, f = geo.fs * geo.dpr;
      spr = {
        branca: spriteSeta(k, { cor: TINTA, spray: TINTA, halo: 0.42 }), magenta: spriteSeta(k, { cor: MAG, spray: MAGC, borda: TINTA, lb: 0.2, halo: 0.5 }),
        errada: spriteSeta(k, { cor: RISCO, borda: '#6d6579', lb: 0.1 }), vaga: spriteSeta(k, { cor: '#15121a', borda: '#c9c3d1', lb: 0.16 }), viva: spriteSeta(k, { cor: MAG, borda: TINTA, lb: 0.3 }),
      };
      for (const j in JULGA) spr[j] = spriteCarimbo(j, f);
      return spr;
    }
    if (document.fonts && document.fonts.load) document.fonts.load(LETRA(40), 'PERFEITO').then(() => { if (!fonteOk) { fonteOk = true; spr = null; } }, () => {});
    let vHype = -1, vPts = -1;
    function placar() { // só toca no DOM quando o número muda
      const a = Math.round(hype), b = Math.round((score / Math.max(1, maxScore)) * 100);
      if (a !== vHype) { vHype = a; elHype.textContent = a + '%'; elFill.style.setProperty('--v', a / 100); medidor.classList.toggle('alto', a >= 70); medidor.classList.toggle('baixo', a < 25); }
      if (b !== vPts) { vPts = b; elPts.textContent = b; }
    }

    function draw(t) {
      const g = medir(), S2 = carimbos(), c = ctx2, { W, H, cx, cy, far, R, meia, s, dpr } = g;
      const agora = performance.now(), spb = 60 / bpm;
      const fase = (((t % spb) + spb) % spb) / spb, pulse = Math.max(0, 1 - fase), batida = Math.floor(t / spb);
      const seta = (sp, x, y, d, z) => { const l = (sp.width / dpr) * (z || 1); c.save(); c.translate(x, y); c.rotate((d - 1) * Math.PI / 2); c.drawImage(sp, -l / 2, -l / 2, l, l); c.restore(); };
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      // só o cenário treme no erro: a nota continua firme
      const tr = (agora - tremor) / 180, dx = !reduced && tremor && tr < 1 ? Math.sin(tr * 22) * 7 * (1 - tr) : 0;
      palco.pintar(c, W, H, { t: Math.max(0, t + 5), pulso: pulse, batida, hype, dx });

      // trilhos: faixa preta com borda clara, separa a nota do cenário
      for (let d = 0; d < 4; d++) {
        const [ax, ay] = DIR[d];
        c.save(); c.translate(cx, cy); c.rotate((d - 1) * Math.PI / 2);
        const fim = far + 14;
        const ponta = () => poli(c, [[0, -meia], [fim + meia * 0.35, -meia], [fim - meia * 0.1, meia], [0, meia]]);
        c.fillStyle = PRETO; c.globalAlpha = 0.9; ponta(); c.fill();
        if (flash[d] > 0) { c.globalAlpha = flash[d] * 0.75; c.fillStyle = MAG; poli(c, [[0, -meia], [fim * (0.35 + flash[d] * 0.5), -meia], [fim * (0.25 + flash[d] * 0.5), meia], [0, meia]]); c.fill(); flash[d] = Math.max(0, flash[d] - 0.08); }
        c.globalAlpha = 0.75; c.strokeStyle = TINTA; c.lineWidth = 2; ponta(); c.stroke();
        if (cond.flicker) { // trecho em que o retorno some
          const a = R + (far - R) * 0.25, b = R + (far - R) * 0.75; c.globalAlpha = 0.55; c.fillStyle = '#6d6579';
          for (let i = 0; i < 12; i++) { const x = a + ((i * 53 + (reduced ? 0 : Math.floor(t * 14) * 31)) % 100) / 100 * (b - a), y = -meia + ((i * 37 + d * 11) % 100) / 100 * meia * 2; c.fillRect(x, y, 9, 2); }
        }
        c.restore(); c.globalAlpha = 1;
      }

      // círculo: o aro magenta abre na batida, o branco marca o ponto exato
      const abre = reduced ? 0.4 : pulse * pulse;
      c.fillStyle = MAG; c.beginPath(); c.arc(cx, cy, R * (1.1 + abre * 0.2), 0, TAU); c.fill();
      c.fillStyle = PRETO; c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.fill();
      c.strokeStyle = TINTA; c.lineWidth = 4 + abre * 3;
      if (cond.flicker) c.setLineDash([R * 0.5, R * 0.12]);
      c.beginPath(); c.arc(cx, cy, R, 0, TAU); c.stroke(); c.setLineDash([]);
      for (let d = 0; d < 4; d++) seta(flash[d] > 0 ? S2.viva : S2.vaga, cx + DIR[d][0] * R, cy + DIR[d][1] * R, d, flash[d] > 0 ? 0.92 : 1);
      // miolo: cor do último julgamento, para ler sem tirar o olho do centro
      const jt = judge ? (agora - judge.t) / 1000 : 9;
      if (jt < 0.45) {
        c.fillStyle = { perfect: MAGC, good: TINTA, ok: '#978fa3', miss: RUIM }[judge.k];
        c.beginPath(); c.arc(cx, cy, R * 0.36 * (1 + (reduced ? 0 : Math.max(0, 0.12 - jt) * 3)), 0, TAU); c.fill();
        if (judge.k === 'miss') { c.strokeStyle = PRETO; c.lineWidth = R * 0.11; const z = R * 0.15; c.beginPath(); c.moveTo(cx - z, cy - z); c.lineTo(cx + z, cy + z); c.moveTo(cx + z, cy - z); c.lineTo(cx - z, cy + z); c.stroke(); }
      } else { c.fillStyle = TINTA; c.beginPath(); c.arc(cx, cy, R * (0.08 + abre * 0.1), 0, TAU); c.fill(); }

      // acertos: respingo no PERFEITO, anel no resto
      fx = fx.filter((f) => agora - f.t < 380);
      for (const f of fx) {
        const q = (agora - f.t) / 380, x = cx + DIR[f.dir][0] * R, y = cy + DIR[f.dir][1] * R, resp = f.k === 'perfect' && !reduced && img('respingos_brancos');
        c.globalAlpha = 1 - q * q;
        if (resp) { const l = R * (3.4 + q * 2.2); c.save(); c.translate(x, y); c.rotate(f.r); c.drawImage(resp, -l / 2, -l * 0.303, l, l * 0.607); c.restore(); }
        c.strokeStyle = f.k === 'perfect' ? MAGC : TINTA; c.lineWidth = Math.max(0.5, (f.k === 'ok' ? 3 : 7) * (1 - q)); c.beginPath(); c.arc(x, y, s * (1 + q * (f.k === 'ok' ? 0.5 : 1.1)), 0, TAU); c.stroke();
        c.globalAlpha = 1;
      }

      // notas: a mais próxima por cima; encaixam na seta vazia no tempo certo
      for (let i = notes.length - 1; i >= 0; i--) {
        const n = notes[i], dt = n.t - t;
        if (n.hit || dt > travel || dt < -0.35) continue;
        const dist = R + (dt / travel) * (far - R);
        let alpha = n.miss ? U.clamp(0.7 + dt * 2, 0, 0.6) : 1;
        if (cond.flicker && !n.miss && dt > travel * 0.25 && dt < travel * 0.75) alpha *= Math.sin((t + n.t) * 22) > 0.1 ? 1 : 0.08; // mic falhando
        c.globalAlpha = alpha;
        const naBatida = Math.abs(n.t / spb - Math.round(n.t / spb)) < 0.1;
        seta(n.miss ? S2.errada : naBatida ? S2.branca : S2.magenta, cx + DIR[n.dir][0] * dist, cy + DIR[n.dir][1] * dist, n.dir);
        c.globalAlpha = 1;
      }

      // carimbo do julgamento à direita do trilho de cima, combo à esquerda
      const by = cy - meia - 16;
      if (jt < 0.6) {
        const sp = S2[judge.k], z = reduced ? 1 : 1 + Math.max(0, 0.09 - jt) * 2.4, w = sp.width / dpr, a = sp.height / dpr;
        c.save(); c.globalAlpha = Math.min(1, (0.6 - jt) / 0.12); c.translate(cx + meia + 12, by); c.rotate(-0.07); c.translate(w / 2, -a / 2); c.scale(z, z); c.drawImage(sp, -w / 2, -a / 2, w, a); c.restore();
      }
      if (combo >= 5) {
        const cr = Math.min(combo, 50) / 50, fs = g.fs * (1.25 + cr * 0.95), pop = reduced ? 1 : 1 + Math.max(0, 1 - (agora - comboAt) / 110) * 0.16;
        c.save(); c.translate(cx - meia - 14, by); c.rotate(-0.07); c.scale(pop, pop); c.textAlign = 'right'; c.lineJoin = 'round';
        const f2 = Math.max(13, g.fs * 0.5);
        c.font = LETRA(f2); const lw = c.measureText('COMBO').width;
        c.fillStyle = combo >= 20 ? MAG : PRETO; poli(c, [[-lw - f2 * 1.1, -f2 * 1.35], [0, -f2 * 1.35], [-f2 * 0.3, 0], [-lw - f2 * 1.4, 0]]); c.fill();
        c.fillStyle = TINTA; c.fillText('COMBO', -f2 * 0.65, -f2 * 0.32);
        c.font = LETRA(fs); c.strokeStyle = combo >= 20 ? MAG : PRETO; c.lineWidth = fs * 0.24; c.strokeText(String(combo), -2, -f2 * 1.65); c.fillText(String(combo), -2, -f2 * 1.65);
        c.restore();
      }
      // contagem de entrada: 4, 3, 2, 1 até o primeiro compasso
      const falta = Math.ceil((4 * spb - t) / spb);
      if (falta >= 1 && falta <= 4 && jt > 0.6) {
        c.save(); c.textAlign = 'center'; c.lineJoin = 'round'; c.translate(cx, cy); const z = reduced ? 1 : 1 + pulse * pulse * 0.35; c.scale(z, z);
        c.font = LETRA(R * 1.05); c.strokeStyle = PRETO; c.lineWidth = R * 0.3; c.strokeText(String(falta), 0, R * 0.38); c.fillStyle = TINTA; c.fillText(String(falta), 0, R * 0.38); c.restore();
      }
      placar();
    }


    function finish() {
      running = false; ended = true;
      if (beat) beat.stop();
      const total = Math.max(1, notes.length);
      const acc = (cnt.perfect + cnt.good * 0.7 + cnt.ok * 0.4) / total;
      const perf = Math.round(U.clamp(acc * 72 + (maxCombo / total) * 13 + hype * 0.15 + cond.bonus, 0, 100));
      UZ.Audio.sfx(perf >= 70 ? 'crowd' : perf >= 45 ? 'good' : 'bad');
      const linha = (k, n) => { const b = h('i'); b.style.setProperty('--v', n / total); return h('div.sh-l.j-' + k, h('span', JULGA[k]), b, h('b', n)); };
      const elNota = h('span', reduced ? perf : 0);
      const card = h('div.center-card.sh-tela.sh-fim', h('div.mg-ficha',
        h('div.sh-topo', h('div.mg-nota', { 'aria-label': `Nota do palco: ${perf} de 100` }, elNota),
          h('div', h('h2.disp', perf >= 80 ? 'Casa abaixo!' : perf >= 60 ? 'Mandou bem' : perf >= 40 ? 'Deu pro gasto' : 'Noite difícil'), h('p', 'Nota do palco, de 0 a 100'))),
        h('div.sh-conta', linha('perfect', cnt.perfect), linha('good', cnt.good), linha('ok', cnt.ok), linha('miss', cnt.miss)),
        h('div.mg-meta', h('span', 'Maior combo ', h('b', maxCombo)), h('span', 'Público no fim ', h('b', Math.round(hype) + '%')), h('span', cond.nome, cond.bonus ? h('b', ` ${cond.bonus > 0 ? '+' : ''}${cond.bonus} na nota`) : null)),
        h('p.sh-peso', `Essa nota vale 60% da noite e a sua habilidade (${Math.round(skill)}), 40%. Repertório e produção entram depois.`),
        h('div.mg-acoes', h('button.btn.red.big', { onclick: () => { cleanup(); done({ perf, stats: cnt, maxCombo, cond: condKey }); } }, 'Continuar'))));
      card.inert = true; // o polegar ainda está tocando: segura o botão por um instante
      setTimeout(() => { card.inert = false; const b = card.querySelector('.btn'); if (b) b.focus({ preventScroll: true }); }, 650);
      root.classList.add('pre');
      root.appendChild(card);
      if (!reduced) { const ini = performance.now(); const conta = () => { const q = Math.min(1, (performance.now() - ini) / 700); elNota.textContent = Math.round(perf * (1 - Math.pow(1 - q, 3))); if (q < 1 && !morto) requestAnimationFrame(conta); }; conta(); }
      espera();
    }


    function quit() {
      if (ended) return;
      UI.ask('Sair do palco?', 'O show será resolvido no automático, com base na sua habilidade.', () => { if (ended) return; running = false; if (beat) beat.stop(); cleanup(); done(null); }, { yes: 'Sair' });
    }
    function cleanup() {
      running = false; ended = true; morto = true;
      cancelAnimationFrame(raf);
      if (beat) beat.stop();
      document.removeEventListener('keydown', onKey);
      root.remove();
    }

    intro();
  };
})(typeof window !== 'undefined' ? window : globalThis);
