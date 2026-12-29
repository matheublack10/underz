/* UNDERZ — AMBIENTE: cenário do lugar atual no HUD. Pode ser ampliado e arrastado; ampliado, o HUD some.
 * Para colocar um cenário novo: salve a imagem em assets/ambientes/ e aponte aqui pelo "scene" da moradia
 * (js/data/catalog.js). Passo a passo em assets/ambientes/LEIA-ME.md.
 *
 * Como funciona: a cena mora num "mundo" de MW x MH unidades; a câmera v = {x, y, s} leva mundo -> tela
 * (tela = mundo * s + x,y) e é aplicada só por transform. Um único laço de quadros move a câmera, num destes movimentos:
 *   'voo' (abrir/fechar, com tempo fixo) | 'alvo' (zoom, teclas, volta ao limite) | 'solto' (inércia e mola na borda).
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const UI = UZ.UI, h = UI.h, icon = UI.icon;
  /** scene -> caminho da imagem (null = espaço vazio, ainda sem arte) */
  const CENAS = { familia: null, republica: null, kitnet: null, apto: null, apto_bom: null, loft: null, cobertura: null, casa: null, sobrado: null, mansao: null };

  const MW = 873, MH = 667;              // caixa da cena no esboço (x 320..1193, y 150..817 de 1920x1080)
  const LADRILHO = [96, 48];             // malha isométrica do chão
  const { min, max, abs, exp, hypot } = Math;
  const prende = (n, a, b) => max(a, min(b, n));
  const parado = () => document.documentElement.hasAttribute('data-calmo') || matchMedia('(prefers-reduced-motion: reduce)').matches;

  let host = null, amb, mundo, chao, alvoBtn, ctrl = null, ro = null;
  let aberto = false, chaveCena = null, vez = 0;
  let V = { w: 1, h: 1 };                 // tamanho da área
  let rep = { x: 0, y: 0, s: 1 };         // câmera em repouso
  let v = { x: 0, y: 0, s: 1 };           // câmera agora
  let mov = null, raf = 0, antes = 0;     // movimento em curso
  const dedos = new Map();                // ponteiros ativos
  let gesto = null, toque = null, abriuEm = 0, engoleClique = false;

  // ---------- medidas ----------
  function centrada(s) { return { s, x: (V.w - MW * s) / 2, y: (V.h - MH * s) / 2 }; }
  const cabe = () => min(V.w / MW, V.h / MH) * 0.92;
  const sAberta = () => max(cabe(), rep.s * 1.6);
  const sMin = () => min(cabe(), rep.s * 1.2);
  const sMax = () => sAberta() * 4;
  /** até onde a câmera pode ir: a cena nunca sai toda da tela */
  function faixa(s) {
    const f = (tela, cena) => { const m = tela * 0.38, a = tela - cena - m; return a < m ? [a, m] : [(tela - cena) / 2, (tela - cena) / 2]; };
    return { x: f(V.w, MW * s), y: f(V.h, MH * s) };
  }
  function limitada(c) { const s = prende(c.s, sMin(), sMax()), f = faixa(s); return { s, x: prende(c.x, ...f.x), y: prende(c.y, ...f.y) }; }
  /** muda a escala mantendo parado o ponto da tela p */
  const noPonto = (c, s, p) => ({ s, x: p.x - (p.x - c.x) * s / c.s, y: p.y - (p.y - c.y) * s / c.s });
  const local = (e) => { const r = amb.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };

  function medir() {
    if (!host || !host.isConnected) return;
    V = { w: host.clientWidth || 1, h: host.clientHeight || 1 };
    const u = min(V.w / 1920, V.h / 1080);
    const pai = host.parentNode, q = (c) => pai.querySelector(':scope > .hud-' + c);
    const viu = (el) => el && el.offsetHeight > 0;
    const dia = q('dia'), dir = q('dir'), notas = q('notas');
    if (V.w > V.h && V.h < 500 && viu(dia) && viu(dir) && viu(notas) && dir.offsetLeft - dia.offsetLeft - dia.offsetWidth > 160) { // celular deitado: vão entre os dois blocos de cima
      const a = dia.offsetLeft + dia.offsetWidth, b = dir.offsetLeft, chaoY = notas.offsetTop > V.h * 0.4 ? notas.offsetTop : V.h * 0.65;
      const s = min((b - a) * 1.1 / MW, chaoY * 0.94 / MH);
      rep = { s, x: (a + b) / 2 - MW * s / 2, y: chaoY / 2 - MH * s / 2 };
    } else if (V.w / V.h >= 1) { // deitado: mesma posição do esboço
      rep = { s: u, x: V.w * 756.5 / 1920 - MW * u / 2, y: V.h * 483.5 / 1080 - MH * u / 2 };
    } else { // em pé: centro do vão livre entre o topo e o que vier embaixo
      let a = 0, b = V.h;
      ['dia', 'dir'].map(q).filter(viu).forEach((el) => { const f = el.offsetTop + el.offsetHeight; if (f < V.h * 0.5) a = max(a, f); });
      ['notas', 'fone', 'nav'].map(q).filter(viu).forEach((el) => { if (el.offsetTop > V.h * 0.3) b = min(b, el.offsetTop); });
      if (b - a < 140) { a = V.h * 0.22; b = V.h * 0.55; }
      const s = min(V.w * 0.94 / MW, (b - a) * 0.94 / MH);
      rep = { s, x: (V.w - MW * s) / 2, y: (a + b) / 2 - MH * s / 2 };
    }
    Object.assign(alvoBtn.style, { left: rep.x + 'px', top: rep.y + 'px', width: MW * rep.s + 'px', height: MH * rep.s + 'px' });
    // chão: cobre a tela na menor escala possível (contando o elástico) mais um ladrilho de folga
    const s0 = min(rep.s, sMin()) * 0.6;
    chao.style.width = Math.ceil(V.w / s0 + LADRILHO[0] * 2) + 'px'; chao.style.height = Math.ceil(V.h / s0 + LADRILHO[1] * 2) + 'px';
    if (mov && mov.t === 'voo') mov.para = aberto ? centrada(sAberta()) : rep;
    else if (!aberto) ir(rep);
    else if (!gesto) { mov = null; ir(limitada(v)); }
  }

  // ---------- câmera ----------
  function ir(c) {
    v = { x: c.x, y: c.y, s: c.s };
    mundo.style.transform = `translate3d(${v.x}px, ${v.y}px, 0) scale(${v.s})`;
    if (!chaveCena) { // o ladrilho se repete, então basta andar dentro de um
      const lx = LADRILHO[0] * v.s, ly = LADRILHO[1] * v.s, m = (n, l) => ((n % l) + l) % l - l;
      chao.style.transform = `translate3d(${m(v.x, lx)}px, ${m(v.y, ly)}px, 0) scale(${v.s})`;
    }
  }
  function mover(m) {
    mov = m;
    if (parado() && m.t !== 'solto') { ir(m.para); return chegou(); }
    amb.classList.add('movendo');
    if (!raf) { antes = performance.now(); raf = requestAnimationFrame(passo); }
  }
  function chegou() {
    const m = mov; mov = null;
    if (!gesto) amb.classList.remove('movendo');
    botoes();
    if (m && m.fim) m.fim();
  }
  function passo(agora) {
    raf = 0;
    if (!mov || !amb.isConnected) return;
    const dt = min(0.034, max(0.001, (agora - antes) / 1000)); antes = agora;
    if (mov.t === 'voo') {
      mov.k = min(1, (mov.k || 0) + dt / 0.52);
      const e = 1 - Math.pow(1 - mov.k, 4), a = mov.de, b = mov.para;
      ir({ x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e, s: a.s + (b.s - a.s) * e });
      if (mov.k >= 1) chegou();
    } else if (mov.t === 'alvo') {
      const p = mov.para, k = 1 - exp(-dt / 0.085);
      if (abs(p.x - v.x) + abs(p.y - v.y) < 0.4 && abs(p.s / v.s - 1) < 0.0008) { ir(p); chegou(); }
      else ir({ x: v.x + (p.x - v.x) * k, y: v.y + (p.y - v.y) * k, s: v.s + (p.s - v.s) * k });
    } else {
      const f = faixa(v.s), c = { s: v.s }; let quieto = true;
      ['x', 'y'].forEach((e) => {
        const fora = v[e] - prende(v[e], ...f[e]);
        if (fora) mov[e] += (-190 * fora - 27.6 * mov[e]) * dt; else mov[e] *= exp(-dt * 3.6);
        c[e] = v[e] + mov[e] * dt;
        if (abs(fora) > 0.4 || abs(mov[e]) > 9) quieto = false;
      });
      ir(c);
      if (quieto) { ir(limitada(v)); chegou(); }
    }
    if (mov && !raf) raf = requestAnimationFrame(passo);
  }
  /** zoom suave num ponto (padrão: centro). Cliques seguidos somam sobre o destino, não sobre o meio do caminho. */
  function zoom(k, p) {
    const base = mov && mov.para ? mov.para : v, s = prende(base.s * k, sMin(), sMax());
    mover({ t: 'alvo', para: limitada(noPonto(base, s, p || { x: V.w / 2, y: V.h / 2 })) });
    botoes(s);
  }
  function andar(dx, dy) { const b = mov && mov.para ? mov.para : v; mover({ t: 'alvo', para: limitada({ s: b.s, x: b.x + dx, y: b.y + dy }) }); }

  // ---------- abrir e fechar ----------
  function botoes(s = v.s) {
    if (!ctrl) return;
    const marca = (b, off) => { b.classList.toggle('off', off); b.setAttribute('aria-disabled', off); };
    marca(ctrl.mais, s >= sMax() * 0.995); marca(ctrl.menos, s <= sMin() * 1.005);
  }
  function vizinhos(fora) { [...host.parentNode.children].forEach((el) => { if (el !== host) el.inert = fora; }); }
  function entrar() { // liga o modo ampliado sem mexer na câmera
    if (aberto || !host) return false;
    if (UZ.Phone && UZ.Phone.aberto) UZ.Phone.close();
    const teclado = document.activeElement === alvoBtn;
    aberto = true; abriuEm = performance.now(); toque = null;
    UZ.Hub.modo('ambiente'); vizinhos(true);
    amb.classList.add('on'); alvoBtn.hidden = true;
    const b = (cls, ic, rot, fn) => h('button.amb-b.' + cls, { type: 'button', 'aria-label': rot, onclick: fn }, icon(ic));
    const mais = b('amb-mais', 'mais', 'Aproximar', () => zoom(1.5)), menos = b('amb-menos', 'menos', 'Afastar', () => zoom(1 / 1.5));
    const x = b('amb-fechar', 'close', 'Fechar ambiente', () => Ambiente.fechar());
    ctrl = h('div.amb-ctrl', { role: 'group', 'aria-label': 'Controles do ambiente' }, x, mais, menos);
    ctrl.mais = mais; ctrl.menos = menos;
    amb.append(ctrl);
    if (teclado) x.focus({ preventScroll: true });
    return true;
  }
  function sair(modo) {
    const teclado = ctrl && ctrl.contains(document.activeElement), c = ctrl;
    aberto = false; ctrl = null; gesto = null; toque = null; engoleClique = false; dedos.clear();
    if (modo) UZ.Hub.modo(modo);
    vizinhos(false);
    amb.classList.remove('on', 'pegando'); alvoBtn.hidden = false;
    if (c) { c.inert = true; c.classList.add('saindo'); setTimeout(() => c.remove(), 180); }
    if (teclado) alvoBtn.focus({ preventScroll: true });
    mover({ t: 'voo', de: { ...v }, para: rep });
  }

  // ---------- gestos ----------
  const borracha = (d, t) => Math.sign(d) * (1 - 1 / (abs(d) * 0.55 / t + 1)) * t;
  function firmar() { // (re)começa o gesto a partir da câmera atual, com 1 ou 2 dedos
    const p = [...dedos.values()];
    if (!p.length) { gesto = null; return; }
    const b = p[1] || p[0];
    gesto = { n: min(2, p.length), v0: { ...v }, m0: { x: (p[0].x + b.x) / 2, y: (p[0].y + b.y) / 2 }, d0: max(12, hypot(p[0].x - b.x, p[0].y - b.y)), hist: [] };
    // se pegou no meio do elástico, desfaz a resistência para a cena não pular no dedo
    const f = faixa(v.s);
    [['x', V.w], ['y', V.h]].forEach(([e, t]) => { const l = prende(v[e], ...f[e]), d = v[e] - l; if (d) gesto.v0[e] = l + Math.sign(d) * (1 / (1 - min(0.9, abs(d) / t)) - 1) * t / 0.55; });
  }
  function seguir() {
    const p = [...dedos.values()], b = p[1] || p[0], g = gesto;
    const m = { x: (p[0].x + b.x) / 2, y: (p[0].y + b.y) / 2 };
    let s = g.v0.s;
    if (g.n === 2) {
      s *= hypot(p[0].x - b.x, p[0].y - b.y) / g.d0;
      const l = prende(s, sMin(), sMax()); s = l * Math.pow(s / l, 0.45);
    }
    const c = noPonto(g.v0, s, g.m0); c.x += m.x - g.m0.x; c.y += m.y - g.m0.y;
    const f = faixa(s);
    [['x', V.w], ['y', V.h]].forEach(([e, t]) => { const l = prende(c[e], ...f[e]); c[e] = l + borracha(c[e] - l, t); });
    g.m = m; ir(c);
    const t = g.t || performance.now(); g.hist.push([t, m.x, m.y]); while (g.hist.length > 2 && t - g.hist[0][0] > 90) g.hist.shift();
  }
  function baixou(e) {
    if (e.target.closest('.amb-ctrl') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    engoleClique = false;
    const p = local(e); p.x0 = p.x; p.y0 = p.y; p.t0 = performance.now(); dedos.set(e.pointerId, p);
    if (aberto) {
      e.preventDefault(); // não rouba foco nem seleciona
      amb.setPointerCapture(e.pointerId);
      mov = null; amb.classList.add('movendo', 'pegando'); firmar();
    } else if (dedos.size === 2) { // pinça já no HUD: amplia acompanhando os dedos
      engoleClique = true; entrar(); mov = null; amb.classList.add('movendo');
      dedos.forEach((_, id) => { try { amb.setPointerCapture(id); } catch (x) { /* dedo já saiu */ } });
      firmar();
    }
  }
  function mexeu(e) {
    const p = dedos.get(e.pointerId); if (!p) return;
    Object.assign(p, local(e)); if (gesto) gesto.t = e.timeStamp;
    if (hypot(p.x - p.x0, p.y - p.y0) > 9) p.andou = true;
    if (gesto) { if (gesto.n === 2 || p.andou) { if (!gesto.vale) { if (gesto.n === 1) firmar(); gesto.vale = true; gesto.t = e.timeStamp; } seguir(); } } else if (!aberto && p.andou) { // puxar a cena no HUD também amplia
      dedos.clear(); engoleClique = true; Ambiente.ampliar();
    }
  }
  function soltou(e) {
    const p = dedos.get(e.pointerId); if (!p) return;
    dedos.delete(e.pointerId);
    if (!gesto) return;
    const g = gesto;
    if (g.n === 2) dedos.forEach((d) => { d.andou = true; });
    if (dedos.size) { firmar(); gesto.vale = true; gesto.pinca = true; return; }
    gesto = null; amb.classList.remove('pegando');
    if ((g.n === 2 || g.pinca) && v.s < sMin() * 0.86) return Ambiente.fechar(); // fechou a pinça até o fim: volta ao HUD
    if (v.s < sMin() || v.s > sMax()) { const m = g.m || g.m0; return mover({ t: 'alvo', para: limitada(noPonto(v, prende(v.s, sMin(), sMax()), m)) }); }
    const agora = performance.now();
    if (!p.andou && e.type === 'pointerup') { // toque parado: conta para o toque duplo
      if (toque && agora - toque.t < 320 && hypot(p.x - toque.x, p.y - toque.y) < 36) {
        toque = null;
        const perto = v.s > sAberta() * 1.25, s = perto ? sAberta() : sAberta() * 2.2;
        return mover({ t: 'alvo', para: perto ? centrada(s) : limitada(noPonto(v, s, p)) });
      }
      if (agora - abriuEm > 450 && agora - p.t0 < 320) toque = { t: agora, x: p.x, y: p.y };
    }
    const a = g.hist[0], z = g.hist[g.hist.length - 1], vel = { x: 0, y: 0 };
    if (a && z && z[0] - a[0] > 12 && e.timeStamp - z[0] < 60 && !parado()) { const k = 1000 / (z[0] - a[0]); vel.x = prende((z[1] - a[1]) * k, -4200, 4200); vel.y = prende((z[2] - a[2]) * k, -4200, 4200); }
    if (parado()) { ir(limitada(v)); return chegou(); }
    mover({ t: 'solto', ...vel });
  }
  function roda(e) {
    if (e.target.closest('.amb-ctrl')) return;
    e.preventDefault();
    if (gesto) return;
    const d = e.deltaY * (e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 200 : 1);
    if (!aberto) { if (d < 0) Ambiente.ampliar(); return; }
    if (mov && mov.t === 'voo') return; // ainda abrindo
    zoom(exp(-prende(d, -160, 160) * (e.ctrlKey ? 0.011 : 0.0026)), local(e));
  }
  function tecla(e) {
    if (!aberto || !host || !host.isConnected || e.ctrlKey || e.metaKey || e.altKey) return;
    if (UI.stack.length || document.querySelector('.modal-bg:not(.saindo), .mg')) return;
    const passoT = e.shiftKey ? 260 : 110;
    const acao = {
      Escape: () => Ambiente.fechar(),
      ArrowLeft: () => andar(passoT, 0), ArrowRight: () => andar(-passoT, 0), ArrowUp: () => andar(0, passoT), ArrowDown: () => andar(0, -passoT),
      '+': () => zoom(1.35), '=': () => zoom(1.35), '-': () => zoom(1 / 1.35), _: () => zoom(1 / 1.35),
      0: () => mover({ t: 'alvo', para: centrada(sAberta()) }),
    }[e.key];
    if (acao) { e.preventDefault(); acao(); }
  }
  document.addEventListener('keydown', tecla);

  // ---------- cena ----------
  function trocar(src) {
    const n = ++vez, velhas = [...mundo.querySelectorAll('.amb-img')];
    const tirar = () => velhas.forEach((o) => { o.classList.remove('viva'); setTimeout(() => o.remove(), 600); });
    amb.classList.toggle('vazio', !src);
    if (!src) return tirar();
    const im = h('img.amb-img', { alt: '', draggable: 'false', src });
    const pronta = () => {
      if (n !== vez) return; // já mudou de casa de novo
      mundo.append(im); tirar();
      im.getBoundingClientRect(); im.classList.add('viva'); // força a transição a partir do estado inicial
    };
    im.decode().then(pronta, () => { if (n === vez) { chaveCena = null; amb.classList.add('vazio'); tirar(); ir(v); } }); // arquivo faltando = espaço vazio
  }

  const Ambiente = {
    CENAS,
    get aberto() { return aberto; },
    mount(el) {
      if (ro) ro.disconnect();
      cancelAnimationFrame(raf); raf = 0; mov = null; aberto = false; ctrl = null; gesto = null; toque = null; dedos.clear(); chaveCena = null; vez++;
      host = el;
      chao = h('div.amb-chao'); mundo = h('div.amb-mundo', h('i.amb-respingo'));
      alvoBtn = h('button.amb-alvo', { type: 'button', 'aria-label': 'Ampliar ambiente', onclick: () => { if (!engoleClique) Ambiente.ampliar(); engoleClique = false; } });
      amb = h('div.amb.vazio', h('div.amb-fundo', chao), mundo, alvoBtn);
      host.replaceChildren(amb);
      amb.addEventListener('pointerdown', baixou);
      amb.addEventListener('pointermove', mexeu);
      ['pointerup', 'pointercancel'].forEach((t) => amb.addEventListener(t, soltou));
      amb.addEventListener('pointerleave', (e) => { if (!aberto) dedos.delete(e.pointerId); });
      amb.addEventListener('wheel', roda, { passive: false });
      amb.addEventListener('dragstart', (e) => e.preventDefault());
      ro = new ResizeObserver(medir);
      ro.observe(host);
      [...host.parentNode.children].forEach((x) => { if (x !== host) ro.observe(x); });
      medir();
    },
    /** chamado a cada mudança do jogo: só age se o cenário mudou */
    draw() {
      if (!host) return;
      if (aberto && UZ.Hub.modoAtual !== 'ambiente') sair(null); // outra tela tomou o lugar
      const src = CENAS[UZ.Econ.home().scene] || null;
      if (src === chaveCena) return;
      chaveCena = src; trocar(src);
    },
    ampliar() { if (entrar()) mover({ t: 'voo', de: { ...v }, para: centrada(sAberta()) }); },
    fechar() { if (aberto) sair('normal'); },
  };
  UZ.Ambiente = Ambiente;
})(typeof window !== 'undefined' ? window : globalThis);
