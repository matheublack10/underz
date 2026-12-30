/* UNDERZ — SUA CARREIRA: projetos, produção e discografia.
 * Aqui só se desenha e se chama UZ.Music; nenhuma regra mora na tela.
 */
(function (G) {
  'use strict';
  const UZ = (G.UZ = G.UZ || {});
  const U = UZ.U, UI = UZ.UI, h = UI.h, icon = UI.icon;
  const S = () => UZ.S();
  const TYPE = { single: 'Single', ep: 'EP', album: 'Álbum' }, tipo = (k) => (k === 'set' ? 'SET' : TYPE[k]);
  const CareerUI = UZ.CareerUI;
  const curto = (d) => U.fmtDate(d, { short: true });
  const falta = (d) => { const n = d - S().time.day; return n <= 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`; };
  const pl = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
  const estilo = (k) => (UZ.DATA.styles[k] || { nome: k }).nome;
  const tema = (k) => (UZ.DATA.themes[k] || { nome: k }).nome;
  const custoE = (k) => UZ.CFG.ENERGY.cost[k];

  /** anima só o que acabou de mudar, sobrevivendo aos redesenhos do painel */
  const visto = new Map();
  function mudou(chave, valor) {
    const v = visto.get(chave), agora = Date.now();
    if (!v) { visto.set(chave, { valor, t: 0 }); return null; }
    if (v.valor !== valor) { v.valor = valor; v.t = agora; }
    const passou = agora - v.t;
    return passou < 800 ? { class: 'prj-novo', style: `--ja:-${passou}ms` } : null;
  }

  // ===================== CAPAS (pôster determinístico pelo id) =====================
  function sorte(semente) {
    let x = 7; for (const ch of String(semente)) x = (Math.imul(x, 31) + ch.charCodeAt(0)) >>> 0;
    return () => { x = (x + 0x6d2b79f5) >>> 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PRETO = '#050407', TINTA = '#f7f7f2', MAG = '#aa1b85';
  const PALETAS = [{ b: PRETO, f: TINTA, a: MAG }, { b: MAG, f: TINTA, a: PRETO }, { b: TINTA, f: PRETO, a: MAG }, { b: '#3a0a2e', f: TINTA, a: MAG }, { b: MAG, f: PRETO, a: TINTA }];
  const bola = (x, y, r) => `M${(x - r).toFixed(1)} ${y.toFixed(1)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(2 * r).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-2 * r).toFixed(1)} 0z`;
  const FIGURAS = {
    rua(r, c) { // prédios contra um sol
      let s = `<circle cx="${90 + r() * 120}" cy="105" r="72" fill="${c.a}"/>`, x = -10;
      while (x < 310) {
        const w = 34 + r() * 34, y = 110 + r() * 95; s += `<path d="M${x} ${y}h${w}v340h${-w}z" fill="${c.f}"/>`;
        for (let j = y + 14; j < 300; j += 22) for (let i = x + 8; i < x + w - 10; i += 14) if (r() > 0.45) s += `<path d="M${i} ${j}h7v10h-7z" fill="${c.b}"/>`;
        x += w + 4;
      }
      return s + `<path d="M-5 ${50 + r() * 30}Q150 ${110 + r() * 40} 305 ${40 + r() * 40}M-5 ${66 + r() * 30}Q150 ${130 + r() * 40} 305 ${60 + r() * 40}" stroke="${c.f}" stroke-width="3" fill="none"/>`;
    },
    consciente(r, c) { // punho em bloco
      let s = ''; for (let i = 0; i < 24; i += 2) { const a = (i / 24) * 6.283, b = ((i + 1) / 24) * 6.283; s += `M150 150L${150 + 320 * Math.cos(a)} ${150 + 320 * Math.sin(a)}L${150 + 320 * Math.cos(b)} ${150 + 320 * Math.sin(b)}z`; }
      const f = [0, 1, 2, 3].map((i) => `<path d="M${88 + i * 32} ${72 + (i === 0 ? 10 : i === 3 ? 14 : 0)}h28v66h-28z"/>`).join('');
      return `<path d="${s}" fill="${c.a}"/><g fill="${c.f}" stroke="${c.b}" stroke-width="7" transform="rotate(${-8 + r() * 16} 150 150)"><path d="M88 128h124v64l-18 30v110h-84V222l-22-32z"/>${f}<path d="M80 140l72-6 6 32-46 8-10 26-22-14z"/></g>`;
    },
    festa(r, c) { // globo e raios
      const ox = 80 + r() * 140; let s = '';
      for (let i = 0; i < 20; i += 2) { const a = (i / 20) * 6.283 + r() * 0.1, b = ((i + 1) / 20) * 6.283; s += `M${ox} 140L${ox + 400 * Math.cos(a)} ${140 + 400 * Math.sin(a)}L${ox + 400 * Math.cos(b)} ${140 + 400 * Math.sin(b)}z`; }
      let g = ''; for (let i = -3; i <= 3; i++) g += `<ellipse cx="${ox}" cy="140" rx="${Math.abs(i) * 25}" ry="78"/><path d="M${ox - Math.sqrt(6084 - (i * 24) ** 2)} ${140 + i * 24}H${ox + Math.sqrt(6084 - (i * 24) ** 2)}"/>`;
      return `<path d="${s}" fill="${c.a}"/><circle cx="${ox}" cy="140" r="78" fill="${c.f}"/><g fill="none" stroke="${c.b}" stroke-width="5">${g}</g><path d="M${ox} 62V-200" stroke="${c.f}" stroke-width="6"/>`;
    },
    ostentacao(r, c) { // diamante
      const q = 0.95 + r() * 0.25;
      return `<path d="M-20 ${190 + r() * 40}L320 ${20 + r() * 40}V320H-20z" fill="${c.a}"/><g transform="translate(150 150) scale(${q}) rotate(${-14 + r() * 28})"><path d="M-68-72H68L112-22 0 100-112-22z" fill="${c.f}"/><path d="M-112-22H112M-68-72L-40-22 0 100 40-22 68-72M-40-22L0-72 40-22" fill="none" stroke="${c.b}" stroke-width="6" stroke-linejoin="bevel"/><path d="M40-22H112L0 100z" fill="${c.b}" opacity=".28"/></g>`;
    },
    amor(r, c) { // coração rachado
      const d = 12 + r() * 14, m = 'M150 262C60 196 30 150 34 104 38 62 74 44 104 52c22 6 36 22 46 40';
      return `<path d="${Array.from({ length: 9 }, (_, i) => `M-10 ${i * 36 + r() * 6}h330v14h-330z`).join('')}" fill="${c.a}"/><g transform="translate(${-d} ${d * 0.6}) rotate(-6 150 150)"><path d="${m}l-20 40 26 28-24 38z" fill="${c.f}"/></g><g transform="translate(${300 + d} ${-d * 0.4}) scale(-1 1) rotate(-6 150 150)"><path d="${m}l20 40-26 28 24 38z" fill="${c.f}"/></g>`;
    },
    introspectivo(r, c) { // túnel
      const dx = -14 + r() * 28, dy = -10 + r() * 20; let s = '';
      for (let i = 0; i < 8; i++) s += `<circle cx="${150 + dx * i * 0.7}" cy="${150 + dy * i * 0.7}" r="${190 - i * 24}" fill="${[c.a, c.b, c.f, c.b][i % 4]}"/>`;
      return s + `<path d="M${142 + dx * 5} ${160 + dy * 5}h16v34h-16z" fill="${c.f}"/><circle cx="${150 + dx * 5}" cy="${152 + dy * 5}" r="9" fill="${c.f}"/>`;
    },
    experimental(r, c) { // disco fatiado
      let s = ''; const n = 9, k = 'k' + Math.floor(r() * 1e9).toString(36);
      for (let i = 0; i < n; i++) { const y = 30 + i * 27; s += `<clipPath id="${k}${i}"><path d="M-80 ${y}h460v${i % 3 === 1 ? 22 : 27}h-460z"/></clipPath><g transform="translate(${((r() - 0.5) * (i % 2 ? 110 : 24)).toFixed(0)} 0)"><g clip-path="url(#${k}${i})"><circle cx="150" cy="150" r="118" fill="${i % 4 === 2 ? c.a : c.f}"/><circle cx="150" cy="150" r="38" fill="${c.b}"/></g></g>`; }
      return s;
    },
    diss(r, c) { // alvo riscado
      const x = 130 + r() * 40;
      return `<g fill="none" stroke="${c.f}" stroke-width="15"><circle cx="${x}" cy="150" r="104"/><circle cx="${x}" cy="150" r="58"/><path d="M${x} 10v90M${x} 200v90M${x - 140} 150h90M${x + 50} 150h90"/></g><path d="M${20 + r() * 20} 40L${262 + r() * 20} 252l-26 22L10 70zM${270 - r() * 20} 34L30 ${246 + r() * 20}l28 18L292 60z" fill="${c.a}"/>`;
    },
  };
  function letreiro(titulo) {
    const palavras = String(titulo || '?').toUpperCase().split(/\s+/), linhas = [];
    palavras.forEach((p) => { const u = linhas.length - 1; if (u >= 0 && (linhas[u] + ' ' + p).length <= (linhas.length > 2 ? 16 : 10)) linhas[u] += ' ' + p; else linhas.push(p); });
    let y = 0;
    const itens = linhas.slice(0, 5).map((t) => { const cheia = t.length > 3, fs = cheia ? Math.min(78, 268 / (t.length * 0.78)) : 78; y += fs * 0.8 + 7; return { t, fs, y, cheia }; });
    const k = Math.min(1, 150 / y);
    return { alt: y * k + 25, svg: (cor) => `<g transform="scale(${k})">${itens.map((l) => `<text x="0" y="${l.y.toFixed(1)}" font-size="${l.fs.toFixed(1)}" fill="${cor}"${l.cheia ? ' textLength="268" lengthAdjust="spacingAndGlyphs"' : ''}>${esc(l.t)}</text>`).join('')}</g>` };
  }
  function artePoster(pj) {
    const r = sorte(pj.id + pj.theme), c = PALETAS[Math.floor(r() * PALETAS.length)], modo = Math.floor(r() * 3), L = letreiro(pj.title);
    const fig = (FIGURAS[pj.theme] || FIGURAS.introspectivo)(r, c), H = L.alt;
    let ret = ''; for (let i = 0; i < 9; i++) for (let j = 0; j < 9 - i; j++) ret += bola(296 - i * 11, 4 + j * 11, 4.6 * (1 - (i + j) / 9) + 0.4);
    const placa = c.f === PRETO ? PRETO : c.f, letra = placa === PRETO ? TINTA : PRETO;
    const t = modo === 1
      ? `<path d="M0 0H300V${H - 4}L0 ${H + 8}z" fill="${placa}"/><g transform="translate(16 6)">${L.svg(letra)}</g>`
      : modo === 2 ? `<g transform="rotate(-5 150 ${290 - H})"><path d="M-30 ${278 - H}H330V${280}H-30z" fill="${placa}"/><g transform="translate(16 ${284 - H})">${L.svg(letra)}</g></g>`
        : `<path d="M0 ${304 - H}L300 ${292 - H}V300H0z" fill="${placa}"/><g transform="translate(16 ${304 - H})">${L.svg(letra)}</g>`;
    return `<svg viewBox="0 0 300 300" aria-hidden="true" focusable="false"><path d="M0 0h300v300H0z" fill="${c.b}"/><g transform="translate(0 ${modo === 1 ? H * 0.45 : -H * 0.4})">${fig}</g>${modo === 1 ? '' : `<path d="${ret}" fill="${c.a}"/>`}${t}</svg>`;
  }
  /** enquanto não existe capa: um CD-R com o nome escrito na caneta */
  function arteCdr(titulo) {
    const t = String(titulo || 'Sem nome'), fs = Math.min(46, 330 / Math.max(5, t.length));
    return `<svg viewBox="0 0 300 300" aria-hidden="true" focusable="false"><path d="M0 0h300v300H0z" fill="#211c28"/><circle cx="150" cy="150" r="136" fill="#f7f7f2"/><g fill="none" stroke="#c9c3d1" stroke-width="2"><circle cx="150" cy="150" r="128"/><circle cx="150" cy="150" r="52"/></g><circle cx="150" cy="150" r="38" fill="#c9c3d1"/><circle cx="150" cy="150" r="19" fill="#211c28"/><text class="prj-caneta" x="150" y="80" font-size="${fs.toFixed(1)}" text-anchor="middle" fill="#aa1b85" transform="rotate(-4 150 80)">${esc(t)}</text><path d="M84 226q60 14 130-4" stroke="#050407" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;
  }
  function capa(pj, cls = '', attrs) {
    const tem = !!pj.cover && !pj.misterio, d = h('div.prj-capa' + (cls ? '.' + cls : '') + (tem ? '' : '.cdr'), Object.assign({ role: 'img', 'aria-label': pj.misterio ? 'Música desconhecida' : tem ? `Capa de ${pj.title}` : `${pj.title}, ainda sem capa` }, attrs || {}));
    d.innerHTML = tem ? artePoster(pj) : arteCdr(pj.title);
    return d;
  }

  // ===================== peças =====================
  const custo = (energia, dinheiro) => h('span.prj-custo', energia ? [icon('bolt'), `${energia} energia`] : null, dinheiro != null ? (dinheiro ? U.money(dinheiro) : 'grátis') : null);
  const topo = (titulo, sub, close) => h('div.prj-mtopo', h('div.grow', h('h2.disp', titulo), sub ? h('p.prj-msub', sub) : null), h('button.prj-x', { 'aria-label': 'Fechar', onclick: close }, icon('close')));
  const barra = (v) => h('span.prj-barra', { style: `--v:${U.clamp(Math.round(v * 100), 0, 100)}%`, role: 'progressbar', 'aria-valuenow': Math.round(v * 100), 'aria-valuemin': 0, 'aria-valuemax': 100 }, h('i'));
  /** linha comparável: qualidade | quem | prazo | preço. `trava` = motivo do bloqueio */
  function opcao(o) {
    return h('button.prj-op' + (o.trava ? '.off' : '') + (o.on ? '.on' : ''), { 'aria-pressed': o.on == null ? null : String(!!o.on), 'aria-disabled': o.trava ? 'true' : null, onclick: () => (o.trava ? UI.toast(o.trava, 'bad') : o.go()) },
      h('span.prj-op-q', h('b', o.qt || `~${Math.round(o.q)}`), h('span.prj-fio', { style: `--v:${U.clamp(Math.round(o.q), 2, 100)}%` })),
      h('span.prj-op-n', h('b', o.nome), o.sub ? h('small', o.sub) : null, o.tags ? h('span.prj-tags', o.tags) : null, o.trava ? h('span.prj-trava', icon('cadeado'), o.trava) : null),
      h('span.prj-op-p', o.prazo || ''),
      h('span.prj-op-v', o.preco));
  }
  const cabeca = (q = 'Qualidade') => h('div.prj-op-cab', { 'aria-hidden': 'true' }, h('span', q), h('span', 'Quem faz'), h('span', 'Entrega'), h('span', 'Custo'));
  // projeto da produtora (pj.org): quem paga é o caixa e a energia não é a sua
  const semEnergia = (n, pj) => (pj && pj.org ? null : UZ.Time.hasEnergy(n) ? null : `Falta energia: precisa de ${n}, você tem ${S().player.energy}.`);
  const semGrana = (v, pj) => (v && pj && pj.org ? (UZ.Prod.pode(v) ? null : `O caixa não cobre. Tem ${U.money(Math.floor(UZ.Prod.pd().caixa))}.`) : v && !UZ.Econ.canAfford(v) ? `Saldo insuficiente. Você tem ${U.money(Math.floor(S().player.money))}.` : null);
  /** separa quem pode agora de quem ainda não; tira = altura já usada pela janela em volta */
  function tabela(ops, rotuloQ, tira = 250) {
    const livres = ops.filter((o) => !o.trava), presas = ops.filter((o) => o.trava);
    return h('div', cabeca(rotuloQ), UI.paginas('prj-ops-' + Date.now(), [livres.map(opcao), presas.length ? h('p.prj-divisa.pag-cola', 'Fora do seu alcance') : null, presas.map(opcao)], { cls: 'prj-ops', alt: () => Math.max(230, innerHeight * .9 - tira) }));
  }
  const saldo = (pj) => { if (pj && pj.org) return `Caixa da produtora: ${U.money(Math.floor(UZ.Prod.pd().caixa))}.`; const p = S().player; return `Você tem ${U.money(Math.floor(p.money))} e ${p.energy} de energia.`; };
  /** grade de dias para tocar */
  function dias(de, n, sel, escolher, opt = {}) {
    return h('div.prj-dias', { role: 'group', 'aria-label': opt.rotulo || 'Escolha o dia' }, Array.from({ length: n }, (_, i) => de + i).map((d, i) => {
      const [dia, mes] = U.fmtDate(d, { seco: true }).split(' '), ocup = opt.ocupado && opt.ocupado(d), forte = opt.forte && opt.forte(d);
      return h('button.prj-dia' + (d === sel ? '.on' : '') + (forte ? '.forte' : ''), { disabled: !!ocup, 'aria-pressed': String(d === sel), 'aria-label': `${U.fmtDate(d)}${ocup ? ', ocupado' : ''}`, onclick: () => escolher(d) },
        h('small', U.dname(d)), h('b', dia), h('small', ocup ? 'ocup.' : i === 0 || dia === '01' ? mes : '\u00a0'));
    }));
  }
  const sessaoDe = (pj, t) => (pj.org ? (pj.sessoes || []).filter((e) => e.day > S().time.day && e.tids.includes(t.id)).map((e) => ({ day: e.day, data: e }))[0] : S().cal.find((e) => e.kind === 'gravacao' && e.ref === pj.id && e.status === 'pendente' && e.data && (e.data.tids || []).includes(t.id)));

  /** estado das etapas de uma faixa: feito | agora | espera | depois */
  function etapas(pj, t) {
    const st = UZ.Music.trackStage(t), l = [];
    l.push({ id: 'letra', nome: 'Letra', e: t.lyr != null ? 'feito' : t.lyrDue ? 'espera' : 'agora', v: t.lyr != null ? t.lyr : t.lyrDue ? curto(t.lyrDue) : null });
    const beatOk = t.beat && t.beat.status === 'pronto';
    l.push({ id: 'beat', nome: 'Beat', e: beatOk ? 'feito' : t.beat ? 'espera' : st === 'beat' ? 'agora' : 'depois', v: beatOk ? t.beat.q : t.beat ? curto(t.beat.due) : null });
    const ses = t.booked ? sessaoDe(pj, t) : null;
    l.push({ id: 'gravacao', nome: 'Gravação', e: t.vocal != null ? 'feito' : t.booked ? 'espera' : st === 'gravacao' ? 'agora' : 'depois', v: t.vocal != null ? t.vocal : t.booked ? (ses ? curto(ses.day) : 'marcada') : null, ses });
    const mixOk = t.mix && t.mix.status === 'pronto';
    l.push({ id: 'mix', nome: 'Mix', e: mixOk ? 'feito' : t.mix ? 'espera' : st === 'mix' ? 'agora' : 'depois', v: mixOk ? t.mix.q : t.mix ? curto(t.mix.due) : null });
    if (t.feat) l.push({ id: 'feat', nome: 'Feat', e: t.feat.status === 'gravado' ? 'feito' : t.feat.status === 'recusado' ? 'nao' : 'espera', v: { proposto: 'convite', aceito: t.feat.due ? curto(t.feat.due) : 'aceito', recusado: 'recusou', gravado: t.feat.q }[t.feat.status] });
    return l;
  }
  function trilha(pj, t) {
    return h('ol.prj-trilha', { 'aria-label': 'Etapas da faixa' }, etapas(pj, t).map((s) => h('li.' + s.e, mudou(t.id + s.id, s.e + s.v),
      h('span', s.nome), h('b', s.e === 'agora' ? 'fazer' : s.v != null ? s.v : '\u00a0'), h('span.sr', { feito: `, qualidade ${s.v}`, agora: ', próximo passo', espera: ', em andamento', depois: ', depois', nao: ', recusado' }[s.e]))));
  }
  /** o que esta faixa pede agora */
  function passo(pj, t, act) {
    const M = UZ.Music, st = M.trackStage(t), nome = (id) => (id ? UZ.Chars.name(id) : 'casa'), casa = !!pj.org;
    const iguais = (f) => (casa ? pj.tracks.filter(f).map((x) => x.id) : [t.id]), varias = (l) => (l.length > 1 ? `${l.length} faixas de uma vez` : null);
    if (casa && st === 'letra') { const n = UZ.Prod.esperaConvite(pj), l = iguais((x) => x.lyr == null && !x.lyrDue); if (n) return { espera: `Falta ${pl(n, 'resposta', 'respostas')} de convidados` }; return t.lyrDue ? { due: t.lyrDue, espera: `Letra fica pronta até ${curto(t.lyrDue)}` } : { k: 'letra', txt: 'Pedir a letra', nota: varias(l) || 'sem custo', go: () => act(UZ.Prod.escreve(pj, l)) }; }
    if (st === 'letra') return { k: 'letra', txt: 'Escrever letra', e: custoE('compor'), go: () => act(M.writeLyrics(pj.id, t.id)) };
    if (st === 'beat') return t.beat ? { due: t.beat.due, espera: `Beat de ${nome(t.beat.proId)} chega até ${curto(t.beat.due)}` } : { k: 'beat', txt: 'Escolher beat', nota: varias(iguais((x) => x.lyr != null && !x.beat)) || 'grátis ou pago', go: () => CareerUI.beatModal(pj, t, act) };
    if (st === 'gravacao') {
      if (!t.booked) return { k: 'gravacao', txt: 'Gravar vozes', e: casa ? 0 : custoE('gravacao'), nota: 'com hora marcada', go: () => CareerUI.recordModal(pj, t, act) };
      const s = sessaoDe(pj, t); return { due: s && s.day, espera: s ? `Sessão ${falta(s.day)}, ${curto(s.day)}${s.data.nome ? ': ' + s.data.nome : ''}` : 'Sessão marcada' };
    }
    if (st === 'mix') return t.mix ? { due: t.mix.due, espera: `Mix de ${nome(t.mix.proId)} chega até ${curto(t.mix.due)}` } : { k: 'mix', txt: 'Mixar', nota: varias(iguais((x) => x.vocal != null && !x.mix)) || 'em casa ou pago', go: () => CareerUI.mixModal(pj, t, act) };
    if (st === 'feat') return { due: t.feat.due, espera: t.feat.status === 'aceito' ? `Falta o verso de ${nome(t.feat.id)}${t.feat.due ? ', até ' + curto(t.feat.due) : ''}` : `${nome(t.feat.id)} ainda não respondeu o convite` };
    return { pronta: true };
  }
  /** resumo do projeto em uma frase */
  function resumo(pj) {
    const M = UZ.Music;
    if (pj.status === 'agendado') return { txt: `Sai ${falta(pj.releaseDay)}, ${curto(pj.releaseDay)}`, tom: 'data' };
    if (M.projectReady(pj)) return { txt: 'Tudo pronto. Marque a data de lançamento', tom: 'agora' };
    const ps = pj.tracks.map((t) => passo(pj, t, () => {})), n = (k) => ps.filter((x) => x.k === k).length;
    const a = [n('letra') && pl(n('letra'), 'letra para escrever', 'letras para escrever'), n('beat') && pl(n('beat'), 'beat para escolher', 'beats para escolher'), n('gravacao') && pl(n('gravacao'), 'faixa para gravar', 'faixas para gravar'), n('mix') && pl(n('mix'), 'faixa para mixar', 'faixas para mixar')].filter(Boolean);
    if (a.length) return { txt: a.join(', '), tom: 'agora' };
    const e = ps.filter((x) => x.espera).sort((x, y) => (x.due || 1e9) - (y.due || 1e9))[0];
    return { txt: e ? e.espera : 'Em andamento', tom: 'espera' };
  }
  const contagem = (pj, n) => (pj.tracks.length === 1 ? `${Math.round(UZ.Music.projectProgress(pj) * 100)}%` : `${n} de ${pj.tracks.length} ${n === 1 ? 'pronta' : 'prontas'}`);
  const voltar = (panel) => { panel.sub = null; UI.troca(panel.el); panel.draw(); };
  const abrir = (panel, id) => { panel.sub = id; UI.troca(panel.el); panel.draw(); const b = panel.el.querySelector('.pbody'); if (b) b.scrollTop = 0; };

  CareerUI.pc = { opcao, tabela, topo, dias, barra, resumo, contagem, tipo, tema, estilo, curto, falta, pl, cabeca, abrir, voltar }; // peças usadas também na produtora
  Object.assign(CareerUI, {
    capa,
    // ===================== PROJETOS =====================
    t_projetos(el, panel) {
      if (panel.sub) return CareerUI.project(el, panel, panel.sub);
      const st = S(), gifts = st.player.giftBeats || [];
      const list = Object.values(st.projects).filter((p) => p.status === 'producao' || p.status === 'agendado');
      const novo = h('button.btn.red' + (list.length ? '' : '.big'), { onclick: () => CareerUI.newProject(panel) }, icon('plus'), 'Novo projeto');
      if (!list.length) return el.append(h('div.prj', h('div.prj-vazio', capa({ id: 'x', title: '?' }, 'g'), h('div', h('h3.disp', 'Nenhum projeto em andamento'), novo))));
      el.append(h('div.prj', h('div.prj-barra-topo', novo, gifts.length ? h('p.prj-aviso', icon('music'), pl(gifts.length, 'beat de presente guardado', 'beats de presente guardados')) : null)),
        UI.paginas('projetos', list.map((pj) => {
          const r = resumo(pj), prontas = pj.tracks.filter((t) => UZ.Music.trackStage(t) === 'pronta').length;
          return h('div.prj', h('button.prj-disco', { onclick: () => abrir(panel, pj.id) }, capa(pj, 'm'),
            h('span.prj-disco-t', h('span.prj-nome.disp', pj.title), h('span.prj-meta', pj.misterio ? 'Single, tema ???' : `${TYPE[pj.type]}, ${tema(pj.theme).toLowerCase()}`),
              h('span.prj-passo.' + r.tom, icon({ data: 'cal', agora: 'seta', espera: 'clock' }[r.tom]), r.txt),
              pj.status === 'agendado' ? null : h('span.prj-prog', barra(UZ.Music.projectProgress(pj)), h('span.mono', contagem(pj, prontas))))));
        }), { cls: 'prj-lista' }));
    },
    /** casa: { type, ids, fora, style, pronto(pj) } = projeto da produtora, com formato e artistas já escolhidos */
    newProject(panel, casa) {
      const p = S().player, l0 = casa && UZ.CFG.MUSIC.tracks[casa.type][0];
      const st = { type: casa ? casa.type : 'single', theme: 'rua', style: casa ? casa.style : p.style, n: casa ? l0 : 1, title: (casa && casa.titulo) || '' }, ideia = UZ.Music.projectTitle();
      const melhor = (o) => { const e = Object.entries(o || {}).sort((a, b) => b[1] - a[1])[0]; return e && e[0]; };
      const altaT = melhor(S().trends.theme), altaS = melhor(S().trends.genre);
      UI.modal((box, close) => {
        const lim = () => UZ.CFG.MUSIC.tracks[st.type];
        const cdr = h('div.prj-capa.cdr'), ficha = h('p'), faixas = h('div'), tipos = h('div.prj-tipos'), temas = h('div.prj-estilos'), estilos = h('div.prj-estilos');
        const alta = () => h('span.prj-alta', icon('fogo'), 'Em alta');
        const grupo = (rot, el) => { el.setAttribute('role', 'radiogroup'); el.setAttribute('aria-label', rot); return h('div.prj-campo', h('h3', rot), el); };
        const radio = (cls, on, go, ...k) => h('button.' + cls + (on ? '.on' : ''), { role: 'radio', 'aria-checked': String(on), onclick: go }, ...k);
        const pinta = () => {
          cdr.innerHTML = arteCdr(st.title.trim() || ideia);
          ficha.textContent = `${tipo(st.type)}, ${pl(st.n, 'faixa', 'faixas')}. ${tema(st.theme)}. ${estilo(st.style)}.`;
        };
        const foco = (el) => { const b = el.querySelector('.on'); if (b) b.focus({ preventScroll: true }); };
        const dTipos = () => tipos.replaceChildren(...Object.keys(TYPE).map((k) => radio('prj-tipo', st.type === k, () => { st.type = k; st.n = lim()[0] + (k === 'album' ? 2 : 0); dTipos(); dFaixas(); pinta(); foco(tipos); },
          h('span.prj-pilha', { 'aria-hidden': 'true' }, Array.from({ length: { single: 1, ep: 4, album: 10 }[k] }, () => h('i'))), h('b.disp', TYPE[k]), h('small', { single: '1 faixa', ep: '3 a 6 faixas', album: '8 a 14 faixas' }[k]))));
        const dFaixas = () => {
          const [a, b] = lim(); faixas.replaceChildren(); if (a === b) return;
          const v = h('output.mono', st.n), mais = (n) => { st.n = U.clamp(st.n + n, a, b); v.textContent = st.n; menosB.disabled = st.n === a; maisB.disabled = st.n === b; pinta(); };
          const menosB = h('button.prj-pm', { 'aria-label': 'Menos uma faixa', onclick: () => mais(-1) }, icon('menos')), maisB = h('button.prj-pm', { 'aria-label': 'Mais uma faixa', onclick: () => mais(1) }, icon('mais'));
          faixas.append(h('div.prj-campo.prj-qtd', h('h3', 'Quantas faixas'), h('div', menosB, v, maisB), null)); mais(0);
        };
        const dTemas = () => temas.replaceChildren(...Object.entries(UZ.DATA.themes).filter(([k]) => !casa || k !== 'diss').map(([k, t]) => radio('opt', st.theme === k, () => { st.theme = k; dTemas(); pinta(); foco(temas); }, t.nome, k === altaT ? alta() : null)));
        const dEstilos = () => estilos.replaceChildren(...Object.entries(UZ.DATA.styles).map(([k, t]) => radio('opt', st.style === k, () => { st.style = k; dEstilos(); pinta(); foco(estilos); }, t.nome, k === altaS ? alta() : null)));
        dTipos(); dFaixas(); dTemas(); dEstilos(); pinta();
        box.append(topo(casa ? `Novo ${tipo(casa.type)}` : 'Novo projeto', casa ? casa.ids.concat(casa.fora || []).map(UZ.Chars.name).join(', ') : null, close),
          h('div.prj-form', h('div.prj-form-a', cdr, ficha),
            h('div.prj-form-b', casa ? null : grupo('Tipo', tipos), faixas,
              h('label.prj-campo', h('h3', 'Título'), h('input', { type: 'text', maxlength: 40, placeholder: ideia, value: st.title, oninput: (e) => { st.title = e.target.value; pinta(); } })),
              grupo('Tema', temas), grupo('Estilo', estilos))),
          h('div.prj-pe', h('button.btn.ghost', { onclick: close }, 'Cancelar'), h('button.btn.red', { onclick: () => {
            if (casa) { const r = UZ.Prod.criaProjeto(casa.type, casa.ids, st.title.trim() || ideia, st.theme, st.style, st.n, casa.fora); UI.res(r); if (r.ok) { close(); UZ.Game.save(); casa.pronto(r.pj); } return; }
            const pj = UZ.Music.createProject(st.type, st.title.trim() || ideia, st.theme, st.style, st.n);
            close(); panel.tab = 'projetos'; abrir(panel, pj.id); UZ.Game.save();
          } }, 'Criar projeto')));
      }, { cls: 'prj-modal.prj-largo' });
    },
    trendText() {
      const t = S().trends;
      const g = Object.entries(t.genre || {}).sort((a, b) => b[1] - a[1])[0];
      const th = Object.entries(t.theme || {}).sort((a, b) => b[1] - a[1])[0];
      return [g ? UZ.DATA.styles[g[0]].nome : null, th ? UZ.DATA.themes[th[0]].nome : null].filter(Boolean).join(' + ') || 'nada específico';
    },
    project(el, panel, pid) {
      const pj = UZ.Music.proj(pid), M = UZ.Music, casa = !!(pj && pj.org);
      if (!pj || pj.status === 'lancado' || pj.status === 'cancelado') { panel.sub = null; return panel.lista ? panel.lista(el, panel) : CareerUI.t_projetos(el, panel); }
      const act = (r) => { UI.res(r); UZ.Game.save(); };
      if (pj.misterio) return el.append(CareerUI.misterio(pj, act, panel));
      const prontas = pj.tracks.filter((t) => M.trackStage(t) === 'pronta').length;
      const primeira = pj.tracks.find((t) => passo(pj, t, act).k);
      const fim = CareerUI.finishBox(pj, act, panel);
      el.append(h('div.prj-tela.cheio',
        h('aside.prj.prj-cabeca', h('button.prj-volta', { onclick: () => voltar(panel) }, icon('back'), 'Todos os projetos'), capa(pj, 'g', mudou(pj.id + 'capa', pj.cover ? pj.cover.q : 0)),
          h('div.prj-cabeca-t', h('h2.disp', pj.title),
            casa ? h('p.prj-meta', h('b', pj.artistas.map(UZ.Chars.name).join(', '))) : null, h('p.prj-meta', `${tipo(pj.type)}, ${tema(pj.theme).toLowerCase()}, ${estilo(pj.style).toLowerCase()}`), h('p.prj-meta', casa ? 'Investido: ' : 'Gasto: ', h('b.mono', U.money(pj.spent))),
            h('div.prj-prog', barra(M.projectProgress(pj)), h('span.mono', contagem(pj, prontas))),
            casa ? panel.equipe(pj, act) : null,
            h('button.prj-link.perigo', { onclick: () => UI.ask('Arquivar projeto?', 'O dinheiro gasto não volta.', () => { act(M.cancelProject(pj.id)); voltar(panel); }, { danger: true, yes: 'Arquivar' }) }, 'Arquivar projeto'))),
        UI.abas('prj-' + pid, [
          { id: 'faixas', t: pj.tracks.length > 1 ? 'Faixas' : 'Faixa', n: `${prontas}/${pj.tracks.length}`, render: () => UI.paginas('prj-fx-' + pid, pj.tracks.map((t, i) => h('div.prj', CareerUI.track(pj, t, i, act, t === primeira))), { cls: 'prj-faixas', mostra: Math.max(0, pj.tracks.indexOf(primeira)) }) },
          pj.type === 'set' ? { id: 'gente', t: 'Participantes', n: pj.artistas.length, render: () => panel.gente(pj, act) } : null,
          { id: 'capa', t: 'Capa e divulgação', render: fim.preparo },
          { id: 'data', t: 'Lançamento', render: fim.data }], { abre: M.projectReady(pj) ? (pj.cover || pj.status === 'agendado' ? 'data' : 'capa') : 'faixas' })));
    },
    /** a música da viagem: pronta, e ninguém sabe o que tem dentro até lançar */
    misterio(pj, act, panel) {
      const linha = (k) => h('div', h('dt', k), h('dd.mono', '???'));
      return h('div.prj-tela.cheio.prj-misterio',
        h('aside.prj.prj-cabeca', h('button.prj-volta', { onclick: () => voltar(panel) }, icon('back'), 'Todos os projetos'), capa(pj, 'g'),
          h('div.prj-cabeca-t', h('h2.disp', '???'), h('p.prj-meta', 'Você compôs, mas não lembra de nada. Só lançando pra descobrir.'),
            h('button.prj-link.perigo', { onclick: () => UI.ask('Arquivar projeto?', 'Você nunca vai saber como ela era.', () => { act(UZ.Music.cancelProject(pj.id)); voltar(panel); }, { danger: true, yes: 'Arquivar' }) }, 'Arquivar projeto'))),
        h('div.prj-mist-c', h('dl.prj-mist-l', ['Tema', 'Estilo', 'Letra', 'Beat', 'Voz', 'Mix'].map(linha)), CareerUI.finishBox(pj, act, panel).data()));
    },
    track(pj, t, i, act, principal) {
      const M = UZ.Music, st = M.trackStage(t), ps = passo(pj, t, act), extra = [];
      if (pj.status === 'producao') {
        if (t.lyr != null && st !== 'pronta' && t.vocal == null && !t.lyrDue && !(pj.org && t.booked)) extra.push(h('button.prj-link', { onclick: () => act(M.writeLyrics(pj.id, t.id)) }, icon('loop'), pj.org ? 'Pedir outra versão' : 'Reescrever letra', pj.org ? null : custo(custoE('compor'))));
        if (!t.feat && t.vocal == null && pj.type !== 'set') extra.push(h('button.prj-link', { onclick: () => CareerUI.featModal(pj, t, act) }, icon('feat'), 'Chamar feat'));
        if (t.feat && t.feat.status === 'recusado') extra.push(h('button.prj-link', { onclick: () => act(M.dropFeat(pj.id, t.id)) }, icon('close'), 'Remover feat recusado'));
      }
      const falta = ps.e ? semEnergia(ps.e, pj) : null;
      return h('article.prj-faixa' + (ps.pronta ? '.pronta' : ps.espera ? '.espera' : ''),
        h('span.prj-num.mono', { 'aria-hidden': 'true' }, String(i + 1).padStart(2, '0')),
        h('div.prj-faixa-t', h('div', h('h3', t.title), t.feat ? h('p.small', `feat. ${UZ.Chars.name(t.feat.id)}`) : null),
          pj.status === 'producao' && pj.type !== 'single' && pj.type !== 'set' ? h('button.prj-link', { 'aria-label': `Renomear ${t.title}`, onclick: () => CareerUI.renameModal(t) }, 'Renomear') : null),
        trilha(pj, t),
        h('div.prj-acao', ps.pronta ? h('span.prj-ok', icon('check'), 'Pronta') : ps.espera ? h('span.prj-espera', icon('clock'), ps.espera)
          : pj.status === 'producao' ? h('button.btn' + (falta ? '.off' : principal ? '.red' : ''), { onclick: ps.go }, h('span', ps.txt, h('small', ps.e ? [icon('bolt'), falta ? `falta energia (${ps.e})` : `${ps.e} energia`] : ps.nota))) : null),
        extra.length ? h('div.prj-extra', extra) : null);
    },
    renameModal(t) {
      UI.modal((b, close) => {
        let v = t.title;
        const salvar = () => { if (v.trim()) t.title = v.trim(); close(); UI.refresh(); };
        b.append(topo('Nome da faixa', null, close), h('input', { type: 'text', value: v, maxlength: 34, 'aria-label': 'Nome da faixa', oninput: (e) => { v = e.target.value; }, onkeydown: (e) => { if (e.key === 'Enter') salvar(); } }),
          h('div.prj-pe', h('button.btn.ghost', { onclick: close }, 'Cancelar'), h('button.btn.red', { onclick: salvar }, 'Salvar')));
      }, { cls: 'prj-modal' });
    },
    waiting(t, o) { return (o === 'beat' && t.beat && t.beat.status === 'encomendado') || (o === 'mix' && t.mix && t.mix.status === 'encomendado') || (o === 'gravacao' && t.booked); },
    beatModal(pj, t, act) {
      const M = UZ.Music, p = S().player, C = UZ.CFG.MUSIC, studio = UZ.Econ.studioLevel(), org = !!pj.org;
      const tids = org ? pj.tracks.filter((x) => x.lyr != null && !x.beat).map((x) => x.id) : [t.id], nx = tids.length, todas = (f) => { let r; tids.forEach((x) => { const y = f(x); r = !r || y.ok === false ? y : r; }); return r; };
      UI.modal((box, close) => {
        const go = (r) => { close(); act(r); }, eb = custoE('beatProprio');
        const ops = (org ? [] : p.giftBeats || []).map((g, i) => ({ q: g.q, qt: g.q, nome: 'Beat de presente', sub: `De ${UZ.Chars.name(g.from)}`, prazo: 'na hora', preco: 'grátis', go: () => go(M.beatGift(pj.id, t.id, i)) })).sort((a, b) => b.q - a.q);
        if (org) ops.push({ q: UZ.Prod.tec(UZ.Prod.perfil(pj).skill).beat, nome: 'Fazer em casa', sub: UZ.Prod.hab('produtor') ? 'Com o seu produtor musical' : 'Sem produtor musical: o artista se vira', prazo: `${nx} a ${nx * 3} dias`, preco: 'grátis', go: () => go(UZ.Prod.beatCasa(pj, tids)) });
        else ops.push({ q: C.selfBeatQ(p.attrs.skill, studio), nome: 'Você produz', sub: `Home studio nível ${studio}`, prazo: 'na hora', preco: custo(eb), trava: semEnergia(eb), go: () => go(M.beatSelf(pj.id, t.id)) });
        ops.push({ q: U.avg(C.internetBeatQ, (x) => x), qt: C.internetBeatQ.join(' a '), nome: 'Licença na internet', prazo: 'na hora', preco: U.money(C.internetBeatPrice * nx), trava: semGrana(C.internetBeatPrice * nx, pj), go: () => go(todas((x) => M.beatInternet(pj.id, x))) });
        const pros = UZ.Chars.pros('beatmaker').concat(Object.values(S().chars).filter((c) => !org && c.pro && c.pro.friend && c.pro.role === 'beatmaker' && !c.art)).filter((c, i, a) => a.indexOf(c) === i);
        pros.sort((a, b) => a.pro.skill - b.pro.skill).forEach((c) => {
          const av = M.proAvailable(c, pj), price = (c.pro.friend ? 0 : M.proPrice(c)) * nx, casa = (c.pro.styles || []).includes(pj.style);
          ops.push({ q: c.pro.skill + (casa ? 4 : -3), nome: c.nome, sub: c.pro.trait, prazo: c.pro.friend ? '4 a 10 dias' : '2 a 6 dias', preco: price ? U.money(price) : 'grátis',
            tags: [h('span.chip' + (casa ? '.green' : ''), casa ? `Faz ${estilo(pj.style)}: +4` : `Não é do ${estilo(pj.style)}: -3`), h('small', (c.pro.styles || []).map(estilo).join(', '))],
            trava: av.ok ? semGrana(price, pj) : av.msg || 'Indisponível agora.', go: () => go(todas((x) => M.beatOrder(pj.id, x, c.id))) });
        });
        box.append(topo('Escolher beat', `Para ${nx > 1 ? `${nx} faixas` : `"${t.title}"`}. ${saldo(pj)}`, close), tabela(ops));
      }, { cls: 'prj-modal.prj-largo' });
    },
    mixModal(pj, t, act) {
      const M = UZ.Music, p = S().player, studio = UZ.Econ.studioLevel(), em = custoE('mixProprio'), org = !!pj.org;
      const tids = org ? pj.tracks.filter((x) => x.vocal != null && !x.mix).map((x) => x.id) : [t.id], nx = tids.length;
      UI.modal((box, close) => {
        const go = (r) => { close(); act(r); };
        const ops = [org ? { q: UZ.Prod.tec(UZ.Prod.perfil(pj).skill).mix, nome: 'Mixar na casa', sub: UZ.Prod.hab('engenheiro') ? 'Com o seu engenheiro de áudio' : 'Sem engenheiro: sai no básico', prazo: `${nx} a ${nx * 2} dias`, preco: 'grátis', go: () => go(UZ.Prod.mixCasa(pj, tids)) } : { q: UZ.CFG.MUSIC.selfMixQ(p.attrs.skill, studio), nome: 'Mixar em casa', sub: `Home studio nível ${studio}`, prazo: 'na hora', preco: custo(em), trava: semEnergia(em), go: () => go(M.mixSelf(pj.id, t.id)) }];
        UZ.Chars.pros('engenheiro').sort((a, b) => a.pro.skill - b.pro.skill).forEach((c) => {
          const av = M.proAvailable(c, pj), price = M.proPrice(c) * nx;
          ops.push({ q: c.pro.skill, nome: c.nome, sub: c.pro.trait, prazo: `2 a ${UZ.CFG.MUSIC.mixDays.pro + 1} dias`, preco: U.money(price), trava: av.ok ? semGrana(price, pj) : av.msg || 'Indisponível agora.', go: () => { let r; tids.forEach((x) => { const y = M.mixOrder(pj.id, x, c.id); r = !r || y.ok === false ? y : r; }); go(r); } });
        });
        box.append(topo('Escolher mix', `Para ${nx > 1 ? `${nx} faixas` : `"${t.title}"`}. ${saldo(pj)}`, close), tabela(ops));
      }, { cls: 'prj-modal.prj-largo' });
    },
    featModal(pj, t, act) {
      const M = UZ.Music, p = S().player;
      UI.modal((box, close) => {
        let q = '';
        const list = h('div');
        const draw = () => {
          const known = UZ.Chars.activeArtists().filter((c) => UZ.Rel.get(c.id) || UZ.Chars.artistPop(c) <= M.perfil(pj).pop + 30).filter((c) => !pj.org || !pj.artistas.includes(c.id))
            .filter((c) => !q || c.nome.toLowerCase().includes(q))
            .sort((a, b) => (UZ.Rel.level(b.id) - UZ.Rel.level(a.id)) || (b.art.fans - a.art.fans)).slice(0, 25);
          const linhas = known.map((c) => {
            const fee = M.featFee(c, pj), lv = UZ.Rel.level(c.id), trava = lv <= -2 ? 'É seu rival. Nem adianta.' : semGrana(fee, pj);
            return h('button.prj-op.prj-gente' + (trava ? '.off' : ''), { 'aria-disabled': trava ? 'true' : null, onclick: () => { if (trava) return UI.toast(trava, 'bad'); close(); act(M.featPropose(pj.id, t.id, c.id)); } },
              h('span.av', { 'aria-hidden': 'true' }, c.nome.slice(0, 1)),
              h('span.prj-op-n', h('b', c.nome), h('small', [UZ.Chars.tierName(c), c.art.style && estilo(c.art.style)].filter(Boolean).join('. ')), UI.hearts(lv), trava ? h('span.prj-trava', icon('cadeado'), trava) : null),
              h('span.prj-op-p', h('b.mono', U.num(c.art.fans)), ' fãs'), h('span.prj-op-v', fee ? U.money(fee) : 'sem cachê'));
          });
          list.replaceChildren(known.length ? UI.paginas('prj-feat-' + q, linhas, { cls: 'prj-ops', alt: () => Math.max(230, innerHeight * .9 - 280) }) : UI.empty('Ninguém encontrado.'));
        };
        box.append(topo('Convidar para feat', `Para "${t.title}". ${saldo(pj)}`, close), h('input.prj-busca', { type: 'search', placeholder: 'Buscar artista', 'aria-label': 'Buscar artista', oninput: (e) => { q = e.target.value.toLowerCase(); draw(); } }), list);
        draw();
      }, { cls: 'prj-modal.prj-largo' });
    },
    recordModal(pj, t, act) {
      const M = UZ.Music, st = S(), p = st.player, max = UZ.CFG.MUSIC.tracksPerSession, eg = custoE('gravacao');
      const livres = M.recordableTracks(pj).filter((x) => !x.booked);
      const rec = [t].concat(livres.filter((x) => x !== t)).filter(Boolean).slice(0, max), tids = rec.map((x) => x.id);
      const studio = UZ.Econ.studioLevel(), estudios = M.studios(pj), org = !!pj.org, quem = org ? UZ.Prod.perfil(pj).skill : p.attrs.skill;
      const cheio = (d) => (org ? sid === 'produtora' && UZ.Prod.sessoesNoDia(d) >= UZ.Prod.capSessao() : UZ.Time.busyDay(d));
      let sid = estudios[0].id, day = org ? st.time.day + 1 : UZ.Career.freeDay(st.time.day, 1, 3) || st.time.day + 1; while (org && cheio(day)) day++;
      UI.modal((box, close) => {
        const go = (r) => { close(); act(r); }, corpo = h('div');
        const draw = () => {
          const rola = box.scrollTop, casa = sid === 'home', s = estudios.find((x) => x.id === sid);
          const ops = (org ? [] : [{ on: casa, q: UZ.CFG.MUSIC.selfVocalQ(p.attrs.skill, studio), nome: 'Em casa, agora', sub: `Home studio nível ${studio}`, prazo: 'na hora', preco: 'grátis', trava: semEnergia(eg), go: () => { sid = 'home'; draw(); } }])
            .concat(estudios.map((x) => ({ on: x.id === sid, q: quem * 0.72 + x.q * 0.32, nome: org && x.id === 'produtora' ? 'Estúdio da casa' : x.nome, sub: `Qualidade ${x.q}`, prazo: 'com hora marcada', preco: x.price ? U.money(x.price) : 'grátis', trava: semGrana(x.price, pj), go: () => { sid = x.id; draw(); } })));
          const cab = cabeca('Voz'); cab.children[1].textContent = 'Onde'; cab.children[2].textContent = 'Quando'; cab.children[3].textContent = 'Diária';
          corpo.replaceChildren(h('div', cab, UI.paginas('prj-est', ops.map(opcao), { cls: 'prj-ops', mostra: Math.max(0, ops.findIndex((x) => x.on)), alt: () => Math.max(150, innerHeight * .9 - (casa ? 290 : innerWidth < 641 ? 500 : 480)) })),
            casa ? '' : h('div', dias(st.time.day + 1, 14, day, (d) => { day = d; draw(); }, { ocupado: cheio, rotulo: 'Dia da sessão' })),
            h('div.prj-pe', casa ? h('button.btn.red', { onclick: () => go(M.recordHome(pj.id, tids)) }, h('span', 'Gravar em casa agora', h('small', `${eg} energia`)))
              : h('button.btn.red', { onclick: () => go(M.scheduleRecording(pj.id, tids, sid, day)) }, h('span', `Agendar sessão para ${curto(day)}`, h('small', org ? (s.price ? U.money(s.price) + ' agora' : 'Sem custo') : `${s.price ? U.money(s.price) + ' agora' : 'Sem custo'} e ${eg} energia no dia`)))));
          box.scrollTop = rola;
        };
        draw();
        box.append(topo('Gravar vozes', saldo(pj), close), h('p.prj-dica', h('b', rec.map((x) => x.title).join(', ')), livres.length > rec.length ? `. ${pl(livres.length - rec.length, 'fica', 'ficam')} para a próxima sessão.` : ''), corpo);
      }, { cls: 'prj-modal.prj-largo' });
    },
    finishBox(pj, act, panel) {
      const M = UZ.Music, C = UZ.CFG.MUSIC, st = S(), p = st.player, ready = M.projectReady(pj), n = pj.tracks.length;
      const org = !!pj.org, pf = M.perfil(pj), deal = !org && p.labelDeal ? st.orgs[p.labelDeal.labelId] : null, mkt = org ? UZ.Prod.mkt() : deal ? deal.marketing || 1 : 1, grana = org ? UZ.Prod.pd().caixa : p.money;
      const linha = (ok, titulo, estado, ...k) => h('li.prj-check' + (ok ? '.ok' : ''), h('span.prj-caixa', { 'aria-hidden': 'true' }, ok ? icon('check') : null), h('div.grow', h('h4', titulo), h('p.small', estado)), k);
      const clipe = pj.clip;
      // previsão: só o que as regras do jogo garantem
      const previsao = () => {
        const w = C.weights, fs = pj.tracks.filter((t) => t.lyr != null && t.beat && t.beat.status === 'pronto' && t.vocal != null && t.mix && t.mix.status === 'pronto');
        const q = fs.length ? Math.round(U.avg(fs, (t) => { let x = w.beat * t.beat.q + w.lyrics * t.lyr + w.vocal * t.vocal + w.mix * t.mix.q; if (t.feat && t.feat.status === 'gravado') x += (t.feat.q - x) * 0.18 + 2; return U.clamp(x + (pj.type === 'album' ? 1.5 : 0), 1, 99); })) : null;
        const cf = pj.cover ? pj.cover.q / 9 : -3, clipOk = clipe && clipe.status === 'pronto';
        return UI.nums([['Qualidade esperada', q == null ? '?' : `~${q}`],
          ['Alcance da capa', `${cf < 0 ? '-' : '+'}${Math.abs(cf).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`],
          ['Alcance do clipe', clipOk ? `+${Math.round(clipe.q * C.clipBoost * 1.6)}%` : '0%'],
          ['Ouvintes de fora', pj.promo ? `+${U.num(C.promoEfeito(pj.promo) * C.promoPerReal * mkt)}` : '0']], 'prj-prev');
      };
      let prev = previsao();
      const repinta = () => { const x = previsao(); prev.replaceWith(x); prev = x; };
      // divulgação
      const teto = Math.min(C.promoTeto(pf.inf), Math.max(0, grana)), pulo = teto > 200000 ? 5000 : teto > 30000 ? 500 : 50;
      const maxPromo = Math.max(100, Math.floor(teto / pulo) * pulo);
      const pv = h('output.mono', U.money(pj.promo));
      const lista = h('ul.prj-checks',
        linha(!!pj.cover, 'Capa', pj.cover ? `Qualidade ${pj.cover.q}.` : 'Nenhuma', h('button.btn.sm', { onclick: () => CareerUI.coverModal(pj, act) }, pj.cover ? 'Refazer capa' : 'Fazer capa')),
        linha(!!clipe && clipe.status === 'pronto', 'Clipe', clipe ? (clipe.status === 'pronto' ? `Qualidade ${clipe.q}.` : `Em produção até ${curto(clipe.due)}.`) : 'Nenhum', clipe ? null : h('button.btn.sm', { onclick: () => CareerUI.clipModal(pj, act) }, 'Gravar clipe')));
      if (pj.theme === 'diss') {
        const rivals = UZ.Rel.contacts().filter((x) => x.c.art && x.lv <= 0);
        lista.append(linha(!!pj.target, 'Alvo da diss', pj.target ? UZ.Chars.name(pj.target) : 'Sem alvo, a letra sai mais fraca',
          h('select.prj-larga', { 'aria-label': 'Alvo da diss', onchange: (e) => { M.setTarget(pj.id, e.target.value || null); UI.refresh(); } }, h('option', { value: '' }, 'Sem alvo (indireta genérica)'), rivals.map((x) => h('option', { value: x.id, selected: pj.target === x.id }, `${x.c.nome} (${UZ.Rel.label(x.lv)})`)))));
      }
      const promoLi = linha(pj.promo > 0, 'Divulgação paga', maxPromo > C.promoCheia ? `Paga no lançamento. Acima de ${U.money(C.promoCheia)}, rende menos por real` : 'Paga no dia do lançamento', pv,
        h('input.prj-larga', { type: 'range', min: 0, max: maxPromo, step: pulo, value: pj.promo, 'aria-label': 'Divulgação paga', style: `--v:${(pj.promo / maxPromo) * 100}%`, oninput: (e) => {
          const v = +e.target.value; M.setPromo(pj.id, v); pv.textContent = U.money(v); e.target.style.setProperty('--v', (v / maxPromo) * 100 + '%');
          promoLi.classList.toggle('ok', v > 0); const cx = promoLi.querySelector('.prj-caixa'); cx.replaceChildren(...(v > 0 ? [icon('check')] : [])); repinta();
        } }));
      lista.append(promoLi);
      if (org) panel.extras(pj, act, linha).forEach((x) => lista.append(x));
      // data
      panel._dia = panel._dia || {};
      let day = panel._dia[pj.id]; if (!day || day <= st.time.day) day = pj.releaseDay > st.time.day ? pj.releaseDay : st.time.day + 7;
      const mesma = pj.status === 'agendado' && day === pj.releaseDay;
      const data = ready ? h('div.prj-data', h('h3', pj.status === 'agendado' ? `Sai em ${U.fmtDate(pj.releaseDay)}` : 'Data de lançamento'),
        dias(st.time.day + 1, 28, day, (d) => { panel._dia[pj.id] = d; panel.draw(); }, { forte: (d) => U.wd(d) === 5, rotulo: 'Data de lançamento' }),
        h('button.btn.big.block' + (mesma ? '.off' : '.red'), { onclick: () => (mesma ? UI.toast('Já está marcado para esse dia. Escolha outro para mudar.') : act(M.scheduleRelease(pj.id, day))) }, h('span', mesma ? 'Lançamento marcado' : pj.status === 'agendado' ? `Mudar para ${curto(day)}` : `Lançar em ${curto(day)}`)))
        : h('div.prj-data.preso', h('h3', 'Data de lançamento'), h('p', icon('cadeado'), 'Termine todas as faixas para agendar o lançamento.'));
      return {
        data: () => h('div.prj.prj-lanca', org ? panel.festa(pj, day) : null, data),
        preparo: () => h('div.prj.prj-lanca', lista, prev, deal ? h('p.prj-aviso', icon('selo'), `${deal.nome}: marketing ${String(p.labelDeal.marketing).replace('.', ',')}x, fica com ${Math.round((1 - p.labelDeal.share) * 100)}% dos royalties`) : null),
      };
    },
    coverModal(pj, act) {
      const M = UZ.Music, foto = pj.org ? UZ.Prod.tec().foto : 0;
      UI.modal((box, close) => {
        const go = (r) => { close(); act(r); }, K = UZ.CFG.MUSIC.capaCelular, b = foto || K.base + M.perfil(pj).life * K.life, lim = (x) => Math.round(U.clamp(x, 5, foto ? 97 : K.teto));
        const ops = [{ q: lim(b + 2), qt: `${lim(b + K.varia[0])} a ${lim(b + K.varia[1])}`, nome: foto ? 'No seu estúdio fotográfico' : 'Fazer no celular', prazo: 'na hora', preco: 'grátis', go: () => go(M.coverSelf(pj.id)) }]
          .concat(UZ.Chars.pros('designer').slice(0, 2).map((c) => ({ q: c.pro.skill, nome: c.nome, sub: c.pro.trait, prazo: 'na hora', preco: U.money(M.proPrice(c)), trava: semGrana(M.proPrice(c), pj), go: () => go(M.coverOrder(pj.id, c.id)) })));
        box.append(...[topo(pj.cover ? 'Refazer capa' : 'Fazer capa', saldo(pj), close), pj.cover ? h('p.prj-dica', `A nova substitui a atual, de qualidade ${pj.cover.q}.`) : null, tabela(ops)].filter(Boolean));
      }, { cls: 'prj-modal.prj-largo' });
    },
    clipModal(pj, act) {
      const M = UZ.Music, p = S().player, ec = custoE('clipe');
      UI.modal((box, close) => {
        const go = (r) => { close(); act(r); }, b = 12 + p.attrs.life * 0.3 + p.attrs.skill * 0.15, lim = (x) => Math.round(U.clamp(x, 5, 55));
        const cc = pj.org ? UZ.Prod.custoClipe() : 0;
        const ops = [pj.org ? { q: UZ.Prod.tec().video, nome: 'Equipe da casa', sub: UZ.Prod.hab('video') ? (UZ.Prod.tem('av') ? 'Com diretor e estúdio próprios' : 'Com o seu diretor audiovisual') : 'Sem diretor audiovisual: sai no básico', prazo: UZ.Prod.tem('edicao') ? '2 a 8 dias' : '5 a 11 dias', preco: U.money(cc), trava: semGrana(cc, pj), go: () => go(M.clipSelf(pj.id)) } : { q: b + 2, qt: `${lim(b - 4)} a ${lim(b + 8)}`, nome: 'Celular + amigos', prazo: 'na hora', preco: custo(ec), trava: semEnergia(ec), go: () => go(M.clipSelf(pj.id)) }];
        UZ.Chars.pros('videomaker').sort((a, c) => a.pro.skill - c.pro.skill).forEach((c) => {
          const av = M.proAvailable(c, pj), price = M.proPrice(c);
          ops.push({ q: c.pro.skill, nome: c.nome, sub: c.pro.trait, prazo: '6 a 16 dias', preco: U.money(price), trava: av.ok ? semGrana(price, pj) : av.msg || 'Indisponível agora.', go: () => go(M.clipOrder(pj.id, c.id)) });
        });
        box.append(topo('Gravar clipe', saldo(pj), close), tabela(ops));
      }, { cls: 'prj-modal.prj-largo' });
    },

    // ===================== DISCOGRAFIA =====================
    t_disco(el) {
      const st = S(), M = UZ.Music, songs = M.playerSongs(), chartPos = {};
      const feats = Object.values(st.songs).filter((s) => s.a !== 'player' && (s.f || []).includes('player')).sort((a, b) => b.r - a.r);
      st.charts.week.forEach((e) => { chartPos[e.sid] = e.pos; });
      const projs = Object.values(st.projects).filter((p) => p.status === 'lancado').sort((a, b) => b.releaseDay - a.releaseDay);
      if (!projs.length && !feats.length) return el.append(h('div.prj', h('div.prj-vazio', capa({ id: 'x', title: 'Volume 1' }, 'g'), h('div', h('h3.disp', 'Sua discografia está vazia')))));
      const faixas = (pj) => pj.songIds.map((id) => st.songs[id]).filter(Boolean), tot = (l) => U.sum(l, (s) => s.tot);
      const linhas = (chave, l, num) => UI.paginas('disco-' + chave, l.map((s, i) => CareerUI.songRow(s, chartPos[s.id], num && l.length > 1 ? i + 1 : null)), { cls: 'disco-fx' });
      const itens = projs.map((pj) => ({ id: pj.id, linha: [capa(pj, 'p'), h('span.grow', h('b', pj.title), h('small', `${TYPE[pj.type]}, ${U.year(pj.releaseDay)}`)), h('span.fim', U.num(tot(faixas(pj))))] }));
      if (feats.length) itens.push({ id: 'feats', linha: [h('span.disco-ic', icon('feat')), h('span.grow', h('b', 'Participações'), h('small', pl(feats.length, 'faixa', 'faixas'))), h('span.fim', U.num(tot(feats)))] });
      el.append(UI.mestre('disco', { itens, volta: 'Discografia', ficha: (id) => {
        if (id === 'feats') return [h('h3.disp.disco-t', 'Participações'), linhas(id, feats)];
        const pj = st.projects[id], l = faixas(pj);
        return [h('header.disco-cab', capa(pj, 'g'), h('div', h('h3.disp.disco-t', pj.title), h('p.prj-meta', `${TYPE[pj.type]}, ${U.fmtDate(pj.releaseDay)}`),
          UI.nums([['streams', U.num(tot(l))], pj.week1 != null ? ['1ª semana', U.num(pj.week1)] : null, ['qualidade', pj.q]]))), linhas(id, l, true)];
      } }));
    },
    /** linha de música com desempenho (também usada no Musicton) */
    songRow(s, pos, num, semTitulo) {
      const hist = (s.hist || []).slice(-30), max = Math.max(1, ...hist);
      const pts = hist.map((v, i) => `${((i / (hist.length - 1)) * 100).toFixed(1)},${(26 - (v / max) * 24).toFixed(1)}`).join(' ');
      const quem = s.a !== 'player' && (s.f || []).includes('player') ? `${UZ.Chars.name(s.a)} feat. você` : [s.a !== 'player' ? UZ.Chars.name(s.a) : null, (s.f || []).length ? `feat. ${s.f.map(UZ.Chars.name).join(', ')}` : null].filter(Boolean).join(' ');
      const selos = [pos ? h('span.chip.red', `#${pos} na parada`) : null, s.vir ? h('span.chip.ink', 'Viral') : null, s.rad ? h('span.chip', 'Playlist Radar') : null].filter(Boolean);
      return h('div.prj-som' + (semTitulo ? '.nu' : ''), h('div.prj-som-g',
        num ? h('span.prj-som-n.mono', num) : null,
        h('div.prj-som-t', semTitulo ? null : h('b', s.t), quem ? h('small', quem) : null, selos.length ? h('span.prj-tags', selos) : null, h('small', `Qualidade ${s.q}, refrão ${s.h}`)),
        hist.length > 1 ? h('span.prj-onda', { role: 'img', 'aria-label': 'Streams por dia nos últimos ' + hist.length + ' dias', html: `<svg viewBox="0 0 100 28" preserveAspectRatio="none"><path d="M0,28L${pts.replace(/ /g, 'L')}L100,28z"/><polyline points="${pts}"/></svg>` }) : null,
        h('span.prj-som-v', h('b.mono', U.num(s.tot)), h('small', 'streams')), h('span.prj-som-v', h('b.mono', U.num(s.w)), h('small', 'na semana'))));
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);
