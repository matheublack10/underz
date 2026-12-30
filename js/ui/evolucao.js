/* UNDERZ — EVOLUÇÃO: atributos do personagem, influência, imagem pública e o que move cada um.
 * Os textos de "sobe/cai" descrevem as regras de js/systems (attribute, career, music, media, time, world).
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const pc = (v) => Math.round(v * 100);

  const FICHA = {
    pop: {
      nome: 'Popularidade', ic: 'users', frase: 'Quanta gente conhece você.',
      sobe: ['Posts, shows, batalhas e feats', 'Lançar música', 'Topo da parada, prêmio, publicidade e contrato'],
      cai: ['60 dias sem lançar, 30 sem show, 10 sem postar', 'Crises que afastam seguidores'],
    },
    resp: {
      nome: 'Respeito', ic: 'coroa', frase: 'O que a cena pensa de você.',
      sobe: ['Ganhar batalhas', 'Show bom e música bem recebida', 'Prêmio e MOB'],
      cai: ['Furar compromisso', 'Vaia ou evento cancelado', 'Correr de confronto, ostentar sem ter'],
    },
    skill: {
      nome: 'Habilidade', ic: 'mic', frase: 'O quanto você manda bem.',
      sobe: ['Cursos, oficinas e biblioteca', 'Praticar, até 2 vezes por dia', 'Estúdio, palco, batalha e escrita'],
      cai: ['Nada: o que você aprendeu fica'],
    },
    life: {
      nome: 'Life Style', ic: 'shirt', frase: 'O que você veste, onde mora, no que anda.',
      sobe: ['Roupas de categorias diferentes', 'Morar melhor', 'Veículos e marca própria'],
      cai: ['Roupa que sai de moda', 'Vender roupa, imóvel ou veículo'],
    },
    well: {
      nome: 'Bem-estar', ic: 'heart', frase: 'Sua cabeça e seu corpo. Vira energia.',
      sobe: ['Descansar e tirar folga', 'Família, amigos e quem você ama', 'Parque, academia e rolê'],
      cai: ['Bico pesado, corre e briga', 'Término, demissão e fora', 'Dívida e cansaço acumulado'],
    },
  };
  const ORDEM = ['pop', 'resp', 'skill', 'life', 'well'];

  // último valor pintado de cada medidor: ao redesenhar, a tinta corre do valor antigo ao novo
  const pintado = {};
  const calmo = () => 'calmo' in document.documentElement.dataset || matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** medidor segmentado do kit. o: { antes: marca de onde estava, chave: identidade p/ animar a mudança, cls, max } */
  function medidor(v, o = {}) {
    const max = o.max || 100, p = U.clamp((v / max) * 100, 0, 100);
    const corte = (x) => `inset(0 ${100 - x}% 0 0)`;
    const i = h('i', { style: { clipPath: corte(p) } });
    const m = h('span.evo-med' + (o.cls ? '.' + o.cls : ''), { 'aria-hidden': 'true' }, i, o.antes != null ? h('em', { style: { left: U.clamp(o.antes, 0, 100) + '%' } }) : null);
    if (o.chave) {
      const de = pintado[o.chave];
      if (de != null && Math.abs(de - p) > 0.4 && !calmo()) i.animate([{ clipPath: corte(de) }, { clipPath: corte(p) }], { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)' });
      pintado[o.chave] = p;
    }
    return m;
  }

  /** foto de ~4 semanas atrás (o histórico guarda uma por domingo) */
  function passado() {
    const H = S().history || [], alvo = S().time.day - 28;
    if (!H.length) return null;
    return H.slice().reverse().find((x) => x.d <= alvo) || H[0];
  }
  function variacao(k) {
    const a = passado(); if (!a) return null;
    const d = U.round(S().player.attrs[k] - a[k], 1), sem = Math.max(1, Math.round((S().time.day - a.d) / 7));
    return { d, antes: a[k], sem };
  }
  const setaVar = (v) => {
    if (!v) return h('span.evo-var', 'começando agora');
    const n = Math.abs(v.d) < 0.5 ? 0 : v.d, t = Math.abs(n) >= 10 ? Math.round(n) : n;
    return h('span.evo-var' + (n > 0 ? '.good' : n < 0 ? '.bad' : ''), h('b', n ? (n > 0 ? '+' : '−') + String(Math.abs(t)).replace('.', ',') : 'estável'), h('span.evo-periodo', ` em ${v.sem} ${v.sem === 1 ? 'semana' : 'semanas'}`));
  };

  const Evo = {
    aberto: 'pop',
    medidor,
    open() {
      Object.keys(pintado).forEach((k) => delete pintado[k]);
      UI.open({ title: 'Evolução', cls: 'evolucao-ov', render: (el, panel) => Evo.render(el, panel) });
    },
    render(el) {
      el.append(h('div.evo-topo.cheio', Evo.figura(), h('div.evo-dir', Evo.influencia(),
        UI.abas('evolucao', [{ id: 'at', t: 'Atributos', render: Evo.lista }, { id: 'bem', t: 'Bem-estar e energia', render: Evo.bemEstar }, { id: 'img', t: 'Imagem pública', render: Evo.imagem }]))));
    },

    figura() {
      const p = S().player, pf = UZ.Attr.profile();
      return h('div.evo-fig',
        h('div.evo-corpo', { html: UZ.Art.avatar(p.look, UZ.Art.outfit(p), { full: true }) }),
        h('div.evo-quem', h('h3.disp', pf.nome)));
    },

    influencia() {
      const a = S().player.attrs;
      return h('section.evo-inf', { 'aria-label': 'Influência ' + Math.round(a.inf) }, h('div.evo-inf-n.mono', Math.round(a.inf)), h('div.evo-inf-t', h('h3.disp', 'Influência'), setaVar(variacao('inf'))));
    },

    lista() {
      const a = S().player.attrs, box = h('div.evo-duo'), det = h('div.evo-det');
      const bts = ORDEM.map((k) => {
        const v = variacao(k);
        return h('button.evo-at', { 'data-k': k, onclick: () => { Evo.aberto = k; pinta(); } }, icon(FICHA[k].ic, 'ic'), h('b.disp', FICHA[k].nome), setaVar(v), medidor(a[k], { chave: k, antes: v ? v.antes : null }), h('span.evo-at-v.mono', Math.round(a[k])));
      });
      const pinta = () => { bts.forEach((b, i) => { const on = ORDEM[i] === Evo.aberto; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); det.replaceChildren(...Evo.detalhe(Evo.aberto, FICHA[Evo.aberto])); };
      pinta(); box.append(h('div.evo-lista', bts), det);
      return box;
    },

    detalhe(k, f) {
      const col = (t, cls, l) => h('div.evo-col.' + cls, h('h4', t), h('ul', l.map((x) => h('li', x))));
      return [h('p.evo-frase', f.frase, h('b', `Vale ${pc(UZ.CFG.ATTR.influenceWeights[k])}% da influência`)), h('div.evo-cols', col('Sobe', 'sobe', f.sobe), col('Cai', 'cai', f.cai)), k === 'life' ? Evo.partesLife() : null].filter(Boolean);
    },
    partesLife() {
      const L = UZ.CFG.LIFE, x = UZ.Attr.lifeParts(S().player, S().time.day);
      const l = [['Roupas', x.roupas, L.wardrobeCap], ['Moradia', x.casa, L.homeCap], ['Veículos', x.veiculos, L.vehicleCap], ['Marca', x.marca, 6]];
      if (x.extra) l.push(['Outros', x.extra, null]);
      return h('dl.evo-life', l.map(([t, v, m]) => h('div', h('dt', t), h('dd.mono', h('b', Math.round(v)), m ? ' de ' + m : ''))));
    },

    bemEstar() {
      const p = S().player, b = UZ.Attr.wellBaseline(), agora = Math.round(p.attrs.well), base = Math.round(b.total);
      const cheio = UZ.Time.energyMax(), d = agora - base;
      const faixas = [['0 a 19', 2], ['20 a 39', 3], ['40 a 59', 4], ['60 a 79', 5], ['80 a 100', 6]];
      return h('div.evo-bem',
        h('div', h('h4', 'Energia por dia'), h('ol.evo-escada', faixas.map(([r, n]) => h('li' + (n === cheio ? '.on' : ''), n === cheio ? { 'aria-current': 'true' } : null,
          h('span.evo-raios', { 'aria-hidden': 'true' }, Array.from({ length: n }, () => h('i'))), h('b.mono', n), h('span.mono', r))))),
        h('div', h('h4', 'Para onde ele volta', h('span.mono', `${agora}`), Math.abs(d) < 2 ? null : [icon('seta'), h('span.mono', base)]),
          UI.paginas('evo-base', b.parts.map((x) => { const v = U.round(x.v, 0); return h('li', h('span', x.l), h('i.evo-fio' + (v < 0 ? '.neg' : ''), h('i', { style: { transform: `scaleX(${U.clamp(Math.abs(v) / 48, 0.02, 1)})` } })), h('b.mono' + (v < 0 ? '.bad' : ''), v < 0 ? '−' + -v : '+' + v)); }), { tag: 'ul', cls: 'evo-contas' })));
    },

    imagem() {
      const p = S().player.persona, D = UZ.DATA.persona, top = UZ.Attr.topPersona();
      const l = Object.keys(D).map((k) => ({ k, v: Math.round(p[k] || 0) })).sort((a, b) => b.v - a.v);
      return h('div.evo-img', top.length ? null : h('p', 'Ainda indefinida: letras, posts e decisões é que vão formar.'),
        h('div.evo-muro', l.map((x) => h('span.evo-pers' + (top.some((t) => t.k === x.k) ? '.on' : ''), { style: '--t:' + x.v / 100 }, h('b.disp', D[x.k].nome), h('span.mono', x.v)))));
    },
  };
  UZ.EvolucaoUI = Evo;
})(typeof window !== 'undefined' ? window : globalThis);
