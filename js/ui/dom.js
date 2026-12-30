/* UNDERZ — base da interface: criação de elementos, ícones, toasts,
 * modais, confirmações (sem alert/confirm nativos) e pilha de painéis.
 * As telas nunca guardam estado do jogo: leem dos managers a cada desenho.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U;

  /** hyperscript: h('div.card#x', {onclick, style, html}, ...filhos) */
  function h(sel, attrs, ...kids) {
    const m = sel.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i) || [];
    const el = document.createElement(m[1] || 'div');
    (m[2] || '').replace(/([.#])([\w-]+)/g, (_, t, v) => { if (t === '.') el.classList.add(v); else el.id = v; });
    if (attrs != null && attrs !== false && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k.startsWith('on') && typeof v === 'function') {
          const ev = k.slice(2).toLowerCase();
          el.addEventListener(ev, ev === 'click' ? (e) => { UZ.Audio && UZ.Audio.sfx('click'); v(e); } : v);
        }
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'class') el.className += ' ' + v;
        else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    add(el, kids);
    return el;
  }
  function add(el, kids) {
    kids.forEach((k) => {
      if (k == null || k === false) return;
      if (Array.isArray(k)) return add(el, k);
      el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
    });
  }
  const $ = (s, r) => (r || document).querySelector(s);

  // ---------- ícones (js/ui/icons.js) ----------
  const { P, icon, iconPath } = UZ.Icons;
  function svgEl(html) { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstChild; }

  // ---------- toasts ----------
  let toastBox = null;
  function toast(msg, tone) {
    if (!msg) return;
    if (/^Sem energia/.test(msg) && !/Avançar dia/.test(msg)) msg = msg.replace(/\.?$/, '. ') + 'Toque em Avançar dia para recuperar.';
    if (!toastBox || !toastBox.isConnected) { toastBox = h('div.toasts', { role: 'status', 'aria-live': 'polite' }); document.body.appendChild(toastBox); }
    [...toastBox.children].forEach((x) => { if (x.textContent === msg) x.remove(); });
    const t = h('div.toast' + (tone ? '.' + tone : ''), msg);
    toastBox.appendChild(t);
    while (toastBox.children.length > 4) toastBox.firstChild.remove();
    setTimeout(() => { t.classList.add('out'); setTimeout(() => t.remove(), 320); }, 3600 + Math.min(3000, msg.length * 20));
  }
  /** mostra o resultado de uma ação {ok,msg} */
  function res(r, okTone) {
    if (!r) return r;
    if (r.msg) toast(r.msg, r.ok === false ? 'bad' : okTone || 'good');
    if (UZ.Audio) UZ.Audio.sfx(r.ok === false ? 'bad' : 'good');
    UI.refresh();
    return r;
  }

  // ---------- modais ----------
  function modal(build, opt = {}) {
    const bg = h('div.modal-bg');
    const box = h('div.modal' + (opt.cls ? '.' + opt.cls : ''), { role: 'dialog', 'aria-modal': 'true' });
    bg.appendChild(box);
    let fechado = false;
    const close = () => { if (fechado) return; fechado = true; bg.classList.add('saindo'); setTimeout(() => bg.remove(), 170); document.removeEventListener('keydown', onKey); if (opt.onClose) opt.onClose(); };
    const onKey = (e) => { if (e.key === 'Escape' && !opt.locked && bg === [...document.querySelectorAll('.modal-bg:not(.saindo)')].pop()) { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', onKey);
    if (!opt.locked) bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
    build(box, close);
    document.body.appendChild(bg);
    const f = box.querySelector('button, input, select'); if (f) setTimeout(() => f.focus(), 30);
    return { close, box };
  }
  /** confirmação própria (window.confirm é bloqueado no ambiente) */
  function ask(title, text, yes, opt = {}) {
    modal((box, close) => {
      box.append(h('h2.disp', title), h('p.lead', text), h('div.row-flex',
        h('button.btn' + (opt.danger ? '.red' : '.ink'), { onclick: () => { close(); yes(); } }, opt.yes || 'Confirmar'),
        h('button.btn.ghost', { onclick: close }, opt.no || 'Cancelar')));
    });
  }

  // ---------- pilha de painéis em tela cheia ----------
  const stack = [];
  const UI = {
    h, $, icon, svgEl, toast, res, modal, ask, P,
    /** abre um painel: { title, tabs:[{id,label,badge}], tab, render(body, panel), meta() } */
    open(def) {
      UZ.Audio && UZ.Audio.sfx('open');
      const el = h('div.overlay.abrindo' + (def.cls ? '.' + def.cls : ''));
      setTimeout(() => el.classList.remove('abrindo'), 1000);
      const tl = typeof def.tabs === 'function' ? def.tabs() : def.tabs;
      const panel = Object.assign({ el, tab: tl ? tl[0].id : null }, def);
      if (!panel.tab && tl) panel.tab = tl[0].id;
      panel.draw = () => UI.drawPanel(panel);
      if (!stack.length) UI.esqueceTela();
      stack.push(panel);
      document.body.appendChild(el);
      panel.draw();
      return panel;
    },
    drawPanel(panel) {
      const el = panel.el;
      const prevBody = el.querySelector('.pbody');
      const scroll = prevBody ? prevBody.scrollTop : 0;
      el.innerHTML = '';
      if (!panel.raw) {
        const head = h('div.ph',
          h('button.btn.icon-btn', { 'aria-label': 'Voltar', onclick: () => UI.close(panel) }, icon(stack.length > 1 ? 'back' : 'close')),
          h('h2.disp', typeof panel.title === 'function' ? panel.title() : panel.title),
          panel.meta ? h('div.meta', panel.meta()) : null);
        el.appendChild(head);
        if (panel.tabs) {
          const tabs = typeof panel.tabs === 'function' ? panel.tabs() : panel.tabs;
          el.appendChild(h('div.tabs', { role: 'tablist' }, tabs.map((t) => h('button.tab' + (panel.tab === t.id ? '.on' : ''), {
            role: 'tab', 'aria-selected': panel.tab === t.id ? 'true' : 'false',
            onclick: () => { panel.tab = t.id; panel.sub = null; UI.troca(el); const b = el.querySelector('.pbody'); if (b) b.scrollTop = 0; panel.draw(); },
          }, t.label, t.badge ? h('span.badge', t.badge) : null))));
        }
      }
      const body = h('div.pbody');
      const inner = h('div.inner');
      body.appendChild(inner);
      el.appendChild(body);
      try { panel.render(inner, panel); } catch (e) { console.error(e); inner.appendChild(h('p.bad', 'Erro ao desenhar: ' + e.message)); }
      [...inner.children].forEach((c, i) => c.style.setProperty('--i', i));
      body.scrollTop = scroll;
    },
    /** anima a entrada do conteúdo na próxima pintura (troca de aba/subtela); redesenhos comuns não animam */
    troca(el) { el.classList.add('troca'); clearTimeout(el._tr); el._tr = setTimeout(() => el.classList.remove('troca'), 900); },
    close(panel) {
      const i = panel ? stack.indexOf(panel) : stack.length - 1;
      if (i < 0) return;
      const [p] = stack.splice(i, 1);
      p.el.classList.add('saindo'); setTimeout(() => p.el.remove(), 190);
      if (p.onClose) p.onClose();
      UI.refresh();
    },
    closeAll() { while (stack.length) { const p = stack.pop(); p.el.remove(); } UI.refresh(); },
    top() { return stack[stack.length - 1]; },
    stack,
    // redesenho agrupado por quadro
    _raf: 0,
    refresh() {
      if (UI._raf) return;
      UI._raf = requestAnimationFrame(() => {
        UI._raf = 0;
        if (!UZ.S() || !UZ.S().player) return;
        if (UI.drawHub) UI.drawHub();
        const t = UI.top(); if (t && !t.static) t.draw();
      });
    },
  };

  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && UI.stack.length && !document.querySelector('.modal-bg:not(.saindo), .mg') && !(UZ.Phone && UZ.Phone.aberto)) UI.close(); });

  // ---------- pequenos componentes ----------
  UI.iconPath = iconPath;
  UI.bar = (v, max = 100, cls = '') => h('div.bar' + (cls ? '.' + cls : ''), h('i', { style: { width: U.clamp((v / max) * 100, 0, 100) + '%' } }));
  UI.hearts = (lv) => {
    const n = Math.abs(lv);
    const box = h('span.hearts', { title: UZ.Rel.label(lv), 'aria-label': UZ.Rel.label(lv) });
    if (!n) { box.appendChild(h('span.muted.small', 'neutro')); return box; }
    for (let i = 0; i < 5; i++) {
      const ic = icon(lv > 0 ? 'heart' : 'devil');
      ic.style.color = i < n ? (lv > 0 ? 'var(--mag-claro)' : 'var(--tinta)') : 'var(--risco)';
      if (i < n && lv > 0) ic.setAttribute('fill', 'currentColor');
      if (i >= n) ic.classList.add('vazio');
      box.appendChild(ic);
    }
    return box;
  };
  UI.reqLine = (req) => { const m = UZ.Attr.meets(req); return m.ok ? null : h('div.small.bad', 'Requer: ' + UZ.Attr.reqText(req)); };
  UI.money = (v) => h('span.mono' + (v < 0 ? '.bad' : ''), U.money(v));
  UI.section = (title, ...kids) => h('div', h('div.sec-title', h('h3.disp', title)), ...kids);
  UI.empty = (t) => h('div.empty', t);
  UI.kv = (pairs) => h('div.kv', pairs.flatMap(([k, v]) => [h('span', k), h('span', v)]));
  UI.cover = (seed, label) => {
    // obra do jogador: a mesma capa pintada em Projetos e Discografia
    const st = UZ.S(), so = st && st.songs[seed], pj = st && (UZ.Music.proj(seed) || (so && UZ.Music.proj(so.p)));
    if (pj && UZ.CareerUI && UZ.CareerUI.capa) return h('div.cover.arte', UZ.CareerUI.capa(pj).firstElementChild);
    let x = 0; for (const ch of String(seed)) x = (x * 31 + ch.charCodeAt(0)) >>> 0;
    const cols = ['#aa1b85', '#1d1824', '#f7f7f2', '#5b1149', '#2c2536', '#d63aa9', '#443a52', '#0c0a0f'];
    const c1 = cols[x % cols.length], c2 = cols[(x >>> 4) % cols.length];
    const el = h('div.cover', { style: { background: `linear-gradient(${(x % 4) * 45}deg, ${c1} 0 55%, ${c2} 55%)` } }, (label || '?').slice(0, 2));
    if (c1 === '#f7f7f2') el.style.color = '#050407';
    return el;
  };

  // ---------- painéis que cabem na tela: listas viram página, assunto vira aba ----------
  const semMovimento = () => 'calmo' in document.documentElement.dataset || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const memo = { pag: new Map(), aba: new Map(), sel: new Map() };
  const NAV = 56; // altura da barra de páginas
  /** lista sem rolagem: mostra só os itens que cabem na altura livre e vira página pelas setas, pela roda do mouse ou arrastando.
   * o: { cls: classe da lista, tag, alt: () => altura (janelas sem altura própria), mostra: índice que deve estar à vista }
   * item com .pag-cola nunca fica sozinho no fim da página */
  UI.paginas = (chave, itens, o = {}) => {
    itens = itens.flat().filter(Boolean);
    if (chave.startsWith('fone-')) return h((o.tag || 'div') + '.rolo' + (o.cls ? '.' + o.cls : ''), itens); // no celular do jogo a tela rola
    const lista = h((o.tag || 'div') + '.pag-l' + (o.cls ? '.' + o.cls : ''), itens);
    const cont = h('span.mono', { 'aria-live': 'polite' });
    const seta = (d, r) => h('button.pag-s', { type: 'button', 'aria-label': r, onclick: () => anda(d) }, icon('back'));
    const antes = seta(-1, 'Página anterior'), depois = seta(1, 'Próxima página');
    const nav = h('div.pag-n', { hidden: true }, antes, cont, depois);
    const box = h('div.pag' + (o.alt ? '.pag-solta' : ''), lista, nav);
    let pgs = [0], at = 0, visto = '', trava = 0;
    if (o.mostra != null && !memo.pag.has(chave)) memo.pag.set(chave, o.mostra);
    const pinta = () => {
      const de = pgs[at], ate = pgs[at + 1] ?? itens.length;
      itens.forEach((x, i) => x.classList.toggle('pag-fora', i < de || i >= ate));
      nav.hidden = pgs.length < 2;
      cont.textContent = `${at + 1} de ${pgs.length}`;
      antes.disabled = !at; depois.disabled = at === pgs.length - 1;
      lista.classList.remove('alta'); lista.scrollTop = 0;
      if (lista.scrollHeight > lista.clientHeight + (ate - de === 1 ? 8 : 28) && !o.alt) lista.classList.add('alta'); // um item só, maior que a tela
    };
    const corta = (H) => {
      const p = [0]; let ini = 0;
      for (let i = 0; i < itens.length; i++) {
        const x = itens[i];
        if (i > ini && x.offsetTop + x.offsetHeight - itens[ini].offsetTop > H + 1) {
          let k = i; while (k - 1 > ini && itens[k - 1].offsetTop === x.offsetTop) k--; // a fileira inteira muda de página
          if (k - 1 > ini && itens[k - 1].classList.contains('pag-cola')) k--;
          p.push(k); ini = k; i = k;
        }
      }
      return p;
    };
    const mede = (forca) => {
      const H = o.alt ? o.alt() : box.clientHeight, W = box.clientWidth, k = W + 'x' + Math.round(H);
      if (!W || !H || !itens.length || (k === visto && !forca)) return;
      visto = k;
      lista.classList.remove('alta'); itens.forEach((x) => x.classList.remove('pag-fora'));
      pgs = corta(H); if (pgs.length > 1 && getComputedStyle(nav).position !== 'absolute') pgs = corta(H - NAV); // setas na linha do título não ocupam a lista
      const quer = memo.pag.get(chave) || 0;
      at = Math.max(0, pgs.findLastIndex((x) => x <= quer));
      pinta();
    };
    const anda = (d) => {
      const n = U.clamp(at + d, 0, pgs.length - 1); if (n === at) return;
      at = n; memo.pag.set(chave, pgs[at]); pinta();
      if (!semMovimento()) lista.animate([{ opacity: 0, transform: `translateX(${d * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    const rolavel = () => { for (let e = box.parentElement; e; e = e.parentElement) if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 4) return true; return false; };
    box.addEventListener('wheel', (e) => {
      if (pgs.length < 2 || e.ctrlKey || lista.classList.contains('alta') || Math.abs(e.deltaY) < 4 || rolavel()) return;
      e.preventDefault(); if (Date.now() < trava) return; trava = Date.now() + 280; anda(Math.sign(e.deltaY));
    }, { passive: false });
    let t0 = null;
    box.addEventListener('touchstart', (e) => { t0 = e.touches.length === 1 && !e.target.closest('input') ? [e.touches[0].clientX, e.touches[0].clientY] : null; }, { passive: true });
    box.addEventListener('touchend', (e) => {
      if (!t0 || pgs.length < 2) return;
      const dx = e.changedTouches[0].clientX - t0[0], dy = e.changedTouches[0].clientY - t0[1]; t0 = null;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.3) anda(dx < 0 ? 1 : -1);
      else if (Math.abs(dy) > 56 && Math.abs(dy) > Math.abs(dx) * 1.3 && !lista.classList.contains('alta') && !rolavel()) anda(dy < 0 ? 1 : -1);
    }, { passive: true });
    new ResizeObserver(() => requestAnimationFrame(() => mede())).observe(box);
    if (document.fonts && document.fonts.status !== 'loaded') document.fonts.ready.then(() => box.isConnected && mede(true));
    return box;
  };
  /** abas dentro de um painel. defs: [{ id, t, n, render() }]; a escolha sobrevive aos redesenhos */
  UI.abas = (chave, defs, o = {}) => {
    defs = defs.filter(Boolean);
    const cab = h('div.sub-abas', { role: 'tablist' }), corpo = h('div.sub-corpo');
    const pinta = (nova) => {
      let d = defs.find((x) => x.id === memo.aba.get(chave)) || defs.find((x) => x.id === o.abre) || defs[0];
      cab.replaceChildren(...defs.map((x) => h('button.sub-aba' + (x === d ? '.on' : ''), { type: 'button', role: 'tab', 'aria-selected': String(x === d), onclick: () => { memo.aba.set(chave, x.id); pinta(true); cab.querySelector('.on').focus({ preventScroll: true }); } }, x.t, x.n ? h('small.mono', x.n) : null)));
      corpo.replaceChildren(...[d.render()].flat().filter(Boolean));
      corpo.dataset.aba = d.id;
      if (nova && !semMovimento()) corpo.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.16,1,.3,1)' });
      const on = cab.querySelector('.on'); requestAnimationFrame(() => { if (cab.scrollWidth > cab.clientWidth) cab.scrollLeft = on.offsetLeft - (cab.clientWidth - on.offsetWidth) / 2; });
    };
    pinta();
    return h('div.sub' + (o.cls ? '.' + o.cls : ''), defs.length > 1 ? cab : null, corpo);
  };
  /** celular ou tablet: o dedo é o apontador principal */
  UZ.toque = () => typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
  UI.vaiAba = (chave, id) => memo.aba.set(chave, id);
  /** lista à esquerda, ficha à direita; no celular a ficha toma o lugar da lista. o: { itens: [{ id, linha: [nós], cls }], ficha(id), abre, cls } */
  UI.mestre = (chave, o) => {
    const quer = memo.sel.get(chave) || {}, box = h('div.mes' + (o.cls ? '.' + o.cls : ''));
    let at = o.itens.some((x) => x.id === quer.id) ? quer.id : o.abre || o.itens[0].id;
    const ficha = h('div.mes-f'), botoes = o.itens.map((x) => h('button.mes-l' + (x.cls ? '.' + x.cls : ''), { type: 'button', onclick: () => escolhe(x.id, true) }, x.linha));
    const pinta = () => {
      botoes.forEach((b, i) => { const on = o.itens[i].id === at; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
      ficha.replaceChildren(h('button.mes-volta', { type: 'button', onclick: () => { memo.sel.set(chave, { id: at }); box.classList.remove('aberta'); } }, icon('back'), o.volta || 'Voltar'), ...[o.ficha(at)].flat().filter(Boolean));
    };
    const escolhe = (id) => {
      at = id; memo.sel.set(chave, { id, aberta: true }); box.classList.add('aberta'); pinta();
      if (!semMovimento()) ficha.animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    if (quer.aberta && quer.id === at) box.classList.add('aberta');
    pinta();
    box.append(UI.paginas(chave + '-lista', botoes, { cls: 'mes-lista', mostra: o.itens.findIndex((x) => x.id === at) }), ficha);
    return box;
  };
  /** fileira de números: [[rótulo, valor, classe]] */
  UI.nums = (l, cls) => h('dl.nums' + (cls ? '.' + cls : ''), l.filter(Boolean).map(([k, v, c]) => h('div' + (c ? '.' + c : ''), h('dt', k), h('dd.mono', v))));
  /** ao abrir outra tela do celular as listas voltam à primeira página */
  UI.esquecePag = (ini) => { [...memo.pag.keys()].forEach((k) => { if (k.startsWith(ini)) memo.pag.delete(k); }); };
  UI.esqueceTela = () => { [...memo.pag.keys()].forEach((k) => { if (!k.startsWith('fone-')) memo.pag.delete(k); }); memo.aba.clear(); memo.sel.clear(); };

  UZ.UI = UI;
})(typeof window !== 'undefined' ? window : globalThis);
