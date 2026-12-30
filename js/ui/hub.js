/* UNDERZ — HUD principal. Cada região é desenhada só quando muda (Hub.regiao),
 * para transições e animações não reiniciarem a cada atualização do jogo.
 * Modos (data-modo em #app): 'normal' | 'celular' (telefone toma a direita) | 'ambiente' (cenário ampliado, HUD some).
 * Acontecimentos (decisões, compromissos, avanço do tempo) ficam em acontecimentos.js.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;

  let root = null, reg = {}, chaves = {};
  let grana = null, granaAnim = 0, energia = null, vistas = null, base = 0, vigia = null;
  const LOCAL = { familia: 'Casa da família', republica: 'República', kitnet: 'Kitnet', apto: 'Apartamento', apto_bom: 'Apartamento', loft: 'Loft', cobertura: 'Cobertura', casa: 'Casa', sobrado: 'Sobrado', mansao: 'Mansão' };
  const ICONE = { zap: 'chat', agenda: 'cal', sistema: 'star', carreira: 'mic', noticias: 'news', musicton: 'music', youclip: 'play', socialgram: 'camera' };

  // ---------- glifos do HUD: sólidos, com partes que se mexem no hover (.vz = vazado, pega a cor do fundo) ----------
  const engrenagem = (() => {
    const p = [];
    for (let i = 0; i < 8; i++) [[-15, 34], [-9.5, 47], [9.5, 47], [15, 34]].forEach(([g, r]) => { const a = ((i * 45 + g) * Math.PI) / 180; p.push((50 + r * Math.sin(a)).toFixed(1) + ' ' + (50 - r * Math.cos(a)).toFixed(1)); });
    return `<path class="g-gira" fill-rule="evenodd" d="M${p.join('L')}ZM50 33a17 17 0 1 0 0 34 17 17 0 0 0 0-34z"/>`;
  })();
  const predio = (x, y, w, cols, rows, n) => {
    let s = `<g class="g-predio" style="--n:${n}"><path d="M${x} ${y}h${w}v${94 - y}h-${w}z"/>`;
    const p = w / (cols + 1);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) s += `<rect class="vz g-jan" style="--j:${(r * 3 + c * 5 + n * 2) % 7}" x="${(x + p * (c + 1) - 3).toFixed(1)}" y="${y + 9 + r * 14}" width="6" height="7.5"/>`;
    return s + '</g>';
  };
  const GLIFO = {
    mic: '<g transform="translate(-2 9) rotate(43 50 50) scale(.98)"><g class="g-mic"><path d="M29 22a21 21 0 0 1 42 0v5H29z"/><path class="vz g-grade" d="M33 14h34v2.6H33zM30 21h40v2.6H30zM48.7 1h2.6v26h-2.6z"/><path d="M28 31h44v7H28z"/><path d="M32 42h36l-8 45H40z"/><rect class="vz g-chave" x="46" y="49" width="8" height="17" rx="4"/><path d="M44 91h12v9H44z"/></g></g><g class="g-onda"><path d="M78 47a34 34 0 0 0 6-17"/><path d="M53 10A34 34 0 0 1 69 2"/><path d="M89 53a48 48 0 0 0 8-22"/></g>',
    foguete: '<g transform="rotate(45 50 50)"><g class="g-foguete"><path d="M50-2c15 12 20 28 20 44l-5 26H35l-5-26C30 26 35 10 50-2z"/><circle class="vz" cx="50" cy="32" r="8.5"/><path d="M27 46L12 66v18l19-12zM73 46l15 20v18L69 72z"/><path class="g-fogo" d="M39 73h22l-3 12-8 17-8-17z"/></g></g>',
    grana: '<g class="g-nota g-n2"><path d="M12 30l72-14 4 20-72 14z"/></g><g class="g-nota g-n1"><path class="vz" d="M7 34l80-8 3 24-80 8z"/><path d="M10 37l75-7 2 20-75 7z"/></g><g class="g-nota g-n0"><path class="vz" d="M4 41h92v50H4z"/><path d="M8 45h84v42H8z"/><path class="vz" d="M14 51h9a9 9 0 0 1-9 9zM86 51v9a9 9 0 0 1-9-9zM14 81v-9a9 9 0 0 1 9 9zM86 81h-9a9 9 0 0 1 9-9z"/><circle class="vz" cx="50" cy="66" r="15"/><path d="M48 53h4v3c4 .4 6.500 2.600 7 6h-4.600c-.4-1.600-1.600-2.300-4-2.300-2.500 0-3.800.8-3.800 2.100 0 1.500 1.700 1.900 4.600 2.500 4.300.9 8.200 2.200 8.200 6.700 0 3.700-2.900 5.900-7.400 6.300v3h-4v-3c-4.700-.5-7.600-2.900-7.900-6.900h4.700c.4 2 2 3 5 3 2.900 0 4.500-.8 4.500-2.300 0-1.700-1.900-2.100-5-2.700-4.100-.8-7.800-2-7.800-6.400 0-3.400 2.500-5.600 6.500-6z"/></g>',
    casa: '<path d="M70 12h12v20L70 21z"/><path d="M50 8l46 41-7 8L50 22 11 57l-7-8z"/><path d="M50 30l33 30v33H17V60z"/><path class="vz" d="M40 63h20v30H40z"/><path class="g-porta" d="M40 63h20v30H40z"/>',
    cidade: predio(6, 38, 26, 2, 3, 0) + predio(36, 8, 32, 2, 5, 1) + predio(72, 50, 24, 2, 2, 2),
    gear: engrenagem,
    star: '<path class="g-estrela" d="M50 4l13.200 29.800L95.600 37.200 71.400 59 78.200 91 50 74.600 21.800 91l6.800-32L4.400 37.200l32.400-3.400z"/>',
    avancar: '<path class="g-v1" d="M10 10h22l30 40-30 40H10l30-40z"/><path class="g-v2" d="M46 10h22l30 40-30 40H46l30-40z"/>',
  };
  const glifo = (n) => { const s = icon('star'); s.setAttribute('viewBox', '0 0 100 100'); s.setAttribute('class', 'glifo'); s.setAttribute('fill', 'currentColor'); s.setAttribute('stroke', 'none'); s.innerHTML = GLIFO[n]; return s; };
  const tinta = () => [h('i.q-base'), h('i.q-jato')];

  const calmo = () => !!document.querySelector('[data-calmo]') || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAI = 'cubic-bezier(.16, 1, .3, 1)';
  const anima = (el, quadros, ms, extra) => (el && el.animate && !calmo() ? el.animate(quadros, Object.assign({ duration: ms, easing: SAI }, extra)) : null);

  /** o celular passa por cima dos painéis só quando foi aberto de dentro de um deles */
  function camada() {
    if (!root) return;
    const n = UI.stack.length, cel = root.dataset.modo === 'celular';
    if (n < base) base = n;
    root.toggleAttribute('data-sobre', cel && base > 0 && n <= base);
  }
  /** abre uma tela a partir do HUD: guarda o celular antes, para nada ficar embaixo dele */
  const ir = (fn) => () => { if (UZ.Phone.aberto) UZ.Phone.close(); fn(); };

  const Hub = {
    mount() {
      document.body.innerHTML = '';
      reg = {}; chaves = {}; grana = null; energia = null; vistas = null; base = 0;
      cancelAnimationFrame(granaAnim);
      root = h('div#app.hud.entrando', { 'data-modo': 'normal' });
      ['amb', 'dia', 'dir', 'nav', 'notas', 'fone'].forEach((k) => { reg[k] = h('div.hud-' + k); root.append(reg[k]); });
      document.body.appendChild(root);
      const r = root; setTimeout(() => r.classList.remove('entrando'), 1700);
      if (vigia) vigia.disconnect();
      vigia = new MutationObserver(camada); vigia.observe(document.body, { childList: true });
      UZ.Ambiente.mount(reg.amb);
      UZ.Phone.mount(reg.fone);
      UI.drawHub = Hub.draw;
      UZ.Media.varre();
      Hub.draw();
      Hub.checkPending();
    },
    modo(m) {
      if (!root || root.dataset.modo === m) return;
      const f = reg.fone, antes = root.dataset.modo, foneMuda = m === 'celular' || antes === 'celular';
      const a = foneMuda && f.getBoundingClientRect();
      if (m === 'celular') base = UI.stack.length;
      root.classList.remove('entrando');
      root.dataset.modo = m;
      camada();
      if (!foneMuda || m === 'ambiente') return;
      // o aparelho cresce do lugar onde estava (mede antes e depois; anima só transform)
      f.getAnimations().forEach((x) => x.cancel());
      const b = f.getBoundingClientRect();
      if (b.width && a.width) anima(f, [{ transformOrigin: '0 0', transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) scale(${a.width / b.width}, ${a.height / b.height})` }, { transformOrigin: '0 0', transform: 'none' }], 520);
    },
    get modoAtual() { return root ? root.dataset.modo : null; },
    /** redesenha a região só se a chave (dados que ela mostra) mudou */
    regiao(k, chave, build) {
      const c = JSON.stringify(chave);
      if (chaves[k] === c) return;
      chaves[k] = c;
      reg[k].replaceChildren(...[build()].flat().filter(Boolean));
    },
    localAtual() { const e = UZ.Econ.home(); return LOCAL[e.scene] || e.nome; },

    draw() {
      if (!root || !UZ.S()) return;
      const S = UZ.S(), p = S.player, day = S.time.day;
      const reserved = S.daily.jobReserved || 0;
      const hoje = UZ.Time.today().filter((e) => !e.auto);
      const px = UZ.Time.nextCommitmentDay(), prox = px == null ? null : S.cal.find((e) => e.day === px && e.status === 'pendente' && !e.auto);
      Hub.regiao('dia', [day, p.homeId, hoje.length, prox && [prox.id, prox.day], !!S.time.routine, p.energy < 1], () => Hub.dia(S, p, hoje, prox));
      Hub.grana(Math.round(p.money));
      const vagas = Math.max(6, p.energy + reserved, p.energyMax);
      root.style.setProperty('--vagas', vagas);
      Hub.regiao('dir', [vagas], () => Hub.direita(vagas));
      Hub.energia(p, reserved);
      const of = UZ.Career.offers().length, ev = UZ.World.eventsOn(day).length;
      Hub.regiao('nav', [of, ev, UZ.Itens.novos()], () => Hub.nav(of, ev));
      const list = S.notes.slice(0, 40), n = UZ.Media.unread();
      Hub.regiao('notas', [day, n, S.pending.length, hoje.map((e) => e.id), list.map((x) => [x.id, x.text, x.read, x.q])], () => Hub.notas(S, list, hoje, n));
      UZ.Ambiente.draw(S);
      UZ.Phone.draw();
      camada();
    },

    // ---------- topo esquerda: dia, lugar, data, dinheiro e tempo ----------
    dia(S, p, hoje, prox) {
      const d = U.date(S.time.day), dd = (n) => String(n).padStart(2, '0');
      const local = Hub.localAtual();
      return [
        h('div.dia-linha', h('b.dia-n.disp', 'Dia ' + (S.time.day + 1)), h('span.dia-local.disp' + (local.length > 11 ? '.longo' : ''), local)),
        h('div.dia-info',
          h('button.dia-data.mono', { 'aria-label': `${U.fmtDateLong(S.time.day)}. Abrir calendário`, title: 'Calendário', onclick: ir(() => UZ.AgendaUI.open()) }, h('b', U.dname(S.time.day)), ` ${dd(d.getUTCDate())}.${dd(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`),
          h('div.dia-grana.disp', h('span.dia-valor'))),
        h('div.dia-tempo',
          h('button.hbt.hbt-av' + (p.energy < 1 ? '.chama' : ''), { onclick: () => Hub.advance('day') }, tinta(), glifo('avancar'), h('span', 'Avançar dia')),
          h('button.hbt.hbt-mais', { 'aria-label': 'Mais formas de passar o tempo', 'aria-expanded': 'false', 'aria-haspopup': 'true', onclick: Hub.menuTempo }, tinta(), icon('mais')),
          h('div.tempo-menu', { inert: true },
            prox ? h('button.tempo-op', { onclick: () => { Hub.fecharTempo(); Hub.advance('next'); } }, icon('skip'), h('span', h('b', 'Até o compromisso'), h('small', `${U.fmtDate(prox.day, { short: true })} (${U.rel(S.time.day, prox.day)}). ${prox.title}`))) : null,
            h('button.tempo-op', { onclick: ir(() => { Hub.fecharTempo(); UZ.AgendaUI.routine(); }) }, icon('loop'), h('span', h('b', 'Rotina semanal'), h('small', S.time.routine ? 'Ligada' : 'Viva 7 dias de uma vez'))))),
        p.energy < 1 ? h('p.dia-sem', 'Sem energia. Toque em Avançar dia: ela volta de manhã.') : null,
      ];
    },
    menuTempo() {
      const t = reg.dia.querySelector('.dia-tempo'), abre = !t.classList.contains('aberto');
      t.classList.toggle('aberto', abre);
      t.querySelector('.hbt-mais').setAttribute('aria-expanded', String(abre));
      t.querySelector('.tempo-menu').inert = !abre;
      if (abre) { const b = t.querySelector('.tempo-op'); setTimeout(() => b && b.focus({ preventScroll: true, focusVisible: false }), 40); }
    },
    fecharTempo() { const t = reg.dia && reg.dia.querySelector('.dia-tempo.aberto'); if (t) { Hub.menuTempo(); return true; } return false; },
    /** dinheiro conta até o valor novo e solta a diferença ao lado */
    grana(v) {
      const el = reg.dia.querySelector('.dia-grana'), txt = el.firstChild;
      const pinta = (x) => { txt.textContent = U.money(x); el.classList.toggle('neg', x < 0); el.style.setProperty('--letras', txt.textContent.length); };
      const de = grana; grana = v;
      if (de == null || de === v) { if (!txt.textContent) pinta(v); return; }
      cancelAnimationFrame(granaAnim);
      const dif = v - de, fl = h('span.dia-dif.mono' + (dif < 0 ? '.neg' : ''), { 'aria-hidden': 'true' }, (dif > 0 ? '+' : '-') + U.money(Math.abs(dif)));
      el.querySelectorAll('.dia-dif').forEach((x) => x.remove());
      el.append(fl); setTimeout(() => fl.remove(), 1900);
      anima(fl, [{ opacity: 0, transform: `translateY(${dif < 0 ? -10 : 14}px)` }, { opacity: 1, transform: 'none', offset: 0.18 }, { opacity: 1, transform: 'none', offset: 0.72 }, { opacity: 0, transform: `translateY(${dif < 0 ? 18 : -18}px)` }], 1900, { fill: 'forwards' });
      if (calmo()) return pinta(v);
      anima(txt, [{ transform: 'scale(1.09)' }, { transform: 'none' }], 500);
      const t0 = performance.now(), dur = 750;
      const passo = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / dur)); pinta(k < 1 ? Math.round(de + dif * (1 - Math.pow(1 - k, 3))) : v); if (k < 1) granaAnim = requestAnimationFrame(passo); };
      pinta(de); granaAnim = requestAnimationFrame(passo);
    },

    // ---------- topo direita: energia, configurações, conquistas ----------
    direita(vagas) {
      const en = h('div.energia', { role: 'img' });
      for (let i = 0; i < vagas; i++) en.append(h('i'));
      [...en.children].forEach((x, i) => x.style.setProperty('--n', i));
      energia = null;
      return [h('div.energia-cx', en, h('div.energia-txt.mono')),
        h('button.quadro.q-config', { 'aria-label': 'Configurações', title: 'Configurações', onclick: ir(() => UZ.ConfigUI.open()) }, tinta(), glifo('gear')),
        h('button.quadro.q-conq', { 'aria-label': 'Conquistas', title: 'Conquistas', onclick: ir(() => UZ.ConquistasUI.open()) }, tinta(), glifo('star'))];
    },
    energia(p, res) {
      const k = [p.energy, p.energyMax, res].join(), en = reg.dir.querySelector('.energia');
      if (energia && energia.k === k) return;
      const de = energia ? energia.v : null; energia = { k, v: p.energy };
      [...en.children].forEach((b, i) => {
        b.className = i < p.energy ? 'on' : i < p.energy + res ? 'res' : i < p.energyMax ? 'vazia' : 'trava';
        if (de != null && i >= p.energy && i < de) { b.style.setProperty('--n', de - 1 - i); b.classList.add('gastou'); setTimeout(() => b.classList.remove('gastou'), 900); } else b.style.setProperty('--n', i);
      });
      const txt = `Energia ${p.energy} de ${p.energyMax}` + (res ? `, ${res} no trampo` : '');
      en.setAttribute('aria-label', txt); en.title = txt;
      reg.dir.querySelector('.energia-txt').replaceChildren(h('b', `${p.energy}/${p.energyMax}`), h('span', res ? `${res} no trampo` : 'energia'));
    },

    // ---------- rodapé: as cinco portas do jogo ----------
    nav(of, ev) {
      const b = (cls, ic, t, fn, n, dica) => h('button.quadro.' + cls, { onclick: ir(fn), 'aria-label': n ? `${t.join(' ')}, ${n} ${dica}` : t.join(' ') }, tinta(), glifo(ic), h('span.rot', t.map((x) => h('span', x + ' '))), n ? h('span.badge', n) : null);
      return [
        b('q-carreira', 'mic', ['Sua', 'carreira'], () => UZ.CareerUI.open(), of, 'propostas'),
        b('q-evolucao', 'foguete', ['Evolução'], () => UZ.EvolucaoUI.open()),
        b('q-trampos', 'grana', ['Trampos'], () => UZ.TramposUI.open()),
        b('q-casa', 'casa', ['Casa'], () => UZ.CasaUI.open(), UZ.Itens.novos() || null, UZ.Itens.novos() === 1 ? 'item novo' : 'itens novos'),
        b('q-cidade', 'cidade', ['Cidade'], () => UZ.WorldUI.open(), ev, 'eventos hoje')];
    },

    // ---------- notificações ----------
    notas(S, list, hoje, n) {
      const velha = reg.notas.querySelector('.notas-lista'), rola = velha ? velha.scrollTop : 0, tops = {};
      if (velha) velha.querySelectorAll('[data-id]').forEach((x) => { tops[x.dataset.id] = x.offsetTop; });
      const box = h('div.notas-lista', { tabindex: '-1' });
      const nota = (id, cls, ic, fn, ...kids) => h('button.nota' + cls, { 'data-id': id, onclick: fn }, h('span.nota-ic', icon(ic)), kids);
      if (S.pending.length) box.append(nota('pend', '.urgente', 'risco', () => Hub.checkPending(), h('span.grow', S.pending.length === 1 ? 'Uma decisão espera por você' : S.pending.length + ' decisões esperam por você'), h('span.vai', 'Resolver')));
      hoje.forEach((e) => box.append(nota('hj' + e.id, '.hoje', 'cal', () => { const c = UZ.Game.canDo(e.id); return c.ok ? Hub.runCommitment(e.id) : UI.toast(c.msg, 'bad'); }, h('span.grow', h('small', 'Hoje' + (e.energy ? `, ${e.energy} de energia` : '')), e.title), h('span.vai', 'Ir agora'))));
      list.forEach((x) => box.append(nota(x.id, (x.tone ? '.' + x.tone : '') + (x.read ? '' : '.nova'), ICONE[x.app] || 'sino', () => { x.read = true; Hub.openNote(x); UI.refresh(); }, h('span.grow', x.read ? null : h('span.sr', 'Não lida: '), x.text, x.q > 1 ? h('small', `e mais ${x.q - 1} ${x.q === 2 ? 'novidade' : 'novidades'}`) : null), h('span.quando.mono', U.since(x.d)))));
      if (!box.children.length) box.append(h('div.notas-vazio', h('b.disp', 'Tudo quieto'), h('p', 'Quando a rua falar de você, aparece aqui.')));
      const ids = [...box.children].map((x) => x.dataset.id).filter(Boolean), novas = vistas ? ids.filter((id) => !vistas.has(id)) : [];
      vistas = new Set([...(vistas || []), ...ids]);
      // a novidade entra empurrando as outras
      requestAnimationFrame(() => {
        box.scrollTop = novas.length ? 0 : rola;
        [...box.children].forEach((x) => {
          const id = x.dataset.id; if (!id) return;
          if (novas.includes(id)) anima(x, [{ opacity: 0, transform: 'translateX(70%) skewX(-10deg)' }, { opacity: 1, transform: 'none' }], 520, { delay: Math.min(5, novas.indexOf(id)) * 70, fill: 'backwards' });
          else if (tops[id] != null && tops[id] !== x.offsetTop && Math.abs(tops[id] - x.offsetTop) < 900) anima(x, [{ transform: `translateY(${tops[id] - x.offsetTop}px)` }, { transform: 'none' }], 480);
        });
      });
      return [h('i.notas-fundo'), h('div.notas-top',
        h('h2.notas-tit', 'Notificações'), n ? h('span.badge', { 'aria-label': `${n} não lidas` }, n > 99 ? '99+' : n) : null,
        n ? h('button.notas-ler', { 'aria-label': 'Marcar todas como lidas', title: 'Marcar todas como lidas', onclick: () => { S.notes.forEach((x) => { x.read = true; }); UZ.Game.save(); UI.refresh(); } }, icon('check'), h('span', h('i', 'Marcar '), h('b', 'lidas'))) : null), box];
    },
  };

  document.addEventListener('pointerdown', (e) => { if (reg.dia && !e.target.closest('.dia-tempo')) Hub.fecharTempo(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && Hub.fecharTempo()) { const b = reg.dia.querySelector('.hbt-mais'); if (b) b.focus(); e.stopImmediatePropagation(); } }, true);

  ['attrs', 'money', 'note', 'cal', 'energy', 'zap', 'feed', 'resolved', 'home'].forEach((e) => UZ.bus.on(e, () => UI.refresh()));
  UZ.bus.on('goal', (g) => UI.toast('Conquista: ' + g.t, 'good'));

  UZ.Hub = Hub;
})(typeof window !== 'undefined' ? window : globalThis);
