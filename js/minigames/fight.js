/* UNDERZ — Minigame de CONFRONTO: luta arcade estilizada, sem sangue.
 * Golpe (A), esquiva (S), defesa (D), golpe especial (F, com a barra cheia).
 * O adversário avisa o ataque ("!") — esquivar na hora certa abre contra-ataque.
 * Golpes e defesa gastam fôlego; sem fôlego você fica lento.
 * Há sempre a opção de sair de cena (fugir/apaziguar).
 * Vencer não é automaticamente bom: o contexto (quem começou, público) decide.
 * done({win, margin, fled}) ou done(null) para resolver no automático.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h;
  UZ.MG = UZ.MG || {};
  const rnd = Math.random;

  // ---------- poses (ângulos em rad; 0 = para baixo, positivo = para a frente) ----------
  // lean tronco | hx, hy deslocam o quadril | t/s = coxa/canela (f frente, b trás) | u/a = braço/antebraço | hd cabeça | rot corpo todo
  const POSE = {
    idle: { lean: 0.14, hx: 0, hy: 0.03, tf: 0.5, sf: -0.12, tb: -0.38, sb: -0.62, uf: 0.62, af: 2.55, ub: 0.3, ab: 2.45, hd: 0.02, rot: 0 },
    windup: { lean: -0.24, hx: -0.06, hy: 0.05, tf: 0.55, sf: 0.05, tb: -0.3, sb: -0.62, uf: -1.25, af: 0.95, ub: 0.8, ab: 2.3, hd: 0, rot: 0 },
    soco: { lean: 0.5, hx: 0.2, hy: 0.06, tf: 0.95, sf: -0.1, tb: -0.75, sb: -0.85, uf: 1.66, af: 1.62, ub: -0.5, ab: 1.5, hd: 0.03, rot: 0 },
    chute: { lean: -0.5, hx: 0.16, hy: 0, tf: 1.72, sf: 1.6, tb: -0.12, sb: -0.1, uf: 0.5, af: 2.0, ub: -0.7, ab: 0.4, hd: 0.02, rot: 0 },
    dodge: { lean: -0.62, hx: -0.2, hy: 0.13, tf: 0.95, sf: -0.35, tb: -0.1, sb: -1.05, uf: 1.0, af: 2.6, ub: 0.7, ab: 2.5, hd: -0.03, rot: 0 },
    block: { lean: 0.02, hx: -0.03, hy: 0.07, tf: 0.6, sf: -0.25, tb: -0.45, sb: -0.75, uf: 1.45, af: 3.05, ub: 1.2, ab: 3.1, hd: -0.02, rot: 0 },
    hurt: { lean: -0.46, hx: -0.12, hy: 0.04, tf: 0.5, sf: 0.2, tb: -0.4, sb: -0.5, uf: 0.5, af: 1.2, ub: -0.9, ab: -0.2, hd: -0.05, rot: 0 },
    recover: { lean: 0.75, hx: 0.16, hy: 0.09, tf: 0.95, sf: -0.2, tb: -0.6, sb: -1.0, uf: 0.6, af: 0.9, ub: -0.8, ab: -0.4, hd: 0.04, rot: 0 },
    chao: { lean: 0.05, hx: 0, hy: 0, tf: 0.35, sf: -0.3, tb: -0.05, sb: -0.2, uf: 2.2, af: 2.6, ub: -0.5, ab: -0.2, hd: -0.03, rot: -1.5 },
  };
  const COR = { me: { a: '#f7f7f2', b: '#a69fb0' }, en: { a: '#aa1b85', b: '#5f0f4a' } };
  const TRACO = '#07060a';

  UZ.MG.fight = function (setup, done) {
    const S = UZ.S(), p = S.player, c = S.chars[setup.npc] || { nome: 'Rival', traits: { temper: 0.6 } };
    const temper = (c.traits && c.traits.temper) || 0.5;
    const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const me = { hp: 100, st: 100, sp: 0, act: 'idle', at: 0, x: 0.33, hurt: 0 };
    const en = { hp: 100, st: 100, act: 'idle', at: 0, next: 1.4, x: 0.67, hurt: 0, block: false };
    const myPow = 1 + Math.min(0.35, (p.gymStreak || 0) * 0.02) + (p.attrs.well - 50) / 300;
    const enPow = 0.85 + temper * 0.35;
    const enSpeed = U.clamp(0.95 - temper * 0.25, 0.6, 0.95); // tempo de aviso
    const LIMIT = 45;

    // ---------- estrutura ----------
    const root = h('div.mg.lut', { role: 'application', 'aria-label': 'Confronto com ' + c.nome });
    const relogio = h('b.lut-tempo.mono', String(LIMIT));
    const barra = (cls, nome) => { const i = h('i'), el = h('div.lut-barra.' + cls, { role: 'img', 'aria-label': nome }, i); return { el, i, v: -1 }; };
    const bHp = barra('vida', 'Sua vida'), bEn = barra('vida', 'Vida de ' + c.nome), bSt = barra('folego', 'Seu fôlego'), bSp = barra('esp', 'Barra do especial');
    const btSair = h('button.btn.sm.lut-sair', { onclick: () => flee() }, UI.icon('out'), 'Sair de cena');
    const placar = h('header.lut-placar',
      h('div.lut-lado', h('b.lut-nome', 'Você'), bHp.el, h('div.lut-mini', h('span', 'Fôlego'), bSt.el), h('div.lut-mini', h('span', 'Especial'), bSp.el)),
      relogio,
      h('div.lut-lado.op', h('b.lut-nome', c.nome), bEn.el, btSair));
    const canvas = h('canvas', { 'aria-hidden': 'true' });
    const avisos = h('div.lut-avisos', { role: 'status' });
    const controle = (cls, icone, nome, tecla, dica, down, up) => {
      const solta = up ? () => { b.classList.remove('ativo'); up(); } : null;
      const b = h('button.lut-bt.' + cls, {
        onpointerdown: (e) => { if (e.button) return; e.preventDefault(); if (up) { b.classList.add('ativo'); try { b.setPointerCapture(e.pointerId); } catch (x) { /* ok */ } } down(); },
        onpointerup: solta, onpointercancel: solta, onlostpointercapture: solta, oncontextmenu: (e) => e.preventDefault(),
      }, h('i.lut-nivel'), icone, h('span', h('b', nome), h('small', dica)), h('kbd', tecla));
      return b;
    };
    const svg = (d) => UI.svgEl('<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>');
    const btGolpe = controle('golpe', svg('M3 9l3-4h11l4 3v7l-4 4H9v-3H5l-2-3zM9 5v6M13 5v6M17 6v5M9 16h4'), 'Golpe', 'A', 'gasta fôlego', () => attack());
    const btEsq = controle('esquiva', svg('M14 4a2 2 0 1 0 .1 0M13 8l-6 3 1 5-4 5M8 15l5 1 2 5M12 10l4 3M22 6h-4M22 11h-3M22 16h-4'), 'Esquiva', 'S', 'na hora do !', () => dodge());
    const btDef = controle('defesa', svg('M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6zM12 7v10'), 'Defesa', 'D', 'segure', () => block(true), () => block(false));
    const btEsp = controle('especial', svg('M13 2L4 14h7l-1 8 9-12h-7z'), 'Especial', 'F', 'barra cheia', () => special());
    const pad = h('div.lut-controles', btDef, btEsq, btEsp, btGolpe);
    root.append(canvas, placar, avisos, pad);
    document.body.appendChild(root);
    const g = canvas.getContext('2d');
    const respingo = new Image(); respingo.src = 'assets/ui/respingos_brancos.webp';

    let running = false, ended = false, raf = 0, last = 0, t = 0, shake = 0;
    let fx = [], fundo = null, golpeEsp = false, fim = 0;
    /** aviso grande no alto da arena; tom: bom | ruim | neutro */
    const pop = (text, tom) => { avisos.replaceChildren(h('b.' + (tom || 'neutro'), text)); };

    function intro() {
      const ctxTxt = setup.startedBy === 'player' ? 'Foi você quem foi tirar satisfação.' : `${c.nome} veio pra cima de você.`;
      const euComecei = setup.startedBy === 'player';
      const go = h('button.btn.red.big', { onclick: () => { card.remove(); start(); } }, 'Encarar');
      const card = h('div.lut-carta',
        h('div.lut-carta-corpo',
          h('h2.disp', 'A situação esquentou'),
          h('p.lead', ctxTxt + ' ' + (setup.public ? 'Tem gente filmando.' : 'Sem plateia, por enquanto.')),
          h('div.lut-colunas',
            h('div.lut-aviso',
              h('h3', 'Vencer nem sempre é bom'),
              h('p', euComecei ? 'Quem foi atrás foi você: ganhar rende pouco respeito e perder custa mais.' : 'Você está se defendendo: ganhar rende respeito, mas ninguém sai de uma briga sem desgaste.'),
              setup.public ? h('p', 'Com câmera por perto, a briga pode virar vídeo, processo e problema com marcas.') : null,
              h('p', 'Sair de cena sempre é uma opção, e às vezes a melhor.')),
            h('dl.lut-teclas',
              [['A', 'Golpe', 'gasta fôlego'], ['S', 'Esquiva', 'na hora do ! abre o contra-ataque'], ['D', 'Defesa', 'segure para apanhar menos'], ['F', 'Especial', 'com a barra cheia']].map(([k, n, d]) => h('div', h('dt', h('kbd', k), n), h('dd', d)))))),
        h('div.lut-carta-pe', go,
          h('button.btn', { onclick: () => { cleanup(); done({ win: false, margin: 0, fled: true }); } }, 'Apaziguar e ir embora'),
          h('button.btn.ghost', { onclick: () => { cleanup(); done(null); } }, 'Resolver no automático')));
      root.classList.add('parado');
      root.appendChild(card);
      go.focus({ preventScroll: true });
      draw(0);
    }
    function start() { UZ.Audio.init(); root.classList.remove('parado'); if (document.activeElement) document.activeElement.blur(); running = true; last = performance.now(); raf = requestAnimationFrame(loop); }

    // ---------- ações do jogador ----------
    function attack() {
      if (!running || me.act === 'atk' || me.act === 'dodge' || me.hurt > 0) return;
      const cost = 17;
      if (me.st < cost) { pop('Sem fôlego'); return; }
      me.st -= cost; me.act = 'atk'; me.at = t; golpeEsp = false;
      setTimeout(() => {
        if (!running) return;
        const counter = en.act === 'recover';
        if (en.block && !counter) { en.st = Math.max(0, en.st - 12); me.st = Math.max(0, me.st - 6); pop('Bloqueou'); impacto(1, 0.5, true); UZ.Audio.sfx('whoosh'); }
        else {
          const dmg = (counter ? 15 : 8) * myPow * (0.85 + rnd() * 0.3);
          en.hp = Math.max(0, en.hp - dmg); en.hurt = 0.25; shake = 6;
          me.sp = Math.min(100, me.sp + (counter ? 22 : 10));
          pop(counter ? 'Contra-ataque!' : 'Acertou', 'bom'); impacto(1, counter ? 1.3 : 0.9);
          UZ.Audio.sfx('hit');
        }
      }, 140);
    }
    function dodge() {
      if (!running || me.act === 'dodge' || me.hurt > 0) return;
      if (me.st < 8) { pop('Sem fôlego'); return; }
      me.st -= 8; me.act = 'dodge'; me.at = t; UZ.Audio.sfx('whoosh');
    }
    function block(on) { if (!running) return; me.blocking = !!on && me.st > 5; }
    function special() {
      if (!running || me.sp < 100 || me.hurt > 0) { if (running && me.sp < 100) pop('Especial carregando'); return; }
      me.sp = 0; me.act = 'atk'; me.at = t; golpeEsp = true;
      setTimeout(() => { if (!running) return; const dmg = 24 * myPow; en.hp = Math.max(0, en.hp - dmg); en.hurt = 0.5; shake = 12; pop('Especial!', 'bom'); impacto(1, 1.8); UZ.Audio.sfx('perfect'); }, 160);
    }
    function onKey(e) {
      const k = e.key.toLowerCase();
      if (e.repeat && k !== 'd') return;
      if (k === 'a' || k === 'j') { e.preventDefault(); attack(); }
      else if (k === 's' || k === 'k') { e.preventDefault(); dodge(); }
      else if (k === 'd' || k === 'l') { e.preventDefault(); block(true); }
      else if (k === 'f' || k === ' ') { e.preventDefault(); special(); }
      else if (k === 'escape') flee();
    }
    function onKeyUp(e) { const k = e.key.toLowerCase(); if (k === 'd' || k === 'l') block(false); }
    document.addEventListener('keydown', onKey);
    document.addEventListener('keyup', onKeyUp);
    const soltar = () => block(false);
    window.addEventListener('blur', soltar);

    // ---------- IA do adversário ----------
    function enemyThink(dt) {
      if (en.hurt > 0) { en.hurt -= dt; return; }
      en.st = Math.min(100, en.st + dt * 14);
      if (en.act === 'idle') {
        en.next -= dt;
        en.block = me.act === 'atk' ? rnd() < 0.38 + temper * 0.15 : en.block && rnd() < 0.9;
        if (en.next <= 0) { en.act = 'windup'; en.at = t; en.block = false; }
      } else if (en.act === 'windup') {
        if (t - en.at >= enSpeed) {
          en.act = 'strike'; en.at = t;
          const dodged = me.act === 'dodge' && t - me.at < 0.42;
          if (dodged) { en.act = 'recover'; en.at = t; pop('Esquivou! Contra-ataque', 'bom'); me.sp = Math.min(100, me.sp + 15); }
          else if (me.blocking && me.st > 5) { me.st = Math.max(0, me.st - 18); me.hp = Math.max(0, me.hp - 3 * enPow); pop('Defendeu'); impacto(-1, 0.5, true); UZ.Audio.sfx('whoosh'); }
          else { me.hp = Math.max(0, me.hp - (13 + temper * 8) * enPow * (0.85 + rnd() * 0.3)); me.hurt = 0.35; shake = 9; pop('Levou', 'ruim'); impacto(-1, 1.1); UZ.Audio.sfx('hit'); }
        }
      } else if (en.act === 'strike') {
        if (t - en.at > 0.25) { en.act = 'idle'; en.next = 0.55 + rnd() * 1.1 * (1.2 - temper * 0.4); }
      } else if (en.act === 'recover') {
        if (t - en.at > 0.85) { en.act = 'idle'; en.next = 0.8 + rnd(); }
      }
    }

    function loop(now) {
      if (!running) return;
      const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now; t += dt;
      me.st = Math.min(100, me.st + dt * (me.blocking ? 4 : 14));
      if (me.blocking) me.st = Math.max(0, me.st - dt * 6);
      if (me.hurt > 0) me.hurt -= dt;
      if (me.act === 'atk' && t - me.at > 0.3) me.act = 'idle';
      if (me.act === 'dodge' && t - me.at > 0.5) me.act = 'idle';
      enemyThink(dt);
      shake = Math.max(0, shake - dt * 40);
      draw(dt);
      if (me.hp <= 0 || en.hp <= 0 || t >= LIMIT) return end();
      raf = requestAnimationFrame(loop);
    }

    // ---------- desenho ----------
    function impacto(lado, forca, seco) { fx.push({ lado, forca, seco, at: performance.now(), rot: rnd() * 6 }); if (fx.length > 5) fx.shift(); }
    const suave = (L, alvo, k) => { for (const q in alvo) L[q] += (alvo[q] - L[q]) * k; };
    const LP = Object.assign({}, POSE.idle), LE = Object.assign({}, POSE.idle);
    const capuzOp = c.g !== 'f';

    /** lutador em silhueta: você branco, adversário magenta; membros de trás mais escuros */
    function lutador(x, y, s, dir, cor, L, eu, resp) {
      g.save(); g.translate(x, y); g.scale(dir, 1);
      if (L.rot < -0.01) { g.translate(-L.rot * s * 0.32, L.rot * s * 0.05); g.rotate(L.rot); }
      g.lineCap = 'round'; g.lineJoin = 'round';
      const P = (o, a, d) => [o[0] + Math.sin(a) * d * s, o[1] + Math.cos(a) * d * s];
      const quad = [L.hx * s, (-0.5 + L.hy) * s], tr = L.lean;
      const omb = [quad[0] + Math.sin(tr) * 0.34 * s, quad[1] - Math.cos(tr) * 0.34 * s - resp * s * 0.006];
      const linha = (pts, w, col) => { g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]); g.lineWidth = w * s; g.strokeStyle = col; g.stroke(); };
      const membro = (pts, w, col) => { linha(pts, w + 0.028, TRACO); linha(pts, w, col); };
      const pe = (p, col, a) => { g.save(); g.translate(p[0], p[1]); g.rotate(a); g.beginPath(); g.moveTo(-0.055 * s, -0.045 * s); g.lineTo(0.045 * s, -0.045 * s); g.lineTo(0.125 * s, 0.005 * s); g.lineTo(0.125 * s, 0.032 * s); g.lineTo(-0.06 * s, 0.032 * s); g.closePath(); g.lineWidth = 0.014 * s; g.strokeStyle = TRACO; g.fillStyle = col; g.fill(); g.stroke(); g.restore(); };
      const mao = (p, col) => { g.beginPath(); g.arc(p[0], p[1], 0.048 * s, 0, 7); g.fillStyle = col; g.lineWidth = 0.014 * s; g.strokeStyle = TRACO; g.fill(); g.stroke(); };
      const perna = (at, as, col, dx) => { const q = [quad[0] + dx * s, quad[1]], j = P(q, at, 0.245), p = P(j, as, 0.235); membro([q, j, P(j, as, 0.17)], 0.12, col); linha([q, j], 0.135, col); pe([p[0], p[1] + 0.005 * s], col, L.rot < -0.5 ? 0 : -Math.max(0, as) * 0.9); };
      const braco = (au, aa, col, dx) => { const o = [omb[0] + dx * s, omb[1] + 0.045 * s], e = P(o, au, 0.17), m = P(e, aa, 0.17); membro([o, e, m], 0.088, col); mao(m, col); };
      braco(L.ub, L.ab, cor.b, -0.05);
      perna(L.tb, L.sb, cor.b, -0.03);
      perna(L.tf, L.sf, cor.a, 0.03);
      // tronco de moletom
      g.save(); g.translate(...quad); g.rotate(tr);
      g.beginPath(); g.moveTo(-0.115 * s, 0.05 * s); g.lineTo(-0.14 * s, -0.27 * s); g.quadraticCurveTo(-0.13 * s, -0.37 * s, -0.03 * s, -0.385 * s); g.lineTo(0.05 * s, -0.385 * s); g.quadraticCurveTo(0.135 * s, -0.36 * s, 0.13 * s, -0.25 * s); g.lineTo(0.11 * s, 0.05 * s); g.closePath();
      g.lineWidth = 0.028 * s; g.strokeStyle = TRACO; g.stroke(); g.fillStyle = cor.a; g.fill();
      g.lineWidth = 0.014 * s; g.beginPath(); g.moveTo(-0.06 * s, -0.05 * s); g.lineTo(0.07 * s, -0.05 * s); g.lineTo(0.1 * s, 0.02 * s); g.moveTo(0.05 * s, -0.36 * s); g.lineTo(0.06 * s, -0.27 * s); g.stroke();
      g.restore();
      // cabeça de perfil
      g.save(); g.translate(omb[0] + (Math.sin(tr) * 0.1 + L.hd + 0.02) * s, omb[1] - 0.125 * s); g.rotate(tr * 0.55);
      const r = 0.1 * s; g.lineWidth = 0.028 * s; g.strokeStyle = TRACO; g.fillStyle = cor.a;
      const rosto = () => { g.beginPath(); g.moveTo(-0.5 * r, 1.25 * r); g.lineTo(-0.55 * r, 0.75 * r); g.quadraticCurveTo(-1.05 * r, 0.3 * r, -0.95 * r, -0.3 * r); g.quadraticCurveTo(-0.8 * r, -1.05 * r, 0.05 * r, -1.05 * r); g.quadraticCurveTo(0.8 * r, -1 * r, 0.85 * r, -0.25 * r); g.lineTo(1.12 * r, 0.22 * r); g.lineTo(0.88 * r, 0.34 * r); g.lineTo(0.86 * r, 0.72 * r); g.quadraticCurveTo(0.75 * r, 1 * r, 0.3 * r, 0.95 * r); g.lineTo(0.35 * r, 1.3 * r); g.closePath(); };
      if (!eu && !capuzOp) { g.beginPath(); g.moveTo(-0.3 * r, -0.95 * r); g.quadraticCurveTo(-2.1 * r, -0.9 * r, -1.9 * r, 0.6 * r); g.quadraticCurveTo(-1.9 * r, 1.5 * r, -2.5 * r, 2.1 * r); g.quadraticCurveTo(-1.2 * r, 2 * r, -0.9 * r, 0.6 * r); g.closePath(); g.stroke(); g.fillStyle = cor.b; g.fill(); g.fillStyle = cor.a; }
      rosto(); g.stroke(); g.fill();
      g.lineWidth = 0.013 * s; g.beginPath();
      if (eu) { g.moveTo(-0.95 * r, -0.12 * r); g.lineTo(0.86 * r, -0.42 * r); g.stroke(); g.beginPath(); g.moveTo(-0.9 * r, -0.35 * r); g.lineTo(-1.65 * r, -0.12 * r); g.lineTo(-1.62 * r, 0.1 * r); g.lineTo(-0.9 * r, 0 * r); g.closePath(); g.fill(); g.stroke(); }
      else if (capuzOp) { g.fillStyle = cor.b; g.beginPath(); g.moveTo(0.55 * r, -1.02 * r); g.quadraticCurveTo(-1.3 * r, -1.5 * r, -1.35 * r, 0.1 * r); g.quadraticCurveTo(-1.35 * r, 1 * r, -0.8 * r, 1.5 * r); g.lineTo(0.3 * r, 1.45 * r); g.quadraticCurveTo(-0.35 * r, 0.6 * r, -0.05 * r, -0.2 * r); g.quadraticCurveTo(0.1 * r, -0.75 * r, 0.55 * r, -1.02 * r); g.closePath(); g.fill(); g.stroke(); }
      else { g.moveTo(-0.9 * r, -0.3 * r); g.quadraticCurveTo(0.2 * r, -0.2 * r, 0.75 * r, -0.62 * r); g.stroke(); }
      g.lineWidth = 0.016 * s; g.beginPath(); g.moveTo(0.42 * r, -0.12 * r); g.lineTo(0.78 * r, 0.02 * r); g.stroke();
      g.restore();
      braco(L.uf, L.af, cor.a, 0.04);
      g.restore();
    }

    /** beco: desenhado uma vez por tamanho de tela */
    function beco(W, H, dpr, chao) {
      const cv = document.createElement('canvas'); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      const b = cv.getContext('2d'); b.scale(dpr, dpr);
      let x = 911; const r = () => { x = (x * 16807) % 2147483647; return x / 2147483647; };
      const ret = (col, a, c1, d, e) => { b.fillStyle = col; b.fillRect(a, c1, d, e); };
      const pol = (col, ...p) => { b.fillStyle = col; b.beginPath(); p.forEach((q, i) => (i ? b.lineTo(q[0], q[1]) : b.moveTo(q[0], q[1]))); b.closePath(); b.fill(); };
      const cx = W / 2, u = Math.min(W, H * 1.5), v = Math.min(u * 0.2, 170), ft = chao * 0.93;
      ret('#050407', 0, 0, W, H);
      // rua ao fundo da viela
      ret('#1a1521', cx - v, 0, v * 2, ft);
      for (let i = 0; i < 4; i++) { const bw = v * 0.5, bh = ft * (0.32 + r() * 0.3); ret('#0e0b12', cx - v + i * bw, ft - bh, bw + 1, bh); if (r() > 0.4) ret('#4a3a56', cx - v + i * bw + bw * 0.3, ft - bh + 16, bw * 0.22, bw * 0.3); }
      // paredes em perspectiva + tijolos soltos
      pol('#17131c', [0, 0], [cx - v, 0], [cx - v, ft], [0, chao * 1.05]); pol('#17131c', [W, 0], [cx + v, 0], [cx + v, ft], [W, chao * 1.05]);
      b.fillStyle = '#231d2a';
      for (let i = 0; i < 90; i++) { const lado = r() > 0.5, px = lado ? r() * (cx - v - 40) : cx + v + r() * (cx - v - 40), fy = r() * chao * 0.95, w = 22 + r() * 16; b.fillRect(px, Math.round(fy / 13) * 13, w, 9); }
      // lambe-lambes, cano, escada e porta de aço
      const pw = Math.min(110, W * 0.13);
      [[0.13, 0.34, '#2b2433'], [0.215, 0.38, '#3a0a2e'], [0.79, 0.33, '#2b2433'], [0.88, 0.39, '#211b28']].forEach(([a, c1, col], i) => { b.save(); b.translate(W * a, chao * c1); b.rotate((i % 2 ? 1 : -1) * 0.03); ret(col, -pw / 2, 0, pw, pw * 1.35); ret('#0e0b12', -pw * 0.36, pw * 0.14, pw * 0.72, pw * 0.5); ret('#4a4055', -pw * 0.36, pw * 0.78, pw * 0.72, 8); ret('#4a4055', -pw * 0.36, pw * 0.96, pw * 0.45, 8); b.restore(); });
      ret('#0b090e', cx - v - 34, 0, 12, ft); ret('#0b090e', cx + v + 22, 0, 9, ft);
      ret('#0b090e', cx + v + 60, chao * 0.2, Math.max(90, W * 0.12), 8); for (let i = 0; i < 9; i++) ret('#0b090e', cx + v + 60 + i * Math.max(90, W * 0.12) / 8, chao * 0.12, 4, chao * 0.09);
      // luminária e cone de luz
      ret('#0b090e', cx - 3, 0, 6, H * 0.06); pol('#231c2b', [cx - 30, H * 0.075], [cx + 30, H * 0.075], [cx + u * 0.42, chao * 1.02], [cx - u * 0.42, chao * 1.02]);
      pol('#f7f7f2', [cx - 34, H * 0.06], [cx + 34, H * 0.06], [cx + 26, H * 0.078], [cx - 26, H * 0.078]);
      // chão, faixa de luz e poça
      ret('#0a080d', 0, ft, W, H - ft); pol('#1b1622', [cx - u * 0.42, chao * 0.975], [cx + u * 0.42, chao * 0.975], [cx + u * 0.6, chao * 1.13], [cx - u * 0.6, chao * 1.13]);
      b.fillStyle = '#2f2739'; b.beginPath(); b.ellipse(cx + u * 0.16, chao * 1.085, u * 0.13, u * 0.012, 0, 0, 7); b.fill();
      // caçamba
      const lx = Math.max(6, cx - u * 0.72), lw = u * 0.2, lh = u * 0.13; pol('#0b090e', [lx, chao * 0.98 - lh], [lx + lw, chao * 0.98 - lh], [lx + lw * 0.93, chao * 0.99], [lx + lw * 0.07, chao * 0.99]); pol('#2b2433', [lx - 6, chao * 0.98 - lh], [lx + lw * 0.2, chao * 0.98 - lh * 1.25], [lx + lw + 6, chao * 0.98 - lh], [lx + lw + 6, chao * 0.98 - lh * 0.92], [lx - 6, chao * 0.98 - lh * 0.92]);
      // gente em volta (e celulares filmando, se a briga é pública)
      if (setup.public) {
        const n = Math.max(6, Math.round(W / 95)), k = Math.min(1, u / 700) * 0.62 + 0.18;
        for (let i = 0; i < n; i++) {
          const f = (i + 0.5) / n, longe = Math.abs(f - 0.5); if (longe < 0.07) continue;
          const px = f * W + (r() - 0.5) * 30, top = ft - (150 + r() * 34) * k, cor = i % 2 ? '#2d2537' : '#3a3044';
          b.fillStyle = cor; b.beginPath(); b.ellipse(px, top, 19 * k, 23 * k, 0, 0, 7); b.fill();
          b.beginPath(); b.moveTo(px - 48 * k, ft + 12); b.lineTo(px - 46 * k, top + 66 * k); b.quadraticCurveTo(px - 40 * k, top + 32 * k, px, top + 28 * k); b.quadraticCurveTo(px + 40 * k, top + 32 * k, px + 46 * k, top + 66 * k); b.lineTo(px + 48 * k, ft + 12); b.fill();
          if (r() > 0.35) { const d = f < 0.5 ? 1 : -1; b.strokeStyle = cor; b.lineWidth = 15 * k; b.lineCap = 'round'; b.beginPath(); b.moveTo(px + d * 34 * k, top + 60 * k); b.lineTo(px + d * 58 * k, top + 34 * k); b.lineTo(px + d * 52 * k, top - 8 * k); b.stroke(); ret('#d9d3e0', px + d * 52 * k - 9 * k, top - 38 * k, 19 * k, 32 * k); ret('#0b090e', px + d * 52 * k - 6 * k, top - 34 * k, 13 * k, 24 * k); ret('#aa1b85', px + d * 52 * k + 1 * k, top - 32 * k, 4 * k, 4 * k); }
        }
      }
      return cv;
    }

    const pintaBarra = (b, v) => { v = Math.round(v * 2) / 2; if (b.v === v) return; b.v = v; b.i.style.clipPath = 'polygon(0 0, ' + v + '% 0, calc(' + v + '% - ' + (v > 6 ? 9 : 0) + 'px) 100%, 0 100%)'; b.el.classList.toggle('baixa', v <= 28); };
    const poseDe = (o, eu) => {
      if (fim && o.hp <= 0) return POSE.chao;
      if (o.hurt > 0) return POSE.hurt;
      if (eu ? me.blocking && me.act === 'idle' : en.block && en.act === 'idle') return POSE.block;
      if (o.act === 'atk') return golpeEsp ? POSE.chute : POSE.soco;
      if (o.act === 'strike') return POSE.soco;
      return POSE[o.act] || POSE.idle;
    };
    function draw(dt) {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = canvas.clientWidth, H = canvas.clientHeight;
      if (!W || !H) return;
      const deitado = H < 520 && W > H, chao = deitado ? H * 0.86 : W < 760 ? H * 0.66 : H * 0.79;
      const cw = Math.round(W * dpr), ch = Math.round(H * dpr);
      if (canvas.width !== cw || canvas.height !== ch || !fundo) { canvas.width = cw; canvas.height = ch; fundo = beco(W, H, dpr, chao); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#050407'; g.fillRect(0, 0, cw, ch);
      if (shake && !reduced) g.translate((rnd() - 0.5) * shake * dpr * 1.6, (rnd() - 0.5) * shake * dpr * 1.6);
      g.drawImage(fundo, 0, 0); g.scale(dpr, dpr);
      const agora = performance.now(), s = Math.min(chao * (deitado ? 0.72 : 0.66), W * (W < 760 ? 0.72 : 0.5)), cx = W / 2, d = s * (W < 760 ? 0.32 : 0.39);
      const pm = poseDe(me, true), pe = poseDe(en, false);
      suave(LP, pm, Math.min(1, dt * (pm === POSE.soco || pm === POSE.chute || pm === POSE.hurt ? 26 : 13)));
      suave(LE, pe, Math.min(1, dt * (pe === POSE.soco || pe === POSE.hurt ? 26 : 11)));
      const resp = reduced ? 0 : Math.sin(agora / 260), resp2 = reduced ? 0 : Math.sin(agora / 230 + 2);
      g.fillStyle = '#060508'; [cx - d + LP.hx * s, cx + d - LE.hx * s].forEach((x) => { g.beginPath(); g.ellipse(x, chao + 6, s * 0.27, s * 0.028, 0, 0, 7); g.fill(); });
      const eu = () => lutador(cx - d, chao, s, 1, COR.me, LP, true, resp), ele = () => lutador(cx + d, chao, s, -1, COR.en, LE, false, resp2);
      if (me.act === 'atk') { ele(); eu(); } else { eu(); ele(); }
      // aviso de ataque
      if (en.act === 'windup' && !fim) {
        const p = reduced ? 1 : 1 + Math.sin(agora / 45) * 0.07, ax = cx + d + s * 0.06, ay = chao - s * 1.16, z = s * 0.1 * p;
        g.fillStyle = '#ffc247'; g.strokeStyle = TRACO; g.lineWidth = s * 0.03; g.lineJoin = 'round';
        g.beginPath(); g.moveTo(ax - z * 0.42, ay - z * 1.15); g.lineTo(ax + z * 0.5, ay - z * 1.25); g.lineTo(ax + z * 0.2, ay + z * 0.35); g.lineTo(ax - z * 0.2, ay + z * 0.35); g.closePath(); g.moveTo(ax - z * 0.24, ay + z * 0.62); g.lineTo(ax + z * 0.24, ay + z * 0.58); g.lineTo(ax + z * 0.2, ay + z * 1.02); g.lineTo(ax - z * 0.2, ay + z * 1.04); g.closePath(); g.stroke(); g.fill();
      }
      // respingo de tinta e estalo do golpe
      fx = fx.filter((f) => agora - f.at < 420);
      for (const f of fx) {
        const k = (agora - f.at) / 420, x = cx + f.lado * d * 0.72, y = chao - s * 0.76, z = s * 0.42 * f.forca * (0.5 + Math.sqrt(k) * 0.7);
        g.save(); g.translate(x, y); g.globalAlpha = 1 - k * k;
        if (!f.seco && respingo.complete && respingo.naturalWidth) { g.save(); g.rotate(f.rot); g.drawImage(respingo, -z * 1.3, -z * 0.8, z * 2.6, z * 1.6); g.restore(); }
        g.fillStyle = f.seco ? '#c9c3d1' : '#f7f7f2'; g.beginPath(); for (let i = 0; i < 18; i++) { const a = f.rot + i * Math.PI / 9, q = (i % 2 ? 0.16 : 0.46) * z * (1 - k * 0.8); g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.closePath(); g.fill();
        g.restore();
      }
      pintaBarra(bHp, me.hp); pintaBarra(bEn, en.hp); pintaBarra(bSt, me.st); pintaBarra(bSp, me.sp);
      const cheio = me.sp >= 100; if (btEsp.classList.contains('pronta') !== cheio) btEsp.classList.toggle('pronta', cheio);
      btEsp.firstChild.style.transform = 'scaleX(' + (me.sp / 100).toFixed(2) + ')';
      const sem = me.st < 17; if (btGolpe.classList.contains('sem') !== sem) btGolpe.classList.toggle('sem', sem);
      const seg = String(Math.max(0, Math.ceil(LIMIT - t))); if (relogio.textContent !== seg) { relogio.textContent = seg; relogio.classList.toggle('fim', +seg <= 10); }
    }

    function end() {
      running = false; ended = true;
      const margin = U.clamp((me.hp - en.hp) / 100, -1, 1);
      const win = en.hp <= 0 || (me.hp > 0 && me.hp >= en.hp);
      UZ.Audio.sfx(win ? 'good' : 'bad');
      const nocaute = en.hp <= 0 || me.hp <= 0;
      me.blocking = false; me.act = en.act = 'idle'; en.block = false; root.classList.add('acabou'); btSair.classList.add('hide');
      // só imagem: a queda termina de cair antes do cartão
      fim = performance.now();
      const cair = (now) => { if (!root.isConnected) return; const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now; me.hurt = Math.max(0, me.hurt - dt); en.hurt = Math.max(0, en.hurt - dt); shake = Math.max(0, shake - dt * 40); draw(dt); if (now - fim < 1800) raf = requestAnimationFrame(cair); };
      raf = requestAnimationFrame(cair);
      setTimeout(() => {
        if (!root.isConnected) return;
        const go = h('button.btn.red.big', { onclick: () => { cleanup(); done({ win, margin, fled: false }); } }, 'Continuar');
        avisos.replaceChildren(); root.classList.add('parado');
        root.appendChild(h('div.lut-carta.lut-fim' + (win ? '.venceu' : '.perdeu'),
          h('div.lut-carta-corpo',
            h('h2.disp', en.hp <= 0 ? 'Você levou a melhor' : me.hp <= 0 ? 'Você foi ao chão' : 'Separaram a briga'),
            nocaute ? null : h('p.lead', win ? 'A vantagem era sua.' : 'A vantagem era de ' + c.nome + '.'),
            h('div.lut-saldo', h('span', 'Você'), h('b.mono', Math.round(me.hp)), h('i'), h('b.mono', Math.round(en.hp)), h('span', c.nome)),
            h('p', (win ? 'Ganhar na mão não encerra o assunto. ' : '') + 'As consequências dependem de quem começou, de quem viu e de quem filmou.')),
          h('div.lut-carta-pe', go)));
        go.focus({ preventScroll: true });
      }, nocaute ? 850 : 350);
    }
    function flee() {
      if (ended) return;
      running = false; ended = true;
      cleanup();
      done({ win: false, margin: 0, fled: true });
    }
    function cleanup() {
      running = false; cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', soltar);
      root.remove();
    }
    intro();
  };
})(typeof window !== 'undefined' ? window : globalThis);
