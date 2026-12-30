/* UNDERZ — Celular virtual com aplicativos que leem o mesmo universo:
 * Socialgram, Zap, Musicton, Notícias, Rolê10, PicadilhaStore, Quarto Andar
 * e MyCar (cada um em js/ui/apps/). Aqui moram a casca, a tela de bloqueio e a tela inicial.
 *
 * O aparelho é um nó só, montado uma vez em .hud-fone. O que troca é a .screen dentro do .vidro:
 *  - mudou de tela (app, conversa): entra uma .screen nova e a antiga sai animada (.velha);
 *  - mudou de aba: só o .abody desliza;
 *  - mesmo lugar: o conteúdo é trocado sem animar, mantendo rolagem, foco e texto; se nada mudou, nem isso.
 * Contrato com os apps: docs/UI_MURAL.md.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const st = { app: null, tab: null, opt: {} };
  const act = (r) => { UI.res(r); UZ.Game.save(); };
  const APPS = {};
  const NIVEL = { bloqueio: 0, inicio: 1, lista: 2, sub: 3 };

  let host = null, casca = null, vidro = null, tela = null;
  let ult = null;        // última tela desenhada: { lugar, app, tab, sub, opt, html, dia }
  let lista = null;      // de onde a sub-tela foi aberta, para o voltar devolver aba, busca e rolagem
  let origem = null;     // retângulo do ícone tocado, em % do vidro
  let nota = null;       // assinatura das novidades, para vibrar quando chega uma
  let pilha = 0, saindo = 0, tVibra = 0;

  const subDe = () => st.opt.chat || st.opt.artist || st.opt.clip || null;
  const arte = (id) => UZ.Art.APPS[id];

  function glifo(id) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('class', 'app-glifo'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<path fill="currentColor" fill-rule="evenodd" d="${arte(id).glifo}"/>`;
    return s;
  }
  const cor = (el, id) => { const a = arte(id); el.style.setProperty('--app', a.bg); el.style.setProperty('--app-tinta', a.fg); el.style.setProperty('--app-claro', a.claro); return el; };

  /** posição de um elemento dentro do vidro, em inset(%) para o clip-path */
  function recorte(el) {
    if (!el || !vidro) return null;
    const v = vidro.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (!v.width || !r.width) return null;
    const p = (n, d) => U.clamp((n / d) * 100, 0, 100).toFixed(2) + '%';
    return [p(r.top - v.top, v.height), p(v.right - r.right, v.width), p(v.bottom - r.bottom, v.height), p(r.left - v.left, v.width)].join(' ');
  }

  const Phone = {
    state: st, act, aberto: false, APPS,

    mount(el) {
      host = el; Phone.aberto = false;
      st.app = null; st.tab = null; st.opt = {};
      ult = lista = origem = nota = tela = null; clearTimeout(saindo); saindo = 0;
      vidro = h('div.vidro');
      casca = h('div.phone.fechado', { role: 'region', 'aria-label': 'Celular' },
        h('div.casco',
          h('div.topo', { 'aria-hidden': 'true' }, h('i.tinta'), h('i.fenda')),
          vidro,
          h('div.queixo', h('span.rabisco.tag-spray', { 'aria-hidden': 'true' }, 'Underz'),
            h('button.fone-home', { 'aria-label': 'Botão início', onclick: Phone.inicio }, h('i')),
            h('span.adesivo.mono', { 'aria-hidden': 'true' }, 'SP'))),
        h('button.fone-abrir', { 'aria-label': 'Abrir celular', onclick: () => Phone.open() }));
      host.replaceChildren(casca);
      vidro.addEventListener('scroll', (e) => { const a = e.target; if (st.temMais && a.classList && a.classList.contains('abody') && tela.contains(a) && a.scrollTop + a.clientHeight > a.scrollHeight - 500) { st.opt.qtd = (st.opt.qtd || 40) + 40; Phone.draw(); } }, { capture: true, passive: true });
    },

    open(app, opt) {
      const ja = Phone.aberto;
      st.app = app && APPS[app] ? app : null; st.tab = null; st.opt = opt || {};
      Phone.aberto = true;
      clearTimeout(saindo); saindo = 0;
      if (!ja) { pilha = UI.stack.length; UZ.Hub.modo('celular'); }
      host.parentElement.classList.remove('fone-sai');
      UZ.Audio.sfx('open');
      Phone.draw();
      if (!ja) focar();
    },
    close() {
      if (!Phone.aberto) return;
      Phone.aberto = false; st.app = null; st.tab = null; st.opt = {}; lista = null;
      const hud = host.parentElement, fim = () => { saindo = 0; hud.classList.remove('fone-sai'); UZ.Hub.modo('normal'); UI.refresh(); };
      // por cima de um painel, o aparelho sai pela lateral e devolve o painel; no HUD, encolhe para o canto
      if (hud.hasAttribute('data-sobre')) { hud.classList.add('fone-sai'); saindo = setTimeout(fim, 240); } else { fim(); Phone.draw(); }
      const f = casca.querySelector('.fone-abrir'); if (host.contains(document.activeElement)) f.focus({ preventScroll: true });
    },
    go(app, opt) { st.app = app; st.tab = null; st.opt = opt || {}; Phone.redraw(); },
    /** cabeçalho: sub-tela volta à lista de onde saiu; lista volta à tela inicial */
    voltar() {
      if (!subDe()) return Phone.go(null);
      const l = lista && lista.app === st.app ? lista : null;
      st.opt = l ? l.opt : {}; if (l) st.tab = l.tab;
      Phone.redraw();
      if (l && tela) tela.querySelector('.abody').scrollTop = l.y;
      lista = null;
    },
    /** botão redondo: do app para a tela inicial, da tela inicial para o bolso */
    inicio() { if (!Phone.aberto) return Phone.open(); if (st.app) Phone.go(null); else Phone.close(); },
    redraw() { Phone.draw(); },
    /** lista longa: desenha um tanto e completa sozinha conforme a pessoa rola */
    corta(l) { const n = st.opt.qtd || 40; st.temMais = l.length > n; return l.slice(0, n); },

    draw() {
      if (!host || !S() || saindo) return;
      pilha = Math.min(pilha, UI.stack.length); st.temMais = false;
      const s = S(), aberto = Phone.aberto, sub = aberto && st.app ? subDe() : null;
      const lugar = !aberto ? 'bloqueio' : !st.app ? 'inicio' : sub ? 'sub' : 'lista';
      const A = aberto && st.app ? APPS[st.app] : null;
      const tabs = A && A.tabs ? A.tabs() : null;
      if (tabs && !tabs.some((t) => t.id === st.tab)) st.tab = tabs[0].id;
      const ag = { lugar, app: A ? st.app : null, tab: st.tab, sub, opt: st.opt, dia: s.time.day, s, tabs: tabs ? tabs.map((t) => t.id) : [] };
      const antes = ult, mudouTela = !antes || antes.lugar !== lugar || antes.app !== ag.app || antes.sub !== sub;
      const mudouAba = !mudouTela && antes.tab !== st.tab;
      if (antes && tela && mudouTela && lugar === 'sub' && antes.lugar === 'lista' && antes.app === ag.app) lista = { app: antes.app, tab: antes.tab, opt: antes.opt, y: tela.querySelector('.abody').scrollTop };

      if (lugar === 'inicio' || lugar === 'bloqueio' || mudouAba || (lugar === 'sub' && mudouTela)) UI.esquecePag(lugar === 'sub' ? 'fone-sub' : 'fone-');
      const nova = Phone.montar(lugar, tabs);
      ag.html = nova.outerHTML;
      casca.className = 'phone ' + (aberto ? 'aberto' : 'fechado') + (casca.classList.contains('vibra') ? ' vibra' : '');
      casca.querySelector('.fone-home').tabIndex = aberto ? 0 : -1;
      vibrar();
      ult = ag;
      if (mudouTela) trocarTela(nova, antes, ag);
      else if (antes.html === ag.html && antes.s === s && antes.dia === ag.dia) return;
      else atualizar(nova, mudouAba ? (antes.tabs.indexOf(st.tab) > antes.tabs.indexOf(antes.tab) ? 'vem-dir' : 'vem-esq') : '');
      if (A && A.depois) A.depois(tela.querySelector('.abody'), mudouTela || mudouAba);
    },

    /** monta a .screen inteira, ainda fora da página */
    montar(lugar, tabs) {
      const s = S();
      if (lugar === 'bloqueio') return h('div.screen.t-bloqueio', Phone.bloqueio(s));
      const status = h('div.sbar.mono', h('span', 'Dia ' + (s.time.day + 1)), h('span.sb-data', U.fmtDate(s.time.day, { short: true })), h('span.grow'),
        h('span.sb-energia', { 'aria-label': `Energia ${s.player.energy} de ${s.player.energyMax}` }, icon('bolt'), `${s.player.energy}/${s.player.energyMax}`));
      const x = () => h('button.fone-x', { 'aria-label': 'Fechar celular', onclick: () => Phone.close() }, icon('close'));
      if (lugar === 'inicio') { status.append(x()); return h('div.screen.t-inicio', status, Phone.home(s)); }

      const id = st.app, A = APPS[id], sub = subDe(), c = sub && s.chars[sub];
      const titulo = (A.titulo && A.titulo()) || (c ? c.nome : arte(id).nome);
      const sc = cor(h('div.screen.app-' + id, { 'data-sub': sub ? 'sub' : 'lista' }), id);
      sc.append(status, h('div.ahead',
        h('button.ahead-volta', { 'aria-label': sub ? 'Voltar para ' + arte(id).nome : 'Voltar para a tela inicial', onclick: Phone.voltar }, icon('back')),
        h('span.ahead-ic', glifo(id)), h('b.ahead-tit.disp', titulo), x()));
      if (tabs && !sub) {
        sc.append(h('div.atabs', { role: 'tablist', 'data-rola': 'abas' }, tabs.map((t) => h('button.tab' + (st.tab === t.id ? '.on' : ''), {
          role: 'tab', 'aria-selected': st.tab === t.id ? 'true' : 'false', onclick: () => { st.tab = t.id; st.opt = {}; Phone.redraw(); },
        }, t.label, t.badge ? h('span.badge', t.badge) : null))));
      }
      const body = h('div.abody');
      try { A.render(body); } catch (e) { console.error(e); body.append(h('p.bad', 'Erro: ' + e.message)); }
      [...body.children].forEach((k, i) => k.style.setProperty('--i', i));
      sc.append(body);
      return sc;
    },

    contadores(s) {
      const n = (a) => s.notes.filter((x) => !x.read && x.app === a).length;
      return { socialgram: n('socialgram'), zap: Object.keys(s.zap).reduce((a, id) => a + UZ.Media.zapUnread(id), 0), musicton: n('musicton'), youclip: n('youclip'), noticias: n('noticias') };
    },
    grade(s) {
      const b = Phone.contadores(s);
      return h('div.apps', Object.entries(UZ.Art.APPS).map(([k, a], i) => {
        const el = h('button.app', { 'data-app': k, 'aria-label': a.nome + (b[k] ? `, ${b[k]} novidades` : ''), onclick: (e) => { origem = recorte(e.currentTarget.querySelector('.ai')); Phone.aberto ? Phone.go(k) : Phone.open(k); } },
          h('span.ai', glifo(k)), b[k] ? h('span.badge', Math.min(99, b[k])) : null, h('span.app-nome', a.nome));
        el.style.setProperty('--i', i);
        return cor(el, k);
      }));
    },
    relogio(s) {
      const d = U.date(s.time.day), dia = U.dayNameLong(U.wd(s.time.day)).replace('-feira', ''), el = h('div.relogio', h('div.rel-dia.disp', dia), h('div.rel-data.mono', `${d.getUTCDate()} de ${U.monthName(U.month(s.time.day))}`));
      el.style.setProperty('--n', dia.length);
      return el;
    },
    // os avisos ficam só no painel de notificações; no aparelho, cada app mostra o próprio contador
    bloqueio(s) { return h('div.bloq', Phone.relogio(s), Phone.grade(s)); },
    home(s) { return h('div.abody.inicio', Phone.relogio(s), Phone.grade(s)); },
  };

  // ---------- troca de conteúdo ----------
  function trocarTela(nova, antes, ag) {
    const velha = tela, comFoco = velha && velha.contains(document.activeElement);
    vidro.querySelectorAll('.velha').forEach((e) => e.remove());
    tela = nova; vidro.append(nova);
    if (antes && velha) {
      const sobe = NIVEL[ag.lugar] - NIVEL[antes.lugar];
      const abreApp = ag.app && !antes.app, fechaApp = antes.app && !ag.app;
      let tipo = abreApp ? 'cresce' : fechaApp ? (ag.lugar === 'inicio' ? 'encolhe' : 'some') : ag.app ? (sobe >= 0 ? 'entra' : 'volta') : 'some';
      if (abreApp) nova.style.setProperty('--origem', origem || '50% 50% 50% 50%');
      if (tipo === 'encolhe') { const ic = nova.querySelector(`.app[data-app=${antes.app}] .ai`); velha.style.setProperty('--origem', recorte(ic) || '50% 50% 50% 50%'); }
      velha.inert = true; velha.setAttribute('aria-hidden', 'true');
      velha.classList.remove('troca', 'cresce', 'entra', 'volta', 'encolhe', 'some'); velha.classList.add('velha', 's-' + tipo);
      nova.classList.add('troca', tipo);
      setTimeout(() => { velha.remove(); nova.classList.remove(tipo); }, 460);
      setTimeout(() => nova.classList.remove('troca'), 900);
      if (comFoco) focar();
    }
    origem = null;
    abaVisivel();
  }

  /** mesma tela: troca o miolo sem perder rolagem, foco nem o texto que está sendo digitado */
  function atualizar(nova, desliza) {
    const velho = tela.querySelector('.abody, .bloq'), y = velho ? velho.scrollTop : 0;
    const rol = {}; tela.querySelectorAll('[data-rola]').forEach((e) => { rol[e.dataset.rola] = e.scrollLeft; });
    const af = document.activeElement, dentro = tela.contains(af) ? af : null;
    const digitando = dentro && /^(INPUT|TEXTAREA)$/.test(dentro.tagName);
    const cam = dentro ? caminho(dentro) : null;
    let ok = false;
    if (digitando && !desliza) {
      const gemeo = nova.querySelector(dentro.dataset.foco ? `[data-foco="${dentro.dataset.foco}"]` : `${dentro.tagName}${dentro.type ? `[type="${dentro.type}"]` : ''}`);
      ok = gemeo && enxertar(tela, nova, dentro, gemeo);
    }
    if (!ok) tela.replaceChildren(...nova.childNodes);
    const corpo = tela.querySelector('.abody, .bloq');
    if (corpo) {
      corpo.scrollTop = desliza ? 0 : y;
      if (desliza) { corpo.classList.add(desliza); tela.classList.add('troca'); clearTimeout(tela._t); tela._t = setTimeout(() => { corpo.classList.remove(desliza); tela.classList.remove('troca'); }, 700); }
    }
    tela.querySelectorAll('[data-rola]').forEach((e) => { if (rol[e.dataset.rola]) e.scrollLeft = rol[e.dataset.rola]; });
    if (!ok && cam) { let e = tela; for (const i of cam) e = e && e.children[i]; if (e && e.tagName === dentro.tagName) e.focus({ preventScroll: true }); }
    if (desliza) abaVisivel();
  }
  function caminho(el) { const c = []; for (let e = el; e !== tela; e = e.parentElement) c.unshift([...e.parentElement.children].indexOf(e)); return c; }

  /** troca tudo em volta do campo focado, sem tirar o próprio campo da página (o teclado do celular não fecha) */
  function enxertar(raizV, raizN, alvoV, alvoN) {
    const linha = (e, raiz) => { const l = []; for (; e !== raiz; e = e.parentElement) l.unshift(e); return l; };
    const a = linha(alvoV, raizV), b = linha(alvoN, raizN);
    if (a.length !== b.length || a.some((e, i) => e.tagName !== b[i].tagName)) return false;
    let pv = raizV, pn = raizN;
    a.forEach((ev, i) => {
      const en = b[i], irmaos = [...pn.childNodes], k = irmaos.indexOf(en);
      [...pv.childNodes].forEach((n) => { if (n !== ev) n.remove(); });
      ev.before(...irmaos.slice(0, k)); ev.after(...irmaos.slice(k + 1));
      if (ev !== alvoV) ev.className = en.className;
      pv = ev; pn = en;
    });
    return true;
  }
  function abaVisivel() {
    const t = tela.querySelector('.atabs .tab.on'); if (!t) return;
    const p = t.parentElement; if (p.scrollWidth > p.clientWidth) p.scrollLeft = t.offsetLeft - (p.clientWidth - t.offsetWidth) / 2;
  }
  function focar() { const b = tela && tela.querySelector('.ahead-volta, .fone-x'); if (b) b.focus({ preventScroll: true }); }

  /** novidade nova: o aparelho treme uma vez e os contadores carimbam */
  function vibrar() {
    const s = S(), n = s.notes[0], z = Phone.contadores(s).zap, a = nota;
    nota = { s, id: n ? n.id : null, z };
    if (!a || a.s !== s || (a.id === nota.id && z <= a.z)) return;
    casca.classList.remove('vibra'); void casca.offsetWidth; casca.classList.add('vibra');
    clearTimeout(tVibra); tVibra = setTimeout(() => casca.classList.remove('vibra'), 700);
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !Phone.aberto || document.querySelector('.modal-bg:not(.saindo), .mg')) return;
    if (UI.stack.length > pilha) UI.close(); else if (st.app) Phone.voltar(); else Phone.close();
  });

  UZ.Phone = Phone;
})(typeof window !== 'undefined' ? window : globalThis);
